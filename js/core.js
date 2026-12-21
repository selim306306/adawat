/* أدوات — النواة: مساعدات + سجل الأدوات + التنقل + المفتاح + محرك الذكاء الاصطناعي */

/* ---------- مساعدات ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const VENDOR = 'vendor/';
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/\d/g, d => AR[+d]);

function fmtBytes(n) {
  if (!n) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0, v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return (v < 10 && i > 0 ? v.toFixed(1) : Math.round(v)) + ' ' + u[i];
}
const safeName = s => (s || 'file').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file';
const baseName = n => safeName((n || '').replace(/\.[^.]+$/, ''));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dl(blob, name) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { }
    ta.remove();
    return ok;
  }
}
function note(kind, text) {
  const d = document.createElement('p');
  d.className = 'note ' + kind;
  d.textContent = text;
  return d;
}
function el(html) {
  const d = document.createElement('div');
  d.innerHTML = html.trim();
  return d.firstElementChild;
}
function resItem(name, meta) {
  const d = el('<div class="res-item"><div class="ri-main"><div class="ri-name"></div><div class="ri-meta"></div></div></div>');
  $('.ri-name', d).textContent = name;
  $('.ri-meta', d).textContent = meta || '';
  return d;
}
function addDl(item, blob, name, label) {
  const b = document.createElement('button');
  b.className = 'btn sm primary';
  b.textContent = label || 'نزّل';
  b.onclick = () => dl(blob, name);
  item.appendChild(b);
  return b;
}
const _scripts = {};
function loadScript(src) {
  if (_scripts[src]) return _scripts[src];
  _scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = VENDOR + src; s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('مش قادر أنزّل مكتبة الشغل — اتأكد إن النت شغال'));
    document.head.appendChild(s);
  });
  return _scripts[src];
}
function setProg(box, pct, text) {
  if (!box) return;
  box.hidden = false;
  const bar = $('.bar i', box);
  if (bar) bar.style.width = Math.max(3, Math.min(100, Math.round(pct))) + '%';
  const t = $('.ptxt', box);
  if (t && text != null) t.textContent = text;
}
function hideProg(box) { if (box) box.hidden = true; }
function progressBox() { return el('<div class="prog" hidden><div class="bar"><i></i></div><span class="ptxt"></span></div>'); }
function canvasToBlob(cv, type, q) {
  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('فشل تحويل الصورة')), type, q));
}
function loadImageFrom(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('مش قادر أقرا الصورة')); };
    img.src = url;
  });
}
function fileLine(box, files) {
  if (!box) return;
  if (!files || !files.length) { box.hidden = true; box.innerHTML = ''; return; }
  const total = files.reduce((a, f) => a + f.size, 0);
  box.hidden = false;
  box.innerHTML = '<span></span><span class="sz"></span>';
  box.firstElementChild.textContent = files.length === 1 ? files[0].name : ar(files.length) + ' ملفات';
  box.lastElementChild.textContent = fmtBytes(total);
}
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- التخزين على الجهاز ---------- */
const LS = 'adawat.v2';
let cfg = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (_) { return {}; } })();
function saveCfg() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (_) { } }
function todayKey() { return new Date().toISOString().slice(0, 10); }
function usedToday() {
  if (!cfg.used || cfg.used.d !== todayKey()) return 0;
  return cfg.used.n || 0;
}
function bumpUsage() {
  const n = usedToday() + 1;
  cfg.used = { d: todayKey(), n };
  saveCfg();
  paintKeyChip();
}

