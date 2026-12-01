/* Campus life: events, tickets, clubs, club fund and the faculty league. */
function eventCard(e) {
  const d = new Date(e.ts), tk = S.tickets.find(t => t.ev === e.id);
  return `<div class="card"><div class="row start"><span class="date-chip"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0, 3)}</small></span><span class="grow"><b>${esc(e.title)}</b><small>${esc(UNIS[e.uni])}, ${fmtTime(e.ts)}, ${esc(e.place)}</small></span></div>
  <div class="row between end"><span class="pills"><span class="pill">${esc(e.type)}</span><span class="pill blue">+${e.xp} XP</span>${e.hours ? `<span class="pill">${e.hours} სთ მოხალისეობა</span>` : ''}</span>${tk ? `<button class="btn sm ghost" data-a="open" data-v="ticket" data-id="${tk.id}">${IC.qr.replace('<svg', '<svg width="16" height="16"')}ბილეთი</button>` : e.price ? `<button class="btn sm" data-a="buyTicket" data-id="${e.id}">${gel(e.price)}</button>` : e.done ? '<span class="pill ok">დაესწარი</span>' : e.rsvp ? `<button class="btn sm" data-a="checkin" data-id="${e.id}">დასწრება</button>` : `<button class="btn sm" data-a="rsvp" data-id="${e.id}">${e.type === 'ჰაკათონი' ? 'რეგისტრაცია' : 'მოვდივარ'}</button>`}</div></div>`;
}
function vEvents() {
  const f = ui.evf || 'ყველა', types = ['ყველა', ...new Set(S.events.map(e => e.type))];
  const list = S.events.filter(e => f === 'ყველა' || e.type === f).sort((a, b) => a.ts - b.ts);
  const mine = myTickets();
  return backBar('ღონისძიებები') + `<p class="sub">${new Set(S.events.map(e => e.uni)).size} უნივერსიტეტიდან. დასწრება XP-ს და მოხალისეობის საათებს გაძლევს.</p>
  ${mine.length ? `<h2>ჩემი ბილეთები</h2><div class="list">${mine.map(({ t, e }) => `<button class="item" data-a="open" data-v="ticket" data-id="${t.id}"><span class="date-chip"><b>${new Date(e.ts).getDate()}</b><small>${MONTHS[new Date(e.ts).getMonth()].slice(0, 3)}</small></span><span class="grow"><span class="t">${esc(e.title)}</span><small>${fmtTime(e.ts)}, ${esc(e.place)}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div><h2>ყველა</h2>` : ''}<div class="chips-row">${types.map(t => `<button class="chip${t === f ? ' on' : ''}" data-a="evf" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="stack">${list.map(eventCard).join('')}</div>`;
}
function clubPill(c) {
  const inactive = c.status === 'active' && -daysLeft(c.last) > 30;
  return c.status === 'proposal' ? `<span class="pill warn">${c.members}/15 მხარდამჭერი</span>` : c.status === 'review' ? '<span class="pill warn">განხილვაში</span>' : inactive ? '<span class="pill red">კენჭისყრა</span>' : c.joined ? '<span class="pill blue">წევრი</span>' : '';
}
function vClubs() {
  return backBar('კლუბები') + `<div class="list">${S.clubs.map(c => `<button class="item" data-a="open" data-v="club" data-id="${c.id}"><span class="avatar sq">${esc(c.name.slice(0, 1))}</span><span class="grow"><span class="t">${esc(c.name)}</span><small>${esc(c.cat)}, ${c.members} წევრი</small>${clubPill(c) ? `<span class="pills">${clubPill(c)}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>
  <button class="btn ghost block" data-a="open" data-v="clubNew">ახალი კლუბის შექმნა</button>`;
}
function vClub(id) {
  const c = S.clubs.find(x => x.id === id); if (!c) return backBar('კლუბი');
  const inactiveDays = -daysLeft(c.last), inactive = c.status === 'active' && inactiveDays > 30, need = Math.floor(c.members / 2) + 1;
  let extra = '';
  if (c.status === 'proposal') extra = `<div class="card"><h3>მხარდამჭერები</h3><div class="row"><div class="bar grow"><i style="width:${Math.min(100, c.members / 15 * 100)}%"></i></div><b>${c.members}/15</b></div><small>15 მხარდამჭერის შემდეგ კლუბი ავტომატურად გადაეგზავნება უნივერსიტეტს.</small></div>`;
  if (c.status === 'review') extra = '<div class="notice">15 მხარდამჭერი შეგროვდა. კლუბი უნივერსიტეტის განხილვაშია.</div>';
  if (inactive && c.vote) extra = `<div class="card alert-card"><span class="pill red">ლიდერი ${inactiveDays} დღეა არააქტიურია</span><h3>ახალი კაპიტნის არჩევა</h3><small>30 დღის უმოქმედობის შემდეგ წევრები ირჩევენ ახალ ლიდერს. საჭიროა ${need} ხმა ${c.members}-დან.</small>
  ${c.vote.cand.map((v, i) => `<div class="vote"><div class="row between"><b>${esc(v.name)}</b><small>${v.votes}/${need}</small></div><div class="bar"><i style="width:${Math.min(100, Math.round(v.votes / need * 100))}%"></i></div>${c.joined && !c.vote.voted ? `<button class="btn sm" data-a="vote" data-id="${c.id}" data-i="${i}">ხმის მიცემა</button>` : ''}</div>`).join('')}
  ${!c.joined ? '<small>ხმის მისაცემად შეუერთდი კლუბს.</small>' : c.vote.voted ? '<small>შენი ხმა მიღებულია.</small>' : ''}</div>`;
  return backBar(c.name) + `<p class="sub">${esc(c.about)}</p><div class="card"><dl class="kv"><dt>ლიდერი</dt><dd>${esc(c.leader)}</dd><dt>წევრები</dt><dd>${c.members}</dd><dt>ბოლო აქტივობა</dt><dd>${inactiveDays <= 0 ? 'დღეს' : `${inactiveDays} დღის წინ`}</dd><dt>ღონისძიებები</dt><dd>${c.events} ამ თვეში</dd></dl></div>
  ${extra}${clubFund(c)}<button class="btn ${c.joined ? 'ghost' : ''} block" data-a="join" data-id="${c.id}">${c.joined ? 'კლუბის დატოვება' : c.status === 'proposal' ? 'მხარდაჭერა' : 'გაწევრიანება'}</button>`;
}
function vClubNew() {
  return backBar('ახალი კლუბი') + `<p class="sub">15 მხარდამჭერის შემდეგ კლუბი უნივერსიტეტს დასადასტურებლად გადაეგზავნება.</p><form data-f="club" class="card"><label for="cn">სახელი</label><input id="cn" name="name" required maxlength="60" placeholder="მაგ.: შახმატის კლუბი">
  <label for="cc">კატეგორია</label><select id="cc" name="cat"><option>სპორტი</option><option>ხელოვნება</option><option>ტექნოლოგია</option><option>ინტელექტუალური</option><option>მოხალისეობა</option></select>
  <label for="ca">მიზანი და გეგმა</label><textarea id="ca" name="about" required placeholder="რას გააკეთებთ და რამდენად ხშირად"></textarea>
  <button class="btn block">გამოქვეყნება</button></form>`;
}

/* ---------- Paid events: QR tickets ---------- */
function vTicket(id) {
  const t = S.tickets.find(x => x.id === id); if (!t) return backBar('ბილეთი');
  const e = S.events.find(x => x.id === t.ev), d = new Date(e.ts);
  return backBar('ბილეთი') + `<div class="ticket-pass"><small>${esc(UNIS[e.uni])}</small><b class="big-name">${esc(e.title)}</b><small>${WD[d.getDay()]}, ${fmtDate(e.ts)}, ${fmtTime(e.ts)}, ${esc(e.place)}</small>
  <div class="tp-cut"></div><div class="qr">${qrSvg(`KAMPUSI-TICKET:${t.code}`)}</div><b class="tp-code">${esc(t.code)}</b><small>${esc(ME.name)}, ${t.xp ? `${gel(t.paid)} და ${t.xp} XP` : gel(t.paid)}</small></div>
  <p class="note">შესასვლელთან აჩვენე QR-კოდი. ბილეთი პირადია და სახელზეა გაცემული.</p>`;
}
const myTickets = () => S.tickets.map(t => ({ t, e: S.events.find(x => x.id === t.ev) })).filter(x => x.e);

/* ---------- Club fund ---------- */
function clubFund(c) {
  const f = c.fund; if (!f || c.status !== 'active') return '';
  const pct = Math.min(100, Math.round(f.xp / f.goal * 100));
  return `<h2>კლუბის ფონდი</h2><div class="card"><div class="row between"><b>${esc(f.item)}</b><small class="nowrap">${num(f.xp)}/${num(f.goal)} XP</small></div><div class="bar ok"><i style="width:${pct}%"></i></div>
  ${f.match ? `<div class="notice neutral">${esc(f.match)} ამ კვირაში ყოველ შემოწირულ XP-ს აორმაგებს.</div>` : ''}
  <small>XP-ს უნივერსიტეტი ფულად აქცევს და კლუბს ნივთს უყიდის. ${f.donors.length ? `ბოლოს შესწირეს: ${f.donors.slice(0, 3).map(d => `${esc(d[0])}, ${d[1]} XP`).join('; ')}.` : ''}</small>
  ${f.xp >= f.goal ? `<div class="divider row"><span class="ok-ic">${IC.check}</span><small>მიზანი შესრულდა. შეკვეთა გაკეთებულია.</small></div>` : `<button class="btn block" data-a="donateSheet" data-id="${c.id}" ${S.xp < 20 ? 'disabled' : ''}>XP-ს შეწირვა</button>`}</div>`;
}

/* ---------- Faculty league ---------- */
function leagueCard() {
  const top = Object.entries(S.fac).sort((a, b) => b[1] - a[1]), max = top[0][1], mine = S.fac['ინფორმატიკა'], lead = top[0][0] === 'ინფორმატიკა' ? 0 : max - mine;
  return `<div class="card league"><div class="row between"><span><small>ფაკულტეტების ლიგა</small><b>შემოდგომის სეზონი</b></span><span class="pill">${daysLeft(at(15))} დღე დარჩა</span></div>
  <div class="rank">${top.map(([f, x], i) => `<div class="rank-row${f === 'ინფორმატიკა' ? ' mine' : ''}"><span class="rank-n">${i + 1}</span><span class="rank-name">${esc(f)}</span><div class="bar grow"><i style="width:${Math.round(x / max * 100)}%"></i></div><span class="rank-x">${num(x)}</span></div>`).join('')}</div>
  <div class="divider"><b>პრიზი: ექსკურსია ყაზბეგში მთელი ფაკულტეტისთვის</b><small>სპონსორი: პულსი ფიტნესი. ${lead ? `ინფორმატიკას პირველ ადგილამდე ${num(lead)} XP აკლია.` : 'ინფორმატიკა ლიდერობს.'} შენი წვლილი: ${num(S.xpEarned)} XP.</small></div></div>`;
}

Object.assign(SUB, { events: vEvents, clubs: vClubs, club: vClub, clubNew: vClubNew, ticket: vTicket });
Object.assign(A, {
  join: el => {
    const c = S.clubs.find(x => x.id === el.dataset.id); c.joined = !c.joined; c.members += c.joined ? 1 : -1;
    const toReview = () => { if (c.status === 'proposal' && c.members >= 15) { c.status = 'review'; notify(`${c.name}: 15 მხარდამჭერი შეგროვდა, უნივერსიტეტს გადაეგზავნა`, 'club', c.id); } };
    toReview(); save(); render();
    const activate = () => later(5000, () => { if (c.status !== 'review') return; c.status = 'active'; c.last = Date.now(); notify(`${c.name} დადასტურდა. კლუბი აქტიურია.`, 'club', c.id); });
    if (c.status === 'proposal' && c.joined) later(1800, () => { c.members = Math.max(c.members, 15); toReview(); activate(); });
  },
  vote: el => {
    const c = S.clubs.find(x => x.id === el.dataset.id), v = c.vote.cand[+el.dataset.i]; v.votes++; c.vote.voted = true;
    const need = Math.floor(c.members / 2) + 1;
    if (v.votes >= need) { c.leader = v.name; c.last = Date.now(); c.vote = null; notify(`${c.name}: ახალი კაპიტანია ${v.name}`, 'club', c.id); }
    else toast('ხმა მიღებულია');
    save(); render();
  },
  rsvp: el => { const e = S.events.find(x => x.id === el.dataset.id); e.rsvp = true; save(); render(); toast('ჩაწერილი ხარ. დღის ბოლოს შეგახსენებთ.'); },
  checkin: el => { const e = S.events.find(x => x.id === el.dataset.id); e.done = true; S.xp += e.xp; S.xpEarned += e.xp; S.fac['ინფორმატიკა'] += e.xp; if (e.hours) S.vol += e.hours; save(); render(); toast(`+${e.xp} XP${e.hours ? `, +${e.hours} სთ მოხალისეობა` : ''}`); },
  evf: el => { ui.evf = el.dataset.v; render(); },
  donateSheet: el => { const c = S.clubs.find(x => x.id === el.dataset.id); openSheet(`<h3>${esc(c.name)}: შეწირვა</h3><p class="muted">ბალანსი ${num(S.xp)} XP.${c.fund.match ? ` ${esc(c.fund.match)} შენს შეწირულობას გააორმაგებს.` : ''}</p><div class="grid3">${[20, 50, 100].map(v => `<button class="btn ${v > S.xp ? 'ghost' : ''}" data-a="donate" data-id="${c.id}" data-v="${v}" ${v > S.xp ? 'disabled' : ''}>${v} XP</button>`).join('')}</div><button class="btn ghost block" data-a="closeSheet">გაუქმება</button>`); },
  donate: el => {
    const c = S.clubs.find(x => x.id === el.dataset.id), v = +el.dataset.v; if (v > S.xp) return;
    S.xp -= v; c.fund.xp += c.fund.match ? v * 2 : v; c.fund.donors.unshift([`${ME.first} ${ME.name.split(' ')[1][0]}.`, v]); closeSheet(); save(); render();
    toast(c.fund.match ? `${v} XP, სპონსორმა ${v * 2} გახადა` : `${v} XP შეწირულია`);
    if (c.fund.xp >= c.fund.goal) later(1500, () => notify(`${c.name}: ფონდი შეივსო, ${c.fund.item} შეკვეთილია`, 'club', c.id));
  },
  buyTicket: el => {
    const e = S.events.find(x => x.id === el.dataset.id), xpOff = Math.min(S.xp, 100), off = Math.floor(xpOff / 20);
    openSheet(`<h3>${esc(e.title)}</h3><p class="muted">${fmtDate(e.ts)}, ${fmtTime(e.ts)}, ${esc(e.place)}</p><div class="list"><button class="item" data-a="buyDo" data-id="${e.id}" data-v="0"><span class="grow"><span class="t">ბარათით, ${gel(e.price)}</span><small>Visa, Mastercard, Apple Pay</small></span><span class="chev" aria-hidden="true">›</span></button>${off ? `<button class="item" data-a="buyDo" data-id="${e.id}" data-v="${off * 20}"><span class="grow"><span class="t">${gel(e.price - off)} და ${off * 20} XP</span><small>20 XP ერთი ლარის ტოლია</small></span><span class="chev" aria-hidden="true">›</span></button>` : ''}</div><button class="btn ghost block" data-a="closeSheet">გაუქმება</button>`);
  },
  buyDo: el => {
    const e = S.events.find(x => x.id === el.dataset.id), xp = +el.dataset.v, t = { id: uid(), ev: e.id, code: `TK-${Math.floor(100000 + Math.random() * 900000)}`, xp, paid: e.price - xp / 20 };
    S.xp -= xp; S.tickets.unshift(t); e.rsvp = true; closeSheet(); save(); go('ticket', t.id); toast('ბილეთი მზადაა');
  },
});
Object.assign(F, {
  club: f => {
    const c = { id: uid(), name: f.elements.name.value.trim(), cat: f.elements.cat.value, about: f.elements.about.value.trim(), leader: ME.name, members: 1, joined: true, last: Date.now(), events: 0, status: 'proposal' };
    S.clubs.unshift(c); save(); land('club', c.id); toast('კლუბი გამოქვეყნდა. 15 მხარდამჭერის შემდეგ უნივერსიტეტს გადაეგზავნება.');
  },
});
