/* أدوات — قسم الأدوات السريعة: صور، PDF، QR، تواريخ ووحدات */

/* ---------- مساعدات مشتركة ---------- */
async function getPdfLib() {
  await loadScript('pdf-lib.cantoo.min.js');
  if (!window.PDFLib) throw new Error('مش قادر أنزّل مكتبة PDF');
  return window.PDFLib;
}
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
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
async function makeZip(files, onp) {
  await loadScript('jszip.min.js');
  const zip = new JSZip();
  files.forEach(f => zip.file(f.name, f.blob));
  return await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, m => onp && onp(m.percent));
}

/* ---------- صور: ضغط وتصغير وتحويل وتدوير ---------- */
tool({
  id: 'images', section: 'files', group: 'صور', name: 'صور', icon: 'pics', c1: '#0e7490', c2: '#22d3ee',
  desc: 'ضغط وتصغير وتحويل الصيغة وتدوير — كل ده على جهازك',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="im-in"><span class="drop-ic">🖼️</span><span class="drop-t">اختار صور</span><span class="drop-d">jpg / png / webp — أكتر من صورة عادي</span><input id="im-in" type="file" accept="image/*" multiple hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const mk = (label, control) => { const f = el('<div></div>'); f.appendChild(el('<span class="lbl">' + label + '</span>')); f.appendChild(control); return f; };
    const maxW = el('<select class="sel"><option value="0">زي ما هي</option><option value="2048">2048 px</option><option value="1600">1600 px</option><option value="1200" selected>1200 px</option><option value="800">800 px</option></select>');
    const fmt = el('<select class="sel"><option value="image/jpeg">JPG (أصغر)</option><option value="image/png">PNG</option><option value="image/webp">WEBP</option></select>');
    const q = el('<input type="range" min="0.3" max="0.95" step="0.05" value="0.75">');
    const rot = el('<select class="sel"><option value="0">من غير تدوير</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select>');
    row.appendChild(mk('أقصى عرض', maxW));
    row.appendChild(mk('الصيغة', fmt));
    wrap.appendChild(row);
    const row2 = el('<div class="grid2"></div>');
    row2.appendChild(mk('الجودة', q));
    row2.appendChild(mk('تدوير', rot));
    wrap.appendChild(row2);
    const qVal = el('<p class="hint" style="margin:0">الجودة: 0.75</p>');
    wrap.appendChild(qVal);
    q.addEventListener('input', () => { qVal.textContent = 'الجودة: ' + q.value; });
    const btn = el('<button class="go" type="button">شغّل على الصور</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    let files = [];
    const inp = $('#im-in', drop);
    inp.addEventListener('change', e => {
      files = Array.from(e.target.files || []);
      e.target.value = '';
      fileLine(fl, files);
      out.innerHTML = '';
      btn.disabled = !files.length;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!files.length) return;
      btn.disabled = true;
      out.innerHTML = '';
      const type = fmt.value;
      const quality = +q.value;
      const maxw = +maxW.value;
      const deg = +rot.value;
      const done = [];
      try {
        for (let i = 0; i < files.length; i++) {
          setProg(prog, (i / files.length) * 90, 'بشتغل على ' + ar(i + 1) + ' من ' + ar(files.length));
          let src = files[i];
          if (deg) {
            const { img, url } = await loadImageFrom(src);
            const swap = deg === 90 || deg === 270;
            const cv = document.createElement('canvas');
            cv.width = swap ? (img.naturalHeight || img.height) : (img.naturalWidth || img.width);
            cv.height = swap ? (img.naturalWidth || img.width) : (img.naturalHeight || img.height);
            const ctx = cv.getContext('2d');
            ctx.translate(cv.width / 2, cv.height / 2);
            ctx.rotate(deg * Math.PI / 180);
            ctx.drawImage(img, -(img.naturalWidth || img.width) / 2, -(img.naturalHeight || img.height) / 2);
            URL.revokeObjectURL(url);
            src = await new Promise(res => cv.toBlob(b => res(new File([b], src.name, { type: 'image/png' })), 'image/png'));
          }
          const r = await renderImage(src, type, quality, maxw);
          done.push({ name: baseName(files[i].name) + '.' + EXT[type], blob: r.blob, w: r.w, h: r.h, orig: files[i].size });
          await nextFrame();
        }
        setProg(prog, 100, 'خلص');
        const before = done.reduce((a, d) => a + d.orig, 0);
        const after = done.reduce((a, d) => a + d.blob.size, 0);
        out.appendChild(note('ok', 'الحجم قبل: ' + fmtBytes(before) + ' — بعد: ' + fmtBytes(after) +
          (before > after ? ' (وفّرت ' + ar(Math.round((1 - after / before) * 100)) + '%)' : '')));
        done.forEach(d => {
          const item = resItem(d.name, d.w + '×' + d.h + ' · ' + fmtBytes(d.orig) + ' → ' + fmtBytes(d.blob.size));
          const th = document.createElement('img');
          th.className = 'thumb'; th.src = URL.createObjectURL(d.blob);
          item.prepend(th);
          addDl(item, d.blob, d.name);
          out.appendChild(item);
        });
        if (done.length > 1) {
          const zb = await makeZip(done, p => setProg(prog, p, 'بجمع ZIP…'));
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, 'صور.zip');
          out.appendChild(b);
        }
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- صور → PDF ---------- */
tool({
  id: 'img2pdf', section: 'files', group: 'PDF', name: 'صور → PDF', icon: 'imgpdf', c1: '#be123c', c2: '#fb7185',
  desc: 'صوّر الأوراق واعملهم PDF واحد مرتب',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="ip-in"><span class="drop-ic">📄</span><span class="drop-t">اختار صور</span><span class="drop-d">jpg / png / webp — الترتيب زي ما بتختارهم</span><input id="ip-in" type="file" accept="image/*" multiple hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const sizeSel = el('<select class="sel"><option value="a4">مقاس A4</option><option value="img">مقاس الصورة نفسها</option></select>');
    const marginSel = el('<select class="sel"><option value="0">من غير هوامش</option><option value="18" selected>هوامش صغيرة</option><option value="36">هوامش كبيرة</option></select>');
    const f1 = el('<div><span class="lbl">مقاس الصفحة</span></div>'); f1.appendChild(sizeSel);
    const f2 = el('<div><span class="lbl">الهوامش</span></div>'); f2.appendChild(marginSel);
    row.appendChild(f1); row.appendChild(f2);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">اعمل PDF</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let files = [];
    const inp = $('#ip-in', drop);
    inp.addEventListener('change', e => {
      files = Array.from(e.target.files || []);
      e.target.value = '';
      fileLine(fl, files);
      out.innerHTML = '';
      btn.disabled = !files.length;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!files.length) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        const { PDFDocument } = await getPdfLib();
        const pdf = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          setProg(prog, (i / files.length) * 90, 'بضيف صورة ' + ar(i + 1) + ' من ' + ar(files.length));
          const { blob, w, h } = await renderImage(files[i], 'image/jpeg', 0.9, 2400);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          const emb = await pdf.embedJpg(bytes);
          if (sizeSel.value === 'img') {
            const page = pdf.addPage([w, h]);
            page.drawImage(emb, { x: 0, y: 0, width: w, height: h });
          } else {
            const A4 = [595.28, 841.89];
            const land = w > h;
            const pw = land ? A4[1] : A4[0], ph = land ? A4[0] : A4[1];
            const page = pdf.addPage([pw, ph]);
            const m = +marginSel.value;
            const sc = Math.min((pw - m * 2) / w, (ph - m * 2) / h);
            const dw = w * sc, dh = h * sc;
            page.drawImage(emb, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
          }
          await nextFrame();
        }
        setProg(prog, 96, 'بحفظ…');
        const bytes = await pdf.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        out.appendChild(note('ok', ar(files.length) + ' صورة في PDF واحد'));
        const item = resItem('صور.pdf', ar(files.length) + ' صفحة · ' + fmtBytes(blob.size));
        addDl(item, blob, 'صور.pdf', 'نزّل PDF');
        out.appendChild(item);
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أعمل PDF: ' + err.message));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- دمج PDF ---------- */
tool({
  id: 'pdfmerge', section: 'files', group: 'PDF', name: 'دمج PDF', icon: 'merge', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'ملفات PDF كتير في ملف واحد، وبترتيب تختاره',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="pm-in"><span class="drop-ic">🧩</span><span class="drop-t">اختار ملفات PDF</span><span class="drop-d">الترتيب زي ما بتختارهم — وتقدر تغيّره تحت</span><input id="pm-in" type="file" accept="application/pdf,.pdf" multiple hidden></label>');
    wrap.appendChild(drop);
    const list = el('<div style="margin-top:10px"></div>');
    wrap.appendChild(list);
    const btn = el('<button class="go" type="button">ادمج</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let files = [];
    const renderList = () => {
      list.innerHTML = '';
      if (!files.length) { btn.disabled = true; return; }
      files.forEach((f, i) => {
        const row = el('<div class="pitem"><span class="n">' + ar(i + 1) + '</span><span class="nm"></span><span class="ord"><button data-up aria-label="فوق">▲</button><button data-down aria-label="تحت">▼</button><button data-del aria-label="شيل">✕</button></span></div>');
        $('.nm', row).textContent = f.name;
        $('[data-up]', row).onclick = () => { if (i > 0) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; renderList(); } };
        $('[data-down]', row).onclick = () => { if (i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; renderList(); } };
        $('[data-del]', row).onclick = () => { files.splice(i, 1); renderList(); };
        list.appendChild(row);
      });
      btn.disabled = files.length < 2;
    };
    renderList();
    const inp = $('#pm-in', drop);
    inp.addEventListener('change', e => {
      files = files.concat(Array.from(e.target.files || []));
      e.target.value = '';
      out.innerHTML = '';
      renderList();
    });
    btn.onclick = async () => {
      if (files.length < 2) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        const { PDFDocument } = await getPdfLib();
        const merged = await PDFDocument.create();
        let pages = 0;
        for (let i = 0; i < files.length; i++) {
          setProg(prog, (i / files.length) * 90, 'بدمج ' + ar(i + 1) + ' من ' + ar(files.length));
          const src = await PDFDocument.load(await files[i].arrayBuffer(), { ignoreEncryption: true });
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach(p => merged.addPage(p));
          pages += src.getPageCount();
          await nextFrame();
        }
        setProg(prog, 96, 'بحفظ…');
        const blob = new Blob([await merged.save()], { type: 'application/pdf' });
        out.appendChild(note('ok', ar(files.length) + ' ملف — ' + ar(pages) + ' صفحة'));
        const item = resItem('مدموج.pdf', ar(pages) + ' صفحة · ' + fmtBytes(blob.size));
        addDl(item, blob, 'مدموج.pdf', 'نزّل PDF');
        out.appendChild(item);
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أدمج. لو الملف مقفول بكلمة سر، فكّه الأول. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- تقسيم PDF ---------- */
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
tool({
  id: 'pdfsplit', section: 'files', group: 'PDF', name: 'تقسيم PDF', icon: 'split', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'طلع صفحات معينة، أو قسّم الملف لملفات صغيرة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="ps-in"><span class="drop-ic">✂️</span><span class="drop-t">اختار ملف PDF</span><span class="drop-d">هقولك فيه كام صفحة</span><input id="ps-in" type="file" accept="application/pdf,.pdf" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const mode = el('<select class="sel"><option value="ranges">كل نطاق في ملف</option><option value="one">نطاقات مختارة في ملف واحد</option><option value="pages">كل صفحة لوحدها</option></select>');
    const f1 = el('<div><span class="lbl">طريقة التقسيم</span></div>'); f1.appendChild(mode);
    wrap.appendChild(f1);
    const rangeInp = el('<input class="inp" type="text" dir="ltr" placeholder="1-3, 5, 8-10">');
    const f2 = el('<div><span class="lbl">النطاقات (أرقام الصفحات)</span></div>'); f2.appendChild(rangeInp);
    wrap.appendChild(f2);
    const btn = el('<button class="go" type="button">قسّم</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null, pages = 0;
    const inp = $('#ps-in', drop);
    inp.addEventListener('change', async e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      out.innerHTML = '';
      if (!file) { fileLine(fl, []); btn.disabled = true; return; }
      fileLine(fl, [file]);
      try {
        const { PDFDocument } = await getPdfLib();
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        pages = doc.getPageCount();
        fl.lastElementChild.textContent = fmtBytes(file.size) + ' · ' + ar(pages) + ' صفحة';
        btn.disabled = false;
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أقرا الملف ده. (' + err.message + ')'));
        btn.disabled = true;
      }
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file || !pages) return;
      btn.disabled = true; out.innerHTML = '';
      let ranges = parseRanges(rangeInp.value, pages);
      if (!ranges.length) ranges = [[1, pages]];
      try {
        const { PDFDocument } = await getPdfLib();
        const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const jobs = [];
        if (mode.value === 'pages') {
          for (let p = 1; p <= pages; p++) jobs.push({ pages: [p], name: 'صفحة-' + p + '.pdf' });
        } else if (mode.value === 'one') {
          const all = [];
          ranges.forEach(([a, b]) => { for (let p = a; p <= b; p++) all.push(p); });
          jobs.push({ pages: all, name: baseName(file.name) + '-مختار.pdf' });
        } else {
          ranges.forEach(([a, b]) => {
            const arr = [];
            for (let p = a; p <= b; p++) arr.push(p);
            jobs.push({ pages: arr, name: baseName(file.name) + '-' + (a === b ? a : a + '-' + b) + '.pdf' });
          });
        }
        const made = [];
        for (let i = 0; i < jobs.length; i++) {
          setProg(prog, (i / jobs.length) * 90, 'بقطّع ' + ar(i + 1) + ' من ' + ar(jobs.length));
          const d = await PDFDocument.create();
          const copied = await d.copyPages(src, jobs[i].pages.map(p => p - 1));
          copied.forEach(p => d.addPage(p));
          made.push({ name: jobs[i].name, blob: new Blob([await d.save()], { type: 'application/pdf' }), count: jobs[i].pages.length });
          await nextFrame();
        }
        made.forEach(m => {
          const item = resItem(m.name, ar(m.count) + ' صفحة · ' + fmtBytes(m.blob.size));
          addDl(item, m.blob, m.name);
          out.appendChild(item);
        });
        if (made.length > 1) {
          const zb = await makeZip(made, p => setProg(prog, p, 'بجمع ZIP…'));
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, baseName(file.name) + '-مقسم.zip');
          out.appendChild(b);
        }
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أقسّم الملف. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- نص من PDF ---------- */
let _pdfium = null;
async function getPdfium() {
  if (_pdfium) return _pdfium;
  const base = new URL('vendor/pdfium/', location.href).href;
  const mod = await import(/* @vite-ignore */ base + 'pdfium.js');
  _pdfium = await mod.PDFiumLibrary.init({ wasmUrl: base + 'pdfium.wasm' });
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
/* pdf.js بيدي النص العربي في ترتيبه المنطقي الصح، فبنبدأ بيه.
   PDFium (محرك كروم) بيرجّع النص بترتيب بصري مقلوب، فبنستخدمه كخطة ب لما pdf.js يطلع فاضي. */
async function pdfTextPdfium(file, onp) {
  const lib = await getPdfium();
  const doc = await lib.loadDocument(new Uint8Array(await file.arrayBuffer()));
  const n = doc.getPageCount();
  const out = [];
  for (let i = 0; i < n; i++) {
    let raw = '';
    try { raw = doc.getPage(i).getText() || ''; } catch (_) { raw = ''; }
    out.push(raw.replace(/\r/g, '').split('\n')
      .map(l => (AR_RE.test(l) ? reverseLine(l) : l))
      .join('\n').replace(/\n{3,}/g, '\n\n').trim());
    if (onp) onp((i + 1) / n);
    await nextFrame();
  }
  try { doc.destroy(); } catch (_) { }
  return out;
}
async function pdfText(file, onp) {
  let first = null;
  try { first = await pdfTextPdfjs(file, onp); } catch (_) { first = null; }
  if (first && first.join('').replace(/\s/g, '').length > 3) return first;
  const alt = await pdfTextPdfium(file, onp);
  if (alt.join('').replace(/\s/g, '').length > 3) return alt;
  return first || alt;
}
tool({
  id: 'pdftext', section: 'files', group: 'PDF', name: 'نص من PDF', icon: 'text', c1: '#7c2d12', c2: '#f59e0b',
  desc: 'استخراج النص العربي من ملف PDF بترتيبه الصح',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="pt-in"><span class="drop-ic">🔤</span><span class="drop-t">اختار ملف PDF</span><span class="drop-d">لو الملف صور ممسوحة، مفيش نص يتستخرج</span><input id="pt-in" type="file" accept="application/pdf,.pdf" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const btn = el('<button class="go" type="button">استخرج النص</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#pt-in', drop);
    inp.addEventListener('change', e => {
      file = e.target.files && e.target.files[0];
      e.target.value = '';
      out.innerHTML = '';
      fileLine(fl, file ? [file] : []);
      btn.disabled = !file;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        setProg(prog, 5, 'بجهّز محرك قراءة PDF…');
        const pages = await pdfText(file, p => setProg(prog, 10 + p * 80, 'بستخرج… ' + ar(Math.round(p * 100)) + '%'));
        const text = pages.map((t, i) => (pages.length > 1 ? '--- صفحة ' + (i + 1) + ' ---\n' : '') + t).join('\n\n');
        setProg(prog, 100, 'خلص');
        if (!text.trim()) {
          out.appendChild(note('warn', 'الملف ده صور ممسوحة (سكانر) مش نص، فمفيش نص أستخرجه. جرّب أداة «اقرأ الصورة» على صفحة منه.'));
          hideProg(prog);
          return;
        }
        out.appendChild(note('ok', ar(pages.length) + ' صفحة · ' + ar(text.replace(/\s/g, '').length) + ' حرف'));
        const ta = el('<textarea class="ta" readonly dir="auto"></textarea>');
        ta.value = text;
        out.appendChild(ta);
        const row = el('<div class="mini" style="margin-top:10px"></div>');
        const cp = el('<button type="button">انسخ النص</button>');
        cp.onclick = async () => { cp.textContent = (await copyText(ta.value)) ? 'اتنسخ ✓' : 'مش قادر'; setTimeout(() => cp.textContent = 'انسخ النص', 1500); };
        const dn = el('<button type="button">نزّل TXT</button>');
        dn.onclick = () => dl(new Blob([text], { type: 'text/plain;charset=utf-8' }), baseName(file.name) + '.txt');
        row.appendChild(cp); row.appendChild(dn);
        out.appendChild(row);
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أقرا الملف ده. (' + err.message + ')'));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- QR ---------- */
tool({
  id: 'qr', section: 'qr', group: 'توليد', name: 'QR', icon: 'qr', c1: '#b45309', c2: '#f59e0b',
  desc: 'باركود لأي نص أو رابط — نزّله صورة جاهزة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const ta = el('<textarea class="ta" dir="auto" style="min-height:90px" placeholder="نص أو رابط… مثال: https://selim306306.github.io/adawat/"></textarea>');
    wrap.appendChild(ta);
    const row = el('<div class="grid2"></div>');
    const f1 = el('<div><span class="lbl">المقاس</span></div>');
    const size = el('<select class="sel"><option value="256">256 px</option><option value="512" selected>512 px</option><option value="1024">1024 px</option></select>');
    f1.appendChild(size);
    const f2 = el('<div><span class="lbl">اللون</span></div>');
    const color = el('<input type="color" value="#14283f" style="width:100%;height:44px;border-radius:12px;border:1px solid var(--line-2);background:#fff">');
    f2.appendChild(color);
    row.appendChild(f1); row.appendChild(f2);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">اعمل QR</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    btn.onclick = async () => {
      const text = ta.value.trim();
      out.innerHTML = '';
      if (!text) { ta.focus(); return; }
      try {
        await loadScript('qrcode.min.js');
        const box = el('<div style="position:absolute;left:-9999px;top:0"></div>');
        document.body.appendChild(box);
        new QRCode(box, { text, width: +size.value, height: +size.value, colorDark: color.value || '#14283f', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
        await new Promise(r => setTimeout(r, 60));
        const cv = box.querySelector('canvas');
        let blob;
        if (cv) blob = await canvasToBlob(cv, 'image/png');
        else {
          const im = box.querySelector('img');
          if (!im) throw new Error('مش قادر أرسم الباركود');
          blob = await (await fetch(im.src)).blob();
        }
        box.remove();
        const prev = el('<div class="qr-preview" style="margin-bottom:10px"></div>');
        const im = document.createElement('img');
        im.src = URL.createObjectURL(blob);
        prev.appendChild(im);
        out.appendChild(prev);
        const item = resItem('QR · ' + size.value + 'px', fmtBytes(blob.size));
        addDl(item, blob, 'QR.png', 'نزّل PNG');
        out.appendChild(item);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
      }
    };
  }
});

/* ---------- تواريخ هجري / ميلادي ---------- */
const HIJRI_FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
const HIJRI_NAMES = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const GREG_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function toHijri(date) {
  const p = HIJRI_FMT.formatToParts(date).reduce((a, x) => { a[x.type] = x.value; return a; }, {});
  return { y: +p.year, m: +p.month, d: +p.day };
}
function hijriToGregorian(hy, hm, hd) {
  const target = hy * 10000 + hm * 100 + hd;
  let d = new Date(Date.UTC(Math.round(622 + (hy - 1) * 0.970224), 0, 1));
  for (let i = 0; i < 900; i++) {
    const h = toHijri(d);
    const v = h.y * 10000 + h.m * 100 + h.d;
    if (v === target) return d;
    d = new Date(d.getTime() + (v < target ? 86400000 : -86400000));
  }
  return null;
}
function ymdInputs(prefix) {
  const wrap = el('<div class="grid2" style="grid-template-columns:1fr 1fr 1fr"></div>');
  return wrap;
}
tool({
  id: 'dates', section: 'calc', name: 'هجري ↔ ميلادي', icon: 'calendar', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'حوّل أي تاريخ بين الهجري والميلادي في الاتجاهين',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const today = new Date();
    const th = toHijri(today);

    // ميلادي → هجري
    const c1 = el('<div class="out"><div class="out-head"><b>ميلادي ← هجري</b></div><div class="out-body" style="white-space:normal"></div></div>');
    const b1 = $('.out-body', c1);
    const gInput = el('<input class="inp" type="date" dir="ltr">');
    gInput.value = today.toISOString().slice(0, 10);
    const f1 = el('<div><span class="lbl">التاريخ الميلادي</span></div>'); f1.appendChild(gInput);
    wrap.appendChild(f1);
    wrap.appendChild(c1);
    const upd1 = () => {
      const v = gInput.value;
      if (!v) { b1.textContent = ''; return; }
      const d = new Date(v + 'T12:00:00Z');
      const h = toHijri(d);
      b1.innerHTML = '<div class="kv"><b>هجري</b><span>' + ar(h.d) + ' ' + HIJRI_NAMES[h.m - 1] + ' ' + ar(h.y) + ' هـ</span></div>' +
        '<div class="kv"><b>بالأرقام</b><span dir="ltr">' + h.y + '/' + String(h.m).padStart(2, '0') + '/' + String(h.d).padStart(2, '0') + '</span></div>' +
        '<div class="kv"><b>اليوم</b><span>' + d.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' }) + '</span></div>';
    };
    gInput.addEventListener('change', upd1);
    upd1();

    // هجري → ميلادي
    wrap.appendChild(el('<div style="height:6px"></div>'));
    const f2 = el('<div><span class="lbl">التاريخ الهجري</span></div>');
    const hRow = el('<div class="grid2" style="grid-template-columns:1fr 1.4fr 1fr"></div>');
    const hd = el('<input class="inp" type="number" min="1" max="30" dir="ltr">'); hd.value = th.d;
    const hm = el('<select class="sel">' + HIJRI_NAMES.map((n, i) => '<option value="' + (i + 1) + '">' + n + '</option>').join('') + '</select>');
    hm.value = String(th.m);
    const hy = el('<input class="inp" type="number" min="1300" max="1600" dir="ltr">'); hy.value = th.y;
    hRow.appendChild(hd); hRow.appendChild(hm); hRow.appendChild(hy);
    f2.appendChild(hRow);
    wrap.appendChild(f2);
    const c2 = el('<div class="out"><div class="out-head"><b>هجري ← ميلادي</b></div><div class="out-body" style="white-space:normal"></div></div>');
    const b2 = $('.out-body', c2);
    wrap.appendChild(c2);
    const upd2 = () => {
      const d = hijriToGregorian(+hy.value, +hm.value, +hd.value);
      if (!d) { b2.textContent = 'التاريخ ده مش موجود. اتأكد من اليوم والشهر.'; return; }
      b2.innerHTML = '<div class="kv"><b>ميلادي</b><span>' + ar(d.getUTCDate()) + ' ' + GREG_NAMES[d.getUTCMonth()] + ' ' + ar(d.getUTCFullYear()) + ' م</span></div>' +
        '<div class="kv"><b>بالأرقام</b><span dir="ltr">' + d.toISOString().slice(0, 10) + '</span></div>' +
        '<div class="kv"><b>اليوم</b><span>' + d.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' }) + '</span></div>';
    };
    [hd, hm, hy].forEach(x => x.addEventListener('change', upd2));
    upd2();
    body.appendChild(wrap);
  }
});

/* ---------- حساب العمر ---------- */
tool({
  id: 'age', section: 'calc', name: 'حساب العمر', icon: 'cake', c1: '#be123c', c2: '#fb7185',
  desc: 'عمرك بالسنين والشهور والأيام، وبالهجري كمان، والعدّاد للعيد الجاي',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const f1 = el('<div><span class="lbl">تاريخ الميلاد</span></div>');
    const inp = el('<input class="inp" type="date" dir="ltr">');
    f1.appendChild(inp);
    wrap.appendChild(f1);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    const upd = () => {
      out.innerHTML = '';
      if (!inp.value) return;
      const birth = new Date(inp.value + 'T12:00:00Z');
      const now = new Date();
      if (birth > now) { out.appendChild(note('warn', 'التاريخ ده في المستقبل.')); return; }
      let y = now.getFullYear() - birth.getFullYear();
      let m = now.getMonth() - birth.getMonth();
      let d = now.getDate() - birth.getDate();
      if (d < 0) {
        m--;
        const prev = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        d += prev;
      }
      if (m < 0) { y--; m += 12; }
      const days = Math.floor((now - birth) / 86400000);
      const hb = toHijri(birth), hn = toHijri(now);
      let hy = hn.y - hb.y;
      if (hn.m < hb.m || (hn.m === hb.m && hn.d < hb.d)) hy--;
      let next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
      if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate());
      const toNext = Math.ceil((next - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      out.appendChild(note('ok', 'عمرك ' + ar(y) + ' سنة و' + ar(m) + ' شهر و' + ar(d) + ' يوم'));
      const kv = (k, v) => out.appendChild(el('<div class="kv"><b>' + k + '</b><span>' + v + '</span></div>'));
      kv('بالهجري', ar(hy) + ' سنة');
      kv('إجمالي الأيام', ar(days) + ' يوم');
      kv('إجمالي الأسابيع', ar(Math.floor(days / 7)) + ' أسبوع');
      kv('عيد الميلاد الجاي', toNext === 0 ? 'النهارده 🎉' : 'بعد ' + ar(toNext) + ' يوم');
      kv('يوم الميلاد', birth.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' }));
    };
    inp.addEventListener('change', upd);
    upd();
  }
});

/* ---------- تحويل وحدات ---------- */
const UNITS = {
  'طول': { 'ملليمتر': 0.001, 'سنتيمتر': 0.01, 'متر': 1, 'كيلومتر': 1000, 'بوصة': 0.0254, 'قدم': 0.3048, 'ياردة': 0.9144, 'ميل': 1609.344 },
  'وزن': { 'ملليجرام': 1e-6, 'جرام': 0.001, 'كيلوجرام': 1, 'طن': 1000, 'أونصة': 0.0283495, 'رطل': 0.453592 },
  'مساحة': { 'سنتيمتر مربع': 0.0001, 'متر مربع': 1, 'كيلومتر مربع': 1e6, 'فدان': 4200.83, 'هكتار': 10000, 'قدم مربع': 0.092903 },
  'حجم': { 'ملليلتر': 0.001, 'لتر': 1, 'متر مكعب': 1000, 'كوب': 0.24, 'جالون': 3.78541 },
  'سرعة': { 'متر/ثانية': 1, 'كم/ساعة': 0.277778, 'ميل/ساعة': 0.44704, 'عقدة': 0.514444 },
  'بيانات': { 'بايت': 1, 'كيلوبايت': 1024, 'ميجابايت': 1048576, 'جيجابايت': 1073741824, 'تيرابايت': 1099511627776 },
  'زمن': { 'ثانية': 1, 'دقيقة': 60, 'ساعة': 3600, 'يوم': 86400, 'أسبوع': 604800 }
};
tool({
  id: 'units', section: 'calc', name: 'تحويل وحدات', icon: 'units', c1: '#047857', c2: '#34d399',
  desc: 'طول، وزن، مساحة، حجم، سرعة، بيانات، وزمن — وكمان الحرارة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const cat = el('<select class="sel">' + Object.keys(UNITS).map(k => '<option>' + k + '</option>').join('') + '<option>حرارة</option></select>');
    const f0 = el('<div><span class="lbl">نوع الوحدة</span></div>'); f0.appendChild(cat);
    wrap.appendChild(f0);
    const val = el('<input class="inp" type="number" dir="ltr" value="1">');
    const f1 = el('<div><span class="lbl">القيمة</span></div>'); f1.appendChild(val);
    const from = el('<select class="sel"></select>');
    const f2 = el('<div><span class="lbl">من</span></div>'); f2.appendChild(from);
    const to = el('<select class="sel"></select>');
    const f3 = el('<div><span class="lbl">إلى</span></div>'); f3.appendChild(to);
    const row = el('<div class="grid2"></div>');
    row.appendChild(f1); row.appendChild(el('<div></div>'));
    wrap.appendChild(row);
    const row2 = el('<div class="grid2"></div>');
    row2.appendChild(f2); row2.appendChild(f3);
    wrap.appendChild(row2);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    const TEMP = { 'سيلزيوس': 'C', 'فهرنهايت': 'F', 'كلفن': 'K' };
    const fillUnits = () => {
      const list = cat.value === 'حرارة' ? Object.keys(TEMP) : Object.keys(UNITS[cat.value]);
      from.innerHTML = list.map(u => '<option>' + u + '</option>').join('');
      to.innerHTML = list.map((u, i) => '<option' + (i === 1 ? ' selected' : '') + '>' + u + '</option>').join('');
      calc();
    };
    const convTemp = (v, a, b) => {
      const c = a === 'C' ? v : a === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
      return b === 'C' ? c : b === 'F' ? c * 9 / 5 + 32 : c + 273.15;
    };
    const calc = () => {
      out.innerHTML = '';
      const v = parseFloat(val.value);
      if (isNaN(v)) return;
      let res;
      if (cat.value === 'حرارة') res = convTemp(v, TEMP[from.value], TEMP[to.value]);
      else {
        const table = UNITS[cat.value];
        res = v * table[from.value] / table[to.value];
      }
      const pretty = Math.abs(res) >= 1e9 || (Math.abs(res) < 1e-6 && res !== 0) ? res.toExponential(4) : (+res.toFixed(6)).toLocaleString('en-US');
      out.appendChild(note('ok', ar(v) + ' ' + from.value + ' = ' + pretty + ' ' + to.value));
    };
    cat.addEventListener('change', fillUnits);
    [val, from, to].forEach(x => x.addEventListener('input', calc));
    [from, to].forEach(x => x.addEventListener('change', calc));
    fillUnits();
  }
});
