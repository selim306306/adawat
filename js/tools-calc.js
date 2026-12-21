/* أدوات — قسم الحسابات */

/* ---------- آلة حاسبة ---------- */
function evalExpr(src) {
  const s = String(src)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[×xX]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-').replace(/٫/g, '.');
  const tokens = s.match(/(\d+\.?\d*|\.\d+|[+\-*/^()])/g);
  if (!tokens || !tokens.length) throw new Error('اكتب رقم الأول');
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const out = [], ops = [];
  let prev = 'start';
  for (const t of tokens) {
    if (/^[\d.]/.test(t)) { out.push(parseFloat(t)); prev = 'num'; }
    else if (t === '(') { ops.push(t); prev = 'op'; }
    else if (t === ')') {
      while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop());
      if (!ops.length) throw new Error('فيه قوس مش مقفول');
      ops.pop(); prev = 'num';
    } else {
      if (t === '-' && (prev === 'start' || prev === 'op')) {
        out.push(-1); ops.push('*'); prev = 'op';
        continue;
      }
      if (prev !== 'num' && prev !== ')') throw new Error('علامة في مكان غلط');
      while (ops.length && ops[ops.length - 1] !== '(' && prec[ops[ops.length - 1]] >= prec[t]) out.push(ops.pop());
      ops.push(t); prev = 'op';
    }
  }
  while (ops.length) {
    const o = ops.pop();
    if (o === '(') throw new Error('فيه قوس مش مقفول');
    out.push(o);
  }
  const st = [];
  for (const t of out) {
    if (typeof t === 'number') { st.push(t); continue; }
    const b = st.pop(), a = st.pop();
    if (a == null || b == null) throw new Error('التعبير ناقص');
    if (t === '+') st.push(a + b);
    else if (t === '-') st.push(a - b);
    else if (t === '*') st.push(a * b);
    else if (t === '/') { if (b === 0) throw new Error('مينفعش القسمة على صفر'); st.push(a / b); }
    else if (t === '^') st.push(Math.pow(a, b));
  }
  if (st.length !== 1 || !isFinite(st[0])) throw new Error('التعبير مش مكتمل');
  return st[0];
}
function fmtNum(n) {
  if (!isFinite(n)) return '—';
  const r = Math.round(n * 1e10) / 1e10;
  return String(r);
}

tool({
  id: 'calc', section: 'calc', name: 'آلة حاسبة', icon: 'calc', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'حساب سريع بأقواس ونسبة — وسجل بكل اللي حسبته',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const screen = el('<div class="calc-screen"><div class="expr"></div><div class="res">0</div></div>');
    wrap.appendChild(screen);
    const exprEl = $('.expr', screen), resEl = $('.res', screen);
    const pad = el('<div class="pad"></div>');
    const keys = [
      ['C', 'fn'], ['(', 'fn'], [')', 'fn'], ['÷', 'op'],
      ['7', ''], ['8', ''], ['9', ''], ['×', 'op'],
      ['4', ''], ['5', ''], ['6', ''], ['−', 'op'],
      ['1', ''], ['2', ''], ['3', ''], ['+', 'op'],
      ['%', 'fn'], ['0', ''], ['.', ''], ['=', 'eq']
    ];
    let expr = '';
    function paint() {
      exprEl.textContent = expr || ' ';
      if (!expr) { resEl.textContent = '0'; return; }
      try { resEl.textContent = fmtNum(evalExpr(expr)); }
      catch (_) { resEl.textContent = '…'; }
    }
    keys.forEach(k => {
      const b = el('<button type="button" class="' + k[1] + '">' + k[0] + '</button>');
      b.onclick = () => {
        const v = k[0];
        if (v === 'C') { expr = ''; paint(); return; }
        if (v === '=') {
          try {
            const r = evalExpr(expr);
            const line = expr + ' = ' + fmtNum(r);
            expr = fmtNum(r);
            paint();
            const hist = $('#calcHist');
            if (hist) {
              const d = el('<div class="rowitem"><span class="num">=</span><div class="tx"><b dir="ltr" style="text-align:right"></b></div></div>');
              $('b', d).textContent = line;
              hist.prepend(d);
            }
          } catch (err) {
            resEl.textContent = err.message;
          }
          return;
        }
        if (v === '%') { expr += '/100'; paint(); return; }
        expr += v;
        paint();
      };
      pad.appendChild(b);
    });
    wrap.appendChild(pad);
    const tools = el('<div class="mini" style="margin-top:10px"></div>');
    const back = el('<button type="button">امسح آخر حرف</button>');
    back.onclick = () => { expr = expr.slice(0, -1); paint(); };
    const cp = el('<button type="button">انسخ الناتج</button>');
    cp.onclick = async () => toast(await copyText(resEl.textContent) ? 'اتنسخ ✓' : 'مش قادر أنسخ');
    tools.appendChild(back); tools.appendChild(cp);
    wrap.appendChild(tools);
    wrap.appendChild(el('<p class="lbl" style="margin-top:14px">آخر حسابات</p>'));
    const hist = el('<div class="rows" id="calcHist"></div>');
    wrap.appendChild(hist);
    body.appendChild(wrap);
    paint();
  }
});

