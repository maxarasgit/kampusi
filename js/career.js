/* ---------- Career sub-views ---------- */
function meCandidate() {
  return { id: 'me', name: ME.name, uni: 'DU', program: 'კომპიუტერული მეცნიერება', year: ME.year, gpa: +gpa().toFixed(2), skills: skills().map(s => [s.name, s.grade, COURSES[s.course].name]), busy: mySlots() };
}
function candidateView(c) {
  return `<div class="card"><div class="row">${c.id === 'me' ? myAvatar('xl') : `<span class="avatar xl">${esc(initials(c.name))}</span>`}<span class="grow"><b class="big-name">${esc(c.name)}</b><small>${esc(c.program)}, ${esc(c.year)}</small><small>${esc(UNIS[c.uni])}</small></span></div>
  <div class="stat-row">${S.talent.showGpa ? `<div><small>GPA</small><div class="stat md">${c.gpa.toFixed(2)}</div></div>` : ''}<div><small>უნარები</small><div class="stat md">${c.skills.length}</div></div></div></div>
  <h2>ვერიფიცირებული უნარები</h2><div class="list">${c.skills.map(([n, g, src]) => `<div class="item"><span class="grade g-${g}">${g}</span><span class="grow"><span class="t">${esc(n)}</span><small>${esc(src)}</small></span><span class="ok-ic" aria-label="დადასტურებულია">${IC.check}</span></div>`).join('')}</div>
  <p class="note">ყველა შეფასება მოდის ${esc(UNIS[c.uni].replace(/[ია]$/, ''))}ის სისტემიდან. სტუდენტი მას ვერ შეცვლის.</p>
  <h2>თავისუფალი საათები</h2><div class="card">${weekGrid(c.busy)}<div class="legend"><span><i class="busy"></i>ლექციები</span></div><small>კომპანიები ხედავენ, როდის ხარ თავისუფალი, და მხოლოდ ამ საათებში გთავაზობენ გასაუბრებას.</small></div>`;
}
function vTalent() {
  return backBar('პროფილი კომპანიებისთვის') + `<p class="sub">ასე გხედავს კომპანია. კონტაქტი მხოლოდ მოწვევის მიღების შემდეგ ჩანს.</p>
  ${S.talent.visible ? '' : '<div class="notice">პროფილი ახლა დამალულია და კომპანიები ვერ გხედავენ.</div>'}${candidateView(meCandidate())}
  <h2>მიღწევები</h2><div class="tags">${BADGES.filter(badgeDone).map(b => `<span class="tag top">${esc(b.t)}<i>${esc(b.sub)}</i></span>`).join('')}</div>
  ${group([cell('privacy', IC.lock, 'ვინ რას ხედავს', 'ხილვადობა და GPA კონფიდენციალურობის პარამეტრებშია')])}`;
}
function vInvite(id) {
  const i = S.invites.find(x => x.id === id); if (!i) return backBar('მოწვევა');
  return backBar(i.org.replace(/ \(.+\)/, '')) + `<p class="sub">${esc(i.role)}</p><div class="card"><p class="quote">${esc(i.msg)}</p><small>მოგწერათ ${fmtDate(i.ts)}, ${fmtTime(i.ts)}</small></div>
  ${i.status === 'accepted' ? `<div class="card success"><span class="ok-ic big">${IC.check}</span><h3>გასაუბრება დაინიშნა</h3><p class="muted">${WD[new Date(i.slot).getDay()]}, ${fmtDate(i.slot)}, ${fmtTime(i.slot)}. ონლაინ ბმულს კომპანია გამოგიგზავნის.</p></div>`
  : `<h2>აირჩიე დრო</h2><p class="note">ნაჩვენებია მხოლოდ შენი თავისუფალი საათები.</p><div class="list">${i.slots.map(ts => `<button class="item" data-a="inviteAccept" data-id="${id}" data-v="${ts}"><span class="date-chip"><b>${new Date(ts).getDate()}</b><small>${MONTHS[new Date(ts).getMonth()].slice(0, 3)}</small></span><span class="grow"><span class="t">${WD[new Date(ts).getDay()]}, ${fmtTime(ts)}</span><small>30 წუთი, ონლაინ</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div><button class="btn line block" data-a="inviteDecline" data-id="${id}">უარის თქმა</button>`}`;
}
function vRecs() {
  return backBar('რეკომენდაციები') + `<p class="sub">ლექტორი იღებს პროექტს შენი შედეგების მიხედვით, ასწორებს და ადასტურებს.</p>
  ${S.recs.length ? `<div class="list">${S.recs.map(r => `<button class="item" data-a="open" data-v="rec" data-id="${r.id}"><span class="grow"><span class="t">${esc(LECTURERS[r.lect].name)}</span><small>${esc(COURSES[r.course].name)}, ${esc(r.purpose)}</small></span>${statusPill(r.status)}</button>`).join('')}</div>` : '<div class="card empty">ჯერ რეკომენდაცია არ გაქვს. მოითხოვე იმ ლექტორისგან, რომლის საგანშიც კარგი შეფასება გაქვს.</div>'}
  <button class="btn block" data-a="open" data-v="recNew">ახალი მოთხოვნა</button>`;
}
function vRecNew() {
  const opts = Object.entries(COURSES).filter(([k]) => k in S.grades);
  return backBar('ახალი მოთხოვნა') + `<form data-f="rec" class="card"><label for="rl">ლექტორი და საგანი</label><select id="rl" name="course">${opts.map(([k, c]) => `<option value="${k}">${esc(LECTURERS[c.lect].name)}, ${esc(c.name)} (${letter(S.grades[k])})</option>`).join('')}</select>
  <label for="rp">მიზანი</label><select id="rp" name="purpose"><option>სამსახური ან სტაჟირება</option><option>მაგისტრატურა</option><option>სტიპენდია ან გაცვლითი პროგრამა</option></select>
  <fieldset class="choice"><legend>ვადა</legend>${[[7, '1 კვირაში'], [14, '2 კვირაში'], [30, '1 თვეში']].map(([d, l], i) => `<label><input type="radio" name="deadline" value="${d}" ${i === 1 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
  <label for="rn">შენიშვნა ლექტორისთვის</label><textarea id="rn" name="note" placeholder="მაგ.: რომელ პროექტზე იმუშავე, სად აგზავნი"></textarea>
  <button class="btn block">გაგზავნა</button></form>`;
}
function vRec(id) {
  const r = S.recs.find(x => x.id === id); if (!r) return backBar('რეკომენდაცია');
  return backBar(LECTURERS[r.lect].name) + `<div class="row between"><small>${esc(COURSES[r.course].name)}, ვადა ${esc(r.deadline)}</small>${statusPill(r.status)}</div>
  ${r.status === 'approved' ? `<div class="card"><p class="pre">${esc(r.text)}</p></div><span class="verified">${check()} დადასტურებულია ლექტორის მიერ და თანდართულია CV-ზე</span>` : '<div class="card empty">ლექტორს გაეგზავნა. დადასტურებისას შეგატყობინებთ.</div>'}`;
}
function vJobs() {
  const have = skills().map(s => s.name);
  return backBar('ვაკანსიები') + `<p class="sub">„ერგება ცხრილს“ ნიშნავს, რომ სამუშაო საათები ლექციებს არ ემთხვევა.</p><div class="list">${JOBS.map(j => {
    const fit = jobFits(j), match = j.need.filter(nm => have.includes(nm));
    return `<button class="item" data-a="open" data-v="job" data-id="${j.id}"><span class="grow"><span class="t">${esc(j.title)}</span><small>${esc(j.org)}</small>
    <span class="pills">${fit ? '<span class="pill ok">ერგება ცხრილს</span>' : '<span class="pill warn">ემთხვევა ლექციებს</span>'}${j.need.length ? `<span class="pill ${match.length === j.need.length ? 'blue' : ''}">უნარები ${match.length}/${j.need.length}</span>` : ''}${S.applied[j.id] ? '<span class="pill ok">გაგზავნილი</span>' : ''}</span></span><span class="chev" aria-hidden="true">›</span></button>`;
  }).join('')}</div>`;
}
function vJob(id) {
  const j = JOBS.find(x => x.id === id); if (!j) return backBar('ვაკანსია');
  const draft = S.drafts[id];
  return backBar(j.title) + `<p class="sub">${esc(j.org)}</p><div class="card"><dl class="kv"><dt>ფორმატი</dt><dd>${esc(j.mode)}</dd><dt>ანაზღაურება</dt><dd>${esc(j.pay)}</dd>${j.deadline ? `<dt>ვადა</dt><dd>${fmtDate(j.deadline)}</dd>` : ''}${j.slots.length ? `<dt>საათები</dt><dd>${j.slots.map(s => `${WD[s.day]} ${s.start}, ${dur(s.start, s.end)}`).join('<br>')}</dd>` : ''}</dl>
  ${j.note ? `<p class="muted">${esc(j.note)}</p>` : ''}</div>
  ${j.real ? `<a class="btn block" href="${esc(j.url)}" target="_blank" rel="noopener">ოფიციალური გვერდი</a>` : `
  ${draft ? `<div class="card"><div class="row between"><h3>სამოტივაციო წერილი</h3>${aiTag(draft.ai)}</div><textarea id="draftText" class="tall">${esc(draft.text)}</textarea></div>` : ''}
  <div class="grid2"><button class="btn ghost" data-a="jobDraft" data-id="${id}" ${ui.busy.job ? 'disabled' : ''}>${ui.busy.job ? 'AI წერს' : draft ? 'თავიდან დაწერა' : 'AI წერილი'}</button><button class="btn" data-a="jobApply" data-id="${id}" ${S.applied[id] ? 'disabled' : ''}>${S.applied[id] ? 'გაგზავნილია' : 'განაცხადი'}</button></div>`}`;
}
function vInterview() {
  const iv = S.interview;
  if (!iv) return backBar('გასაუბრების პრაქტიკა') + `<p class="sub">AI გესაუბრება როგორც დამსაქმებელი, ქართულად, და ბოლოს შეგაფასებს.</p><div class="list">${JOBS.filter(j => !j.real).map(j => `<button class="item" data-a="ivStart" data-id="${j.id}"><span class="grow"><span class="t">${esc(j.title)}</span><small>${esc(j.org)}</small></span><span class="pill blue">დაწყება</span></button>`).join('')}</div>`;
  return `<div class="chat" id="chatlog">${iv.msgs.map(m => `<div class="bub ${m.from === 'me' ? 'me' : 'them'}">${nl(m.text)}</div>`).join('')}${ui.busy.iv ? typing() : ''}</div>
  ${iv.done ? '<button class="btn ghost block" data-a="ivReset">ახალი გასაუბრება</button>' : `<form class="composer" data-f="iv"><textarea name="m" rows="1" placeholder="შენი პასუხი" aria-label="პასუხი"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`}`;
}
function vMentors() {
  return backBar('მენტორები') + `<p class="sub">კურსდამთავრებულები, რომლებიც 30-წუთიან საუბარს გთავაზობენ.</p><div class="stack">${MENTORS.map(m => `<div class="card"><div class="row"><span class="avatar">${esc(initials(m.name))}</span><span class="grow"><b>${esc(m.name)}</b><small>${esc(m.role)}, ${esc(m.alum.toLowerCase())}</small></span></div>
  <div class="tags">${m.topics.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
  <button class="btn ${S.mentorReq[m.id] ? 'ghost' : 'line'} block" data-a="mentorReq" data-id="${m.id}" ${S.mentorReq[m.id] ? 'disabled' : ''}>${S.mentorReq[m.id] ? 'მოთხოვნა გაგზავნილია' : 'საუბრის მოთხოვნა'}</button></div>`).join('')}</div>`;
}
/* ---------- Career AI ---------- */
function cvText() {
  const sk = skills();
  return `${ME.name}\n${ME.program}, ${CONFIG.uni} (${ME.year}), GPA ${gpa().toFixed(2)}\nვერიფიცირებული უნარები: ${sk.map(s => `${s.name} (${s.level})`).join(', ')}\nკლუბები: ${S.clubs.filter(c => c.joined).map(c => c.name).join(', ') || 'არა'}\nმოხალისეობა: ${S.vol} საათი`;
}
async function jobDraft(id) {
  const j = JOBS.find(x => x.id === id); if (!j || ui.busy.job) return;
  ui.busy.job = true; render();
  const fallback = () => `პატივცემულო ${j.org.replace(/ \(.+\)/, '')}-ის გუნდო,\n\nგიგზავნით განაცხადს პოზიციაზე „${j.title}“. ვარ ${ME.name}, ${ME.program}-ის ${ME.year}-ის სტუდენტი (GPA ${gpa().toFixed(2)}).\n\nუნივერსიტეტის მიერ დადასტურებული მაქვს: ${skills().slice(0, 5).map(s => `${s.name} (${s.level})`).join(', ')}. მონაცემთა ბაზებში მიღებული A მაძლევს მყარ საფუძველს SQL-სა და მონაცემთა მოდელირებაში.\n\nჩემი სასწავლო ცხრილი სრულად თავსებადია ამ პოზიციის გრაფიკთან. მოხარული ვიქნები, გასაუბრებაზე დეტალურად მოგიყვეთ ჩემი პროექტების შესახებ.\n\nპატივისცემით,\n${ME.name}`;
  const r = await ask(`დაწერე მოკლე სამოტივაციო წერილი ქართულად (დაახლოებით 150 სიტყვა) ვაკანსიისთვის. გამოიყენე მხოლოდ ქვემოთ მოცემული ფაქტები, არაფერი გამოიგონო. დააბრუნე მხოლოდ წერილის ტექსტი.
ვაკანსია: ${j.title}, ${j.org}, საჭირო უნარები: ${j.need.join(', ')}, გრაფიკი თავსებადია სტუდენტის ცხრილთან: ${jobFits(j) ? 'კი' : 'არა'}.
კანდიდატი:\n${cvText()}`, fallback);
  S.drafts[id] = { text: r.text, ai: r.ai }; ui.busy.job = false; save(); render();
}
const IV_FALLBACK_Q = ['მოგვიყევი შენ შესახებ და რატომ გაინტერესებს ეს პოზიცია.', 'მოგვიყევი პროექტზე, სადაც SQL ან კოდი გამოიყენე. რა იყო ყველაზე რთული?', 'როგორ შეუთავსებ სამუშაოს სწავლას გამოცდების პერიოდში?'];
async function ivStep() {
  const iv = S.interview, job = JOBS.find(j => j.id === iv.job);
  ui.busy.iv = true; render();
  const answers = iv.msgs.filter(m => m.from === 'me').length;
  const finish = answers >= 3;
  const fallback = () => finish ? `შეფასება: 7/10.\n\nძლიერი მხარეები: მკაფიოდ აღწერე შენი უნარები და ცხრილის თავსებადობა.\n\nგასაუმჯობესებელი: პროექტის აღწერისას დაასახელე კონკრეტული შედეგი ციფრებით (მაგ.: „მოთხოვნის დრო 40%-ით შევამცირე“).` : IV_FALLBACK_Q[answers];
  const convo = iv.msgs.map(m => `${m.from === 'me' ? 'კანდიდატი' : 'დამსაქმებელი'}: ${m.text}`).join('\n');
  const r = await ask(finish
    ? `შენ ხარ დამსაქმებელი, რომელმაც ჩაატარა გასაუბრება პოზიციაზე „${job.title}“. ქართულად მიეცი კანდიდატს შეფასება 10-დან, 2 ძლიერი მხარე და 2 კონკრეტული რჩევა. მოკლედ.\n\n${convo}`
    : `შენ ხარ ${job.org}-ის დამსაქმებელი და ატარებ გასაუბრებას პოზიციაზე „${job.title}“ (საჭირო: ${job.need.join(', ')}). დასვი მხოლოდ შემდეგი, ერთი კითხვა ქართულად, წინა პასუხის გათვალისწინებით. დააბრუნე მხოლოდ კითხვა.\n\n${convo}`, fallback);
  iv.msgs.push({ from: 'them', text: r.text }); if (finish) iv.done = true;
  ui.busy.iv = false; save(); render();
}

/* ---------- Recommendation letter the lecturer signs ---------- */
function recLetter(r) {
  const c = COURSES[r.course], g = S.grades[r.course], L = LECTURERS[c.lect];
  return `სარეკომენდაციო წერილი\n\nწინამდებარე წერილით ვადასტურებ, რომ ${ME.name}, ${CONFIG.uniGen} სტუდენტი (${ME.program}), ჩემთან გაიარა საგანი „${c.name}“ და მიიღო შეფასება ${letter(g)} (${g} ქულა).\n\nკურსის განმავლობაში გამოირჩეოდა სისტემური მუშაობით და დამოუკიდებელი აზროვნებით. განსაკუთრებით აღსანიშნავია ${(S.skillMap[r.course] || []).slice(0, 2).join(' და ')}.\n\nგულწრფელად ვუწევ რეკომენდაციას: ${r.purpose.toLowerCase()}.\n\n${L.name}\n${L.title}, ${CONFIG.uni}`;
}

function inviteSlots() {
  const out = [];
  for (let d = 1; out.length < 3 && d < 10; d++) {
    const day = new Date(at(d)).getDay(); if (day === 0 || day === 6) continue;
    const want = { day, start: '17:00', end: '17:30' };
    if (!mySlots().some(s => overlap(s, want))) out.push(at(d, 17));
  }
  return out;
}

Object.assign(SUB, { invite: vInvite, recs: vRecs, recNew: vRecNew, rec: vRec, jobs: vJobs, job: vJob, interview: vInterview, mentors: vMentors, talent: vTalent });
Object.assign(A, {
  jobDraft: el => jobDraft(el.dataset.id),
  jobApply: el => { const id = el.dataset.id; const ta = document.getElementById('draftText'); if (ta && S.drafts[id]) S.drafts[id].text = ta.value; S.applied[id] = Date.now(); save(); render(); toast('განაცხადი გაიგზავნა: CV + ვერიფიცირებული უნარები'); },
  ivStart: el => { S.interview = { job: el.dataset.id, msgs: [], done: false }; save(); render(); ivStep(); },
  ivReset: () => { S.interview = null; save(); render(); },
  mentorReq: el => { S.mentorReq[el.dataset.id] = Date.now(); save(); render(); toast('მოთხოვნა გაიგზავნა. პასუხს შეტყობინებებში მიიღებ.'); },
  talentVis: () => { S.talent.visible = !S.talent.visible; save(); render(); },
  talentGpa: () => { S.talent.showGpa = !S.talent.showGpa; save(); render(); },
  inviteAccept: el => { const i = S.invites.find(x => x.id === el.dataset.id); i.status = 'accepted'; i.slot = +el.dataset.v; save(); render(); toast('გასაუბრება დაინიშნა'); },
  inviteDecline: el => { const i = S.invites.find(x => x.id === el.dataset.id); i.status = 'declined'; save(); ui.stack.pop(); render(); toast('უარი გაიგზავნა'); },
});
Object.assign(F, {
  rec: f => {
    const course = f.elements.course.value, d = f.elements.deadline.value;
    const r = { id: uid(), course, lect: COURSES[course].lect, purpose: f.elements.purpose.value, deadline: fmtDate(Date.now() + (+d || 14) * DAY), note: f.elements.note.value.trim(), status: 'requested', ts: Date.now() };
    S.recs.unshift(r); save(); land('rec', r.id); toast(`მოთხოვნა გაეგზავნა: ${LECTURERS[r.lect].name}`);
    later(6000, () => { r.status = 'approved'; r.text = recLetter(r); notify(`${LECTURERS[r.lect].name}-მ დაადასტურა რეკომენდაცია. თანდართულია CV-ზე.`, 'rec', r.id); });
  },
  iv: f => { const m = f.elements.m.value.trim(); if (!m || ui.busy.iv) return; f.elements.m.value = ''; S.interview.msgs.push({ from: 'me', text: m }); save(); ivStep(); },
});