/* ---------- سجل الأدوات ---------- */
const TOOLS = new Map();
const SECTIONS = [
  { id: 'ai', short: 'الذكاء', title: 'أدوات الذكاء الاصطناعي', sub: 'بمفتاح Gemini المجاني — محرك واحد، خمس أدوات' },
  { id: 'files', short: 'ملفات و PDF', title: 'ملفات و PDF', sub: 'ضغط ودمج وتدوير وقفل وأرقام صفحات، صور و ZIP — كله على جهازك', groups: ['PDF', 'صور', 'ملفات مضغوطة'] },
  { id: 'convert', short: 'تحويل', title: 'تحويل', sub: 'صوت وفيديو وبيانات — من صيغة لصيغة', groups: ['صوت وفيديو', 'بيانات ونصوص'] },
  { id: 'text', short: 'نصوص', title: 'نصوص', sub: 'عدّ وتنظيف وترتيب وبحث واستبدال — الصق النص وخلاص' },
  { id: 'calc', short: 'حسابات', title: 'حسابات', sub: 'آلة حاسبة، وحدات، تواريخ، BMI، زكاة، نسبة' },
  { id: 'lib', short: 'مكتبة', title: 'مكتبة', sub: 'ديوي وبطاقة كتاب وملصق كعب — شغل أخصائي المكتبات' },
  { id: 'security', short: 'أمان', title: 'أمان', sub: 'كلمات سر وتشفير و Hash — كله على جهازك' },
  { id: 'qr', short: 'QR', title: 'باركود QR', sub: 'توليد وقراءة — نص، واي فاي، جهة اتصال', groups: ['توليد', 'قراءة'] }
];
function tool(def) {
  const sec = SECTIONS.find(s => s.id === def.section);
  if (!sec) throw new Error('قسم غير معروف: ' + def.section);
  TOOLS.set(def.id, def);
  sec.tools = sec.tools || [];
  sec.tools.push(def);
}

