// Penyimpanan data di Upstash Redis (REST). Tanpa dependency.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'cinema:data';

const DEFAULT = {
  settings: {
    siteName: 'Glassflix',
    tagline: 'Tonton film favoritmu, kapan saja.',
    accent: '#0a84ff',
    announcement: '',
    footer: '© Glassflix',
  },
  films: [
    {
      id: 'contoh-1', title: 'Contoh Film Satu', description: 'Ini film contoh. Hapus atau ubah lewat panel admin (/admin).',
      year: '2024', genre: 'Aksi, Drama', rating: '13+', duration: '1j 45m', poster: '', backdrop: '', driveId: '',
      featured: true, published: true, createdAt: 1,
    },
    {
      id: 'contoh-2', title: 'Contoh Film Dua', description: 'Tambahkan link Google Drive film kamu di admin agar bisa diputar.',
      year: '2023', genre: 'Komedi', rating: 'SU', duration: '1j 30m', poster: '', backdrop: '', driveId: '',
      featured: false, published: true, createdAt: 2,
    },
    {
      id: 'contoh-3', title: 'Contoh Film Tiga', description: 'Semua teks, poster, kategori, dan tampilan bisa diatur dari admin.',
      year: '2025', genre: 'Drama', rating: '17+', duration: '2j 05m', poster: '', backdrop: '', driveId: '',
      featured: false, published: true, createdAt: 3,
    },
  ],
};

function configured() { return !!(URL_ && TOKEN); }

async function cmd(args) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function load() {
  if (!configured()) return { data: JSON.parse(JSON.stringify(DEFAULT)), demo: true };
  const raw = await cmd(['GET', KEY]);
  if (!raw) return { data: JSON.parse(JSON.stringify(DEFAULT)), demo: false };
  try { return { data: JSON.parse(raw), demo: false }; }
  catch { return { data: JSON.parse(JSON.stringify(DEFAULT)), demo: false }; }
}

async function save(data) {
  if (!configured()) throw new Error('Database belum dikonfigurasi (lihat README).');
  await cmd(['SET', KEY, JSON.stringify(data)]);
}

module.exports = { load, save, configured, DEFAULT };
