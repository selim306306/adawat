/* أدوات — كل الشغل في المتصفح */

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const VENDOR = 'vendor/';
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

function fmtBytes(n) {
  if (n === 0) return '0 B';
  if (!n) return '';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0, v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return (v < 10 && i > 0 ? v.toFixed(1) : Math.round(v)) + ' ' + u[i];
}
function safeName(s) {
  return (s || 'file').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file';
}
function baseName(name) { return safeName((name || '').replace(/\.[^.]+$/, '')); }
function dl(blob, name) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
const _scripts = {};
function loadScript(src) {
  if (_scripts[src]) return _scripts[src];
  _scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = VENDOR + src; s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('تعذر تحميل أداة مساعدة'));
    document.head.appendChild(s);
  });
  return _scripts[src];
}
function setProg(el, pct, text) {
  if (!el) return;
  el.hidden = false;
  const bar = el.querySelector('.bar i');
  if (bar) bar.style.width = Math.max(3, Math.min(100, Math.round(pct))) + '%';
  const t = el.querySelector('.ptxt');
  if (t && text != null) t.textContent = text;
}
function hideProg(el) { if (el) el.hidden = true; }
function note(kind, text) {
  const d = document.createElement('p');
  d.className = 'note ' + kind;
  d.textContent = text;
  return d;
}
function resItem(name, meta) {
  const d = document.createElement('div');
  d.className = 'res-item';
  d.innerHTML = '<div class="ri-main"><div class="ri-name"></div><div class="ri-meta"></div></div>';
  $('.ri-name', d).textContent = name;
  $('.ri-meta', d).textContent = meta || '';
  return d;
}
function addDownloadButton(item, blob, name, label) {
  const b = document.createElement('button');
  b.className = 'btn sm primary';
  b.textContent = label || 'نزّل';
  b.onclick = () => dl(blob, name);
  item.appendChild(b);
  return b;
}

/* ---------------- router ---------------- */
const panels = $$('.panel');
const cards = $$('.card');
function openTool(id) {
  panels.forEach(p => { p.hidden = p.id !== 'panel-' + id; });
  cards.forEach(c => c.classList.toggle('is-on', c.dataset.tool === id));
  const p = $('#panel-' + id);
  if (p) {
    p.hidden = false;
    const y = p.getBoundingClientRect().top + window.scrollY - 66;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
  try { cfg.lastTool = id; saveCfg(); markLast(); } catch (_) { }
}
function closeAll() {
  panels.forEach(p => p.hidden = true);
  cards.forEach(c => c.classList.remove('is-on'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
cards.forEach(c => c.addEventListener('click', () => openTool(c.dataset.tool)));
$$('[data-close]').forEach(b => b.addEventListener('click', closeAll));

/* tabs */
function wireTabs(attr, paneAttr, prefix) {
  const tabs = $$('[' + attr + ']');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('is-on', x === t));
    const on = t.getAttribute(attr);
    $$('[' + paneAttr + ']').forEach(p => { p.hidden = p.id !== prefix + on; });
  }));
}
wireTabs('data-ctab', 'data-cpane', 'cp-');
wireTabs('data-ztab', 'data-zpane', 'zp-');
wireTabs('data-qtab', 'data-qpane', 'qp-');
wireTabs('data-ptab', 'data-ppane', 'pp-');

/* drop-zone visual feedback */
$$('.drop').forEach(dz => {
  ['dragenter', 'dragover'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', ev => {
    const inp = dz.querySelector('input[type=file]');
    if (!inp || !ev.dataTransfer || !ev.dataTransfer.files.length) return;
    try { inp.files = ev.dataTransfer.files; } catch (_) { }
    inp.dispatchEvent(new Event('change'));
  });
});

