/* ---------- Public student ID: a link signed by the relay that changes every 30 seconds ---------- */
const ID_SHARE = [['photo', 'ფოტო'], ['id', 'სტუდენტის ID'], ['program', 'პროგრამა'], ['year', 'კურსი'], ['gpa', 'GPA'], ['email', 'ელფოსტა']];
let idTok = { win: -1, url: '', busy: false, fail: false }, thumbCache = { src: '', bytes: null };
/* The ID photo travels inside the QR. A 56px grayscale JPEG is encoded here with fixed tables,
   so only the compressed scan (about 250 bytes) is sent; id.html adds the same fixed header back. */
const FACE = 56, FACE_HEAD = '_9j_4AAQSkZJRgABAQAAAQABAAD_2wBDAAsICAoIBwsKCQoNDAsNERwSEQ8PESIZGhQcKSQrKigkJyctMkA3LTA9MCcnOEw5PUNFSElIKzZPVU5GVEBHSEX_wAALCAA4ADgBAREA_8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL_8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4-Tl5ufo6erx8vP09fb3-Pn6_9oACAEBAAA_AA';
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
let jpegT;
function faceTables() {
  if (jpegT) return jpegT;
  const h = unb64u(FACE_HEAD), t = { huff: [] };
  for (let i = 2; i < h.length;) {
    const m = h[i + 1], len = h[i + 2] << 8 | h[i + 3], seg = h.subarray(i + 4, i + 2 + len);
    if (m === 0xdb) t.q = seg.slice(1, 65);
    if (m === 0xc4) {
      const codes = {}, bits = seg.subarray(1, 17); let code = 0, k = 17;
      bits.forEach((n, l) => { for (let j = 0; j < n; j++) codes[seg[k++]] = [code++, l + 1]; code <<= 1; });
      t.huff[seg[0] >> 4] = codes;
    }
    i += 2 + len;
  }
  const cos = [...Array(64)].map((_, i) => Math.cos((2 * (i & 7) + 1) * (i >> 3) * Math.PI / 16));
  return jpegT = { ...t, cos };
}
function faceScan(px) {
  const { q, huff: [dc, ac], cos } = faceTables(), out = [];
  let acc = 0, n = 0, prev = 0;
  const put = (v, len) => { for (let i = len - 1; i >= 0; i--) { acc = acc << 1 | (v >> i & 1); if (++n === 8) { out.push(acc); if (acc === 255) out.push(0); acc = n = 0; } } };
  const cat = v => { const a = Math.abs(v); return a ? 32 - Math.clz32(a) : 0; };
  const val = (v, s) => v < 0 ? (v - 1) & ((1 << s) - 1) : v;
  const blk = new Float64Array(64), co = new Float64Array(64);
  for (let by = 0; by < FACE; by += 8) for (let bx = 0; bx < FACE; bx += 8) {
    for (let i = 0; i < 64; i++) blk[i] = px[(by + (i >> 3)) * FACE + bx + (i & 7)] - 128;
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
      let sum = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sum += blk[y * 8 + x] * cos[u * 8 + x] * cos[v * 8 + y];
      co[v * 8 + u] = sum / 4 * (u ? 1 : Math.SQRT1_2) * (v ? 1 : Math.SQRT1_2);
    }
    const z = ZZ.map((p, k) => Math.round(co[p] / q[k]));
    const d = z[0] - prev, s = cat(d); prev = z[0];
    put(...dc[s]); put(val(d, s), s);
    let run = 0;
    for (let k = 1; k < 64; k++) {
      if (!z[k]) { run++; continue; }
      while (run > 15) { put(...ac[0xf0]); run -= 16; }
      const sz = cat(z[k]); put(...ac[run << 4 | sz]); put(val(z[k], sz), sz); run = 0;
    }
    if (run) put(...ac[0]);
  }
  if (n) put((1 << (8 - n)) - 1, 8 - n);
  return new Uint8Array(out);
}
async function photoThumb(src) {
  if (thumbCache.src === src) return thumbCache.bytes;
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), m = Math.min(img.width, img.height);
  cv.width = cv.height = FACE; g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, FACE, FACE);
  const d = g.getImageData(0, 0, FACE, FACE).data, px = new Uint8Array(FACE * FACE);
  for (let i = 0; i < px.length; i++) px[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114;
  thumbCache = { src, bytes: faceScan(px) }; return thumbCache.bytes;
}
/* The relay signs the next 10 minutes of codes at once and refills when under 4 minutes are left,
   so the QR keeps changing offline. The student chooses what to show; identity and times come from the relay. */
