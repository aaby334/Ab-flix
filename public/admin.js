const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

let token = localStorage.getItem('gf_token') || '';
let DB = { films: [], settings: {} };
let editing = null;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

async function api(path, opts = {}) {
  const r = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path === '/api/admin') { logout(); throw new Error(j.error || 'Sesi habis.'); }
  if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j;
}

function extractDriveId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  let m = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/); if (m) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/); if (m) return m[1];
  return /^[a-zA-Z0-9_-]{10,}$/.test(s) ? s : '';
}

function show(view) {
  $('#loginView').hidden = view !== 'login';
  $('#dash').hidden = view !== 'dash';
}

function logout() { token = ''; localStorage.removeItem('gf_token'); show('login'); }

async function boot() {
  if (!token) return show('login');
  try {
    DB = await api('/api/admin');
    show('dash'); render(); fillSettings();
    $('#dbWarn').innerHTML = DB.dbConfigured ? '' :
      '<div class="warn">Database belum terhubung — perubahan tidak bisa disimpan. Hubungkan Upstash Redis di Vercel (lihat README).</div>';
  } catch (e) { show('login'); }
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('#loginErr').textContent = '';
  try {
    const j = await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) });
    token = j.token; localStorage.setItem('gf_token', token); $('#pw').value = ''; boot();
  } catch (err) { $('#loginErr').textContent = err.message; }
});
$('#logout').onclick = logout;

document.querySelectorAll('.tab').forEach((b) => b.onclick = () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b));
  $('#tFilms').hidden = b.dataset.t !== 'films';
  $('#tSettings').hidden = b.dataset.t !== 'settings';
});

async function persist(msg) {
  try {
    const j = await api('/api/admin', { method: 'POST', body: JSON.stringify({ films: DB.films, settings: DB.settings }) });
    DB.films = j.films; DB.settings = j.settings; render(); toast(msg || 'Tersimpan');
    return true;
  } catch (e) { toast(e.message); return false; }
}

function render() {
  const q = $('#fq').value.toLowerCase();
  const films = [...DB.films].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .filter((f) => !q || (f.title + ' ' + f.genre).toLowerCase().includes(q));
  $('#list').innerHTML = films.length ? films.map((f) => {
    const u = f.poster || f.backdrop || (f.driveId ? `https://drive.google.com/thumbnail?id=${f.driveId}&sz=w300` : '');
    return `<div class="item glass" data-id="${esc(f.id)}">
      <div class="art" style="background:linear-gradient(145deg,hsl(${hue(f.title)} 70% 45%),hsl(${(hue(f.title) + 60) % 360} 70% 25%))">${u ? `<img referrerpolicy="no-referrer" src="${esc(u)}" alt="" onerror="this.remove()">` : ''}</div>
      <div class="grow"><h3>${esc(f.title)}</h3>
        <small>${esc([f.year, f.genre, f.duration].filter(Boolean).join(' • '))}</small><br>
        ${f.published ? '<span class="badge g">Tayang</span>' : '<span class="badge o">Draf</span>'}
        ${f.featured ? '<span class="badge">Utama</span>' : ''}
        ${f.driveId ? '' : '<span class="badge r">Tanpa sumber</span>'}
      </div>
      <div class="ops">
        <button class="btn sm" data-a="toggle">${f.published ? 'Sembunyikan' : 'Tayangkan'}</button>
        <button class="btn sm" data-a="edit">Ubah</button>
        <button class="btn sm danger" data-a="del">Hapus</button>
      </div></div>`;
  }).join('') : '<div class="empty glass">Belum ada film. Klik “Tambah film”.</div>';
}
$('#fq').addEventListener('input', render);

$('#list').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const id = b.closest('.item').dataset.id;
  const f = DB.films.find((x) => x.id === id); if (!f) return;
  if (b.dataset.a === 'edit') openForm(f);
  if (b.dataset.a === 'toggle') { f.published = !f.published; persist(); }
  if (b.dataset.a === 'del' && confirm(`Hapus “${f.title}”?`)) { DB.films = DB.films.filter((x) => x.id !== id); persist('Film dihapus'); }
});

/* Form film */
function openForm(f) {
  editing = f || null;
  $('#mTitle').textContent = f ? 'Ubah film' : 'Tambah film';
  $('#fTitle').value = f?.title || '';
  $('#fDrive').value = f?.driveId ? `https://drive.google.com/file/d/${f.driveId}/view` : '';
  $('#fDesc').value = f?.description || '';
  $('#fYear').value = f?.year || '';
  $('#fRating').value = f?.rating || '';
  $('#fDur').value = f?.duration || '';
  $('#fGenre').value = f?.genre || '';
  $('#fPoster').value = f?.poster || '';
  $('#fBack').value = f?.backdrop || '';
  $('#fPub').checked = f ? f.published !== false : true;
  $('#fFeat').checked = !!f?.featured;
  $('#pv').style.display = 'none'; $('#pv').innerHTML = '';
  checkDrive();
  $('#modal').classList.add('open');
}
const closeForm = () => $('#modal').classList.remove('open');
$('#add').onclick = () => openForm(null);
$('#cancel').onclick = closeForm;
$('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeForm(); });

function checkDrive() {
  const v = $('#fDrive').value.trim(), id = extractDriveId(v), h = $('#driveHint');
  if (!v) { h.className = 'hint'; h.textContent = 'Pastikan akses file: “Siapa saja yang memiliki link”.'; }
  else if (id) { h.className = 'hint ok'; h.textContent = 'ID file terdeteksi: ' + id; }
  else { h.className = 'hint bad'; h.textContent = 'Link tidak dikenali. Gunakan link berbagi file Google Drive.'; }
}
$('#fDrive').addEventListener('input', checkDrive);

$('#testBtn').onclick = () => {
  const id = extractDriveId($('#fDrive').value);
  if (!id) return toast('Link Drive belum valid');
  $('#pv').style.display = 'block';
  $('#pv').innerHTML = `<iframe src="https://drive.google.com/file/d/${id}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
};

$('#filmForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const driveRaw = $('#fDrive').value.trim();
  if (driveRaw && !extractDriveId(driveRaw)) return toast('Link Google Drive tidak valid');
  const obj = {
    ...(editing || { id: 'f' + Date.now().toString(36), createdAt: Date.now() }),
    title: $('#fTitle').value, driveId: extractDriveId(driveRaw), description: $('#fDesc').value,
    year: $('#fYear').value, rating: $('#fRating').value, duration: $('#fDur').value, genre: $('#fGenre').value,
    poster: $('#fPoster').value, backdrop: $('#fBack').value,
    published: $('#fPub').checked, featured: $('#fFeat').checked,
  };
  if (obj.featured) DB.films.forEach((x) => { if (x.id !== obj.id) x.featured = false; });
  if (editing) DB.films = DB.films.map((x) => (x.id === obj.id ? obj : x)); else DB.films.push(obj);
  if (await persist()) closeForm();
});

/* Pengaturan */
function fillSettings() {
  const s = DB.settings || {};
  $('#sName').value = s.siteName || ''; $('#sTag').value = s.tagline || '';
  $('#sAcc').value = s.accent || '#0a84ff'; $('#sAnn').value = s.announcement || ''; $('#sFoot').value = s.footer || '';
}
$('#setForm').addEventListener('submit', (e) => {
  e.preventDefault();
  DB.settings = { siteName: $('#sName').value, tagline: $('#sTag').value, accent: $('#sAcc').value, announcement: $('#sAnn').value, footer: $('#sFoot').value };
  persist('Pengaturan disimpan');
});

boot();
