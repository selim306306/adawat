/* أدوات — قسم الذكاء الاصطناعي: محرك واحد، خمس أدوات */

function exampleBox(title, text, onUse) {
  const box = el('<div class="example"><div class="ex-h"><span class="ex-tag">مثال</span><span></span></div><div class="ex-body"></div></div>');
  $('.ex-h span:last-child', box).textContent = title;
  $('.ex-body', box).textContent = text;
  const b = el('<button type="button" class="btn sm" style="margin-top:8px">املأ المثال</button>');
  b.onclick = () => onUse(text);
  box.appendChild(b);
  return box;
}
function outputBox() {
  const root = el('<div class="out" hidden><div class="out-head"><b>النتيجة</b><span class="m"></span></div><div class="out-body"></div></div>');
  const bodyEl = $('.out-body', root);
  return {
    root,
    loading(msg) { root.hidden = false; bodyEl.innerHTML = esc(msg) + ' <span class="dots"><i></i><i></i><i></i></span>'; },
    set(text, meta) { root.hidden = false; bodyEl.textContent = text; $('.m', root).textContent = meta || ''; },
    error(msg) { root.hidden = false; bodyEl.textContent = msg; $('.m', root).textContent = ''; },
    clear() { root.hidden = true; bodyEl.textContent = ''; }
  };
}
function resultActions(getText) {
  const row = el('<div class="mini" style="margin-top:10px"></div>');
  const cp = el('<button type="button">انسخ</button>');
  cp.onclick = async () => {
    const ok = await copyText(getText());
    cp.textContent = ok ? 'اتنسخ ✓' : 'مش قادر أنسخ';
    setTimeout(() => cp.textContent = 'انسخ', 1600);
  };
  const dn = el('<button type="button">نزّل TXT</button>');
  dn.onclick = () => dl(new Blob([getText()], { type: 'text/plain;charset=utf-8' }), 'أدوات-نتيجة.txt');
  row.appendChild(cp);
  row.appendChild(dn);
  if (navigator.share) {
    const sh = el('<button type="button">شارك</button>');
    sh.onclick = () => navigator.share({ text: getText() }).catch(() => { });
    row.appendChild(sh);
  }
  return row;
}
function quotaLine() {
  return el('<p class="quota">استخدمت النهارده: ' + ar(usedToday()) + ' طلب من حصتك المجانية</p>');
}
async function runAi(opts) {
  const { btn, out } = opts;
  if (!hasKey()) {
    toast('محتاج مفتاح Gemini — دقيقة واحدة.');
    goHash('key');
    return;
  }
  btn.disabled = true;
  out.loading(opts.loadingMsg || 'بفكر…');
  try {
    bumpUsage();
    const r = await aiGenerate(opts);
    out.set(r.text, 'موديل: ' + r.model);
    if (opts.onResult) opts.onResult(r.text);
    if (opts.quota) opts.quota.textContent = 'استخدمت النهارده: ' + ar(usedToday()) + ' طلب من حصتك المجانية';
  } catch (err) {
    out.error(err.ar || err.message || 'حصلت مشكلة.');
    if (err.code === 'nokey') goHash('key');
  } finally {
    btn.disabled = false;
  }
}
function charCounter(ta) {
  const c = el('<p class="hint" style="margin:4px 0 0;text-align:left"></p>');
  const upd = () => {
    const n = ta.value.length;
    c.textContent = ar(n) + ' / ' + ar(MAX_CHARS) + ' حرف';
    c.style.color = n > MAX_CHARS ? 'var(--err)' : 'var(--muted)';
  };
  ta.addEventListener('input', upd);
  upd();
  return c;
}