const ID_REFILL = 8; // windows of ID_STEP
async function idToken() {
  const win = Math.floor(Date.now() / ID_STEP);
  if (idTok.win === win || idTok.busy) return idTok.url;
  idTok.busy = true;
  let url = '';
  try {
    const sh = S.idShare, req = { id: !!sh.id, program: !!sh.program, year: !!sh.year };
    if (sh.gpa) req.gpa = gpa().toFixed(2); if (sh.email && S.contact.email) req.email = S.contact.email;
    let extra = '';
    if (sh.photo && S.cv.photo) { const bytes = await photoThumb(S.cv.photo); req.h = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 12)); extra = b64u(bytes); }
    const key = JSON.stringify(req);
    if (S.idBatch?.key !== key || !S.idBatch.tokens[win + ID_REFILL]) {
      try { S.idBatch = { key, tokens: Object.fromEntries((await relay('/sign/id', req)).tokens) }; save(); }
      catch { /* offline: the codes already signed keep working */ }
    }
    const tok = S.idBatch?.key === key && S.idBatch.tokens[win];
    if (tok) url = `${PUBLIC_BASE}id.html#${tok}${extra ? `.${extra}` : ''}`;
  } catch { /* photo or digest failed: no code this window */ }
  idTok = { win, url, busy: false, fail: !url };
  return url;
}
/* a code, a loading state, or a short message with a retry: never an empty white box. `zoom` makes the code open the big sheet. */
function idQr(zoom) {
  if (idTok.url) { const svg = qrSvg(idTok.url, 'L'); return zoom ? `<button class="qr-btn" data-a="idBig" aria-label="QR-კოდის გადიდება">${svg}</button>` : svg; }
  if (idTok.fail) return '<div class="qr-fail" role="alert"><b>კოდი ვერ ჩაიტვირთა</b><small>შეამოწმე ინტერნეტი და სცადე თავიდან.</small><button class="btn sm" data-a="idRetry">თავიდან ცდა</button></div>';
  return '<div class="qr-wait" role="status" aria-label="კოდი იტვირთება"><small>კოდი იტვირთება</small></div>';
}
/* before the first attempt the code is on its way; after it, no code means no signed batch yet */
const rotNote = () => idTok.fail ? 'კოდს ინტერნეტი სჭირდება' : `კოდი განახლდება ${leftIn(ID_STEP)} წმ-ში`;
function paintId() {
  document.querySelectorAll('[data-idqr]').forEach(q => { q.innerHTML = idQr(!!q.dataset.zoom); });
  document.querySelectorAll('[data-rot] > small').forEach(t => { t.textContent = rotNote(); });
  document.querySelectorAll('[data-idlink]').forEach(a => { a.href = idTok.url || '#'; });
}
function tickRot() {
  const els = document.querySelectorAll('[data-rot]'); if (!els.length) return;
  const win = Math.floor(Date.now() / ID_STEP);
  if (idTok.win !== win) idToken().then(paintId);
  els.forEach(el => {
    const t = el.querySelector(':scope > small'); if (t) t.textContent = rotNote();
    const b = el.querySelector('.rot-bar i'); if (b) b.style.width = `${leftIn(ID_STEP) / (ID_STEP / 1000) * 100}%`;
  });
}
/* forget the current window and fetch again, showing the loading state meanwhile */
function idReload() {
  idTok = { win: -1, url: '', busy: false, fail: false }; paintId();
  return idToken().then(paintId);
}
const rotBox = () => `<div class="rot" data-rot="id"><div class="qr" data-idqr data-zoom="1">${idQr(true)}</div><div class="rot-bar"><i style="width:${leftIn(ID_STEP) / (ID_STEP / 1000) * 100}%"></i></div><small>${rotNote()}</small></div>`;

/* ---------- Student ID pass for Apple Wallet and Google Wallet ---------- */
const WALLETS = { apple: 'Apple Wallet', google: 'Google Wallet' };
const myWallet = () => /Android/i.test(navigator.userAgent) ? 'google' : 'apple';
const passIn = () => Object.keys(WALLETS).filter(k => S.passes[k]);
const passCard = () => `<div class="pass"><div class="pass-top"><span class="pass-mk" aria-hidden="true">${esc(CONFIG.uniShort)}</span><span class="grow"><b>${esc(CONFIG.uni)}</b><small>სტუდენტის ბარათი</small></span><span class="pass-term"><small>ვადა</small><b>09.2027</b></span></div>
  <div class="pass-mid"><span class="grow"><small>სტუდენტი</small><b class="pass-name">${esc(ME.name)}</b></span><span class="avatar">${esc(initials(ME.name))}</span></div>
  <div class="pass-fields"><span><small>ფაკულტეტი</small><b>${esc(CONFIG.faculty)}</b></span><span><small>კურსი</small><b>${esc(ME.year)}</b></span></div>
  <div class="pass-qr"><div class="qr" data-idqr>${idQr()}</div><small>${esc(ME.id)}</small></div></div>`;
