/* أدوات — قسم التحويل: بيانات ونصوص (صوت وفيديو في tools-heavy) */

/* ---------- صورة → Base64 ---------- */
tool({
  id: 'img2b64', section: 'convert', group: 'بيانات ونصوص', name: 'صورة → Base64', icon: 'b64', c1: '#0e7490', c2: '#22d3ee',
  desc: 'كود الصورة جاهز تحطه في أي صفحة أو ملف — والعكس كمان',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="a">صورة → كود</button><button class="tab" type="button" data-t="b">كود → صورة</button></div>');
    wrap.appendChild(tabs);
    const pa = el('<div class="stack"></div>');
    const pb = el('<div class="stack" hidden></div>');
    wrap.appendChild(pa); wrap.appendChild(pb);
    body.appendChild(wrap);
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      pa.hidden = b.dataset.t !== 'a';
      pb.hidden = b.dataset.t !== 'b';
    });

    const drop = el('<label class="drop" for="b64-in"><span class="drop-ic">🖼️</span><span class="drop-t">اختار صورة</span><span class="drop-d">الكود بيطلع على جهازك</span><input id="b64-in" type="file" accept="image/*" hidden></label>');
    pa.appendChild(drop);
    const outA = el('<div class="result"></div>');
    pa.appendChild(outA);
    const inp = $('#b64-in', drop);
    inp.addEventListener('change', async e => {
      const f = (e.target.files || [])[0];
      e.target.value = '';
      outA.innerHTML = '';
      if (!f) return;
      try {
        const dataUrl = await new Promise((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result));
          fr.onerror = () => rej(new Error('مش قادر أقرا الملف'));
          fr.readAsDataURL(f);
        });
        outA.appendChild(note('ok', 'الصورة: ' + f.name + ' · ' + fmtBytes(f.size) + ' — الكود طوله ' + ar(dataUrl.length) + ' حرف'));
        const ta = el('<textarea class="txt-out" readonly dir="ltr" style="min-height:150px;font-size:11px"></textarea>');
        ta.value = dataUrl;
        outA.appendChild(ta);
        const bar = el('<div class="mini" style="margin-top:8px"></div>');
        const cp = el('<button type="button">انسخ الكود</button>');
        cp.onclick = async () => toast(await copyText(dataUrl) ? 'اتنسخ ✓' : 'مش قادر أنسخ — علّم وانسخ بنفسك');
        const sv = el('<button type="button">نزّل .txt</button>');
        sv.onclick = () => dl(new Blob([dataUrl], { type: 'text/plain' }), baseName(f.name) + '-base64.txt');
        const css = el('<button type="button">كود CSS جاهز</button>');
        css.onclick = async () => {
          const c = 'background-image:url("' + dataUrl + '");';
          toast(await copyText(c) ? 'كود CSS اتنسخ ✓' : 'مش قادر أنسخ');
        };
        bar.appendChild(cp); bar.appendChild(sv); bar.appendChild(css);
        outA.appendChild(bar);
      } catch (err) { outA.appendChild(note('bad', err.message)); }
    });

    const ta2 = el('<textarea class="ta" dir="ltr" placeholder="الصق الكود هنا… data:image/png;base64,.... أو الكود لوحده"></textarea>');
    pb.appendChild(ta2);
    const go2 = el('<button class="go" type="button">شوف الصورة</button>');
    pb.appendChild(go2);
    const outB = el('<div class="result"></div>');
    pb.appendChild(outB);
    go2.onclick = async () => {
      outB.innerHTML = '';
      let v = ta2.value.trim();
      if (!v) { ta2.focus(); return; }
      try {
        if (!/^data:/.test(v)) v = 'data:image/png;base64,' + v.replace(/\s+/g, '');
        const blob = await (await fetch(v)).blob();
        if (!/^image\//.test(blob.type)) throw new Error('الكود مش صورة صالحة');
        const prev = el('<div class="prev-wrap" style="margin-bottom:8px"></div>');
        const im = document.createElement('img');
        im.src = v; im.className = 'preview-img';
        prev.appendChild(im); outB.appendChild(prev);
        const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
        const item = resItem('صورة.' + ext, fmtBytes(blob.size));
        addDl(item, blob, 'صورة.' + ext, 'نزّل');
        outB.appendChild(item);
      } catch (err) { outB.appendChild(note('bad', 'الكود مش صورة صالحة: ' + err.message)); }
    };
  }
});