const ICONS = {
  translate: '<path d="M4 6h9"/><path d="M8.5 6v1.5c0 3-1.6 5.6-4 7"/><path d="M6 11.5c.9 1.8 2.6 3 4.8 3.4"/><path d="M13 20l4-10 4 10"/><path d="M14.4 17h5.2"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="m4.5 17 4.4-4.2 3.1 2.8 3-2.6 4.5 4"/>',
  summary: '<path d="M5 5.5h14"/><path d="M5 10h14"/><path d="M5 14.5h9"/><path d="M5 19h6"/>',
  pen: '<path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13.5 6.5l4 4"/>',
  ask: '<path d="M20 12.5a7.5 7.5 0 0 1-10.8 6.7L4.5 20.5l1.4-4.4A7.5 7.5 0 1 1 20 12.5z"/><path d="M9.8 11.4a2.2 2.2 0 1 1 3 2.1v1.1"/>',
  pics: '<rect x="3.5" y="5.5" width="12" height="13" rx="2"/><path d="m4.5 16 3.4-3.2 2.4 2.1 2.2-1.9 3 2.6"/><path d="M18 8.5h2.5v11h-11"/>',
  imgpdf: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5"/><path d="m6.5 16 2.6-2.4 2 1.8 2-1.7 2.4 2"/>',
  merge: '<path d="M7 4v5.5a3 3 0 0 0 3 3h4"/><path d="M7 20v-5.5a3 3 0 0 1 3-3h4"/><path d="m12 10.2 2.5 2.3L12 14.8"/><path d="M17 8.5h3"/><path d="M17 15.5h3"/>',
  split: '<path d="M6 4v16"/><path d="M10 4v16" stroke-dasharray="2 2.4"/><path d="M14 5h6"/><path d="M14 10h6"/><path d="M14 15h6"/><path d="M14 20h6"/>',
  text: '<path d="M5 6h14"/><path d="M8 6v13"/><path d="M12.5 11h6.5"/><path d="M15.7 11v8"/>',
  qr: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M13.5 13.5h3v3h-3z"/><path d="M20.5 13.5v3"/><path d="M13.5 20.5h3"/><path d="M20.5 20.5h.5"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.2"/><path d="M3.5 10h17"/><path d="M8 3.5v4"/><path d="M16 3.5v4"/><path d="M8 14h3"/><path d="M8 17.5h7"/>',
  cake: '<path d="M4 20h16"/><path d="M5.5 20v-6.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2V20"/><path d="M12 8.5V11"/><path d="M12 4.5c1 1 1.4 1.7 1.4 2.4A1.4 1.4 0 0 1 12 8.3a1.4 1.4 0 0 1-1.4-1.4c0-.7.4-1.4 1.4-2.4z"/>',
  units: '<path d="M4 9h16"/><path d="M4 15h16"/><path d="M8 5.5v13"/><path d="M16 5.5v13"/><path d="M11 5.5v3"/><path d="M13 15.5v3"/>',
  zip: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.2"/><path d="M12 3.5v3"/><path d="M12 9v2"/><path d="M12 13.5v2"/><rect x="10.4" y="17" width="3.2" height="2.6" rx=".8"/>',
  audio: '<path d="M9 18V6.5l10-2v11"/><circle cx="6.6" cy="18.2" r="2.6"/><circle cx="16.6" cy="15.6" r="2.6"/>',
  gif: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.2"/><path d="M10.4 10.2a2.2 2.2 0 1 0 0 3.6V12h-1.3"/><path d="M13 10.2v3.6"/><path d="M15.2 13.8v-3.6h2.2"/><path d="M15.2 12.2h1.7"/>',
  scissors: '<circle cx="6.5" cy="6.5" r="2.4"/><circle cx="6.5" cy="17.5" r="2.4"/><path d="M8.6 8.2 19 17"/><path d="M8.6 15.8 19 7"/>',
  box: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8"/><path d="M8 13h5"/>',
  compress: '<path d="M9 4v5H4"/><path d="M15 20v-5h5"/><path d="M4 9l5-5"/><path d="M20 15l-5 5"/>',
  pdfimg: '<path d="M13 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M13 3.5v5h5"/><rect x="7.5" y="12" width="8" height="6" rx="1.2"/><circle cx="9.6" cy="14" r=".8"/>',
  rotate: '<path d="M4.5 9A8 8 0 0 1 20 12"/><path d="M4.5 4.5V9H9"/><rect x="8.5" y="13.5" width="7" height="6.5" rx="1.4"/>',
  pagenum: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7"/><path d="M8.5 12h4"/><path d="M12 17.5h4.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2.5"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.6-1.6"/><path d="M12 14.5v2.5"/>',
  crop: '<path d="M6 3v13a2 2 0 0 0 2 2h13"/><path d="M3 6h13a2 2 0 0 1 2 2v13"/>',
  watermark: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M7 16.5 17 8"/><path d="M7 12.5 17 4" opacity=".55"/>',
  heic: '<path d="M12 3.5 8 8h2.5v4h3V8H16z"/><path d="M4 15.5h16"/><path d="M6.5 19.5h11"/>',
  b64: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5v7"/><path d="M12 8.5v7"/><path d="M15.5 8.5v7"/>',
  csv: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17"/><path d="M9 9.5v10"/><path d="M15 9.5v10"/>',
  xls: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17"/><path d="M9 4.5v15"/><path d="M15 4.5v15"/>',
  counter: '<path d="M5 7h14"/><path d="M5 12h10"/><path d="M5 17h7"/><path d="M18 15.5v4"/><path d="M16 17.5h4"/>',
  textcase: '<path d="M4 18 8 6l4 12"/><path d="M5.5 14.5h5"/><path d="M15 7.5h4.5"/><path d="M17.2 7.5v10"/>',
  cleanup: '<path d="M6 6h12"/><path d="M6 11h8"/><path d="M6 16h5"/><path d="m15.5 15.5 4 4"/><path d="m19.5 15.5-4 4"/>',
  lines: '<path d="M4 6h16"/><path d="M4 10h16"/><path d="M4 14h16"/><path d="M4 18h10"/>',
  digits: '<path d="M5.5 5h4v14h-4z"/><path d="M14.5 5h4v14h-4z"/>',
  find: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/><path d="M8 10.5h5"/>',
  reverse: '<path d="M4 8h11"/><path d="M4 8l3-3"/><path d="M4 8l3 3"/><path d="M20 16H9"/><path d="M20 16l-3-3"/><path d="M20 16l-3 3"/>',
  calc: '<rect x="5" y="3.5" width="14" height="17" rx="2.4"/><path d="M8 8h8"/><path d="M8.6 12h.01"/><path d="M12 12h.01"/><path d="M15.4 12h.01"/><path d="M8.6 16h.01"/><path d="M12 16h.01"/><path d="M15.4 16h.01"/>',
  bmi: '<circle cx="12" cy="5.6" r="2.2"/><path d="M12 8v6"/><path d="M8 11h8"/><path d="M9 20l3-6 3 6"/><path d="M6 20h12"/>',
  zakat: '<path d="M12 4v16"/><path d="M6 20h12"/><path d="M4 9h16"/><path d="M4 9 2 14h4z"/><path d="M20 9l-2 5h4z"/>',
  percent: '<path d="M6 18 18 6"/><circle cx="7.5" cy="7.5" r="2.2"/><circle cx="16.5" cy="16.5" r="2.2"/>',
  dewey: '<path d="M4 19.5V4.5"/><rect x="6" y="6" width="4" height="13" rx=".8"/><rect x="11" y="6" width="4" height="13" rx=".8"/><rect x="16" y="8" width="3.5" height="11" rx=".8"/>',
  card: '<rect x="3.5" y="6" width="17" height="12" rx="1.8"/><path d="M7 10h7"/><path d="M7 13h4"/><path d="M17 10v4"/>',
  label: '<rect x="4" y="8" width="16" height="8" rx="1.2"/><path d="M7 11h6"/><path d="M7 13.5h3"/><path d="M17 10.5v3"/>',
  key2: '<circle cx="8" cy="12" r="3.4"/><path d="M11.4 12H20"/><path d="M17 12v3"/><path d="M14 12v2.2"/>',
  shield: '<path d="M12 3.5 19 6v6c0 4.2-2.9 7-7 8.5C7.9 19 5 16.2 5 12V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  hash: '<path d="M9 4 7.5 20"/><path d="M16.5 4 15 20"/><path d="M4 9h16"/><path d="M4 15h16"/>',
  wifi: '<path d="M4 9.5a12 12 0 0 1 16 0"/><path d="M7 13a8 8 0 0 1 10 0"/><path d="M10 16.4a4 4 0 0 1 4 0"/><path d="M12 20h.01"/>',
  vcard: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16.5c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5"/><path d="M15.5 10h3"/><path d="M15.5 13h3"/>',
  scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M20 16v2a2 2 0 0 1-2 2h-2"/><path d="M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M4 12h16"/>'
};

