/* أدوات — قسم المكتبة: تصنيف ديوي، بطاقة كتاب، ملصق كعب */

/* ---------- جدول ديوي ---------- */
const DEWEY = [
  ['000', 'المعارف العامة وعلوم الحاسب', 'عام معارف موسوعات معلومات general knowledge'],
  ['004', 'علوم الحاسب', 'حاسب كمبيوتر برمجة سوفتوير software computer programming'],
  ['005', 'برامج الحاسب', 'برامج تطبيقات ويندوز أوفيس applications software'],
  ['006', 'موضوعات خاصة بالحاسب', 'ذكاء اصطناعي أمن معلومات إنترنت ai internet security'],
  ['010', 'الببليوغرافيا', 'ببليوغرافيا فهارس قوائم كتب bibliographies'],
  ['020', 'علم المكتبات والمعلومات', 'مكتبات معلومات أرشيف library science information'],
  ['025', 'العمليات المكتبية', 'فهرسة تصنيف تزويد إعارة cataloging classification acquisition'],
  ['025.4', 'التصنيف', 'تصنيف فهرسة موضوعي classification'],
  ['025.431', 'تصنيف ديوي العشري', 'ديوي عشري ddc dewey decimal'],
  ['027', 'المكتبات العامة', 'مكتبة عامة public library'],
  ['027.8', 'مكتبات المدارس', 'مكتبة مدرسة school library'],
  ['028', 'القراءة والمطالعة', 'قراءة مطالعة عادات القراءة reading'],
  ['030', 'الموسوعات العامة', 'موسوعة دائرة معارف encyclopedia'],
  ['050', 'الدوريات والمجلات', 'مجلة دورية صحف periodicals magazines'],
  ['060', 'الجمعيات والمتاحف', 'جمعية متحف societies museums'],
  ['070', 'الصحافة والنشر والإعلام', 'صحافة إعلام نشر أخبار journalism media publishing'],
  ['090', 'المخطوطات والكتب النادرة', 'مخطوطات كتب نادرة manuscripts rare books'],

  ['100', 'الفلسفة وعلم النفس', 'فلسفة philosophy'],
  ['110', 'الميتافيزيقا', 'ميتافيزيقا ما وراء الطبيعة metaphysics'],
  ['120', 'نظرية المعرفة', 'معرفة إبستمولوجيا epistemology'],
  ['130', 'الظواهر الخارقة والتنجيم', 'تنجيم أبراج روحانيات خوارق occult astrology'],
  ['140', 'المذاهب الفلسفية', 'مذاهب فلسفية schools of philosophy'],
  ['150', 'علم النفس', 'نفس سيكولوجي psychology'],
  ['152', 'الإحساس والإدراك', 'إدراك حواس perception'],
  ['155', 'علم النفس الفارق والتطوري', 'فروق فردية ذكاء نمو child psychology'],
  ['158', 'علم النفس التطبيقي', 'تطوير الذات نجاح ثقة self help'],
  ['160', 'المنطق', 'منطق logic'],
  ['170', 'الأخلاق', 'أخلاق قيم ethics morals'],
  ['180', 'الفلسفة القديمة', 'فلسفة يونانية إغريقية قديمة ancient philosophy'],
  ['190', 'الفلسفة الحديثة الغربية', 'فلسفة حديثة غربية modern philosophy'],

  ['200', 'الدين', 'دين أديان religion'],
  ['210', 'فلسفة الدين', 'فلسفة الدين'],
  ['220', 'الكتاب المقدس', 'إنجيل توراة bible'],
  ['230', 'المسيحية', 'مسيحية christianity'],
  ['260', 'اللاهوت المسيحي', 'لاهوت theology'],
  ['290', 'الأديان الأخرى', 'أديان أخرى'],
  ['297', 'الإسلام', 'إسلام مسلمين islam'],
  ['297.1', 'القرآن الكريم وعلومه', 'قرآن تفسير تجويد حفظ quran koran'],
  ['297.2', 'الحديث الشريف وعلومه', 'حديث سنة سند matn hadith'],
  ['297.3', 'الفقه الإسلامي وأصوله', 'فقه أصول فقه فتوى sharia fiqh'],
  ['297.4', 'العقائد وعلم الكلام', 'عقيدة توحيد كلام creed'],
  ['297.5', 'الأخلاق والآداب الإسلامية', 'أخلاق إسلامية آداب أذكار'],
  ['297.09', 'تاريخ الإسلام', 'تاريخ إسلامي خلفاء فتوحات islamic history'],

  ['300', 'العلوم الاجتماعية', 'اجتماع علوم اجتماعية social sciences'],
  ['310', 'الإحصاء', 'إحصاء أرقام بيانات statistics'],
  ['320', 'العلوم السياسية', 'سياسة حكم دول political science'],
  ['330', 'الاقتصاد', 'اقتصاد مال بنوك economics'],
  ['340', 'القانون', 'قانون تشريع محاكم law'],
  ['350', 'الإدارة العامة', 'إدارة عامة حكومة public administration'],
  ['360', 'المشكلات الاجتماعية والخدمة الاجتماعية', 'خدمة اجتماعية مشكلات اجتماعية'],
  ['370', 'التربية والتعليم', 'تربية تعليم مدرسة pedagogy education'],
  ['371', 'إدارة المدارس والمناهج', 'مناهج طرق تدريس إدارة مدرسية curriculum'],
  ['372', 'التعليم الابتدائي', 'ابتدائي أطفال تعليم أساسي primary education'],
  ['373', 'التعليم الثانوي', 'ثانوي secondary education'],
  ['375', 'المناهج الدراسية', 'منهج مناهج curriculum'],
  ['379', 'السياسات التعليمية', 'سياسة تعليمية education policy'],
  ['380', 'التجارة والنقل والاتصالات', 'تجارة نقل مواصلات commerce transport'],
  ['390', 'العادات والتقاليد والفلكلور', 'عادات تقاليد فلكلور أمثال customs folklore'],

  ['400', 'اللغة', 'لغة لغات language'],
  ['410', 'اللغة العربية', 'عربي عربية لغة عربية arabic language'],
  ['415', 'النحو والصرف', 'نحو صرف إعراب grammar'],
  ['418', 'الاستخدام اللغوي', 'إملاء خط إعراب استخدام اللغة'],
  ['420', 'اللغة الإنجليزية', 'إنجليزي english'],
  ['430', 'اللغة الألمانية', 'ألماني german'],
  ['440', 'اللغة الفرنسية', 'فرنسي french'],
  ['450', 'اللغة الإيطالية', 'إيطالي italian'],
  ['460', 'اللغة الإسبانية', 'إسباني spanish'],
  ['470', 'اللغة اللاتينية', 'لاتيني latin'],
  ['480', 'اللغة اليونانية', 'يوناني greek'],
  ['490', 'لغات أخرى', 'لغات أخرى'],

  ['500', 'العلوم الطبيعية والرياضيات', 'علوم science'],
  ['510', 'الرياضيات', 'رياضيات حساب جبر maths mathematics'],
  ['511', 'الجبر', 'جبر معادلات algebra'],
  ['516', 'الهندسة الرياضية', 'هندسة أشكال geometry'],
  ['520', 'الفلك', 'فلك نجوم كواكب أجرام astronomy'],
  ['530', 'الفيزياء', 'فيزياء طاقة حركة physics'],
  ['540', 'الكيمياء', 'كيمياء عناصر تفاعلات chemistry'],
  ['550', 'علوم الأرض', 'جيولوجيا أرض زلازل براكين geology'],
  ['560', 'الحفريات', 'حفريات ديناصورات fossils'],
  ['570', 'علوم الحياة (الأحياء)', 'أحياء بيولوجيا خلية جسم biology'],
  ['580', 'النبات', 'نبات زراعة أعشاب plants botany'],
  ['590', 'الحيوان', 'حيوان طيور أسماك حشرات animals'],

  ['600', 'التكنولوجيا والعلوم التطبيقية', 'تكنولوجيا تطبيقي صناعة technology'],
  ['610', 'الطب والصحة', 'طب صحة تمريض مرض medicine health'],
  ['611', 'التشريح', 'تشريح أعضاء جسم anatomy'],
  ['613', 'الصحة الشخصية', 'تغذية صحة عامة رياضة بدنية nutrition'],
  ['620', 'الهندسة', 'هندسة ميكانيكا كهرباء engineering'],
  ['630', 'الزراعة', 'زراعة محاصيل حيوانات مزرعة agriculture farming'],
  ['640', 'التدبير المنزلي', 'طبخ منزل خياطة cooking home'],
  ['650', 'الإدارة والأعمال', 'إدارة أعمال تسويق management business'],
  ['651', 'إدارة المكاتب', 'سكرتارية مكاتب أعمال إدارية office'],
  ['658', 'إدارة الأعمال العامة', 'تسويق مبيعات إدارة مشاريع marketing'],
  ['660', 'الهندسة الكيميائية', 'هندسة كيميائية صناعات كيميائية'],
  ['670', 'التصنيع', 'تصنيع صناعة مصانع manufacturing'],
  ['680', 'صناعات أخرى', 'صناعات حرف'],
  ['690', 'البناء والإنشاءات', 'بناء إنشاءات مقاولات construction'],

  ['700', 'الفنون والترفيه والرياضة', 'فنون ترفيه arts'],
  ['710', 'تنسيق المواقع والتخطيط العمراني', 'تخطيط عمراني حدائق landscape'],
  ['720', 'العمارة', 'عمارة معمار مباني architecture'],
  ['730', 'النحت', 'نحت sculpture'],
  ['740', 'الرسم والفنون الزخرفية', 'رسم زخرفة تصميم drawing design'],
  ['750', 'التصوير الزيتي', 'لوحات تصوير زيتي painting'],
  ['760', 'فنون الطباعة والجرافيك', 'طباعة جرافيك graphic'],
  ['770', 'التصوير الفوتوغرافي', 'تصوير فوتوغرافي كاميرا photography'],
  ['780', 'الموسيقى', 'موسيقى غناء ألحان music'],
  ['790', 'الترفيه والرياضة', 'رياضة ألعاب ترفيه sports games'],
  ['796', 'الرياضة والألعاب الرياضية', 'كرة قدم سباحة ألعاب رياضية football'],

  ['800', 'الأدب', 'أدب literature'],
  ['810', 'الأدب العربي', 'أدب عربي literature arabic'],
  ['811', 'الشعر العربي', 'شعر شعري قصائد poetry'],
  ['813', 'الرواية والقصة العربية', 'رواية قصة قصص novel fiction'],
  ['820', 'الأدب الإنجليزي', 'أدب إنجليزي english literature'],
  ['830', 'الأدب الألماني', 'أدب ألماني german literature'],
  ['840', 'الأدب الفرنسي', 'أدب فرنسي french literature'],
  ['850', 'الأدب الإيطالي', 'أدب إيطالي'],
  ['860', 'الأدب الإسباني', 'أدب إسباني'],
  ['870', 'الأدب اللاتيني', 'أدب لاتيني'],
  ['880', 'الأدب اليوناني', 'أدب يوناني'],
  ['890', 'أدب اللغات الأخرى', 'أدب لغات أخرى'],

  ['900', 'التاريخ والجغرافيا والتراجم', 'تاريخ جغرافيا history geography'],
  ['910', 'الجغرافيا والرحلات', 'جغرافيا رحلات خرائط دول travel'],
  ['920', 'التراجم والأنساب', 'تراجم سير أعلام أنساب biographies'],
  ['930', 'تاريخ العالم القديم', 'تاريخ قديم آثار فراعنة حضارات ancient history'],
  ['940', 'تاريخ أوروبا', 'تاريخ أوروبا europe'],
  ['950', 'تاريخ آسيا', 'تاريخ آسيا asia'],
  ['953', 'تاريخ شبه الجزيرة العربية', 'السعودية خليج جزيرة عربية'],
  ['960', 'تاريخ أفريقيا', 'تاريخ أفريقيا africa'],
  ['962', 'تاريخ مصر', 'مصر تاريخ egypt'],
  ['970', 'تاريخ أمريكا الشمالية', 'أمريكا الشمالية'],
  ['980', 'تاريخ أمريكا الجنوبية', 'أمريكا الجنوبية'],
  ['990', 'تاريخ باقي العالم', 'تاريخ أوقيانوسيا أستراليا']
];

