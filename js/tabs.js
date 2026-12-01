/* Home tabs: today, study, career, money, campus, their service tiles and the first screen. */
/* first screen of every visit: the product itself, in a few live cards */
function vStart() {
  const n = nextClass(), c = n && n.s;
  return `<div class="splash">
  <div class="splash-top"><span class="mk" aria-hidden="true">კ</span><b>${esc(CONFIG.app)}</b></div>
  <div class="stage" aria-hidden="true">
    <div class="fl l"><b class="fl-time">${c ? c.start : '12:00'}</b><span><small>შემდეგი ლექცია</small><b>${esc(c ? COURSES[c.c].short || COURSES[c.c].name : 'ვებ-დეველოპმენტი')}</b><small>ოთახი ${esc(c ? roomOf(c) : '412')}</small></span></div>
    <div class="fl r"><span class="fl-ic ok">${IC.check}</span><span><b>ცნობა მზადაა</b><small>QR-კოდით, 40 წამში</small></span></div>
    <div class="fl l"><span class="fl-ic ink">${IC.ai}</span><span><b>AI ასისტენტი</b><small>ხვალ ლექცია 412-ე ოთახშია</small></span></div>
    <div class="fl r"><span class="fl-ic blue">${IC.gift}</span><span><b>+30 XP</b><small>კლუბების ფესტივალი</small></span></div>
  </div>
  <div class="splash-copy"><h1>მთელი უნივერსიტეტი ერთ აპში</h1><p>ლექციები, საბუთები, ფინანსები და კარიერა. ყველაფერი, რაც სტუდენტს სჭირდება.</p></div>
  <div class="splash-foot"><button class="btn block" data-a="start">დაწყება</button><small>${esc(CONFIG.uni)}</small></div></div>`;
}
/* ---------- Navigation model: every feature has one home and one tile ---------- */
const SVC = {
  calendar: [IC.cal, 'კალენდარი'], exams: [IC.doc, 'გამოცდები'], grades: [IC.star, 'ნიშნები'], wallet: [IC.wallet, 'დოკუმენტები'],
  swap: [IC.swap, 'ჯგუფის გაცვლა'], electives: [IC.book, 'არჩევითი საგნები'], abroad: [IC.globe, 'სწავლა უცხოეთში'], scan: [IC.qr, 'დასწრება'],
  jobs: [IC.career, 'ვაკანსიები'], challenges: [IC.up, 'გამოწვევები'], cv: [IC.doc, 'CV'], interview: [IC.mic, 'გასაუბრება'], mentors: [IC.mentor, 'მენტორები'], recos: [IC.share, 'რეკომენდაციები'],
  work: [IC.career, 'სამუშაო'], funds: [IC.money, 'დაფინანსება'], pay: [IC.wallet, 'საფასური'],
  events: [IC.star, 'ღონისძიებები'], canteen: [IC.cup, 'სასადილო'], community: [IC.chat, 'ბლოგი'], clubs: [IC.users, 'კლუბები'], rewards: [IC.gift, 'შეთავაზებები'], news: [IC.bell, 'სიახლეები'],
  chat: [IC.chat, 'მენეჯერი'], ai: [IC.ai, 'AI ასისტენტი'], inbox: [IC.chat, 'ჩატები'], profile: [IC.qr, 'სტუდენტის ID']
};
const svcGrid = (keys, badges = {}, label) => `<nav class="svc cols-${keys.length % 4 === 0 ? 4 : 3}" aria-label="${esc(label)}">${keys.map(k => `<button data-a="open" data-v="${k}"><span class="sc-ic">${SVC[k][0]}${badges[k] ? `<span class="dot">${badges[k]}</span>` : ''}</span><span>${SVC[k][1]}</span></button>`).join('')}</nav>`;
const SHORTCUT_MAX = 4;
const managerCard = () => { const n = mgrUnread(); return `<button class="card link mgr-card" data-a="open" data-v="chat"><span class="avatar on">${esc(initials(MANAGER.name))}</span><span class="grow"><b>${esc(MANAGER.first)}</b><small class="${n ? 'st ok' : ''}">${n ? 'ახალი შეტყობინება' : 'მენეჯერი, ონლაინ'}</small></span><span class="mgr-cta">${IC.chat}მიწერე</span></button>`; };
const askBar = () => `<button class="ask-bar" data-a="open" data-v="search"><span class="ask-ic">${IC.ai}</span><span>მოძებნე ან ჰკითხე AI-ს</span>${IC.search}</button>`;
const needRow = x => `<button class="item" data-a="open" data-v="${x.v}"${x.id ? ` data-id="${x.id}"` : ''}><span class="lead ${x.lead}"></span><span class="grow"><span class="t">${esc(x.title)}</span><small class="clamp">${esc(x.sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`;

