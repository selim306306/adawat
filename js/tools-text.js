/* أدوات — قسم النصوص */

/* ---------- واجهة موحّدة لأدوات النصوص ---------- */
function textToolUI(body, opts) {
  const o = opts || {};
  const wrap = el('<div class="stack"></div>');
  const ta = el('<textarea class="ta" dir="auto"></textarea>');
  ta.placeholder = o.ph || 'الصق النص هنا…';
  if (o.minH) ta.style.minHeight = o.minH;
  wrap.appendChild(ta);
  const ctrl = el('<div class="stack"></div>');
  wrap.appendChild(ctrl);
  let btn = null;
  if (!o.live) {
    btn = el('<button class="go" type="button">' + (o.act || 'شغّل') + '</button>');
    wrap.appendChild(btn);
  }
  const out = el('<div class="result"></div>');
  wrap.appendChild(out);
  body.appendChild(wrap);
  return { ta, ctrl, btn, out, wrap };
}

function showTextResult(out, text, fname, srcTa) {
  out.innerHTML = '';
  const ta = el('<textarea class="txt-out" readonly dir="auto"></textarea>');
  ta.value = text;
  out.appendChild(ta);
  const bar = el('<div class="mini" style="margin-top:8px"></div>');
  const cp = el('<button type="button">انسخ الناتج</button>');
  cp.onclick = async () => toast(await copyText(text) ? 'اتنسخ ✓' : 'مش قادر أنسخ — علّم وانسخ بنفسك');
  const sv = el('<button type="button">نزّل .txt</button>');
  sv.onclick = () => dl(new Blob([text], { type: 'text/plain;charset=utf-8' }), (fname || 'نص') + '.txt');
  bar.appendChild(cp); bar.appendChild(sv);
  if (srcTa) {
    const back = el('<button type="button">رجّعه للمدخل</button>');
    back.onclick = () => { srcTa.value = text; srcTa.focus(); };
    bar.appendChild(back);
  }
  out.appendChild(bar);
  return ta;
}

function kvList(rows) {
  const box = el('<div></div>');
  rows.forEach(r => {
    const d = el('<div class="kv"><b></b><span></span></div>');
    d.firstElementChild.textContent = r[0];
    d.lastElementChild.textContent = r[1];
    box.appendChild(d);
  });
  return box;
}

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640+/g;

/* ---------- عدّاد الكلمات ---------- */
tool({
  id: 'counter', section: 'text', name: 'عدّاد الكلمات', icon: 'counter', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'كلمات وحروف وسطور ووقت القراءة — بيتحدّث وأنت بتكتب',
  render(body) {
    const ui = textToolUI(body, { live: true, ph: 'اكتب أو الصق النص… والعدّ بيظهر تحت على طول' });
    const stats = el('<div></div>');
    ui.ctrl.appendChild(stats);
    const extra = el('<div class="mini" style="margin-top:10px"></div>');
    const cp = el('<button type="button">انسخ النص</button>');
    const clr = el('<button type="button">امسح</button>');
    extra.appendChild(cp); extra.appendChild(clr);
    ui.ctrl.appendChild(extra);
    cp.onclick = async () => toast(await copyText(ui.ta.value) ? 'اتنسخ ✓' : 'مش قادر أنسخ');
    clr.onclick = () => { ui.ta.value = ''; update(); ui.ta.focus(); };

    function update() {
      const t = ui.ta.value;
      const words = t.trim() ? t.trim().split(/\s+/).filter(Boolean).length : 0;
      const chars = t.length;
      const noSpace = t.replace(/\s/g, '').length;
      const lines = t ? t.split(/\n/).length : 0;
      const sentences = t.trim() ? (t.match(/[.!؟?…]+/g) || []).length + (t.trim().slice(-1).match(/[.!؟?…]/) ? 0 : 1) : 0;
      const mins = Math.max(1, Math.round(words / 180));
      stats.innerHTML = '';
      stats.appendChild(kvList([
        ['الكلمات', ar(words)],
        ['الحروف (بالمسافات)', ar(chars)],
        ['الحروف (بدون مسافات)', ar(noSpace)],
        ['السطور', ar(lines)],
        ['الجمل', ar(sentences)],
        ['وقت القراءة التقريبي', words ? ar(mins) + ' دقيقة' : '—']
      ]));
    }
    ui.ta.addEventListener('input', update);
    update();
  }
});

