const { load } = require('../lib/db');

// Endpoint publik: hanya film yang dipublikasikan.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { data, demo } = await load();
    res.status(200).json({
      settings: data.settings,
      films: (data.films || []).filter((f) => f.published !== false),
      demo,
    });
  } catch (e) {
    res.status(500).json({ error: 'Gagal memuat data.' });
  }
};
