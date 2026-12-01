/* ---------- Digital ID and attendance ---------- */
function vScan() {
  const a = ui.att || {}, today = S.attLog.filter(r => sameDay(r.ts));
  const result = a.state === 'ok' ? `<div class="card success"><span class="ok-ic big">${IC.check}</span><h3>დასწრება დადასტურდა</h3><p class="muted">${esc(COURSES[a.rec.c].name)}, ოთახი ${esc(a.rec.r)}, ${fmtTime(a.rec.ts)}. ხელმოწერა შემოწმდა, +5 XP დაგერიცხა.</p></div>`
    : a.state === 'err' ? `<div class="card att-err" role="alert"><b>${esc(a.title)}</b><small>${esc(a.msg)}</small></div>` : '';
  const live = a.state === 'cam';
  return backBar('დასწრება') + `<p class="sub">მიმართე კამერა ლექტორის ეკრანზე ნაჩვენებ QR-კოდს.</p>${result}
  <div class="viewfinder${live ? ' on' : ''}" aria-live="polite">${live ? '<video id="camv" playsinline muted></video><i></i>' : ''}<span>${live ? 'ეძებს QR-კოდს' : a.state === 'busy' ? 'მოწმდება' : 'კამერა გამორთულია'}</span></div>
  <div class="grid2">${live ? '<button class="btn" data-a="camStop">გაჩერება</button>' : `<button class="btn" data-a="camStart" ${a.state === 'busy' ? 'disabled' : ''}>${IC.qr}სკანირება</button>`}<label class="btn ghost">ფოტოდან<input type="file" accept="image/*" data-a="attPhoto" hidden></label></div>
  ${today.length ? `<h2>დღეს</h2><div class="list">${today.map(r => `<div class="item"><span class="ok-ic">${IC.check}</span><span class="grow"><span class="t">${esc(COURSES[r.c].name)}</span><small>ოთახი ${esc(r.r)}, ${fmtTime(r.ts)}</small></span></div>`).join('')}</div>` : ''}
  ${streakCard(true)}
  <p class="note">ლექტორის კოდი ყოველ 10 წამში იცვლება და ნახევარ წუთში ძველდება, ამიტომ კოდის ფოტოს სხვისთვის გაგზავნა არ იმუშავებს.</p>`;
}
function streakCard(onScan) {
  const st = S.streak, left = 5 - (st.weekly % 5);
  const slot = attSlot(), todo = slot && !attendedNow(slot);
  return `<div class="card streak"><div class="row between"><span><small>დასწრების სერია</small><span class="stat md">${st.count}<span class="stat-of">ლექცია</span></span></span><span class="streak-dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i < st.weekly % 5 ? 'on' : ''}"></i>`).join('')}</span></div><small>${left === 5 ? 'კვირის ბონუსი აღებულია.' : `კიდევ ${left} ლექცია და კვირის ბონუსი +30 XP.`} რეკორდი: ${st.best}.</small>${todo && !onScan ? `<button class="btn block" data-a="open" data-v="scan">${IC.qr}დასწრება: ${esc(COURSES[slot.c].name)}</button>` : ''}</div>`;
}

/* ---------- Attendance: scan the lecturer's signed code, then check signature, freshness and course ---------- */
const ATT_STEP = 10000;
let cam = null, pendingAtt = (location.hash.match(/^#a=([\w.-]+)/) || [])[1] || '';
const sameDay = ts => new Date(ts).toDateString() === new Date().toDateString();
const attFail = (title, msg) => { ui.att = { state: 'err', title, msg }; render(); };
function camStop() {
  if (!cam) return;
  cancelAnimationFrame(cam.raf); cam.stream.getTracks().forEach(t => t.stop()); cam = null;
  if (ui.att?.state === 'cam') ui.att = {};
}
async function camStart() {
  if (!navigator.mediaDevices?.getUserMedia) return attFail('კამერა მიუწვდომელია', 'ეს ბრაუზერი კამერას ვერ რთავს. გადაუღე კოდს ფოტო და აირჩიე ღილაკით ფოტოდან.');
  try {
    const [stream] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }), loadLib('vendor/jsQR.js')]);
    camStop(); cam = { stream, raf: 0, last: 0 }; ui.att = { state: 'cam' }; render();
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    let v = null;
    const loop = t => {
      if (!cam) return;
      const el = document.getElementById('camv');
      if (!el) { camStop(); return; }
      if (el !== v) { v = el; v.srcObject = stream; v.play().catch(() => {}); }
      cam.raf = requestAnimationFrame(loop);
      if (t - cam.last < 120 || v.readyState < 2) return;
      cam.last = t;
      const k = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
      cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
      g.drawImage(v, 0, 0, cv.width, cv.height);
      const q = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
      if (q) { camStop(); attCheck(q.data); }
    };
    cam.raf = requestAnimationFrame(loop);
  } catch (e) {
    camStop();
    attFail('კამერა ვერ ჩაირთო', e?.name === 'NotAllowedError' ? 'კამერაზე წვდომა დაბლოკილია. დაუშვი ბრაუზერის პარამეტრებში ან გამოიყენე ღილაკი ფოტოდან.' : 'სცადე თავიდან ან გამოიყენე ღილაკი ფოტოდან.');
  }
}
async function attPhoto(file) {
  ui.att = { state: 'busy' }; render();
  try {
    await loadLib('vendor/jsQR.js');
    const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); g.drawImage(img, 0, 0, cv.width, cv.height);
    const q = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
    if (q) attCheck(q.data); else attFail('QR-კოდი ვერ მოიძებნა', 'ფოტოზე კოდი მთლიანად და მკვეთრად უნდა ჩანდეს.');
  } catch { attFail('ფოტო ვერ წავიკითხე', 'სცადე სხვა ფოტო ან ჩართე კამერა.'); }
}
async function attCheck(text, maxAge = 3) {
  ui.att = { state: 'busy' }; render();
  const tok = (text.match(/[#&]a=([\w.-]+)/) || [])[1];
  if (!tok) return attFail('ეს დასწრების კოდი არ არის', 'დაასკანერე QR-კოდი ლექტორის ეკრანიდან.');
  if (!canVerify()) return attFail('შემოწმება ვერ მოხერხდა', 'ეს ბრაუზერი ციფრულ ხელმოწერას ვერ ამოწმებს.');
  const o = await verifyToken(tok, ATT_PUB);
  if (!o || o.k !== 'a') return attFail('კოდი ნამდვილი არ არის', 'ციფრული ხელმოწერა არ ემთხვევა. ეს კოდი უნივერსიტეტის სისტემას არ შეუქმნია.');
  if (Math.abs(Math.floor(Date.now() / ATT_STEP) - o.t) > maxAge) return attFail('კოდი ძველია', 'ლექტორის ეკრანზე კოდი ყოველ 10 წამში იცვლება. დაასკანერე ის, რაც ახლა ჩანს.');
  if (!COURSES[o.c]?.current) return attFail('ეს ლექცია შენს ცხრილში არ არის', 'დასწრება მხოლოდ შენს საგნებზე ფიქსირდება.');
  if (S.attLog.some(r => r.c === o.c && sameDay(r.ts))) return attFail('დღეს უკვე დადასტურებულია', `${COURSES[o.c].name}: დასწრება დღეს უკვე დაფიქსირდა.`);
  const rec = { c: o.c, r: o.r, ts: Date.now() };
  S.attLog.unshift(rec);
  const slot = slotsOn(new Date().getDay()).find(x => x.c === o.c);
  if (slot) S.attended[`${slot.id}:${dayKey()}`] = rec.ts;
  S.xp += 5; S.xpEarned += 5;
  const st = S.streak; st.count++; st.best = Math.max(st.best, st.count); st.weekly++;
  if (st.weekly % 5 === 0) { S.xp += 30; notify('კვირის სრული დასწრება: +30 XP', 'rewards'); }
  ui.att = { state: 'ok', rec }; save(); render(); celebrate();
  sendCheckin(tok);
}
/* the lecturer's screen shows the check-in live; the backend reads course, room and time from the signed code itself */
function sendCheckin(token) {
  if (!LIVE_ON) return;
  studentDb().then(({ db }) => liveCall(db.from('checkins').insert({ name: ME.name, token })))
    .catch(() => toast('ლექტორის ეკრანს ვერ დავუკავშირდი. დასწრება აპში შენახულია.'));
}

Object.assign(SUB, { scan: vScan });
Object.assign(A, {
  camStart: () => camStart(),
  camStop: () => { camStop(); render(); },
});