function deweyNorm(s) {
  return String(s || '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\w\u0600-\u06FF. ]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function deweySearch(q) {
  const nq = deweyNorm(q);
  if (!nq) return [];
  const isNum = /^[\d.]+$/.test(nq);
  const words = nq.split(' ').filter(w => w.length > 2);
  const scored = DEWEY.map(d => {
    let score = 0;
    if (isNum) {
      if (d[0] === nq) score = 120;
      else if (d[0].startsWith(nq)) score = 100;
    }
    const name = deweyNorm(d[1]);
    const kw = deweyNorm(d[2]);
    if (!isNum) {
      if (name === nq) score = Math.max(score, 110);
      else if (name.includes(nq)) score = Math.max(score, 90);
      if (kw.includes(nq)) score = Math.max(score, 80);
      let hits = 0;
      words.forEach(w => { if (kw.includes(w) || name.includes(w)) hits++; });
      if (hits) score = Math.max(score, 40 + hits * 10);
    }
    return { d, score };
  }).filter(x => x.score > 0);
  scored.sort((a, b) => b.score - a.score || a.d[0].localeCompare(b.d[0]));
  return scored.slice(0, 14);
}

tool({
  id: 'dewey', section: 'lib', name: 'تصنيف ديوي', icon: 'dewey', c1: '#1f3a5f', c2: '#3d6b9e',
  desc: 'اكتب الموضوع ويطلعلك رقم القسم واسمه من جدول ديوي العشري',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const inp = el('<input class="inp" type="text" placeholder="اكتب الموضوع… مثال: رياضيات، قرآن، مكتبات، حيوان">');
    wrap.appendChild(inp);
    const quick = el('<div class="mini"></div>');
    ['رياضيات', 'قرآن', 'مكتبات', 'أحياء', 'أدب عربي', 'تاريخ مصر', 'حاسب', 'تربية'].forEach(t => {
      const b = el('<button type="button" class="chipbtn">' + t + '</button>');
      b.onclick = () => { inp.value = t; run(); };
      quick.appendChild(b);
    });
    wrap.appendChild(quick);
    const btn = el('<button class="go" type="button">دوّر على الرقم</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    const browse = el('<div style="margin-top:14px"></div>');
    const browseBtn = el('<button class="btn sm" type="button">شوف جدول الأقسام كله</button>');
    browse.appendChild(browseBtn);
    const browseOut = el('<div class="rows"></div>');
    browseOut.hidden = true;
    browse.appendChild(browseOut);
    wrap.appendChild(browse);
    body.appendChild(wrap);

    function row(d, extra) {
      const r = el('<div class="rowitem"><span class="num"></span><div class="tx"><b></b><small></small></div><button class="pick" type="button">انسخ</button></div>');
      $('.num', r).textContent = d[0];
      $('b', r).textContent = d[1];
      $('small', r).textContent = extra || '';
      $('.pick', r).onclick = async () => toast(await copyText(d[0] + ' ' + d[1]) ? 'اتنسخ ✓' : 'مش قادر أنسخ');
      return r;
    }
    function run() {
      out.innerHTML = '';
      const q = inp.value.trim();
      if (!q) { inp.focus(); return; }
      const res = deweySearch(q);
      if (!res.length) {
        out.appendChild(note('warn', 'مفيش قسم واضح للموضوع ده. جرّب كلمة تانية (مثال: «رياضيات» أو «حيوان») أو بص على الجدول كله تحت.'));
        return;
      }
      out.appendChild(note('ok', 'أقرب ' + ar(res.length) + ' قسم للموضوع «' + q + '»'));
      const rows = el('<div class="rows"></div>');
      res.forEach(x => {
        const parent = DEWEY.find(d => d[0] === x.d[0].slice(0, 1) + '00');
        rows.appendChild(row(x.d, parent && parent[0] !== x.d[0] ? 'القسم الرئيسي: ' + parent[0] + ' ' + parent[1] : ''));
      });
      out.appendChild(rows);
    }
    btn.onclick = run;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
    browseBtn.onclick = () => {
      if (!browseOut.hidden) { browseOut.hidden = true; browseBtn.textContent = 'شوف جدول الأقسام كله'; return; }
      browseOut.hidden = false;
      browseBtn.textContent = 'اقفل الجدول';
      if (browseOut.dataset.done) return;
      browseOut.dataset.done = '1';
      let lastH = '';
      DEWEY.forEach(d => {
        const h = d[0].slice(0, 1) + '00';
        if (h !== lastH) {
          lastH = h;
          const t = DEWEY.find(x => x[0] === h);
          browseOut.appendChild(el('<div class="grp">' + h + ' — ' + (t ? t[1] : '') + '</div>'));
        }
        browseOut.appendChild(row(d));
      });
    };
  }
});

/* ---------- مساعدات الرسم على كانفس ---------- */
async function readyFonts() { try { await document.fonts.ready; } catch (_) { } }
function ptCanvas(wPt, hPt, dpi) {
  const s = (dpi || 200) / 72;
  const cv = document.createElement('canvas');
  cv.width = Math.round(wPt * s);
  cv.height = Math.round(hPt * s);
  const ctx = cv.getContext('2d');
  ctx.scale(s, s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, wPt, hPt);
  ctx.textBaseline = 'alphabetic';
  return { cv, ctx, s };
}
function wrapLines(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  words.forEach(w => {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = t;
  });
  if (cur) lines.push(cur);
  return lines;
}
async function canvasToPdf(cv, wPt, hPt, name) {
  const lib = await getPdfLib();
  const doc = await lib.PDFDocument.create();
  const page = doc.addPage([wPt, hPt]);
  const png = await canvasToBlob(cv, 'image/png');
  const img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
  page.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

/* ---------- بطاقة كتاب ---------- */
tool({
  id: 'bookcard', section: 'lib', name: 'بطاقة كتاب', icon: 'card', c1: '#0f766e', c2: '#2dd4bf',
  desc: 'بطاقة فهرس جاهزة للطباعة — عنوان ومؤلف وناشر ورقم عام',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const row1 = el('<div class="grid2"></div>');
    const fTitle = inField('العنوان', '');
    const fAuthor = inField('المؤلف', '');
    row1.appendChild(fTitle.box); row1.appendChild(fAuthor.box);
    wrap.appendChild(row1);
    const row2 = el('<div class="grid2"></div>');
    const fPub = inField('الناشر', '');
    const fYear = inField('سنة النشر', '', 'number');
    row2.appendChild(fPub.box); row2.appendChild(fYear.box);
    wrap.appendChild(row2);
    const row3 = el('<div class="grid2"></div>');
    const fDewey = inField('رقم التصنيف (ديوي)', '');
    const fCut = inField('رقم المؤلف (Cutter)', '');
    row3.appendChild(fDewey.box); row3.appendChild(fCut.box);
    wrap.appendChild(row3);
    const row4 = el('<div class="grid2"></div>');
    const fAcc = inField('الرقم العام', '');
    const fPages = inField('عدد الصفحات / الحجم', '');
    row4.appendChild(fAcc.box); row4.appendChild(fPages.box);
    wrap.appendChild(row4);
    const row5 = el('<div></div>');
    const fNote = inField('ملاحظات (اختياري)', '');
    row5.appendChild(fNote.box);
    wrap.appendChild(row5);
    const row6 = el('<div class="grid2"></div>');
    const fSize = selField('مقاس البطاقة', [['12.5x7.5', '١٢٫٥ × ٧٫٥ سم (قياسي)'], ['10.5x14.8', 'A6'], ['14.8x21', 'A5']], '12.5x7.5');
    row6.appendChild(fSize.box);
    wrap.appendChild(row6);
    const btn = el('<button class="go" type="button">اعمل البطاقة</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    btn.onclick = async () => {
      out.innerHTML = '';
      if (!fTitle.inp.value.trim()) { toast('اكتب العنوان الأول'); fTitle.inp.focus(); return; }
      try {
        await readyFonts();
        const [wcm, hcm] = fSize.sel.value.split('x').map(Number);
        const wPt = wcm * 28.3465, hPt = hcm * 28.3465;
        const { cv, ctx } = ptCanvas(wPt, hPt, 220);
        const pad = 10;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, wPt, hPt);
        ctx.strokeStyle = '#c9d3e0';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(0.6, 0.6, wPt - 1.2, hPt - 1.2);
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';

        // رقم التصنيف أعلى الشمال
        ctx.textAlign = 'left';
        ctx.direction = 'ltr';
        ctx.font = '700 9px Cairo, Tahoma, Arial';
        ctx.fillStyle = '#1f3a5f';
        const callNo = [fDewey.inp.value, fCut.inp.value].filter(Boolean).join(' / ');
        if (callNo) ctx.fillText(callNo, pad, pad + 8);
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';

        let y = pad + 20;
        // المؤلف
        ctx.font = '700 9.5px Cairo, Tahoma, Arial';
        ctx.fillStyle = '#16202e';
        if (fAuthor.inp.value.trim()) {
          const al = wrapLines(ctx, fAuthor.inp.value.trim(), wPt - pad * 2);
          al.slice(0, 2).forEach(l => { ctx.fillText(l, wPt - pad, y); y += 11; });
        }
        // العنوان
        ctx.font = '700 12px Cairo, Tahoma, Arial';
        const tl = wrapLines(ctx, fTitle.inp.value.trim(), wPt - pad * 2);
        tl.slice(0, 3).forEach((l, i) => {
          ctx.fillText(l, wPt - pad, y + 4);
          if (i === 0) {
            const w = ctx.measureText(l).width;
            ctx.strokeStyle = '#16202e'; ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(wPt - pad, y + 6.5);
            ctx.lineTo(wPt - pad - w, y + 6.5);
            ctx.stroke();
          }
          y += 14;
        });
        // النشر
        ctx.font = '400 9px Cairo, Tahoma, Arial';
        ctx.fillStyle = '#3d4655';
        const pub = [fPub.inp.value.trim(), fYear.inp.value.trim()].filter(Boolean).join('، ');
        if (pub) { wrapLines(ctx, pub, wPt - pad * 2).slice(0, 2).forEach(l => { ctx.fillText(l, wPt - pad, y + 2); y += 11; }); }
        if (fPages.inp.value.trim()) { ctx.fillText(fPages.inp.value.trim(), wPt - pad, y + 2); y += 11; }
        if (fNote.inp.value.trim()) {
          ctx.fillStyle = '#5c6b7f';
          wrapLines(ctx, fNote.inp.value.trim(), wPt - pad * 2).slice(0, 2).forEach(l => { ctx.fillText(l, wPt - pad, y + 2); y += 10; });
        }
        // الرقم العام أسفل اليمين
        if (fAcc.inp.value.trim()) {
          ctx.font = '700 9px Cairo, Tahoma, Arial';
          ctx.fillStyle = '#7a5f0d';
          ctx.fillText('الرقم العام: ' + fAcc.inp.value.trim(), wPt - pad, hPt - pad + 2);
        }

        const pv = el('<div class="prev-wrap" style="margin-bottom:10px"></div>');
        cv.style.maxWidth = '100%';
        pv.appendChild(cv);
        out.appendChild(pv);

        const bar = el('<div class="mini" style="margin-bottom:8px"></div>');
        const pdfBtn = el('<button type="button" class="chipbtn is-on">نزّل PDF</button>');
        pdfBtn.onclick = async () => {
          try {
            const blob = await canvasToPdf(cv, wPt, hPt);
            dl(blob, 'بطاقة-' + baseName(fTitle.inp.value) + '.pdf');
          } catch (e) { toast('مش قادر أعمل PDF'); }
        };
        const printBtn = el('<button type="button" class="chipbtn">اطبع</button>');
        printBtn.onclick = () => {
          let area = $('#printArea');
          if (!area) {
            area = el('<div class="print-area" id="printArea"></div>');
            document.body.appendChild(area);
          }
          area.innerHTML = '';
          const im = document.createElement('img');
          im.src = cv.toDataURL('image/png');
          im.style.width = wcm + 'cm';
          area.appendChild(im);
          window.print();
        };
        bar.appendChild(pdfBtn); bar.appendChild(printBtn);
        out.appendChild(bar);
        out.appendChild(note('ok', 'البطاقة جاهزة — نزّلها PDF أو اطبعها على ورق مقوى.'));
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
      }
    };
  }
});