/* ---------- ١) ترجمة ---------- */
const LANGS = [
  ['الإنجليزية', 'English'], ['العربية', 'Arabic'], ['الفرنسية', 'French'],
  ['الألمانية', 'German'], ['الإسبانية', 'Spanish'], ['الإيطالية', 'Italian'],
  ['التركية', 'Turkish'], ['الروسية', 'Russian'], ['الصينية', 'Chinese'],
  ['الأردية', 'Urdu'], ['الإندونيسية', 'Indonesian'], ['الهندية', 'Hindi']
];
tool({
  id: 'translate', section: 'ai', name: 'ترجمة', icon: 'translate', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'عربي ↔ إنجليزي وأي لغة — ترجمة أمينة بنفس التنسيق',
  render(body) {
    body.appendChild(exampleBox('نص عربي قصير — جرّبه على طول',
      'القراءة غذاء العقل، والمكتبة بيتها. من قرأ كثيرًا عرف كيف يفكر، ومن كتب كثيرًا عرف كيف يُفهِم.',
      t => { ta.value = t; ta.dispatchEvent(new Event('input')); out.clear(); }));
    const wrap = el('<div class="stack"></div>');
    const ta = el('<textarea class="ta" dir="auto" placeholder="الصق النص هنا… (عربي أو أي لغة)"></textarea>');
    wrap.appendChild(ta);
    wrap.appendChild(charCounter(ta));
    const sel = el('<select class="sel">' + LANGS.map(([n, e]) => '<option value="' + e + '">' + n + '</option>').join('') + '</select>');
    const row = el('<div class="grid2"></div>');
    const f1 = el('<div><span class="lbl">اترجم لـ</span></div>');
    f1.appendChild(sel);
    const f2 = el('<div><span class="lbl">الأسلوب</span></div>');
    const style = el('<select class="sel"><option value="faithful">ترجمة أمينة</option><option value="natural">طبيعية وسهلة</option><option value="formal">رسمية</option></select>');
    f2.appendChild(style);
    row.appendChild(f1); row.appendChild(f2);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">ترجم</button>');
    wrap.appendChild(btn);
    const out = outputBox();
    wrap.appendChild(out.root);
    const q = quotaLine();
    wrap.appendChild(q);
    body.appendChild(wrap);
    const actions = el('<div></div>');
    actions.appendChild(resultActions(() => $('.out-body', out.root).textContent));
    wrap.appendChild(actions);
    actions.hidden = true;
    btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (text.length > MAX_CHARS) { out.error('النص طويل أكتر من اللازم. قصّره لـ' + ar(MAX_CHARS) + ' حرف.'); return; }
      const target = sel.value;
      const sys = 'أنت مترجم محترف. ترجم النص إلى ' + target + '. حافظ على التنسيق والأرقام والأسماء. ' +
        'اكتب الترجمة فقط بدون مقدمات ولا شرح. ' + (style.value === 'natural' ? 'خلّي الترجمة طبيعية وسهلة القراءة.' : style.value === 'formal' ? 'استخدم أسلوب رسمي.' : 'خلّي الترجمة أمينة للمعنى والصياغة.');
      actions.hidden = true;
      await runAi({
        btn, out, quota: q,
        system: sys,
        prompt: 'النص:\n' + text,
        onResult: () => { actions.hidden = false; }
      });
    };
  }
});