/* ---------- BMI ---------- */
tool({
  id: 'bmi', section: 'calc', name: 'كتلة الجسم BMI', icon: 'bmi', c1: '#047857', c2: '#34d399',
  desc: 'اعرف وزنك بالنسبة لطولك — والوزن المناسب ليك',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const row = el('<div class="grid2"></div>');
    const h = inField('الطول (سم)', '170', 'number');
    const w = inField('الوزن (كجم)', '70', 'number');
    row.appendChild(h.box); row.appendChild(w.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">احسب</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    btn.onclick = () => {
      out.innerHTML = '';
      const hm = (+h.inp.value) / 100, wk = +w.inp.value;
      if (!(hm > 0.5) || !(wk > 0)) { toast('اكتب طول ووزن صح'); return; }
      const bmi = wk / (hm * hm);
      let cat = 'وزن طبيعي', cls = 'ok';
      if (bmi < 18.5) { cat = 'نقص في الوزن'; cls = 'warn'; }
      else if (bmi < 25) { cat = 'وزن طبيعي'; cls = 'ok'; }
      else if (bmi < 30) { cat = 'زيادة في الوزن'; cls = 'warn'; }
      else { cat = 'سمنة'; cls = 'bad'; }
      const lo = Math.round(18.5 * hm * hm), hi = Math.round(24.9 * hm * hm);
      const big = el('<div class="calc-screen" style="margin-bottom:10px"><div class="expr">مؤشر كتلة الجسم</div><div class="res"></div></div>');
      $('.res', big).textContent = bmi.toFixed(1);
      out.appendChild(big);
      out.appendChild(note(cls, 'النتيجة: ' + cat + ' — الوزن المناسب لطولك من ' + ar(lo) + ' لـ ' + ar(hi) + ' كجم'));
      out.appendChild(kvList([
        ['الطول', ar(+h.inp.value) + ' سم'],
        ['الوزن', ar(wk) + ' كجم'],
        ['الوزن المناسب', ar(lo) + ' – ' + ar(hi) + ' كجم'],
        ['الفرق للوزن المناسب', wk > hi ? 'تنزل ' + ar(wk - hi) + ' كجم' : (wk < lo ? 'تزيد ' + ar(lo - wk) + ' كجم' : 'في المدى الطبيعي')]
      ]));
      out.appendChild(el('<p class="hint">المؤشر ده تقدير عام للبالغين، ومش بديل عن رأي دكتور — الرياضيين والحوامل والأطفال ليهم حسابات تانية.</p>'));
    };
  }
});

/* ---------- الزكاة ---------- */
tool({
  id: 'zakat', section: 'calc', name: 'حساب الزكاة', icon: 'zakat', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'زكاة المال والذهب والفضة — ٢٫٥٪ لو وصل النصاب',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const row1 = el('<div class="grid2"></div>');
    const cash = inField('فلوس ومدخرات (جنيه)', '0', 'number');
    const inv = inField('استثمارات وأسهم (جنيه)', '0', 'number');
    row1.appendChild(cash.box); row1.appendChild(inv.box);
    wrap.appendChild(row1);
    const row2 = el('<div class="grid2"></div>');
    const goldG = inField('ذهب (جرام)', '0', 'number');
    const goldP = inField('سعر جرام الذهب (جنيه)', '0', 'number');
    row2.appendChild(goldG.box); row2.appendChild(goldP.box);
    wrap.appendChild(row2);
    const row3 = el('<div class="grid2"></div>');
    const silG = inField('فضة (جرام)', '0', 'number');
    const silP = inField('سعر جرام الفضة (جنيه)', '0', 'number');
    row3.appendChild(silG.box); row3.appendChild(silP.box);
    wrap.appendChild(row3);
    const row4 = el('<div class="grid2"></div>');
    const debt = inField('ديون عليك (جنيه)', '0', 'number');
    row4.appendChild(debt.box);
    wrap.appendChild(row4);
    wrap.appendChild(el('<p class="hint">النصاب: ٨٥ جرام ذهب أو ٥٩٥ جرام فضة — والأحوط الأقل للفقراء. اكتب سعر الجرام النهارده عشان الحساب يطلع صح.</p>'));
    const btn = el('<button class="go" type="button">احسب الزكاة</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    btn.onclick = () => {
      out.innerHTML = '';
      const n = v => Math.max(0, +v || 0);
      const cashV = n(cash.inp.value), invV = n(inv.inp.value);
      const gG = n(goldG.inp.value), gP = n(goldP.inp.value);
      const sG = n(silG.inp.value), sP = n(silP.inp.value);
      const dbt = n(debt.inp.value);
      const goldVal = gG * gP, silVal = sG * sP;
      const nisabGold = 85 * gP, nisabSil = 595 * sP;
      const nisabs = [nisabGold, nisabSil].filter(x => x > 0);
      if (!nisabs.length) { out.appendChild(note('warn', 'اكتب سعر جرام الذهب أو الفضة عشان أعرف النصاب')); return; }
      const nisab = Math.min.apply(null, nisabs);
      const total = cashV + invV + goldVal + silVal - dbt;
      const due = total >= nisab;
      const zakat = due ? total * 0.025 : 0;
      const money = v => ar(Math.round(v).toLocaleString('en-US')) + ' جنيه';
      const big = el('<div class="calc-screen" style="margin-bottom:10px"><div class="expr">الزكاة المستحقة</div><div class="res"></div></div>');
      $('.res', big).textContent = money(zakat);
      out.appendChild(big);
      out.appendChild(note(due ? 'ok' : 'warn', due ? 'المال وصل النصاب — الزكاة ٢٫٥٪' : 'المال أقل من النصاب — مفيش زكاة لحد ما يوصل'));
      out.appendChild(kvList([
        ['النصاب', money(nisab) + (nisabSil > 0 && nisabSil < nisabGold ? ' (فضة)' : ' (ذهب)')],
        ['الفلوس والمدخرات', money(cashV)],
        ['الاستثمارات', money(invV)],
        ['قيمة الذهب', money(goldVal)],
        ['قيمة الفضة', money(silVal)],
        ['الديون', money(dbt)],
        ['إجمالي المال الزكوي', money(total)],
        ['الزكاة (٢٫٥٪)', money(zakat)]
      ]));
      out.appendChild(el('<p class="hint">الحساب تقديري. لو عندك أصول تجارية أو محصول أو مواشي، ليها أحكام تانية — اسأل أهل العلم في حالتك.</p>'));
    };
  }
});

