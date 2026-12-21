/* أدوات — الأدوات الثقيلة: ZIP، تحويل الصوت/الفيديو، إزالة الخلفية */

/* ---------- محرك الصوت ---------- */
function audioCtx() { const C = window.AudioContext || window.webkitAudioContext; return new C(); }
async function decodeAudioFile(file) {
  const ab = await file.arrayBuffer();
  const ctx = audioCtx();
  try { return await ctx.decodeAudioData(ab); }
  finally { ctx.close && ctx.close(); }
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
  if (typeof lamejs === 'undefined') throw new Error('مش قادر أنزّل محرك MP3');
  let b = buf;
  if (!MP3_RATES.includes(Math.round(b.sampleRate))) b = await resampleBuffer(b, 44100);
  const sr = Math.round(b.sampleRate);
  const ch = Math.min(2, b.numberOfChannels);
  const enc = new lamejs.Mp3Encoder(ch, sr, kbps);
  const L = b.getChannelData(0);
  const R = ch > 1 ? b.getChannelData(1) : null;
  const chunks = [];
  const BLOCK = 1152 * 24;
  for (let i = 0; i < L.length; i += BLOCK) {
    const len = Math.min(BLOCK, L.length - i);
    const l = floatTo16(L.subarray(i, i + len));
    const m = ch > 1 ? enc.encodeBuffer(l, floatTo16(R.subarray(i, i + len))) : enc.encodeBuffer(l);
    if (m.length) chunks.push(new Int8Array(m));
    if (onp) { onp(i / L.length); await nextFrame(); }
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
function audioResult(out, blob, name, meta) {
  const item = resItem(name, meta);
  const au = document.createElement('audio');
  au.controls = true;
  au.src = URL.createObjectURL(blob);
  item.querySelector('.ri-main').appendChild(au);
  addDl(item, blob, name);
  out.appendChild(item);
}

/* ---------- ZIP ---------- */
tool({
  id: 'zip', section: 'files', group: 'ملفات مضغوطة', badge: 'تحميل أول مرة', name: 'ZIP', icon: 'zip', c1: '#047857', c2: '#34d399',
  desc: 'اجمع ملفات في ZIP، أو افتح ZIP ونزّل اللي جواه',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="mk">اعمل ZIP</button><button class="tab" type="button" data-t="op">افتح ZIP</button><button class="tab" type="button" data-t="ed">زوّد / امسح</button></div>');
    wrap.appendChild(tabs);
    const mk = el('<div class="stack"></div>');
    const op = el('<div class="stack" hidden></div>');
    const ed = el('<div class="stack" hidden></div>');
    wrap.appendChild(mk); wrap.appendChild(op); wrap.appendChild(ed);
    body.appendChild(wrap);
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      mk.hidden = b.dataset.t !== 'mk';
      op.hidden = b.dataset.t !== 'op';
      ed.hidden = b.dataset.t !== 'ed';
    });

    /* اعمل ZIP */
    const drop = el('<label class="drop" for="zp-in"><span class="drop-ic">📦</span><span class="drop-t">اختار ملفات</span><span class="drop-d">أي نوع — صور، PDF، مستندات</span><input id="zp-in" type="file" multiple hidden></label>');
    mk.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    mk.appendChild(fl);
    const nameInp = el('<input class="inp" type="text" value="ملفات">');
    const f1 = el('<div><span class="lbl">اسم ملف ZIP</span></div>'); f1.appendChild(nameInp);
    mk.appendChild(f1);
    const go1 = el('<button class="go" type="button">اعمل ZIP</button>');
    mk.appendChild(go1);
    const p1 = progressBox();
    mk.appendChild(p1);
    const o1 = el('<div class="result"></div>');
    mk.appendChild(o1);
    let files = [];
    const inp1 = $('#zp-in', drop);
    inp1.addEventListener('change', e => {
      files = Array.from(e.target.files || []);
      e.target.value = '';
      fileLine(fl, files);
      o1.innerHTML = '';
      go1.disabled = !files.length;
    });
    go1.disabled = true;
    go1.onclick = async () => {
      if (!files.length) return;
      go1.disabled = true; o1.innerHTML = '';
      try {
        await loadScript('jszip.min.js');
        const zip = new JSZip();
        const used = new Set();
        files.forEach(f => {
          let n = safeName(f.name), k = 1;
          while (used.has(n)) { n = baseName(f.name) + '-' + (++k) + (f.name.match(/\.[^.]+$/) || [''])[0]; }
          used.add(n);
          zip.file(n, f);
        });
        const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, m => setProg(p1, m.percent, 'بضغط… ' + ar(Math.round(m.percent)) + '%'));
        const name = safeName(nameInp.value || 'ملفات') + '.zip';
        o1.appendChild(note('ok', ar(files.length) + ' ملف في ZIP واحد — ' + fmtBytes(blob.size)));
        const item = resItem(name, fmtBytes(blob.size));
        addDl(item, blob, name, 'نزّل ZIP');
        o1.appendChild(item);
        setProg(p1, 100, 'خلص');
        setTimeout(() => hideProg(p1), 1200);
      } catch (err) {
        o1.appendChild(note('bad', 'مش قادر أعمل ZIP: ' + err.message));
        hideProg(p1);
      } finally { go1.disabled = false; }
    };

    /* افتح ZIP */
    const drop2 = el('<label class="drop" for="zu-in"><span class="drop-ic">🗂️</span><span class="drop-t">اختار ملف ZIP</span><span class="drop-d">هعرضلك اللي جواه وتنزّل اللي تحبه</span><input id="zu-in" type="file" accept=".zip,application/zip" hidden></label>');
    op.appendChild(drop2);
    const fl2 = el('<div class="file-line" hidden></div>');
    op.appendChild(fl2);
    const p2 = progressBox();
    op.appendChild(p2);
    const o2 = el('<div class="result"></div>');
    op.appendChild(o2);
    const inp2 = $('#zu-in', drop2);
    inp2.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      o2.innerHTML = '';
      if (!f) { fileLine(fl2, []); return; }
      fileLine(fl2, [f]);
      try {
        await loadScript('jszip.min.js');
        setProg(p2, 40, 'بفتح الملف…');
        const zip = await JSZip.loadAsync(f);
        const entries = Object.values(zip.files).filter(x => !x.dir);
        setProg(p2, 100, 'خلص');
        o2.appendChild(note('ok', ar(entries.length) + ' ملف جوه الـZIP'));
        entries.slice(0, 300).forEach(x => {
          const item = resItem(x.name.split('/').pop(), x.name);
          const b = el('<button class="btn sm" type="button">نزّل</button>');
          b.onclick = async () => {
            b.disabled = true; b.textContent = '…';
            dl(await x.async('blob'), safeName(x.name.split('/').pop()));
            b.disabled = false; b.textContent = 'نزّل';
          };
          item.appendChild(b);
          o2.appendChild(item);
        });
        if (entries.length > 300) o2.appendChild(note('warn', 'فيه ' + ar(entries.length - 300) + ' ملف كمان مش معروضين.'));
        if (entries.length) {
          const all = el('<button class="btn primary" type="button">نزّل الكل (' + ar(entries.length) + ')</button>');
          all.onclick = async () => {
            all.disabled = true;
            for (let i = 0; i < entries.length; i++) {
              all.textContent = 'بنزّل ' + ar(i + 1) + ' من ' + ar(entries.length);
              dl(await entries[i].async('blob'), safeName(entries[i].name.split('/').pop()));
              await new Promise(r => setTimeout(r, 320));
            }
            all.textContent = 'خلص';
            all.disabled = false;
          };
          o2.appendChild(all);
        }
        setTimeout(() => hideProg(p2), 900);
      } catch (err) {
        o2.appendChild(note('bad', 'الملف ده مش ZIP سليم. (' + err.message + ')'));
        hideProg(p2);
      }
    });

    /* زوّد / امسح جوه ZIP موجود */
    const drop3 = el('<label class="drop" for="ze-in"><span class="drop-ic">✏️</span><span class="drop-t">اختار ملف ZIP تعدّل عليه</span><span class="drop-d">هتقدر تشيل ملفات وتضيف غيرها وتنزّله من جديد</span><input id="ze-in" type="file" accept=".zip,application/zip" hidden></label>');
    ed.appendChild(drop3);
    const fl3 = el('<div class="file-line" hidden></div>');
    ed.appendChild(fl3);
    const listBox = el('<div class="rows"></div>');
    ed.appendChild(listBox);
    const addDrop = el('<label class="drop" for="ze-add"><span class="drop-ic">➕</span><span class="drop-t">ملفات تضيفها</span><span class="drop-d">اختياري — أي عدد</span><input id="ze-add" type="file" multiple hidden></label>');
    ed.appendChild(addDrop);
    const fl4 = el('<div class="file-line" hidden></div>');
    ed.appendChild(fl4);
    const go3 = el('<button class="go" type="button">اعمل ZIP الجديد</button>');
    ed.appendChild(go3);
    const p3 = progressBox();
    ed.appendChild(p3);
    const o3 = el('<div class="result"></div>');
    ed.appendChild(o3);
    let zsrc = null, zsrcName = 'ملف', zEntries = [], zAdd = [];
    const inp3 = $('#ze-in', drop3);
    inp3.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      listBox.innerHTML = ''; o3.innerHTML = '';
      if (!f) { fileLine(fl3, []); zsrc = null; go3.disabled = true; return; }
      fileLine(fl3, [f]);
      try {
        await loadScript('jszip.min.js');
        zsrc = await JSZip.loadAsync(f);
        zsrcName = baseName(f.name);
        zEntries = Object.values(zsrc.files).filter(x => !x.dir);
        listBox.appendChild(note('ok', ar(zEntries.length) + ' ملف جوه الأرشيف — علّم على اللي عايز تشيله'));
        zEntries.forEach(x => {
          const r = el('<label class="rowitem" style="cursor:pointer"><input type="checkbox" style="width:18px;height:18px;accent-color:#b42318;margin-top:3px"><div class="tx"><b></b><small></small></div></label>');
          $('b', r).textContent = x.name.split('/').pop();
          $('small', r).textContent = x.name;
          $('input', r).dataset.name = x.name;
          listBox.appendChild(r);
        });
        go3.disabled = false;
      } catch (err) {
        listBox.appendChild(note('bad', 'الملف ده مش ZIP سليم.'));
        zsrc = null; go3.disabled = true;
      }
    });
    $('#ze-add', addDrop).addEventListener('change', e => {
      zAdd = Array.from(e.target.files || []);
      e.target.value = '';
      fileLine(fl4, zAdd);
    });
    go3.disabled = true;
    go3.onclick = async () => {
      if (!zsrc) return;
      go3.disabled = true; o3.innerHTML = '';
      try {
        const del = new Set($$('input[type=checkbox]', listBox).filter(c => c.checked).map(c => c.dataset.name));
        const zip = new JSZip();
        let kept = 0;
        for (const x of zEntries) {
          if (del.has(x.name)) continue;
          zip.file(x.name, await x.async('blob'));
          kept++;
          if (kept % 20 === 0) setProg(p3, 40 * kept / zEntries.length, 'بنقل ' + ar(kept) + ' ملف…');
        }
        zAdd.forEach(f => zip.file(safeName(f.name), f));
        const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, m => setProg(p3, 45 + m.percent * 0.5, 'بضغط… ' + ar(Math.round(m.percent)) + '%'));
        const name = zsrcName + '-معدّل.zip';
        o3.appendChild(note('ok', 'اتشال ' + ar(del.size) + ' · اتزاد ' + ar(zAdd.length) + ' · الباقي ' + ar(kept) + ' ملف — ' + fmtBytes(blob.size)));
        const item = resItem(name, fmtBytes(blob.size));
        addDl(item, blob, name, 'نزّل ZIP');
        o3.appendChild(item);
        setProg(p3, 100, 'خلص');
        setTimeout(() => hideProg(p3), 1200);
      } catch (err) {
        o3.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
        hideProg(p3);
      } finally { go3.disabled = false; }
    };
  }
});