/* ---------- رسم الشبكة ---------- */
function renderGrid() {
  const g = $('#grid');
  g.innerHTML = '';
  let n = 0;
  SECTIONS.forEach(sec => {
    if (!sec.tools || !sec.tools.length) return;
    n += sec.tools.length;
    g.appendChild(el('<div class="sect-head" id="sec-' + sec.id + '"><h2>' + esc(sec.title) + '</h2><span class="sect-sub">' + esc(sec.sub) + '</span></div>'));
    if (sec.note) g.appendChild(el('<p class="sect-note">' + esc(sec.note) + '</p>'));
    const order = (sec.groups || []).slice();
    sec.tools.forEach(t => { if (t.group && !order.includes(t.group)) order.push(t.group); });
    const blocks = [];
    if (sec.tools.some(t => !t.group)) blocks.push({ name: '', tools: sec.tools.filter(t => !t.group) });
    order.forEach(name => {
      const list = sec.tools.filter(t => t.group === name);
      if (list.length) blocks.push({ name, tools: list });
    });
    blocks.forEach(block => {
      if (block.name) g.appendChild(el('<h3 class="grp">' + esc(block.name) + '</h3>'));
      const grid = el('<div class="grid"></div>');
      g.appendChild(grid);
      block.tools.forEach(t => {
      const b = el('<button class="card" type="button"></button>');
      b.dataset.tool = t.id;
      b.style.setProperty('--c1', t.c1);
      b.style.setProperty('--c2', t.c2);
      b.innerHTML = '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
        (ICONS[t.icon] || ICONS.box) + '</svg></span>' +
        '<span class="t">' + esc(t.name) + '</span><span class="d">' + esc(t.desc) + '</span>' +
        (t.badge ? '<span class="badge">' + esc(t.badge) + '</span>' : '');
      b.onclick = () => { location.hash = '#' + t.id; };
      grid.appendChild(b);
      });
    });
  });
  document.title = 'أدوات — كل الأدوات اللي محتاجها، على جهازك';
  const tag = $('#tagCount');
  if (tag) tag.textContent = ar(n) + ' أداة';
}

