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
    { t: 'ინგლისური ტრანსკრიპტი', sub: st.transcript ? 'მზადაა, QR-კოდით' : 'ერთი შეხებით, უფასოდ', on: !!st.transcript, btn: st.transcript ? '' : `<button class="btn sm" data-a="abroadTranscript" data-id="${id}">მიღება</button>` },
    { t: 'განაცხადის ფორმა', sub: st.form?.done ? 'შევსებულია, PDF მზადაა' : 'ივსება შენი პროფილით, ნიშნებით და CV-თი', on: !!st.form?.done, btn: `<button class="btn sm${st.form?.done ? ' ghost' : ''}" data-a="open" data-v="appForm" data-id="${id}">${st.form?.done ? 'ნახვა' : 'შევსება'}</button>` },
    { t: 'რეკომენდაცია ლექტორისგან', sub: recOk ? 'დადასტურებულია' : recAsked ? 'ლექტორს გაეგზავნა' : 'მოითხოვე ერთი შეხებით', on: recAsked, btn: recAsked ? '' : '<button class="btn sm" data-a="open" data-v="recNew">მოთხოვნა</button>' }
  ];
  const done = steps.filter(s => s.on).length;
  return backBar(a.name) + `<p class="sub">${esc(a.host)}, ${esc(a.when)}</p>
  <div class="card"><small>დაფინანსება</small><b>${esc(a.fund)}</b>${a.deadline ? `<div class="row between divider"><small class="nowrap">განაცხადის ვადა</small><b>${fmtDate(a.deadline)}, ${left(a.deadline)}</b></div>` : ''}</div>
  <h2>მოთხოვნები</h2><div class="list">${a.req.map(([l, fn]) => `<div class="item">${ruleMark(fn())}<span class="grow"><span class="t">${esc(l)}</span></span></div>`).join('')}</div>
  ${ok ? `<h2>მომზადება<span class="count ok">${done}/${steps.length}</span></h2><div class="list">${steps.map(x => `<div class="item"><span class="tick${x.on ? ' on' : ''}">${IC.check}</span><span class="grow"><span class="t">${x.t}</span><small>${x.sub}</small></span>${x.btn}</div>`).join('')}</div>
  <button class="btn block" data-a="abroadSubmit" data-id="${id}" ${done < steps.length || st.submitted ? 'disabled' : ''}>${st.submitted ? (st.nominated ? 'ნომინირებული ხარ' : 'განაცხადი გაგზავნილია') : done < steps.length ? `დარჩა ${steps.length - done} ნაბიჯი` : 'განაცხადის გაგზავნა'}</button>`
  : `<div class="card insight"><b>როდის შეგიძლია</b><p>განაცხადი ბაკალავრიატის დასრულების შემდეგ გაიხსნება. კამპუსი შეგახსენებს და დოკუმენტებს წინასწარ მოამზადებს.</p></div>${a.url ? `<a class="btn ghost block" href="${esc(a.url)}" target="_blank" rel="noopener">ოფიციალური გვერდი</a>` : ''}<button class="btn block" data-a="remind" data-id="${id}">${S.remind[id] ? 'შეხსენება ჩართულია' : 'შემახსენე'}</button>`}`;
}

Object.assign(SUB, { abroad: vAbroad, abroadItem: vAbroadItem });
Object.assign(A, {
  remind: el => { S.remind[el.dataset.id] = !S.remind[el.dataset.id]; save(); render(); if (S.remind[el.dataset.id]) toast('ვადამდე 3 დღით ადრე შეგახსენებთ'); },
  abroadTranscript: el => {
    const st = S.abroad[el.dataset.id];
    const c = { id: uid(), type: 'grades', typeName: 'ნიშნების ამონაწერი (ტრანსკრიპტი)', purpose: 'Erasmus+ განაცხადისთვის', lang: 'ინგლისური', code: `${CONFIG.uniShort}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`, ts: Date.now(), status: 'ready', opened: true };
    S.certs.unshift(c); certToken(c); st.transcript = c.id; save(); render(); toast('ინგლისური ტრანსკრიპტი მზადაა');
  },
  abroadSubmit: el => { const id = el.dataset.id, st = S.abroad[id]; st.submitted = Date.now(); save(); render(); toast('განაცხადი გაიგზავნა'); later(4000, () => { st.nominated = true; notify(`${ABROAD.find(a => a.id === id).name}: უნივერსიტეტმა ნომინაციაზე წარგადგინა`, 'abroadItem', id); }); },
});
