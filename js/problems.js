/* ---------- University problems: votes, escalation to the administration, status timeline, resolution ---------- */
const PROBLEM_CATS = ['ინფრასტრუქტურა', 'სწავლება', 'კვება', 'ადმინისტრაცია', 'ციფრული სერვისები'];
const ESCALATE = 50;
const RESOLUTIONS = {
  'ინფრასტრუქტურა': ['ინფრასტრუქტურის სამსახური', 'გმადლობთ შეტყობინებისთვის. საკითხი შევისწავლეთ და საჭირო სამუშაოები მომავალ კვირას დაიწყება. გრაფიკს აქვე გამოვაქვეყნებთ.'],
  'სწავლება': ['სასწავლო დეპარტამენტი', 'გმადლობთ შეტყობინებისთვის. საკითხი შესაბამის ლექტორებთან და ფაკულტეტის დეკანატთან განვიხილეთ. ცვლილებები მომავალი კვირიდან ამოქმედდება.'],
  'კვება': ['სტუდენტური სერვისები', 'გმადლობთ შეტყობინებისთვის. სასადილოს მომსახურებას დავამატეთ დამატებითი დახლი პიკის საათებში. შეკვეთა შეგიძლიათ წინასწარაც, აპიდან.'],
  'ადმინისტრაცია': ['რექტორის ადმინისტრაცია', 'გმადლობთ შეტყობინებისთვის. პროცედურა გავამარტივეთ და საქმისწარმოების ვადა ორ სამუშაო დღემდე შევამცირეთ.'],
  'ციფრული სერვისები': ['IT სამსახური', 'გმადლობთ შეტყობინებისთვის. ტექნიკური ხარვეზი გამოვასწორეთ. თუ პრობლემა განმეორდა, დაგვიწერეთ აქ და დაუყოვნებლივ გადავამოწმებთ.'],
};
const PLAN_DELAY = { votes: 5000, review: 5000, answer: 9000 };

const problemStatus = p => p.official ? '<span class="pill ok">უნივერსიტეტმა უპასუხა</span>'
  : p.reviewAt ? '<span class="pill warn">ადმინისტრაცია განიხილავს</span>'
  : p.escalatedAt ? '<span class="pill blue">გადაეგზავნა ადმინისტრაციას</span>'
  : `<span class="pill">${ESCALATE - p.likes} ხმა ადმინისტრაციამდე</span>`;

function problemTrack(p) {
  const marks = [['გამოქვეყნდა', p.ts], ['გადაეგზავნა ადმინისტრაციას', p.escalatedAt], ['ადმინისტრაცია განიხილავს', p.reviewAt], ['უნივერსიტეტმა უპასუხა', p.official?.ts]];
  const cur = marks.findIndex(([, ts]) => !ts);
  return `<div class="divider stack"><div class="row between"><span class="grow"><b>${p.likes} სტუდენტი</b><small>აწყდება ამავე პრობლემას</small></span>${problemStatus(p)}</div>
  <ul class="steps">${marks.map(([label, ts], i) => `<li class="${cur < 0 || i < cur ? 'done' : i === cur ? 'now' : ''}">${label}${ts ? `<small>${fmtDate(ts)}, ${fmtTime(ts)}</small>` : ''}</li>`).join('')}</ul>
  ${p.escalatedAt ? '' : `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${ESCALATE}" aria-valuenow="${p.likes}"><i style="width:${Math.min(100, p.likes / ESCALATE * 100)}%"></i></div><small>კიდევ ${ESCALATE - p.likes} ხმა და პრობლემა ადმინისტრაციას გადაეგზავნება.</small>`}</div>`;
}

function problemStats() {
  const ps = S.posts.filter(p => p.board === 'problem');
  const stat = (label, n) => `<div><small>${label}</small><div class="stat md">${n}</div></div>`;
  return `<div class="card"><div class="stat-row three">${stat('შეტყობინება', ps.length)}${stat('გადაგზავნილი', ps.filter(p => p.escalatedAt).length)}${stat('მოგვარდა', ps.filter(p => p.official).length)}</div></div>`;
}

/* The administration is simulated: each milestone is stored as a due time in p.plan, so it survives a reload */
const MILESTONE = {
  votes: p => { p.likes = Math.max(p.likes, ESCALATE); escalate(p); },
  review: p => { p.reviewAt = Date.now(); notify(`ადმინისტრაცია განიხილავს: ${p.title}`, 'post', p.id); },
  answer: p => { const [from, text] = RESOLUTIONS[p.cat]; p.official = { from, ts: Date.now(), text }; notify(`უნივერსიტეტმა უპასუხა: ${p.title}`, 'post', p.id); },
};
function schedulePlan(p) {
  for (const [key, due] of Object.entries(p.plan)) {
    later(Math.max(0, due - Date.now()), () => { if (!p.plan[key]) return; delete p.plan[key]; MILESTONE[key](p); });
  }
}
function planProblem(p, plan) { p.plan = { ...p.plan, ...plan }; schedulePlan(p); }
function escalate(p) {
  if (p.escalatedAt) return;
  p.escalatedAt = Date.now();
  notify(`პრობლემა ადმინისტრაციას გადაეგზავნა: ${p.title}`, 'post', p.id);
  planProblem(p, { review: p.escalatedAt + PLAN_DELAY.review, answer: p.escalatedAt + PLAN_DELAY.review + PLAN_DELAY.answer });
}
const voteProblem = p => { if (p.likes >= ESCALATE) escalate(p); };
const publishProblem = p => planProblem(p, { votes: Date.now() + PLAN_DELAY.votes });
const resumeProblems = () => S.posts.forEach(p => { if (p.plan) schedulePlan(p); });