/* ---------------- audio engine ---------------- */
function audioCtx() {
  const C = window.AudioContext || window.webkitAudioContext;
  return new C();
}
async function decodeAudioFile(file) {
  const ab = await file.arrayBuffer();
  const ctx = audioCtx();
  try {
    return await ctx.decodeAudioData(ab);
  } finally { ctx.close && ctx.close(); }
}
async function resampleBuffer(buf, sr) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const off = new C(Math.min(2, buf.numberOfChannels), Math.max(1, Math.ceil(buf.duration * sr)), sr);
  const src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  return await off.startRendering();
}
function floatTo16(f) {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const s = Math.max(-1, Math.min(1, f[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
async function encodeMp3(buf, kbps, onp) {
  await loadScript('lame.min.js');
  if (typeof lamejs === 'undefined') throw new Error('تعذر تحميل محرك MP3');
  let b = buf;
  if (!MP3_RATES.includes(Math.round(b.sampleRate))) b = await resampleBuffer(b, 44100);
  const sr = Math.round(b.sampleRate);
  const ch = Math.min(2, b.numberOfChannels);
  const enc = new lamejs.Mp3Encoder(ch, sr, kbps);
  const L = b.getChannelData(0);
  const R = ch > 1 ? b.getChannelData(1) : null;
  const chunks = [];
  const BLOCK = 1152 * 24;
  const total = L.length;
  for (let i = 0; i < total; i += BLOCK) {
    const len = Math.min(BLOCK, total - i);
    const l = floatTo16(L.subarray(i, i + len));
    const m = ch > 1 ? enc.encodeBuffer(l, floatTo16(R.subarray(i, i + len))) : enc.encodeBuffer(l);
    if (m.length) chunks.push(new Int8Array(m));
    if (onp) { onp(i / total); await nextFrame(); }
  }
  const end = enc.flush();
  if (end.length) chunks.push(new Int8Array(end));
  if (onp) onp(1);
  return new Blob(chunks, { type: 'audio/mpeg' });
}
function encodeWav(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, frames = buf.length;
  const bytes = frames * ch * 2;
  const ab = new ArrayBuffer(44 + bytes);
  const v = new DataView(ab);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); w(8, 'WAVE');
  w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, ch, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, bytes, true);
  const chans = [];
  for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

/* ---------------- image engine ---------------- */
function loadImageFrom(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('مش قادر أقرا الصورة')); };
    img.src = url;
  });
}
function canvasToBlob(cv, type, q) {
  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('فشل تحويل الصورة')), type, q));
}
async function renderImage(file, type, quality, maxW) {
  const { img, url } = await loadImageFrom(file);
  let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (maxW && w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  if (type === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(url);
  const blob = await canvasToBlob(cv, type, quality);
  return { blob, w, h };
}
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/* ---------------- tool 1: video download (external) ---------------- */
/* static page = no server, so this one is a link out (handled in HTML) */

/* ---------------- tool 2: convert ---------------- */
const v2a = { file: null };
$('#v2a-in').addEventListener('change', e => {
  v2a.file = e.target.files[0] || null;
  const fl = $('#v2a-file');
  if (!v2a.file) { fl.hidden = true; $('#v2a-go').disabled = true; return; }
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = v2a.file.name;
  fl.lastChild.textContent = fmtBytes(v2a.file.size);
  $('#v2a-go').disabled = false;
  $('#v2a-out').hidden = true;
});
$('#v2a-go').addEventListener('click', async () => {
  const btn = $('#v2a-go'), prog = $('#v2a-prog'), out = $('#v2a-out');
  if (!v2a.file) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  const kbps = +$('#v2a-br').value;
  try {
    setProg(prog, 5, 'بقرا الفيديو…');
    const buf = await decodeAudioFile(v2a.file);
    setProg(prog, 20, 'بستخرج الصوت…');
    const blob = await encodeMp3(buf, kbps, p => setProg(prog, 20 + p * 75, 'بحوّل MP3… ' + Math.round(p * 100) + '%'));
    const name = baseName(v2a.file.name) + '.mp3';
    setProg(prog, 100, 'خلص — ' + fmtBytes(blob.size));
    out.hidden = false;
    const item = resItem(name, fmtBytes(blob.size) + ' · ' + Math.round(buf.duration) + ' ثانية · ' + kbps + ' kbps');
    const au = document.createElement('audio');
    au.controls = true; au.src = URL.createObjectURL(blob);
    au.style.gridColumn = '1 / -1';
    item.querySelector('.ri-main').appendChild(au);
    addDownloadButton(item, blob, name, 'نزّل MP3');
    out.appendChild(item);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش عارف أقرا الصوت من الفيديو ده. جرّب mp4 أو mov، أو حوّل الفيديو الأول. (' + err.message + ')'));
  } finally {
    btn.disabled = false;
    setTimeout(() => hideProg(prog), 1200);
  }
});

const a2a = { file: null };
$('#a2a-in').addEventListener('change', e => {
  a2a.file = e.target.files[0] || null;
  const fl = $('#a2a-file');
  if (!a2a.file) { fl.hidden = true; $('#a2a-go').disabled = true; return; }
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = a2a.file.name;
  fl.lastChild.textContent = fmtBytes(a2a.file.size);
  $('#a2a-go').disabled = false;
  $('#a2a-out').hidden = true;
});
$('#a2a-fmt').addEventListener('change', e => {
  $('#a2a-br-wrap').style.display = e.target.value === 'mp3' ? '' : 'none';
});
$('#a2a-go').addEventListener('click', async () => {
  const btn = $('#a2a-go'), prog = $('#a2a-prog'), out = $('#a2a-out');
  if (!a2a.file) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  const fmt = $('#a2a-fmt').value;
  try {
    setProg(prog, 8, 'بقرا الملف…');
    const buf = await decodeAudioFile(a2a.file);
    setProg(prog, 25, 'بكتب الملف…');
    let blob, name, meta;
    if (fmt === 'mp3') {
      const kbps = +$('#a2a-br').value;
      blob = await encodeMp3(buf, kbps, p => setProg(prog, 25 + p * 70, 'بحوّل MP3… ' + Math.round(p * 100) + '%'));
      name = baseName(a2a.file.name) + '.mp3';
      meta = fmtBytes(blob.size) + ' · ' + Math.round(buf.duration) + ' ثانية · ' + kbps + ' kbps';
    } else {
      blob = encodeWav(buf);
      name = baseName(a2a.file.name) + '.wav';
      meta = fmtBytes(blob.size) + ' · ' + Math.round(buf.duration) + ' ثانية · WAV';
      setProg(prog, 95, 'بكتب WAV…');
    }
    setProg(prog, 100, 'خلص');
    out.hidden = false;
    const item = resItem(name, meta);
    const au = document.createElement('audio');
    au.controls = true; au.src = URL.createObjectURL(blob);
    item.querySelector('.ri-main').appendChild(au);
    addDownloadButton(item, blob, name, 'نزّل');
    out.appendChild(item);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'الملف ده مش مقروء كصوت. (' + err.message + ')'));
  } finally {
    btn.disabled = false;
    setTimeout(() => hideProg(prog), 1200);
  }
});