/* ---------- كبيرة / صغيرة ---------- */
tool({
  id: 'textcase', section: 'text', name: 'كبيرة وصغيرة', icon: 'textcase', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'غيّر حالة الحروف الإنجليزية — ونسّق العناوين',
  render(body) {
    const ui = textToolUI(body, { act: 'غيّر الحالة', ph: 'الصق النص الإنجليزي…' });
    const f = selField('الحالة', [
      ['upper', 'كله كبير ABC'],
      ['lower', 'كله صغير abc'],
      ['title', 'أول كل كلمة كبيرة'],
      ['sentence', 'أول كل جملة كبيرة']
    ], 'upper');
    ui.ctrl.appendChild(f.box);
    ui.btn.onclick = () => {
      const v = ui.ta.value;
      if (!v.trim()) { ui.ta.focus(); return; }
      let r = v;
      const m = f.sel.value;
      if (m === 'upper') r = v.toUpperCase();
      else if (m === 'lower') r = v.toLowerCase();
      else if (m === 'title') r = v.toLowerCase().replace(/(^|[\s.!?()-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
      else r = v.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
      showTextResult(ui.out, r, 'نص', ui.ta);
    };
  }
});

/* ---------- تنظيف النص ---------- */
tool({
  id: 'cleanup', section: 'text', name: 'تنظيف النص', icon: 'cleanup', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'شيل التشكيل والمسافات الزيادة والتطويل — نص نضيف جاهز للنشر',
  render(body) {
    const ui = textToolUI(body, { act: 'نظّف النص', ph: 'الصق النص اللي عايز تنظفه…' });
    const opts = [
      ['tashkeel', 'شيل التشكيل (الفتحة والضمة…)', true],
      ['tatweel', 'شيل التطويل (الخط الطويل ـــ)', true],
      ['spaces', 'المسافات الزيادة تبقى واحدة', true],
      ['trim', 'شيل المسافات من أول وآخر السطور', true],
      ['empty', 'شيل السطور الفاضية', true],
      ['hamza', 'توحيد الهمزات (أ إ آ ← ا)', false],
      ['punct', 'مسافة بعد علامات الترقيم بس', true]
    ];
    const box = el('<div></div>');
    opts.forEach(o => {
      const lab = el('<label style="display:flex;align-items:center;gap:8px;padding:7px 0;font-size:13px;cursor:pointer"><input type="checkbox" style="width:18px;height:18px;accent-color:#c9a227"><span></span></label>');
      const cb = lab.querySelector('input');
      cb.checked = o[2];
      cb.dataset.k = o[0];
      lab.lastElementChild.textContent = o[1];
      box.appendChild(lab);
    });
    ui.ctrl.appendChild(box);
    ui.btn.onclick = () => {
      let t = ui.ta.value;
      if (!t.trim()) { ui.ta.focus(); return; }
      const on = k => { const c = box.querySelector('input[data-k="' + k + '"]'); return c && c.checked; };
      const before = t.length;
      if (on('tashkeel')) t = t.replace(TASHKEEL, '');
      if (on('tatweel')) t = t.replace(TATWEEL, '');
      if (on('hamza')) t = t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
      if (on('spaces')) t = t.replace(/[ \t]{2,}/g, ' ');
      if (on('punct')) t = t.replace(/\s+([،؛؟!.,:])/g, '$1').replace(/([،؛؟!.,:])(?=\S)/g, '$1 ');
      if (on('trim')) t = t.split('\n').map(l => l.trim()).join('\n');
      if (on('empty')) t = t.split('\n').filter(l => l.trim()).join('\n');
      ui.out.appendChild(note('ok', 'النص قبل: ' + ar(before) + ' حرف — بعد: ' + ar(t.length) + ' حرف'));
      showTextResult(ui.out, t, 'نص-نظيف', ui.ta);
    };
  }
});

/* ---------- تنظيم السطور ---------- */
tool({
  id: 'lines', section: 'text', name: 'تنظيم السطور', icon: 'lines', c1: '#b45309', c2: '#f59e0b',
  desc: 'شيل المكرر وترتيب أبجدي وعكس وخلط — للقوايم والأسماء',
  render(body) {
    const ui = textToolUI(body, { act: 'رتّب السطور', ph: 'كل سطر حاجة… مثال: أسماء الطلبة أو أرقام الكتب' });
    const box = el('<div></div>');
    [['dedupe', 'شيل السطور المكررة', true], ['trim', 'شيل المسافات الزيادة', true], ['sort', 'ترتيب أبجدي (أ ← ي)', false], ['sortdesc', 'ترتيب أبجدي بالعكس', false], ['reverse', 'اعكس ترتيب السطور', false], ['shuffle', 'خلط عشوائي', false], ['number', 'حط ترقيم قبل كل سطر', false]].forEach(o => {
      const lab = el('<label style="display:flex;align-items:center;gap:8px;padding:7px 0;font-size:13px;cursor:pointer"><input type="checkbox" style="width:18px;height:18px;accent-color:#c9a227"><span></span></label>');
      const cb = lab.querySelector('input');
      cb.checked = o[2]; cb.dataset.k = o[0];
      lab.lastElementChild.textContent = o[1];
      box.appendChild(lab);
    });
    ui.ctrl.appendChild(box);
    ui.btn.onclick = () => {
      let arr = ui.ta.value.split('\n');
      if (!ui.ta.value.trim()) { ui.ta.focus(); return; }
      const on = k => { const c = box.querySelector('input[data-k="' + k + '"]'); return c && c.checked; };
      if (on('trim')) arr = arr.map(l => l.trim());
      arr = arr.filter(l => l !== '');
      const before = arr.length;
      if (on('dedupe')) arr = Array.from(new Set(arr));
      if (on('sort')) arr.sort((a, b) => a.localeCompare(b, 'ar'));
      if (on('sortdesc')) arr.sort((a, b) => b.localeCompare(a, 'ar'));
      if (on('reverse')) arr.reverse();
      if (on('shuffle')) {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      }
      if (on('number')) arr = arr.map((l, i) => (i + 1) + '. ' + l);
      ui.out.appendChild(note('ok', 'قبل: ' + ar(before) + ' سطر — بعد: ' + ar(arr.length) + ' سطر'));
      showTextResult(ui.out, arr.join('\n'), 'سطور', ui.ta);
    };
  }
});

/* ---------- أرقام عربي ↔ إنجليزي ---------- */
tool({
  id: 'digits', section: 'text', name: 'أرقام عربي ↔ إنجليزي', icon: 'digits', c1: '#0e7490', c2: '#22d3ee',
  desc: 'حوّل ١٢٣ لـ 123 والعكس — للنصوص والملفات',
  render(body) {
    const ui = textToolUI(body, { act: 'حوّل الأرقام', ph: 'الصق النص اللي فيه أرقام…' });
    const f = selField('الاتجاه', [['ar', 'إنجليزي ← عربي (123 → ١٢٣)'], ['en', 'عربي ← إنجليزي (١٢٣ → 123)']], 'ar');
    ui.ctrl.appendChild(f.box);
    const keep = el('<label style="display:flex;align-items:center;gap:8px;padding:7px 0;font-size:13px;cursor:pointer"><input type="checkbox" checked style="width:18px;height:18px;accent-color:#c9a227"><span>حوّل الأرقام اللي جوه الكلام بس (سيب الأرقام الملزوقة في الروابط)</span></label>');
    ui.ctrl.appendChild(keep);
    ui.btn.onclick = () => {
      const t = ui.ta.value;
      if (!t.trim()) { ui.ta.focus(); return; }
      let r;
      if (f.sel.value === 'ar') r = t.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
      else r = t.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
      const n = (t.match(f.sel.value === 'ar' ? /[0-9]/g : /[٠-٩]/g) || []).length;
      ui.out.appendChild(note('ok', 'اتحوّل ' + ar(n) + ' رقم'));
      showTextResult(ui.out, r, 'أرقام', ui.ta);
    };
  }
});

/* ---------- بحث واستبدال ---------- */
tool({
  id: 'findreplace', section: 'text', name: 'بحث واستبدال', icon: 'find', c1: '#7c2d12', c2: '#f59e0b',
  desc: 'بدّل كلمة بكلمة في نص طويل — وتشوف عدد المرات',
  render(body) {
    const ui = textToolUI(body, { act: 'بدّل', ph: 'الصق النص…' });
    const row = el('<div class="grid2"></div>');
    const f1 = inField('دوّر على', '');
    const f2 = inField('بدّلها بـ', '');
    row.appendChild(f1.box); row.appendChild(f2.box);
    ui.ctrl.appendChild(row);
    const opts = el('<div></div>');
    [['re', 'استخدم تعبير نمطي (Regex)'], ['ci', 'مش حساس لحالة الحروف']].forEach(o => {
      const lab = el('<label style="display:flex;align-items:center;gap:8px;padding:6px 0;font-size:13px;cursor:pointer"><input type="checkbox" style="width:18px;height:18px;accent-color:#c9a227"><span></span></label>');
      lab.querySelector('input').dataset.k = o[0];
      lab.lastElementChild.textContent = o[1];
      opts.appendChild(lab);
    });
    ui.ctrl.appendChild(opts);
    ui.btn.onclick = () => {
      const t = ui.ta.value;
      const find = f1.inp.value;
      if (!find) { toast('اكتب الكلمة اللي بتدوّر عليها'); f1.inp.focus(); return; }
      const isRe = opts.querySelector('input[data-k="re"]').checked;
      const ci = opts.querySelector('input[data-k="ci"]').checked;
      try {
        let count = 0, r;
        if (isRe) {
          const re = new RegExp(find, 'g' + (ci ? 'i' : ''));
          r = t.replace(re, () => { count++; return f2.inp.value; });
        } else {
          const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g' + (ci ? 'i' : ''));
          r = t.replace(re, () => { count++; return f2.inp.value; });
        }
        ui.out.appendChild(note(count ? 'ok' : 'warn', count ? 'اتبدّلت ' + ar(count) + ' مرة' : 'مفيش ولا مرة اتلقت الكلمة دي'));
        showTextResult(ui.out, r, 'نص-مبدّل', ui.ta);
      } catch (err) {
        ui.out.appendChild(note('bad', 'التعبير النمطي فيه مشكلة: ' + err.message));
      }
    };
  }
});

/* ---------- عكس النص ---------- */
tool({
  id: 'reverse', section: 'text', name: 'عكس النص', icon: 'reverse', c1: '#be123c', c2: '#fb7185',
  desc: 'اعكس حروف النص أو ترتيب كلماته',
  render(body) {
    const ui = textToolUI(body, { act: 'اعكس', ph: 'الصق النص…' });
    const f = selField('نوع العكس', [['chars', 'اعكس الحروف'], ['words', 'اعكس ترتيب الكلمات'], ['lines', 'اعكس ترتيب السطور']], 'chars');
    ui.ctrl.appendChild(f.box);
    ui.btn.onclick = () => {
      const t = ui.ta.value;
      if (!t.trim()) { ui.ta.focus(); return; }
      const m = f.sel.value;
      let r;
      if (m === 'chars') r = Array.from(t).reverse().join('');
      else if (m === 'words') r = t.split(/\n/).map(l => l.split(/\s+/).reverse().join(' ')).join('\n');
      else r = t.split('\n').reverse().join('\n');
      showTextResult(ui.out, r, 'نص-معكوس', ui.ta);
    };
  }
});
