const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let DATA = { films: [], settings: {} };
let genre = 'Semua';
let query = '';

const genresOf = (f) => String(f.genre || '').split(',').map((s) => s.trim()).filter(Boolean);
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const grad = (t) => `linear-gradient(145deg,hsl(${hue(t)} 70% 45%),hsl(${(hue(t) + 60) % 360} 70% 25%))`;

function art(f, wide) {
  const u = (wide && f.backdrop) || f.poster || f.backdrop || (f.driveId ? `https://drive.google.com/thumbnail?id=${f.driveId}&sz=w1000` : '');
  return `<div class="art" style="background:${grad(f.title)}">${u ? `<img loading="lazy" referrerpolicy="no-referrer" src="${esc(u)}" alt="" onerror="this.remove()">` : ''}<span class="art-t">${esc(f.title)}</span></div>`;
}

function card(f) {
  return `<a class="card" href="#/watch/${encodeURIComponent(f.id)}">${art(f)}<h3>${esc(f.title)}</h3><small>${esc([f.year, genresOf(f)[0]].filter(Boolean).join(' • '))}</small></a>`;
}

function meta(f) {
  return [f.year, f.rating && `<span class="pill">${esc(f.rating)}</span>`, f.duration, genresOf(f).join(' · ')]
    .filter(Boolean).map((x) => (x.startsWith('<') ? x : esc(x))).join(' <span style="opacity:.4">•</span> ');
}

function applySettings() {
  const s = DATA.settings || {};
  document.title = s.siteName || 'Glassflix';
  $('#brand').textContent = s.siteName || 'Glassflix';
  if (s.accent) document.documentElement.style.setProperty('--accent', s.accent);
  $('#foot').textContent = s.footer || '';
  $('#banner').innerHTML = s.announcement ? `<div class="banner glass">${esc(s.announcement)}</div>` : '';
}

function renderHome() {
  const films = [...DATA.films].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!films.length) { $('#app').innerHTML = '<div class="empty glass" style="margin-top:24px">Belum ada film.</div>'; return; }

  const all = ['Semua', ...new Set(films.flatMap(genresOf))];
  const filtering = query || genre !== 'Semua';
  const q = query.toLowerCase();
  const filtered = films.filter((f) =>
    (genre === 'Semua' || genresOf(f).includes(genre)) &&
    (!q || (f.title + ' ' + f.description + ' ' + f.genre + ' ' + f.year).toLowerCase().includes(q)));

  const hero = films.find((f) => f.featured) || films[0];
  let html = '';
  if (!filtering) {
    html += `<section class="hero glass">${art(hero, true)}<div class="hero-body">
      <span class="pill">Pilihan utama</span>
      <h1>${esc(hero.title)}</h1>
      <div class="metaline">${meta(hero)}</div>
      <p style="margin-top:10px">${esc(hero.description || DATA.settings.tagline || '')}</p>
      <div class="actions"><a class="btn primary" href="#/watch/${encodeURIComponent(hero.id)}">▶ Tonton sekarang</a></div>
    </div></section>`;
  }
  html += `<div class="chips">${all.map((g) => `<button class="chip ${g === genre ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>`;

  if (filtering) {
    html += filtered.length
      ? `<div class="grid">${filtered.map(card).join('')}</div>`
      : '<div class="empty glass">Tidak ada film yang cocok.</div>';
  } else {
    html += `<section class="sec"><h2>Terbaru</h2><div class="row">${films.slice(0, 12).map(card).join('')}</div></section>`;
    for (const g of all.slice(1)) {
      const list = films.filter((f) => genresOf(f).includes(g));
      html += `<section class="sec"><h2>${esc(g)}</h2><div class="row">${list.map(card).join('')}</div></section>`;
    }
  }
  $('#app').innerHTML = html;
  document.querySelectorAll('.chip').forEach((b) => b.onclick = () => { genre = b.dataset.g; renderHome(); });
}

function renderWatch(id) {
  const f = DATA.films.find((x) => x.id === id);
  if (!f) { $('#app').innerHTML = '<div class="empty glass" style="margin-top:24px">Film tidak ditemukan.</div><a class="btn back" href="#/">← Beranda</a>'; return; }
  document.title = `${f.title} — ${DATA.settings.siteName || ''}`;
  const rel = DATA.films.filter((x) => x.id !== f.id && genresOf(x).some((g) => genresOf(f).includes(g))).slice(0, 12);
  const player = f.driveId
    ? `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(f.driveId)}/preview" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`
    : '<div class="noplay">Sumber video belum ditambahkan untuk film ini.</div>';
  $('#app').innerHTML = `
    <a class="btn sm back" href="#/">← Kembali</a>
    <div class="player glass"><div class="frame">${player}</div></div>
    <div class="info glass">
      <div class="metaline">${meta(f)}</div>
      <h1>${esc(f.title)}</h1>
      <p>${esc(f.description)}</p>
      ${f.driveId ? `<p style="margin-top:16px"><a class="btn sm" target="_blank" rel="noopener" href="https://drive.google.com/file/d/${encodeURIComponent(f.driveId)}/view">Buka di Google Drive</a></p>` : ''}
    </div>
    ${rel.length ? `<section class="sec"><h2>Film serupa</h2><div class="row">${rel.map(card).join('')}</div></section>` : ''}`;
  window.scrollTo({ top: 0 });
}

function route() {
  const m = location.hash.match(/^#\/watch\/(.+)$/);
  if (m) return renderWatch(decodeURIComponent(m[1]));
  document.title = DATA.settings.siteName || 'Glassflix';
  renderHome();
}

(async function init() {
  try { DATA = await (await fetch('/api/data')).json(); } catch (e) {}
  applySettings();
  $('#q').addEventListener('input', (e) => {
    query = e.target.value.trim();
    if (location.hash !== '#/' && location.hash !== '') location.hash = '#/'; else renderHome();
  });
  window.addEventListener('hashchange', route);
  route();
})();
