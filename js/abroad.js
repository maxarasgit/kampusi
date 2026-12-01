/* ---------- Abroad ---------- */
function vAbroad() {
  return backBar('სწავლა უცხოეთში') + `<p class="sub">პროგრამები შენს GPA-სთან (${gpa().toFixed(2)}), ინგლისურის დონესთან (B2) და კურსთან შედარებით</p>
  <div class="list">${ABROAD.map(a => `<button class="item" data-a="open" data-v="abroadItem" data-id="${a.id}"><span class="grow"><span class="t">${esc(a.name)}</span><small>${esc(a.kind)}, ${esc(a.when)}</small></span>${S.abroad[a.id]?.submitted ? '<span class="pill blue">გაგზავნილი</span>' : eligible(a.req) ? '<span class="pill ok">შეგიძლია</span>' : '<span class="pill">მოგვიანებით</span>'}</button>`).join('')}</div>`;
}
function vAbroadItem(id) {
  const a = ABROAD.find(x => x.id === id); if (!a) return backBar('პროგრამა');
  const st = (S.abroad[id] ||= {}), ok = eligible(a.req);
  const recOk = S.recs.some(r => r.status === 'approved'), recAsked = S.recs.length > 0;
  const steps = [
    ['transcript', 'ინგლისური ტრანსკრიპტი', st.transcript ? 'მზადაა, QR-კოდით' : 'ერთი შეხებით, უფასოდ', st.transcript ? '' : `<button class="btn sm" data-a="abroadTranscript" data-id="${id}">მიღება</button>`],
    ['letter', 'სამოტივაციო წერილი', st.letter ? 'შენახულია' : 'AI დაგეხმარება შენი მონაცემებით', st.letter ? '' : `<button class="btn sm" data-a="abroadLetter" data-id="${id}" ${ui.busy.letter ? 'disabled' : ''}>${ui.busy.letter ? 'იწერება' : 'დაწერა'}</button>`],
    ['rec', 'რეკომენდაცია ლექტორისგან', recOk ? 'დადასტურებულია' : recAsked ? 'ლექტორს გაეგზავნა' : 'მოითხოვე ერთი შეხებით', recOk || recAsked ? '' : '<button class="btn sm" data-a="open" data-v="recNew">მოთხოვნა</button>']
  ];
  const done = [st.transcript, st.letter, recAsked].filter(Boolean).length;
  return backBar(a.name) + `<p class="sub">${esc(a.host)}, ${esc(a.when)}</p>
  <div class="card"><small>დაფინანსება</small><b>${esc(a.fund)}</b>${a.deadline ? `<div class="row between divider"><small class="nowrap">განაცხადის ვადა</small><b>${fmtDate(a.deadline)}, ${left(a.deadline)}</b></div>` : ''}</div>
  <h2>მოთხოვნები</h2><div class="list">${a.req.map(([l, fn]) => `<div class="item">${ruleMark(fn())}<span class="grow"><span class="t">${esc(l)}</span></span></div>`).join('')}</div>
  ${ok ? `<h2>მომზადება<span class="count ok">${done}/3</span></h2><div class="list">${steps.map(([k, t, sub, btn]) => `<div class="item"><span class="tick${(k === 'transcript' && st.transcript) || (k === 'letter' && st.letter) || (k === 'rec' && recAsked) ? ' on' : ''}">${IC.check}</span><span class="grow"><span class="t">${t}</span><small>${sub}</small></span>${btn}</div>`).join('')}</div>
  ${st.letterText !== undefined && !st.letter ? `<div class="card"><div class="row between"><h3>სამოტივაციო წერილი</h3>${aiTag(st.letterAi)}</div><textarea id="abroadLetter" class="tall">${esc(st.letterText)}</textarea><button class="btn block" data-a="abroadLetterSave" data-id="${id}">შენახვა</button></div>` : ''}
  <button class="btn block" data-a="abroadSubmit" data-id="${id}" ${done < 3 || st.submitted ? 'disabled' : ''}>${st.submitted ? (st.nominated ? 'ნომინირებული ხარ' : 'განაცხადი გაგზავნილია') : done < 3 ? `დარჩა ${3 - done} ნაბიჯი` : 'განაცხადის გაგზავნა'}</button>`
  : `<div class="card insight"><b>როდის შეგიძლია</b><p>განაცხადი ბაკალავრიატის დასრულების შემდეგ გაიხსნება. კამპუსი შეგახსენებს და დოკუმენტებს წინასწარ მოამზადებს.</p></div>${a.url ? `<a class="btn ghost block" href="${esc(a.url)}" target="_blank" rel="noopener">ოფიციალური გვერდი</a>` : ''}<button class="btn block" data-a="remind" data-id="${id}">${S.remind[id] ? 'შეხსენება ჩართულია' : 'შემახსენე'}</button>`}`;
}
async function abroadLetter(id) {
  const a = ABROAD.find(x => x.id === id), st = S.abroad[id]; if (ui.busy.letter) return;
  ui.busy.letter = true; render();
  const fallback = () => `პატივცემულო შერჩევის კომისიავ,\n\nმე ვარ ${ME.name}, ${CONFIG.uniGen} ${ME.program}-ის ${ME.year}-ის სტუდენტი. მინდა გაცვლითი სემესტრი გავიარო პროგრამით „${a.name}“.\n\nუნივერსიტეტის მიერ დადასტურებული უნარები მაქვს: ${skills().slice(0, 4).map(s => s.name).join(', ')}. ეს სემესტრი საშუალებას მომცემს, ეს ცოდნა საერთაშორისო გარემოში გავაღრმავო და დაბრუნების შემდეგ თანაკურსელებს გავუზიარო.\n\nპატივისცემით,\n${ME.name}`;
  const r = await ask(`დაწერე სამოტივაციო წერილი ქართულად (დაახლოებით 150 სიტყვა) გაცვლითი პროგრამისთვის. გამოიყენე მხოლოდ ეს ფაქტები, არაფერი გამოიგონო. არ გამოიყენო ტირე. დააბრუნე მხოლოდ წერილის ტექსტი.
პროგრამა: ${a.name}, ${a.host}, ${a.when}.\nსტუდენტი:\n${cvText()}`, fallback);
  st.letterText = r.text; st.letterAi = r.ai; ui.busy.letter = false; save(); render();
}

