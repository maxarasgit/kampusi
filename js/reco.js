/* ---------- Recommendation letters: the student asks a lecturer, follows the request and downloads the signed letter ----------
   Requests reach the lecturer's screen, teacher.html, through js/recoapi.js and the student's session on the live backend (studentDb).
   When the backend is off or unreachable, a simulated lecturer answers instead, as the canteen kitchen does. */
const RECO_OPEN = ['sent', 'seen', 'accepted'];
const RECO_POLL = 4000;
/* the simulated lecturer: reads the request, accepts it, then hands over the signed letter, this long after it was sent */
const RECO_SIM = { seen: 2000, accepted: 6000, ready: 10000 };
const recoDone = () => S.reco.filter(r => r.status === 'ready');
const recoCourses = () => Object.keys(COURSES).filter(k => k in S.grades);
const isoDay = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const recoPill = r => ({ sent: '<span class="pill blue">გაგზავნილია</span>', seen: '<span class="pill warn">ნახა</span>', accepted: '<span class="pill warn">იწერება</span>', declined: '<span class="pill red">უარი</span>', ready: '<span class="pill ok">მზადაა</span>' })[r.status];

/* what the lecturer sees of the student: the record a request carries, taken from the app's own data */
function recoProfile(course) {
  const lect = COURSES[course].lect, mine = Object.entries(COURSES).filter(([k, c]) => c.lect === lect && k in S.grades);
  return {
    name: ME.name, sid: ME.id, program: ME.program.replace(/ \(.+\)/, ''), year: ME.year, gpa: gpa().toFixed(2), email: S.contact.email,
    grades: mine.map(([k, c]) => ({ code: k, course: c.name, points: S.grades[k], letter: letter(S.grades[k]) })),
    skills: skills().filter(s => COURSES[s.course].lect === lect).map(s => s.name),
    cv: { headline: S.cv.headline, about: S.cv.about.slice(0, 400) },
  };
}

/* ---------- Link to the lecturer: the live project, or a simulated lecturer with the same two calls ---------- */
const RECO_SIM_LINK = {
  send: async () => crypto.randomUUID(),
  status: ids => Promise.all(ids.map(async id => {
    const r = S.reco.find(x => x.id === id), t = Date.now() - r.ts, row = { id, status: 'sent', note: '', seenAt: 0, decidedAt: 0, readyAt: 0, text: '', tok: '' };
    if (t >= RECO_SIM.seen) Object.assign(row, { status: 'seen', seenAt: r.ts + RECO_SIM.seen });
    if (t >= RECO_SIM.accepted) Object.assign(row, { status: 'accepted', decidedAt: r.ts + RECO_SIM.accepted });
    if (t >= RECO_SIM.ready) {
      Object.assign(row, { status: 'ready', readyAt: r.ts + RECO_SIM.ready, text: RECO.draft(r, LECTURERS[r.teacher]) });
      row.tok = await RECO.sign(r, row.text).catch(() => '');
    }
    return row;
  })),
};
const RECO_LIVE_LINK = {
  send: async r => RECO.send((await studentDb()).db, r),
  status: async ids => RECO.status((await studentDb()).db, ids),
};
/* a request that could not reach the backend is marked sim and stays with the simulated lecturer */
async function recoSend(r) {
  try { return { id: await RECO_LIVE_LINK.send(r), sim: false }; }
  catch { return { id: await RECO_SIM_LINK.send(), sim: true }; }
}
/* the state of open requests, each asked of the lecturer it was sent to; one link being down does not hide the other */
async function recoRows(open) {
  const asks = [[RECO_LIVE_LINK, open.filter(r => !r.sim)], [RECO_SIM_LINK, open.filter(r => r.sim)]].filter(([, rs]) => rs.length);
  return (await Promise.allSettled(asks.map(([link, rs]) => link.status(rs.map(r => r.id))))).flatMap(x => x.status === 'fulfilled' ? x.value : []);
}

