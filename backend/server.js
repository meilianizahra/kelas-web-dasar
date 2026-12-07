require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users, contents, PLANS } = require('./data');

const app = express();
const PORT = process.env.PORT || 4000;

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('JWT_SECRET belum diatur. Isi di file .env');
  process.exit(1);
}

app.use(cors());
app.use(express.json());

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, plan: u.plan });

// Penjaga pintu: wajib bawa token valid, kalau tidak -> 401
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Token tidak ditemukan. Silakan login.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // Paket dibaca dari data terbaru, bukan dari token
    const user = users.find((u) => u.id === payload.userId);
    if (!user) return res.status(401).json({ message: 'Pengguna tidak ditemukan.' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa.' });
  }
}

// Cek server hidup
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Registrasi
app.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Nama, email, dan password wajib diisi.' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password minimal 6 karakter.' });
  }

  const sudahAda = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (sudahAda) {
    return res.status(409).json({ message: 'Email sudah terdaftar.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: users.length + 1,
    name,
    email,
    passwordHash,
    plan: 'free',
  };
  users.push(user);

  // passwordHash sengaja tidak dikirim balik
  res.status(201).json({
    message: 'Registrasi berhasil.',
    user: publicUser(user),
  });
});

// Login
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  }

  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  const cocok = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!cocok) {
    // Pesan sama untuk email salah maupun password salah
    return res.status(401).json({ message: 'Email atau password salah.' });
  }

  // Token hanya berisi id user, bukan paketnya
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' });

  res.json({
    message: 'Login berhasil.',
    token,
    user: publicUser(user),
  });
});

// Profil pengguna yang sedang login
app.get('/me', authenticate, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// Daftar paket dan manfaatnya (boleh dibuka tanpa login)
app.get('/plans', (req, res) => {
  res.json({
    plans: [
      { id: 'free', name: 'Free', benefits: ['Membaca 2 artikel dasar'] },
      { id: 'premium', name: 'Premium', benefits: ['Membaca semua konten', 'Akses materi lanjutan'] },
    ],
  });
});

// Ganti paket milik sendiri (simulasi, tanpa pembayaran)
app.put('/me/plan', authenticate, (req, res) => {
  const { plan } = req.body || {};
  if (!PLANS.includes(plan)) {
    return res.status(400).json({ message: 'Paket tidak dikenal. Pilih free atau premium.' });
  }
  // Yang diubah selalu akun pemilik token, bukan akun lain
  req.user.plan = plan;
  res.json({ message: `Paket berhasil diubah ke ${plan}.`, user: publicUser(req.user) });
});

// Daftar konten: judul dan pratinjau saja, tanpa isi lengkap
app.get('/contents', authenticate, (req, res) => {
  const list = contents.map((c) => ({
    id: c.id,
    title: c.title,
    preview: c.preview,
    requiredPlan: c.requiredPlan,
    locked: c.requiredPlan === 'premium' && req.user.plan !== 'premium',
  }));
  res.json({ contents: list });
});

// Detail konten: DI SINI pembatasan dijaga backend
app.get('/contents/:id', authenticate, (req, res) => {
  const content = contents.find((c) => c.id === Number(req.params.id));
  if (!content) {
    return res.status(404).json({ message: 'Konten tidak ditemukan.' });
  }
  if (content.requiredPlan === 'premium' && req.user.plan !== 'premium') {
    return res.status(403).json({ message: 'Konten ini khusus pengguna Premium.' });
  }
  res.json({ content });
});

app.listen(PORT, () => {
  console.log(`Backend berjalan di http://localhost:${PORT}`);
});