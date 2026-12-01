/* Money: paid work, tutoring, funding and payments. */
function moneyStats() {
  const gigs = GIGS.filter(g => freeFor(g.slots)).reduce((a, g) => a + g.rate * g.hours * 4, 0);
  const tutor = tutorCourses().length ? TUTOR_RATE * 4 * 4 : 0;
  return { potential: gigs + (S.tutoring.on ? 0 : tutor), fits: GIGS.filter(g => freeFor(g.slots)).length };
}
const tutorCourses = () => gradeList().filter(x => x.l === 'A').map(x => x.c);

/* ---------- Money sub-views ---------- */
function vGig(id) {
  const g = GIGS.find(x => x.id === id); if (!g) return backBar('სამუშაო');
  const st = S.gigs[id];
  return backBar(g.title) + `<p class="sub">${esc(CONFIG.uni)}, ${esc(g.dept)}</p><div class="card"><dl class="kv"><dt>ანაზღაურება</dt><dd>${g.rate} ₾ საათში</dd><dt>კვირაში</dt><dd>${g.hours} სთ</dd><dt>თვეში დაახლოებით</dt><dd>${gel(g.rate * g.hours * 4)}</dd><dt>ხელშეკრულება</dt><dd>უნივერსიტეტთან</dd></dl><p>${esc(g.about)}</p></div>
  ${g.need ? `<div class="card row"><span class="ok-ic">${IC.check}</span><small>შენი ${esc(COURSES[g.need].name)}: ${letter(S.grades[g.need])} (${S.grades[g.need]}). მოთხოვნა სრულდება.</small></div>` : ''}
  ${g.slots.length ? `<h2>შენს ცხრილთან</h2><div class="card">${weekGrid(mySlots(), g.slots)}<div class="legend"><span><i class="busy"></i>შენი ლექციები</span><span><i class="want"></i>სამუშაო საათები</span></div>${freeFor(g.slots) ? '<p class="ok-text">ერთმანეთს არ ემთხვევა.</p>' : '<p class="warn-text">ემთხვევა ლექციებს. ჯგუფის გაცვლით შეიძლება გამოთავისუფლდე.</p>'}</div>` : ''}
  <button class="btn block" data-a="gigApply" data-id="${id}" ${st ? 'disabled' : ''}>${st === 'hired' ? 'აგიყვანეს' : st ? 'განაცხადი გაგზავნილია' : 'განაცხადი ერთი შეხებით'}</button><p class="note">განაცხადს შენი ცხრილი, ნიშნები და კონტაქტი ავტომატურად დაერთვება.</p>`;
}
function vTutoring() {
  const cs = tutorCourses(), t = S.tutoring;
  return backBar('რეპეტიტორობის პროგრამა') + `<p class="sub">უნივერსიტეტის პროგრამა: უმცროსი კურსელები გეძებენ საგნებში, რომლებშიც A მიიღე. შეფასება დადასტურებულია, ამიტომ გენდობიან.</p>
  <div class="card">${toggle('tutorToggle', t.on, `<b>რეპეტიტორად გამოჩენა</b><small>${TUTOR_RATE} ₾ საათში, მხოლოდ შენს თავისუფალ საათებში</small>`)}<div class="tags">${cs.map(c => `<span class="tag top">${esc(COURSES[c].name)}<i>${letter(S.grades[c])}</i></span>`).join('')}</div></div>
  ${t.requests.length ? `<h2>მოთხოვნები</h2><div class="stack">${t.requests.map(r => `<div class="card"><div class="row"><span class="avatar">${esc(initials(r.from))}</span><span class="grow"><b>${esc(r.from)}</b><small>${esc(r.year)}, ${esc(COURSES[r.c].name)}</small></span>${r.status === 'done' ? `<span class="pill ok">+${TUTOR_RATE} ₾</span>` : r.status === 'booked' ? '<span class="pill blue">დაჯავშნილი</span>' : '<span class="pill warn">ახალი</span>'}</div><p class="quote">${esc(r.topic)}</p><small>${WD[new Date(r.when).getDay()]}, ${fmtDate(r.when)}, ${fmtTime(r.when)}, 1 საათი, ბიბლიოთეკა</small>
  ${r.status === 'new' ? `<div class="grid2"><button class="btn ghost" data-a="tutorReq" data-id="${r.id}" data-v="declined">უარი</button><button class="btn" data-a="tutorReq" data-id="${r.id}" data-v="booked">მიღება</button></div>` : r.status === 'booked' ? `<button class="btn ghost block" data-a="tutorReq" data-id="${r.id}" data-v="done">გაკვეთილი ჩატარდა</button>` : ''}</div>`).join('')}</div>` : t.on ? '<div class="card empty">ჩართულია. პირველი მოთხოვნა მალე გამოჩნდება.</div>' : ''}`;
}
function vFund(id) {
  const f = FUNDS.find(x => x.id === id); if (!f) return backBar('დაფინანსება');
  const ok = eligible(f.rules), st = S.funds[id];
  const proj = ((gpa() * 24 + 4 * 24) / 48).toFixed(2);
  return backBar(f.name) + `<p class="sub">${esc(f.amount)}${f.deadline ? `, ვადა ${fmtDate(f.deadline)} (${left(f.deadline)})` : ''}</p>
  <h2>შენი მონაცემებით</h2><div class="list">${f.rules.map(([l, fn]) => `<div class="item">${ruleMark(fn())}<span class="grow"><span class="t">${esc(l)}</span></span></div>`).join('')}</div>
  ${f.id === 'f-uni' && !ok ? `<div class="card insight"><b>როგორ მიაღწევ</b><p>თუ ამ სემესტრის 4 საგანს A-ზე ჩააბარებ, GPA გახდება ${proj}. AI რეპეტიტორი გაჩვენებს, რომელ თემებზე იმუშაო.</p><button class="btn ghost block" data-a="tab" data-v="study">საგნების ნახვა</button></div>` : ''}
  ${f.apply && ok ? (st ? `<div class="card success"><span class="ok-ic big">${IC.check}</span><h3>${st === 'review' ? 'განაცხადი განხილვაშია' : 'განაცხადი გაიგზავნა'}</h3><p class="muted">შედეგს შეტყობინებებში მიიღებ.</p></div>` : `<h2>განაცხადი უკვე შევსებულია</h2><div class="card"><dl class="kv"><dt>სახელი</dt><dd>${esc(ME.name)}</dd><dt>პროგრამა</dt><dd>${esc(ME.program.replace(/ \(.+\)/, ''))}</dd><dt>კურსი</dt><dd>${esc(ME.year)}</dd><dt>GPA</dt><dd>${gpa().toFixed(2)}, დადასტურებული</dd><dt>ინგლისური</dt><dd>B2</dd><dt>სტატუსის ცნობა</dt><dd>ავტომატურად დაერთვება</dd></dl><button class="btn block" data-a="fundApply" data-id="${id}">განაცხადის გაგზავნა</button></div>`) : ''}
  ${f.url ? `<a class="btn ghost block" href="${esc(f.url)}" target="_blank" rel="noopener">ოფიციალური გვერდი</a>` : ''}`;
}
function vPay() {
  const total = S.pay.reduce((a, p) => a + p.amount, 0), paid = S.pay.filter(p => p.paid).reduce((a, p) => a + p.amount, 0);
  return backBar('სწავლის საფასური') + `<div class="card"><small>2026/27 სასწავლო წელი</small><div class="stat md">${gel(total - paid)}<span class="stat-of">დარჩა</span></div><div class="bar ok"><i style="width:${Math.round(paid / total * 100)}%"></i></div><small>გადახდილია ${gel(paid)}, სულ ${gel(total)}</small></div>
  <div class="list">${S.pay.map(p => `<div class="item"><span class="grow"><span class="t">${esc(p.label)}, ${gel(p.amount)}</span><small>${fmtDate(p.due)}${p.paid ? '' : `, ${left(p.due)}`}</small></span>${p.paid ? '<span class="pill ok">გადახდილი</span>' : `<button class="btn sm" data-a="payNow" data-id="${p.id}">გადახდა</button>`}</div>`).join('')}</div>
  <div class="card"><h3>მშობელი საზღვარგარეთ იხდის?</h3><p class="muted">გაუგზავნე ბმული, გადაიხდის ბარათით ნებისმიერი ქვეყნიდან.</p><button class="btn ghost block" data-a="copy" data-text="${esc(`https://pay.kampusi.demo/${ME.id}`)}">ბმულის კოპირება</button></div>`;
}

