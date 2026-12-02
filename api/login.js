const { sign, checkPassword } = require('../lib/auth');

// Pembatasan percobaan login sederhana (per instance serverless).
const tries = new Map();

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(500).json({ error: 'ADMIN_PASSWORD belum diatur di Environment Variables Vercel.' });
  }
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  const now = Date.now();
  const rec = (tries.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (rec.length >= 8) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  if (!checkPassword(body && body.password)) {
    rec.push(now); tries.set(ip, rec);
    return res.status(401).json({ error: 'Password salah.' });
  }
  tries.delete(ip);
  const token = sign({ role: 'admin', exp: now + 12 * 60 * 60 * 1000 });
  res.status(200).json({ token });
};
