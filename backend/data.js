// Paket yang tersedia
const PLANS = ['free', 'premium'];

// Daftar akun (disimpan di memori, hilang saat backend restart)
// Bentuk tiap user: { id, name, email, passwordHash, plan }
const users = [];

// Empat konten Kelas Web Dasar
// requiredPlan: 'free' = bisa dibaca semua, 'premium' = khusus Premium
const contents = [
  {
    id: 1,
    title: 'Pengenalan HTML',
    preview: 'Kenali struktur dasar halaman web dengan HTML.',
    body: 'HTML adalah bahasa untuk menyusun struktur halaman web. Elemen dasarnya antara lain heading, paragraf, gambar, dan tautan. Setiap elemen ditulis dengan tag pembuka dan penutup.',
    requiredPlan: 'free',
  },
  {
    id: 2,
    title: 'Dasar CSS',
    preview: 'Pelajari cara mengatur warna, ukuran, dan tata letak.',
    body: 'CSS dipakai untuk mengatur tampilan halaman web, seperti warna, font, jarak, dan tata letak. Aturan CSS terdiri dari selector dan blok properti yang menentukan gaya elemen.',
    requiredPlan: 'free',
  },
  {
    id: 3,
    title: 'JavaScript Lanjutan',
    preview: 'Memahami fungsi, async/await, dan cara kerja asinkron.',
    body: 'JavaScript lanjutan membahas fungsi, closure, promise, dan async/await. Konsep asinkron penting untuk mengambil data dari server tanpa membuat halaman macet.',
    requiredPlan: 'premium',
  },
  {
    id: 4,
    title: 'Dasar React',
    preview: 'Membangun tampilan dengan komponen dan state.',
    body: 'React membangun tampilan dari komponen yang bisa dipakai ulang. State menyimpan data yang berubah, dan tampilan diperbarui otomatis saat state berubah.',
    requiredPlan: 'premium',
  },
];

module.exports = { PLANS, users, contents };