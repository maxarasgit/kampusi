/* Lecture to exam copilot: record or upload a lecture, then a summary, key terms, flashcards, a practice exam,
   likely exam questions and a day-by-day plan to the exam. Gemini through the relay, the local path below otherwise. */
const LEC_MIN = 300; // characters of transcript worth processing
const LEC_MAX = 60000; // characters kept from one lecture
const LEC_AI_MAX = 38000; // characters of transcript sent to the relay, under its input cap of 40,000 for the long generations with room for the course details
const LEC_FILE_MAX = 300000; // bytes of an uploaded transcript
const PIPE = ['ტრანსკრიპტის მომზადება', 'მთავარი აზრების გამოყოფა', 'ტერმინები და ბარათები', 'სავარჯიშო ტესტი', 'გეგმა გამოცდამდე'];
const PIPE_STEP = 900;
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const REC_ERR = {
  'not-allowed': 'მიკროფონზე წვდომა არ არის. ჩართე ის ბრაუზერის პარამეტრებში.',
  'service-not-allowed': 'მიკროფონზე წვდომა არ არის. ჩართე ის ბრაუზერის პარამეტრებში.',
  'audio-capture': 'მიკროფონი ვერ მოიძებნა.',
  network: 'ტრანსკრიფციას ინტერნეტი სჭირდება. ატვირთე ტრანსკრიპტი.',
  'language-not-supported': 'ეს ბრაუზერი ქართულ ტრანსკრიფციას ვერ აკეთებს. ატვირთე ტრანსკრიპტი.',
};

const lecById = id => S.lectures.find(l => l.id === id);
const lecCourses = () => Object.entries(COURSES).filter(([, c]) => c.current);
const lecDefaultCourse = () => liveClass()?.c || nextClass()?.s.c || lecCourses()[0][0];
const lecExam = c => S.exams.find(e => e.c === c);
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
KIT_SOURCES.push(id => {
  const l = lecById(id);
  return l && { title: l.title, from: 'ლექციის ჩანაწერიდან', cards: l.cards, quiz: l.quiz, topics: l.topics, xp: 0, explain: x => x.e, st: l.st, exam: lecExam(l.c) };
});

/* ---------- Local path: the lecture's own words, grounded in the course materials ---------- */
const LEC_STOP = new Set(('და რომ არის ეს ის რა თუ არ ან კი ერთი ამ იმ როცა რომელიც რომელსაც რომლის მაგრამ ასევე უნდა შეიძლება ჩვენ თქვენ მე შენ ძალიან ყველა ' +
  'ყველაფერს ისე აქ იქ დღეს უკვე კიდევ ხოლო მხოლოდ თითო ამის იმის ამას იმას როგორც როგორ რატომ სადაც ასე მერე შემდეგ ახლა არა კარგად ანუ ' +
  'მაგალითად თქვენი ჩვენი ჩემი იყო იქნება აქვს აქვთ გვაქვს ხომ რაც ვინც სანამ ერთმანეთს ერთმანეთთან რამდენიმე თითოეული ამიტომ ' +
  'ლექცია ლექციაზე თემა თემაზე გამოცდა გამოცდაზე კითხვა კითხვები პასუხი სტუდენტები მისვამენ ვისაუბრეთ გავიმეორებთ შემოვა ' +
  'აუცილებლად ხშირად ცდებიან ყურადღებით იყავით დაიმახსოვრეთ განმარტება ახსენით საკუთარი მაგალითით').split(' '));
