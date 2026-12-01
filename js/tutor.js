/* ---------- Tutor ---------- */
const tutorOf = c => (S.tutor[c] ||= { known: {}, picks: {}, qa: [], done: {} });
const QUIZ_XP = 20;
const firstSentence = s => (s.match(/^[^.!?]+[.!?]/) || [s])[0];
/* a study kit: flashcards, a quiz and a plan with the student's progress. A course's materials are one source;
   copilot.js adds processed lectures. Each source returns a kit for its own ids and nothing for the rest. */
const KIT_SOURCES = [c => {
  const m = MATERIALS[c]; if (!m) return null;
  return { title: COURSES[c].short || COURSES[c].name, from: 'ლექტორის მასალიდან', cards: m.cards, quiz: m.quiz, topics: m.topics.map(x => x.t), xp: QUIZ_XP,
    explain: x => firstSentence(m.topics.find(tp => tp.t === x.t)?.sum || ''), st: tutorOf(c), exam: S.exams.find(e => e.c === c) };
}];
const kitOf = id => { for (const src of KIT_SOURCES) { const k = src(id); if (k) return k; } return null; };
function readiness(id) {
  const k = kitOf(id); if (!k) return 0;
  const known = Object.values(k.st.known).filter(Boolean).length / k.cards.length;
  const answered = Object.keys(k.st.picks).length, right = Object.entries(k.st.picks).filter(([i, p]) => k.quiz[i].a === p).length;
  return Math.round((known * 0.4 + (answered ? right / k.quiz.length : 0) * 0.6) * 100);
}
const weakTopics = id => { const k = kitOf(id); return [...new Set(Object.entries(k.st.picks).filter(([i, p]) => k.quiz[i].a !== p).map(([i]) => k.quiz[i].t))]; };
/* every day from tomorrow to the eve of the exam: weak topics first, then review rounds, a full practice test last */
function studyPlan(id) {
  const k = kitOf(id); if (!k?.exam || !k.topics.length) return [];
  const days = []; for (let d = 1; at(d) < k.exam.ts - DAY; d++) days.push(at(d));
  if (!days.length) return [];
  const weak = weakTopics(id), order = [...k.topics].sort((a, b) => weak.includes(b) - weak.includes(a));
  const study = days.slice(0, -1), per = Math.ceil(order.length / Math.max(1, study.length)), firstDays = Math.ceil(order.length / per);
  const items = [];
  study.forEach((ts, d) => {
    if (d < firstDays) order.slice(d * per, d * per + per).forEach(t => items.push({ ts, t, mins: weak.includes(t) ? 60 : 40, weak: weak.includes(t) }));
    else { const t = order[(d - firstDays) % order.length]; items.push({ ts, t: `გამეორება: ${t}`, mins: 25, weak: weak.includes(t) }); }
  });
  items.push({ ts: days.at(-1), t: 'სრული სავარჯიშო ტესტი', mins: 60 });
  return items;
}
async function tutorAsk(c, q) {
  q = q.trim(); if (!q || ui.busy.tutor) return;
  const m = MATERIALS[c], t = tutorOf(c); ui.busy.tutor = true; render();
  const hit = m.topics.find(x => x.k.test(q));
  const fallback = () => JSON.stringify(hit ? { answer: hit.sum, source: `ლექცია ${hit.w}, ${hit.t}` } : { answer: 'ამ კითხვაზე პასუხი ლექტორის მასალებში ვერ ვიპოვე. სცადე სხვა სიტყვებით, ან ჰკითხე ლექტორს კონსულტაციაზე.', source: '' });
  const text = await ai('tutor', `საგანი: ${COURSES[c].name}\nლექციები:\n${m.topics.map(x => `ლექცია ${x.w}, ${x.t}: ${x.sum}`).join('\n')}\nკითხვა: ${q}`, fallback);
  const j = parseJSON(text) || JSON.parse(fallback());
  t.qa.push({ q, a: String(j.answer || ''), src: String(j.source || '') }); ui.busy.tutor = false; save(); render();
}

/* ---------- AI tutor: summary, flashcards, quiz, plan ---------- */
const LETTERS = ['A', 'B', 'C', 'D'];
function topicStatus(c, topic) {
  const k = kitOf(c), t = k.st, asked = k.quiz.map((q, i) => [q, i]).filter(([q, i]) => q.t === topic && t.picks[i] !== undefined);
  if (!asked.length) return 'new';
  return asked.every(([q, i]) => t.picks[i] === q.a) ? 'ok' : 'weak';
}
const STATUS = { ok: ['ok', 'ნასწავლი'], weak: ['warn', 'გასამეორებელი'], new: ['', 'ახალი'] };
const segBar = (n, cls) => `<div class="seg-bar">${Array.from({ length: n }, (_, k) => `<i class="${cls(k)}"></i>`).join('')}</div>`;