/* ---------- الشيتات ---------- */
let currentTool = null;
function openSheetEl(id) {
  ['tsheet', 'keysheet', 'aboutsheet'].forEach(x => { const e = $('#' + x); if (e) e.hidden = x !== id; });
  document.body.classList.add('locked');
}
function closeAllSheets() {
  ['tsheet', 'keysheet', 'aboutsheet'].forEach(x => { const e = $('#' + x); if (e) e.hidden = true; });
  document.body.classList.remove('locked');
  currentTool = null;
  paintTabs('');
}
function openTool(id) {
  const t = TOOLS.get(id);
  if (!t) return;
  currentTool = t;
  const body = $('#tsBody');
  body.innerHTML = '';
  body.scrollTop = 0;
  $('#tsTitle').textContent = t.name;
  const ico = $('#tsIcon');
  ico.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[t.icon] || ICONS.box) + '</svg>';
  ico.style.setProperty('--c1', t.c1);
  ico.style.setProperty('--c2', t.c2);
  openSheetEl('tsheet');
  paintTabs(t.section);
  try { t.render(body, t); }
  catch (e) {
    body.appendChild(note('bad', 'حصلت مشكلة في فتح الأداة: ' + e.message));
    console.error(e);
  }
}
function goHash(h) {
  if (location.hash === '#' + h) route();
  else location.hash = '#' + h;
}
function route() {
  const h = (location.hash || '').replace(/^#/, '');
  if (TOOLS.has(h)) { openTool(h); return; }
  if (h === 'key') { openKeySheet(); return; }
  if (h === 'about') { openAbout(); return; }
  closeAllSheets();
  if (SECTIONS.some(s => s.id === h)) {
    const sec = $('#sec-' + h);
    if (sec) window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' });
    paintTabs(h);
  }
}
function paintTabs(which) {
  $$('.tabbar button').forEach(b => b.classList.toggle('is-on', b.dataset.go === which));
}
$('#tsClose').onclick = () => { if (history.length > 1) history.back(); else location.hash = ''; };
$('#ksClose').onclick = () => { if (history.length > 1) history.back(); else location.hash = ''; };
$('#asClose').onclick = () => { if (history.length > 1) history.back(); else location.hash = ''; };
$$('.tabbar button').forEach(b => b.onclick = () => goHash(b.dataset.go));
window.addEventListener('hashchange', route);

/* ---------- شريحة المفتاح ---------- */
function hasKey() { return !!(cfg.key && cfg.key.length > 10); }
function paintKeyChip() {
  const c = $('#keyChip');
  if (!c) return;
  c.classList.toggle('ok', hasKey());
  c.classList.toggle('off', !hasKey());
  $('.klabel', c).textContent = hasKey() ? 'المفتاح شغال' : 'ضيف مفتاحك';
  c.onclick = () => goHash('key');
}
function maskKey(k) { return k ? k.slice(0, 4) + '••••••••' + k.slice(-3) : ''; }

/* ---------- محرك الذكاء الاصطناعي ---------- */
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
/* كل أسماء الموديلات هنا في مكان واحد. المجاني بس: 3.6/3.8 flash و 3.5/3.1 flash-lite.
   3.8-flash بيرجع 503 كتير دلوقتي، فبنبدأ بـ3.6 للصور. */
const MODELS = {
  text: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
  vision: ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']
};
const MAX_CHARS = 12000;

function apiError(status, data) {
  const msg = (data && data.error && data.error.message) || '';
  const e = new Error(msg || ('HTTP ' + status));
  e.status = status;
  if (status === 400 && /API key not valid|API_KEY_INVALID|api key expired/i.test(msg)) {
    e.ar = 'المفتاح مش صالح. اعمل مفتاح جديد من AI Studio وحطه تاني.';
    e.code = 'badkey';
  } else if (status === 401) {
    e.ar = 'المفتاح مش مقبول. لو لسه عملته، استنى دقيقة وجرّب تاني.';
    e.code = 'badkey';
  } else if (status === 403) {
    e.ar = 'المفتاح مالوش صلاحية على الخدمة، أو الخدمة مش متاحة في بلدك.';
    e.code = 'forbidden';
  } else if (status === 429) {
    e.ar = 'وصلت لحد الحصة المجانية دلوقتي. استنى شوية أو جرّب بكرة — اللي كتبته محفوظ زي ما هو.';
    e.code = 'quota';
  } else if (status === 503 || status === 500 || status === 502) {
    e.ar = 'الموديل مشغول دلوقتي عند Google. جرّب تاني بعد لحظات.';
    e.code = 'busy';
  } else if (status === 404) {
    e.ar = 'الموديل مش متاح للمفتاح ده.';
    e.code = 'nomodel';
  } else {
    e.ar = 'حصلت مشكلة في الاتصال بـGoogle. جرّب تاني.';
    e.code = 'other';
  }
  return e;
}
function extractText(data) {
  if (!data) return '';
  if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
  const parts = [];
  (data.steps || []).forEach(s => {
    if (s.type && s.type !== 'model_output') return;
    (s.content || []).forEach(c => { if (c.type === 'text' && c.text) parts.push(c.text); });
    if (typeof s.text === 'string') parts.push(s.text);
  });
  return parts.join('').trim();
}
async function callInteraction(model, { prompt, system, image, key, maxTokens }) {
  const input = image
    ? [{ type: 'text', text: prompt }, { type: 'image', data: image.data, mime_type: image.mime }]
    : prompt;
  const body = { model, input, store: false };
  if (system) body.system_instruction = system;
  if (maxTokens) body.generation_config = { max_output_tokens: maxTokens };
  const ac = new AbortController();
  const to = setTimeout(() => ac.abort(), 120000);
  let r;
  try {
    r = await fetch(API_BASE + '/interactions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: ac.signal
    });
  } catch (err) {
    clearTimeout(to);
    const e = new Error('network');
    e.code = 'network';
    e.ar = 'مفيش اتصال بالنت، أو الطلب اتقطع. اتأكد من النت وجرّب تاني.';
    throw e;
  }
  clearTimeout(to);
  const raw = await r.text();
  let data = null;
  try { data = JSON.parse(raw); } catch (_) { }
  if (!r.ok) throw apiError(r.status, data);
  const text = extractText(data);
  if (!text) {
    const e = new Error('empty');
    e.code = 'empty';
    e.ar = 'الموديل رجع رد فاضي. جرّب تاني أو قصّر النص.';
    throw e;
  }
  return { text, model: (data && data.model) || model };
}
async function aiGenerate(opts) {
  const key = cfg.key;
  if (!key) { const e = new Error('nokey'); e.code = 'nokey'; e.ar = 'محتاج مفتاح Gemini الأول.'; throw e; }
  const chain = (opts.image ? MODELS.vision : MODELS.text).slice();
  let lastErr = null;
  for (let i = 0; i < Math.min(2, chain.length); i++) {
    try {
      return await callInteraction(chain[i], Object.assign({}, opts, { key }));
    } catch (err) {
      lastErr = err;
      const retriable = err.code === 'busy' || err.code === 'nomodel' || err.code === 'quota';
      if (!retriable) throw err;
      if (err.code === 'quota' && i > 0) throw err;
    }
  }
  throw lastErr;
}
async function testKey(key) {
  const r = await fetch(API_BASE + '/models', { headers: { 'x-goog-api-key': key } });
  const raw = await r.text();
  let data = null;
  try { data = JSON.parse(raw); } catch (_) { }
  if (!r.ok) throw apiError(r.status, data);
  const models = ((data && data.models) || []).map(m => (m.name || '').replace('models/', ''));
  const got = await callInteraction('gemini-3.5-flash-lite', { prompt: 'اكتب كلمة: تمام', key, maxTokens: 30 });
  return { models, text: got.text };
}

