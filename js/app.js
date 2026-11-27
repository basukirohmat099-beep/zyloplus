const API = '/api/hd?image=';
const $ = id => document.getElementById(id);
const url = $('url'), go = $('go'), statusEl = $('status');

url.addEventListener('input', () => {
  const v = url.value.trim();
  if (/^https?:\/\/.+/i.test(v)) { $('pvImg').src = v; $('pv').classList.remove('hidden'); }
  else $('pv').classList.add('hidden');
});
$('pvImg').addEventListener('error', () => $('pv').classList.add('hidden'));

function show(type, text) {
  statusEl.innerHTML = '';
  if (!type) return;
  const d = document.createElement('div');
  d.className = 'msg ' + type;
  d.textContent = text;
  if (type === 'load') { const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = '<i></i>'; d.appendChild(b); }
  statusEl.appendChild(d);
}

go.addEventListener('click', () => enhance(url.value.trim()));
async function enhance(v) {
  if (!/^https?:\/\/.+/i.test(v)) { show('err', 'Masukkan link gambar yang valid (diawali http/https).'); return; }
  go.disabled = true; $('out').classList.add('hidden');
  show('load', 'Sedang memproses, tunggu sebentar...');
  try {
    const res = await fetch(API + encodeURIComponent(v));
    if (!res.ok) throw new Error('Server membalas ' + res.status);
    const data = await res.json();
    const hasil = data && data.status && data.result && data.result.image_upscaled;
    if (!hasil) throw new Error('Respons API tidak berisi gambar hasil.');
    $('after').src = hasil; $('before').src = v; $('dl').href = hasil;
    $('after').onload = () => { sizeTop(); setPos(50); };
    $('out').classList.remove('hidden');
    show('', '');
    $('out').scrollIntoView({ behavior: 'smooth' });
  } catch (e) {
    show('err', 'Gagal: ' + e.message + '. Pastikan link gambar bisa dibuka publik.');
  } finally { go.disabled = false; }
}

const UPLOAD = 'https://clooud.my.id/uploder/';
const FIELDS = ['file', 'image', 'files[]', 'upload', 'photo'];
function findUrl(o) {
  if (typeof o === 'string') return /^https?:\/\//i.test(o) ? o : null;
  if (o && typeof o === 'object') for (const k in o) { const r = findUrl(o[k]); if (r) return r; }
  return null;
}
async function uploadFile(f) {
  let last = '';
  for (const name of FIELDS) {
    const fd = new FormData(); fd.append(name, f, f.name);
    try {
      const r = await fetch(UPLOAD, { method: 'POST', body: fd });
      const j = await r.json().catch(() => null);
      const u = j && j.success !== false ? findUrl(j) : null;
      if (u) return u;
      last = (j && j.error) || ('HTTP ' + r.status);
    } catch (e) { last = e.message; }
  }
  throw new Error('Upload gagal (' + last + ')');
}
async function handleFile(f) {
  if (!f) return;
  if (!f.type.startsWith('image/')) { show('err', 'File harus berupa gambar.'); return; }
  if (f.size > 10 * 1024 * 1024) { show('err', 'Ukuran maksimal 10 MB.'); return; }
  $('out').classList.add('hidden');
  $('pvImg').src = URL.createObjectURL(f); $('pv').classList.remove('hidden');
  go.disabled = true; show('load', 'Mengunggah foto...');
  try {
    const u = await uploadFile(f);
    url.value = u; $('pvImg').src = u;
    await enhance(u);
  } catch (e) { show('err', e.message); go.disabled = false; }
}
const drop = $('drop'), fileIn = $('file');
drop.addEventListener('click', () => fileIn.click());
fileIn.addEventListener('change', () => { handleFile(fileIn.files[0]); fileIn.value = ''; });
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('on'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('on'); }));
drop.addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));

$('reset').addEventListener('click', () => {
  url.value = ''; $('pv').classList.add('hidden'); $('out').classList.add('hidden'); show('', '');
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('dl').href); $('copyTxt').textContent = 'Tersalin!'; }
  catch { $('copyTxt').textContent = 'Gagal salin'; }
  setTimeout(() => $('copyTxt').textContent = 'Salin Link', 1500);
});

const cmp = $('cmp');
function sizeTop() { $('before').style.setProperty('--w', cmp.clientWidth + 'px'); $('before').style.width = cmp.clientWidth + 'px'; }
function setPos(p) {
  p = Math.max(0, Math.min(100, p));
  $('top').style.width = p + '%'; $('line').style.left = p + '%';
}
function move(e) {
  const r = cmp.getBoundingClientRect();
  const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
  setPos(x / r.width * 100);
}
let drag = false;
cmp.addEventListener('pointerdown', e => { drag = true; move(e); });
window.addEventListener('pointerup', () => drag = false);
window.addEventListener('pointermove', e => { if (drag) move(e); });
window.addEventListener('resize', sizeTop);
