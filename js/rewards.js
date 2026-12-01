/* ---------- Rewards ---------- */
const stockOf = r => r.left - S.vouchers.filter(v => v.rw === r.id).length;
function vRewards() {
  const cat = ui.rwc || 'ყველა', cats = ['ყველა', ...new Set(REWARDS.map(r => r.cat))];
  const mine = S.vouchers.filter(v => !v.used);
  if (ui.offers === 'perks') return backBar('შეთავაზებები') + offersSeg() + perksBody();
  return backBar('შეთავაზებები') + offersSeg() + `<p class="sub">დააგროვე Campus XP და გადაცვალე უნივერსიტეტის და სპონსორების შეთავაზებებზე</p>
  <div class="card xp-balance"><div class="row between"><span><small>ბალანსი</small><span class="stat"><span data-xp>${num(S.xp)}</span><span class="stat-of">XP</span></span></span><span class="xp-ic">${IC.gift}</span></div></div>
  ${mine.length ? `<h2>ჩემი ვაუჩერები</h2><div class="list">${mine.map(v => { const r = REWARDS.find(x => x.id === v.rw); return `<button class="item" data-a="open" data-v="voucher" data-id="${v.id}"><span class="ok-ic">${IC.check}</span><span class="grow"><span class="t">${esc(r.title)}</span><small>${esc(r.by)}</small></span><span class="pill blue">გამოყენება</span></button>`; }).join('')}</div>` : ''}
  <h2>გადაცვალე</h2><div class="chips-row">${cats.map(c => `<button class="chip${c === cat ? ' on' : ''}" data-a="rwc" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="reward-grid">${REWARDS.filter(r => cat === 'ყველა' || r.cat === cat).map(r => { const can = r.xp <= S.xp && (!r.left || stockOf(r) > 0), gap = r.xp - S.xp; return `<div class="reward${can ? '' : ' locked'}"><small>${esc(r.by === CONFIG.uni ? 'უნივერსიტეტი' : r.by)}</small><b>${esc(r.title)}</b>${r.left ? `<small class="warn-text">დარჩა ${stockOf(r)}</small>` : ''}
    <div class="reward-foot"><span class="reward-xp">${num(r.xp)} XP</span>${can ? `<button class="btn sm" data-a="redeem" data-id="${r.id}">აღება</button>` : `<span class="reward-gap"><span class="bar"><i style="width:${Math.round(S.xp / r.xp * 100)}%"></i></span><small>გაკლია ${gap}</small></span>`}</div></div>`; }).join('')}</div>
  <details class="card disclose"><summary>როგორ დავაგროვო XP?<span class="chev" aria-hidden="true">›</span></summary><div class="list flat">${XP_WAYS.map(([t, x]) => `<div class="item"><span class="grow"><span class="t">${esc(t)}</span></span><span class="pill blue">${esc(x)}</span></div>`).join('')}</div><small>XP-ს კლუბის ფონდსაც შესწირავ, კლუბის გვერდიდან.</small></details>
  <p class="note">სპონსორები შეთავაზებებს უნივერსიტეტთან ერთად ამატებენ. XP არ იყიდება და არ გადაეცემა სხვას.</p>`;
}
function vVoucher(id) {
  const v = S.vouchers.find(x => x.id === id); if (!v) return backBar('ვაუჩერი');
  const r = REWARDS.find(x => x.id === v.rw);
  return backBar(r.title) + `<p class="sub">${esc(r.by)}</p>
  <div class="card voucher"><div class="qr">${qrSvg(`KAMPUSI-RW:${v.code}`)}</div><div class="code small-code">${esc(v.code)}</div><small>${esc(ME.name)}, აიღე ${fmtDate(v.ts)}</small></div>
  <div class="card"><b>როგორ გამოვიყენო</b><p>${esc(r.how)}</p></div>
  ${v.used ? '<div class="card success"><span class="ok-ic big">' + IC.check + '</span><h3>გამოყენებულია</h3></div>' : `<button class="btn line block" data-a="voucherUse" data-id="${v.id}">გამოყენებულად მონიშვნა</button>`}`;
}
const offersSeg = () => seg('offers', [['xp', 'XP ჯილდოები'], ['perks', 'ფასდაკლებები']], ui.offers || 'xp');
const perksBody = () => `<p class="sub">სტუდენტის სტატუსით მოქმედი ფასდაკლებები ქალაქში.</p>` + `<div class="stack">${PERKS.map((p, i) => `<div class="card"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.what)}</p>${p.code ? (S.shown[i] ? `<div class="code-row"><b>${esc(p.code)}</b><button class="btn ghost sm" data-a="copy" data-text="${esc(p.code)}">კოპირება</button></div>` : `<button class="btn line sm" data-a="perk" data-i="${i}">კოდის ჩვენება</button>`) : `<small>${esc(p.how)}</small>`}</div>`).join('')}</div>`;
function vPerks() { ui.offers = 'perks'; return vRewards(); }

/* ---------- Sponsor challenges ---------- */
const CHALLENGES = [
  { id: 'ch1', by: 'Kodila', title: 'SQL: იპოვე დაკარგული შეკვეთები', skill: 'SQL', xp: 150, perk: 'საუკეთესოები პირდაპირ გასაუბრებაზე', deadline: at(6), people: 86, task: 'მოცემულია ცხრილები orders და payments. დაწერე მოთხოვნა, რომელიც აბრუნებს ყველა შეკვეთას, რომლის გადახდაც არ დაფიქსირებულა, და დაალაგე თარიღით.' },
  { id: 'ch2', by: 'Mapi', title: 'React: ძებნა ფილტრებით 2 საათში', skill: 'React', xp: 120, perk: 'ზაფხულის სტაჟირებაზე პრიორიტეტი', deadline: at(9), people: 54, task: 'ააწყვე კომპონენტი, რომელიც ფილტრავს სიას ტექსტით და კატეგორიით და შედეგს URL-ში ინახავს.' },
  { id: 'ch3', by: 'GeoRetail', title: 'მონაცემები: რატომ დაეცა გაყიდვები ოქტომბერში?', skill: 'Python', xp: 100, perk: 'ფასიანი პროექტი 600 ₾', deadline: at(12), people: 41, task: 'ჩამოტვირთე ნიმუშის მონაცემები, იპოვე გაყიდვების ვარდნის 2 მიზეზი და ახსენი ერთ აბზაცში.' }
];
function vChallenges() {
  return backBar('გამოწვევები') + `<p class="sub">კომპანიების რეალური ამოცანები. საუკეთესო პასუხები XP-ს და სამსახურამდე მოკლე გზას იღებს.</p><div class="stack">${CHALLENGES.map(ch => { const st = S.challenges[ch.id]; return `<button class="card link" data-a="open" data-v="challenge" data-id="${ch.id}"><div class="row between"><span class="pill">${esc(ch.by)}</span>${st?.score ? `<span class="pill ok">${st.score}/10</span>` : st ? '<span class="pill warn">მოწმდება</span>' : `<span class="pill blue">+${ch.xp} XP</span>`}</div><b>${esc(ch.title)}</b><small>${esc(ch.perk)}. ${ch.people} მონაწილე, ვადა ${left(ch.deadline)}</small></button>`; }).join('')}</div>`;
}
function vChallenge(id) {
  const ch = CHALLENGES.find(x => x.id === id); if (!ch) return backBar('გამოწვევა');
  const st = S.challenges[id], has = skills().some(s => s.name === ch.skill);
  return backBar(ch.title) + `<p class="sub">${esc(ch.by)}, ვადა ${fmtDate(ch.deadline)}</p>
  <div class="card"><b>ამოცანა</b><p>${esc(ch.task)}</p></div>
  <div class="card"><div class="stat-row"><div><small>ჯილდო</small><div class="stat md">+${ch.xp}<span class="stat-of">XP</span></div></div><div><small>მონაწილე</small><div class="stat md">${ch.people}</div></div></div><small>${esc(ch.perk)}.</small>${has ? `<div class="divider row"><span class="ok-ic">${IC.check}</span><small>შენ გაქვს ვერიფიცირებული ${esc(ch.skill)}, ამიტომ პასუხი პროფილზე დაგერიცხება.</small></div>` : ''}</div>
  ${st?.score ? `<div class="card success"><span class="ok-ic big">${IC.check}</span><h3>შეფასება ${st.score}/10, +${ch.xp} XP</h3><p class="muted">${esc(ch.by)}-მა ნახა შენი პასუხი${st.score >= 8 ? ' და გასაუბრებაზე მოგიწვია. მოწვევა კარიერის ჩანართშია.' : '.'}</p></div>`
  : st ? '<div class="card empty">პასუხი გაგზავნილია. კომპანია 1 დღეში შეაფასებს.</div>'
  : `<form class="card" data-f="challenge" data-id="${id}"><label for="ca2">შენი პასუხი</label><textarea id="ca2" name="answer" class="tall mono" required placeholder="${ch.skill === 'SQL' ? 'SELECT ...' : 'პასუხი ან ბმული'}"></textarea><button class="btn block">გაგზავნა</button></form>`}`;
}

/* ---------- Achievements ---------- */
const BADGES = [
  { id: 'b1', t: 'ფრიადოსანი', sub: '2 საგანი A-ზე', ic: 'star', p: () => [gradeList().filter(x => x.l === 'A').length, 2] },
  { id: 'b2', t: 'ურყევი', sub: '10 ლექცია ზედიზედ', ic: 'qr', p: () => [S.streak.count, 10] },
  { id: 'b3', t: 'მოხალისე', sub: '10 საათი მოხალისეობა', ic: 'users', p: () => [S.vol, 10] },
  { id: 'b4', t: 'მენტორი', sub: 'პირველი გაკვეთილი', ic: 'book', p: () => [S.tutoring.requests.filter(r => r.status === 'done').length, 1] },
  { id: 'b5', t: 'გამომწვევი', sub: 'გამოწვევაში 8+ ქულა', ic: 'career', p: () => [Object.values(S.challenges).filter(c => c.score >= 8).length, 1] },
  { id: 'b6', t: 'გუნდის სული', sub: 'კლუბს შესწირე XP', ic: 'gift', p: () => [S.clubs.filter(c => c.fund?.donors.some(d => d[0] === myHandle())).length, 1] },
  { id: 'b7', t: 'მსოფლიოს მოქალაქე', sub: 'გაცვლით პროგრამაზე განაცხადი', ic: 'globe', p: () => [Object.values(S.abroad).filter(a => a.submitted).length, 1] },
  { id: 'b8', t: 'ყველგან მყოფი', sub: '5 ღონისძიება', ic: 'cal', p: () => [S.events.filter(e => e.done).length + 3, 5] }
];
const badgeDone = b => { const [c, g] = b.p(); return c >= g; };
const badgeTile = b => { const [c, g] = b.p(), done = c >= g; return `<button class="badge${done ? ' on' : ''}" data-a="badgeInfo" data-id="${b.id}" aria-label="${esc(b.t)}, ${done ? 'მიღებულია' : `${Math.min(c, g)} / ${g}`}"><span class="badge-ic">${IC[b.ic]}</span><b>${esc(b.t)}</b><span class="bar"><i style="width:${Math.round(Math.min(c, g) / g * 100)}%"></i></span></button>`; };
function checkBadges() {
  const fresh = BADGES.filter(b => badgeDone(b) && !S.badgesSeen.includes(b.id)); if (!fresh.length) return;
  S.badgesSeen.push(...fresh.map(b => b.id)); save(); celebrate(); toast(`ახალი მიღწევა: ${fresh[0].t}`);
}

Object.assign(SUB, { perks: vPerks, rewards: vRewards, voucher: vVoucher, challenges: vChallenges, challenge: vChallenge });
Object.assign(A, {
  perk: el => { const i = el.dataset.i; if (!S.shown[i]) S.money.saved += PERKS[i].save || 0; S.shown[i] = true; save(); render(); },
  rwc: el => { ui.rwc = el.dataset.v; render(); },
  redeem: el => { const r = REWARDS.find(x => x.id === el.dataset.id); openSheet(`<h3>${esc(r.title)}</h3><p class="muted">${esc(r.by)}. ბალანსიდან ჩამოიჭრება ${num(r.xp)} XP, დაგრჩება ${S.xp - r.xp} XP.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">გაუქმება</button><button class="btn" data-a="redeemDo" data-id="${r.id}">გადაცვლა</button></div>`); },
  redeemDo: el => {
    const r = REWARDS.find(x => x.id === el.dataset.id); if (!r || r.xp > S.xp) return closeSheet();
    const v = { id: uid(), rw: r.id, code: `RW-${Math.floor(100000 + Math.random() * 900000)}`, ts: Date.now(), used: false };
    S.xp -= r.xp; S.vouchers.unshift(v); closeSheet(); save(); go('voucher', v.id); celebrate(); toast(`${r.title}: ვაუჩერი მზადაა`);
  },
  voucherUse: el => { const v = S.vouchers.find(x => x.id === el.dataset.id); v.used = true; save(); render(); },
  badgeInfo: el => { const b = BADGES.find(x => x.id === el.dataset.id), [c, g] = b.p(), done = c >= g; openSheet(`<div class="badge-sheet${done ? ' on' : ''}"><span class="badge-ic">${IC[b.ic]}</span><h3>${esc(b.t)}</h3><p class="muted">${esc(b.sub)}</p>${done ? '<span class="pill ok">მიღებულია</span>' : `<div class="bar"><i style="width:${Math.round(Math.min(c, g) / g * 100)}%"></i></div><small>${Math.min(c, g)} / ${g}</small>`}</div><button class="btn ghost block" data-a="closeSheet">დახურვა</button>`); },
});
Object.assign(F, {
  challenge: f => {
    const id = f.dataset.id, ch = CHALLENGES.find(x => x.id === id); if (!f.elements.answer.value.trim()) return;
    S.challenges[id] = { ts: Date.now() }; save(); render(); toast('პასუხი გაიგზავნა');
    later(5000, () => {
      const score = id === 'ch1' ? 9 : 7; S.challenges[id].score = score; S.xp += ch.xp; S.xpEarned += ch.xp; S.fac['ინფორმატიკა'] += ch.xp;
      if (score >= 8) S.invites.unshift({ id: uid(), org: ch.by, role: `${ch.skill} გამოწვევის შედეგით`, msg: `გამარჯობა, ${ME.first}. შენი პასუხი ${ch.people} მონაწილიდან ერთ-ერთი საუკეთესო იყო. 30 წუთით გავესაუბროთ?`, slots: inviteSlots(), status: 'new', ts: Date.now() });
      notify(`${ch.by}: შენი პასუხი შეფასდა ${score}/10, +${ch.xp} XP`, 'challenge', id);
    });
  },
});