/* ---------- CSV ↔ JSON ---------- */
function parseCSV(text, delim) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c === '\r') { }
    else cur += c;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => !(r.length === 1 && r[0].trim() === ''));
}
function guessDelim(text) {
  const line = (text.split('\n')[0] || '');
  const counts = [[',', (line.match(/,/g) || []).length], [';', (line.match(/;/g) || []).length], ['\t', (line.match(/\t/g) || []).length]];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] ? counts[0][0] : ',';
}
function toCSV(rows, delim) {
  const esc1 = v => {
    const s = v == null ? '' : String(v);
    return /["\n\r]|,|;|\t/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return rows.map(r => r.map(esc1).join(delim)).join('\r\n');
}

tool({
  id: 'csvjson', section: 'convert', group: 'بيانات ونصوص', name: 'CSV ↔ JSON', icon: 'csv', c1: '#047857', c2: '#34d399',
  desc: 'حوّل جداول CSV لكود JSON والعكس — للشغل على البيانات',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="a">CSV → JSON</button><button class="tab" type="button" data-t="b">JSON → CSV</button></div>');
    wrap.appendChild(tabs);
    const pa = el('<div class="stack"></div>');
    const pb = el('<div class="stack" hidden></div>');
    wrap.appendChild(pa); wrap.appendChild(pb);
    body.appendChild(wrap);
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      pa.hidden = b.dataset.t !== 'a';
      pb.hidden = b.dataset.t !== 'b';
    });

    /* CSV → JSON */
    const f1 = el('<label class="drop" for="cj-in"><span class="drop-ic">📑</span><span class="drop-t">اختار ملف CSV</span><span class="drop-d">أو الصق البيانات تحت</span><input id="cj-in" type="file" accept=".csv,.txt,text/csv" hidden></label>');
    pa.appendChild(f1);
    const ta1 = el('<textarea class="ta" dir="ltr" placeholder="الاسم,الصف,الكتاب&#10;أحمد,الأول,رياضيات"></textarea>');
    pa.appendChild(ta1);
    const head1 = selField('أول سطر', [['yes', 'عناوين أعمدة'], ['no', 'بيانات عادي']], 'yes');
    pa.appendChild(head1.box);
    const go1 = el('<button class="go" type="button">حوّل لـ JSON</button>');
    pa.appendChild(go1);
    const out1 = el('<div class="result"></div>');
    pa.appendChild(out1);
    $('#cj-in', f1).addEventListener('change', async e => {
      const f = (e.target.files || [])[0];
      e.target.value = '';
      if (!f) return;
      ta1.value = await f.text();
      toast('الملف اتقرا — اضغط حوّل');
    });
    go1.onclick = () => {
      out1.innerHTML = '';
      const text = ta1.value.trim();
      if (!text) { ta1.focus(); return; }
      try {
        const d = guessDelim(text);
        const rows = parseCSV(text, d);
        if (!rows.length) throw new Error('مفيش بيانات');
        let data;
        if (head1.sel.value === 'yes') {
          const head = rows[0].map((h, i) => (h || 'عمود' + (i + 1)).trim());
          data = rows.slice(1).map(r => {
            const o = {};
            head.forEach((h, i) => { o[h] = r[i] != null ? r[i] : ''; });
            return o;
          });
        } else data = rows;
        const json = JSON.stringify(data, null, 2);
        out1.appendChild(note('ok', ar(data.length) + ' صف — ' + ar(json.length) + ' حرف'));
        showTextResult(out1, json, 'بيانات');
      } catch (err) { out1.appendChild(note('bad', 'مش قادر أحوّل: ' + err.message)); }
    };

    /* JSON → CSV */
    const ta2 = el('<textarea class="ta" dir="ltr" placeholder=\'[{"الاسم":"أحمد","الصف":"الأول"}]\'></textarea>');
    pb.appendChild(ta2);
    const f2 = el('<label class="drop" for="jc-in"><span class="drop-ic">📄</span><span class="drop-t">اختار ملف JSON</span><span class="drop-d">أو الصق الكود تحت</span><input id="jc-in" type="file" accept=".json,application/json" hidden></label>');
    pb.appendChild(f2);
    const delim2 = selField('الفاصل', [[',', 'فاصلة ,'], [';', 'فاصلة منقوطة ;'], ['\t', 'تاب']], ',');
    pb.appendChild(delim2.box);
    const go2 = el('<button class="go" type="button">حوّل لـ CSV</button>');
    pb.appendChild(go2);
    const out2 = el('<div class="result"></div>');
    pb.appendChild(out2);
    $('#jc-in', f2).addEventListener('change', async e => {
      const f = (e.target.files || [])[0];
      e.target.value = '';
      if (!f) return;
      ta2.value = await f.text();
      toast('الملف اتقرا — اضغط حوّل');
    });
    go2.onclick = () => {
      out2.innerHTML = '';
      try {
        const data = JSON.parse(ta2.value);
        const arr = Array.isArray(data) ? data : [data];
        if (!arr.length) throw new Error('مفيش بيانات');
        const keys = [];
        arr.forEach(o => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (!keys.includes(k)) keys.push(k); }); });
        let rows;
        if (!keys.length) rows = arr.map(v => [v]);
        else rows = [keys].concat(arr.map(o => keys.map(k => (o && o[k] != null) ? (typeof o[k] === 'object' ? JSON.stringify(o[k]) : o[k]) : '')));
        const csv = toCSV(rows, delim2.sel.value);
        out2.appendChild(note('ok', ar(arr.length) + ' صف'));
        showTextResult(out2, csv, 'بيانات');
      } catch (err) { out2.appendChild(note('bad', 'كود JSON فيه مشكلة: ' + err.message)); }
    };
  }
});

