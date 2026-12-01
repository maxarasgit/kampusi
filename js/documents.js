/* Documents: certificates, applications, the document wallet and verified share links. */
function vCertNew() {
  return backBar('ცნობის მიღება') + `<form data-f="cert" class="card"><label for="ct">ცნობის ტიპი</label><select id="ct" name="type">${CERT_TYPES.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select>
  <label for="cp">სად წარადგენ</label><select id="cp" name="purpose">${PURPOSES.map(p => `<option>${esc(p)}</option>`).join('')}</select>
  <label for="cl">ენა</label><select id="cl" name="lang"><option>ქართული</option><option>ინგლისური</option></select>
  <button class="btn block">მიღება</button></form>`;
}
function vCert(id) {
  const c = S.certs.find(x => x.id === id); if (!c) return backBar('ცნობა');
  return backBar(c.typeName) + `<div class="row between"><small>${esc(c.purpose)}</small>${statusPill(c.status)}</div>
  ${c.status === 'ready' ? `<canvas id="certCanvas" class="doc" width="1240" height="1754" aria-label="ცნობის გადახედვა"></canvas>${c.tok ? `<a class="card link verify-link" href="${certUrl(c)}" target="_blank" rel="noopener"><span class="ok-ic">${IC.check}</span><span class="grow"><b>ციფრულად ხელმოწერილი</b><small>QR-ს ნებისმიერი ტელეფონი ამოწმებს, აპის გარეშე. ნახე შემოწმების გვერდი</small></span><span class="chev" aria-hidden="true">›</span></a>` : ''}<div class="grid2"><button class="btn" data-a="certPdf" data-id="${c.id}">PDF-ად შენახვა</button><button class="btn ghost" data-a="shareSheet" data-k="cert:${c.id}">${IC.share}გაზიარება</button></div>` : `<div class="card empty">${typing()}<p>ცნობა მზადდება. მზად რომ იქნება, შეგატყობინებთ.</p></div>`}`;
}
function vAppNew(preset) {
  return backBar('ახალი განცხადება') + `<form data-f="app" class="card"><label for="at">ტიპი</label><select id="at" name="type">${APP_TYPES.map(t => `<option ${t === preset ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
  <label for="ac">საგანი</label><select id="ac" name="course"><option value="">არ ეხება საგანს</option>${Object.entries(COURSES).map(([k, c]) => `<option value="${k}">${esc(c.name)}</option>`).join('')}</select>
  <label for="ax">დასაბუთება</label><textarea id="ax" name="text" required placeholder="მოკლედ აღწერე მიზეზი"></textarea>
  <label>დოკუმენტი</label><label class="file">${IC.clip}<span>ფაილის მიმაგრება</span><input type="file" name="file" accept="image/*,.pdf" data-a="pickFile" hidden></label>
  <button class="btn block">გაგზავნა</button></form>`;
}
function vApp(id) {
  const a = S.apps.find(x => x.id === id); if (!a) return backBar('განცხადება');
  const order = ['sent', 'review', a.status === 'rejected' ? 'rejected' : 'approved'], idx = order.indexOf(a.status);
  const label = { sent: 'გაგზავნილია', review: 'განხილვაში', approved: 'დადასტურდა', rejected: 'უარყოფილია' };
  return backBar(a.type) + `<div class="card">${a.course ? `<small>${esc(COURSES[a.course].name)}</small>` : ''}<p>${nl(a.text)}</p>${a.file ? `<small>${IC.clip.replace('<svg', '<svg width="14" height="14"')} ${esc(a.file)}</small>` : ''}
  <ul class="steps">${order.map((k, i) => `<li class="${i < idx || (i === idx && k === 'approved') ? 'done' : i === idx ? (k === 'rejected' ? 'fail' : 'now') : ''}">${label[k]}</li>`).join('')}</ul>${a.note ? `<div class="notice neutral">${esc(a.note)}</div>` : ''}</div>
  <button class="btn ghost block" data-a="open" data-v="chat">კითხვა მენეჯერთან</button>`;
}

/* ---------- Certificate: canvas to PDF ---------- */
function wrapText(ctx, text, x, y, maxW, lh) {
  let line = '';
  for (const word of text.split(' ')) { const test = line ? line + ' ' + word : word; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = word; y += lh; } else line = test; }
  if (line) ctx.fillText(line, x, y); return y + lh;
}
/* the relay signs a certificate once, on issue; offline, it is signed the next time it opens and shows its number until then */
const certSigning = new Set();
async function certToken(c) {
  if (c.tok || certSigning.has(c.id)) return;
  certSigning.add(c.id);
  const u = PURPOSES.indexOf(c.purpose);
  try { c.tok = (await relay('/sign/cert', { i: c.code, t: CERT_TYPES.findIndex(t => t.id === c.type), u, ...(u < 0 ? { ut: c.purpose } : {}), l: c.lang === 'ინგლისური' ? 1 : 0 })).tok; save(); render(); }
  catch { /* offline or refused: stays unsigned for now */ }
  certSigning.delete(c.id);
}
const certUrl = c => c.tok ? `${PUBLIC_BASE}verify.html#${c.tok}` : '';
async function drawCert(id) {
  const c = S.certs.find(x => x.id === id), cv = document.getElementById('certCanvas'); if (!c || !cv) return;
  certToken(c);
  try { await Promise.all(['400', '600'].map(w => document.fonts.load(`${w} 32px "Google Sans"`, 'ცნობა ₾ №'))); } catch { /* canvas falls back to the system font */ }
  const x = cv.getContext('2d'), W = cv.width, F = '"Google Sans",sans-serif';
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height);
  x.fillStyle = '#d7263d'; x.fillRect(0, 0, W, 18);
  x.fillStyle = '#15171b'; x.font = `600 44px ${F}`; x.fillText(CONFIG.uni, 110, 150);
  x.font = `400 26px ${F}`; x.fillStyle = '#66696f'; x.fillText(`${CONFIG.faculty}, თბილისი, საქართველო`, 110, 195);
  x.fillStyle = '#e3e0da'; x.fillRect(110, 235, W - 220, 2);
  x.fillStyle = '#15171b'; x.font = `600 56px ${F}`; x.fillText(c.lang === 'ინგლისური' ? 'CERTIFICATE' : 'ცნობა', 110, 340);
  x.font = `400 26px ${F}`; x.fillStyle = '#66696f'; x.fillText(`№ ${c.code}, ${fmtDate(c.ts)} ${new Date(c.ts).getFullYear()}`, 110, 390);
  x.fillStyle = '#15171b'; x.font = `400 32px ${F}`;
  const body = c.type === 'grades'
    ? `ვადასტურებთ, რომ ${ME.name} (სტუდენტის ID ${ME.id}) სწავლობს ${CONFIG.uniIn}, პროგრამაზე „${ME.program}“, ${ME.year}. დაგროვილი კრედიტები: ${credits()}, GPA: ${gpa().toFixed(2)}.`
    : `ვადასტურებთ, რომ ${ME.name} (სტუდენტის ID ${ME.id}) არის ${CONFIG.uniGen} აქტიური სტატუსის მქონე სტუდენტი, პროგრამაზე „${ME.program}“, ${ME.year}, სწავლების სრული ფორმით.`;
  let y = wrapText(x, body, 110, 500, W - 220, 50);
  if (c.type === 'grades') { y += 20; x.font = `400 28px ${F}`; for (const g of gradeList()) { x.fillText(`${COURSES[g.c].name}`, 110, y); x.fillText(`${g.l} (${g.p})`, W - 300, y); y += 46; } }
  y += 30; x.font = `400 32px ${F}`; y = wrapText(x, `ცნობა გაიცა წარსადგენად: ${c.purpose}.`, 110, y, W - 220, 50);
  const qrSize = 300, qy = cv.height - 520;
  if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(certUrl(c) || c.code); q.make(); const n = q.getModuleCount(), cell = qrSize / n; x.fillStyle = '#15171b'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(110 + k * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell)); }
  if (!window.qrcode) { x.strokeStyle = '#15171b'; x.lineWidth = 4; x.strokeRect(110, qy, qrSize, qrSize); x.font = `600 26px ${F}`; x.fillStyle = '#15171b'; x.fillText(c.code, 125, qy + qrSize / 2); }
  x.font = `400 24px ${F}`; x.fillStyle = '#66696f'; wrapText(x, 'დაასკანერე QR-კოდი ტელეფონის კამერით: გაიხსნება ნამდვილობის გვერდი, რომელიც ციფრულ ხელმოწერას ამოწმებს.', 450, qy + 60, W - 560, 36);
  x.fillStyle = '#15171b'; x.font = `600 28px ${F}`; x.fillText('რეგისტრაციის სამსახური', 450, qy + 230); x.font = `400 24px ${F}`; x.fillStyle = '#66696f'; x.fillText('ელექტრონულად დადასტურებული', 450, qy + 268);
  x.save(); x.translate(W / 2, cv.height / 2); x.rotate(-Math.PI / 6); x.font = `600 110px ${F}`; x.fillStyle = 'rgba(215,38,61,.10)'; x.textAlign = 'center'; x.fillText('ნიმუში', 0, 0); x.restore();
}
async function certPdf(id) {
  const cv = document.getElementById('certCanvas'), c = S.certs.find(x => x.id === id); if (!cv || !c) return;
  try { await loadLib('vendor/jspdf.umd.min.js'); } catch { toast('PDF ვერ შეიქმნა. სცადე თავიდან.'); return; }
  const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 595.28, 841.89);
  await saveFile(`cnoba-${c.code}.pdf`, pdf.output('blob'));
}