/* ---------- شيت المفتاح ---------- */
function openKeySheet() { renderKeySheet(); openSheetEl('keysheet'); paintTabs('key'); }
function renderKeySheet() {
  const b = $('#ksBody');
  b.innerHTML = '';
  if (hasKey()) {
    b.appendChild(el(
      '<div class="stack">' +
      '<div class="note ok" style="margin:0"><strong>المفتاح متحفظ على الجهاز ده وشغال.</strong><br>' +
      'المفتاح: <span dir="ltr" style="font-weight:700">' + esc(maskKey(cfg.key)) + '</span>' +
      (cfg.keyTested ? '<br><small>آخر اختبار ناجح: ' + esc(cfg.keyTested) + '</small>' : '') +
      '</div>' +
      '<div class="kv"><b>طلبات النهارده</b><span>' + ar(usedToday()) + ' طلب</span></div>' +
      '</div>'
    ));
    const row = el('<div class="mini" style="margin-top:12px"></div>');
    const testBtn = el('<button type="button">اختبر المفتاح تاني</button>');
    const forgetBtn = el('<button type="button" style="color:#b42318;border-color:#f0c2be">انسَ المفتاح</button>');
    row.appendChild(testBtn);
    row.appendChild(forgetBtn);
    b.appendChild(row);
    const out = el('<div class="out" hidden></div>');
    b.appendChild(out);
    testBtn.onclick = async () => {
      testBtn.disabled = true;
      out.hidden = false;
      out.innerHTML = '<div class="out-body loading">بختبر المفتاح… <span class="dots"><i></i><i></i><i></i></span></div>';
      try {
        await testKey(cfg.key);
        cfg.keyTested = new Date().toLocaleString('ar-EG');
        saveCfg();
        out.innerHTML = '<div class="out-body">المفتاح شغال ✓</div>';
        renderKeySheet();
      } catch (err) {
        out.innerHTML = '<div class="out-body">' + esc(err.ar || err.message) + '</div>';
      } finally { testBtn.disabled = false; }
    };
    forgetBtn.onclick = () => {
      delete cfg.key; delete cfg.keyTested;
      saveCfg();
      paintKeyChip();
      toast('المفتاح اتمسح من الجهاز.');
      renderKeySheet();
    };
    b.appendChild(el('<div class="warnbox">المفتاح متخزن في متصفح الجهاز ده بس. لو مسحت بيانات المتصفح أو استخدمت وضع التخفي، هتحتاج تحطه تاني. ولو الجهاز مشترك، امسحه بعد ما تخلص.</div>'));
    return;
  }

  b.appendChild(el(
    '<p class="lead" style="font-size:12.5px;color:var(--muted);line-height:1.8;margin:0 0 12px">' +
    'أدوات الذكاء الاصطناعي بتشتغل بمفتاح Gemini المجاني بتاعك. المفتاح بيتحفظ على جهازك، ومبيتبعتش لأي حد غير Google.</p>'
  ));
  b.appendChild(el(
    '<div class="steps3">' +
    '<div class="step3"><span class="n">١</span><span>افتح <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> وسجّل بحساب Google.</span></div>' +
    '<div class="step3"><span class="n">٢</span><span>اضغط <b>Create API key</b> وانسخ المفتاح اللي هيظهرلك.</span></div>' +
    '<div class="step3"><span class="n">٣</span><span>ارجع هنا، الصق المفتاح تحت، واضغط <b>اختبر واحفظ</b>.</span></div>' +
    '</div>'
  ));
  const box = el('<div class="stack"></div>');
  const inp = el('<input class="inp" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="AIza...">');
  inp.setAttribute('aria-label', 'مفتاح Gemini');
  box.appendChild(inp);
  const btn = el('<button class="go" type="button">اختبر واحفظ</button>');
  box.appendChild(btn);
  b.appendChild(box);
  const out = el('<div class="out" hidden></div>');
  b.appendChild(out);
  b.appendChild(el('<div class="warnbox">' +
    '<b>قبل ما تبدأ:</b> المفاتيح الجديدة من AI Studio ممكن تاخد لحد دقيقة عشان تشتغل — لو ظهر «المفتاح مش صالح» استنى دقيقة وجرّب تاني.<br>' +
    'المفتاح المربوط بمشروع عليه فوترة ممكن يتحاسب على الاستخدام. لو عايز تفضل مجاني، استخدم مشروع من غير فوترة.<br>' +
    'النسخة المجانية ممكن Google تستخدم المحتوى لتحسين خدماتها — مترفعش بطايق أو صور خاصة.' +
    '</div>'));
  btn.onclick = async () => {
    const k = inp.value.trim();
    if (!k) { inp.focus(); return; }
    btn.disabled = true;
    out.hidden = false;
    out.innerHTML = '<div class="out-body loading">بختبر المفتاح… <span class="dots"><i></i><i></i><i></i></span></div>';
    try {
      const res = await testKey(k);
      cfg.key = k;
      cfg.keyTested = new Date().toLocaleString('ar-EG');
      saveCfg();
      paintKeyChip();
      out.innerHTML = '<div class="out-body">المفتاح شغال ✓ — رد الموديل: ' + esc(res.text.slice(0, 60)) + '</div>';
      toast('المفتاح اتحفظ على جهازك.');
      setTimeout(() => { if (currentTool) { const id = currentTool.id; openTool(id); } }, 400);
      renderKeySheet();
    } catch (err) {
      out.innerHTML = '<div class="out-body">' + esc(err.ar || err.message) + '</div>';
    } finally { btn.disabled = false; }
  };
}

