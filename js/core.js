/* ---------- Config ---------- */
const CONFIG = { app: 'კამპუსი', uni: 'ჰორიზონტის უნივერსიტეტი', uniGen: 'ჰორიზონტის უნივერსიტეტის', uniIn: 'ჰორიზონტის უნივერსიტეტში', uniShort: 'HZ', faculty: 'ინფორმატიკის ფაკულტეტი', storeKey: 'kampusi' };
const ME = { name: 'ნინო ბერიძე', first: 'ნინო', program: 'კომპიუტერული მეცნიერება (ბაკალავრიატი)', year: 'III კურსი', id: 'HZ-2023-0417', email: 'nino.beridze@horizon.edu.ge', phone: '+995 555 12 34 56' };
const MANAGER = { name: 'მარიამ ჯავახიშვილი', first: 'მარიამი', role: 'სტუდენტის პირადი მენეჯერი' };

/* ---------- Helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const uid = () => Math.random().toString(36).slice(2, 10);
const DAY = 864e5;
const T0 = new Date(); T0.setHours(0, 0, 0, 0);
const at = (days, h = 0, m = 0) => T0.getTime() + days * DAY + h * 36e5 + m * 6e4;
const WD = ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'];
const MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
const M_FROM = ['იანვრიდან', 'თებერვლიდან', 'მარტიდან', 'აპრილიდან', 'მაისიდან', 'ივნისიდან', 'ივლისიდან', 'აგვისტოდან', 'სექტემბრიდან', 'ოქტომბრიდან', 'ნოემბრიდან', 'დეკემბრიდან'];
const M_TO = ['იანვრამდე', 'თებერვლამდე', 'მარტამდე', 'აპრილამდე', 'მაისამდე', 'ივნისამდე', 'ივლისამდე', 'აგვისტომდე', 'სექტემბრამდე', 'ოქტომბრამდე', 'ნოემბრამდე', 'დეკემბრამდე'];
const fmtRange = (a, b) => { const x = new Date(a), y = new Date(b); return `${x.getDate()} ${M_FROM[x.getMonth()]} ${y.getDate()} ${M_TO[y.getMonth()]}`; };
const fmtDate = ts => { const d = new Date(ts); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtTime = ts => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const num = n => n.toLocaleString('en-US');
const gel = n => `${num(n)} ₾`;
const daysLeft = ts => Math.ceil((ts - Date.now()) / DAY);
const left = ts => { const n = daysLeft(ts); return n <= 0 ? 'დღეს' : n === 1 ? 'ხვალ' : `${n} დღეში`; };
const initials = name => name.split(' ').map(p => p[0]).join('').slice(0, 2);
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const dur = (a, b) => { const m = toMin(b) - toMin(a), h = Math.floor(m / 60), r = m % 60; return m <= 120 ? `${m} წთ` : `${h} სთ${r ? ` ${r} წთ` : ''}`; };
const timeCol = s => `<span class="time">${s.start}<small>${s.end}</small></span>`;
const overlap = (a, b) => a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);

/* ---------- Icons ---------- */
const sv = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  today: sv('<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  study: sv('<path d="M2 8.5 12 4l10 4.5-10 4.5z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/>'),
  office: sv('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>'),
  career: sv('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'),
  bell: sv('<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  minus: sv('<path d="M5 12h14"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  share: sv('<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>'),
  wallet: sv('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>'),
  cup: sv('<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 3v2M11 3v2"/>'),
  lock: sv('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  shield: sv('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  gift: sv('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8c-1.5-3-5-4-5.5-1.5S9 8 12 8zM12 8c1.5-3 5-4 5.5-1.5S15 8 12 8z"/>'),
  x: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
  qr: sv('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18v2h2M18 18h2v2h-2z"/>'),
  globe: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
  book: sv('<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3"/>'),
  campus: sv('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  up: sv('<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>'),
  heart: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  edit: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  send: sv('<path d="M4 12 20 4l-6 16-3-7z"/>'),
  ai: sv('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>'),
  check: sv('<path d="M5 12.5 10 17 19 7"/>'),
  swap: sv('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'),
  doc: sv('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>'),
  cal: sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  chat: sv('<path d="M4 5h16v11H9l-5 4z"/>'),
  money: sv('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  star: sv('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  users: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .6 3.3 2.4 3.5 5.5"/>'),
  tag: sv('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'),
  mic: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  clip: sv('<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7"/>'),
  mentor: sv('<circle cx="12" cy="7" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>')
};

/* ---------- Grades ---------- */
const letter = p => p >= 91 ? 'A' : p >= 81 ? 'B' : p >= 71 ? 'C' : p >= 61 ? 'D' : p >= 51 ? 'E' : p >= 41 ? 'FX' : 'F';
const GP = { A: 4, B: 3.2, C: 2.4, D: 1.6, E: 0.8, FX: 0, F: 0 };
const LEVEL = { A: 'მაღალი', B: 'საშუალო', C: 'საბაზისო', D: 'საბაზისო', E: 'საბაზისო' };

/* ---------- State ---------- */
const displayDay = () => { const g = T0.getDay(); return g === 0 || g === 6 ? 1 : g; };

const STATE_V = 6;
const load = () => { try { const raw = localStorage.getItem(CONFIG.storeKey); const s = raw && JSON.parse(raw); return s && s.v === STATE_V ? s : null; } catch { return null; } };
/* saved data fills in any field a newer version added, so an update never breaks a returning student */
const hydrate = saved => { const base = seed(); return saved ? { ...base, ...saved, settings: { ...base.settings, ...saved.settings } } : base; };
const save = () => { try { localStorage.setItem(CONFIG.storeKey, JSON.stringify(S)); } catch { /* storage unavailable: demo continues in memory */ } };

const ui = { tab: 'today', stack: [], typing: null, busy: {} };

/* ---------- Derived data ---------- */
const mySlots = () => SLOTS.filter(s => !s.sec || S.sec[s.c] === s.sec);
const slotsOn = day => mySlots().filter(s => s.day === day).sort((a, b) => toMin(a.start) - toMin(b.start));
const roomOf = s => S.changes[s.id]?.to || s.room;
const gradeList = () => Object.entries(S.grades).map(([c, p]) => ({ c, p, l: letter(p) }));
const gpa = () => { const g = gradeList(); const cr = g.reduce((a, x) => a + COURSES[x.c].ects, 0); return cr ? g.reduce((a, x) => a + GP[x.l] * COURSES[x.c].ects, 0) / cr : 0; };
const credits = () => gradeList().filter(x => x.p >= 51).reduce((a, x) => a + COURSES[x.c].ects, 0) + 60;
const skills = () => gradeList().filter(x => x.p >= 71).flatMap(x => (S.skillMap[x.c] || []).map(name => ({ name, level: LEVEL[x.l], grade: x.l, course: x.c })))
  .sort((a, b) => GP[b.grade] - GP[a.grade]);
const myThread = () => S.threads.find(t => t.mine);
const unreadNotifs = () => S.notifs.filter(n => !n.read).length;
const jobFits = j => !j.slots.length || j.slots.every(js => !mySlots().some(s => overlap(s, js)));

/* ---------- Capabilities (Claude runtime) ---------- */
let samplePromise = null, downloadsPromise = null;
const cap = name => { try { return window.claude && typeof window.claude.use === 'function' ? window.claude.use(name).catch(() => null) : Promise.resolve(null); } catch { return Promise.resolve(null); } };
const getSample = () => (samplePromise ||= cap('sample'));
const getDownloads = () => (downloadsPromise ||= cap('downloads'));
/* model text uses the app's punctuation: no em dashes */
const tidy = t => t.replace(/(\d)\s*[–—]\s*(\d)/g, '$1-დან $2-მდე').replace(/\s+[–—-]\s+|\s*[–—]\s*/g, ', ').replace(/,\s*([.,])/g, '$1');
async function ask(input, fallback, opts = {}) {
  const sample = await getSample();
  if (!sample) return { text: fallback(), ai: false };
  try { const r = await sample(input, { modelTier: 'quick', cache: false, ...opts }); return { text: tidy((r && r.text || '').trim()) || fallback(), ai: true }; }
  catch (e) { return { text: fallback(), ai: false, err: e && e.code }; }
}
const parseJSON = t => { try { const m = String(t).match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
/* outside the Claude runtime, a plain browser download */
function downloadBlob(filename, data) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function saveFile(filename, data) {
  const dl = await getDownloads();
  try { if (dl) await dl.save({ filename, data }); else downloadBlob(filename, data); toast('ფაილი შენახულია'); return true; }
  catch (e) { toast(e && e.code === 'declined' ? 'შენახვა გაუქმდა' : 'ფაილი ვერ შეინახა'); return false; }
}

/* ---------- Feedback ---------- */
function toast(msg) {
  const box = document.getElementById('toast');
  const el = document.createElement('div'); el.textContent = msg; box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
/* a notification always opens what it is about: a tab, or a screen (with its id) */
function pushNotif(text, go, id) { S.notifs.unshift({ id: uid(), text, ts: Date.now(), read: false, go, ref: id }); }
function notify(text, go, id) { pushNotif(text, go, id); toast(text); }
const later = (ms, fn) => setTimeout(() => { fn(); save(); render(); }, ms);

/* ---------- Shared view parts ---------- */
function header() {
  const top = ui.stack.at(-1);
  if (top) return `<header class="top nav"><button class="back" data-a="back" aria-label="უკან: ${esc(backLabel())}">${IC.back.replace('<svg', '<svg width="24" height="24"')}${navTitle(top) ? '' : `<span class="back-l">${esc(backLabel())}</span>`}</button>${navTitle(top)}</header>`;
  const n = unreadNotifs(), chats = mgrUnread() + dmUnread();
  return `<header class="top"><div class="wordmark"><span class="mk" aria-hidden="true">კ</span>${esc(CONFIG.app)}</div>
  <div class="top-act"><button class="icon-btn" data-a="open" data-v="inbox" aria-label="ჩატები${chats ? `, ${chats} წაუკითხავი` : ''}">${IC.chat}${chats ? `<span class="dot">${chats}</span>` : ''}</button><button class="icon-btn" data-a="open" data-v="notifs" aria-label="შეტყობინებები${n ? `, ${n} ახალი` : ''}">${IC.bell}${n ? `<span class="dot">${n}</span>` : ''}</button>
  <button class="me-btn" data-a="open" data-v="profile" aria-label="პროფილი">${S.cv.photo ? `<img src="${S.cv.photo}" alt="">` : esc(initials(ME.name))}</button></div></header>`;
}
const TAB_DEF = [['today', 'დღეს', IC.today], ['study', 'სწავლა', IC.study], ['career', 'კარიერა', IC.career], ['money', 'ფინანსები', IC.money], ['campus', 'კამპუსი', IC.campus]];
const tabbar = () => `<nav class="tabs" aria-label="მთავარი ნავიგაცია">${TAB_DEF.map(([id, label, icon]) => `<button data-a="tab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`).join('')}</nav>`;
const backBar = title => { const top = ui.stack.at(-1); if (top) top.title = title; return `<h1 class="page-title">${esc(title)}</h1>`; };
const NAV_FALLBACK = { chat: 'ჩატი', ai: 'AI ასისტენტი', search: 'ძებნა', group: 'საგნის ჩატი' };
const backLabel = () => { const prev = ui.stack.at(-2); return prev ? prev.title || NAV_FALLBACK[prev.v] || SVC[prev.v]?.[1] || 'უკან' : TAB_DEF.find(t => t[0] === ui.tab)[1]; };
const cell = (v, icon, title, sub, id) => `<button class="cell" data-a="open" data-v="${v}"${id ? ` data-id="${esc(id)}"` : ''}><span class="ic">${icon}</span><span class="grow"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`;
const group = cells => `<div class="group">${cells.join('')}</div>`;
function gigCell(g) {
  const st = S.gigs[g.id], fits = freeFor(g.slots);
  const note = st === 'hired' ? ['ok', 'აგიყვანეს'] : st ? ['', 'განაცხადი გაგზავნილია'] : fits ? ['ok', 'ერგება ცხრილს'] : ['warn', 'ემთხვევა ლექციებს'];
  return `<button class="cell" data-a="open" data-v="gig" data-id="${g.id}"><span class="ic">${IC.career}</span><span class="grow"><b>${esc(g.title)}</b><small>${esc(g.dept)}</small><small class="st ${note[0]}">${note[1]}</small></span><span class="trail"><b>${g.rate} ₾</b><small>საათში</small></span><span class="chev" aria-hidden="true">›</span></button>`;
}
const statusPill = s => ({ sent: '<span class="pill blue">გაგზავნილი</span>', review: '<span class="pill warn">განხილვაში</span>', approved: '<span class="pill ok">დადასტურდა</span>', rejected: '<span class="pill red">უარყოფილი</span>', processing: '<span class="pill warn">მზადდება</span>', ready: '<span class="pill ok">მზადაა</span>', requested: '<span class="pill warn">მოთხოვნილია</span>' }[s] || '');
const aiTag = (on = true) => on ? `<span class="ai-tag">${IC.ai} AI</span>` : '';
const typing = () => '<div class="typing" aria-label="იწერება"><i></i><i></i><i></i></div>';
const check = () => IC.check.replace('<svg', '<svg width="14" height="14"');

/* next lecture: today's next one, otherwise the next teaching day's first */
function nextClass() {
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), today = T0.getDay();
  for (let k = 0; k < 7; k++) {
    const day = ((today + k - 1) % 7) + 1; if (day > 5) continue;
    const list = slotsOn(day).filter(s => k > 0 || toMin(s.end) > nowMin);
    if (list.length) return { s: list[0], k, day };
  }
  return null;
}
const dayKey = () => new Date().toISOString().slice(0, 10);
function attSlot() {
  const today = slotsOn(new Date().getDay()), m = new Date().getHours() * 60 + new Date().getMinutes();
  return liveClass() || today.find(s => toMin(s.start) > m) || today.at(-1) || null;
}
function liveClass() {
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  return slotsOn(now.getDay()).find(s => m >= toMin(s.start) - 10 && m <= toMin(s.end)) || null;
}
const attendedNow = s => S.attended[`${s.id}:${dayKey()}`];
function countdown(n) {
  if (!n) return '';
  if (n.k > 0) return n.k === 1 ? 'ხვალ' : WD[n.day];
  const now = new Date(), diff = toMin(n.s.start) - (now.getHours() * 60 + now.getMinutes());
  if (diff <= 0) return 'მიმდინარეობს';
  const h = Math.floor(diff / 60), m = diff % 60;
  return h ? `${h} სთ${m ? ` ${m} წთ` : ''}-ში` : `${m} წუთში`;
}

/* things that need the student, newest first */
function needsYou() {
  const out = [];
  const live = liveClass(); if (live && !attendedNow(live)) out.push({ lead: 'alert', title: `ლექცია მიმდინარეობს: ${COURSES[live.c].name}`, sub: 'დაადასტურე დასწრება QR-ით, +5 XP', v: 'scan' });
  S.invites.filter(i => i.status === 'new').forEach(i => out.push({ lead: '', title: `${i.org.replace(/ \(.+\)/, '')} გიწვევს გასაუბრებაზე`, sub: i.role, v: 'invite', id: i.id }));
  S.tutoring.requests.filter(r => r.status === 'new').forEach(r => out.push({ lead: 'ok', title: `ახალი მოსწავლე: ${r.from}`, sub: r.topic, v: 'tutoring' }));
  S.certs.filter(c => c.status === 'ready' && !c.opened).forEach(c => out.push({ lead: 'ok', title: `${c.typeName} მზადაა`, sub: 'გახსენი ან შეინახე PDF-ად', v: 'cert', id: c.id }));
  const debt = S.pay.find(p => !p.paid); if (debt && daysLeft(debt.due) <= 10) out.push({ lead: 'alert', title: `${debt.label}: ${gel(debt.amount)}`, sub: `გადახდის ვადა ${left(debt.due)}`, v: 'pay' });
  S.clubs.filter(c => c.status === 'active' && c.vote && -daysLeft(c.last) > 30).forEach(c => out.push({ lead: 'warn', title: `${c.name}: ახალი კაპიტნის არჩევა`, sub: `ლიდერი ${-daysLeft(c.last)} დღეა არააქტიურია`, v: 'club', id: c.id }));
  const ex = S.exams[0]; if (ex) out.push({ lead: 'warn', title: `${COURSES[ex.c].name}, გამოცდა`, sub: `${fmtDate(ex.ts)}, ${fmtTime(ex.ts)}`, v: 'exams' });
  FUNDS.filter(f => f.deadline && !S.funds[f.id] && eligible(f.rules) && daysLeft(f.deadline) <= 14).forEach(f => out.push({ lead: 'ok', title: `შეგიძლია მიიღო: ${f.amount}`, sub: `${f.name}, ვადა ${left(f.deadline)}`, v: 'fund', id: f.id }));
  return out;
}

/* ---------- Shared helpers for the new features ---------- */
const myHandle = () => S.settings.fullName ? ME.name : `${ME.first} ${ME.name.split(' ')[1][0]}.`;
const freeFor = slots => !slots.length || slots.every(js => !mySlots().some(s => overlap(s, js)));
const yes = () => `<span class="ok-ic" aria-label="შესრულებულია">${IC.check}</span>`;
const no = () => `<span class="no-ic" aria-label="არ სრულდება">${IC.x}</span>`;
const unknown = () => `<span class="un-ic" aria-label="გადასამოწმებელია">?</span>`;
const ruleMark = v => v === true ? yes() : v === false ? no() : unknown();
const eligible = rules => rules.every(([, f]) => f() === true);
const eligPill = rules => { const r = rules.map(([, f]) => f()); return r.every(x => x === true) ? '<span class="pill ok">შეგიძლია</span>' : r.some(x => x === false) ? '<span class="pill">ჯერ არა</span>' : '<span class="pill warn">შეამოწმე</span>'; };
const seg = (key, items, cur) => `<div class="seg" role="tablist" style="grid-template-columns:repeat(${items.length},minmax(0,1fr))">${items.map(([v, l]) => `<button role="tab" data-a="seg" data-k="${key}" data-v="${v}" aria-selected="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
const spark = (pts, cls = '') => { const max = Math.max(...pts, 100), w = 120, h = 36; const d = pts.map((p, i) => `${(i / (pts.length - 1) * w).toFixed(1)},${(h - p / max * h).toFixed(1)}`).join(' '); return `<svg class="spark ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${d}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; };
const toggle = (a, on, label, id = '') => `<button class="switch-row" data-a="${a}"${id ? ` data-id="${id}"` : ''} role="switch" aria-checked="${on}"><span class="grow">${label}</span><span class="switch"></span></button>`;

/* week availability: busy blocks in ink, wanted hours outlined in accent */
function weekGrid(busy, want = []) {
  const pos = s => `top:${((toMin(s.start) - 540) / 720 * 100).toFixed(1)}%;height:${((toMin(s.end) - toMin(s.start)) / 720 * 100).toFixed(1)}%`;
  return `<div class="week" aria-label="კვირის დაკავებულობა"><div class="week-hours"><span>09</span><span>15</span><span>21</span></div>${[1, 2, 3, 4, 5].map(d => `<div class="week-day"><div class="week-col">${busy.filter(s => s.day === d).map(s => `<i class="busy" style="${pos(s)}"></i>`).join('')}${want.filter(s => s.day === d).map(s => `<i class="want${busy.some(b => overlap(b, s)) ? ' clash' : ''}" style="${pos(s)}"></i>`).join('')}</div><small>${WD[d].slice(0, 3)}</small></div>`).join('')}</div>`;
}

/* QR: real code when the library loaded, a framed code otherwise */
function qrSvg(text, ecc = 'M') {
  try { if (window.qrcode) { const q = window.qrcode(0, ecc); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } } catch { /* fall through */ }
  return `<div class="qr-fallback">${esc(text.split(':').pop())}</div>`;
}
const ID_STEP = 30000;
const leftIn = step => step / 1000 - Math.floor(Date.now() / 1000) % (step / 1000);
/* screens by name: each feature file registers its own tabs and sub-screens below its code */
const SUB = {};
const TABS = {};
/* chat-style screens show their title in the navigation bar instead of a large heading */
function navTitle(top) {
  if (!top) return '';
  if (top.v === 'chat') return `<span class="nav-who"><span class="avatar on sm">${esc(initials(MANAGER.name))}</span><span><b>${esc(MANAGER.name)}</b><small>მენეჯერი, ონლაინ</small></span></span>`;
  if (top.v === 'ai') return `<span class="nav-who"><span class="avatar sm ai">${IC.ai}</span><span><b>AI ასისტენტი</b><small>დებულების მიხედვით</small></span></span>`;
  if (top.v === 'dm') { const d = S.dms.find(x => x.id === top.id); return d ? `<span class="nav-who"><span class="avatar sm">${esc(initials(d.who))}</span><span><b>${esc(d.who)}</b><small>${esc(UNIS[d.uni])}, ვერიფიცირებული</small></span></span>` : ''; }
  if (top.v === 'group') return `<span class="nav-who"><span><b>${esc(COURSES[top.id]?.name || '')}</b><small>საგნის ჩატი</small></span></span>`;
  if (top.v === 'interview' && S.interview) { const j = JOBS.find(x => x.id === S.interview.job); return `<span class="nav-who"><span><b>გასაუბრება</b><small>${esc(j.title)}</small></span></span>`; }
  return '';
}


/* ---------- Render ---------- */
let lastKey = '', lastDepth = 0;
let recovered = false;
function render() {
  try { draw(); } catch (e) {
    if (recovered) throw e;
    recovered = true; try { localStorage.removeItem(CONFIG.storeKey); } catch { /* storage unavailable */ }
    S = seed(); seedRoomChange(); Object.assign(ui, { tab: 'today', stack: [], busy: {} }); draw();
  }
}
function draw() {
  const app = document.getElementById('app');
  const top = ui.stack.at(-1);
  if (!ui.started) { app.innerHTML = vStart(); return; }
  if (ui.signedOut) { app.innerHTML = vSignedOut(); return; }
  const body = top ? SUB[top.v](top.id) : TABS[ui.tab]();
  const showTabs = !top;
  const key = ui.tab + ui.stack.length + (top ? top.v : ''), depth = ui.stack.length;
  const anim = key === lastKey ? '' : depth > lastDepth ? ' push' : depth < lastDepth ? ' pop' : ' enter'; lastKey = key; lastDepth = depth;
  document.body.classList.toggle('tabs-on', showTabs);
  app.innerHTML = header() + `<main class="main${showTabs ? '' : ' bare'}${anim}" id="main">${body}</main>` + (showTabs ? tabbar() : '');
  const log = document.getElementById('chatlog'); if (log) log.lastElementChild?.scrollIntoView({ block: 'end' });
  if (top && top.v === 'cert') drawCert(top.id);
  if (anim && top?.v === 'search') document.getElementById('q')?.focus();
  checkBadges(); countXp();
}
function setHash(h) { try { if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h); } catch { /* sandboxed frame: routing stays in memory */ } }
/* every screen has one home tab and, if it is an item, one parent list: back always lands there */
const HOME = { needs: 'today', work: 'money', funds: 'money', news: 'campus', certNew: 'study', appNew: 'study', scan: 'study', recNew: 'career', postNew: 'campus', clubNew: 'campus', course: 'study', tutor: 'study', exams: 'study', calendar: 'study', wallet: 'study', share: 'study', verify: 'study', canteen: 'campus', order: 'campus', electives: 'study', swap: 'study', grades: 'study', cert: 'study', app: 'study', requests: 'study', abroad: 'study', abroadItem: 'study', pay: 'money', perks: 'campus', gig: 'money', tutoring: 'money', fund: 'money', cv: 'career', talent: 'career', challenges: 'career', challenge: 'career', invite: 'career', rec: 'career', recs: 'career', job: 'career', jobs: 'career', club: 'campus', clubs: 'campus', events: 'campus', community: 'campus', post: 'campus', rewards: 'campus', voucher: 'campus', ticket: 'campus' };
const PARENT = { gig: 'work', tutoring: 'work', fund: 'funds', rec: 'recs', job: 'jobs', club: 'clubs', post: 'community', cert: 'requests', app: 'requests', abroadItem: 'abroad', voucher: 'rewards', challenge: 'challenges', share: 'wallet', order: 'canteen', dm: 'inbox' };
function land(v, id) {
  if (TABS[v]) return setTab(v);
  if (HOME[v]) { ui.tab = HOME[v]; setHash(ui.tab); }
  ui.stack = PARENT[v] ? [{ v: PARENT[v] }, { v, id }] : [{ v, id }];
  pushNav(); window.scrollTo(0, 0); render();
}
/* each screen is a history entry, so the phone's own back gesture and button work */
function pushNav() { try { history.pushState({ kampusi: ui.stack.length }, ''); } catch { /* sandboxed frame: the in-app back button still works */ } }
function go(v, id) { ui.stack.push({ v, id }); pushNav(); window.scrollTo(0, 0); render(); }
function setTab(t) { ui.tab = t; ui.stack = []; setHash(t); window.scrollTo(0, 0); render(); }

/* ---------- Roles sheet ---------- */
let sheetReturn = null;
function openSheet(html) { const s = document.getElementById('sheet'); if (!s.innerHTML) sheetReturn = document.activeElement; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; s.firstElementChild.focus({ preventScroll: true }); }
function closeSheet() { const s = document.getElementById('sheet'); if (!s.innerHTML) return; s.innerHTML = ''; sheetReturn?.focus?.({ preventScroll: true }); sheetReturn = null; }


/* ---------- Signatures: certificates, the student ID and attendance codes are signed, any phone can check them ---------- */
/* demo keys: in production the university server signs and the private key never reaches a phone */
const UNI_KEY = {"kty": "EC", "crv": "P-256", "x": "16kua_i0cjsIxh5Obf77MM9hOFwG7G4eNOUwiHEibS0", "y": "EYK4R02_2M-HHUemreNYhomiJs0xIAfu_kV0SiHPUEs", "d": "8y8_JA6IvakrVkDq_9ytKnrPxUuAE253whr_g7ZHF08"};
const ATT_PUB = {"kty": "EC", "crv": "P-256", "x": "g5ZY1yr9FRL6NmEOL2IknJBYQpl9BvRXxHMw882tO2E", "y": "IxrKvr-S48vA8yyNK1tvHLcosxDxTqsHdQJ5xOBfV8g"};
const PUBLIC_BASE = /\.github\.io$/.test(location.hostname) || location.protocol === 'file:' ? new URL('.', location.href).href : 'https://maxarasgit.github.io/kampusi/';
const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const keyCache = {};
const canSign = () => !!(window.crypto && crypto.subtle);
async function ecKey(jwk, use) { const id = jwk.x + use; return keyCache[id] ||= crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [use]); }
async function signToken(obj, extra) {
  const data = new TextEncoder().encode(JSON.stringify(obj));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await ecKey(UNI_KEY, 'sign'), data));
  return `${b64u(data)}.${b64u(sig)}${extra ? `.${extra}` : ''}`;
}
async function verifyToken(token, jwk) {
  try {
    const [p, s] = token.split('.'), data = unb64u(p);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await ecKey(jwk, 'verify'), unb64u(s), data);
    return ok ? JSON.parse(new TextDecoder().decode(data)) : null;
  } catch { return null; }
}
const loaded = {};
const loadLib = src => loaded[src] ||= new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => { delete loaded[src]; no(new Error(src)); }; document.head.appendChild(el); });

/* ---------- Actions ---------- */
const A = {
  tab: el => setTab(el.dataset.v),
  start: () => {
    ui.started = true; ui.tab = 'today'; ui.stack = []; setHash('today'); window.scrollTo(0, 0); document.getElementById('app').innerHTML = skeleton();
    setTimeout(() => { render(); if (pendingAtt) { const t = pendingAtt; pendingAtt = ''; go('scan'); attCheck(`#a=${t}`, 6); } }, 350);
  },
  open: el => { if (el.dataset.v === 'rewards') ui.offers = 'xp'; if (el.dataset.v === 'chat') myThread().readAt = Date.now(); if (el.dataset.v === 'dm') { const d = S.dms.find(x => x.id === el.dataset.id); if (d) d.unread = 0; } if (el.dataset.v === 'cert') { const c = S.certs.find(x => x.id === el.dataset.id); if (c) c.opened = true; } save(); go(el.dataset.v, el.dataset.id); },
  back: () => { ui.stack.pop(); window.scrollTo(0, 0); render(); if (history.state?.kampusi) { ignorePop++; history.back(); } },
  closeSheet: () => closeSheet(),
  reset: () => { try { localStorage.removeItem(CONFIG.storeKey); } catch { /* storage unavailable */ } S = seed(); seedRoomChange(); Object.assign(ui, { tab: 'today', stack: [], typing: null, busy: {} }); closeSheet(); setHash('today'); render(); toast('ლოკალური მონაცემები გასუფთავდა'); },
  copy: async el => { try { await navigator.clipboard.writeText(el.dataset.text); toast('დაკოპირდა'); } catch { toast(el.dataset.text); } },
  seg: el => { const k = el.dataset.k, v = el.dataset.v; if (k === 'tt') { const c = ui.stack.at(-1)?.id; ui.tt = { ...ui.tt, [c]: v }; } else ui[k] = v; render(); },
};

/* ---------- Forms ---------- */
const F = {};
const buzz = () => { try { navigator.vibrate?.(12); } catch { /* not supported */ } };

/* ---------- Interaction details: transitions, pull to refresh, first load ---------- */
/* ---------- Touch: edge swipe goes back, flashcards swipe right for known, left for not yet ---------- */
const standalone = () => !!(navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches);
function gestures() {
  let x0 = null, y0 = 0, card = null, edge = false;
  addEventListener('touchstart', e => {
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; card = e.target.closest('.fcard'); edge = !card && standalone() && ui.stack.length > 0 && x0 < 28 && !document.getElementById('sheet').innerHTML;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (x0 === null) return; const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (card && Math.abs(dx) > Math.abs(dy)) { card.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`; card.classList.toggle('yes', dx > 60); card.classList.toggle('no', dx < -60); }
    if (edge) { const m = document.getElementById('main'); if (m && dx > 0) m.style.transform = `translateX(${Math.min(dx, 140) / 2}px)`; }
  }, { passive: true });
  addEventListener('touchend', e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (card) { card.style.transform = ''; card.classList.remove('yes', 'no'); if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { const b = document.querySelector(`[data-a=fcMark][data-v="${dx > 0 ? 1 : 0}"]`); b && b.click(); } card = null; return; }
    if (edge) { const m = document.getElementById('main'); if (m) m.style.transform = ''; if (dx > 90 && Math.abs(dy) < 60) A.back(); edge = false; }
  });
}
/* ---------- Celebration: only for real achievements ---------- */
const reduceMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function celebrate() {
  if (reduceMotion()) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['#2457f5', '#16834a', '#f5a524', '#e5484d', '#0b0c0e'];
  box.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * .25}s;--dx:${(Math.random() - .5) * 160}px;--r:${Math.random() * 720 - 360}deg"></i>`).join('');
  document.body.appendChild(box); buzz(); setTimeout(() => box.remove(), 1800);
}
/* XP numbers count up to their new value instead of jumping */
function countXp() {
  const el = document.querySelector('[data-xp]'), to = S.xp, from = ui.shownXp ?? to; ui.shownXp = to;
  if (!el || from === to || reduceMotion()) return;
  const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 700), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = num(v); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function pullToRefresh() {
  let y0 = null, dy = 0; const ind = document.createElement('div'); ind.id = 'ptr'; ind.innerHTML = '<i></i>'; document.body.appendChild(ind);
  addEventListener('touchstart', e => { y0 = scrollY === 0 && !ui.stack.length && !ui.signedOut ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, Math.min(110, e.touches[0].clientY - y0)); ind.style.transform = `translate(-50%, ${dy - 50}px)`; ind.classList.toggle('ready', dy > 70); }, { passive: true });
  addEventListener('touchend', () => {
    if (y0 === null) return; y0 = null;
    if (dy > 70) { ind.classList.add('spin'); setTimeout(() => { ind.classList.remove('spin', 'ready'); ind.style.transform = ''; render(); toast('განახლდა'); }, 800); }
    else { ind.style.transform = ''; ind.classList.remove('ready'); }
  });
}
const skeleton = () => `<header class="top"><div class="sk" style="width:110px;height:24px"></div><div class="sk" style="width:150px;height:40px;border-radius:20px"></div></header><main class="main"><div class="sk" style="width:45%;height:14px"></div><div class="sk" style="width:70%;height:30px;margin-top:8px"></div><div class="sk" style="height:210px;margin-top:16px;border-radius:18px"></div><div class="sk" style="width:40%;height:20px;margin-top:32px"></div><div class="sk" style="height:190px;margin-top:12px"></div></main>`;

/* ---------- Wiring ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) { if (e.target.id === 'sheet') closeSheet(); return; }
  if (el.tagName === 'INPUT') return;
  const fn = A[el.dataset.a]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.a === 'cvPhoto' && el.files[0]) cvPhotoPick(el.files[0]);
  if (el.dataset.a === 'attPhoto' && el.files[0]) { attPhoto(el.files[0]); el.value = ''; }
  if (el.dataset.a === 'pickFile') { el.parentElement.querySelector('span').textContent = el.files[0]?.name || 'ფაილის მიმაგრება'; el.parentElement.classList.toggle('has', !!el.files[0]); }
  if (el.dataset.a === 'attach' && el.files[0]) {
    const file = el.files[0]; if (!file.type.startsWith('image/')) { toast('აირჩიე სურათი'); return; }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const max = 640, k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); studentSend('', c.toDataURL('image/jpeg', 0.7)); };
    img.onerror = () => { URL.revokeObjectURL(url); toast('ფოტო ვერ ჩაიტვირთა'); };
    img.src = url;
  }
});
document.addEventListener('input', e => { if (e.target.dataset.search === undefined) return; ui.q = e.target.value; document.getElementById('searchResults').innerHTML = searchResults(ui.q); });
document.addEventListener('submit', e => { const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault(); const fn = F[f.dataset.f]; if (fn) fn(f); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && !e.shiftKey && e.target.tagName === 'TEXTAREA' && e.target.closest('.composer')) { e.preventDefault(); e.target.form.requestSubmit(); }
});
function fromHash() {
  const h = location.hash.slice(1);
  if (TABS[h]) { ui.tab = h; ui.stack = []; }
}

window.addEventListener('hashchange', () => { fromHash(); render(); });
let ignorePop = 0;
window.addEventListener('popstate', () => { if (ignorePop > 0) { ignorePop--; return; } if (document.getElementById('sheet').innerHTML) { closeSheet(); return; } if (ui.stack.length) { ui.stack.pop(); window.scrollTo(0, 0); render(); } });
