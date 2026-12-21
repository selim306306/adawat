/* أدوات — قسم QR: واي فاي وجهة اتصال وقراءة باركود */

/* ---------- توليد QR ---------- */
async function qrBlob(text, size, dark) {
  await loadScript('qrcode.min.js');
  const box = el('<div style="position:absolute;left:-9999px;top:0"></div>');
  document.body.appendChild(box);
  new QRCode(box, { text, width: size, height: size, colorDark: dark || '#14283f', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  await new Promise(r => setTimeout(r, 60));
  const cv = box.querySelector('canvas');
  let blob;
  if (cv) blob = await canvasToBlob(cv, 'image/png');
  else {
    const im = box.querySelector('img');
    if (!im) { box.remove(); throw new Error('مش قادر أرسم الباركود'); }
    blob = await (await fetch(im.src)).blob();
  }
  box.remove();
  return blob;
}
function showQr(out, blob, name) {
  out.innerHTML = '';
  const prev = el('<div class="qr-preview" style="margin-bottom:10px"></div>');
  const im = document.createElement('img');
  im.src = URL.createObjectURL(blob);
  prev.appendChild(im);
  out.appendChild(prev);
  const item = resItem(name || 'QR.png', fmtBytes(blob.size));
  addDl(item, blob, (name || 'QR') + '.png', 'نزّل PNG');
  out.appendChild(item);
}

/* ---------- واي فاي وجهة اتصال ---------- */
tool({
  id: 'qrspecial', section: 'qr', group: 'توليد', name: 'QR جاهز', icon: 'vcard', c1: '#0e7490', c2: '#22d3ee',
  desc: 'واي فاي، جهة اتصال، تليفون، إيميل — باركود جاهز للمشاركة',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs">' +
      '<button class="tab is-on" type="button" data-t="wifi">واي فاي</button>' +
      '<button class="tab" type="button" data-t="vcard">جهة اتصال</button>' +
      '<button class="tab" type="button" data-t="tel">تليفون</button>' +
      '<button class="tab" type="button" data-t="mail">إيميل</button>' +
      '<button class="tab" type="button" data-t="sms">رسالة</button>' +
      '</div>');
    wrap.appendChild(tabs);
    const panes = {};
    const mk = (k, nodes) => {
      const p = el('<div class="stack"' + (k === 'wifi' ? '' : ' hidden') + '></div>');
      nodes.forEach(n => p.appendChild(n));
      panes[k] = p;
      wrap.appendChild(p);
      return p;
    };
    const wSsid = inField('اسم الشبكة (SSID)', '');
    const wPass = inField('كلمة السر', '');
    const wEnc = selField('نوع الحماية', [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'شبكة مفتوحة']], 'WPA');
    mk('wifi', [wSsid.box, wPass.box, wEnc.box]);

    const vName = inField('الاسم', '');
    const vPhone = inField('التليفون', '');
    const vMail = inField('الإيميل', '');
    const vOrg = inField('جهة العمل / المدرسة', '');
    const vTitle = inField('الوظيفة', '');
    const vUrl = inField('الموقع', '');
    mk('vcard', [vName.box, vPhone.box, vMail.box, vOrg.box, vTitle.box, vUrl.box]);

    const tNum = inField('رقم التليفون', '');
    mk('tel', [tNum.box]);

    const mTo = inField('إيميل المستلم', '');
    const mSub = inField('الموضوع', '');
    const mBody = inField('نص الرسالة', '');
    mk('mail', [mTo.box, mSub.box, mBody.box]);

    const sNum = inField('رقم الموبايل', '');
    const sMsg = inField('نص الرسالة', '');
    mk('sms', [sNum.box, sMsg.box]);

    const row = el('<div class="grid2"></div>');
    const size = selField('المقاس', [['256', '256 px'], ['512', '512 px'], ['1024', '1024 px']], '512');
    row.appendChild(size.box);
    wrap.appendChild(row);
    const btn = el('<button class="go" type="button">اعمل الباركود</button>');
    wrap.appendChild(btn);
    const out = el('<div class="result"></div>');
    wrap.appendChild(out);
    body.appendChild(wrap);

    let mode = 'wifi';
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      mode = b.dataset.t;
      Object.keys(panes).forEach(k => { panes[k].hidden = k !== mode; });
      out.innerHTML = '';
    });
    const escQr = s => String(s || '').replace(/([\\;,:"])/g, '\\$1');

    btn.onclick = async () => {
      let text = '', name = 'QR';
      if (mode === 'wifi') {
        if (!wSsid.inp.value.trim()) { toast('اكتب اسم الشبكة'); return; }
        text = 'WIFI:T:' + wEnc.sel.value + ';S:' + escQr(wSsid.inp.value.trim()) + ';' +
          (wEnc.sel.value === 'nopass' ? '' : 'P:' + escQr(wPass.inp.value) + ';') + ';';
        name = 'واي-فاي-' + safeName(wSsid.inp.value.trim());
      } else if (mode === 'vcard') {
        if (!vName.inp.value.trim() && !vPhone.inp.value.trim()) { toast('اكتب اسم أو رقم'); return; }
        text = 'BEGIN:VCARD\nVERSION:3.0\nN:' + vName.inp.value.trim() + '\nFN:' + vName.inp.value.trim() + '\n' +
          (vOrg.inp.value.trim() ? 'ORG:' + vOrg.inp.value.trim() + '\n' : '') +
          (vTitle.inp.value.trim() ? 'TITLE:' + vTitle.inp.value.trim() + '\n' : '') +
          (vPhone.inp.value.trim() ? 'TEL;TYPE=CELL:' + vPhone.inp.value.trim() + '\n' : '') +
          (vMail.inp.value.trim() ? 'EMAIL:' + vMail.inp.value.trim() + '\n' : '') +
          (vUrl.inp.value.trim() ? 'URL:' + vUrl.inp.value.trim() + '\n' : '') + 'END:VCARD';
        name = 'جهة-اتصال-' + safeName(vName.inp.value.trim() || 'QR');
      } else if (mode === 'tel') {
        if (!tNum.inp.value.trim()) { toast('اكتب الرقم'); return; }
        text = 'tel:' + tNum.inp.value.replace(/\s/g, '');
        name = 'تليفون-' + safeName(tNum.inp.value);
      } else if (mode === 'mail') {
        if (!mTo.inp.value.trim()) { toast('اكتب إيميل المستلم'); return; }
        const q = [];
        if (mSub.inp.value.trim()) q.push('subject=' + encodeURIComponent(mSub.inp.value.trim()));
        if (mBody.inp.value.trim()) q.push('body=' + encodeURIComponent(mBody.inp.value.trim()));
        text = 'mailto:' + mTo.inp.value.trim() + (q.length ? '?' + q.join('&') : '');
        name = 'ايميل-QR';
      } else {
        if (!sNum.inp.value.trim()) { toast('اكتب الرقم'); return; }
        text = 'SMSTO:' + sNum.inp.value.replace(/\s/g, '') + ':' + sMsg.inp.value.trim();
        name = 'رسالة-QR';
      }
      try {
        const blob = await qrBlob(text, +size.sel.value);
        showQr(out, blob, name);
        out.appendChild(el('<p class="hint" style="margin-top:6px">جرّبه بكاميرا الموبايل قبل ما تطبعه — بعض الكاميرات القديمة مش بتقرا الواي فاي.</p>'));
      } catch (err) { out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message)); }
    };
  }
});