/* ---------- ٢) اقرأ الصورة ---------- */
tool({
  id: 'vision', section: 'ai', name: 'اقرأ الصورة', icon: 'image', c1: '#0e7490', c2: '#22d3ee',
  desc: 'نص، لافتة، واجب، أو ورقة — الصورة بتتصغّر على جهازك قبل الإرسال',
  render(body) {
    body.appendChild(el('<p class="hint" style="margin:0 0 12px">الصورة بتتصغّر لـ١٠٢٤ بكسل على جهازك قبل ما تتبعت. متصورش بطايق أو أوراق فيها بيانات حساسة.</p>'));
    const wrap = el('<div class="stack"></div>');
    const drop = el(
      '<label class="drop" for="vi-in"><span class="drop-ic">🖼️</span><span class="drop-t">اختار صورة</span>' +
      '<span class="drop-d">من الكاميرا أو المعرض — jpg / png / heic</span>' +
      '<input id="vi-in" type="file" accept="image/*" hidden></label>'
    );
    wrap.appendChild(drop);
    const fl = el('<div class="file-line" hidden></div>');
    wrap.appendChild(fl);
    const preview = el('<img class="preview-img" hidden alt="الصورة المختارة">');
    wrap.appendChild(preview);
    const qSel = el('<select class="sel">' +
      '<option value="ocr">استخرج النص اللي فيها</option>' +
      '<option value="explain">اشرح الصورة</option>' +
      '<option value="translate">ترجم اللي فيها للإنجليزي</option>' +
      '<option value="solve">حل المسألة/الواجب</option>' +
      '<option value="custom">سؤال خاص…</option>' +
      '</select>');
    const f1 = el('<div><span class="lbl">عايز إيه من الصورة؟</span></div>');
    f1.appendChild(qSel);
    wrap.appendChild(f1);
    const custom = el('<input class="inp" type="text" placeholder="اكتب سؤالك عن الصورة" hidden>');
    wrap.appendChild(custom);
    qSel.onchange = () => { custom.hidden = qSel.value !== 'custom'; };
    const btn = el('<button class="go" type="button">اقرا الصورة</button>');
    wrap.appendChild(btn);
    const out = outputBox();
    wrap.appendChild(out.root);
    const q = quotaLine();
    wrap.appendChild(q);
    const actions = el('<div></div>');
    actions.appendChild(resultActions(() => $('.out-body', out.root).textContent));
    wrap.appendChild(actions);
    actions.hidden = true;
    body.appendChild(wrap);

    let img = null;
    const inp = $('#vi-in', drop);
    inp.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        fileLine(fl, [f]);
        const { img: im, url } = await loadImageFrom(f);
        const max = 1024;
        const s = Math.min(1, max / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
        const w = Math.round((im.naturalWidth || im.width) * s), h = Math.round((im.naturalHeight || im.height) * s);
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(im, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const blob = await canvasToBlob(cv, 'image/jpeg', 0.86);
        const b64 = await new Promise(res => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result).split(',')[1]);
          fr.readAsDataURL(blob);
        });
        img = { data: b64, mime: 'image/jpeg', w, h };
        preview.src = URL.createObjectURL(blob);
        preview.hidden = false;
        out.clear();
      } catch (err) {
        fileLine(fl, []);
        out.error('مش قادر أقرا الصورة دي: ' + err.message);
      }
    });
    btn.onclick = async () => {
      if (!img) { toast('اختار صورة الأول.'); return; }
      const mode = qSel.value;
      let prompt = '';
      if (mode === 'ocr') prompt = 'استخرج كل النص اللي في الصورة زي ما هو، سطر تحت سطر، من غير أي تعليق.';
      else if (mode === 'explain') prompt = 'اشرح اللي في الصورة بالتفصيل بالعربي.';
      else if (mode === 'translate') prompt = 'استخرج النص اللي في الصورة وترجمه للإنجليزية، واكتب النص الأصلي ثم الترجمة.';
      else if (mode === 'solve') prompt = 'اقرا السؤال أو المسألة اللي في الصورة وحلّها خطوة بخطوة بالعربي.';
      else prompt = (custom.value.trim() || 'اشرح الصورة') + ' — جاوب بالعربي.';
      actions.hidden = true;
      await runAi({
        btn, out, quota: q, image: img,
        system: 'أنت مساعد عربي بيقرا الصور بدقة. اكتب النص زي ما هو من غير إضافات، ولو حاجة مش واضحة قول إنها مش واضحة.',
        prompt,
        onResult: () => { actions.hidden = false; }
      });
    };
  }
});