/* ---------- النسبة المئوية ---------- */
tool({
  id: 'percent', section: 'calc', name: 'النسبة المئوية', icon: 'percent', c1: '#b45309', c2: '#f59e0b',
  desc: 'نسبة من رقم، أو النسبة بين رقمين، أو الزيادة والنقصان',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const f = selField('نوع الحساب', [
      ['of', 'كام في المية من رقم؟ (٢٠٪ من ٥٠٠)'],
      ['what', 'الرقم ده كام في المية من التاني؟ (٥٠ من ٥٠٠)'],
      ['change', 'الزيادة أو النقصان في المية (من ٥٠٠ لـ ٦٠٠)'],
      ['add', 'زوّد أو قلّل نسبة (٥٠٠ + ٢٠٪)']
    ], 'of');
    wrap.appendChild(f.box);
    const row = el('<div class="grid2"></div>');
    const a = inField('الرقم الأول', '500', 'number');
    const b = inField('الرقم التاني', '20', 'number');
    row.appendChild(a.box); row.appendChild(b.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">احسب</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    const labels = {
      of: ['النسبة ٪', 'الرقم'],
      what: ['الجزء', 'الكل'],
      change: ['القيمة القديمة', 'القيمة الجديدة'],
      add: ['الرقم', 'النسبة ٪']
    };
    function paintLabels() {
      const l = labels[f.sel.value];
      a.box.querySelector('.lbl').textContent = l[0];
      b.box.querySelector('.lbl').textContent = l[1];
    }
    f.sel.onchange = paintLabels;
    paintLabels();
    btn.onclick = () => {
      out.innerHTML = '';
      const x = +a.inp.value, y = +b.inp.value;
      if (!isFinite(x) || !isFinite(y)) { toast('اكتب أرقام صح'); return; }
      const m = f.sel.value;
      let title = '', value = '', detail = '';
      if (m === 'of') { value = fmtNum(x * y / 100); title = ar(y) + '٪ من ' + ar(x); }
      else if (m === 'what') {
        if (!y) { out.appendChild(note('bad', 'الكل مينفعش يكون صفر')); return; }
        value = fmtNum(x / y * 100) + '٪'; title = ar(x) + ' من ' + ar(y);
      } else if (m === 'change') {
        if (!x) { out.appendChild(note('bad', 'القيمة القديمة مينفعش تكون صفر')); return; }
        const p = (y - x) / x * 100;
        value = (p >= 0 ? '+' : '') + fmtNum(p) + '٪';
        title = 'التغيير من ' + ar(x) + ' لـ ' + ar(y);
        detail = (p >= 0 ? 'زيادة ' : 'نقصان ') + ar(Math.abs(Math.round(p * 100) / 100)) + '٪';
      } else {
        const res = x * (1 + y / 100);
        value = fmtNum(res); title = ar(x) + ' ' + (y >= 0 ? '+' : '−') + ' ' + ar(Math.abs(y)) + '٪';
        detail = 'الفرق: ' + fmtNum(Math.abs(res - x));
      }
      const big = el('<div class="calc-screen" style="margin-bottom:10px"><div class="expr"></div><div class="res"></div></div>');
      $('.expr', big).textContent = title;
      $('.res', big).textContent = value;
      out.appendChild(big);
      if (detail) out.appendChild(note('ok', detail));
    };
  }
});