/* ---------- عن الصفحة ---------- */
function openAbout() {
  const b = $('#asBody');
  b.innerHTML = '';
  b.appendChild(el(
    '<div class="stack">' +
    '<div class="about-item"><b>أدوات</b><span>ذكاء اصطناعي مجاني بمفتاحك، وأدوات سريعة بلا تسجيل. صفحة واحدة، عربي، على الموبايل الأول.</span></div>' +
    '<div class="about-item"><b>المفتاح</b><span>مفتاح Gemini بتاعك بيتحفظ في متصفح جهازك بس، ومبيتبعتش إلا لـ generativelanguage.googleapis.com. مفيش سيرفر بيعدّي عليه الكلام.</span></div>' +
    '<div class="about-item"><b>الملفات</b><span>الصور وملفات PDF بتتحول على جهازك (canvas و pdf-lib) ومبتترفعش لأي مكان.</span></div>' +
    '<div class="about-item"><b>الحصة</b><span>كل ضغطة = طلب واحد من حصتك المجانية عند Google. لو خلصت، الصفحة بتقولك وتسيبلك اللي كتبته زي ما هو.</span></div>' +
    '<div class="about-item"><b>الأدوات الثقيلة</b><span>ZIP وتحويل الصوت/الفيديو وإزالة الخلفية بتنزّل محركها أول مرة — عشان كده محطوطة لوحدها.</span></div>' +
    '</div>'
  ));
  const row = el('<div class="mini" style="margin-top:12px"></div>');
  const reset = el('<button type="button" style="color:#b42318;border-color:#f0c2be">امسح كل الإعدادات والمفتاح</button>');
  row.appendChild(reset);
  b.appendChild(row);
  reset.onclick = () => {
    try { localStorage.removeItem(LS); } catch (_) { }
    cfg = {};
    paintKeyChip();
    toast('اتمسح كله — هرجع للصفحة من الأول.');
    setTimeout(() => { location.hash = ''; location.reload(); }, 600);
  };
}