const KA_END = /(ებისთვის|ისთვის|ებით|ებში|ებზე|ებმა|ების|ებს|ები|ში|ზე|თან|ით|ის|ად|მა|ს|ი|ა|ო|ე)$/;
const isLatin = w => /^[a-z0-9][a-z0-9+#]*$/i.test(w);
const termKey = w => { w = w.toLowerCase(); if (isLatin(w)) return w; const s = w.replace(KA_END, ''); return (s.length >= 3 ? s : w).slice(0, 6); };
const tokens = s => s.match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) || [];
/* speech arrives without punctuation, so long runs are cut into sentence-sized pieces */
function sentences(text) {
  return text.split(/(?<=[.!?])\s+/).flatMap(s => {
    const w = s.split(' '); if (w.length <= 40) return [s];
    const out = []; for (let i = 0; i < w.length; i += 20) out.push(`${w.slice(i, i + 20).join(' ').replace(/[.!?]?$/, '.')}`);
    return out;
  }).map(s => s.trim()).filter(s => s.length >= 25);
}
/* a sentence that names a word only inside „quotes“ is a title, not an explanation */
const framing = s => s.replace(/„[^“]*“/g, ' ');
const onlyQuoted = (s, k) => !tokens(framing(s)).some(w => termKey(w) === k);
function lecTerms(text, sents) {
  const by = new Map();
  tokens(text).forEach(w => {
    const lw = w.toLowerCase(), latin = isLatin(w);
    if (LEC_STOP.has(lw) || /^\d+$/.test(w) || (latin ? w.length < 2 : w.length < 5)) return;
    const k = termKey(w); if (LEC_STOP.has(k)) return;
    const e = by.get(k) || { n: 0, forms: {}, latin }; e.n++; e.forms[w] = (e.forms[w] || 0) + 1; by.set(k, e);
  });
  const DEF = /არის|ნიშნავს|ეწოდება|აღწერს|განსაზღვრავს|გულისხმობს|აბრუნებს/;
  return [...by].filter(([, e]) => e.n >= 2)
    .map(([k, e]) => ({ k, n: e.n, score: e.n * (e.latin ? 3 : 1) * Math.min(10, k.length), t: Object.entries(e.forms).sort((a, b) => b[1] - a[1] || /[ია]$/.test(b[0]) - /[ია]$/.test(a[0]))[0][0] }))
    .sort((a, b) => b.score - a.score)
    .map(x => {
      /* the best definition says what the term is, names it early and not only as a quoted title */
      const best = sents.map(s => { const w = tokens(s), pos = w.findIndex(y => termKey(y) === x.k); return { s, pos, v: (DEF.test(s) ? 2 : 0) + (pos >= 0 && pos < 5 ? 1 : 0) - (s.endsWith('?') ? 2 : 0) - (onlyQuoted(s, x.k) ? 3 : 0) }; })
        .filter(c => c.pos >= 0).sort((a, b) => b.v - a.v)[0];
      return { ...x, d: best ? best.s.slice(0, 280) : '' };
    })
    .filter(x => x.d).slice(0, 8);
}
function lectureLocal(c, text) {
  const sents = sentences(text), terms = lecTerms(text, sents), m = MATERIALS[c];
  const matched = (m?.topics || []).map(tp => ({ tp, at: text.search(tp.k) })).filter(x => x.at >= 0).sort((a, b) => a.at - b.at).map(x => x.tp);
  const topics = matched.length ? matched.map(tp => tp.t) : terms.slice(0, 4).map(x => x.t);
  if (sents.length < 3 || !topics.length) return null;
  const topicOf = s => (matched.length ? matched.find(tp => tp.k.test(s))?.t : terms.slice(0, 4).find(x => tokens(s).some(w => termKey(w) === x.k))?.t) || topics[0];

  const weight = new Map(terms.map(x => [x.k, x.score]));
  const rank = sents.filter(s => !s.endsWith('?')).map((s, i) => { const w = tokens(framing(s)); return { s, i, v: w.reduce((a, x) => a + (weight.get(termKey(x)) || 0), 0) / Math.sqrt(w.length || 1) }; });
  const summary = rank.slice().sort((a, b) => b.v - a.v).slice(0, Math.min(5, Math.max(2, Math.ceil(sents.length / 4)))).sort((a, b) => a.i - b.i).map(x => x.s.slice(0, 320));

  const near = new RegExp(matched.map(tp => tp.k.source).join('|') || '$^', 'i');
  const cards = [...terms.slice(0, 5).map(x => [`რას ნიშნავს „${x.t}“?`, x.d]), ...(m?.cards || []).filter(([q, a]) => near.test(q + a))]
    .filter((x, i, all) => all.findIndex(y => y[0] === x[0]) === i).slice(0, 8);

  const cloze = terms.length >= 4 ? terms.slice(0, 4).map((x, i) => {
    if (onlyQuoted(x.d, x.k)) return null;
    const q = x.d.replace(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu, w => termKey(w) === x.k ? '____' : w); if (!q.includes('____')) return null;
    const others = terms.filter(y => y.k !== x.k), o = [x.t, ...[0, 1, 2].map(j => others[(i + j) % others.length].t)], a = i % 4;
    [o[0], o[a]] = [o[a], o[0]];
    return { q: `შეავსე გამოტოვებული: ${q}`, o, a, t: topicOf(x.d), e: x.d };
  }).filter(Boolean) : [];
  const quiz = [...(m?.quiz || []).filter(q => topics.includes(q.t)).map(q => ({ ...q, e: firstSentence(m.topics.find(tp => tp.t === q.t).sum) })), ...cloze].slice(0, 6);
  if (!quiz.length || !cards.length) return null;

  const weak = m ? weakTopics(c) : [], ASK = ['ახსენი „%“ და მოიყვანე საკუთარი მაგალითი.', 'რა პრობლემას წყვეტს „%“ და როდის გამოიყენება?', 'შეადარე „%“ მსგავს ცნებას და აჩვენე განსხვავება.'];
  const likely = topics.map(t => {
    const tp = matched.find(x => x.t === t), n = tp ? (text.match(new RegExp(tp.k.source, 'gi')) || []).length : terms.find(x => x.t === t).n;
    return { t, n, weak: weak.includes(t) };
  }).sort((a, b) => b.weak - a.weak || b.n - a.n).slice(0, 4)
    .map((x, i) => ({ q: ASK[i % ASK.length].replace('%', x.t), why: `ლექტორმა ${x.n === 1 ? 'ერთხელ' : `${x.n}-ჯერ`} ახსენა${x.weak ? ', შენს ტესტში სუსტი თემაა' : ''}` }));
  return { topics, summary, terms: terms.slice(0, 6).map(x => ({ t: x.t, d: x.d })), cards, quiz, likely };
}