/* ---------- Excel → CSV ---------- */
tool({
  id: 'xls2csv', section: 'convert', group: 'بيانات ونصوص', name: 'Excel → CSV', icon: 'xls', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'شيت إكسل يطلع CSV — ورقة ورقة، أو الكل في ZIP',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const drop = el('<label class="drop" for="xl-in"><span class="drop-ic">📊</span><span class="drop-t">اختار ملف Excel</span><span class="drop-d">xlsx / xls / ods</span><input id="xl-in" type="file" accept=".xlsx,.xls,.ods,.csv" hidden></label>');
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const sheetsBox = el('<div class="stack"></div>');
    wrap.appendChild(sheetsBox);
    const btn = el('<button class="go" type="button">حوّل</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let file = null, wb = null;
    const inp = $('#xl-in', drop);
    inp.addEventListener('change', async e => {
      file = (e.target.files || [])[0] || null;
      e.target.value = '';
      fileLine(fl, file ? [file] : []);
      out.innerHTML = ''; sheetsBox.innerHTML = '';
      btn.disabled = true;
      if (!file) return;
      try {
        await loadScript('xlsx.full.min.js');
        if (!window.XLSX) throw new Error('مش قادر أنزّل محرك إكسل');
        wb = window.XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
        const row = el('<div><span class="lbl">الورقة</span></div>');
        const sel = el('<select class="sel"></select>');
        wb.SheetNames.forEach(n => {
          const o = document.createElement('option');
          o.value = n; o.textContent = n;
          sel.appendChild(o);
        });
        row.appendChild(sel);
        sheetsBox.appendChild(row);
        btn.disabled = false;
        sheetsBox.appendChild(note('ok', 'الملف فيه ' + ar(wb.SheetNames.length) + ' ورقة: ' + wb.SheetNames.join(' · ')));
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أفتح الملف: ' + err.message));
      }
    });
    btn.disabled = true;
    btn.onclick = async () => {
      if (!wb) return;
      out.innerHTML = '';
      try {
        const sel = $('.sel', sheetsBox);
        const only = sel ? sel.value : wb.SheetNames[0];
        const done = [];
        wb.SheetNames.forEach(n => {
          const csv = window.XLSX.utils.sheet_to_csv(wb.Sheets[n]);
          done.push({ name: safeName(n) + '.csv', blob: new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), main: n === only });
        });
        out.appendChild(note('ok', 'اتحوّلت ' + ar(done.length) + ' ورقة — كل ورقة ملف CSV'));
        done.forEach(d => {
          const item = resItem(d.name, fmtBytes(d.blob.size) + (d.main ? ' · الورقة المختارة' : ''));
          addDl(item, d.blob, d.name, 'نزّل');
          out.appendChild(item);
        });
        if (done.length > 1) {
          const zb = await makeZip(done);
          const b = el('<button class="btn primary" type="button">نزّل الكل ZIP (' + fmtBytes(zb.size) + ')</button>');
          b.onclick = () => dl(zb, baseName(file.name) + '-csv.zip');
          out.appendChild(b);
        }
      } catch (err) { out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message)); }
    };
  }
});
