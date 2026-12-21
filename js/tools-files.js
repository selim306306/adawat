/* أدوات — قسم الملفات: PDF وصور و ZIP */

/* ---------- مساعدات مشتركة ---------- */
async function getPdfJs() {
  if (!window.pdfjsLib) {
    await loadScript('pdf.min.js');
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    }
  }
  if (!window.pdfjsLib) throw new Error('مش قادر أنزّل محرك قراءة PDF');
  return window.pdfjsLib;
}
async function readBytes(file) { return new Uint8Array(await file.arrayBuffer()); }

async function loadPdfDoc(file, opts) {
  const lib = await getPdfLib();
  const bytes = await readBytes(file);
  let doc;
  try {
    doc = await lib.PDFDocument.load(bytes, opts || {});
  } catch (e) {
    if (/encrypt/i.test(e.message || '')) {
      const err = new Error('الملف مقفول بكلمة سر. افتحه الأول بأداة «فك قفل PDF».');
      err.code = 'encrypted';
      throw err;
    }
    throw new Error('مش قادر أفتح الملف — اتأكد إنه PDF سليم');
  }
  return { lib, bytes, doc };
}

/* يحوّل نص لعرض شفاف (PNG) عشان العربي يطلع صح جوه PDF */
async function textToPng(text, opt) {
  const o = Object.assign({ size: 12, color: '#1f2937', weight: 700, rtl: true }, opt || {});
  const scale = 4;
  const cv = document.createElement('canvas');
  let ctx = cv.getContext('2d');
  const font = o.weight + ' ' + Math.round(o.size * scale) + 'px Cairo, Tahoma, Arial, sans-serif';
  ctx.font = font;
  const w = Math.max(1, Math.ceil(ctx.measureText(text).width) + 10);
  const h = Math.max(1, Math.ceil(o.size * scale * 1.45));
  cv.width = w; cv.height = h;
  ctx = cv.getContext('2d');
  ctx.font = font;
  ctx.fillStyle = o.color;
  ctx.textBaseline = 'middle';
  ctx.direction = o.rtl ? 'rtl' : 'ltr';
  ctx.fillText(text, o.rtl ? w - 5 : 5, h / 2);
  const blob = await canvasToBlob(cv, 'image/png');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), wPt: w / scale, hPt: h / scale };
}

function pdfDrop(id, label, accept) {
  return el('<label class="drop" for="' + id + '"><span class="drop-ic">📄</span><span class="drop-t">' +
    (label || 'اختار ملف PDF') + '</span><span class="drop-d">' + (accept || 'pdf — ومفيش رفع لأي سيرفر') +
    '</span><input id="' + id + '" type="file" accept="application/pdf" hidden></label>');
}
function selField(label, options, sel) {
  const f = el('<div><span class="lbl">' + label + '</span></div>');
  const s = el('<select class="sel"></select>');
  options.forEach(o => {
    const op = document.createElement('option');
    op.value = o[0]; op.textContent = o[1];
    if (o[0] === sel) op.selected = true;
    s.appendChild(op);
  });
  f.appendChild(s);
  return { box: f, sel: s };
}
function inField(label, value, type) {
  const f = el('<div><span class="lbl">' + label + '</span></div>');
  const i = el('<input class="inp" type="' + (type || 'text') + '" dir="ltr">');
  if (value != null) i.value = value;
  f.appendChild(i);
  return { box: f, inp: i };
}

