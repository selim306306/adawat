/* أدوات — قسم الأمان: كلمات سر، تشفير، Hash */

/* ---------- MD5 (تنفيذ صغير) ---------- */
function md5(str) {
  const bytes = new TextEncoder().encode(str);
  const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const K = [];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  const len = bytes.length;
  const withOne = len + 1;
  const blocks = Math.ceil((withOne + 8) / 64);
  const total = blocks * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const bitLen = len * 8;
  const lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296) >>> 0;
  for (let i = 0; i < 4; i++) {
    buf[total - 8 + i] = (lo >>> (8 * i)) & 0xff;
    buf[total - 4 + i] = (hi >>> (8 * i)) & 0xff;
  }
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Int32Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) {
      M[i] = buf[off + i * 4] | (buf[off + i * 4 + 1] << 8) | (buf[off + i * 4 + 2] << 16) | (buf[off + i * 4 + 3] << 24);
    }
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const tmp = D;
      D = C; C = B;
      const x = (A + F + K[i] + M[g]) | 0;
      B = (B + ((x << S[i]) | (x >>> (32 - S[i])))) | 0;
      A = tmp;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const hex = n => {
    let s = '';
    for (let i = 0; i < 4; i++) s += ((n >>> (8 * i)) & 0xff).toString(16).padStart(2, '0');
    return s;
  };
  return hex(a0) + hex(b0) + hex(c0) + hex(d0);
}

