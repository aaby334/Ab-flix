const { load, save, configured } = require('../lib/db');
const { requireAdmin } = require('../lib/auth');

const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

function extractDriveId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  let m = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(s)) return s;
  return '';
}

function cleanUrl(v) {
  const s = str(v, 1000);
  return /^https?:\/\//i.test(s) ? s : '';
}

function cleanFilm(f, i) {
  return {
    id: str(f.id, 60) || ('f' + Date.now().toString(36) + i),
    title: str(f.title, 160) || 'Tanpa judul',
    description: str(f.description, 2000),
    year: str(f.year, 10),
    genre: str(f.genre, 120),
    rating: str(f.rating, 12),
    duration: str(f.duration, 20),
    poster: cleanUrl(f.poster),
    backdrop: cleanUrl(f.backdrop),
    driveId: extractDriveId(f.driveId || f.driveLink),
    featured: !!f.featured,
    published: f.published !== false,
    createdAt: Number(f.createdAt) || Date.now(),
  };
}

function cleanSettings(s = {}) {
  return {
    siteName: str(s.siteName, 40) || 'Glassflix',
    tagline: str(s.tagline, 140),
    accent: /^#[0-9a-fA-F]{6}$/.test(s.accent || '') ? s.accent : '#0a84ff',
    announcement: str(s.announcement, 240),
    footer: str(s.footer, 160),
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method === 'GET') {
      const { data } = await load();
      return res.status(200).json({ ...data, dbConfigured: configured() });
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      const films = (Array.isArray(body.films) ? body.films : []).slice(0, 2000).map(cleanFilm);
      // Hanya satu film unggulan
      let seen = false;
      films.forEach((f) => { if (f.featured) { if (seen) f.featured = false; seen = true; } });
      const data = { films, settings: cleanSettings(body.settings) };
      await save(data);
      return res.status(200).json({ ok: true, ...data });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Terjadi kesalahan.' });
  }
};