function recoApply(r, row) {
  Object.assign(r, { status: row.status, note: row.note, seen: row.seenAt, decided: row.decidedAt, ready: row.readyAt, text: row.text, tok: row.tok });
  const who = LECTURERS[r.teacher].name;
  if (row.status === 'accepted') notify(`${who} დათანხმდა, წერილი იწერება`, 'reco', r.id);
  if (row.status === 'declined') notify(`${who}-მ უარი თქვა რეკომენდაციაზე`, 'reco', r.id);
  if (row.status === 'ready') notify(`რეკომენდაცია მზადაა: ${who}`, 'reco', r.id);
}
/* asks for the requests still open, only while there are some and the screen is in front */
async function recoSync() {
  const open = S.reco.filter(r => RECO_OPEN.includes(r.status));
  if (!open.length || ui.busy.recoSync || document.hidden) return;
  ui.busy.recoSync = true;
  try {
    let changed = false;
    for (const row of await recoRows(open)) {
      const r = open.find(x => x.id === row.id);
      if (r && row.status !== r.status) { recoApply(r, row); changed = true; }
    }
    if (changed) { recoCollect(); save(); render(); }
  } catch { /* offline: the next round asks again */ }
  ui.busy.recoSync = false;
}
function resumeReco() {
  recoSync(); setInterval(recoSync, RECO_POLL);
  document.addEventListener('visibilitychange', recoSync);
}

/* ---------- Views ---------- */
function vRecos() {
  return backBar('რეკომენდაციები') + `<p class="sub">ლექტორი იღებს მოთხოვნას შენი ნიშნებითა და CV-ით, წერს წერილს და ციფრულად ხელს აწერს.</p>
  ${S.reco.length ? `<div class="list">${S.reco.map(r => `<button class="item" data-a="open" data-v="reco" data-id="${esc(r.id)}"><span class="grow"><span class="t">${esc(LECTURERS[r.teacher].name)}</span><small>${esc(r.courseName)}, ${esc(RECO.PURPOSES[r.purpose])}</small></span>${recoPill(r)}</button>`).join('')}</div>` : '<div class="card empty">ჯერ მოთხოვნა არ გაქვს. აირჩიე ლექტორი, რომლის საგანშიც კარგი შეფასება გაქვს.</div>'}
  <button class="btn block" data-a="open" data-v="recoNew">ახალი მოთხოვნა</button>`;
}

