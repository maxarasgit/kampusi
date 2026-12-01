/* ---------- Tutor ---------- */
const tutorOf = c => (S.tutor[c] ||= { known: {}, picks: {}, qa: [], done: {} });
function readiness(c) {
  const m = MATERIALS[c]; if (!m) return 0; const t = tutorOf(c);
  const known = Object.values(t.known).filter(Boolean).length / m.cards.length;
  const answered = Object.keys(t.picks).length, right = Object.entries(t.picks).filter(([i, p]) => m.quiz[i].a === p).length;
  return Math.round((known * 0.4 + (answered ? right / m.quiz.length : 0) * 0.6) * 100);
}
const weakTopics = c => { const m = MATERIALS[c], t = tutorOf(c); return [...new Set(Object.entries(t.picks).filter(([i, p]) => m.quiz[i].a !== p).map(([i]) => m.quiz[i].t))]; };
function studyPlan(c) {
  const m = MATERIALS[c], ex = S.exams.find(e => e.c === c); if (!m || !ex) return [];
  const weak = weakTopics(c), order = [...m.topics].sort((a, b) => weak.includes(b.t) - weak.includes(a.t)).map(x => x.t);
  const days = []; for (let d = 1; days.length < 8 && at(d) < ex.ts - DAY; d++) days.push(at(d));
  const items = []; let i = 0;
  days.slice(0, -1).forEach(ts => { for (let k = 0; k < 2 && i < order.length; k++, i++) items.push({ ts, t: order[i], mins: weak.includes(order[i]) ? 60 : 40, weak: weak.includes(order[i]) }); });
  items.push({ ts: days.at(-1) || at(1), t: 'სრული სავარჯიშო ტესტი', mins: 60 });
  return items;
}
async function tutorAsk(c, q) {
  q = q.trim(); if (!q || ui.busy.tutor) return;
  const m = MATERIALS[c], t = tutorOf(c); ui.busy.tutor = true; render();
  const hit = m.topics.find(x => x.k.test(q));
  const fallback = () => JSON.stringify(hit ? { answer: hit.sum, source: `ლექცია ${hit.w}, ${hit.t}` } : { answer: 'ამ კითხვაზე პასუხი ლექტორის მასალებში ვერ ვიპოვე. სცადე სხვა სიტყვებით, ან ჰკითხე ლექტორს კონსულტაციაზე.', source: '' });
  const r = await ask(`შენ ხარ AI რეპეტიტორი საგანში „${COURSES[c].name}“. უპასუხე მხოლოდ ქვემოთ მოცემული ლექციების მიხედვით, ქართულად, 2 ან 3 წინადადებით, სტუდენტს მიმართე „შენ“-ით. არ გამოიყენო ტირე. თუ პასუხი მასალაში არ არის, ასე თქვი.
დააბრუნე მხოლოდ JSON: {"answer":"...","source":"ლექცია N, თემა"}
ლექციები:\n${m.topics.map(x => `ლექცია ${x.w}, ${x.t}: ${x.sum}`).join('\n')}\nკითხვა: ${q}`, fallback);
  const j = parseJSON(r.text) || JSON.parse(fallback());
  t.qa.push({ q, a: String(j.answer || ''), src: String(j.source || '') }); ui.busy.tutor = false; save(); render();
}

/* ---------- AI tutor: summary, flashcards, quiz, plan ---------- */
const QUIZ_XP = 20;
const LETTERS = ['A', 'B', 'C', 'D'];
const firstSentence = s => (s.match(/^[^.!?]+[.!?]/) || [s])[0];
function topicStatus(c, topic) {
  const m = MATERIALS[c], t = tutorOf(c), asked = m.quiz.map((q, i) => [q, i]).filter(([q, i]) => q.t === topic && t.picks[i] !== undefined);
  if (!asked.length) return 'new';
  return asked.every(([q, i]) => t.picks[i] === q.a) ? 'ok' : 'weak';
}
const STATUS = { ok: ['ok', 'ნასწავლი'], weak: ['warn', 'გასამეორებელი'], new: ['', 'ახალი'] };
const segBar = (n, cls) => `<div class="seg-bar">${Array.from({ length: n }, (_, k) => `<i class="${cls(k)}"></i>`).join('')}</div>`;