Object.assign(SUB, { abroad: vAbroad, abroadItem: vAbroadItem });
Object.assign(A, {
  remind: el => { S.remind[el.dataset.id] = !S.remind[el.dataset.id]; save(); render(); if (S.remind[el.dataset.id]) toast('ვადამდე 3 დღით ადრე შეგახსენებთ'); },
  abroadTranscript: el => {
    const st = S.abroad[el.dataset.id];
    const c = { id: uid(), type: 'grades', typeName: 'ნიშნების ამონაწერი (ტრანსკრიპტი)', purpose: 'Erasmus+ განაცხადისთვის', lang: 'ინგლისური', code: `${CONFIG.uniShort}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`, ts: Date.now(), status: 'ready', opened: true };
    S.certs.unshift(c); st.transcript = c.id; save(); render(); toast('ინგლისური ტრანსკრიპტი მზადაა');
  },
  abroadLetter: el => abroadLetter(el.dataset.id),
  abroadLetterSave: el => { const st = S.abroad[el.dataset.id]; st.letterText = document.getElementById('abroadLetter').value; st.letter = true; save(); render(); toast('წერილი შენახულია'); },
  abroadSubmit: el => { const id = el.dataset.id, st = S.abroad[id]; st.submitted = Date.now(); save(); render(); toast('განაცხადი გაიგზავნა'); later(4000, () => { st.nominated = true; notify(`${ABROAD.find(a => a.id === id).name}: უნივერსიტეტმა ნომინაციაზე წარგადგინა`, 'abroadItem', id); }); },
});