/* the relay's JSON is checked field by field; anything malformed falls back to the local path */
const lecStr = (v, max) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : '';
function lectureShape(j) {
  if (!j || typeof j !== 'object') return null;
  const list = (v, n, f) => Array.isArray(v) ? v.map(f).filter(Boolean).slice(0, n) : [];
  const topics = list(j.topics, 6, v => lecStr(v, 80));
  const summary = list(j.summary, 6, v => lecStr(v, 400));
  const terms = list(j.terms, 8, x => x && lecStr(x.t, 60) && lecStr(x.d, 300) ? { t: lecStr(x.t, 60), d: lecStr(x.d, 300) } : null);
  const cards = list(j.cards, 10, x => Array.isArray(x) && lecStr(x[0], 200) && lecStr(x[1], 300) ? [lecStr(x[0], 200), lecStr(x[1], 300)] : null);
  const quiz = list(j.quiz, 8, x => x && lecStr(x.q, 300) && Array.isArray(x.o) && x.o.length === 4 && x.o.every(o => lecStr(o, 160)) && Number.isInteger(x.a) && x.a >= 0 && x.a < 4
    ? { q: lecStr(x.q, 300), o: x.o.map(o => lecStr(o, 160)), a: x.a, t: topics.includes(x.t) ? x.t : topics[0], e: lecStr(x.e, 300) } : null);
  const likely = list(j.likely, 5, x => x && lecStr(x.q, 200) ? { q: lecStr(x.q, 200), why: lecStr(x.why, 160) } : null);
  return topics.length && summary.length && cards.length && quiz.length ? { topics, summary, terms, cards, quiz, likely } : null;
}
function lectureInput(c, text) {
  const m = MATERIALS[c], ex = lecExam(c);
  return `საგანი: ${COURSES[c].name}\n${ex ? `გამოცდა: ${fmtDate(ex.ts)}\n` : ''}${m ? `საგნის თემები: ${m.topics.map(x => x.t).join('; ')}\n` : ''}ტრანსკრიპტი:\n${text.slice(0, LEC_AI_MAX)}`;
}
/* the lecturer's own transcript of the review lecture, published with the course materials */
function lecSampleText(c) {
  const m = MATERIALS[c], STRESS = ['ეს გამოცდაზე აუცილებლად შემოვა.', 'აქ ხშირად ცდებიან, ყურადღებით იყავით.', 'დაიმახსოვრეთ ეს განმარტება.'];
  return ['დღეს გავიმეორებთ ყველაფერს, რაც გამოცდაზე შემოვა.',
    ...m.topics.map((tp, i) => `ლექცია ${tp.w}-ზე ვისაუბრეთ თემაზე „${tp.t}“. ${tp.sum} ${STRESS[i % STRESS.length]}`),
    'ახლა რამდენიმე კითხვა, რომელსაც სტუდენტები ხშირად მისვამენ.', ...m.cards.map(([q, a]) => `${q} ${a}`),
    'გამოცდაზე ყველა ეს თემა შემოვა, ამიტომ თითოეული საკუთარი მაგალითით ახსენით.'].join(' ');
}