function vToday() {
  const n = nextClass(), s = n && n.s, ch = s && S.changes[s.id];
  const dd = n ? n.day : displayDay(), isToday = dd === T0.getDay();
  const rest = slotsOn(dd).filter(x => !s || x.id !== s.id).length;
  const needs = needsYou(), done = s && n.k === 0 && attendedNow(s);
  return `<p class="eyebrow">${WD[T0.getDay()]}, ${fmtDate(Date.now())}</p><h1>გამარჯობა, ${esc(ME.first)}</h1>
  ${askBar()}
  ${s ? `<div class="ticket"><button class="tk-top" data-a="open" data-v="course" data-id="${s.c}" aria-label="შემდეგი ლექცია: ${esc(COURSES[s.c].name)}">
    <span class="tk-label"><span>შემდეგი ლექცია</span><span class="count"><i aria-hidden="true"></i><span data-countdown>${esc(countdown(n))}</span></span></span>
    <span class="tk-time">${s.start}<span>${dur(s.start, s.end)}</span></span>
    <span class="tk-course">${esc(COURSES[s.c].name)}</span></button>
    <div class="tk-bottom"><div class="tk-cell"><small>ოთახი</small><b>${ch ? `<s>${esc(s.room)}</s>${esc(ch.to)}<span class="stamp">შეიცვალა</span>` : esc(s.room)}</b></div>
    <div class="tk-cell"><small>${esc(s.type)}</small><b>${esc(LECTURERS[COURSES[s.c].lect].name)}</b></div></div>
    ${n.k === 0 ? (done ? `<div class="tk-att ok">${IC.check}დასწრება დადასტურდა, ${fmtTime(done)}</div>` : `<button class="tk-att" data-a="open" data-v="scan">${IC.qr}დასწრების დადასტურება</button>`) : ''}
    <button class="tk-more" data-a="open" data-v="calendar"><span>${rest ? `${isToday ? 'დღეს' : WD[dd]} კიდევ ${rest} ლექცია` : `${isToday ? 'დღეს' : WD[dd]} სხვა ლექცია არ გაქვს`}</span><span>კალენდარი<span class="chev" aria-hidden="true">›</span></span></button></div>` : '<div class="card empty">ამ კვირაში ლექციები აღარ გაქვს.</div>'}
  <h2>სწრაფი წვდომა<button class="more" data-a="scEdit">შეცვლა</button></h2>${svcGrid(S.shortcuts, {}, 'სწრაფი წვდომა')}
  ${managerCard()}
  ${needs.length ? `<h2>შენ გელოდება<span class="count">${needs.length}</span>${needs.length > 3 ? '<button class="more" data-a="open" data-v="needs">ყველა</button>' : ''}</h2><div class="list">${needs.slice(0, 3).map(needRow).join('')}</div>` : ''}`;
}
function vNeeds() {
  const needs = needsYou();
  return backBar('შენ გელოდება') + (needs.length ? `<div class="list">${needs.map(needRow).join('')}</div>` : '<div class="card empty">ყველაფერი მოგვარებულია.</div>');
}
function vStudy() {
  const g = gpa(), cr = credits(), cur = Object.entries(COURSES).filter(([k, c]) => c.current && !(k in S.grades));
  return `<h1 class="sr-only">სწავლა</h1>
  <button class="card link" data-a="open" data-v="grades"><div class="stat-row"><div><small>GPA</small><div class="stat">${g.toFixed(2)}</div></div><div><small>კრედიტი</small><div class="stat">${cr}<span class="stat-of">/240</span></div></div></div>
  <div class="bar"><i style="width:${Math.round(cr / 240 * 100)}%"></i></div>
  <div class="row between"><small>${g < 3.5 ? `სტიპენდიამდე (3.5) გაკლია ${(3.5 - g).toFixed(2)}` : 'სტიპენდიის ზღვარი დაკმაყოფილებულია'}</small><span class="chev" aria-hidden="true">›</span></div></button>
  ${svcGrid(['calendar', 'exams', 'copilot', 'wallet', 'scan', 'grades', 'swap', 'electives', 'abroad'], {}, 'სწავლის სერვისები')}
  <h2>ამ სემესტრის საგნები</h2><div class="list">${cur.map(([k, c]) => {
    const abs = S.absences[k] || 0, rd = readiness(k);
    return `<button class="item" data-a="open" data-v="course" data-id="${k}"><span class="ring" style="--p:${rd}" aria-label="მზადყოფნა ${rd}%"><b>${rd}<i>%</i></b></span><span class="grow"><span class="t">${esc(c.short || c.name)}</span><small>${esc(LECTURERS[c.lect].name)}${abs >= 4 ? `, <span class="warn-text">${abs} გაცდენა</span>` : ''}</small></span><span class="score"><span>${S.midterms[k]}<small>/30</small></span><small class="score-lbl">შუალედური</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  }).join('')}</div><p class="note">წრე აჩვენებს გამოცდისთვის მზადყოფნას AI რეპეტიტორის ბარათებითა და ტესტებით.</p>`;
}
function vCareer() {
  const sk = skills(), inv = S.invites.filter(i => i.status !== 'declined');
  return `<h1 class="sr-only">კარიერა</h1>
  <button class="card link talent-card" data-a="open" data-v="talent">
  <div class="row between"><span><small>პროფილი კომპანიებისთვის</small><b class="tc-state${S.talent.visible ? ' on' : ''}"><i></i>${S.talent.visible ? 'კომპანიები გხედავენ' : 'დამალულია'}</b></span><span class="chev" aria-hidden="true">›</span></div>
  <div class="tc-stats"><div><span class="stat md">${S.talent.visible ? S.talent.views : 0}</span><small>ნახვა ამ კვირაში</small></div><div><span class="stat md">${S.talent.visible ? S.talent.searches : 0}</span><small>ძიებაში გამოჩნდი</small></div><div><span class="stat md">${sk.length}</span><small>უნარი დადასტურდა</small></div></div>
  <div class="tc-skills">${sk.slice(0, 3).map(s => `<span>${esc(s.name)}</span>`).join('')}${sk.length > 3 ? `<span class="more-n">+${sk.length - 3}</span>` : ''}</div></button>
  ${svcGrid(['jobs', 'challenges', 'cv', 'interview', 'mentors', 'recos'], {}, 'კარიერის სერვისები')}
  ${inv.length ? `<h2>მოწვევები გასაუბრებაზე</h2><div class="list">${inv.map(i => `<button class="item" data-a="open" data-v="invite" data-id="${i.id}"><span class="avatar sq">${esc(i.org.slice(0, 1))}</span><span class="grow"><span class="t">${esc(i.org.replace(/ \(.+\)/, ''))}</span><small>${esc(i.role)}</small></span>${i.status === 'accepted' ? `<span class="pill ok">${fmtDate(i.slot)}, ${fmtTime(i.slot)}</span>` : '<span class="pill blue">ახალი</span>'}</button>`).join('')}</div>` : ''}`;
}
function vMoney() {
  const st = moneyStats(), debt = S.pay.find(p => !p.paid), req = S.tutoring.requests.filter(r => r.status === 'new').length;
  const soon = FUNDS.filter(f => f.deadline && !S.funds[f.id] && eligible(f.rules)).sort((a, b) => a.deadline - b.deadline).slice(0, 2);
  return `<h1 class="sr-only">ფინანსები</h1>
  <button class="card link money" data-a="open" data-v="work"><small>${MONTHS[new Date().getMonth()]}</small><div class="stat-row"><div><small>გამოიმუშავე</small><div class="stat md">${gel(S.money.earned)}</div></div><div><small>დაზოგე</small><div class="stat md">${gel(S.money.saved)}</div></div></div>
  <div class="row between divider"><span class="grow"><b>თვეში კიდევ ${gel(st.potential)} შეგიძლია გამოიმუშაო კამპუსზე</b><small>უნივერსიტეტის ${st.fits} სამუშაო ერგება შენს ცხრილს</small></span><span class="chev" aria-hidden="true">›</span></div></button>
  ${svcGrid(['work', 'funds', 'pay'], { work: req }, 'ფინანსების სერვისები')}
  ${debt || soon.length ? `<h2>მოახლოებული ვადები</h2><div class="list">${debt ? `<button class="item" data-a="open" data-v="pay"><span class="lead ${daysLeft(debt.due) <= 10 ? 'alert' : ''}"></span><span class="grow"><span class="t">${esc(debt.label)}: ${gel(debt.amount)}</span><small>გადახდა ${left(debt.due)}</small></span><span class="chev" aria-hidden="true">›</span></button>` : ''}${soon.map(f => `<button class="item" data-a="open" data-v="fund" data-id="${f.id}"><span class="lead ok"></span><span class="grow"><span class="t">${esc(f.name)}</span><small>${esc(f.amount)}, განაცხადი ${left(f.deadline)}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>` : ''}`;
}
function vWork() {
  const req = S.tutoring.requests.filter(r => r.status === 'new').length;
  return backBar('სამუშაო უნივერსიტეტში') + `<p class="sub">${esc(CONFIG.uni)} სტუდენტებს ანაზღაურებად სამუშაოს სთავაზობს კამპუსზე. საათები შენს ლექციებს ერგება, ხელფასი ყოველთვიურად ირიცხება.</p>
  ${group([`<button class="cell" data-a="open" data-v="tutoring"><span class="ic">${IC.star}</span><span class="grow"><b>რეპეტიტორობის პროგრამა</b><small>საგნები A შეფასებით</small><small class="st ${S.tutoring.on ? 'ok' : ''}">${S.tutoring.on ? (req ? `${req} ახალი მოთხოვნა` : 'ჩართულია') : 'შენს თავისუფალ საათებში'}</small></span><span class="trail"><b>${TUTOR_RATE} ₾</b><small>საათში</small></span><span class="chev" aria-hidden="true">›</span></button>`, ...GIGS.map(gigCell)])}`;
}
function vFunds() {
  const elig = FUNDS.filter(f => eligible(f.rules)).length;
  return backBar('დაფინანსება') + `<p class="sub">სტიპენდიები და გრანტები, შენს GPA-სა და პროგრამასთან შედარებით. ${elig} შეგიძლია მიიღო.</p>
  <div class="list">${FUNDS.map(f => `<button class="item" data-a="open" data-v="fund" data-id="${f.id}"><span class="grow"><span class="t">${esc(f.name)}</span><small>${esc(f.amount)}${f.deadline ? `, ვადა ${left(f.deadline)}` : ''}</small></span>${S.funds[f.id] ? '<span class="pill blue">გაგზავნილი</span>' : eligPill(f.rules)}</button>`).join('')}</div>`;
}
function vCampus() {
  const up = S.events.filter(e => !e.done).sort((a, b) => a.ts - b.ts).slice(0, 2), fresh = S.posts.filter(p => Date.now() - p.ts < DAY).length;
  return `<h1 class="sr-only">კამპუსი</h1>
  ${svcGrid(['events', 'canteen', 'community', 'clubs', 'rewards', 'news'], { community: fresh }, 'კამპუსის სერვისები')}
  <h2>მოახლოებული<button class="more" data-a="open" data-v="events">ყველა</button></h2><div class="stack">${up.map(eventCard).join('')}</div>
  ${blogPreview()}
  ${leagueCard()}`;
}
function vNews() {
  return backBar('სიახლეები') + `<p class="sub">უნივერსიტეტის განცხადებები. AI ამოკლებს, სრული ტექსტი ერთი შეხებით იხსნება.</p><div class="list">${S.feed.map(f => `<details class="item news"><summary><span class="row between"><small>${esc(f.from)}</small><small>${fmtDate(f.ts)}</small></span><span class="feed-ai">${esc(f.ai)}</span><span class="ai-tag">${IC.ai} AI-ის შეჯამება, შეეხე სრულ ტექსტს</span></summary><p class="news-body"><b>${esc(f.title)}.</b> ${esc(f.body)}</p></details>`).join('')}</div>`;
}
function scEditSheet() {
  const groups = [['სწავლა', ['calendar', 'exams', 'copilot', 'wallet', 'scan', 'grades', 'swap', 'electives', 'abroad']], ['კარიერა', ['jobs', 'challenges', 'cv', 'interview', 'mentors', 'recos']], ['ფინანსები', ['work', 'funds', 'pay']], ['კამპუსი', ['events', 'canteen', 'community', 'clubs', 'rewards', 'news']], ['სხვა', ['chat', 'ai', 'inbox', 'profile']]];
  openSheet(`<div class="row between"><h3>სწრაფი წვდომა</h3><span class="pill${S.shortcuts.length === SHORTCUT_MAX ? ' blue' : ''}">${S.shortcuts.length}/${SHORTCUT_MAX}</span></div><p class="muted">აირჩიე ${SHORTCUT_MAX} სერვისი დღეს გვერდისთვის.</p>
  ${groups.map(([g, keys]) => `<small class="pick-h">${g}</small><div class="sc-pick">${keys.map(k => { const on = S.shortcuts.includes(k); return `<button class="chip${on ? ' on' : ''}" data-a="scToggle" data-v="${k}" aria-pressed="${on}">${SVC[k][1]}</button>`; }).join('')}</div>`).join('')}
  <button class="btn block" data-a="closeSheet">მზადაა</button>`);
}

Object.assign(TABS, { today: vToday, study: vStudy, career: vCareer, money: vMoney, campus: vCampus });
Object.assign(SUB, { needs: vNeeds, work: vWork, funds: vFunds, news: vNews });
Object.assign(A, {
  scEdit: () => scEditSheet(),
  scToggle: el => {
    const k = el.dataset.v, i = S.shortcuts.indexOf(k);
    if (i >= 0) { if (S.shortcuts.length === 1) return toast('ერთი მაინც დატოვე'); S.shortcuts.splice(i, 1); }
    else { if (S.shortcuts.length >= SHORTCUT_MAX) S.shortcuts.shift(); S.shortcuts.push(k); }
    save(); render(); scEditSheet();
  },
});