const i2i = { files: [] };
$('#i2i-in').addEventListener('change', e => {
  i2i.files = Array.from(e.target.files || []);
  const fl = $('#i2i-file');
  if (!i2i.files.length) { fl.hidden = true; $('#i2i-go').disabled = true; return; }
  const total = i2i.files.reduce((a, f) => a + f.size, 0);
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = i2i.files.length === 1 ? i2i.files[0].name : i2i.files.length + ' صور';
  fl.lastChild.textContent = fmtBytes(total);
  $('#i2i-go').disabled = false;
  $('#i2i-out').hidden = true;
});
$('#i2i-q').addEventListener('input', e => { $('#i2i-q-val').textContent = e.target.value; });
$('#i2i-fmt').addEventListener('change', e => {
  $('#i2i-q-wrap').style.display = e.target.value === 'image/png' ? 'none' : '';
});
$('#i2i-go').addEventListener('click', async () => {
  const btn = $('#i2i-go'), prog = $('#i2i-prog'), out = $('#i2i-out');
  if (!i2i.files.length) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  const type = $('#i2i-fmt').value;
  const q = +$('#i2i-q').value;
  const done = [];
  try {
    for (let i = 0; i < i2i.files.length; i++) {
      const f = i2i.files[i];
      setProg(prog, (i / i2i.files.length) * 100, 'بحوّل ' + (i + 1) + ' من ' + i2i.files.length);
      const { blob, w, h } = await renderImage(f, type, q, 0);
      done.push({ name: baseName(f.name) + '.' + EXT[type], blob, w, h, orig: f.size });
      await nextFrame();
    }
    setProg(prog, 100, 'خلص');
    out.hidden = false;
    done.forEach(d => {
      const item = resItem(d.name, d.w + '×' + d.h + ' · ' + fmtBytes(d.blob.size) + ' (كان ' + fmtBytes(d.orig) + ')');
      const th = document.createElement('img');
      th.className = 'thumb';
      th.src = URL.createObjectURL(d.blob);
      item.prepend(th);
      addDownloadButton(item, d.blob, d.name);
      out.appendChild(item);
    });
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'حصلت مشكلة في صورة من الصور: ' + err.message));
  } finally {
    btn.disabled = false;
    setTimeout(() => hideProg(prog), 1200);
  }
});

/* ---------------- tool 3: compress + zip ---------------- */
const zimg = { files: [] };
$('#z-img-in').addEventListener('change', e => {
  zimg.files = Array.from(e.target.files || []);
  const fl = $('#z-img-file');
  if (!zimg.files.length) { fl.hidden = true; $('#z-go').disabled = true; return; }
  const total = zimg.files.reduce((a, f) => a + f.size, 0);
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = zimg.files.length === 1 ? zimg.files[0].name : zimg.files.length + ' صور';
  fl.lastChild.textContent = fmtBytes(total);
  $('#z-go').disabled = false;
  $('#z-out').hidden = true;
});
$('#z-q').addEventListener('input', e => { $('#z-q-val').textContent = e.target.value; });
$('#z-go').addEventListener('click', async () => {
  const btn = $('#z-go'), prog = $('#z-prog'), out = $('#z-out');
  if (!zimg.files.length) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  const q = +$('#z-q').value;
  const maxW = +$('#z-w').value;
  const done = [];
  try {
    await loadScript('jszip.min.js');
    for (let i = 0; i < zimg.files.length; i++) {
      const f = zimg.files[i];
      setProg(prog, (i / zimg.files.length) * 90, 'بضغط ' + (i + 1) + ' من ' + zimg.files.length);
      const { blob, w, h } = await renderImage(f, 'image/jpeg', q, maxW);
      done.push({ name: baseName(f.name) + '.jpg', blob, w, h, orig: f.size });
      await nextFrame();
    }
    const totalOrig = done.reduce((a, d) => a + d.orig, 0);
    const totalNew = done.reduce((a, d) => a + d.blob.size, 0);
    setProg(prog, 100, 'خلص');
    out.hidden = false;
    out.appendChild(note('ok', 'الحجم قبل: ' + fmtBytes(totalOrig) + ' — بعد: ' + fmtBytes(totalNew) +
      ' (وفّرت ' + Math.max(0, Math.round((1 - totalNew / totalOrig) * 100)) + '%)'));
    done.forEach(d => {
      const item = resItem(d.name, d.w + '×' + d.h + ' · ' + fmtBytes(d.orig) + ' → ' + fmtBytes(d.blob.size));
      const th = document.createElement('img');
      th.className = 'thumb'; th.src = URL.createObjectURL(d.blob);
      item.prepend(th);
      addDownloadButton(item, d.blob, d.name);
      out.appendChild(item);
    });
    if (done.length > 1) {
      const zip = new JSZip();
      done.forEach(d => zip.file(d.name, d.blob));
      const zblob = await zip.generateAsync({ type: 'blob' }, m => setProg(prog, m.percent, 'بجمع ZIP…'));
      const zb = document.createElement('button');
      zb.className = 'btn primary'; zb.textContent = 'نزّل الكل ZIP (' + fmtBytes(zblob.size) + ')';
      zb.onclick = () => dl(zblob, 'صور-مضغوطة.zip');
      out.appendChild(zb);
    }
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
  } finally {
    btn.disabled = false;
    setTimeout(() => hideProg(prog), 1200);
  }
});