function lecLoadSample(c) {
  if (!MATERIALS[c]) return;
  Object.assign(S.lecDraft, { c, title: S.lecDraft.title || 'მიმოხილვითი ლექცია', text: lecSampleText(c) });
  ui.lecErr = ''; save(); render(); toast('ლექტორის ჩანაწერი ჩაიტვირთა');
}

/* ---------- Processing: thinking states while the relay or the local path works ---------- */
const onLecScreen = () => ['lecNew', 'copilot'].includes(ui.stack.at(-1)?.v);
const lecClean = raw => tidy(raw.replace(/\s+/g, ' ').trim()).slice(0, LEC_MAX);
async function lecProcess(c, title, raw) {
  const text = lecClean(raw);
  if (ui.lecBusy) return;
  if (!COURSES[c]?.current) { ui.lecErr = 'აირჩიე საგანი.'; render(); return; }
  if (text.length < LEC_MIN) { ui.lecErr = `ტრანსკრიპტი ძალიან მოკლეა. საჭიროა მინიმუმ ${LEC_MIN} სიმბოლო, ახლა ${text.length}-ია.`; render(); return; }
  recStop();
  title = title.trim().slice(0, 80) || `${COURSES[c].short || COURSES[c].name}, ${fmtDate(Date.now())}`;
  Object.assign(S.lecDraft, { c, title, text }); save();
  ui.lecErr = ''; ui.lecBusy = { c, title, step: 0, trimmed: text.length > LEC_AI_MAX }; window.scrollTo(0, 0); render();
  const tick = setInterval(() => { if (ui.lecBusy.step < PIPE.length - 1) { ui.lecBusy.step++; if (onLecScreen()) render(); } }, PIPE_STEP);
  const work = (async () => {
    const local = () => lectureLocal(c, text);
    return lectureShape(parseJSON(await ai('copilot', lectureInput(c, text), () => JSON.stringify(local())))) || local();
  })();
  const [out] = await Promise.all([work, new Promise(ok => setTimeout(ok, PIPE.length * PIPE_STEP))]);
  clearInterval(tick); ui.lecBusy = null;
  if (!out) { ui.lecErr = 'ჩანაწერიდან საკმარისი მასალა ვერ გამოვყავი. დაამატე ტექსტი ან ჩაწერე ლექციის უფრო გრძელი ნაწილი.'; if (onLecScreen()) render(); return; }
  const l = { id: uid(), c, title, ts: Date.now(), text, ...out, st: { known: {}, picks: {}, done: {} } };
  S.lectures.unshift(l); S.lecDraft = { c, title: '', text: '' };
  notify(`ლექცია დამუშავდა: ${title}`, 'lecture', l.id); save();
  if (ui.stack.at(-1)?.v === 'lecNew') { ui.stack[ui.stack.length - 1] = { v: 'lecture', id: l.id }; ui.lecFresh = l.id; window.scrollTo(0, 0); render(); typeIn(); }
  else if (onLecScreen()) render();
}
/* the summary appears the way a person types; any redraw shows the full text at once */
function typeIn() {
  ui.lecFresh = null;
  const els = [...document.querySelectorAll('[data-typein]')]; if (!els.length || reduceMotion()) return;
  const full = els.map(el => el.textContent); els.forEach(el => { el.textContent = ''; });
  let i = 0, n = 0;
  const timer = setInterval(() => {
    const el = els[i]; if (!el.isConnected) { clearInterval(timer); return; }
    n += 4; el.textContent = full[i].slice(0, n);
    if (n >= full[i].length) { i++; n = 0; if (i >= els.length) clearInterval(timer); }
  }, 16);
}