/* ---------- ٣) لخّص ---------- */
tool({
  id: 'summarize', section: 'ai', name: 'لخّص', icon: 'summary', c1: '#047857', c2: '#34d399',
  desc: 'نص طويل → نقاط واضحة، أو نسخة قصيرة، أو كلام مبسّط',
  render(body) {
    const long = 'في صباح كل يوم دراسي، يفتح أمين المكتبة أبواب المكتبة قبل الطابور الصباحي بنصف ساعة، يرتّب الكتب على الأرفف حسب تصنيف ديوي، ويتأكد أن كل كتاب في مكانه الصحيح. ثم يستقبل الطلاب الذين يأتون للاستعارة أو للقراءة الحرة، ويساعدهم في اختيار الكتب المناسبة لأعمارهم، ويعلّمهم كيف يبحثون في الفهرس اليدوي والإلكتروني. بعد الحصة الثانية يبدأ في تسجيل الكتب المستعارة في سجل الاستعارة، ويتابع المتأخرة منها، ويرسل تنبيهات لطلاب الفصول. وفي نهاية الأسبوع يجرد الأرفف ويقارن العدد الموجود بالعدد المسجل في السجلات، ويصلح الكتب التالفة بمواد بسيطة، ويكتب تقريرًا أسبوعيًا عن نشاط المكتبة وأكثر الكتب استعارة، ثم يرفعه لمدير المدرسة.';
    body.appendChild(exampleBox('فقرة عن شغل المكتبة — جرّبها', long, t => { ta.value = t; ta.dispatchEvent(new Event('input')); out.clear(); }));
    const wrap = el('<div class="stack"></div>');
    const ta = el('<textarea class="ta" dir="auto" placeholder="الصق النص الطويل هنا…"></textarea>');
    wrap.appendChild(ta);
    wrap.appendChild(charCounter(ta));
    const f1 = el('<div><span class="lbl">شكل التلخيص</span></div>');
    const mode = el('<select class="sel">' +
      '<option value="bullets">نقاط رئيسية</option>' +
      '<option value="short">فقرة قصيرة</option>' +
      '<option value="simple">كلام مبسّط جدًا</option>' +
      '<option value="exam">اللي ممكن يتسأل عنه</option>' +
      '</select>');
    f1.appendChild(mode);
    wrap.appendChild(f1);
    const btn = el('<button class="go" type="button">لخّص</button>');
    wrap.appendChild(btn);
    const out = outputBox();
    wrap.appendChild(out.root);
    const q = quotaLine();
    wrap.appendChild(q);
    const actions = el('<div></div>');
    actions.appendChild(resultActions(() => $('.out-body', out.root).textContent));
    wrap.appendChild(actions);
    actions.hidden = true;
    body.appendChild(wrap);
    btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (text.length > MAX_CHARS) { out.error('النص أطول من ' + ar(MAX_CHARS) + ' حرف. قسّمه على مرتين.'); return; }
      const m = mode.value;
      const sys = 'أنت بتلخّص نصوص عربية بدقة. اعتمد على النص بس، ومتضيفش معلومات من عندك. ' +
        (m === 'bullets' ? 'اكتب من ٥ لـ٧ نقاط قصيرة، كل نقطة في سطر.' :
          m === 'short' ? 'اكتب فقرة واحدة قصيرة (٣–٥ جمل).' :
            m === 'simple' ? 'اشرح المحتوى بكلام بسيط جدًا يفهمه طالب صغير.' :
              'اكتب أهم ٥ أسئلة ممكن تتسأل عن النص، ومع كل سؤال إجابة قصيرة.');
      actions.hidden = true;
      await runAi({ btn, out, quota: q, system: sys, prompt: 'النص:\n' + text, onResult: () => { actions.hidden = false; } });
    };
  }
});