/* ---------- شرايط الأقسام ---------- */
function renderChips() {
  const c = $('#chips');
  if (!c) return;
  const hdr = $('header.top');
  if (hdr) document.documentElement.style.setProperty('--hh', hdr.offsetHeight + 'px');
  c.innerHTML = '';
  requestAnimationFrame(() => document.documentElement.style.setProperty('--chh', c.offsetHeight + 'px'));
  SECTIONS.forEach(sec => {
    if (!sec.tools || !sec.tools.length) return;
    const b = el('<button type="button" class="chip">' + esc(sec.short || sec.title) + '<i>' + ar(sec.tools.length) + '</i></button>');
    b.onclick = () => {
      const head = $('#sec-' + sec.id);
      if (head) {
        head.scrollIntoView({ behavior: 'smooth', block: 'start' });
        $$('.chip', c).forEach(x => x.classList.toggle('is-on', x === b));
      }
    };
    c.appendChild(b);
  });
}

/* ---------- بدء ---------- */
function initApp() {
  renderGrid();
  renderChips();
  paintKeyChip();
  route();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
else initApp();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const open = ['tsheet', 'keysheet', 'aboutsheet'].some(x => !$('#' + x).hidden);
    if (open) { if (history.length > 1) history.back(); else location.hash = ''; }
  }
});