/* ---------- Recording: the browser's own speech recognition, in Georgian ---------- */
function lecAppend(t) {
  t = t.trim(); if (!t) return;
  S.lecDraft.text = `${S.lecDraft.text} ${t}`.trim().slice(0, LEC_MAX); save();
  const ta = document.getElementById('lecText'); if (ta) ta.value = S.lecDraft.text;
}
function recPaint() {
  const r = ui.rec; if (!r) return;
  const time = document.querySelector('[data-rec-time]'), live = document.querySelector('[data-rec-live]');
  if (time) time.textContent = mmss(Math.floor((Date.now() - r.t0) / 1000));
  if (live) live.textContent = r.live;
}
function recStart() {
  if (!SpeechRec || ui.rec) return;
  const r = new SpeechRec(); r.lang = 'ka-GE'; r.continuous = true; r.interimResults = true;
  r.onresult = e => {
    let live = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) lecAppend(x[0].transcript); else live += x[0].transcript; }
    if (ui.rec?.r === r) { ui.rec.live = live; recPaint(); }
  };
  r.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; recStop(); toast(REC_ERR[e.error] || 'ჩაწერა შეწყდა. სცადე თავიდან.'); };
  /* browsers end a continuous session after a pause; a lecture keeps going */
  r.onend = () => { if (ui.rec?.r !== r) return; try { r.start(); } catch { recStop(); toast('ჩაწერა შეწყდა. სცადე თავიდან.'); } };
  try { r.start(); } catch { toast('ჩაწერა ვერ დაიწყო. სცადე თავიდან.'); return; }
  ui.rec = { r, t0: Date.now(), live: '', timer: setInterval(recPaint, 1000) };
  render();
}
function recStop() {
  const rec = ui.rec; if (!rec) return;
  ui.rec = null; clearInterval(rec.timer);
  try { rec.r.stop(); } catch { /* already stopped */ }
  if (ui.stack.at(-1)?.v === 'lecNew') render();
}
/* plain text, or subtitles with their numbers and timings removed */
async function lecFile(file) {
  if (file.size > LEC_FILE_MAX) { toast('ფაილი ძალიან დიდია, მაქსიმუმ 300 KB.'); return; }
  let t; try { t = await file.text(); } catch { toast('ფაილი ვერ წავიკითხე.'); return; }
  t = t.split(/\r?\n/).filter(x => !/^\s*(\d+|WEBVTT.*|[\d:.,]+\s*-->.*)\s*$/.test(x)).join(' ').replace(/\s+/g, ' ').trim();
  if (t.includes('\u0000') || !/\p{L}{3}/u.test(t)) { toast('ფაილში ტექსტი ვერ ვიპოვე. ატვირთე .txt, .srt ან .vtt ფაილი.'); return; }
  S.lecDraft.text = tidy(t).slice(0, LEC_MAX);
  if (!S.lecDraft.title) S.lecDraft.title = file.name.replace(/\.[^.]+$/, '').slice(0, 80);
  ui.lecErr = ''; save(); render(); toast('ტრანსკრიპტი ჩაიტვირთა');
}

