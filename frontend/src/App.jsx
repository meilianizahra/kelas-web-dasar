import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Tidak dapat terhubung ke server.'), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Terjadi kesalahan.'), { status: res.status });
  }
  return data;
}

function AuthForm({ show, onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'register') {
        const d = await api('/auth/register', { method: 'POST', body: form });
        show('success', `${d.message} Silakan login.`);
        setMode('login');
      } else {
        const d = await api('/auth/login', {
          method: 'POST',
          body: { email: form.email, password: form.password },
        });
        onLogin(d.token, d.user, d.message);
      }
    } catch (err) {
      show('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>{mode === 'login' ? 'Login' : 'Registrasi'}</h2>
      <form onSubmit={submit}>
        {mode === 'register' && (
          <input name="name" placeholder="Nama" value={form.name} onChange={change} />
        )}
        <input name="email" placeholder="Email" value={form.email} onChange={change} />
        <input name="password" type="password" placeholder="Password (min. 6 karakter)" value={form.password} onChange={change} />
        <div className="row">
          <button type="submit" disabled={loading}>
            {loading ? 'Memproses...' : mode === 'login' ? 'Login' : 'Daftar'}
          </button>
          <button type="button" className="secondary" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}
          </button>
        </div>
      </form>
    </div>
  );
}

function PlanCards({ plans, user, onChoose, busy }) {
  return (
    <div className="grid">
      {plans.map((p) => (
        <div className="card" key={p.id}>
          <h3>{p.name} {user.plan === p.id && <span className="badge">Aktif</span>}</h3>
          <ul>{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
          {onChoose && (
            <button disabled={busy || user.plan === p.id} onClick={() => onChoose(p.id)}>
              {user.plan === p.id ? 'Paket saat ini' : `Pilih ${p.name}`}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function Contents({ token, user, show }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [denied, setDenied] = useState(null);

  useEffect(() => {
    setLoading(true);
    setDetail(null);
    setDenied(null);
    api('/contents', { token })
      .then((d) => setList(d.contents))
      .catch((e) => show('error', e.message))
      .finally(() => setLoading(false));
  }, [token, user.plan]);

  async function open(id) {
    setDetail(null);
    setDenied(null);
    try {
      const d = await api(`/contents/${id}`, { token });
      setDetail(d.content);
    } catch (e) {
      setDenied(`${e.message}${e.status ? ` (${e.status})` : ''}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (loading) return <p>Memuat konten...</p>;

  return (
    <div>
      {denied && <div className="notice error">{denied}</div>}
      {detail && (
        <div className="card" style={{ border: '2px solid #2563eb' }}>
          <h3>{detail.title}</h3>
          <p>{detail.body}</p>
          <button className="secondary" onClick={() => setDetail(null)}>Tutup</button>
        </div>
      )}
      {list.map((c) => (
        <div className="card" key={c.id}>
          <div className="row">
            <strong>{c.title}</strong>
            <span className={`badge ${c.requiredPlan}`}>{c.requiredPlan}</span>
            {c.locked && <span>🔒</span>}
          </div>
          <p>{c.preview}</p>
          <button onClick={() => open(c.id)}>Baca</button>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [plans, setPlans] = useState([]);
  const [view, setView] = useState('dashboard');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const show = (type, text) => setNotice({ type, text });

  function logout(text) {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setView('dashboard');
    show('success', text || 'Anda sudah logout.');
  }

  function handleLogin(newToken, newUser, message) {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
    show('success', message);
  }

  useEffect(() => {
    api('/plans').then((d) => setPlans(d.plans)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    api('/me', { token })
      .then((d) => setUser(d.user))
      .catch(() => logout('Sesi berakhir, silakan login lagi.'));
  }, [token]);

  async function choosePlan(plan) {
    setBusy(true);
    try {
      const d = await api('/me/plan', { method: 'PUT', token, body: { plan } });
      setUser(d.user); // paket berasal dari respons backend
      show('success', d.message);
    } catch (e) {
      show('error', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container">
      <h1>Kelas Web Dasar</h1>
      {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}

      {!token && <AuthForm show={show} onLogin={handleLogin} />}
      {token && !user && <p>Memuat data pengguna...</p>}

      {token && user && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <button className="secondary" onClick={() => setView('dashboard')}>Dashboard</button>
            <button className="secondary" onClick={() => setView('plans')}>Pilih Paket</button>
            <button className="secondary" onClick={() => setView('contents')}>Konten</button>
            <button onClick={() => logout()}>Logout</button>
          </div>

          {view === 'dashboard' && (
            <>
              <div className="card">
                <h2>Halo, {user.name}</h2>
                <p>Email: {user.email}</p>
                <p>Paket aktif: <span className={`badge ${user.plan}`}>{user.plan}</span></p>
              </div>
              <PlanCards plans={plans} user={user} />
            </>
          )}

          {view === 'plans' && (
            <PlanCards plans={plans} user={user} onChoose={choosePlan} busy={busy} />
          )}

          {view === 'contents' && <Contents token={token} user={user} show={show} />}
        </>
      )}
    </div>
  );
}