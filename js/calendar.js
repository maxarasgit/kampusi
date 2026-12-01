/* ---------- Unified calendar: everything with a time, in one place ---------- */
const KIND = { lecture: 'ლექცია', exam: 'გამოცდა', event: 'ღონისძიება', meet: 'შეხვედრა', due: 'ვადა' };
const dayStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const atTime = (day0, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return day0 + h * 36e5 + m * 6e4; };
const weekStart = ts => { const d = new Date(dayStart(ts)); return d.getTime() - ((d.getDay() + 6) % 7) * DAY; };
function consultSlot(c) { const str = COURSES[c].consult; return { day: WD.findIndex(w => str.startsWith(w)), time: str.match(/\d{2}:\d{2}/)[0], room: (str.match(/ოთახი (\S+)/) || [])[1] }; }
function calItems(from, to) {
  const out = [];
  for (let t = dayStart(from); t < to; t += DAY) {
    const dow = new Date(t).getDay();
    slotsOn(dow).forEach(s => out.push({ ts: atTime(t, s.start), end: atTime(t, s.end), kind: 'lecture', t: COURSES[s.c].name, sub: `${s.type}, ოთახი ${roomOf(s)}`, v: 'course', id: s.c }));
    Object.keys(S.consults).filter(c => S.consults[c]).forEach(c => { const cs = consultSlot(c); if (cs.day === dow) out.push({ ts: atTime(t, cs.time), kind: 'meet', t: `კონსულტაცია: ${COURSES[c].name}`, sub: `ოთახი ${cs.room}`, v: 'course', id: c }); });
    GIGS.filter(g => S.gigs[g.id] === 'hired').forEach(g => g.slots.filter(x => x.day === dow).forEach(x => out.push({ ts: atTime(t, x.start), end: atTime(t, x.end), kind: 'meet', t: g.title, sub: g.dept, v: 'gig', id: g.id })));
  }
  S.exams.forEach(e => out.push({ ts: e.ts, kind: 'exam', t: `${COURSES[e.c].name}, ${e.kind}`, sub: e.room, v: 'course', id: e.c }));
  S.events.filter(e => e.rsvp || e.done).forEach(e => { const tk = S.tickets.find(x => x.ev === e.id); out.push({ ts: e.ts, kind: 'event', t: e.title, sub: e.place, v: tk ? 'ticket' : 'events', id: tk?.id }); });
  S.invites.filter(i => i.status === 'accepted').forEach(i => out.push({ ts: i.slot, kind: 'meet', t: `გასაუბრება: ${i.org}`, sub: '30 წუთი, ონლაინ', v: 'invite', id: i.id }));
  S.tutoring.requests.filter(r => r.status === 'booked').forEach(r => out.push({ ts: r.when, kind: 'meet', t: `რეპეტიტორობა: ${r.from}`, sub: 'ბიბლიოთეკა, 1 საათი', v: 'tutoring' }));
  S.pay.filter(p => !p.paid).forEach(p => out.push({ ts: p.due + 10 * 36e5, kind: 'due', t: `${p.label}, ${gel(p.amount)}`, sub: 'გადახდის ვადა', v: 'pay' }));
  FUNDS.filter(f => f.deadline && eligible(f.rules) && !S.funds[f.id]).forEach(f => out.push({ ts: f.deadline + 18 * 36e5, kind: 'due', t: f.name, sub: 'განაცხადის ვადა', v: 'fund', id: f.id }));
  ABROAD.filter(a => a.deadline && eligible(a.req) && !S.abroad[a.id]?.submitted).forEach(a => out.push({ ts: a.deadline + 18 * 36e5, kind: 'due', t: a.name, sub: 'განაცხადის ვადა', v: 'abroadItem', id: a.id }));
  return out.filter(x => x.ts >= from && x.ts < to).sort((a, b) => a.ts - b.ts);
}
const calRow = x => `<button class="item cal-item k-${x.kind}" data-a="open" data-v="${x.v}"${x.id ? ` data-id="${x.id}"` : ''}><span class="time">${fmtTime(x.ts)}${x.end ? `<small>${fmtTime(x.end)}</small>` : ''}</span><span class="grow"><span class="t">${esc(x.t)}</span><small>${x.kind === 'lecture' || x.kind === 'due' ? '' : `${KIND[x.kind]}, `}${esc(x.sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
function vCalendar() {
  const view = ui.calView || 'week', sel = ui.calDay ?? dayStart(Date.now()), today = dayStart(Date.now());
  let label, body;
  if (view === 'day') {
    const list = calItems(sel, sel + DAY);
    label = `${WD[new Date(sel).getDay()]}, ${fmtDate(sel)}`;
    body = list.length ? `<div class="list">${list.map(calRow).join('')}</div>` : '<div class="card empty">ამ დღეს არაფერი გაქვს დაგეგმილი.</div>';
  } else if (view === 'week') {
    const ws = weekStart(sel); label = fmtRange(ws, ws + 6 * DAY);
    body = [0, 1, 2, 3, 4, 5, 6].map(k => { const d = ws + k * DAY, list = calItems(d, d + DAY); return `<h2 class="cal-day${d === today ? ' today' : ''}">${WD[new Date(d).getDay()]}<small>${fmtDate(d)}</small></h2>${list.length ? `<div class="list">${list.map(calRow).join('')}</div>` : '<p class="note">თავისუფალი დღე</p>'}`; }).join('');
  } else {
    const d0 = new Date(sel); d0.setDate(1); const first = dayStart(d0.getTime()), gs = weekStart(first), month = d0.getMonth();
    const all = calItems(gs, gs + 42 * DAY);
    label = `${MONTHS[month]} ${d0.getFullYear()}`;
    body = `<div class="month"><div class="month-head">${['ორ', 'სა', 'ოთ', 'ხუ', 'პა', 'შა', 'კვ'].map(x => `<span>${x}</span>`).join('')}</div><div class="month-grid">${Array.from({ length: 42 }, (_, k) => { const d = gs + k * DAY, kinds = [...new Set(all.filter(x => x.ts >= d && x.ts < d + DAY).map(x => x.kind))]; return `<button class="mday${new Date(d).getMonth() !== month ? ' out' : ''}${d === today ? ' today' : ''}${d === sel ? ' sel' : ''}" data-a="calPick" data-v="${d}"><b>${new Date(d).getDate()}</b><span class="dots">${kinds.slice(0, 3).map(kd => `<i class="k-${kd}"></i>`).join('')}</span></button>`; }).join('')}</div></div>
    <h2>${WD[new Date(sel).getDay()]}, ${fmtDate(sel)}</h2>${(l => l.length ? `<div class="list">${l.map(calRow).join('')}</div>` : '<div class="card empty">ამ დღეს არაფერი გაქვს.</div>')(calItems(sel, sel + DAY))}`;
  }
  return backBar('კალენდარი') + seg('calView', [['day', 'დღე'], ['week', 'კვირა'], ['month', 'თვე']], view) + `
  <div class="cal-nav"><button class="icon-btn" data-a="calNav" data-v="-1" aria-label="წინა">${IC.back}</button><b>${label}</b><button class="icon-btn flip" data-a="calNav" data-v="1" aria-label="შემდეგი">${IC.back}</button></div>
  ${sel !== today ? '<button class="more-row" data-a="calToday">დღევანდელზე დაბრუნება</button>' : ''}
  <div class="legend cal-legend">${Object.entries(KIND).map(([k, l]) => `<span><i class="k-${k}"></i>${l}</span>`).join('')}</div>${body}
  <div class="card">${toggle('gsync', S.settings.gsync, `<b>Google Calendar</b><small>${S.settings.gsync ? `სინქრონიზებულია: ${esc(S.contact.email.replace(/@.+/, '@gmail.com'))}` : 'ყველაფერი შენს ტელეფონის კალენდარშიც გამოჩნდება'}</small>`)}</div>`;
}

Object.assign(SUB, { calendar: vCalendar });
Object.assign(A, {
  calNav: el => { const v = ui.calView || 'week', d = ui.calDay ?? dayStart(Date.now()), k = +el.dataset.v; if (v === 'month') { const x = new Date(d); x.setDate(1); x.setMonth(x.getMonth() + k); ui.calDay = dayStart(x.getTime()); } else ui.calDay = d + k * (v === 'week' ? 7 : 1) * DAY; render(); },
  calToday: () => { ui.calDay = dayStart(Date.now()); render(); },
  calPick: el => { ui.calDay = +el.dataset.v; render(); },
  gsync: () => { S.settings.gsync = !S.settings.gsync; save(); render(); if (S.settings.gsync) { const n = calItems(Date.now(), Date.now() + 30 * DAY).length; buzz(); toast(`Google Calendar დაკავშირდა: ${n} ჩანაწერი დაემატა`); } },
});