const recoForm = () => (ui.recoForm ||= { course: recoCourses()[0], purpose: '0', org: '', deadline: isoDay(Date.now() + 14 * DAY), reason: '' });
/* what the student typed is read back from the screen before anything redraws it */
function recoCollect() {
  const f = document.querySelector('form[data-f=reco]'); if (!f) return;
  Object.assign(recoForm(), { course: f.elements.course.value, purpose: f.elements.purpose.value, org: f.elements.org.value.trim(), deadline: f.elements.deadline.value, reason: f.elements.reason.value.trim() });
}
function recoProblems(d) {
  const out = [];
  if (d.org.length < 2) out.push('მიუთითე ორგანიზაცია');
  if (d.deadline < isoDay(Date.now() + DAY) || d.deadline > isoDay(Date.now() + 365 * DAY)) out.push('ვადა არასწორია');
  if (d.reason.length < RECO.MIN.reason) out.push(`მიზეზი მინიმუმ ${RECO.MIN.reason} სიმბოლოს უნდა შეიცავდეს`);
  return out;
}
function vRecoNew() {
  const d = recoForm(), busy = ui.busy.recoSend || ui.busy.recoWrite, problems = ui.recoCheck ? recoProblems(d) : [];
  return backBar('ახალი მოთხოვნა') + `<form data-f="reco" class="stack" novalidate>
  <div class="card"><label for="rc">ლექტორი და საგანი</label><select id="rc" name="course">${recoCourses().map(k => `<option value="${k}" ${k === d.course ? 'selected' : ''}>${esc(LECTURERS[COURSES[k].lect].name)}, ${esc(COURSES[k].name)} (${letter(S.grades[k])})</option>`).join('')}</select>
  <label for="rp">მიზანი</label><select id="rp" name="purpose">${RECO.PURPOSES.map((p, i) => `<option value="${i}" ${String(i) === d.purpose ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
  <label for="ro">ორგანიზაცია, სადაც წერილი წარედგინება</label><input id="ro" name="org" maxlength="${RECO.LIMITS.org}" value="${esc(d.org)}" placeholder="მაგ.: ბერლინის ტექნიკური უნივერსიტეტი" autocomplete="organization">
  <label for="rd">ვადა</label><input id="rd" name="deadline" type="date" min="${isoDay(Date.now() + DAY)}" max="${isoDay(Date.now() + 365 * DAY)}" value="${esc(d.deadline)}">
  <label for="rr" class="row between"><span>მიზეზი ლექტორისთვის</span>${aiTag()}</label>
  <textarea id="rr" name="reason" rows="5" maxlength="${RECO.LIMITS.reason}" placeholder="რატომ გჭირდება წერილი და რას აკეთებ ამ საგანში მიღებული ცოდნით" ${ui.busy.recoWrite ? 'readonly' : ''}>${esc(d.reason)}</textarea>
  ${ui.busy.recoWrite ? `<div class="ai-thinking">${typing()}<small>ტექსტი იწერება შენი მონაცემებით</small></div>` : ''}
  <button type="button" class="btn ghost block" data-a="recoWrite" ${busy ? 'disabled' : ''}>${d.reason ? 'ახლიდან დაწერა' : 'დამეხმარე წერაში'}</button></div>
  <div class="card insight"><b>თანდართულია ავტომატურად</b><p>ლექტორს გაეგზავნება შენი პროფილი (სახელი, ID, პროგრამა, GPA), ნიშნები მის საგნებში და CV-ის მთავარი ნაწილი.</p></div>
  ${problems.length ? `<div class="notice" role="alert">${problems.map(esc).join('<br>')}</div>` : ''}
  <button class="btn block" ${busy ? 'disabled' : ''}>${ui.busy.recoSend ? 'იგზავნება' : 'გაგზავნა'}</button></form>`;
}

function vReco(id) {
  const r = S.reco.find(x => x.id === id); if (!r) return backBar('რეკომენდაცია');
  const L = LECTURERS[r.teacher], declined = r.status === 'declined';
  const marks = [['გაგზავნილია', r.ts], ['ლექტორმა ნახა', r.seen], [declined ? 'ლექტორმა უარი თქვა' : 'ლექტორი დათანხმდა', r.decided], ...(declined ? [] : [['წერილი მზადაა', r.ready]])];
  const cur = marks.findIndex(([, ts]) => !ts), wait = { sent: 'ლექტორს გაეგზავნა. სტატუსი ავტომატურად განახლდება.', seen: 'ლექტორმა მოთხოვნა ნახა და განიხილავს.', accepted: 'ლექტორი წერილს წერს. მზადაა თუ არა, შეგატყობინებთ.' }[r.status];
  return backBar(L.name) + `<div class="row between"><small>${esc(r.courseName)}, ${esc(RECO.PURPOSES[r.purpose])}</small>${recoPill(r)}</div>
  <div class="card"><dl class="kv"><dt>ორგანიზაცია</dt><dd>${esc(r.org)}</dd><dt>ვადა</dt><dd>${RECO.day(r.deadline)}</dd></dl>
  <ul class="steps">${marks.map(([label, ts], i) => `<li class="${declined && i === 2 ? 'fail' : cur < 0 || i < cur ? 'done' : i === cur ? 'now' : ''}">${label}${ts ? `<small>${fmtDate(ts)}, ${fmtTime(ts)}</small>` : ''}</li>`).join('')}</ul>
  ${r.note ? `<div class="notice neutral">ლექტორის შენიშვნა: ${esc(r.note)}</div>` : ''}</div>
  ${wait ? `<div class="card empty">${typing()}<p>${wait}</p></div>` : ''}
  ${declined ? '<button class="btn block" data-a="open" data-v="recoNew">მოთხოვნა სხვა ლექტორისგან</button>' : ''}
  ${r.status === 'ready' ? `<div class="card"><h3>წერილი</h3><p class="pre">${esc(r.text)}</p></div>
  ${r.tok ? `<a class="card link verify-link" href="${esc(PUBLIC_BASE)}letter.html#${esc(r.tok)}" target="_blank" rel="noopener"><span class="ok-ic">${IC.check}</span><span class="grow"><b>ციფრულად ხელმოწერილი</b><small>QR-ს ნებისმიერი ტელეფონი ამოწმებს, აპის გარეშე. ნახე შემოწმების გვერდი</small></span><span class="chev" aria-hidden="true">›</span></a>` : '<div class="notice neutral">ციფრული ხელმოწერა ჯერ არ არის. გახსენი PDF ინტერნეტთან კავშირისას და ის მოეწერება.</div>'}
  <button class="btn block" data-a="recoPdf" data-id="${esc(id)}" ${ui.busy.recoPdf ? 'disabled' : ''}>${ui.busy.recoPdf ? 'მზადდება' : 'PDF-ის ჩამოტვირთვა'}</button>` : ''}`;
}

/* ---------- Writing the reason ---------- */
/* what the reason is written from: the course, the grade in it and the skills confirmed there */
const recoFacts = d => ({ c: COURSES[d.course], pts: S.grades[d.course], sk: skills().filter(s => s.course === d.course).map(s => s.name).join(', ') });
const recoReasonInput = (d, { c, pts }) => `ლექტორი: ${LECTURERS[c.lect].name}\nსაგანი: ${c.name}, შეფასება ${letter(pts)} (${pts} ქულა)\nმიზანი: ${RECO.PURPOSE_FOR[d.purpose]}${d.org ? `, ორგანიზაცია: ${d.org}` : ''}\nსტუდენტი:\n${cvText()}`;
async function recoWrite() {
  if (ui.busy.recoWrite || ui.busy.recoSend) return;
  recoCollect();
  const d = recoForm(), f = recoFacts(d), { c, pts, sk } = f, box = () => document.getElementById('rr');
  ui.busy.recoWrite = true; d.reason = ''; render();
  let updates = 0;
  const text = await ai('recoReason', recoReasonInput(d, f),
    () => `გამარჯობა, თქვენს საგანში „${c.name}“ ${letter(pts)} შეფასება მივიღე (${pts} ქულა)${sk ? ` და დადასტურებული მაქვს უნარები: ${sk}` : ''}. ვაგზავნი განაცხადს ${RECO.PURPOSE_FOR[d.purpose]}${d.org ? `, ორგანიზაცია: ${d.org}` : ''} და გთხოვთ, დამიწეროთ სარეკომენდაციო წერილი. წინასწარ გიხდით მადლობას.`,
    t => { updates++; if (box()) box().value = t; });
  if (updates <= 1 && box()) { box().value = ''; await new Promise(r => setTimeout(r, 500)); if (box()) await typeInto(box(), text); }
  recoCollect(); d.reason = text; ui.busy.recoWrite = false; render();
}

async function recoSubmit() {
  if (ui.busy.recoSend || ui.busy.recoWrite) return;
  recoCollect(); ui.recoCheck = true;
  const d = recoForm();
  if (recoProblems(d).length) { render(); return; }
  const c = COURSES[d.course], r = { teacher: c.lect, course: d.course, courseName: c.name, purpose: +d.purpose, org: d.org, deadline: d.deadline, reason: d.reason, profile: recoProfile(d.course) };
  ui.busy.recoSend = true; render();
  try { Object.assign(r, await recoSend(r), { status: 'sent', note: '', seen: 0, decided: 0, ready: 0, text: '', tok: '', ts: Date.now() }); }
  catch { ui.busy.recoSend = false; render(); toast('მოთხოვნა ვერ გაიგზავნა. სცადე თავიდან.'); return; }
  S.reco.unshift(r); ui.recoForm = null; ui.recoCheck = false; ui.busy.recoSend = false; save();
  land('reco', r.id); toast(`მოთხოვნა გაეგზავნა: ${LECTURERS[r.teacher].name}`);
}

/* ---------- PDF: the letter on the university's page, with a QR to its public check ---------- */
function recoQr(pdf, text, x, y, size) {
  const q = window.qrcode(0, 'L'); q.addData(text); q.make();
  const n = q.getModuleCount(), cell = size / n;
  pdf.setFillColor(PDF_C.ink);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) pdf.rect(x + j * cell, y + i * cell, cell, cell, 'F');
}
function recoPdfDoc(r) {
  const L = LECTURERS[r.teacher], f = pdfFlow(`${L.name}, რეკომენდაცია`), { pdf, M, R, font, need, para } = f, QR = 112, VX = M + 90;
  pdf.setProperties({ author: L.name });
  font(16, 'bold'); pdf.text(CONFIG.uni, M, f.y, { baseline: 'top' }); f.y += 22;
  font(10, 'normal', PDF_C.ink3); pdf.text(CONFIG.faculty, M, f.y, { baseline: 'top' }); f.y += 22;
  pdf.setDrawColor(PDF_C.line); pdf.setLineWidth(.6); pdf.line(M, f.y, R, f.y); f.y += 26;
  font(22, 'bold'); pdf.text('სარეკომენდაციო წერილი', M, f.y, { baseline: 'top' }); f.y += 36;
  [['ადრესატი', r.org], ['მიზანი', RECO.PURPOSES[r.purpose]], ['საგანი', r.courseName], ['თარიღი', RECO.day(r.ready)]].forEach(([k, v]) => {
    font(9.5, 'normal', PDF_C.ink3); pdf.text(k, M, f.y + 1.5, { baseline: 'top' }); font(10.5); pdf.text(v, VX, f.y, { baseline: 'top' }); f.y += 18;
  });
  f.y += 14; font(10.5, 'normal', PDF_C.ink); para(r.text, M, R - M, 16);
  need(QR + 40); f.y += 30;
  const top = f.y, url = `${PUBLIC_BASE}letter.html#${r.tok}`, tx = M + QR + 22;
  recoQr(pdf, url, M, top, QR);
  font(11, 'bold'); pdf.text('ციფრულად ხელმოწერილი წერილი', tx, top + 4, { baseline: 'top' });
  font(10, 'normal', PDF_C.ink2); pdf.text(`${L.name}, ${L.title}`, tx, top + 24, { baseline: 'top' });
  font(9.5, 'normal', PDF_C.ink3); pdf.text(pdf.splitTextToSize('დაასკანერე QR-კოდი, რომ შეამოწმო ხელმოწერა და წერილის ტექსტი. შემოწმებას აპი არ სჭირდება.', R - tx), tx, top + 46, { baseline: 'top' });
  f.y = top + QR; f.footer();
  return pdf;
}
async function recoPdf(id) {
  const r = S.reco.find(x => x.id === id); if (!r || ui.busy.recoPdf) return;
  if (!r.tok) {
    try { r.tok = await RECO.sign(r, r.text); save(); render(); }
    catch { toast('ციფრული ხელმოწერა ჯერ ვერ მოხერხდა. სცადე ინტერნეტთან კავშირისას.'); return; }
  }
  exportPdf('recoPdf', `რეკომენდაცია-${LECTURERS[r.teacher].name.replace(/\s+/g, '-')}.pdf`, () => recoPdfDoc(r));
}

Object.assign(SUB, { recos: vRecos, recoNew: vRecoNew, reco: vReco });
Object.assign(A, { recoWrite: () => recoWrite(), recoPdf: el => recoPdf(el.dataset.id) });
Object.assign(F, { reco: () => recoSubmit() });