Object.assign(SUB, { pay: vPay, gig: vGig, tutoring: vTutoring, fund: vFund });
Object.assign(A, {
  payNow: el => { const p = S.pay.find(x => x.id === el.dataset.id); openSheet(`<h3>${esc(p.label)}, ${gel(p.amount)}</h3><p class="muted">გადახდის დადასტურებას ელფოსტაზეც მიიღებ.</p><div class="list"><button class="item" data-a="payDo" data-id="${p.id}"><div class="grow"><div class="t">ბარათით გადახდა</div><small>Visa / Mastercard</small></div></button><button class="item" data-a="payDo" data-id="${p.id}"><div class="grow"><div class="t">ბანკის აპით</div><small>გადარიცხვა სტუდენტის ID-ით</small></div></button></div><button class="btn ghost block" data-a="closeSheet">გაუქმება</button>`); },
  payDo: el => { const p = S.pay.find(x => x.id === el.dataset.id); p.paid = true; closeSheet(); save(); render(); toast(`${p.label} გადახდილია`); },
  tutorToggle: () => {
    const t = S.tutoring; t.on = !t.on; save(); render(); toast(t.on ? 'უმცროს კურსელებს უკვე უჩანხარ' : 'რეპეტიტორობა გამოირთო');
    if (t.on && !t.requests.length) later(2500, () => { const r = { id: uid(), from: 'ანი კვარაცხელია', year: 'I კურსი', c: 'CS101', topic: 'რეკურსია და ციკლები მიჭირს, შუალედურის წინ ორი გაკვეთილი მინდა.', when: inviteSlots()[0], status: 'new' }; t.requests.unshift(r); notify('ახალი მოსწავლე: ანი კვარაცხელია', 'tutoring'); });
  },
  tutorReq: el => { const r = S.tutoring.requests.find(x => x.id === el.dataset.id); r.status = el.dataset.v; if (r.status === 'done') { S.money.earned += TUTOR_RATE; S.xp += 20; S.xpEarned += 20; toast(`+${TUTOR_RATE} ₾ და +20 XP`); } else if (r.status === 'booked') toast('გაკვეთილი დაიჯავშნა'); if (r.status === 'declined') S.tutoring.requests = S.tutoring.requests.filter(x => x !== r); save(); render(); },
  gigApply: el => { const id = el.dataset.id, g = GIGS.find(x => x.id === id); S.gigs[id] = 'applied'; save(); render(); toast(`განაცხადი გაიგზავნა: ${g.dept}`); later(3500, () => { S.gigs[id] = 'hired'; notify(`${g.dept}: აგიყვანეს. ხელშეკრულებას სტუდენტურ სერვისებში მოაწერ ხელს.`, 'gig', id); }); },
  fundApply: el => { const id = el.dataset.id; S.funds[id] = 'sent'; save(); render(); toast('განაცხადი გაიგზავნა'); later(3000, () => { S.funds[id] = 'review'; notify(`${FUNDS.find(f => f.id === id).name}: განაცხადი განხილვაშია`, 'fund', id); }); },
});