/* ---------- قراءة QR ---------- */
tool({
  id: 'qrscan', section: 'qr', group: 'قراءة', name: 'اقرا باركود', icon: 'scan', c1: '#b45309', c2: '#f59e0b',
  desc: 'صوّر باركود أو حمّل صورته — يطلعلك اللي جواه على طول',
  render(body) {
    const wrap = el('<div class="stack"></div>');
    const tabs = el('<div class="tabs"><button class="tab is-on" type="button" data-t="img">من صورة</button><button class="tab" type="button" data-t="cam">بالكاميرا</button></div>');
    wrap.appendChild(tabs);
    const pi = el('<div class="stack"></div>');
    const pc = el('<div class="stack" hidden></div>');
    wrap.appendChild(pi); wrap.appendChild(pc);
    body.appendChild(wrap);
    $$('.tab', tabs).forEach(b => b.onclick = () => {
      $$('.tab', tabs).forEach(x => x.classList.toggle('is-on', x === b));
      pi.hidden = b.dataset.t !== 'img';
      pc.hidden = b.dataset.t !== 'cam';
      if (b.dataset.t !== 'cam') stopCam();
    });

    const out = el('<div class="result"></div>');

    /* من صورة */
    const drop = el('<label class="drop" for="qs-in"><span class="drop-ic">📷</span><span class="drop-t">اختار صورة الباركود</span><span class="drop-d">png / jpg — من الشاشة أو من ورقة</span><input id="qs-in" type="file" accept="image/*" hidden></label>');
    pi.appendChild(drop);
    pi.appendChild(out);
    $('#qs-in', drop).addEventListener('change', async e => {
      const f = (e.target.files || [])[0];
      e.target.value = '';
      if (!f) return;
      out.innerHTML = '';
      try {
        await loadScript('jsqr.js');
        if (!window.jsQR) throw new Error('مش قادر أنزّل محرك القراءة');
        const { img, url } = await loadImageFrom(f);
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        const data = ctx.getImageData(0, 0, cv.width, cv.height);
        const code = window.jsQR(data.data, data.width, data.height);
        if (!code) { out.appendChild(note('bad', 'مفيش باركود واضح في الصورة — جرّب صورة أوضح أو اقرا بالكاميرا')); return; }
        showScan(out, code.data);
      } catch (err) { out.appendChild(note('bad', 'حصلت مشكلة: ' + err.message)); }
    });

    /* بالكاميرا */
    pc.appendChild(note('warn', 'الكاميرا اتكتبت واتجربت على ديسكتوب بس — محتاجة تجربة على موبايل حقيقي. القراءة من صورة شغالة ومتجربة.'));
    const camBtn = el('<button class="go" type="button">افتح الكاميرا</button>');
    pc.appendChild(camBtn);
    const stopBtn = el('<button class="btn" type="button" style="margin-top:8px;width:100%" hidden>اقفل الكاميرا</button>');
    pc.appendChild(stopBtn);
    const camWrap = el('<div class="cam-wrap" hidden><video playsinline muted></video></div>');
    pc.appendChild(camWrap);
    pc.appendChild(out);
    let stream = null, raf = null;
    function stopCam() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null;
      camWrap.hidden = true;
      stopBtn.hidden = true;
      camBtn.hidden = false;
    }
    stopBtn.onclick = stopCam;
    camBtn.onclick = async () => {
      out.innerHTML = '';
      try {
        await loadScript('jsqr.js');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        camWrap.hidden = false;
        camBtn.hidden = true;
        stopBtn.hidden = false;
        const v = $('video', camWrap);
        v.srcObject = stream;
        await v.play();
        const cv = document.createElement('canvas');
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const tick = () => {
          if (!stream) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            cv.width = v.videoWidth; cv.height = v.videoHeight;
            ctx.drawImage(v, 0, 0, cv.width, cv.height);
            const d = ctx.getImageData(0, 0, cv.width, cv.height);
            const code = window.jsQR(d.data, d.width, d.height);
            if (code) {
              stopCam();
              showScan(out, code.data);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (err) {
        out.appendChild(note('bad', 'مش قادر أفتح الكاميرا: ' + (err.message || '') + ' — جرّب تصوّر الباركود وتختار الصورة بدل الكاميرا'));
      }
    };

    function showScan(out, text) {
      out.innerHTML = '';
      out.appendChild(note('ok', 'الباركود اتقرا ✓'));
      const ta = el('<textarea class="txt-out" readonly dir="auto" style="min-height:90px"></textarea>');
      ta.value = text;
      out.appendChild(ta);
      const bar = el('<div class="mini" style="margin-top:8px"></div>');
      const cp = el('<button type="button">انسخ</button>');
      cp.onclick = async () => toast(await copyText(text) ? 'اتنسخ ✓' : 'مش قادر أنسخ');
      bar.appendChild(cp);
      if (/^https?:\/\//i.test(text)) {
        const op = el('<a class="chipbtn" target="_blank" rel="noopener">افتح اللينك</a>');
        op.href = text;
        bar.appendChild(op);
      }
      if (/^(WIFI|BEGIN:VCARD|tel:|mailto:|SMSTO)/i.test(text)) {
        bar.appendChild(el('<span class="hint" style="margin:0">باركود جاهز للاستخدام — لو واي فاي أو جهة اتصال، الفون بيعرضه لوحده</span>'));
      }
      out.appendChild(bar);
    }
  }
});