/* ---------- ملصق كعب الكتاب ---------- */
tool({
  id: 'spinelabel', section: 'lib', name: 'ملصق كعب كتاب', icon: 'label', c1: '#b45309', c2: '#f59e0b',
  desc: 'ملصقات أرقام الكتب للكعب — ورقة A4 مليانة ملصقات جاهزة للزق',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const row1 = el('<div class="grid2"></div>');
    const fDewey = inField('رقم التصنيف (ديوي)', '');
    const fCut = inField('رقم المؤلف (Cutter)', '');
    row1.appendChild(fDewey.box); row1.appendChild(fCut.box);
    wrap.appendChild(row1);
    const row2 = el('<div class="grid2"></div>');
    const fAcc = inField('الرقم العام', '');
    const fCopies = inField('عدد النسخ (ملصقات)', '1', 'number');
    row2.appendChild(fAcc.box); row2.appendChild(fCopies.box);
    wrap.appendChild(row2);
    const row3 = el('<div class="grid2"></div>');
    const fSize = selField('مقاس الملصق', [['3.5x2.5', '٣٫٥ × ٢٫٥ سم'], ['4.5x3', '٤٫٥ × ٣ سم'], ['5.5x4', '٥٫٥ × ٤ سم']], '3.5x2.5');
    const fBook = inField('اسم الكتاب (اختياري)', '');
    row3.appendChild(fSize.box); row3.appendChild(fBook.box);
    wrap.appendChild(row3);
    const btn = el('<button class="go" type="button">اعمل ورقة الملصقات</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    btn.onclick = async () => {
      out.innerHTML = '';
      if (!fDewey.inp.value.trim() && !fAcc.inp.value.trim()) { toast('اكتب رقم التصنيف أو الرقم العام'); return; }
      try {
        await readyFonts();
        const A4w = 595.28, A4h = 841.89;
        const [lw, lh] = fSize.sel.value.split('x').map(Number);
        const lwPt = lw * 28.3465, lhPt = lh * 28.3465;
        const gap = 4, margin = 28;
        const cols = Math.max(1, Math.floor((A4w - margin * 2 + gap) / (lwPt + gap)));
        const rowsN = Math.max(1, Math.floor((A4h - margin * 2 + gap) / (lhPt + gap)));
        const perPage = cols * rowsN;
        const count = Math.max(1, Math.min(200, +fCopies.inp.value || 1));
        const pages = Math.ceil(count / perPage);
        const canvases = [];
        for (let p = 0; p < pages; p++) {
          const { cv, ctx } = ptCanvas(A4w, A4h, 200);
          for (let i = 0; i < perPage; i++) {
            const idx = p * perPage + i;
            if (idx >= count) break;
            const col = i % cols, row = Math.floor(i / cols);
            const x = margin + col * (lwPt + gap);
            const y = margin + row * (lhPt + gap);
            ctx.strokeStyle = '#d5dde7';
            ctx.lineWidth = 0.5;
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(x, y, lwPt, lhPt);
            ctx.setLineDash([]);
            ctx.textAlign = 'center';
            ctx.direction = 'ltr';
            let cy = y + lhPt * 0.34;
            ctx.fillStyle = '#14283f';
            ctx.font = '700 ' + Math.round(lhPt * 0.30) + 'px Cairo, Tahoma, Arial';
            const top = fDewey.inp.value.trim() || fAcc.inp.value.trim();
            ctx.fillText(top, x + lwPt / 2, cy);
            if (fDewey.inp.value.trim() && fCut.inp.value.trim()) {
              cy += lhPt * 0.28;
              ctx.font = '700 ' + Math.round(lhPt * 0.22) + 'px Cairo, Tahoma, Arial';
              ctx.fillStyle = '#3d4655';
              ctx.fillText(fCut.inp.value.trim(), x + lwPt / 2, cy);
            }
            if (fAcc.inp.value.trim() && fDewey.inp.value.trim()) {
              cy += lhPt * 0.22;
              ctx.font = '400 ' + Math.round(lhPt * 0.17) + 'px Cairo, Tahoma, Arial';
              ctx.fillStyle = '#5c6b7f';
              ctx.fillText('ع ' + fAcc.inp.value.trim(), x + lwPt / 2, cy);
            }
            if (fBook.inp.value.trim()) {
              ctx.textAlign = 'right';
              ctx.direction = 'rtl';
              ctx.font = '400 ' + Math.round(lhPt * 0.11) + 'px Cairo, Tahoma, Arial';
              ctx.fillStyle = '#8b9aad';
              ctx.fillText(fBook.inp.value.trim().slice(0, 28), x + lwPt - 3, y + lhPt - 3);
            }
          }
          canvases.push(cv);
        }
        out.appendChild(note('ok', ar(count) + ' ملصق في ' + ar(pages) + ' ورقة A4 — ' + ar(cols) + '×' + ar(rowsN) + ' في الورقة'));
        const pv = el('<div class="prev-wrap" style="margin-bottom:10px"></div>');
        canvases[0].style.maxWidth = '100%';
        pv.appendChild(canvases[0]);
        out.appendChild(pv);
        const bar = el('<div class="mini" style="margin-bottom:8px"></div>');
        const pdfBtn = el('<button type="button" class="chipbtn is-on">نزّل PDF</button>');
        pdfBtn.onclick = async () => {
          try {
            const lib = await getPdfLib();
            const doc = await lib.PDFDocument.create();
            for (const cv of canvases) {
              const page = doc.addPage([A4w, A4h]);
              const png = await canvasToBlob(cv, 'image/png');
              const img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
              page.drawImage(img, { x: 0, y: 0, width: A4w, height: A4h });
            }
            const bytes = await doc.save();
            dl(new Blob([bytes], { type: 'application/pdf' }), 'ملصقات-كعب.pdf');
          } catch (e) { toast('مش قادر أعمل PDF'); }
        };
        const printBtn = el('<button type="button" class="chipbtn">اطبع</button>');
        printBtn.onclick = () => {
          let area = $('#printArea');
          if (!area) { area = el('<div class="print-area" id="printArea"></div>'); document.body.appendChild(area); }
          area.innerHTML = '';
          canvases.forEach(cv => {
            const im = document.createElement('img');
            im.src = cv.toDataURL('image/png');
            im.style.width = '100%';
            area.appendChild(im);
          });
          window.print();
        };
        bar.appendChild(pdfBtn); bar.appendChild(printBtn);
        out.appendChild(bar);
        out.appendChild(el('<p class="hint">اطبع على ورق ملصقات لاصق مقاس A4، واقطع على الخطوط المنقطة.</p>'));
      } catch (err) {
        out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message));
      }
    };
  }
});