const zmk = { files: [] };
$('#z-mk-in').addEventListener('change', e => {
  zmk.files = Array.from(e.target.files || []);
  const fl = $('#z-mk-file');
  if (!zmk.files.length) { fl.hidden = true; $('#z-mk-go').disabled = true; return; }
  const total = zmk.files.reduce((a, f) => a + f.size, 0);
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = zmk.files.length + ' ملف';
  fl.lastChild.textContent = fmtBytes(total);
  $('#z-mk-go').disabled = false;
  $('#z-mk-out').hidden = true;
});
$('#z-mk-go').addEventListener('click', async () => {
  const btn = $('#z-mk-go'), prog = $('#z-mk-prog'), out = $('#z-mk-out');
  if (!zmk.files.length) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  try {
    await loadScript('jszip.min.js');
    const zip = new JSZip();
    const used = new Set();
    zmk.files.forEach(f => {
      let n = safeName(f.name);
      let k = 1;
      while (used.has(n)) { n = baseName(f.name) + '-' + (++k) + (f.name.match(/\.[^.]+$/) || [''])[0]; }
      used.add(n);
      zip.file(n, f);
    });
    const blob = await zip.generateAsync(
      { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
      m => setProg(prog, m.percent, 'بضغط… ' + Math.round(m.percent) + '%')
    );
    const name = safeName($('#z-mk-name').value || 'ملفات') + '.zip';
    out.hidden = false;
    out.appendChild(note('ok', zmk.files.length + ' ملف في ZIP واحد — ' + fmtBytes(blob.size)));
    const item = resItem(name, fmtBytes(blob.size));
    addDownloadButton(item, blob, name, 'نزّل ZIP');
    out.appendChild(item);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أعمل ZIP: ' + err.message));
  } finally {
    btn.disabled = false;
    setTimeout(() => hideProg(prog), 1200);
  }
});

let zipOpen = null;
$('#z-op-in').addEventListener('change', async e => {
  const f = e.target.files[0];
  const fl = $('#z-op-file'), out = $('#z-op-out'), prog = $('#z-op-prog');
  if (!f) { fl.hidden = true; out.hidden = true; return; }
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = f.name;
  fl.lastChild.textContent = fmtBytes(f.size);
  out.hidden = true; out.innerHTML = '';
  try {
    await loadScript('jszip.min.js');
    setProg(prog, 40, 'بفتح الملف…');
    const zip = await JSZip.loadAsync(f);
    zipOpen = zip;
    const entries = Object.values(zip.files).filter(x => !x.dir);
    const total = entries.reduce((a, x) => a + (x._data ? x._data.uncompressedSize : 0), 0);
    setProg(prog, 100, 'خلص');
    out.hidden = false;
    out.appendChild(note('ok', entries.length + ' ملف جوه الـ ZIP' + (total ? ' — ' + fmtBytes(total) : '')));
    const list = document.createElement('div');
    list.className = 'result';
    entries.slice(0, 300).forEach(x => {
      const item = resItem(x.name, '');
      const b = document.createElement('button');
      b.className = 'btn sm';
      b.textContent = 'نزّل';
      b.onclick = async () => {
        b.disabled = true; b.textContent = '…';
        const blob = await x.async('blob');
        dl(blob, safeName(x.name.split('/').pop()));
        b.disabled = false; b.textContent = 'نزّل';
      };
      item.appendChild(b);
      list.appendChild(item);
    });
    if (entries.length > 300) list.appendChild(note('warn', 'فيه ' + (entries.length - 300) + ' ملف كمان مش معروضين.'));
    out.appendChild(list);
    if (entries.length) {
      const all = document.createElement('button');
      all.className = 'btn primary';
      all.textContent = 'نزّل الكل (' + entries.length + ')';
      all.onclick = async () => {
        all.disabled = true;
        for (let i = 0; i < entries.length; i++) {
          all.textContent = 'بنزّل ' + (i + 1) + ' من ' + entries.length;
          const x = entries[i];
          const blob = await x.async('blob');
          dl(blob, safeName(x.name.split('/').pop()));
          await new Promise(r => setTimeout(r, 350));
        }
        all.textContent = 'خلص';
        all.disabled = false;
      };
      out.appendChild(all);
    }
    setTimeout(() => hideProg(prog), 900);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'الملف ده مش ZIP سليم. (' + err.message + ')'));
    hideProg(prog);
  }
});

