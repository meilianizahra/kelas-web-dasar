# Kelas Web Dasar - Sistem Membership

## Identitas Peserta
- Nama: Meiliani Zahra
- NIM: 102022530050
- Kelas: SI4909

## Deskripsi Aplikasi
Kelas Web Dasar adalah platform belajar dengan sistem membership paket Free dan Premium. Pengguna dapat registrasi, login, melihat dashboard, mengganti paket (simulasi, tanpa pembayaran), dan membaca konten sesuai paketnya.

- **Free**: dapat membaca 2 artikel dasar (Pengenalan HTML, Dasar CSS).
- **Premium**: dapat membaca semua 4 konten, termasuk 2 materi lanjutan (JavaScript Lanjutan, Dasar React).

Pembatasan akses konten diperiksa oleh **backend** pada endpoint detail konten. Pengguna Free yang meminta konten Premium menerima status **403** dan isi konten tidak dikirim. Paket pengguna dibaca dari data terbaru di backend pada setiap request, jadi setelah downgrade ke Free, akses Premium langsung hilang meskipun token login sama.

## Stack
- Frontend: React (Vite), disajikan dengan nginx
- Backend: Node.js + Express
- Autentikasi: JWT (`jsonwebtoken`), password di-hash dengan `bcryptjs`
- Penyimpanan: memori backend (tanpa database)
- Deployment lokal: Docker dan Docker Compose

## Struktur Proyek
```
kelas-web-dasar/
├── backend/        # Express API (server.js, data.js, Dockerfile)
├── frontend/       # React + Vite (src/App.jsx, Dockerfile)
├── compose.yaml
├── .env.example
└── README.md
```

## Menyiapkan Environment
1. Salin file contoh environment di folder utama:
   ```
   copy .env.example .env
   ```
2. Buka `.env`, lalu isi `JWT_SECRET` dengan teks acak yang panjang. Contoh cara membuatnya:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

`JWT_SECRET` hanya diberikan ke backend lewat environment. Nilai ini tidak dipakai di frontend. File `.env` tidak masuk Git dan tidak masuk build context Docker.

## Menjalankan dan Menghentikan
Pastikan Docker Desktop sudah berjalan.

Jalankan:
```
docker compose up -d --build
```

Akses:
- Aplikasi: http://localhost:3000
- Health backend: http://localhost:4000/health

Hentikan:
```
docker compose down
```

## Daftar Endpoint
| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | Tidak | Cek backend hidup |
| POST | `/auth/register` | Tidak | Registrasi, akun baru berpaket Free |
| POST | `/auth/login` | Tidak | Login, mengembalikan token JWT |
| GET | `/me` | Ya | Profil pengguna yang login |
| GET | `/plans` | Tidak | Daftar paket dan manfaatnya |
| PUT | `/me/plan` | Ya | Ganti paket milik sendiri (`free` atau `premium`) |
| GET | `/contents` | Ya | Daftar konten (judul dan pratinjau) |
| GET | `/contents/:id` | Ya | Detail konten, **403** jika paket tidak mencukupi |

Kode status yang digunakan: 200, 201, 400 (data tidak valid atau paket tidak dikenal), 401 (tanpa token atau token tidak valid), 403 (paket tidak mencukupi), 404, 409 (email sudah terdaftar).

## Keterbatasan Penyimpanan Memori
Data pengguna disimpan di memori backend, tanpa database. Akibatnya, semua akun yang didaftarkan dan perubahan paket akan **hilang setiap kali backend direstart** (termasuk `docker compose down` dan `up` lagi). Empat konten bersifat tetap di dalam kode, jadi selalu kembali ke kondisi awal.