function walletRow() {
  const inn = passIn(), first = myWallet(), order = [first, ...Object.keys(WALLETS).filter(k => k !== first)];
  if (inn.length) return `<button class="item wallet-on" data-a="passView" data-v="${inn[0]}"><span class="ok-ic">${IC.check}</span><span class="grow"><span class="t">დამატებულია ${inn.map(k => WALLETS[k]).join('-ში და ')}-ში</span><small>ბარათი ჩანს ჩაკეტილ ეკრანზე, ინტერნეტის გარეშეც</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  return `<div class="wallet-card"><span class="grow"><b>დაამატე ბარათი Wallet-ში</b><small>გამოჩნდება ჩაკეტილ ეკრანზე და იმუშავებს ინტერნეტის გარეშეც</small></span><div class="wallet-add">${order.map(k => `<button class="btn ${k === first ? '' : 'line'} wallet-btn" data-a="passAdd" data-v="${k}">${IC.plus}<span>${WALLETS[k]}</span></button>`).join('')}</div></div>`;
}
function lockScreen(k) {
  const d = new Date(), n = nextClass(), c = n && n.k === 0 && n.s;
  return `<div class="lock" aria-label="ჩაკეტილი ეკრანის მაგალითი"><small>${WD[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}</small><b class="lock-time">${fmtTime(d)}</b>
  <div class="lock-note"><span class="pass-mk sm" aria-hidden="true">${esc(CONFIG.uniShort)}</span><span class="grow"><b>${esc(CONFIG.uni)}</b><small>${c ? `შემდეგი ლექცია ${c.start}-ზე, ${esc(COURSES[c.c].name)}, აუდ. ${esc(roomOf(c))}` : 'სტუდენტის ბარათი მზადაა'}</small></span></div>
  <small class="lock-hint">${k === 'apple' ? 'შესასვლელთან მიიტანე ტელეფონი, ბარათი თავად გაიხსნება' : 'ბარათი ჩნდება კამპუსთან მიახლოებისას'}</small></div>`;
}

Object.assign(A, {
  passAdd: el => {
    const k = el.dataset.v;
    openSheet(`<div class="pass-bar"><button class="link-btn" data-a="closeSheet">გაუქმება</button><b>${WALLETS[k]}</b><button class="link-btn strong" data-a="passConfirm" data-v="${k}">დამატება</button></div>
    ${passCard()}<p class="note center">კოდი თავად ახლდება, ბარათი მუშაობს ინტერნეტის გარეშე და ჩანს ჩაკეტილ ეკრანზე.</p>`);
  },
  passConfirm: el => {
    const k = el.dataset.v; S.passes[k] = Date.now(); save(); render(); buzz();
    openSheet(`<h3>ბარათი ${WALLETS[k]}-შია</h3><p class="muted">ასე გამოჩნდება ჩაკეტილ ეკრანზე, აპის გახსნა აღარ დაგჭირდება.</p>${lockScreen(k)}<button class="btn block" data-a="closeSheet">მზადაა</button>`);
  },
  passView: el => {
    const k = el.dataset.v, other = Object.keys(WALLETS).find(x => x !== k && !S.passes[x]);
    openSheet(`<h3>${WALLETS[k]}</h3><p class="muted">დამატებულია ${fmtDate(S.passes[k])}. ბარათი ავტომატურად განახლდება, თუ სტატუსი ან კურსი შეიცვლება.</p>${lockScreen(k)}
    <div class="stack">${other ? `<button class="btn line block" data-a="passAdd" data-v="${other}">${WALLETS[other]}-შიც დამატება</button>` : ''}<button class="btn line block danger" data-a="passRemove" data-v="${k}">${WALLETS[k]}-იდან წაშლა</button></div>`);
  },
  passRemove: el => { delete S.passes[el.dataset.v]; save(); closeSheet(); render(); toast('ბარათი წაიშალა Wallet-იდან'); },
  idShare: el => { S.idShare[el.dataset.v] = !S.idShare[el.dataset.v]; save(); idReload().then(render); },
  idRetry: () => { idReload(); },
  idBig: () => openSheet(`<h3>სტუდენტის ბარათი</h3><p class="muted">აჩვენე სკანერს ან ნებისმიერ ტელეფონს. კამერა გახსნის ბარათის შემოწმების გვერდს.</p><div class="rot big-rot" data-rot="id"><div class="qr" data-idqr>${idQr()}</div><div class="rot-bar"><i style="width:${leftIn(ID_STEP) / (ID_STEP / 1000) * 100}%"></i></div><small>კოდი განახლდება <span class="rot-left">${leftIn(ID_STEP)} წმ</span>-ში</small></div><button class="btn block" data-a="closeSheet">დახურვა</button>`),
});
