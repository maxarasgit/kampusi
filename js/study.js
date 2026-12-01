/* Study: courses, section swap, electives, grades, exams and study groups. */
function vCourse(id) {
  const c = COURSES[id]; if (!c) return backBar('საგანი');
  const slots = mySlots().filter(s => s.c === id).sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start));
  const ex = S.exams.find(e => e.c === id), abs = S.absences[id] || 0, maxAbs = 9, last = S.groups[id]?.at(-1);
  return backBar(c.name) + `<p class="sub">${esc(LECTURERS[c.lect].name)}, ${esc(LECTURERS[c.lect].title.toLowerCase())}</p>
  <div class="card"><div class="stat-row"><div><small>შუალედური</small><div class="stat md">${S.midterms[id] ?? 0}<span class="stat-of">/30</span></div></div><div><small>გაცდენა</small><div class="stat md${abs / maxAbs > .4 ? ' warn-text' : ''}">${abs}<span class="stat-of">/${maxAbs}</span></div></div></div>
  <div class="bar ${abs / maxAbs > .4 ? 'warn' : 'ok'}"><i style="width:${Math.round(abs / maxAbs * 100)}%"></i></div><small>კიდევ ${maxAbs - abs} გაცდენის უფლება გაქვს, ამის შემდეგ დასკვნით გამოცდაზე არ დაგიშვებენ</small></div>
  ${MATERIALS[id] ? `<button class="card link tutor-card" data-a="open" data-v="tutor" data-id="${id}"><div class="row"><span class="ring" style="--p:${readiness(id)}" aria-label="მზადყოფნა ${readiness(id)}%"><b>${readiness(id)}<i>%</i></b></span><span class="grow"><b>AI რეპეტიტორი</b><small>ლექტორის ${MATERIALS[id].count} მასალიდან: შეჯამება, ბარათები, ტესტი, გეგმა</small></span><span class="chev" aria-hidden="true">›</span></div></button>` : ''}
  ${ex ? `<div class="list"><button class="item" data-a="open" data-v="exams"><span class="date-chip"><b>${new Date(ex.ts).getDate()}</b><small>${MONTHS[new Date(ex.ts).getMonth()].slice(0, 3)}</small></span><span class="grow"><span class="t">${esc(ex.kind)} გამოცდა</span><small>${fmtDate(ex.ts)}, ${fmtTime(ex.ts)}, ${esc(ex.room)}</small></span><span class="chev" aria-hidden="true">›</span></button></div>` : ''}
  <h2>ლექტორთან</h2><div class="card"><div class="row"><span class="avatar">${esc(initials(LECTURERS[c.lect].name))}</span><span class="grow"><b>კონსულტაცია</b><small>${esc(c.consult)}</small></span></div>
  <button class="btn ${S.consults[id] ? 'ghost' : ''} block" data-a="consult" data-id="${id}">${S.consults[id] ? 'ჩაწერილი ხარ' : 'კონსულტაციაზე ჩაწერა'}</button></div>
  ${group([cell('group', IC.chat, 'საგნის ჩატი', last ? `${last.me ? 'შენ' : last.from}: ${last.text}` : 'ჯერ შეტყობინება არ არის', id)])}
  <details class="card disclose"><summary>ლექციები კვირაში, ${slots.length}<span class="chev" aria-hidden="true">›</span></summary><div class="list flat">${slots.map(s => `<div class="item">${timeCol(s)}<span class="grow"><span class="t">${WD[s.day]}</span><small>${esc(s.type)}, ოთახი ${esc(roomOf(s))}</small></span></div>`).join('')}</div></details>
  <details class="card disclose"><summary>შეფასების სისტემა<span class="chev" aria-hidden="true">›</span></summary><dl class="kv">${ASSESS.map(([nme, p]) => `<dt>${esc(nme)}</dt><dd>${p}%</dd>`).join('')}</dl></details>`;
}
function vSwap() {
  const mine = S.swaps.find(w => w.mine && w.status !== 'done');
  const cur = S.sec.CS320, other = cur === 'A' ? 'B' : 'A';
  const offers = S.swaps.filter(w => !w.mine && w.status === 'open' && w.have === other && w.want === cur);
  let body;
  if (!mine) body = `<div class="card"><small>${esc(COURSES.CS320.name)}</small>
    <div class="swap"><div><small>ახლა</small><b>${esc(SECTIONS.CS320[cur])}</b></div><span class="swap-ic">${IC.swap}</span><div><small>გინდა</small><b>${esc(SECTIONS.CS320[other])}</b></div></div>
    <p class="muted">${offers.length} სტუდენტი ეძებს საპირისპირო გაცვლას. გაცვლა უფასოა, ერთი ადგილი ერთზე, რეგისტრატორის დადასტურებით.</p>
    <button class="btn block" data-a="swapPost">გაცვლის მოთხოვნა</button></div>`;
  else {
    const steps = [['open', 'მოთხოვნა გამოქვეყნდა'], ['matched', 'წყვილი მოიძებნა'], ['confirmed', 'ორივემ დაადასტურა'], ['registrar', 'რეგისტრატორთან'], ['done', 'ცხრილი განახლდა']];
    const idx = steps.map(x => x[0]).indexOf(mine.status);
    const partner = mine.partner && S.swaps.find(w => w.id === mine.partner);
    body = `<div class="card"><div class="swap"><div><small>ახლა</small><b>${esc(SECTIONS.CS320[mine.have])}</b></div><span class="swap-ic">${IC.swap}</span><div><small>ახალი</small><b>${esc(SECTIONS.CS320[mine.want])}</b></div></div>
    ${partner ? `<div class="row divider"><span class="avatar">${esc(initials(partner.user))}</span><span class="grow"><b>${esc(partner.user)}</b><small>${partner.ok ? 'დაადასტურა' : 'ელოდება დადასტურებას'}</small></span></div>` : ''}
    <ul class="steps">${steps.map(([k, l], i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${l}</li>`).join('')}</ul>
    ${mine.status === 'matched' && !mine.ok ? '<button class="btn block" data-a="swapConfirm">ვადასტურებ გაცვლას</button>' : ''}
    ${mine.status === 'registrar' ? '<small>რეგისტრატორი ამოწმებს. დადასტურებისთანავე ცხრილი განახლდება.</small>' : ''}</div>`;
  }
  return backBar('ჯგუფის გაცვლა') + body;
}
function vElectives() {
  return backBar('არჩევითი საგნები') + `<p class="sub">ადგილის გათავისუფლებისთანავე შეგატყობინებთ. გადაფარვას ცხრილთან წინასწარ ვამოწმებთ.</p><div class="stack">${S.electives.map(e => {
    const clash = mySlots().find(s => overlap(s, e.slot)), full = e.taken >= e.seats;
    return `<div class="card"><div class="row between"><h3>${esc(e.name)}</h3>${e.mine ? '<span class="pill ok">რეგისტრირებული</span>' : full ? '<span class="pill red">სავსეა</span>' : `<span class="pill">${e.seats - e.taken} ადგილი</span>`}</div>
    <small>${WD[e.slot.day]}, ${e.slot.start}, ${dur(e.slot.start, e.slot.end)}</small>
    <div class="row"><div class="bar grow${full ? ' alert' : ''}"><i style="width:${Math.round(e.taken / e.seats * 100)}%"></i></div><small>${e.taken}/${e.seats}</small></div>
    ${clash ? `<div class="notice">ემთხვევა: ${esc(COURSES[clash.c].name)}, ${WD[clash.day]} ${clash.start}</div>` : ''}
    ${e.mine ? '' : full ? `<button class="btn ${e.alert ? 'ghost' : ''} block" data-a="seatAlert" data-id="${e.id}">${e.alert ? 'შეტყობინება ჩართულია' : 'ადგილზე შეტყობინება'}</button>` : `<button class="btn block" data-a="enroll" data-id="${e.id}" ${clash ? 'disabled' : ''}>რეგისტრაცია</button>`}</div>`;
  }).join('')}</div>`;
}
function vGrades() {
  const done = gradeList();
  return backBar('ნიშნები') + `<p class="sub">გასული სემესტრის შეფასებები, GPA ${gpa().toFixed(2)}</p><div class="list">${done.map(x => `<div class="item"><span class="grade g-${x.l}">${x.l}</span><span class="grow"><span class="t">${esc(COURSES[x.c].name)}</span><small>${COURSES[x.c].ects} კრედიტი</small></span><span class="score">${x.p}</span></div>`).join('')}</div><p class="note">GPA-ის სკალა: A 4.0, B 3.2, C 2.4, D 1.6, E 0.8</p>`;
}
function vExams() {
  return backBar('გამოცდები') + `<div class="list">${S.exams.map(e => { const d = new Date(e.ts); return `<button class="item" data-a="open" data-v="course" data-id="${e.c}"><span class="date-chip"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0, 3)}</small></span><span class="grow"><span class="t">${esc(COURSES[e.c].name)}</span><small>${esc(e.kind)}, ${fmtTime(e.ts)}, ${esc(e.room)}</small></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}</div>
  <div class="card"><dl class="kv"><dt>FX გამოცდა</dt><dd>შედეგიდან 5 დღეში</dd><dt>გასაჩივრება</dt><dd>3 სამუშაო დღე</dd></dl></div>
  <button class="btn ghost block" data-a="openAppPreset" data-type="გამოცდის გადატანა">გამოცდის გადატანის მოთხოვნა</button>`;
}
function vGroup(id) {
  const msgs = S.groups[id] || [];
  return `<div class="chat" id="chatlog">${msgs.map(m => m.me ? `<div class="bub me">${nl(m.text)}<small>${fmtTime(m.ts)}</small></div>` : `<div class="bub them"><span class="sender">${esc(m.from)}</span>${nl(m.text)}<small>${fmtTime(m.ts)}</small></div>`).join('') || '<div class="card empty">დაიწყე საუბარი.</div>'}</div>
  <form class="composer" data-f="group" data-id="${id}"><textarea name="m" rows="1" placeholder="შეტყობინება" aria-label="შეტყობინება"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}

Object.assign(SUB, { course: vCourse, swap: vSwap, electives: vElectives, grades: vGrades, exams: vExams, group: vGroup });
Object.assign(A, {
  swapPost: () => {
    const cur = S.sec.CS320, want = cur === 'A' ? 'B' : 'A';
    const mine = { id: uid(), user: ME.name, mine: true, course: 'CS320', have: cur, want, status: 'open' };
    S.swaps.push(mine); save(); render();
    later(1400, () => { const p = S.swaps.find(w => !w.mine && w.status === 'open' && w.have === want && w.want === cur); if (p) { mine.status = 'matched'; mine.partner = p.id; p.status = 'matched'; notify(`წყვილი მოიძებნა: ${p.user}`, 'swap'); } });
  },
  swapConfirm: () => {
    const mine = S.swaps.find(w => w.mine && w.status === 'matched'); if (!mine) return;
    mine.ok = true; save(); render();
    const p = S.swaps.find(w => w.id === mine.partner);
    later(1500, () => { p.ok = true; mine.status = 'registrar'; notify(`${p.user}-მაც დაადასტურა. გაცვლა რეგისტრატორთანაა.`, 'swap'); });
    later(5000, () => { mine.status = 'done'; p.status = 'done'; S.sec.CS320 = mine.want; notify(`გაცვლა დადასტურდა: ${SECTIONS.CS320[mine.want]}. ცხრილი განახლდა.`, 'calendar'); });
  },
  seatAlert: el => { const e = S.electives.find(x => x.id === el.dataset.id); e.alert = !e.alert; save(); render(); toast(e.alert ? 'ადგილის გათავისუფლებისას მაშინვე შეგატყობინებთ' : 'შეტყობინება გამორთულია'); if (e.alert) later(6000, () => { if (!e.alert) return; e.taken--; notify(`ადგილი გათავისუფლდა: ${e.name}. დარეგისტრირდი, სანამ სხვა დაიკავებს.`, 'electives'); }); },
  enroll: el => { const e = S.electives.find(x => x.id === el.dataset.id); if (e.taken >= e.seats) return; e.taken++; e.mine = true; e.alert = false; save(); render(); toast(`დარეგისტრირდი: ${e.name}`); },
  consult: el => { S.consults[el.dataset.id] = !S.consults[el.dataset.id]; save(); render(); if (S.consults[el.dataset.id]) toast('კონსულტაციაზე ჩაიწერე'); },
});
Object.assign(F, {
  group: f => { const m = f.elements.m.value.trim(); if (!m) return; const id = f.dataset.id; S.groups[id].push({ me: true, from: ME.name, text: m, ts: Date.now() }); save(); render();
    later(2500, () => S.groups[id].push({ from: 'დაჩი ბ.', text: 'მადლობა! 👍', ts: Date.now() })); },
});