/* ---------- ٤) صياغة وتدقيق ---------- */
tool({
  id: 'write', section: 'ai', name: 'صياغة وتدقيق', icon: 'pen', c1: '#6d28d9', c2: '#a78bfa',
  desc: 'تصحيح إملائي ونحوي، إعادة صياغة بالفصحى، خطاب رسمي، أو كابشن',
  render(body) {
    body.appendChild(exampleBox('جملة فيها أخطاء — جرّبها',
      'انا ذهبت الى المدرسه الصباح وكان الجو حلو جدا وشفت اصحابى وقعدنا نتكلم عن الرحله اللى جايه.',
      t => { ta.value = t; ta.dispatchEvent(new Event('input')); out.clear(); }));
    const wrap = el('<div class="stack"></div>');
    const ta = el('<textarea class="ta" dir="auto" placeholder="اكتب النص اللي عايز تصححه أو تعيد صياغته…"></textarea>');
    wrap.appendChild(ta);
    wrap.appendChild(charCounter(ta));
    const f1 = el('<div><span class="lbl">عايز إيه؟</span></div>');
    const mode = el('<select class="sel">' +
      '<option value="fix">تصحيح إملائي ونحوي</option>' +
      '<option value="rewrite">إعادة صياغة بالفصحى</option>' +
      '<option value="formal">خطاب رسمي</option>' +
      '<option value="caption">كابشن سوشيال ميديا</option>' +
      '<option value="short">اختصر بدون ما يضيع المعنى</option>' +
      '</select>');
    f1.appendChild(mode);
    wrap.appendChild(f1);
    const btn = el('<button class="go" type="button">اشتغل على النص</button>');
    wrap.appendChild(btn);
    const out = outputBox();
    wrap.appendChild(out.root);
    const q = quotaLine();
    wrap.appendChild(q);
    const actions = el('<div></div>');
    actions.appendChild(resultActions(() => $('.out-body', out.root).textContent));
    wrap.appendChild(actions);
    actions.hidden = true;
    body.appendChild(wrap);
    btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (text.length > MAX_CHARS) { out.error('النص أطول من ' + ar(MAX_CHARS) + ' حرف.'); return; }
      const m = mode.value;
      const sysMap = {
        fix: 'أنت مدقق لغوي عربي. صحّح الأخطاء الإملائية والنحوية وعلامات الترقيم، وحافظ على أسلوب الكاتب ومعناه. اكتب النص المصحّح بس، وبعده سطر واحد فيه أهم التصحيحات.',
        rewrite: 'أنت كاتب عربي. أعد صياغة النص بالفصحى السليمة، بنفس المعنى وبأسلوب أوضح وأجمل. اكتب الصياغة الجديدة بس.',
        formal: 'أنت كاتب خطابات رسمية بالعربية. حوّل النص لخطاب رسمي منظم (تحية، موضوع، طلب واضح، خاتمة). اكتب الخطاب بس.',
        caption: 'أنت كاتب محتوى عربي. اكتب ٣ كابشنات قصيرة جاذبة للنص ده، وكل واحد في سطر، ومعاهم ٥ هاشتاجات مناسبة.',
        short: 'أنت محرر عربي. اختصر النص للنص من غير ما يضيع أي معنى مهم. اكتب النسخة المختصرة بس.'
      };
      actions.hidden = true;
      await runAi({ btn, out, quota: q, system: sysMap[m], prompt: 'النص:\n' + text, onResult: () => { actions.hidden = false; } });
    };
  }
});

/* ---------- ٥) اسأل ---------- */
tool({
  id: 'ask', section: 'ai', name: 'اسأل', icon: 'ask', c1: '#b45309', c2: '#f59e0b',
  desc: 'سؤال وجواب عربي — سؤال واحد، إجابة واحدة، من غير تاريخ محادثة',
  render(body) {
    body.appendChild(el('<p class="hint" style="margin:0 0 12px">سؤال واحد في المرة. لو عايز سياق، الصق النص مع سؤالك في نفس الخانة.</p>'));
    const wrap = el('<div class="stack"></div>');
    const ta = el('<textarea class="ta" dir="auto" placeholder="اكتب سؤالك… مثال: اشرح الفرق بين المصادر والمراجع في البحث العلمي"></textarea>');
    wrap.appendChild(ta);
    wrap.appendChild(charCounter(ta));
    const chips = el('<div class="mini"></div>');
    ['اشرح لي الفرق بين التصنيف والفهرسة في المكتبات',
      'اكتب لي خطة درس عن القراءة الحرة لطلاب ابتدائي',
      'إيه أهم حاجات أعملها عشان أحافظ على الكتب من التلف؟'
    ].forEach(q => {
      const b = el('<button type="button">' + esc(q.slice(0, 34)) + '…</button>');
      b.onclick = () => { ta.value = q; ta.dispatchEvent(new Event('input')); out.clear(); };
      chips.appendChild(b);
    });
    wrap.appendChild(chips);
    const btn = el('<button class="go" type="button">اسأل</button>');
    wrap.appendChild(btn);
    const out = outputBox();
    wrap.appendChild(out.root);
    const q = quotaLine();
    wrap.appendChild(q);
    const actions = el('<div></div>');
    actions.appendChild(resultActions(() => $('.out-body', out.root).textContent));
    wrap.appendChild(actions);
    actions.hidden = true;
    body.appendChild(wrap);
    btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (text.length > MAX_CHARS) { out.error('السؤال أطول من ' + ar(MAX_CHARS) + ' حرف.'); return; }
      actions.hidden = true;
      await runAi({
        btn, out, quota: q,
        system: 'أنت مساعد عربي مثقف. جاوب بدقة وبإيجاز مفيد، ولو مش متأكد من حاجة قول إنك مش متأكد بدل ما تخمّن. متستخدمش كلام إنجليزي إلا لو لازم.',
        prompt: text,
        onResult: () => { actions.hidden = false; }
      });
    };
  }
});