/* ---------- Document wallet with verified, expiring share links ---------- */
function walletDocs() {
  const d = [{ key: 'card', t: 'ციფრული სტუდენტის ბარათი', sub: passIn().length ? `ID ${ME.id}, ${passIn().map(k => WALLETS[k]).join(' და ')}-ში` : `ID ${ME.id}`, v: 'profile', kind: 'ბარათი' }];
  S.certs.filter(c => c.status === 'ready').forEach(c => d.push({ key: `cert:${c.id}`, t: c.typeName, sub: `${c.purpose}, ${c.lang}`, v: 'cert', id: c.id, kind: 'ცნობა', share: true }));
  d.push({ key: 'cv', t: 'CV ვერიფიცირებული უნარებით', sub: `${skills().length} უნარი, ავტომატურად განახლებადი`, v: 'cv', kind: 'CV', share: true });
  S.recs.filter(r => r.status === 'approved').forEach(r => d.push({ key: `rec:${r.id}`, t: `რეკომენდაცია: ${LECTURERS[r.lect].name}`, sub: r.purpose, v: 'rec', id: r.id, kind: 'წერილი', share: true }));
  S.apps.filter(a => a.status === 'approved').forEach(a => d.push({ key: `app:${a.id}`, t: `${a.type}: დაკმაყოფილდა`, sub: 'უნივერსიტეტის გადაწყვეტილება', v: 'app', id: a.id, kind: 'გადაწყვეტილება', share: true }));
  myTickets().forEach(({ t, e }) => d.push({ key: `tk:${t.id}`, t: e.title, sub: `ბილეთი, ${fmtDate(e.ts)}`, v: 'ticket', id: t.id, kind: 'ბილეთი' }));
  S.vouchers.filter(v => !v.used).forEach(v => d.push({ key: `vc:${v.id}`, t: REWARDS.find(r => r.id === v.rw).title, sub: 'ვაუჩერი', v: 'voucher', id: v.id, kind: 'ვაუჩერი' }));
  return d;
}
const docByKey = k => walletDocs().find(d => d.key === k);
const shareUrl = sh => `kampusi.ge/v/${sh.code}`;
const shareLeft = sh => { const h = Math.max(0, Math.round((sh.exp - Date.now()) / 36e5)); return h > 48 ? `${Math.round(h / 24)} დღე` : `${h} საათი`; };
function vShare(id) {
  const sh = S.shares.find(x => x.id === id); if (!sh) return backBar('ბმული');
  const d = docByKey(sh.key), alive = !sh.revoked && sh.exp > Date.now();
  return backBar('გაზიარების ბმული') + `<p class="sub">${esc(d?.t || '')}</p>
  <div class="card voucher"><div class="qr">${qrSvg(`https://${shareUrl(sh)}`)}</div><b class="tp-code">${shareUrl(sh)}</b><small>${alive ? `მოქმედებს კიდევ ${shareLeft(sh)}` : 'ბმული გაუქმებულია'}</small></div>
  <div class="card"><dl class="kv"><dt>მიმღები</dt><dd>${esc(sh.to || 'ნებისმიერი ბმულით')}</dd><dt>ნახვები</dt><dd>${sh.views ? `${sh.views}, ბოლოს ${fmtTime(sh.seen)}` : 'ჯერ არ არის'}</dd><dt>ჩამოტვირთვა</dt><dd>${sh.dl ? 'ნებადართულია' : 'მხოლოდ ნახვა'}</dd></dl></div>
  ${alive ? `<div class="grid2"><button class="btn" data-a="copy" data-text="https://${shareUrl(sh)}">ბმულის ასლი</button><button class="btn ghost" data-a="open" data-v="verify" data-id="${sh.id}">როგორ ნახავს</button></div><button class="btn line block" data-a="shareRevoke" data-id="${sh.id}">ბმულის გაუქმება</button>` : ''}`;
}
function vVerify(id) {
  const sh = S.shares.find(x => x.id === id), d = sh && docByKey(sh.key); if (!d) return backBar('გადამოწმება');
  return backBar('მიმღების ხედი') + `<div class="verify"><div class="row"><span class="mk" aria-hidden="true">კ</span><span class="grow"><b>${esc(CONFIG.uni)}</b><small>დოკუმენტის გადამოწმება</small></span></div>
  <div class="verify-ok"><span class="ok-ic big">${IC.check}</span><h3>დოკუმენტი ნამდვილია</h3><small>გაცემულია უნივერსიტეტის სისტემიდან და შეცვლილი არ არის</small></div>
  <dl class="kv"><dt>დოკუმენტი</dt><dd>${esc(d.t)}</dd><dt>მფლობელი</dt><dd>${esc(ME.name)}</dd><dt>სტუდენტის ID</dt><dd>${esc(ME.id)}</dd><dt>გაცემის თარიღი</dt><dd>${fmtDate(Date.now())}</dd><dt>ბმული მოქმედებს</dt><dd>${shareLeft(sh)}</dd></dl></div>
  <p class="note">ასე ჩანს გვერდი ბმულის მიმღებისთვის. მას აპი არ სჭირდება.</p>`;
}
/* documents hub: request, track and share every university document from one place */
function vWallet() {
  const docs = walletDocs(), shares = S.shares.filter(s => s.exp > Date.now() && !s.revoked), reqs = requestList();
  return backBar('დოკუმენტები') + `<p class="sub">მოითხოვე, თვალი ადევნე და გააზიარე ყველა საბუთი ერთ ადგილას.</p>
  <div class="doc-actions"><button data-a="open" data-v="certNew"><span class="sc-ic">${IC.qr}</span><span><b>ცნობის მიღება</b><small>QR-კოდით, წამებში</small></span></button><button data-a="open" data-v="appNew"><span class="sc-ic">${IC.office}</span><span><b>განცხადება</b><small>გადატანა, გასაჩივრება</small></span></button></div>
  ${reqs.length ? `<h2>მოთხოვნები${reqs.length > 3 ? '<button class="more" data-a="open" data-v="requests">ყველა</button>' : ''}</h2><div class="list">${reqs.slice(0, 3).map(requestRow).join('')}</div>` : ''}
  <h2>ჩემი საბუთები</h2><div class="list">${docs.map(d => `<div class="item doc-row"><button class="grow doc-open" data-a="open" data-v="${d.v}"${d.id ? ` data-id="${d.id}"` : ''}><span class="pill">${esc(d.kind)}</span><span class="t">${esc(d.t)}</span><small>${esc(d.sub)}</small></button>${d.share ? `<button class="icon-btn" data-a="shareSheet" data-k="${d.key}" aria-label="გაზიარება">${IC.share}</button>` : ''}</div>`).join('')}</div>
  ${shares.length ? `<h2>აქტიური ბმულები</h2><div class="list">${shares.map(sh => `<button class="item" data-a="open" data-v="share" data-id="${sh.id}"><span class="grow"><span class="t">${esc(docByKey(sh.key)?.t || 'დოკუმენტი')}</span><small>${shareUrl(sh)}, ${sh.views ? `ნახეს ${sh.views}-ჯერ` : 'ჯერ არ გაუხსნიათ'}</small></span><span class="pill">${shareLeft(sh)}</span></button>`).join('')}</div>` : ''}`;
}
const requestList = () => [...S.certs.map(c => ({ ts: c.ts, v: 'cert', id: c.id, title: c.typeName, sub: c.purpose, status: c.status })), ...S.apps.map(a => ({ ts: a.ts, v: 'app', id: a.id, title: a.type, sub: a.course ? COURSES[a.course].name : fmtDate(a.ts), status: a.status }))].sort((a, b) => b.ts - a.ts);
const requestRow = r => `<button class="item" data-a="open" data-v="${r.v}" data-id="${r.id}"><span class="grow"><span class="t">${esc(r.title)}</span><small>${esc(r.sub)}</small></span>${statusPill(r.status)}</button>`;
function vRequests() {
  const reqs = requestList();
  return backBar('ჩემი მოთხოვნები') + (reqs.length ? `<div class="list">${reqs.map(requestRow).join('')}</div>` : '<div class="card empty">ჯერ მოთხოვნა არ გაგიგზავნია.</div>');
}

Object.assign(SUB, { certNew: vCertNew, cert: vCert, appNew: vAppNew, app: vApp, requests: vRequests, wallet: vWallet, share: vShare, verify: vVerify });
Object.assign(A, {
  openAppPreset: el => go('appNew', el.dataset.type),
  certPdf: el => certPdf(el.dataset.id),
  shareSheet: el => { const d = docByKey(el.dataset.k); openSheet(`<h3>${esc(d.t)}</h3><p class="muted">ბმული მოქმედებს არჩეულ ვადამდე. ნებისმიერ დროს შეგიძლია გააუქმო.</p><label for="shTo">ვისთვის (არასავალდებულო)</label><input id="shTo" placeholder="მაგ.: Kodila, HR"><label class="check"><input type="checkbox" id="shDl"> ჩამოტვირთვის უფლება</label><div class="grid3">${[['24 სთ', 1], ['7 დღე', 7], ['30 დღე', 30]].map(([l, d2]) => `<button class="btn ${d2 === 7 ? '' : 'ghost'}" data-a="shareMake" data-k="${el.dataset.k}" data-v="${d2}">${l}</button>`).join('')}</div>`); },
  shareMake: el => {
    const sh = { id: uid(), key: el.dataset.k, code: Math.random().toString(36).slice(2, 8).toUpperCase(), exp: Date.now() + +el.dataset.v * DAY, to: document.getElementById('shTo')?.value.trim() || '', dl: !!document.getElementById('shDl')?.checked, views: 0, ts: Date.now() };
    S.shares.unshift(sh); closeSheet(); save(); go('share', sh.id); toast('ბმული შეიქმნა'); buzz();
    later(6000, () => { if (sh.revoked) return; sh.views++; sh.seen = Date.now(); notify(`${sh.to || 'მიმღებმა'} გახსნა: ${docByKey(sh.key)?.t || 'დოკუმენტი'}`, 'share', sh.id); });
  },
  shareRevoke: el => { const sh = S.shares.find(x => x.id === el.dataset.id); sh.revoked = true; save(); render(); toast('ბმული გაუქმდა'); },
});
Object.assign(F, {
  cert: f => {
    const type = CERT_TYPES.find(t => t.id === f.elements.type.value);
    const c = { id: uid(), type: type.id, typeName: type.name, purpose: f.elements.purpose.value, lang: f.elements.lang.value, code: `${CONFIG.uniShort}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`, ts: Date.now(), status: 'processing' };
    S.certs.unshift(c); certToken(c); save(); land('cert', c.id);
    later(2200, () => { c.status = 'ready'; notify(`${c.typeName} მზადაა`, 'cert', c.id); celebrate(); });
  },
  app: f => {
    const file = f.elements.file.files[0];
    const a = { id: uid(), type: f.elements.type.value, course: f.elements.course.value, text: f.elements.text.value.trim(), file: file ? file.name : '', ts: Date.now(), status: 'sent' };
    S.apps.unshift(a); save(); land('app', a.id); toast('განცხადება გაიგზავნა');
    later(2500, () => { a.status = 'review'; notify(`„${a.type}“ განხილვაშია`, 'app', a.id); });
    later(9000, () => { a.status = 'approved'; a.note = 'განცხადება დაკმაყოფილდა. დეტალები მენეჯერმა ჩატში მოგწერა.'; notify(`„${a.type}“ დაკმაყოფილდა`, 'app', a.id); });
  },
});