/* ---------------- tool 4: QR ---------------- */
$('#q-go').addEventListener('click', async () => {
  const out = $('#q-out');
  const text = $('#q-text').value.trim();
  out.hidden = false; out.innerHTML = '';
  if (!text) { out.appendChild(note('warn', 'اكتب حاجة الأول.')); return; }
  try {
    await loadScript('qrcode.min.js');
    const size = +$('#q-size').value;
    const color = $('#q-color').value || '#0b1224';
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:-9999px;top:0';
    document.body.appendChild(box);
    new QRCode(box, {
      text: text,
      width: size, height: size,
      colorDark: color, colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
    await new Promise(r => setTimeout(r, 60));
    const cv = box.querySelector('canvas');
    let blob;
    if (cv) {
      blob = await canvasToBlob(cv, 'image/png');
    } else {
      const img = box.querySelector('img');
      if (!img) throw new Error('مش قادر أرسم الباركود');
      blob = await (await fetch(img.src)).blob();
    }
    box.remove();
    const wrap = document.createElement('div');
    wrap.className = 'qr-preview';
    const im = document.createElement('img');
    im.src = URL.createObjectURL(blob);
    wrap.appendChild(im);
    out.appendChild(wrap);
    const item = resItem('QR · ' + size + 'px', fmtBytes(blob.size));
    addDownloadButton(item, blob, 'QR.png', 'نزّل PNG');
    out.appendChild(item);
  } catch (err) {
    out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
  }
});

function qrDecodeImage(img) {
  const cv = document.createElement('canvas');
  const scale = Math.min(1, 1400 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  cv.width = Math.round((img.naturalWidth || img.width) * scale);
  cv.height = Math.round((img.naturalHeight || img.height) * scale);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const d = ctx.getImageData(0, 0, cv.width, cv.height);
  return jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
}
async function showQrResult(text) {
  const out = $('#q-read-out');
  out.hidden = false; out.innerHTML = '';
  out.appendChild(note('ok', 'النص اللي في الباركود:'));
  const box = document.createElement('textarea');
  box.className = 'txt-out'; box.style.minHeight = '90px';
  box.value = text; box.readOnly = true; box.dir = 'auto';
  out.appendChild(box);
  const row = document.createElement('div');
  row.className = 'row';
  const cp = document.createElement('button');
  cp.className = 'btn'; cp.textContent = 'انسخ';
  cp.onclick = async () => {
    try { await navigator.clipboard.writeText(text); cp.textContent = 'اتنسخ ✓'; }
    catch (_) { box.select(); document.execCommand('copy'); cp.textContent = 'اتنسخ ✓'; }
    setTimeout(() => cp.textContent = 'انسخ', 1500);
  };
  row.appendChild(cp);
  if (/^https?:\/\//i.test(text)) {
    const a = document.createElement('a');
    a.className = 'btn primary'; a.href = text; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'افتح الرابط ↗';
    row.appendChild(a);
  }
  out.appendChild(row);
}
$('#q-in').addEventListener('change', async e => {
  const f = e.target.files[0];
  const out = $('#q-read-out');
  if (!f) return;
  out.hidden = false; out.innerHTML = '';
  out.appendChild(note('warn', 'بقرا الصورة…'));
  try {
    await loadScript('jsqr.js');
    const { img, url } = await loadImageFrom(f);
    const code = qrDecodeImage(img);
    URL.revokeObjectURL(url);
    if (!code) { out.innerHTML = ''; out.appendChild(note('bad', 'مفيش QR واضح في الصورة. جرّب صورة أوضح أو قريّبة أكتر.')); return; }
    await showQrResult(code.data);
  } catch (err) {
    out.innerHTML = '';
    out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
  }
});

let camStream = null, camTimer = null;
async function stopCam() {
  if (camTimer) { clearInterval(camTimer); camTimer = null; }
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
  $('#q-cam-wrap').hidden = true;
}
$('#q-cam-stop').addEventListener('click', stopCam);
$('#q-cam').addEventListener('click', async () => {
  const out = $('#q-read-out');
  out.hidden = false; out.innerHTML = '';
  try {
    await loadScript('jsqr.js');
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    const v = $('#q-video');
    v.srcObject = camStream;
    await v.play();
    $('#q-cam-wrap').hidden = false;
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    camTimer = setInterval(() => {
      if (!v.videoWidth) return;
      cv.width = v.videoWidth; cv.height = v.videoHeight;
      ctx.drawImage(v, 0, 0);
      const d = ctx.getImageData(0, 0, cv.width, cv.height);
      const code = jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' });
      if (code) {
        stopCam();
        showQrResult(code.data);
      }
    }, 280);
  } catch (err) {
    out.innerHTML = '';
    out.appendChild(note('bad', 'مش قادر أفتح الكاميرا. لازم تسمح للموقع بالكاميرا، أو استخدم صورة من المعرض.'));
  }
});

/* ---------------- tool 5: background removal ---------------- */
let bgMod = null;
const BG_CDN = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
const bgFile = { f: null };
$('#bg-in').addEventListener('change', e => {
  bgFile.f = e.target.files[0] || null;
  const fl = $('#bg-file');
  if (!bgFile.f) { fl.hidden = true; $('#bg-go').disabled = true; return; }
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = bgFile.f.name;
  fl.lastChild.textContent = fmtBytes(bgFile.f.size);
  $('#bg-go').disabled = false;
  $('#bg-out').hidden = true;
});
$('#bg-go').addEventListener('click', async () => {
  const btn = $('#bg-go'), prog = $('#bg-prog'), out = $('#bg-out');
  if (!bgFile.f) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  try {
    setProg(prog, 3, 'بجهّز المحرك…');
    if (!bgMod) bgMod = await import(/* @vite-ignore */ BG_CDN);
    setProg(prog, 10, 'بنزّل محرك الشغل (أول مرة بس)…');
    const blob = await bgMod.removeBackground(bgFile.f, {
      model: 'isnet_quint8',
      output: { format: 'image/png' },
      progress: (key, cur, total) => {
        if (total) setProg(prog, 10 + (cur / total) * 70, 'بنزّل المحرك… ' + fmtBytes(cur) + ' من ' + fmtBytes(total));
      }
    });
    setProg(prog, 95, 'بجهّز النتيجة…');
    const wrap = document.createElement('div');
    wrap.className = 'checker';
    const im = document.createElement('img');
    im.className = 'thumb-lg';
    im.src = URL.createObjectURL(blob);
    wrap.appendChild(im);
    out.hidden = false;
    out.appendChild(wrap);
    const name = baseName(bgFile.f.name) + '-بدون-خلفية.png';
    const item = resItem(name, fmtBytes(blob.size));
    addDownloadButton(item, blob, name, 'نزّل PNG');
    out.appendChild(item);
    setProg(prog, 100, 'خلص');
    setTimeout(() => hideProg(prog), 1200);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أشيل الخلفية. اتأكد إن النت شغال (المحرك بينزل أول مرة) وجرّب تاني. (' + err.message + ')'));
    hideProg(prog);
  } finally {
    btn.disabled = false;
  }
});

/* ---------------- tool 6: PDF ---------------- */
async function getPdfLib() {
  await loadScript('pdf-lib.min.js');
  if (!window.PDFLib) throw new Error('تعذر تحميل مكتبة PDF');
  return window.PDFLib;
}
/* محرك PDFium (نفس اللي كروم بيستخدمه) — بيقرا النص العربي في ترتيبه الصح */
let _pdfium = null;
async function getPdfium() {
  if (_pdfium) return _pdfium;
  const mod = await import(/* @vite-ignore */ './vendor/pdfium/pdfium.js');
  _pdfium = await mod.PDFiumLibrary.init({
    wasmUrl: new URL('./vendor/pdfium/pdfium.wasm', import.meta.url).href
  });
  return _pdfium;
}
const AR_RE = /[\u0600-\u06FF]/;
const LTR_RUN = /[0-9\u0660-\u0669\u06F0-\u06F9A-Za-z]+(?:[._:/+\-][0-9\u0660-\u0669\u06F0-\u06F9A-Za-z]+)*/g;
function reverseLine(line) {
  const rev = Array.from(line).reverse().join('');
  return rev.replace(LTR_RUN, m => Array.from(m).reverse().join(''));
}
function fixLine(line) {
  const s = line.normalize('NFKC');
  if (!AR_RE.test(s)) return s;
  return /[\uFB50-\uFEFF]/.test(line) ? reverseLine(s) : s;
}
async function pdfTextPdfjs(file, onp) {
  if (!window.pdfjsLib) {
    await loadScript('pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = VENDOR + 'pdf.worker.min.js';
  }
  const doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    const lines = []; let cur = '', lastY = null;
    for (const it of tc.items) {
      const y = Math.round(it.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(cur); cur = ''; }
      cur += it.str;
      if (it.hasEOL) { lines.push(cur); cur = ''; }
      lastY = y;
    }
    if (cur) lines.push(cur);
    out.push(lines.map(fixLine).join('\n').replace(/\n{3,}/g, '\n\n').trim());
    if (onp) onp(i / doc.numPages);
    await nextFrame();
  }
  try { await doc.destroy(); } catch (_) { }
  return out;
}

/* merge */
const pMerge = { files: [] };
function renderMergeList() {
  const list = $('#p-mg-list');
  if (!pMerge.files.length) { list.hidden = true; $('#p-mg-go').disabled = true; return; }
  list.hidden = false; list.innerHTML = '';
  pMerge.files.forEach((f, i) => {
    const row = document.createElement('div');
    row.className = 'pitem';
    row.innerHTML = '<span class="n"></span><span class="nm"></span><span class="ord">' +
      '<button data-up aria-label="فوق">▲</button><button data-down aria-label="تحت">▼</button>' +
      '<button data-del aria-label="شيل">✕</button></span>';
    $('.n', row).textContent = i + 1;
    $('.nm', row).textContent = f.name;
    $('[data-up]', row).onclick = () => { if (i > 0) { [pMerge.files[i - 1], pMerge.files[i]] = [pMerge.files[i], pMerge.files[i - 1]]; renderMergeList(); } };
    $('[data-down]', row).onclick = () => { if (i < pMerge.files.length - 1) { [pMerge.files[i + 1], pMerge.files[i]] = [pMerge.files[i], pMerge.files[i + 1]]; renderMergeList(); } };
    $('[data-del]', row).onclick = () => { pMerge.files.splice(i, 1); renderMergeList(); };
    list.appendChild(row);
  });
  $('#p-mg-go').disabled = pMerge.files.length < 2;
}
$('#p-mg-in').addEventListener('change', e => {
  const added = Array.from(e.target.files || []);
  if (added.length) {
    pMerge.files = pMerge.files.concat(added);
    $('#p-mg-out').hidden = true;
  }
  e.target.value = '';
  renderMergeList();
});
$('#p-mg-go').addEventListener('click', async () => {
  const btn = $('#p-mg-go'), prog = $('#p-mg-prog'), out = $('#p-mg-out');
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  try {
    const { PDFDocument } = await getPdfLib();
    const merged = await PDFDocument.create();
    let pages = 0;
    for (let i = 0; i < pMerge.files.length; i++) {
      setProg(prog, (i / pMerge.files.length) * 90, 'بدمج ' + (i + 1) + ' من ' + pMerge.files.length);
      const ab = await pMerge.files[i].arrayBuffer();
      const src = await PDFDocument.load(ab, { ignoreEncryption: true });
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach(p => merged.addPage(p));
      pages += src.getPageCount();
      await nextFrame();
    }
    setProg(prog, 95, 'بحفظ…');
    const bytes = await merged.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    out.hidden = false;
    out.appendChild(note('ok', pMerge.files.length + ' ملف — ' + pages + ' صفحة'));
    const name = 'مدموج.pdf';
    const item = resItem(name, pages + ' صفحة · ' + fmtBytes(blob.size));
    addDownloadButton(item, blob, name, 'نزّل PDF');
    out.appendChild(item);
    setProg(prog, 100, 'خلص');
    setTimeout(() => hideProg(prog), 1200);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أدمج. اتأكد إن الملفات PDF مش مقفولة بكلمة سر. (' + err.message + ')'));
    hideProg(prog);
  } finally { btn.disabled = false; }
});

/* split */
const pSplit = { f: null, pages: 0 };
function parseRanges(str, max) {
  const out = [];
  (str || '').split(/[,،\s]+/).filter(Boolean).forEach(part => {
    const m = part.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!m) return;
    let a = +m[1], b = m[2] ? +m[2] : a;
    if (a > b) [a, b] = [b, a];
    a = Math.max(1, a); b = Math.min(max, b);
    if (a <= b) out.push([a, b]);
  });
  return out;
}
$('#p-sp-in').addEventListener('change', async e => {
  const f = e.target.files[0];
  const fl = $('#p-sp-file'), out = $('#p-sp-out');
  if (!f) { fl.hidden = true; $('#p-sp-go').disabled = true; return; }
  pSplit.f = f; pSplit.pages = 0;
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = f.name;
  fl.lastChild.textContent = fmtBytes(f.size);
  out.hidden = true; out.innerHTML = '';
  $('#p-sp-go').disabled = true;
  try {
    const { PDFDocument } = await getPdfLib();
    const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    pSplit.pages = doc.getPageCount();
    fl.lastChild.textContent = fmtBytes(f.size) + ' · ' + pSplit.pages + ' صفحة';
    $('#p-sp-range').placeholder = 'مثال: 1-3, 5 (الملف فيه ' + pSplit.pages + ' صفحة)';
    $('#p-sp-go').disabled = false;
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أقرا الملف ده. (' + err.message + ')'));
  }
});
$('#p-sp-go').addEventListener('click', async () => {
  const btn = $('#p-sp-go'), prog = $('#p-sp-prog'), out = $('#p-sp-out');
  if (!pSplit.f || !pSplit.pages) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  const mode = $('#p-sp-mode').value;
  let ranges = parseRanges($('#p-sp-range').value, pSplit.pages);
  if (!ranges.length) ranges = [[1, pSplit.pages]];
  try {
    const { PDFDocument } = await getPdfLib();
    const src = await PDFDocument.load(await pSplit.f.arrayBuffer(), { ignoreEncryption: true });
    const jobs = [];
    if (mode === 'pages') {
      for (let p = 1; p <= pSplit.pages; p++) jobs.push({ pages: [p], name: 'صفحة-' + p + '.pdf' });
    } else if (mode === 'one') {
      const all = [];
      ranges.forEach(([a, b]) => { for (let p = a; p <= b; p++) all.push(p); });
      jobs.push({ pages: all, name: baseName(pSplit.f.name) + '-مختار.pdf' });
    } else {
      ranges.forEach(([a, b]) => {
        const arr = [];
        for (let p = a; p <= b; p++) arr.push(p);
        jobs.push({ pages: arr, name: baseName(pSplit.f.name) + '-' + (a === b ? a : a + '-' + b) + '.pdf' });
      });
    }
    const made = [];
    for (let i = 0; i < jobs.length; i++) {
      setProg(prog, (i / jobs.length) * 90, 'بقطّع ' + (i + 1) + ' من ' + jobs.length);
      const d = await PDFDocument.create();
      const copied = await d.copyPages(src, jobs[i].pages.map(p => p - 1));
      copied.forEach(p => d.addPage(p));
      const bytes = await d.save();
      made.push({ name: jobs[i].name, blob: new Blob([bytes], { type: 'application/pdf' }), count: jobs[i].pages.length });
      await nextFrame();
    }
    out.hidden = false;
    made.forEach(m => {
      const item = resItem(m.name, m.count + ' صفحة · ' + fmtBytes(m.blob.size));
      addDownloadButton(item, m.blob, m.name, 'نزّل');
      out.appendChild(item);
    });
    if (made.length > 1) {
      await loadScript('jszip.min.js');
      const zip = new JSZip();
      made.forEach(m => zip.file(m.name, m.blob));
      const zb = await zip.generateAsync({ type: 'blob' }, m => setProg(prog, m.percent, 'بجمع ZIP…'));
      const b = document.createElement('button');
      b.className = 'btn primary'; b.textContent = 'نزّل الكل ZIP (' + fmtBytes(zb.size) + ')';
      b.onclick = () => dl(zb, baseName(pSplit.f.name) + '-مقسم.zip');
      out.appendChild(b);
    }
    setProg(prog, 100, 'خلص');
    setTimeout(() => hideProg(prog), 1200);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أقسّم الملف. (' + err.message + ')'));
    hideProg(prog);
  } finally { btn.disabled = false; }
});

/* text extraction */
const pText = { f: null };
$('#p-tx-in').addEventListener('change', e => {
  pText.f = e.target.files[0] || null;
  const fl = $('#p-tx-file');
  if (!pText.f) { fl.hidden = true; $('#p-tx-go').disabled = true; return; }
  fl.hidden = false;
  fl.innerHTML = '<span></span><span class="sz"></span>';
  fl.firstChild.textContent = pText.f.name;
  fl.lastChild.textContent = fmtBytes(pText.f.size);
  $('#p-tx-go').disabled = false;
  $('#p-tx-out').hidden = true;
});
async function pdfText(file, onp) {
  const lib = await getPdfium();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await lib.loadDocument(bytes);
  const n = doc.getPageCount();
  const out = [];
  for (let i = 0; i < n; i++) {
    let raw = '';
    try { raw = doc.getPage(i).getText() || ''; } catch (_) { raw = ''; }
    const lines = raw.replace(/\r/g, '').split('\n').map(fixLine);
    out.push(lines.join('\n').replace(/\n{3,}/g, '\n\n').trim());
    if (onp) onp((i + 1) / n);
    await nextFrame();
  }
  try { doc.destroy(); } catch (_) { }
  if (out.join('').replace(/\s/g, '').length < 3) {
    const alt = await pdfTextPdfjs(file, onp);
    if (alt.join('').replace(/\s/g, '').length > 3) return alt;
  }
  return out;
}
$('#p-tx-go').addEventListener('click', async () => {
  const btn = $('#p-tx-go'), prog = $('#p-tx-prog'), out = $('#p-tx-out');
  if (!pText.f) return;
  btn.disabled = true; out.hidden = true; out.innerHTML = '';
  try {
    setProg(prog, 5, 'بجهّز محرك قراءة PDF…');
    const pages = await pdfText(pText.f, p => setProg(prog, 10 + p * 80, 'بستخرج… ' + Math.round(p * 100) + '%'));
    const text = pages.map((t, i) => (pages.length > 1 ? '--- صفحة ' + (i + 1) + ' ---\n' : '') + t).join('\n\n');
    setProg(prog, 100, 'خلص');
    out.hidden = false;
    if (!text.trim()) {
      out.appendChild(note('warn', 'الملف ده صور ممسوحة (سكانر) مش نص، فمفيش نص أستخرجه.'));
      return;
    }
    const chars = text.replace(/\s/g, '').length;
    out.appendChild(note('ok', pages.length + ' صفحة · ' + chars + ' حرف'));
    const looksMirrored = (function () {
      let mirrored = 0, total = 0;
      pages.forEach(pg => pg.split('\n').forEach(l => {
        const words = l.split(/\s+/).filter(w => /[\u0600-\u06FF]/.test(w));
        if (words.length < 2) return;
        total++;
        let st = 0, en = 0;
        words.forEach(w => { if (w.startsWith('ال')) st++; if (w.endsWith('لا')) en++; });
        if (en > st) mirrored++;
      }));
      return total > 0 && mirrored / total >= 0.6;
    })();
    const flipAll = t => t.split('\n').map(l => (!l.startsWith('---') && /[\u0600-\u06FF]/.test(l)) ? reverseLine(l) : l).join('\n');
    const ta = document.createElement('textarea');
    ta.className = 'txt-out'; ta.dir = 'auto';
    let flipped = looksMirrored;
    ta.value = looksMirrored ? flipAll(text) : text;
    out.appendChild(ta);
    const row = document.createElement('div');
    row.className = 'row';
    const flip = document.createElement('button');
    flip.className = 'btn';
    flip.textContent = flipped ? 'رجّع النص زي ما كان' : 'النص مقلوب؟ اقلبه';
    flip.onclick = () => {
      flipped = !flipped;
      ta.value = flipped ? flipAll(text) : text;
      flip.textContent = flipped ? 'رجّع النص زي ما كان' : 'النص مقلوب؟ اقلبه';
    };
    const cp = document.createElement('button');
    cp.className = 'btn'; cp.textContent = 'انسخ النص';
    cp.onclick = async () => {
      try { await navigator.clipboard.writeText(ta.value); cp.textContent = 'اتنسخ ✓'; }
      catch (_) { ta.select(); document.execCommand('copy'); cp.textContent = 'اتنسخ ✓'; }
      setTimeout(() => cp.textContent = 'انسخ النص', 1500);
    };
    const dn = document.createElement('button');
    dn.className = 'btn primary'; dn.textContent = 'نزّل TXT';
    dn.onclick = () => dl(new Blob([text], { type: 'text/plain;charset=utf-8' }), baseName(pText.f.name) + '.txt');
    row.appendChild(cp); row.appendChild(dn);
    row.appendChild(flip);
    out.appendChild(row);
    setTimeout(() => hideProg(prog), 1200);
  } catch (err) {
    out.hidden = false;
    out.appendChild(note('bad', 'مش قادر أقرا الملف ده. لو مقفول بكلمة سر، فكّه الأول. (' + err.message + ')'));
    hideProg(prog);
  } finally { btn.disabled = false; }
});

/* ---------------- settings saved on this device ---------------- */
const LS = 'adawat.cfg.v1';
const cfg = (function () {
  try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (_) { return {}; }
})();
function saveCfg() {
  try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (_) { }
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
function markLast() {
  cards.forEach(c => {
    const old = c.querySelector('.last');
    if (old) old.remove();
    if (cfg.lastTool && c.dataset.tool === cfg.lastTool) {
      const s = document.createElement('span');
      s.className = 'last';
      s.textContent = 'آخر مرة';
      c.appendChild(s);
    }
  });
}

const PERSIST = {
  '#v2a-br': 'v2aBr', '#a2a-fmt': 'a2aFmt', '#a2a-br': 'a2aBr',
  '#i2i-fmt': 'i2iFmt', '#i2i-q': 'i2iQ', '#z-q': 'zQ', '#z-w': 'zW',
  '#z-mk-name': 'zipName', '#q-size': 'qrSize', '#q-color': 'qrColor'
};
function syncLabels() {
  $('#i2i-q-val').textContent = $('#i2i-q').value;
  $('#z-q-val').textContent = $('#z-q').value;
  $('#a2a-br-wrap').style.display = $('#a2a-fmt').value === 'mp3' ? '' : 'none';
  $('#i2i-q-wrap').style.display = $('#i2i-fmt').value === 'image/png' ? 'none' : '';
}
Object.keys(PERSIST).forEach(sel => {
  const el = $(sel);
  if (!el) return;
  const key = PERSIST[sel];
  if (cfg[key] != null) el.value = cfg[key];
  const remember = () => { cfg[key] = el.value; saveCfg(); syncLabels(); };
  el.addEventListener('change', remember);
  el.addEventListener('input', remember);
});
syncLabels();
markLast();

/* عن الصفحة */
const sheet = $('#sheet');
function openSheet() { sheet.hidden = false; }
function closeSheet() { sheet.hidden = true; }
$('#btnAbout').addEventListener('click', openSheet);
$('#btnClose').addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
$('#btnReset').addEventListener('click', () => {
  try { localStorage.removeItem(LS); } catch (_) { }
  Object.keys(cfg).forEach(k => delete cfg[k]);
  toast('الإعدادات اتمسحت — هرجع للإعدادات الأصلية.');
  closeSheet();
  setTimeout(() => location.reload(), 700);
});

/* deep-link: #pdf / #qr ... */
(function deepLink() {
  const h = (location.hash || '').replace('#', '');
  if (h && document.getElementById('panel-' + h)) openTool(h);
})();