async function sha(algo, data) {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const d = await crypto.subtle.digest(algo, buf);
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- مولّد كلمة سر ---------- */
tool({
  id: 'passgen', section: 'security', name: 'مولّد كلمة سر', icon: 'key2', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'كلمة سر قوية عشوائية حقيقية — وبتتنسخ بضغطة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const row = el('<div class="grid2"></div>');
    const len = inField('الطول', '16', 'number');
    const cnt = selField('عدد الكلمات', [['1', 'كلمة واحدة'], ['3', '٣ اقتراحات'], ['5', '٥ اقتراحات']], '3');
    row.appendChild(len.box); row.appendChild(cnt.box);
    wrap.appendChild(row);
    const box = el('<div></div>');
    [['up', 'حروف كبيرة ABC', true], ['low', 'حروف صغيرة abc', true], ['num', 'أرقام 123', true], ['sym', 'رموز !@#', true], ['easy', 'استبعد الحروف المتشابهة (O0l1I)', true]].forEach(o => {
      const lab = el('<label style="display:flex;align-items:center;gap:8px;padding:6px 0;font-size:13px;cursor:pointer"><input type="checkbox" style="width:18px;height:18px;accent-color:#c9a227"><span></span></label>');
      const cb = lab.querySelector('input');
      cb.checked = o[2]; cb.dataset.k = o[0];
      lab.lastElementChild.textContent = o[1];
      box.appendChild(lab);
    });
    wrap.appendChild(box);
    const btn = el('<button class="go" type="button">اعمل كلمات سر</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    const SETS = {
      up: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      low: 'abcdefghijklmnopqrstuvwxyz',
      num: '0123456789',
      sym: '!@#$%^&*()-_=+[]{}?.,'
    };
    function rand(max) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % max;
    }
    btn.onclick = () => {
      out.innerHTML = '';
      const on = k => box.querySelector('input[data-k="' + k + '"]').checked;
      let pool = '';
      Object.keys(SETS).forEach(k => { if (on(k)) pool += SETS[k]; });
      if (!pool) { toast('اختار نوع واحد على الأقل'); return; }
      if (on('easy')) pool = pool.replace(/[O0l1I|`]/g, '');
      const L = Math.max(6, Math.min(64, +len.inp.value || 16));
      const n = +cnt.sel.value;
      for (let i = 0; i < n; i++) {
        let p = '';
        const a = new Uint32Array(L);
        crypto.getRandomValues(a);
        for (let j = 0; j < L; j++) p += pool[a[j] % pool.length];
        const item = resItem(p, 'الطول: ' + ar(L) + ' حرف · ' + strengthLabel(p));
        $('.ri-name', item).style.direction = 'ltr';
        $('.ri-name', item).style.fontSize = '14px';
        const cp = el('<button class="btn sm primary" type="button">انسخ</button>');
        cp.onclick = async () => toast(await copyText(p) ? 'اتنسخت ✓' : 'مش قادر أنسخ');
        item.appendChild(cp);
        out.appendChild(item);
      }
      out.appendChild(el('<p class="hint">الكلمات دي بتتولد على جهازك ومش بتتبعت لأي مكان. احفظها في مدير كلمات سر أو ورقة في مكان آمن.</p>'));
    };
  }
});

function strengthBits(p) {
  let pool = 0;
  if (/[a-z]/.test(p)) pool += 26;
  if (/[A-Z]/.test(p)) pool += 26;
  if (/[0-9]/.test(p)) pool += 10;
  if (/[^A-Za-z0-9]/.test(p)) pool += 30;
  if (!p) return 0;
  let bits = p.length * Math.log2(pool || 1);
  if (/^(.)\1+$/.test(p)) bits *= 0.3;
  if (/(0123|1234|123456|abcdef|qwerty|password|1111|0000)/i.test(p)) bits *= 0.5;
  return Math.round(bits);
}
function strengthLabel(p) {
  const b = strengthBits(p);
  if (b < 30) return 'ضعيفة';
  if (b < 50) return 'متوسطة';
  if (b < 70) return 'قوية';
  return 'قوية جدًا';
}

/* ---------- مقياس قوة كلمة السر ---------- */
tool({
  id: 'passmeter', section: 'security', name: 'قوة كلمة السر', icon: 'shield', c1: '#047857', c2: '#34d399',
  desc: 'اعرف كلمة سرك قوية ولا سهلة التخمين — من غير ما تتبعت لأي مكان',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const inp = el('<input class="inp" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="اكتب كلمة السر هنا…">');
    wrap.appendChild(inp);
    const meter = el('<div class="meter"><i></i></div>');
    wrap.appendChild(meter);
    const label = el('<p class="lbl" style="text-align:center"></p>');
    wrap.appendChild(label);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    const bar = $('i', meter);

    function calc() {
      const p = inp.value;
      if (!p) { bar.style.width = '0%'; label.textContent = ''; out.innerHTML = ''; return; }
      const bits = strengthBits(p);
      const pct = Math.min(100, Math.round(bits / 100 * 100));
      bar.style.width = Math.max(6, pct) + '%';
      bar.style.background = bits < 30 ? '#b42318' : bits < 50 ? '#c9a227' : bits < 70 ? '#0f766e' : '#047857';
      label.textContent = 'القوة: ' + strengthLabel(p) + ' — ' + ar(bits) + ' بت';
      const guesses = Math.pow(2, bits);
      let time;
      const perSec = 1e10;
      const secs = guesses / perSec;
      if (secs < 1) time = 'أقل من ثانية';
      else if (secs < 60) time = ar(Math.round(secs)) + ' ثانية';
      else if (secs < 3600) time = ar(Math.round(secs / 60)) + ' دقيقة';
      else if (secs < 86400) time = ar(Math.round(secs / 3600)) + ' ساعة';
      else if (secs < 31536000) time = ar(Math.round(secs / 86400)) + ' يوم';
      else time = ar(Math.round(secs / 31536000).toLocaleString('en-US')) + ' سنة';
      const tips = [];
      if (p.length < 12) tips.push('خلّيها ١٢ حرف على الأقل');
      if (!/[A-Z]/.test(p)) tips.push('ضيف حرف كبير');
      if (!/[0-9]/.test(p)) tips.push('ضيف رقم');
      if (!/[^A-Za-z0-9]/.test(p)) tips.push('ضيف رمز زي @ أو #');
      if (/(123|1234|12345|0000|1111|qwerty|password|admin|welcome|ahmed|mohamed)/i.test(p)) tips.push('فيه كلمة أو تسلسل شائع — غيّره');
      if (/(.)\1{2,}/.test(p)) tips.push('فيه حرف متكرر كتير ورا بعض');
      out.innerHTML = '';
      out.appendChild(kvList([
        ['الطول', ar(p.length) + ' حرف'],
        ['عدد الاحتمالات', bits > 60 ? 'عدد ضخم' : 'حوالي ' + ar(Math.round(Math.pow(10, Math.round(bits * 0.301))))],
        ['وقت التخمين التقريبي', time]
      ]));
      if (tips.length) out.appendChild(note('warn', 'نصايح: ' + tips.join(' · ')));
      else out.appendChild(note('ok', 'كلمة السر دي قوية — استخدمها مع حساب واحد بس'));
    }
    inp.addEventListener('input', calc);
  }
});

/* ---------- Hash ---------- */
tool({
  id: 'hash', section: 'security', name: 'Hash', icon: 'hash', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'بصمة النص أو الملف — MD5 و SHA-1 و SHA-256',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="t">نص</button><button class="tab" type="button" data-t="f">ملف</button></div>');
    wrap.appendChild(tabs);
    const pt = el('<div class="stack"></div>');
    const pf = el('<div class="stack" hidden></div>');
    wrap.appendChild(pt); wrap.appendChild(pf);
    body.appendChild(wrap);
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      pt.hidden = b.dataset.t !== 't';
      pf.hidden = b.dataset.t !== 'f';
    });

    const ta = el('<textarea class="ta" dir="auto" placeholder="اكتب أو الصق النص…"></textarea>');
    pt.appendChild(ta);
    const go1 = el('<button class="go" type="button">احسب البصمة</button>');
    pt.appendChild(go1);
    const out1 = el('<div class="result"></div>');
    pt.appendChild(out1);

    const drop = el('<label class="drop" for="hs-in"><span class="drop-ic">📎</span><span class="drop-t">اختار ملف</span><span class="drop-d">أي نوع — البصمة بتتحسب على جهازك</span><input id="hs-in" type="file" hidden></label>');
    pf.appendChild(drop);
    const out2 = el('<div class="result"></div>');
    pf.appendChild(out2);

    function hashRows(out, pairs) {
      out.innerHTML = '';
      pairs.forEach(p => {
        const item = resItem(p[0], p[1]);
        $('.ri-name', item).style.direction = 'ltr';
        $('.ri-name', item).style.fontSize = '11.5px';
        $('.ri-name', item).style.whiteSpace = 'normal';
        $('.ri-name', item).style.wordBreak = 'break-all';
        const cp = el('<button class="btn sm" type="button">انسخ</button>');
        cp.onclick = async () => toast(await copyText(p[1]) ? 'اتنسخ ✓' : 'مش قادر أنسخ');
        item.appendChild(cp);
        out.appendChild(item);
      });
    }
    go1.onclick = async () => {
      const t = ta.value;
      if (!t) { ta.focus(); return; }
      try {
        const pairs = [['MD5', md5(t)], ['SHA-1', await sha('SHA-1', t)], ['SHA-256', await sha('SHA-256', t)]];
        hashRows(out1, pairs);
      } catch (err) { out1.appendChild(note('bad', err.message)); }
    };
    $('#hs-in', drop).addEventListener('change', async e => {
      const f = (e.target.files || [])[0];
      e.target.value = '';
      if (!f) return;
      out2.innerHTML = '';
      try {
        const buf = await f.arrayBuffer();
        const pairs = [['SHA-256', await sha('SHA-256', new Uint8Array(buf))], ['SHA-1', await sha('SHA-1', new Uint8Array(buf))]];
        out2.appendChild(note('ok', f.name + ' · ' + fmtBytes(f.size)));
        hashRows(out2, pairs);
        out2.appendChild(el('<p class="hint">MD5 للملفات الكبيرة بيتحسب بالبرامج المتخصصة؛ هنا بنحسب SHA-1 و SHA-256.</p>'));
      } catch (err) { out2.appendChild(note('bad', err.message)); }
    });
  }
});

/* ---------- Base64 للنص ---------- */
tool({
  id: 'b64', section: 'security', name: 'Base64', icon: 'b64', c1: '#0e7490', c2: '#22d3ee',
  desc: 'شفّر النص أو فكّه — مع دعم العربي',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="e">شفّر</button><button class="tab" type="button" data-t="d">فك التشفير</button></div>');
    wrap.appendChild(tabs);
    const ta = el('<textarea class="ta" dir="auto" placeholder="اكتب النص…"></textarea>');
    wrap.appendChild(ta);
    const go = el('<button class="go" type="button">حوّل</button>');
    wrap.appendChild(go);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);
    let mode = 'e';
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      mode = b.dataset.t;
      ta.placeholder = mode === 'e' ? 'اكتب النص اللي عايز تشفره…' : 'الصق كود Base64…';
    });
    go.onclick = () => {
      out.innerHTML = '';
      const v = ta.value;
      if (!v) { ta.focus(); return; }
      try {
        let r;
        if (mode === 'e') {
          const bytes = new TextEncoder().encode(v);
          let bin = '';
          bytes.forEach(b => bin += String.fromCharCode(b));
          r = btoa(bin);
        } else {
          const clean = v.replace(/\s+/g, '');
          const bin = atob(clean);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          r = new TextDecoder().decode(bytes);
        }
        showTextResult(out, r, 'base64', ta);
      } catch (err) {
        out.appendChild(note('bad', 'الكود مش Base64 صالح — اتأكد إنه مكتمل'));
      }
    };
  }
});