/* ---------- Views ---------- */
function vCopilot() {
  const busy = ui.lecBusy;
  return backBar('ლექციიდან გამოცდამდე') + `<p class="sub">ჩაწერე ან ატვირთე ლექცია. AI გაგიკეთებს შეჯამებას, ბარათებს, სავარჯიშო ტესტს და გეგმას გამოცდამდე.</p>
  <button class="btn block" data-a="open" data-v="lecNew">${busy ? `${IC.ai}მუშავდება: ${esc(busy.title)}` : ui.rec ? `${IC.mic}იწერება ლექცია` : `${IC.mic}ახალი ლექცია`}</button>
  <h2>ჩანაწერები${S.lectures.length ? `<span class="count">${S.lectures.length}</span>` : ''}</h2>
  ${S.lectures.length ? `<div class="list">${S.lectures.map(l => { const rd = readiness(l.id), ex = lecExam(l.c); return `<button class="item" data-a="open" data-v="lecture" data-id="${esc(l.id)}"><span class="ring" style="--p:${rd}" aria-label="მზადყოფნა ${rd}%"><b>${rd}<i>%</i></b></span><span class="grow"><span class="t">${esc(l.title)}</span><small>${esc(COURSES[l.c].short || COURSES[l.c].name)}, ${fmtDate(l.ts)}${ex ? `, გამოცდა ${left(ex.ts)}` : ''}</small></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}</div>`
    : '<div class="card empty">ჯერ ჩანაწერი არ გაქვს. ჩაწერე ლექცია ან ატვირთე მისი ტრანსკრიპტი.</div>'}`;
}
function vLecNew() {
  const busy = ui.lecBusy;
  if (busy) return backBar('ახალი ლექცია') + `<div class="card"><div class="row"><span class="avatar sm ai">${IC.ai}</span><span class="grow"><b>${esc(busy.title)}</b><small>${esc(COURSES[busy.c].name)}</small></span></div>
    <ul class="steps">${PIPE.map((l, i) => `<li class="${i < busy.step ? 'done' : i === busy.step ? 'now' : ''}">${l}</li>`).join('')}</ul><div class="ai-thinking">${typing()}<small>ვამუშავებ ჩანაწერს</small></div></div>
    ${busy.trimmed ? `<p class="note">ჩანაწერი ძალიან გრძელია, ამიტომ AI-ს გადაეცემა პირველი ${num(LEC_AI_MAX)} სიმბოლო. სრული ტექსტი ჩანაწერში შეინახება.</p>` : ''}
    <p class="note">შეგიძლია სხვა გვერდზე გადახვიდე. დასრულებისას შეგატყობინებ.</p>`;
  const d = S.lecDraft, c = d.c || lecDefaultCourse(), rec = ui.rec;
  const recorder = !SpeechRec ? '<div class="notice neutral">ამ ბრაუზერში ხმის ტრანსკრიფცია არ არის. ატვირთე ტრანსკრიპტი ან ჩატვირთე ლექტორის ჩანაწერი.</div>'
    : rec ? `<div class="rec" role="status"><i aria-hidden="true"></i><span class="grow">იწერება</span><b data-rec-time>${mmss(Math.floor((Date.now() - rec.t0) / 1000))}</b><button type="button" class="btn sm" data-a="lecRecStop">გაჩერება</button></div><p class="rec-live" data-rec-live aria-live="polite">${esc(rec.live)}</p>`
    : `<button type="button" class="btn ghost block" data-a="lecRec">${IC.mic}ჩაწერა და ტრანსკრიფცია</button>`;
  return backBar('ახალი ლექცია') + `<p class="sub">ჩაწერისას ტექსტი პირდაპირ აქ ჩნდება. შეგიძლია შეასწორო ან ჩასვა საკუთარი ჩანაწერი.</p>
  <form data-f="lecProcess" class="card">
  <label for="lecCourse">საგანი</label><select id="lecCourse" name="c">${lecCourses().map(([k, x]) => `<option value="${k}"${k === c ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
  <label for="lecTitle">სათაური</label><input id="lecTitle" name="title" maxlength="80" placeholder="მაგ.: ნორმალიზაცია" value="${esc(d.title)}">
  ${recorder}
  <div class="grid2"><label class="file">${IC.clip}<span>ატვირთვა</span><input type="file" accept=".txt,.srt,.vtt,text/plain" data-a="lecFile" hidden></label>${MATERIALS[c] ? `<button type="button" class="btn ghost" data-a="lecSample">${IC.book}ლექტორის ჩანაწერი</button>` : ''}</div>
  <label for="lecText">ტრანსკრიპტი</label><textarea id="lecText" name="text" class="tall" maxlength="${LEC_MAX}" placeholder="აქ გამოჩნდება ლექციის ტექსტი">${esc(d.text)}</textarea>
  ${ui.lecErr ? `<div class="notice" role="alert">${esc(ui.lecErr)}</div>` : ''}
  <button class="btn block">${IC.ai}დამუშავება</button></form>`;
}
function vLecture(id) {
  const l = lecById(id); if (!l) return backBar('ლექცია') + '<div class="card empty">ეს ჩანაწერი წაშლილია.</div>';
  const tab = ui.tt?.[id] || 'sum', ex = lecExam(l.c);
  return backBar(l.title) + `<p class="sub">${esc(COURSES[l.c].name)}, ${fmtDate(l.ts)}${ex ? `, გამოცდამდე ${daysLeft(ex.ts)} დღეა` : ''}.</p>`
    + seg('tt', [['sum', 'შეჯამება'], ['cards', 'ბარათები'], ['quiz', 'ტესტი'], ['plan', 'გეგმა']], tab)
    + ({ sum: lecSummary, cards: kitCards, quiz: kitQuiz, plan: kitPlan }[tab])(id);
}
function lecSummary(id) {
  const l = lecById(id), rd = readiness(id), eid = esc(id), fresh = ui.lecFresh === id ? ' data-typein' : '';
  return `<div class="card tutor-hero"><div class="row"><span class="ring lg" style="--p:${rd}" aria-label="მზადყოფნა ${rd}%"><b>${rd}<i>%</i></b></span><span class="grow"><b>გამოცდისთვის მზადყოფნა</b><small>${l.topics.length} თემა, ${l.cards.length} ბარათი, ${l.quiz.length} კითხვა</small></span></div>
  <div class="grid2"><button class="btn ghost" data-a="ttGo" data-id="${eid}" data-v="cards">${IC.book}ბარათები</button><button class="btn" data-a="ttGo" data-id="${eid}" data-v="quiz">${IC.check}ტესტი</button></div></div>
  <h2>მთავარი აზრები</h2><div class="list">${l.summary.map((s, i) => `<div class="item"><span class="topic-n">${i + 1}</span><span class="grow"><span class="lec-p"${fresh}>${esc(s)}</span></span></div>`).join('')}</div>
  ${l.terms.length ? `<h2>ძირითადი ტერმინები</h2><div class="list topics">${l.terms.map(x => `<details class="topic"><summary><span class="grow"><span class="t">${esc(x.t)}</span></span><span class="chev" aria-hidden="true">›</span></summary><div class="topic-body"><p>${esc(x.d)}</p></div></details>`).join('')}</div>` : ''}
  ${l.likely.length ? `<h2>სავარაუდო საკითხები</h2><div class="list">${l.likely.map((x, i) => `<div class="item"><span class="topic-n">${i + 1}</span><span class="grow"><span class="lec-p">${esc(x.q)}</span>${x.why ? `<small>${esc(x.why)}</small>` : ''}</span></div>`).join('')}</div>` : ''}
  <h2>თემები</h2><div class="list topics">${l.topics.map(t => { const [cls, label] = STATUS[topicStatus(id, t)]; return `<div class="item"><span class="grow"><span class="t">${esc(t)}</span><small class="st ${cls}">${label}</small></span></div>`; }).join('')}</div>
  <details class="card disclose"><summary>ტრანსკრიპტი, ${tokens(l.text).length} სიტყვა<span class="chev" aria-hidden="true">›</span></summary><p class="lec-p">${esc(l.text)}</p></details>
  <button class="btn line block" data-a="lecDel" data-id="${eid}">ჩანაწერის წაშლა</button>`;
}

Object.assign(HOME, { copilot: 'study', lecNew: 'study', lecture: 'study' });
Object.assign(PARENT, { lecNew: 'copilot', lecture: 'copilot' });
Object.assign(SVC, { copilot: [IC.mic, 'ლექციები'] });
Object.assign(SUB, { copilot: vCopilot, lecNew: vLecNew, lecture: vLecture });
Object.assign(A, {
  lecRec: () => recStart(),
  lecRecStop: () => recStop(),
  lecSample: () => {
    const c = document.getElementById('lecCourse').value, d = S.lecDraft;
    if (d.text.trim() && d.text !== lecSampleText(c)) return openSheet(`<h3>ტრანსკრიპტის ჩანაცვლება</h3><p class="muted">ახლანდელი ტექსტი ლექტორის ჩანაწერით შეიცვლება.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">გაუქმება</button><button class="btn" data-a="lecSampleDo" data-v="${c}">ჩანაცვლება</button></div>`);
    lecLoadSample(c);
  },
  lecSampleDo: el => { closeSheet(); lecLoadSample(el.dataset.v); },
  lecDel: el => openSheet(`<h3>ჩანაწერის წაშლა</h3><p class="muted">წაიშლება შეჯამება, ბარათები, ტესტის შედეგები და გეგმა.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">გაუქმება</button><button class="btn" data-a="lecDelDo" data-id="${esc(el.dataset.id)}">წაშლა</button></div>`),
  lecDelDo: el => {
    const id = el.dataset.id; S.lectures = S.lectures.filter(l => l.id !== id);
    [ui.fc, ui.qz, ui.tt].forEach(m => { if (m) delete m[id]; });
    closeSheet(); save(); toast('ჩანაწერი წაიშალა');
    if (ui.stack.at(-1)?.v === 'lecture') A.back(); else render();
  },
});
Object.assign(F, {
  lecProcess: f => lecProcess(f.elements.c.value, f.elements.title.value, f.elements.text.value),
});
/* the draft survives a reload: the course, title and text are kept as the student edits them */
document.addEventListener('change', e => {
  const el = e.target, d = S.lecDraft;
  if (el.id === 'lecCourse') { d.c = el.value; save(); render(); }
  else if (el.id === 'lecTitle') { d.title = el.value.slice(0, 80); save(); }
  else if (el.id === 'lecText') { d.text = el.value.slice(0, LEC_MAX); save(); }
  else if (el.dataset.a === 'lecFile' && el.files[0]) { lecFile(el.files[0]); el.value = ''; }
});