/* ---------- فيديو → MP3 ---------- */
tool({
  id: 'video2mp3', section: 'convert', group: 'صوت وفيديو', badge: 'تحميل أول مرة', name: 'فيديو → MP3', icon: 'audio', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'اسحب الصوت من الفيديو كملف MP3 — بياخد وقت على الفيديوهات الطويلة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="vm-in"><span class="drop-ic">🎬</span><span class="drop-t">اختار فيديو</span><span class="drop-d">mp4 / mov / webm / m4v</span><input id="vm-in" type="file" accept="video/*" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const f1 = el('<div><span class="lbl">جودة الصوت</span></div>');
    const br = el('<select class="sel"><option value="128">128 kbps</option><option value="192" selected>192 kbps</option><option value="320">320 kbps</option></select>');
    f1.appendChild(br);
    wrap.appendChild(f1);
    const btn = el('<button class="go" type="button">حوّل لـ MP3</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#vm-in', drop);
    inp.addEventListener('change', e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = '';
      btn.disabled = !file;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        setProg(prog, 5, 'بقرا الفيديو…');
        const buf = await decodeAudioFile(file);
        setProg(prog, 20, 'بستخرج الصوت…');
        const blob = await encodeMp3(buf, +br.value, p => setProg(prog, 20 + p * 75, 'بحوّل MP3… ' + ar(Math.round(p * 100)) + '%'));
        const name = baseName(file.name) + '.mp3';
        setProg(prog, 100, 'خلص');
        audioResult(out, blob, name, fmtBytes(blob.size) + ' · ' + ar(Math.round(buf.duration)) + ' ثانية · ' + br.value + ' kbps');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش عارف أقرا الصوت من الفيديو ده. جرّب mp4 أو mov. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- صوت → MP3 / WAV ---------- */
tool({
  id: 'audio', section: 'convert', group: 'صوت وفيديو', badge: 'تحميل أول مرة', name: 'تحويل صوت', icon: 'audio', c1: '#0e7490', c2: '#22d3ee',
  desc: 'صوت → MP3 أو WAV — بجودة تختارها',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="au-in"><span class="drop-ic">🎵</span><span class="drop-t">اختار ملف صوت</span><span class="drop-d">mp3 / wav / ogg / m4a / aac</span><input id="au-in" type="file" accept="audio/*" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const f1 = el('<div><span class="lbl">الناتج</span></div>');
    const fmt = el('<select class="sel"><option value="mp3">MP3</option><option value="wav">WAV</option></select>');
    f1.appendChild(fmt);
    const f2 = el('<div><span class="lbl">الجودة</span></div>');
    const br = el('<select class="sel"><option value="128">128 kbps</option><option value="192" selected>192 kbps</option><option value="320">320 kbps</option></select>');
    f2.appendChild(br);
    row.appendChild(f1); row.appendChild(f2);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">حوّل</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#au-in', drop);
    inp.addEventListener('change', e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = '';
      btn.disabled = !file;
    });
    btn.disabled = true;
    fmt.addEventListener('change', () => { f2.style.display = fmt.value === 'mp3' ? '' : 'none'; });
    btn.onclick = async () => {
      if (!file) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        setProg(prog, 8, 'بقرا الملف…');
        const buf = await decodeAudioFile(file);
        let blob, name, meta;
        if (fmt.value === 'mp3') {
          setProg(prog, 25, 'بحوّل MP3…');
          blob = await encodeMp3(buf, +br.value, p => setProg(prog, 25 + p * 70, 'بحوّل MP3… ' + ar(Math.round(p * 100)) + '%'));
          name = baseName(file.name) + '.mp3';
          meta = fmtBytes(blob.size) + ' · ' + ar(Math.round(buf.duration)) + ' ثانية · ' + br.value + ' kbps';
        } else {
          setProg(prog, 70, 'بكتب WAV…');
          blob = encodeWav(buf);
          name = baseName(file.name) + '.wav';
          meta = fmtBytes(blob.size) + ' · ' + ar(Math.round(buf.duration)) + ' ثانية · WAV';
        }
        setProg(prog, 100, 'خلص');
        audioResult(out, blob, name, meta);
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'الملف ده مش مقروء كصوت. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- فيديو → GIF ---------- */
tool({
  id: 'video2gif', section: 'convert', group: 'صوت وفيديو', badge: 'تحميل أول مرة', name: 'فيديو → GIF', icon: 'gif', c1: '#b45309', c2: '#f59e0b',
  desc: 'مقطع قصير كـGIF — اختار البداية والمدة والمقاس',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="vg-in"><span class="drop-ic">🎞️</span><span class="drop-t">اختار فيديو</span><span class="drop-d">mp4 / webm / mov — خليه قصير (٢–٥ ثواني)</span><input id="vg-in" type="file" accept="video/*" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const mkF = (label, control) => { const f = el('<div></div>'); f.appendChild(el('<span class="lbl">' + label + '</span>')); f.appendChild(control); return f; };
    const start = el('<input class="inp" type="number" min="0" step="0.5" value="0" dir="ltr">');
    const dur = el('<input class="inp" type="number" min="1" max="15" step="0.5" value="3" dir="ltr">');
    row.appendChild(mkF('البداية (ثانية)', start));
    row.appendChild(mkF('المدة (ثانية)', dur));
    wrap.appendChild(row);
    const row2 = el('<div class="grid2"></div>');
    const width = el('<select class="sel"><option value="320">320 px</option><option value="480" selected>480 px</option><option value="640">640 px</option></select>');
    const fps = el('<select class="sel"><option value="8">8 صورة/ثانية</option><option value="10" selected>10 صورة/ثانية</option><option value="12">12 صورة/ثانية</option></select>');
    row2.appendChild(mkF('العرض', width));
    row2.appendChild(mkF('السرعة', fps));
    wrap.appendChild(row2);
    const btn = el('<button class="go" type="button">اعمل GIF</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null, video = null;
    const inp = $('#vg-in', drop);
    inp.addEventListener('change', async e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      out.innerHTML = '';
      fileLine(fl, file ? [file] : []);
      btn.disabled = !file;
      video = null;
      if (!file) return;
      const v = document.createElement('video');
      v.src = URL.createObjectURL(file);
      v.muted = true; v.playsInline = true;
      v.onloadedmetadata = () => { video = v; };
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file || !video) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        setProg(prog, 3, 'بجهّز محرك GIF…');
        const gifenc = await import(/* @vite-ignore */ new URL('vendor/gifenc.esm.js', location.href).href);
        const { GIFEncoder, quantize, applyPalette } = gifenc;
        const w = +width.value;
        const h = Math.round(w * (video.videoHeight / video.videoWidth) / 2) * 2;
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const gif = GIFEncoder();
        const n = Math.max(2, Math.round(+dur.value * +fps.value));
        const seek = t => new Promise(res => {
          const on = () => { video.removeEventListener('seeked', on); res(); };
          video.addEventListener('seeked', on);
          video.currentTime = t;
        });
        for (let i = 0; i < n; i++) {
          const t = Math.min(video.duration - 0.05, +start.value + i / +fps.value);
          await seek(t);
          ctx.drawImage(video, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          const palette = quantize(data, 256);
          const index = applyPalette(data, palette);
          gif.writeFrame(index, w, h, { palette, delay: Math.round(1000 / +fps.value) });
          setProg(prog, 5 + (i / n) * 88, 'بجمّع الصور… ' + ar(i + 1) + ' من ' + ar(n));
          await nextFrame();
        }
        gif.finish();
        const blob = new Blob([gif.bytes()], { type: 'image/gif' });
        setProg(prog, 100, 'خلص');
        const prev = el('<div class="qr-preview" style="margin-bottom:10px"></div>');
        const im = document.createElement('img');
        im.src = URL.createObjectURL(blob);
        prev.appendChild(im);
        out.appendChild(prev);
        const item = resItem(baseName(file.name) + '.gif', w + '×' + h + ' · ' + fmtBytes(blob.size) + ' · ' + ar(n) + ' صورة');
        addDl(item, blob, baseName(file.name) + '.gif', 'نزّل GIF');
        out.appendChild(item);
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أعمل GIF من الفيديو ده. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- إزالة الخلفية ---------- */
let bgMod = null;
const BG_CDN = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
tool({
  id: 'bg', section: 'files', group: 'صور', badge: 'تحميل أول مرة', name: 'إزالة خلفية', icon: 'scissors', c1: '#be123c', c2: '#fb7185',
  desc: 'تشيل خلفية الصورة وتسيب العنصر — أول مرة بتنزّل محرك ~٤٠ ميجا',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    wrap.appendChild(el('<p class="hint" style="margin:0">أول استخدام بس بينزّل محرك الشغل (حوالي ٤٠ ميجا) وبيتخزن عندك — بعدها بيشتغل على طول. محتاج نت.</p>'));
    const drop = el('<label class="drop" for="bg-in"><span class="drop-ic">✂️</span><span class="drop-t">اختار صورة</span><span class="drop-d">أشخاص، منتجات، حيوانات</span><input id="bg-in" type="file" accept="image/*" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const btn = el('<button class="go" type="button">شيل الخلفية</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#bg-in', drop);
    inp.addEventListener('change', e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = '';
      btn.disabled = !file;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        setProg(prog, 3, 'بجهّز المحرك…');
        if (!bgMod) bgMod = await import(/* @vite-ignore */ BG_CDN);
        setProg(prog, 10, 'بنزّل محرك الشغل (أول مرة بس)…');
        const blob = await bgMod.removeBackground(file, {
          model: 'isnet_quint8',
          output: { format: 'image/png' },
          progress: (key, cur, total) => {
            if (total) setProg(prog, 10 + (cur / total) * 70, 'بنزّل المحرك… ' + fmtBytes(cur) + ' من ' + fmtBytes(total));
          }
        });
        setProg(prog, 95, 'بجهّز النتيجة…');
        const wrapImg = el('<div class="checker" style="margin-bottom:10px"></div>');
        const im = document.createElement('img');
        im.className = 'thumb-lg';
        im.src = URL.createObjectURL(blob);
        wrapImg.appendChild(im);
        out.appendChild(wrapImg);
        const name = baseName(file.name) + '-بدون-خلفية.png';
        const item = resItem(name, fmtBytes(blob.size));
        addDl(item, blob, name, 'نزّل PNG');
        out.appendChild(item);
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أشيل الخلفية. اتأكد إن النت شغال (المحرك بينزل أول مرة) وجرّب تاني. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});