/* ---------- ضغط PDF ---------- */
tool({
  id: 'pdfcompress', section: 'files', group: 'PDF', name: 'ضغط PDF', icon: 'compress', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'قلّل حجم الملف بجودة تختارها — الصفحات بتتحول صور مضغوطة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('pc-in', 'اختار ملف PDF', 'pdf — الضغط بيحصل على جهازك');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const q = selField('الجودة', [['0.85', 'عالية — أوضح'], ['0.7', 'متوسطة — متوازنة'], ['0.5', 'صغيرة — أصغر حجم']], '0.7');
    const d = selField('الدقة', [['1.5', 'عادية (108 dpi)'], ['2', 'أعلى (144 dpi)'], ['1', 'صغيرة (72 dpi)']], '1.5');
    row.appendChild(q.box); row.appendChild(d.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">اضغط الملف</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    let file = null;
    const inp = $('#pc-in', drop);
    inp.addEventListener('change', e => {
      file = (e.target.files || [])[0] || null;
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
        const { lib, bytes, doc } = await loadPdfDoc(file);
        setProg(prog, 8, 'بحاول ضغط بدون تغيير الجودة…');
        let lossless = null;
        try { lossless = await doc.save({ useObjectStreams: true }); } catch (_) { }
        const pdfjs = await getPdfJs();
        setProg(prog, 15, 'بقرا الصفحات…');
        const src = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
        const total = src.numPages;
        const outDoc = await lib.PDFDocument.create();
        const quality = +q.sel.value;
        const scale = +d.sel.value;
        for (let i = 1; i <= total; i++) {
          setProg(prog, 15 + (i / total) * 75, 'بضغط صفحة ' + ar(i) + ' من ' + ar(total));
          const page = await src.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale });
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.floor(vp.width));
          cv.height = Math.max(1, Math.floor(vp.height));
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cv.width, cv.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const jpg = await canvasToBlob(cv, 'image/jpeg', quality);
          const img = await outDoc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
          const p = outDoc.addPage([base.width, base.height]);
          p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
          await nextFrame();
        }
        setProg(prog, 95, 'بجهّز الملف…');
        const raster = await outDoc.save();
        let best = raster, how = 'صور مضغوطة';
        if (lossless && lossless.length < raster.length) { best = lossless; how = 'ضغط بدون تغيير الجودة'; }
        const blob = new Blob([best], { type: 'application/pdf' });
        setProg(prog, 100, 'خلص');
        const saved = file.size - blob.size;
        out.appendChild(note(blob.size < file.size ? 'ok' : 'warn',
          'قبل: ' + fmtBytes(file.size) + ' — بعد: ' + fmtBytes(blob.size) +
          (blob.size < file.size ? ' (وفّرت ' + ar(Math.round(saved / file.size * 100)) + '%)' : ' — الملف ده مضغوط أصلاً، مفيش توفير') +
          ' · الطريقة: ' + how));
        const item = resItem(baseName(file.name) + '-مضغوط.pdf', fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مضغوط.pdf', 'نزّل');
        out.appendChild(item);
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- PDF → صور ---------- */
tool({
  id: 'pdf2img', section: 'files', group: 'PDF', name: 'PDF → صور', icon: 'pdfimg', c1: '#0e7490', c2: '#22d3ee',
  desc: 'حوّل كل صفحة لصورة جاهزة — نزّلها واحدة واحدة أو ZIP',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('p2i-in', 'اختار ملف PDF', 'كل صفحة هتطلع صورة');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const fmt = selField('الصيغة', [['image/jpeg', 'JPG — أصغر'], ['image/png', 'PNG — أوضح']], 'image/jpeg');
    const dpi = selField('الدقة', [['2', 'عالية (144 dpi)'], ['1.5', 'عادية (108 dpi)'], ['3', 'أعلى (216 dpi)']], '2');
    row.appendChild(fmt.box); row.appendChild(dpi.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">حوّل لصور</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#p2i-in', drop);
    inp.addEventListener('change', e => {
      file = (e.target.files || [])[0] || null;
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
        const pdfjs = await getPdfJs();
        const src = await pdfjs.getDocument({ data: await readBytes(file) }).promise;
        const total = src.numPages;
        const type = fmt.sel.value;
        const ext = type === 'image/png' ? 'png' : 'jpg';
        const scale = +dpi.sel.value;
        const done = [];
        for (let i = 1; i <= total; i++) {
          setProg(prog, (i / total) * 92, 'بصوّر صفحة ' + ar(i) + ' من ' + ar(total));
          const page = await src.getPage(i);
          const vp = page.getViewport({ scale });
          const cv = document.createElement('canvas');
          cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
          const ctx = cv.getContext('2d');
          if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const blob = await canvasToBlob(cv, type, 0.9);
          done.push({ name: baseName(file.name) + '-صفحة-' + (i) + '.' + ext, blob, w: cv.width, h: cv.height });
          await nextFrame();
        }
        setProg(prog, 96, 'بجهّز النتائج…');
        out.appendChild(note('ok', ar(done.length) + ' صفحة اتحولت — كلها على جهازك'));
        done.forEach(d => {
          const item = resItem(d.name, d.w + '×' + d.h + ' · ' + fmtBytes(d.blob.size));
          const th = document.createElement('img');
          th.className = 'thumb'; th.src = URL.createObjectURL(d.blob);
          item.prepend(th);
          addDl(item, d.blob, d.name, 'نزّل');
          out.appendChild(item);
        });
        if (done.length > 1) {
          const zb = await makeZip(done, p => setProg(prog, 96 + p * 0.04, 'بجمع ZIP…'));
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, baseName(file.name) + '-صور.zip');
          out.appendChild(b);
        }
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- تدوير صفحات PDF ---------- */
tool({
  id: 'pdfrotate', section: 'files', group: 'PDF', name: 'تدوير صفحات', icon: 'rotate', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'لف الصفحات المقلوبة أو الجانبية — كل الصفحات أو صفحات معينة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('pr-in', 'اختار ملف PDF', 'هتشوف عدد الصفحات الأول');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const deg = selField('مقدار التدوير', [['90', '90° مع عقارب الساعة'], ['180', '180° (مقلوب)'], ['270', '270° عكس عقارب الساعة']], '90');
    const pages = inField('الصفحات (فاضي = الكل)', '', 'text');
    pages.inp.placeholder = 'مثال: 1,3,5-7';
    row.appendChild(deg.box); row.appendChild(pages.box);
    wrap.appendChild(row);
    wrap.appendChild(el('<p class="hint">سيب خانة الصفحات فاضية لو عايز تلف الملف كله.</p>'));
    const btn = el('<button class="go" type="button">دوّر ونزّل</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null, doc = null, pdfLib = null;
    const inp = $('#pr-in', drop);
    inp.addEventListener('change', async e => {
      file = (e.target.files || [])[0] || null;
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = '';
      btn.disabled = !file;
      doc = null;
      if (file) {
        try {
          const r = await loadPdfDoc(file);
          doc = r.doc; pdfLib = r.lib;
          out.appendChild(note('ok', 'الملف فيه ' + ar(doc.getPageCount()) + ' صفحة'));
        } catch (err) { out.appendChild(note('bad', err.message)); btn.disabled = true; }
      }
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!doc) return;
      btn.disabled = true;
      try {
        const lib = pdfLib;
        const total = doc.getPageCount();
        let list = [];
        const spec = pages.inp.value.trim();
        if (!spec) { for (let i = 0; i < total; i++) list.push(i); }
        else {
          spec.split(/[,،\s]+/).filter(Boolean).forEach(part => {
            const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
            if (m) {
              const a = Math.max(1, +m[1]), b = Math.min(total, +m[2]);
              for (let i = a; i <= b; i++) list.push(i - 1);
            } else if (/^\d+$/.test(part)) {
              const n = +part;
              if (n >= 1 && n <= total) list.push(n - 1);
            }
          });
        }
        list = Array.from(new Set(list));
        if (!list.length) throw new Error('مفيش صفحات مطابقة — اكتب أرقام بين 1 و ' + ar(total));
        const d = +deg.sel.value;
        const pg = doc.getPages();
        list.forEach(i => {
          const cur = pg[i].getRotation().angle || 0;
          pg[i].setRotation(lib.degrees(((cur + d) % 360 + 360) % 360));
        });
        const bytes = await doc.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        out.innerHTML = '';
        out.appendChild(note('ok', 'اتلفّت ' + ar(list.length) + ' صفحة بزاوية ' + ar(d) + '°'));
        const item = resItem(baseName(file.name) + '-مدوّر.pdf', fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مدوّر.pdf', 'نزّل');
        out.appendChild(item);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- أرقام الصفحات ---------- */
tool({
  id: 'pagenum', section: 'files', group: 'PDF', name: 'أرقام صفحات', icon: 'pagenum', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'حط ترقيم على كل صفحة — بأرقام عربية أو إنجليزية ومكان تختاره',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('pn-in', 'اختار ملف PDF', 'الترقيم بيترسم على جهازك');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row1 = el('<div class="grid2"></div>');
    const pos = selField('المكان', [['bc', 'أسفل النص'], ['br', 'أسفل يمين'], ['bl', 'أسفل شمال'], ['tc', 'أعلى النص'], ['tr', 'أعلى يمين'], ['tl', 'أعلى شمال']], 'bc');
    const fmt = selField('الشكل', [['n', 'رقم بس'], ['n-t', 'رقم / الإجمالي'], ['page-n', 'صفحة رقم']], 'n');
    row1.appendChild(pos.box); row1.appendChild(fmt.box);
    wrap.appendChild(row1);
    const row2 = el('<div class="grid2"></div>');
    const start = inField('يبدأ من رقم', '1', 'number');
    const digits = selField('الأرقام', [['ar', 'عربية ١٢٣'], ['en', 'إنجليزية 123']], 'ar');
    row2.appendChild(start.box); row2.appendChild(digits.box);
    wrap.appendChild(row2);
    const row3 = el('<div class="grid2"></div>');
    const size = inField('حجم الخط (pt)', '11', 'number');
    const skip = selField('الصفحة الأولى', [['no', 'ترقّمها عادي'], ['yes', 'سيبها من غير رقم']], 'no');
    row3.appendChild(size.box); row3.appendChild(skip.box);
    wrap.appendChild(row3);
    const btn = el('<button class="go" type="button">حط الأرقام ونزّل</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#pn-in', drop);
    inp.addEventListener('change', e => {
      file = (e.target.files || [])[0] || null;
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
        const { lib, doc } = await loadPdfDoc(file);
        const total = doc.getPageCount();
        const first = Math.max(0, (+start.inp.value || 1) - 1);
        const fs = Math.max(6, Math.min(48, +size.inp.value || 11));
        const useAr = digits.sel.value === 'ar';
        const pages = doc.getPages();
        const color = lib.rgb(0.24, 0.28, 0.34);
        for (let i = 0; i < total; i++) {
          if (skip.sel.value === 'yes' && i === 0) continue;
          setProg(prog, (i / total) * 90, 'بكتب رقم صفحة ' + ar(i + 1));
          const num = i + first;
          const nStr = useAr ? ar(num) : String(num);
          const totStr = useAr ? ar(total) : String(total);
          let text = nStr;
          if (fmt.sel.value === 'n-t') text = nStr + ' / ' + totStr;
          else if (fmt.sel.value === 'page-n') text = (useAr ? 'صفحة ' : 'Page ') + nStr;
          const png = await textToPng(text, { size: fs, color: '#3d4655' });
          const img = await doc.embedPng(png.bytes);
          const p = pages[i];
          const { width, height } = p.getSize();
          const pad = fs * 1.2;
          const posv = pos.sel.value;
          let x, y;
          if (posv[0] === 'b') y = pad * 0.6; else y = height - pad * 0.6 - png.hPt;
          if (posv[1] === 'c') x = (width - png.wPt) / 2;
          else if (posv[1] === 'r') x = pad;
          else x = width - pad - png.wPt;
          p.drawImage(img, { x, y, width: png.wPt, height: png.hPt });
          await nextFrame();
        }
        setProg(prog, 96, 'بجهّز الملف…');
        const bytes = await doc.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        out.appendChild(note('ok', 'الترقيم اتحط على ' + ar(total) + ' صفحة'));
        const item = resItem(baseName(file.name) + '-مرقّم.pdf', fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مرقّم.pdf', 'نزّل');
        out.appendChild(item);
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- قفل PDF بكلمة سر ---------- */
tool({
  id: 'pdfprotect', section: 'files', group: 'PDF', name: 'قفل بكلمة سر', icon: 'lock', c1: '#be123c', c2: '#fb7185',
  desc: 'حط كلمة سر على الملف — محدش يفتحه غير اللي معاه الكلمة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('pp-in', 'اختار ملف PDF', 'التشفير بيحصل على جهازك');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div class="grid2"></div>');
    const p1 = inField('كلمة السر', '', 'text');
    const p2 = inField('نفس الكلمة تاني', '', 'text');
    p1.inp.type = 'password'; p2.inp.type = 'password';
    row.appendChild(p1.box); row.appendChild(p2.box);
    wrap.appendChild(row);
    const row2 = el('<div class="grid2"></div>');
    const owner = inField('كلمة سر المالك (اختياري)', '', 'text');
    owner.inp.type = 'password';
    row2.appendChild(owner.box);
    wrap.appendChild(row2);
    wrap.appendChild(el('<p class="hint">كلمة المالك بتمنع التعديل والطباعة لو حبيت. لو سيبتها فاضية، كلمة السر هي اللي بتحمي الاتنين.</p>'));
    const btn = el('<button class="go" type="button">اقفل الملف</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#pp-in', drop);
    inp.addEventListener('change', e => {
      file = (e.target.files || [])[0] || null;
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = '';
      btn.disabled = !file;
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!file) return;
      const pass = p1.inp.value;
      if (pass.length < 4) { toast('كلمة السر ٤ حروف على الأقل'); p1.inp.focus(); return; }
      if (pass !== p2.inp.value) { toast('الكلمتين مش زي بعض'); p2.inp.focus(); return; }
      btn.disabled = true; out.innerHTML = '';
      try {
        await getPdfLib();
        await loadScript('pdf-encrypt-lite.umd.js');
        if (!window.PDFEncryptLite) throw new Error('مش قادر أنزّل محرك القفل');
        const bytes = await readBytes(file);
        const enc = await window.PDFEncryptLite.encryptPDF(bytes, pass, owner.inp.value || pass);
        const outBytes = enc instanceof Uint8Array ? enc : new Uint8Array(enc);
        const blob = new Blob([outBytes], { type: 'application/pdf' });
        out.appendChild(note('ok', 'الملف اتقفل — هيسأل على كلمة السر أول ما يتفتح في أي برنامج. الكلمة مش محفوظة عندنا، احفظها في مكان آمن.'));
        const item = resItem(baseName(file.name) + '-مقفول.pdf', fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مقفول.pdf', 'نزّل');
        out.appendChild(item);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- فك قفل PDF ---------- */
tool({
  id: 'pdfunlock', section: 'files', group: 'PDF', name: 'فك القفل', icon: 'unlock', c1: '#047857', c2: '#34d399',
  desc: 'شيل الحماية عن ملف مقفول — لو معاك كلمة السر أو الملف محمي من التعديل بس',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = pdfDrop('pu-in', 'اختار ملف PDF مقفول', 'بيتفك على جهازك');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row = el('<div></div>');
    const p1 = inField('كلمة السر (لو الملف بيسأل عليها)', '', 'text');
    p1.inp.type = 'password';
    row.appendChild(p1.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">افك القفل ونزّل</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null;
    const inp = $('#pu-in', drop);
    inp.addEventListener('change', e => {
      file = (e.target.files || [])[0] || null;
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
        const lib = await getPdfLib();
        const bytes = await readBytes(file);
        let doc = null, lastErr = null;
        const tries = [];
        if (p1.inp.value) tries.push({ password: p1.inp.value });
        tries.push({ ignoreEncryption: true });
        for (const opt of tries) {
          try { doc = await lib.PDFDocument.load(bytes, opt); break; } catch (e) { lastErr = e; }
        }
        if (!doc) {
          throw new Error(/password|encrypt/i.test(lastErr && lastErr.message || '')
            ? 'الملف بيسأل على كلمة سر — اكتبها فوق وجرّب تاني'
            : 'مش قادر أفتح الملف');
        }
        const outBytes = await doc.save();
        // تأكيد إن الملف الناتج بيفتح من غير كلمة سر
        let okOpen = true;
        try { await lib.PDFDocument.load(outBytes); } catch (_) { okOpen = false; }
        const blob = new Blob([outBytes], { type: 'application/pdf' });
        out.appendChild(note(okOpen ? 'ok' : 'warn', okOpen
          ? 'الملف اتفك — هيفتح في أي برنامج من غير كلمة سر'
          : 'طلع ملف بس لسه بيسأل على كلمة سر — جرّب تكتب كلمة السر الصحيحة فوق'));
        const item = resItem(baseName(file.name) + '-مفتوح.pdf', fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مفتوح.pdf', 'نزّل');
        out.appendChild(item);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- قص صورة ---------- */
tool({
  id: 'imgcrop', section: 'files', group: 'صور', name: 'قص صورة', icon: 'crop', c1: '#b45309', c2: '#f59e0b',
  desc: 'اختار الجزء اللي عايزه من الصورة واسحبه بإيدك',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="ic-in"><span class="drop-ic">✂️</span><span class="drop-t">اختار صورة</span><span class="drop-d">jpg / png / webp</span><input id="ic-in" type="file" accept="image/*" hidden></label>');
    wrap.appendChild(drop);
    const ratios = el('<div class="mini"></div>');
    [['0', 'حر'], ['1', 'مربع ١:١'], ['1.3333', '٤:٣'], ['0.75', '٣:٤'], ['1.7778', '١٦:٩'], ['0.5625', '٩:١٦']].forEach(r => {
      const b = el('<button type="button" class="chipbtn' + (r[0] === '0' ? ' is-on' : '') + '">' + r[1] + '</button>');
      b.dataset.r = r[0];
      b.onclick = () => {
        $$('.chipbtn', ratios).forEach(x => x.classList.toggle('is-on', x === b));
        ratio = +r[0];
        applyRatio();
      };
      ratios.appendChild(b);
    });
    wrap.appendChild(ratios);
    const stage = el('<div class="prev-wrap" hidden style="position:relative;display:inline-block;padding:0;border:0;background:transparent;margin-top:10px"></div>');
    wrap.appendChild(stage);
    const row = el('<div class="grid2"></div>');
    const fmt = selField('الصيغة', [['image/jpeg', 'JPG'], ['image/png', 'PNG']], 'image/jpeg');
    row.appendChild(fmt.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">اقصص ونزّل</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    let file = null, img = null, ratio = 0, box = null;
    const inp = $('#ic-in', drop);
    inp.addEventListener('change', async e => {
      file = (e.target.files || [])[0] || null;
      e.target.value = '';
      out.innerHTML = '';
      btn.disabled = !file;
      if (!file) { stage.hidden = true; return; }
      try {
        const r = await loadImageFrom(file);
        img = r.img;
        stage.innerHTML = '';
        stage.hidden = false;
        const maxW = Math.min(560, body.clientWidth - 8 || 320);
        const w = Math.min(maxW, img.naturalWidth);
        const h = Math.round(w * img.naturalHeight / img.naturalWidth);
        img.style.width = w + 'px'; img.style.height = h + 'px';
        img.style.display = 'block'; img.style.borderRadius = '10px';
        img.style.userSelect = 'none'; img.draggable = false;
        stage.appendChild(img);
        box = el('<div style="position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(20,40,63,.45);border-radius:4px;touch-action:none;cursor:move"></div>');
        stage.appendChild(box);
        ['nw', 'ne', 'sw', 'se'].forEach(k => {
          const hnd = el('<i data-h="' + k + '" style="position:absolute;width:16px;height:16px;background:#fff;border:2px solid #c9a227;border-radius:50%;touch-action:none"></i>');
          box.appendChild(hnd);
        });
        setBox(Math.round(w * 0.1), Math.round(h * 0.1), Math.round(w * 0.8), Math.round(h * 0.8));
        placeHandles();
        attachDrag(stage, box);
        applyRatio();
      } catch (err) { out.appendChild(note('bad', err.message)); }
    });
    btn.disabled = true;

    function setBox(x, y, w, h) {
      const st = stage.getBoundingClientRect();
      const iw = img.clientWidth, ih = img.clientHeight;
      w = Math.max(24, Math.min(w, iw)); h = Math.max(24, Math.min(h, ih));
      x = Math.max(0, Math.min(x, iw - w)); y = Math.max(0, Math.min(y, ih - h));
      box.style.left = x + 'px'; box.style.top = y + 'px';
      box.style.width = w + 'px'; box.style.height = h + 'px';
      box.dataset.w = w; box.dataset.h = h;
    }
    function placeHandles() {
      $$('i', box).forEach(hnd => {
        const k = hnd.dataset.h;
        hnd.style.left = (k.includes('w') ? -8 : box.clientWidth - 8) + 'px';
        hnd.style.top = (k.includes('n') ? -8 : box.clientHeight - 8) + 'px';
      });
    }
    function applyRatio() {
      if (!ratio || !box || !img) return;
      const w = +box.dataset.w;
      const h = Math.round(w / ratio);
      setBox(+box.style.left.replace('px', ''), +box.style.top.replace('px', ''), w, h);
      placeHandles();
    }
    function attachDrag(stage, box) {
      let mode = null, sx = 0, sy = 0, ox = 0, oy = 0, ow = 0, oh = 0;
      const start = (e, m) => {
        mode = m;
        const p = e.touches ? e.touches[0] : e;
        sx = p.clientX; sy = p.clientY;
        ox = parseFloat(box.style.left); oy = parseFloat(box.style.top);
        ow = +box.dataset.w; oh = +box.dataset.h;
        e.preventDefault();
      };
      const move = e => {
        if (!mode) return;
        const p = e.touches ? e.touches[0] : e;
        const dx = p.clientX - sx, dy = p.clientY - sy;
        if (mode === 'move') { setBox(ox + dx, oy + dy, ow, oh); }
        else {
          let x = ox, y = oy, w = ow, h = oh;
          if (mode.includes('e')) w = ow + dx;
          if (mode.includes('s')) h = oh + dy;
          if (mode.includes('w')) { w = ow - dx; x = ox + dx; }
          if (mode.includes('n')) { h = oh - dy; y = oy + dy; }
          if (ratio) h = w / ratio;
          setBox(x, y, w, h);
        }
        placeHandles();
        e.preventDefault();
      };
      const end = () => { mode = null; };
      box.addEventListener('pointerdown', e => { if (e.target.tagName === 'I') return; start(e, 'move'); });
      $$('i', box).forEach(hnd => hnd.addEventListener('pointerdown', e => { e.stopPropagation(); start(e, hnd.dataset.h); }));
      box.addEventListener('pointermove', move);
      box.addEventListener('pointerup', end);
      box.addEventListener('pointercancel', end);
      box.addEventListener('pointerleave', end);
    }

    btn.onclick = async () => {
      if (!img) return;
      btn.disabled = true; out.innerHTML = '';
      try {
        const sx = img.naturalWidth / img.clientWidth;
        const sy = img.naturalHeight / img.clientHeight;
        const x = parseFloat(box.style.left) * sx;
        const y = parseFloat(box.style.top) * sy;
        const w = +box.dataset.w * sx;
        const h = +box.dataset.h * sy;
        const cv = document.createElement('canvas');
        cv.width = Math.round(w); cv.height = Math.round(h);
        const ctx = cv.getContext('2d');
        if (fmt.sel.value === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
        ctx.drawImage(img, x, y, w, h, 0, 0, cv.width, cv.height);
        const blob = await canvasToBlob(cv, fmt.sel.value, 0.92);
        const ext = fmt.sel.value === 'image/png' ? 'png' : 'jpg';
        out.appendChild(note('ok', 'المقاس النهائي: ' + ar(cv.width) + '×' + ar(cv.height) + ' بكسل'));
        const prev = el('<div class="prev-wrap" style="margin-bottom:8px"></div>');
        const pv = document.createElement('img');
        pv.src = URL.createObjectURL(blob); pv.className = 'preview-img';
        prev.appendChild(pv); out.appendChild(prev);
        const item = resItem(baseName(file.name) + '-مقصوص.' + ext, fmtBytes(blob.size));
        addDl(item, blob, baseName(file.name) + '-مقصوص.' + ext, 'نزّل');
        out.appendChild(item);
      } catch (err) { out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message)); }
      finally { btn.disabled = false; }
    };
  }
});

/* ---------- علامة مائية ---------- */
tool({
  id: 'watermark', section: 'files', group: 'صور', name: 'علامة مائية', icon: 'watermark', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'اكتب اسمك أو اسم المكتبة على الصور — تكرار أو في الركن',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="wm-in"><span class="drop-ic">💧</span><span class="drop-t">اختار صور</span><span class="drop-d">أكتر من صورة عادي</span><input id="wm-in" type="file" accept="image/*" multiple hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const row0 = el('<div></div>');
    const txt = inField('نص العلامة', 'مكتبة المدرسة');
    row0.appendChild(txt.box);
    wrap.appendChild(row0);
    const row = el('<div class="grid2"></div>');
    const pos = selField('المكان', [['tile', 'متكرر على الصورة'], ['center', 'في النص'], ['br', 'أسفل يمين'], ['bl', 'أسفل شمال']], 'tile');
    const op = selField('الوضوح', [['0.18', 'خفيف'], ['0.3', 'متوسط'], ['0.5', 'واضح']], '0.3');
    row.appendChild(pos.box); row.appendChild(op.box);
    wrap.appendChild(row);
    const row2 = el('<div class="grid2"></div>');
    const size = selField('الحجم', [['0.05', 'صغير'], ['0.075', 'متوسط'], ['0.11', 'كبير']], '0.075');
    const col = selField('اللون', [['#ffffff', 'أبيض'], ['#14283f', 'كحلي'], ['#c9a227', 'ذهبي']], '#ffffff');
    row2.appendChild(size.box); row2.appendChild(col.box);
    wrap.appendChild(row2);
    const btn = el('<button class="go" type="button">حط العلامة</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let files = [];
    const inp = $('#wm-in', drop);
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
        const label = txt.inp.value.trim();
        if (!label) { toast('اكتب نص العلامة الأول'); return; }
        const done = [];
        for (let i = 0; i < files.length; i++) {
          setProg(prog, (i / files.length) * 92, 'بشتغل على ' + ar(i + 1) + ' من ' + ar(files.length));
          const { img, url } = await loadImageFrom(files[i]);
          const cv = document.createElement('canvas');
          cv.width = img.naturalWidth; cv.height = img.naturalHeight;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);
          const fs = Math.round(cv.width * +size.sel.value);
          ctx.font = '700 ' + fs + 'px Cairo, Tahoma, Arial, sans-serif';
          ctx.fillStyle = col.sel.value;
          ctx.globalAlpha = +op.sel.value;
          ctx.textBaseline = 'middle';
          const mode = pos.sel.value;
          if (mode === 'tile') {
            ctx.save();
            ctx.translate(cv.width / 2, cv.height / 2);
            ctx.rotate(-Math.PI / 7);
            const stepX = ctx.measureText(label).width + fs * 1.6;
            const stepY = fs * 3.2;
            for (let y = -cv.height; y < cv.height; y += stepY) {
              for (let x = -cv.width; x < cv.width; x += stepX) {
                ctx.fillText(label, x, y);
              }
            }
            ctx.restore();
          } else if (mode === 'center') {
            ctx.textAlign = 'center';
            ctx.fillText(label, cv.width / 2, cv.height / 2);
          } else {
            const pad = fs * 0.8;
            ctx.textAlign = mode === 'br' ? 'right' : 'left';
            ctx.fillText(label, mode === 'br' ? cv.width - pad : pad, cv.height - pad - fs / 2);
          }
          ctx.globalAlpha = 1;
          const blob = await canvasToBlob(cv, /png/i.test(files[i].type) ? 'image/png' : 'image/jpeg', 0.9);
          done.push({ name: baseName(files[i].name) + '-علامة.' + (/png/i.test(files[i].type) ? 'png' : 'jpg'), blob });
          await nextFrame();
        }
        setProg(prog, 96, 'بجهّز النتائج…');
        done.forEach(d => {
          const item = resItem(d.name, fmtBytes(d.blob.size));
          const th = document.createElement('img');
          th.className = 'thumb'; th.src = URL.createObjectURL(d.blob);
          item.prepend(th);
          addDl(item, d.blob, d.name, 'نزّل');
          out.appendChild(item);
        });
        if (done.length > 1) {
          const zb = await makeZip(done);
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, 'صور-بعلامة.zip');
          out.appendChild(b);
        }
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});

/* ---------- HEIC → JPG ---------- */
tool({
  id: 'heic', section: 'files', group: 'صور', name: 'HEIC → JPG', icon: 'heic', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'صور الآيفون بتطلع HEIC — حوّلها JPG تفتح على أي جهاز',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="hc-in"><span class="drop-ic">📱</span><span class="drop-t">اختار صور HEIC</span><span class="drop-d">من الآيفون — أكتر من صورة عادي</span><input id="hc-in" type="file" accept=".heic,.heif,image/heic,image/heif,image/*" multiple hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    wrap.appendChild(note('warn', 'اتجربت على ديسكتوب لحد دلوقتي — لسه محتاجة تجربة بصورة آيفون حقيقية. لو حصلت مشكلة قولنا.'));
    const row = el('<div class="grid2"></div>');
    const q = selField('الجودة', [['0.92', 'عالية'], ['0.8', 'متوسطة'], ['0.65', 'صغيرة']], '0.92');
    row.appendChild(q.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">حوّل لـ JPG</button>');
    wrap.appendChild(btn);
    const prog = progressBox();
    wrap.appendChild(prog);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let files = [];
    const inp = $('#hc-in', drop);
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
        await loadScript('heic2any.min.js');
        if (!window.heic2any) throw new Error('مش قادر أنزّل محرك HEIC');
        const done = [];
        for (let i = 0; i < files.length; i++) {
          setProg(prog, (i / files.length) * 92, 'بحوّل ' + ar(i + 1) + ' من ' + ar(files.length));
          const f = files[i];
          let blob = null;
          if (/heic|heif/i.test(f.type) || /\.hei[cf]$/i.test(f.name)) {
            const r = await window.heic2any({ blob: f, toType: 'image/jpeg', quality: +q.sel.value });
            blob = Array.isArray(r) ? r[0] : r;
          } else {
            blob = f;
          }
          done.push({ name: baseName(f.name) + '.jpg', blob });
          await nextFrame();
        }
        setProg(prog, 96, 'بجهّز النتائج…');
        done.forEach(d => {
          const item = resItem(d.name, fmtBytes(d.blob.size));
          const th = document.createElement('img');
          th.className = 'thumb'; th.src = URL.createObjectURL(d.blob);
          item.prepend(th);
          addDl(item, d.blob, d.name, 'نزّل');
          out.appendChild(item);
        });
        if (done.length > 1) {
          const zb = await makeZip(done);
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, 'صور-jpg.zip');
          out.appendChild(b);
        }
        setProg(prog, 100, 'خلص');
        setTimeout(() => hideProg(prog), 1200);
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + (err.message || err)));
        hideProg(prog);
      } finally { btn.disabled = false; }
    };
  }
});
