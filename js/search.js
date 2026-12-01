/* ---------- Search across everything ---------- */
const sectionOf = v => HOME[v] ? TAB_DEF.find(x => x[0] === HOME[v])[1] : ['ai', 'inbox', 'dm', 'chat'].includes(v) ? 'ჩატები' : 'პროფილი';
const PAGES = [['პირადი მენეჯერი', 'chat'], ['ლექციის ჩაწერა და შეჯამება', 'copilot'], ['კალენდარი', 'calendar'], ['სტუდენტის ბარათი Apple და Google Wallet-ში', 'profile'], ['სასადილო', 'canteen'], ['დოკუმენტები', 'wallet'], ['ცნობა QR-კოდით', 'certNew'], ['ახალი განცხადება', 'appNew'], ['სწავლის საფასური', 'pay'], ['შეთავაზებები და ფასდაკლებები', 'rewards'], ['სამუშაო უნივერსიტეტში', 'work'], ['დაფინანსება და სტიპენდიები', 'funds'], ['სიახლეები', 'news'], ['AI ასისტენტი', 'ai'], ['ჯგუფის გაცვლა', 'swap'], ['არჩევითი საგნები', 'electives'], ['CV', 'cv'], ['ჩატები', 'inbox'], ['შეტყობინებების პარამეტრები', 'notifSettings'], ['კონფიდენციალურობა', 'privacy'], ['უსაფრთხოება', 'security'], ['პირადი ინფორმაცია', 'personal'], ['დახმარება', 'help'], ['სტუდენტური ბლოგი', 'community'], ['გამოწვევები', 'challenges'], ['საზღვარგარეთ', 'abroad']];
function searchIndex() {
  const ix = [];
  Object.entries(COURSES).forEach(([k, c]) => ix.push({ g: 'საგნები', t: c.name, sub: `${LECTURERS[c.lect].name}${c.current ? '' : ', დასრულებული'}`, v: c.current ? 'course' : 'grades', id: c.current ? k : '' }));
  Object.values(LECTURERS).forEach(l => { const e = Object.entries(COURSES).find(([, c]) => LECTURERS[c.lect] === l && c.current); ix.push({ g: 'ადამიანები', t: l.name, sub: l.title, v: e ? 'course' : 'grades', id: e ? e[0] : '' }); });
  ix.push({ g: 'ადამიანები', t: MANAGER.name, sub: 'პირადი მენეჯერი', v: 'chat' });
  S.exams.forEach(e => ix.push({ g: 'გამოცდები', t: `${COURSES[e.c].name}, ${e.kind}`, sub: `${fmtDate(e.ts)}, ${fmtTime(e.ts)}, ${e.room}`, v: 'course', id: e.c }));
  Object.entries(MATERIALS).forEach(([c, m]) => m.topics.forEach(tp => ix.push({ g: 'სასწავლო მასალა', t: tp.t, sub: `${COURSES[c].name}, ლექცია ${tp.w}`, v: 'tutor', id: c })));
  S.lectures.forEach(l => ix.push({ g: 'სასწავლო მასალა', t: l.title, sub: `${COURSES[l.c].name}, ლექციის ჩანაწერი`, v: 'lecture', id: l.id }));
  S.dms.forEach(d => ix.push({ g: 'ადამიანები', t: d.who, sub: UNIS[d.uni], v: 'dm', id: d.id }));
  MENTORS.forEach(m => ix.push({ g: 'ადამიანები', t: m.name, sub: m.role, v: 'mentors' }));
  walletDocs().forEach(d => ix.push({ g: 'დოკუმენტები', t: d.t, sub: d.kind, v: d.v, id: d.id || '' }));
  S.events.forEach(e => ix.push({ g: 'ღონისძიებები', t: e.title, sub: `${UNIS[e.uni]}, ${fmtDate(e.ts)}`, v: 'events' }));
  GIGS.forEach(x => ix.push({ g: 'შესაძლებლობები', t: x.title, sub: x.dept, v: 'gig', id: x.id }));
  FUNDS.forEach(x => ix.push({ g: 'შესაძლებლობები', t: x.name, sub: x.amount, v: 'fund', id: x.id }));
  CHALLENGES.forEach(x => ix.push({ g: 'შესაძლებლობები', t: x.title, sub: x.by, v: 'challenge', id: x.id }));
  ABROAD.forEach(x => ix.push({ g: 'შესაძლებლობები', t: x.name, sub: x.kind, v: 'abroadItem', id: x.id }));
  JOBS.filter(j => !j.real).forEach(j => ix.push({ g: 'შესაძლებლობები', t: j.title, sub: j.org, v: 'job', id: j.id }));
  S.clubs.forEach(c => ix.push({ g: 'კამპუსი', t: c.name, sub: c.cat, v: 'club', id: c.id }));
  REWARDS.forEach(r => ix.push({ g: 'კამპუსი', t: r.title, sub: `${num(r.xp)} XP`, v: 'rewards' }));
  MENU.forEach(m => ix.push({ g: 'კამპუსი', t: m.name, sub: `სასადილო, ${lari(m.price)}`, v: 'canteen' }));
  PAGES.forEach(([t, v]) => ix.push({ g: 'გვერდები', t, sub: sectionOf(v), v }));
  return ix;
}
function searchResults(q) {
  q = q.trim().toLowerCase();
  const row = x => `<button class="item" data-a="searchOpen" data-v="${x.v}" data-id="${esc(x.id || '')}" data-t="${esc(x.t)}"><span class="grow"><span class="t">${esc(x.t)}</span><small>${esc(x.sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  if (!q) return `<h2>ჰკითხე AI-ს</h2><div class="chips-wrap">${['ხვალ რა ლექციები მაქვს?', 'ცნობა ბანკისთვის', 'რამდენი გაცდენა მაქვს?', 'რა სტიპენდია შემიძლია?'].map(t => `<button class="chip ai-chip" data-a="aiAskOpen" data-q="${esc(t)}">${IC.ai}${esc(t)}</button>`).join('')}</div>${S.recent.length ? `<h2>ბოლო ძიებები</h2><div class="chips-wrap">${S.recent.map(r => `<button class="chip" data-a="searchFill" data-v="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}<h2>ხშირად ეძებენ</h2><div class="list">${PAGES.slice(0, 5).map(([t, v]) => row({ t, sub: sectionOf(v), v })).join('')}</div>`;
  const hits = searchIndex().filter(x => `${x.t} ${x.sub}`.toLowerCase().includes(q)), raw = (ui.q || q).trim();
  const askRow = `<button class="item ai-row" data-a="aiAskOpen" data-q="${esc(raw)}"><span class="ask-ic">${IC.ai}</span><span class="grow"><span class="t">ჰკითხე AI-ს</span><small class="clamp">„${esc(raw)}“</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  if (!hits.length) return `<div class="list">${askRow}</div><p class="note">„${esc(raw)}“ აპში ვერ ვიპოვე. AI ასისტენტი დებულებით გიპასუხებს და საჭიროს თავად გააკეთებს.</p>`;
  const groups = [...new Set(hits.map(x => x.g))];
  return `<div class="list">${askRow}</div>` + groups.map(g => `<h2>${g}</h2><div class="list">${hits.filter(x => x.g === g).slice(0, 5).map(row).join('')}</div>`).join('');
}
function vSearch() {
  return `<div class="search-bar">${IC.search}<input id="q" data-search type="search" placeholder="მოძებნე ან ჰკითხე AI-ს" value="${esc(ui.q || '')}" aria-label="ძებნა" autocomplete="off"></div><div id="searchResults">${searchResults(ui.q || '')}</div>`;
}

Object.assign(SUB, { search: vSearch });
Object.assign(A, {
  searchOpen: el => { const t = el.dataset.t; S.recent = [t, ...S.recent.filter(x => x !== t)].slice(0, 6); save(); go(el.dataset.v, el.dataset.id || undefined); },
  searchFill: el => { ui.q = el.dataset.v; render(); },
});