function vTutor(c) {
  const m = MATERIALS[c], tab = ui.tt?.[c] || 'sum', ex = S.exams.find(e => e.c === c);
  const head = backBar('AI რეპეტიტორი') + `<p class="sub">${esc(COURSES[c].name)}. პასუხები ლექტორის ${m.count} მასალიდანაა${ex ? `, გამოცდამდე ${daysLeft(ex.ts)} დღეა` : ''}.</p>` + seg('tt', [['sum', 'შეჯამება'], ['cards', 'ბარათები'], ['quiz', 'ტესტი'], ['plan', 'გეგმა']], tab);
  return head + ({ sum: tutorSummary, cards: tutorCards, quiz: tutorQuiz, plan: tutorPlan }[tab])(c);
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
/* flashcards: one pass through a deck, then repeat only the unknown ones */
const fcOf = c => (ui.fc ||= {})[c] ||= { order: MATERIALS[c].cards.map((_, i) => i), pos: 0, flipped: false };
function tutorCards(c) {
  const m = MATERIALS[c], t = tutorOf(c), d = fcOf(c), known = m.cards.filter((_, i) => t.known[i]).length;
  if (d.pos >= d.order.length) {
    const left = m.cards.map((_, i) => i).filter(i => !t.known[i]);
    return `<div class="card result center"><span class="ok-ic big">${IC.check}</span><h3>დასტა დასრულდა</h3><p class="muted">იცი ${known}, გასამეორებელია ${left.length} ბარათი ${m.cards.length}-დან.</p>
    <div class="grid2">${left.length ? `<button class="btn" data-a="fcRestart" data-id="${c}" data-v="left">გაიმეორე ${left.length}</button>` : ''}<button class="btn ${left.length ? 'ghost' : ''}" data-a="fcRestart" data-id="${c}" data-v="all">თავიდან</button></div></div>`;
  }
  const i = d.order[d.pos], [q, a] = m.cards[i];
  return `<div class="row between"><small>ბარათი ${d.pos + 1}/${d.order.length}</small><small>იცი ${known}/${m.cards.length}</small></div>${segBar(d.order.length, k => k < d.pos ? (t.known[d.order[k]] ? 'ok' : 'no') : k === d.pos ? 'now' : '')}
  <button class="fcard${d.flipped ? ' on' : ''}" data-a="fcFlip" data-id="${c}" aria-label="${d.flipped ? 'კითხვის ნახვა' : 'პასუხის ნახვა'}"><span class="fcard-in"><span class="face face-front"><small>კითხვა</small><b>${esc(q)}</b><small class="hint">შეეხე, რომ ნახო პასუხი</small></span><span class="face face-back"><small>პასუხი</small><b>${esc(a)}</b></span></span></button>
  <div class="grid2"><button class="btn ghost" data-a="fcMark" data-id="${c}" data-v="0">${IC.x}არ ვიცი</button><button class="btn" data-a="fcMark" data-id="${c}" data-v="1">${IC.check}ვიცი</button></div>`;
}
/* quiz: instant feedback with the right answer explained, streak, results by topic, retry mistakes */
function tutorQuiz(c) {
  const m = MATERIALS[c], t = tutorOf(c), s = ui.qz?.[c];
  if (!s) {
    const weak = m.quiz.map((q, i) => i).filter(i => t.picks[i] !== undefined && t.picks[i] !== m.quiz[i].a);
    return `<div class="card quiz-start"><span class="quiz-ic">${IC.check}</span><h3>ტესტი: ${esc(COURSES[c].short || COURSES[c].name)}</h3><p class="muted">${m.quiz.length} კითხვა ლექტორის მასალიდან. ყოველ პასუხზე ნახავ ახსნას.${t.best !== undefined ? ` საუკეთესო შედეგი: ${t.best}/${m.quiz.length}.` : ''}</p>
    <button class="btn block" data-a="quizStart" data-id="${c}" data-v="all">დაწყება</button>${weak.length ? `<button class="btn ghost block" data-a="quizStart" data-id="${c}" data-v="wrong">შეცდომების გამეორება (${weak.length})</button>` : ''}
    ${t.quizXp ? '' : `<small class="center-text">80% და მეტზე +${QUIZ_XP} XP</small>`}</div>`;
  }
  if (s.pos >= s.order.length) {
    const right = s.order.filter(i => s.ans[i] === m.quiz[i].a).length, pct = Math.round(right / s.order.length * 100), wrong = s.order.filter(i => s.ans[i] !== m.quiz[i].a);
    const topics = [...new Set(s.order.map(i => m.quiz[i].t))];
    return `<div class="card result"><div class="row"><span class="ring lg" style="--p:${pct}" aria-label="შედეგი ${pct}%"><b>${pct}<i>%</i></b></span><span class="grow"><b>${right}/${s.order.length} სწორი</b><small>${pct >= 80 ? 'შესანიშნავია, გამოცდისთვის მზად ხარ.' : pct >= 50 ? 'კარგია, ცოტა გამეორება და მზად იქნები.' : 'თემები გეგმაში წინ გადავიდა.'}</small>${s.xp ? `<span class="pill blue">+${s.xp} XP</span>` : ''}</span></div>
    <div class="list flat">${topics.map(tp => { const qs = s.order.filter(i => m.quiz[i].t === tp), ok = qs.every(i => s.ans[i] === m.quiz[i].a); return `<div class="item"><span class="${ok ? 'ok-ic' : 'no-ic bad'}">${ok ? IC.check : IC.x}</span><span class="grow"><span class="t">${esc(tp)}</span></span></div>`; }).join('')}</div>
    <div class="grid2">${wrong.length ? `<button class="btn" data-a="quizStart" data-id="${c}" data-v="wrong">გაიმეორე ${wrong.length}</button>` : `<button class="btn" data-a="ttGo" data-id="${c}" data-v="plan">გეგმა</button>`}<button class="btn ghost" data-a="quizStart" data-id="${c}" data-v="all">თავიდან</button></div></div>`;
  }
  const i = s.order[s.pos], x = m.quiz[i], picked = s.ans[i], done = picked !== undefined, ok = picked === x.a;
  return `<div class="row between"><small>კითხვა ${s.pos + 1}/${s.order.length}</small>${s.streak >= 2 ? `<span class="pill ok">${s.streak} ზედიზედ სწორი</span>` : `<small>${esc(x.t)}</small>`}</div>
  ${segBar(s.order.length, k => k < s.pos ? (s.ans[s.order[k]] === m.quiz[s.order[k]].a ? 'ok' : 'no') : k === s.pos ? (done ? (ok ? 'ok' : 'no') : 'now') : '')}
  <div class="card quiz-q"><h3>${esc(x.q)}</h3><div class="opts">${x.o.map((o, k) => `<button class="opt${!done ? '' : k === x.a ? ' right' : k === picked ? ' wrong' : ' dim'}" data-a="quizAnswer" data-id="${c}" data-v="${k}" ${done ? 'disabled' : ''}><span class="opt-l">${done && k === x.a ? IC.check : done && k === picked ? IC.x : LETTERS[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
  ${done ? `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? 'სწორია' : `სწორი პასუხია: ${esc(x.o[x.a])}`}</b><p>${esc(firstSentence(m.topics.find(tp => tp.t === x.t)?.sum || ''))}</p></div><button class="btn block" data-a="quizNext2" data-id="${c}">${s.pos + 1 < s.order.length ? 'შემდეგი კითხვა' : 'შედეგის ნახვა'}</button>` : ''}</div>`;
}
function tutorPlan(c) {
  const t = tutorOf(c), plan = studyPlan(c);
  return plan.length ? `<div class="list">${plan.map((p, k) => `<button class="item" data-a="planDone" data-id="${c}" data-i="${k}"><span class="tick${t.done[k] ? ' on' : ''}">${IC.check}</span><span class="grow"><span class="t${t.done[k] ? ' read' : ''}">${esc(p.t)}</span><small>${WD[new Date(p.ts).getDay()]}, ${fmtDate(p.ts)}, ${p.mins} წთ${p.weak ? ', სუსტი თემა' : ''}</small></span></button>`).join('')}</div><p class="note">გეგმა თავისუფალ დღეებს იყენებს და ტესტის შედეგით ლაგდება.</p>` : '<div class="card empty">ამ საგანში გამოცდა ჯერ არ არის დანიშნული.</div>';
}

Object.assign(SUB, { tutor: vTutor });
Object.assign(A, {
  planDone: el => { const t = tutorOf(el.dataset.id), i = el.dataset.i; t.done[i] = !t.done[i]; save(); render(); },
  ttGo: el => { ui.tt = { ...ui.tt, [el.dataset.id]: el.dataset.v }; window.scrollTo(0, 0); render(); },
  fcFlip: el => { const d = fcOf(el.dataset.id); d.flipped = !d.flipped; render(); },
  fcMark: el => { const c = el.dataset.id, d = fcOf(c); tutorOf(c).known[d.order[d.pos]] = el.dataset.v === '1'; d.pos++; d.flipped = false; buzz(); save(); render(); },
  fcRestart: el => { const c = el.dataset.id, t = tutorOf(c), all = MATERIALS[c].cards.map((_, i) => i); ui.fc[c] = { order: el.dataset.v === 'left' ? all.filter(i => !t.known[i]) : all, pos: 0, flipped: false }; render(); },
  quizStart: el => {
    const c = el.dataset.id, m = MATERIALS[c], t = tutorOf(c), all = m.quiz.map((_, i) => i);
    const order = el.dataset.v === 'wrong' ? all.filter(i => t.picks[i] !== undefined && t.picks[i] !== m.quiz[i].a) : all;
    ui.qz = { ...ui.qz, [c]: { order: order.length ? order : all, pos: 0, ans: {}, streak: 0, xp: 0 } }; render();
  },
  quizAnswer: el => {
    const c = el.dataset.id, s = ui.qz[c], i = s.order[s.pos], ok = +el.dataset.v === MATERIALS[c].quiz[i].a;
    s.ans[i] = +el.dataset.v; tutorOf(c).picks[i] = +el.dataset.v; s.streak = ok ? s.streak + 1 : 0; buzz(); save(); render();
  },
  quizNext2: el => {
    const c = el.dataset.id, s = ui.qz[c], m = MATERIALS[c], t = tutorOf(c); s.pos++;
    if (s.pos >= s.order.length) {
      const right = s.order.filter(i => s.ans[i] === m.quiz[i].a).length;
      if (s.order.length === m.quiz.length) t.best = Math.max(t.best ?? 0, right);
      if (!t.quizXp && right / m.quiz.length >= .8 && s.order.length === m.quiz.length) { t.quizXp = true; s.xp = QUIZ_XP; S.xp += QUIZ_XP; S.xpEarned += QUIZ_XP; celebrate(); toast(`+${QUIZ_XP} XP`); }
      save();
    }
    window.scrollTo(0, 0); render();
  },
});
Object.assign(F, {
  tutorAsk: f => { const q = f.elements.q.value; f.elements.q.value = ''; tutorAsk(f.dataset.id, q); },
});