function vTutor(c) {
  const m = MATERIALS[c], tab = ui.tt?.[c] || 'sum', ex = S.exams.find(e => e.c === c);
  const head = backBar('AI რეპეტიტორი') + `<p class="sub">${esc(COURSES[c].name)}. პასუხები ლექტორის ${m.count} მასალიდანაა${ex ? `, გამოცდამდე ${daysLeft(ex.ts)} დღეა` : ''}.</p>` + seg('tt', [['sum', 'შეჯამება'], ['cards', 'ბარათები'], ['quiz', 'ტესტი'], ['plan', 'გეგმა']], tab);
  return head + ({ sum: tutorSummary, cards: kitCards, quiz: kitQuiz, plan: kitPlan }[tab])(c);
}
function tutorSummary(c) {
  const m = MATERIALS[c], t = tutorOf(c), rd = readiness(c), st = m.topics.map(x => topicStatus(c, x.t));
  const okN = st.filter(x => x === 'ok').length, weakN = st.filter(x => x === 'weak').length;
  return `<div class="card tutor-hero"><div class="row"><span class="ring lg" style="--p:${rd}" aria-label="მზადყოფნა ${rd}%"><b>${rd}<i>%</i></b></span><span class="grow"><b>გამოცდისთვის მზადყოფნა</b><small>${m.topics.length} თემიდან ${okN} ნასწავლი${weakN ? `, ${weakN} გასამეორებელი` : ''}</small></span></div>
  <div class="grid2"><button class="btn ghost" data-a="ttGo" data-id="${c}" data-v="cards">${IC.book}ბარათები</button><button class="btn" data-a="ttGo" data-id="${c}" data-v="quiz">${IC.check}ტესტი</button></div></div>
  <h2>თემები</h2><div class="list topics">${m.topics.map((x, k) => { const [cls, label] = STATUS[st[k]]; return `<details class="topic"><summary><span class="topic-n">${x.w}</span><span class="grow"><span class="t">${esc(x.t)}</span><small class="st ${cls}">${label}</small></span><span class="chev" aria-hidden="true">›</span></summary><div class="topic-body"><p>${esc(x.sum)}</p><small>ლექცია ${x.w}, ლექტორის მასალიდან</small></div></details>`; }).join('')}</div>
  <h2>ჰკითხე მასალას</h2>${t.qa.map(q => `<div class="qa"><div class="bub me">${esc(q.q)}</div><div class="bub them">${nl(q.a)}${q.src ? `<small>წყარო: ${esc(q.src)}</small>` : ''}</div></div>`).join('')}${ui.busy.tutor ? typing() : ''}
  <form class="composer inline" data-f="tutorAsk" data-id="${c}"><textarea name="q" rows="1" placeholder="მაგ.: რა არის 3NF?" aria-label="კითხვა"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}
/* ---------- Kit views, shared by the tutor and processed lectures ---------- */
/* flashcards: one pass through a deck, then repeat only the unknown ones */
const fcOf = id => (ui.fc ||= {})[id] ||= { order: kitOf(id).cards.map((_, i) => i), pos: 0, flipped: false };
function kitCards(id) {
  const k = kitOf(id), t = k.st, d = fcOf(id), known = k.cards.filter((_, i) => t.known[i]).length;
  if (d.pos >= d.order.length) {
    const left = k.cards.map((_, i) => i).filter(i => !t.known[i]);
    return `<div class="card result center"><span class="ok-ic big">${IC.check}</span><h3>დასტა დასრულდა</h3><p class="muted">იცი ${known}, გასამეორებელია ${left.length} ბარათი ${k.cards.length}-დან.</p>
    <div class="grid2">${left.length ? `<button class="btn" data-a="fcRestart" data-id="${esc(id)}" data-v="left">გაიმეორე ${left.length}</button>` : ''}<button class="btn ${left.length ? 'ghost' : ''}" data-a="fcRestart" data-id="${esc(id)}" data-v="all">თავიდან</button></div></div>`;
  }
  const i = d.order[d.pos], [q, a] = k.cards[i];
  return `<div class="row between"><small>ბარათი ${d.pos + 1}/${d.order.length}</small><small>იცი ${known}/${k.cards.length}</small></div>${segBar(d.order.length, n => n < d.pos ? (t.known[d.order[n]] ? 'ok' : 'no') : n === d.pos ? 'now' : '')}
  <button class="fcard${d.flipped ? ' on' : ''}" data-a="fcFlip" data-id="${esc(id)}" aria-label="${d.flipped ? 'კითხვის ნახვა' : 'პასუხის ნახვა'}"><span class="fcard-in"><span class="face face-front"><small>კითხვა</small><b>${esc(q)}</b><small class="hint">შეეხე, რომ ნახო პასუხი</small></span><span class="face face-back"><small>პასუხი</small><b>${esc(a)}</b></span></span></button>
  <div class="grid2"><button class="btn ghost" data-a="fcMark" data-id="${esc(id)}" data-v="0">${IC.x}არ ვიცი</button><button class="btn" data-a="fcMark" data-id="${esc(id)}" data-v="1">${IC.check}ვიცი</button></div>`;
}
/* quiz: instant feedback with the right answer explained, streak, results by topic, retry mistakes */
function kitQuiz(id) {
  const k = kitOf(id), t = k.st, s = ui.qz?.[id], eid = esc(id);
  if (!s) {
    const weak = k.quiz.map((q, i) => i).filter(i => t.picks[i] !== undefined && t.picks[i] !== k.quiz[i].a);
    return `<div class="card quiz-start"><span class="quiz-ic">${IC.check}</span><h3>ტესტი: ${esc(k.title)}</h3><p class="muted">${k.quiz.length} კითხვა ${k.from}. ყოველ პასუხზე ნახავ ახსნას.${t.best !== undefined ? ` საუკეთესო შედეგი: ${t.best}/${k.quiz.length}.` : ''}</p>
    <button class="btn block" data-a="quizStart" data-id="${eid}" data-v="all">დაწყება</button>${weak.length ? `<button class="btn ghost block" data-a="quizStart" data-id="${eid}" data-v="wrong">შეცდომების გამეორება (${weak.length})</button>` : ''}
    ${k.xp && !t.quizXp ? `<small class="center-text">80% და მეტზე +${k.xp} XP</small>` : ''}</div>`;
  }
  if (s.pos >= s.order.length) {
    const right = s.order.filter(i => s.ans[i] === k.quiz[i].a).length, pct = Math.round(right / s.order.length * 100), wrong = s.order.filter(i => s.ans[i] !== k.quiz[i].a);
    const topics = [...new Set(s.order.map(i => k.quiz[i].t))];
    return `<div class="card result"><div class="row"><span class="ring lg" style="--p:${pct}" aria-label="შედეგი ${pct}%"><b>${pct}<i>%</i></b></span><span class="grow"><b>${right}/${s.order.length} სწორი</b><small>${pct >= 80 ? 'შესანიშნავია, გამოცდისთვის მზად ხარ.' : pct >= 50 ? 'კარგია, ცოტა გამეორება და მზად იქნები.' : 'თემები გეგმაში წინ გადავიდა.'}</small>${s.xp ? `<span class="pill blue">+${s.xp} XP</span>` : ''}</span></div>
    <div class="list flat">${topics.map(tp => { const qs = s.order.filter(i => k.quiz[i].t === tp), ok = qs.every(i => s.ans[i] === k.quiz[i].a); return `<div class="item"><span class="${ok ? 'ok-ic' : 'no-ic bad'}">${ok ? IC.check : IC.x}</span><span class="grow"><span class="t">${esc(tp)}</span></span></div>`; }).join('')}</div>
    <div class="grid2">${wrong.length ? `<button class="btn" data-a="quizStart" data-id="${eid}" data-v="wrong">გაიმეორე ${wrong.length}</button>` : `<button class="btn" data-a="ttGo" data-id="${eid}" data-v="plan">გეგმა</button>`}<button class="btn ghost" data-a="quizStart" data-id="${eid}" data-v="all">თავიდან</button></div></div>`;
  }
  const i = s.order[s.pos], x = k.quiz[i], picked = s.ans[i], done = picked !== undefined, ok = picked === x.a;
  return `<div class="row between"><small>კითხვა ${s.pos + 1}/${s.order.length}</small>${s.streak >= 2 ? `<span class="pill ok">${s.streak} ზედიზედ სწორი</span>` : `<small>${esc(x.t)}</small>`}</div>
  ${segBar(s.order.length, n => n < s.pos ? (s.ans[s.order[n]] === k.quiz[s.order[n]].a ? 'ok' : 'no') : n === s.pos ? (done ? (ok ? 'ok' : 'no') : 'now') : '')}
  <div class="card quiz-q"><h3>${esc(x.q)}</h3><div class="opts">${x.o.map((o, n) => `<button class="opt${!done ? '' : n === x.a ? ' right' : n === picked ? ' wrong' : ' dim'}" data-a="quizAnswer" data-id="${eid}" data-v="${n}" ${done ? 'disabled' : ''}><span class="opt-l">${done && n === x.a ? IC.check : done && n === picked ? IC.x : LETTERS[n]}</span><span>${esc(o)}</span></button>`).join('')}</div>
  ${done ? `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? 'სწორია' : `სწორი პასუხია: ${esc(x.o[x.a])}`}</b><p>${esc(k.explain(x))}</p></div><button class="btn block" data-a="quizNext2" data-id="${eid}">${s.pos + 1 < s.order.length ? 'შემდეგი კითხვა' : 'შედეგის ნახვა'}</button>` : ''}</div>`;
}
function kitPlan(id) {
  const t = kitOf(id).st, plan = studyPlan(id);
  return plan.length ? `<div class="list">${plan.map((p, n) => `<button class="item" data-a="planDone" data-id="${esc(id)}" data-i="${n}"><span class="tick${t.done[n] ? ' on' : ''}">${IC.check}</span><span class="grow"><span class="t${t.done[n] ? ' read' : ''}">${esc(p.t)}</span><small>${WD[new Date(p.ts).getDay()]}, ${fmtDate(p.ts)}, ${p.mins} წთ${p.weak ? ', სუსტი თემა' : ''}</small></span></button>`).join('')}</div><p class="note">გეგმა გამოცდამდე ყოველ დღეს ფარავს და ტესტის შედეგით ლაგდება.</p>` : '<div class="card empty">ამ საგანში გამოცდა ჯერ არ არის დანიშნული.</div>';
}

Object.assign(SUB, { tutor: vTutor });
Object.assign(A, {
  planDone: el => { const t = kitOf(el.dataset.id).st, i = el.dataset.i; t.done[i] = !t.done[i]; save(); render(); },
  ttGo: el => { ui.tt = { ...ui.tt, [el.dataset.id]: el.dataset.v }; window.scrollTo(0, 0); render(); },
  fcFlip: el => { const d = fcOf(el.dataset.id); d.flipped = !d.flipped; render(); },
  fcMark: el => { const id = el.dataset.id, d = fcOf(id); kitOf(id).st.known[d.order[d.pos]] = el.dataset.v === '1'; d.pos++; d.flipped = false; buzz(); save(); render(); },
  fcRestart: el => { const id = el.dataset.id, k = kitOf(id), all = k.cards.map((_, i) => i); ui.fc[id] = { order: el.dataset.v === 'left' ? all.filter(i => !k.st.known[i]) : all, pos: 0, flipped: false }; render(); },
  quizStart: el => {
    const id = el.dataset.id, k = kitOf(id), all = k.quiz.map((_, i) => i);
    const order = el.dataset.v === 'wrong' ? all.filter(i => k.st.picks[i] !== undefined && k.st.picks[i] !== k.quiz[i].a) : all;
    ui.qz = { ...ui.qz, [id]: { order: order.length ? order : all, pos: 0, ans: {}, streak: 0, xp: 0 } }; render();
  },
  quizAnswer: el => {
    const id = el.dataset.id, k = kitOf(id), s = ui.qz[id], i = s.order[s.pos], ok = +el.dataset.v === k.quiz[i].a;
    s.ans[i] = +el.dataset.v; k.st.picks[i] = +el.dataset.v; s.streak = ok ? s.streak + 1 : 0; buzz(); save(); render();
  },
  quizNext2: el => {
    const id = el.dataset.id, s = ui.qz[id], k = kitOf(id), t = k.st; s.pos++;
    if (s.pos >= s.order.length) {
      const right = s.order.filter(i => s.ans[i] === k.quiz[i].a).length, full = s.order.length === k.quiz.length;
      if (full) t.best = Math.max(t.best ?? 0, right);
      if (k.xp && !t.quizXp && full && right / k.quiz.length >= .8) { t.quizXp = true; s.xp = k.xp; S.xp += k.xp; S.xpEarned += k.xp; celebrate(); toast(`+${k.xp} XP`); }
      save();
    }
    window.scrollTo(0, 0); render();
  },
});
Object.assign(F, {
  tutorAsk: f => { const q = f.elements.q.value; f.elements.q.value = ''; tutorAsk(f.dataset.id, q); },
});
