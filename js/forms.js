/* ---------- Erasmus+ application: fields fill from the student's own data, the letter is editable, the form exports as a PDF ---------- */
const APP_LETTER_MIN = 150;
const APP_BORN_MIN = '1950-01-01';
const APP_BORN_MAX = `${T0.getFullYear() - 16}-12-31`;
const appBest = () => gradeList().sort((a, b) => b.p - a.p).slice(0, 3).map(x => `${COURSES[x.c].name} (${x.l})`).join(', ');
const appEnglish = () => S.cv.langs.find(l => l.n === 'ინგლისური')?.lvl || '';
const appActivities = () => [...S.clubs.filter(c => c.joined).map(c => c.name), S.vol ? `მოხალისეობა, ${S.vol} საათი` : ''].filter(Boolean).join(', ');
const appDate = ts => `${fmtDate(ts)}, ${new Date(ts).getFullYear()}`;
const appBornDate = iso => { const [y, m, d] = iso.split('-').map(Number); return appDate(new Date(y, m - 1, d)); };

/* from() is where the value comes from; a field without it only the student knows. ver marks facts the university confirms. */
const APP_SECTIONS = [
  ['პირადი მონაცემები', [
    { k: 'name', l: 'სახელი და გვარი', src: 'პროფილიდან', ver: true, from: () => ME.name },
    { k: 'sid', l: 'სტუდენტის ID', src: 'პროფილიდან', ver: true, from: () => ME.id },
    { k: 'email', l: 'ელფოსტა', src: 'პროფილიდან', type: 'email', from: () => S.contact.email },
    { k: 'phone', l: 'ტელეფონი', src: 'პროფილიდან', type: 'tel', from: () => S.contact.phone },
    { k: 'born', l: 'დაბადების თარიღი', type: 'date' },
    { k: 'citizen', l: 'მოქალაქეობა', ph: 'მაგ.: საქართველო' }
  ]],
  ['სწავლა', [
    { k: 'uni', l: 'უნივერსიტეტი', src: 'პროფილიდან', ver: true, from: () => CONFIG.uni },
    { k: 'faculty', l: 'ფაკულტეტი', src: 'პროფილიდან', ver: true, from: () => CONFIG.faculty },
    { k: 'program', l: 'პროგრამა', src: 'პროფილიდან', ver: true, from: () => ME.program },
    { k: 'year', l: 'კურსი', src: 'პროფილიდან', ver: true, from: () => ME.year },
    { k: 'gpa', l: 'GPA (4.0 სკალა)', src: 'ნიშნებიდან', ver: true, from: () => gpa().toFixed(2) },
    { k: 'ects', l: 'დაგროვილი ECTS კრედიტი', src: 'ნიშნებიდან', ver: true, from: () => String(credits()) },
    { k: 'best', l: 'საუკეთესო შედეგები', src: 'ნიშნებიდან', ver: true, opt: true, area: true, from: appBest },
    { k: 'skills', l: 'დადასტურებული უნარები', src: 'ნიშნებიდან', ver: true, opt: true, area: true, from: () => skills().slice(0, 5).map(s => s.name).join(', ') }
  ]],
  ['ენა და აქტივობები', [
    { k: 'english', l: 'ინგლისურის დონე', src: 'CV-დან', from: appEnglish },
    { k: 'activity', l: 'აქტივობები', src: 'CV-დან', opt: true, area: true, from: appActivities }
  ]]
];
const APP_FIELDS = APP_SECTIONS.flatMap(([, fields]) => fields);

const appSt = id => ((S.abroad[id] ||= {}).form ||= { v: {}, auto: {}, letter: '' });
const appProblems = st => {
  const out = [], miss = APP_FIELDS.filter(f => !f.opt && !st.v[f.k]).map(f => f.l);
  if (miss.length) out.push(`შეავსე: ${miss.join(', ')}`);
  if (st.v.born && (st.v.born < APP_BORN_MIN || st.v.born > APP_BORN_MAX)) out.push('დაბადების თარიღი არასწორია');
  if (st.v.email && !/^\S+@\S+\.\S+$/.test(st.v.email)) out.push('ელფოსტა არასწორია');
  if (st.letter.trim().length < APP_LETTER_MIN) out.push(`სამოტივაციო წერილი მინიმუმ ${APP_LETTER_MIN} სიმბოლოს უნდა შეიცავდეს`);
  return out;
};

/* what the student typed is read back from the screen before anything redraws it */
function appCollect(id) {
  const form = document.querySelector('form[data-f=appForm]'); if (!form || form.dataset.id !== id) return;
  const st = appSt(id);
  APP_FIELDS.forEach(f => { const v = form.elements[f.k].value.trim(); if (v !== st.v[f.k]) { delete st.auto[f.k]; st.v[f.k] = v; } });
  st.letter = form.elements.letter.value;
}
/* saves what is on screen; the application counts as done only when nothing is missing */
function appSave(id) {
  appCollect(id); const st = appSt(id);
  if (appProblems(st).length) delete st.done; else st.done ||= Date.now();
  save();
  return !!st.done;
}

const appLetterDraft = a => {
  const sk = skills().slice(0, 4).map(s => s.name).join(', '), act = appActivities();
  return `პატივცემულო კომისიავ,\n\nმე ვარ ${ME.name}, ${CONFIG.uniGen} ${ME.year.replace(/ი$/, 'ის')} სტუდენტი, პროგრამა „${ME.program.replace(/ \(.+\)/, '')}“. განაცხადს ვაგზავნი პროგრამაზე „${a.name}“, ${a.when}.\n\nჩემი GPA არის ${gpa().toFixed(2)}, დაგროვილი მაქვს ${credits()} ECTS კრედიტი. საუკეთესო შედეგები მაქვს საგნებში: ${appBest()}. უნივერსიტეტმა დამიდასტურა უნარები: ${sk}.\n\nინგლისურის ${appEnglish() || 'B2'} დონე მაძლევს საშუალებას, სწავლა მასპინძელ უნივერსიტეტში წარმატებით გავიარო.${act ? ` ჩართული ვარ აქტივობებში: ${act}.` : ''}\n\nეს სემესტრი საშუალებას მომცემს, ცოდნა საერთაშორისო გარემოში გავაღრმავო და დაბრუნების შემდეგ თანაკურსელებს გავუზიარო.\n\nპატივისცემით,\n${ME.name}`;
};
async function appTypeInto(el, text) {
  if (reduceMotion()) { el.value = text; return; }
  for (let n = 0; n < text.length && el.isConnected; n += 6) { el.value = text.slice(0, n); await new Promise(r => setTimeout(r, 16)); }
  if (el.isConnected) el.value = text;
}
async function appLetter(id) {
  if (ui.busy.appLetter) return;
  appCollect(id);
  const a = ABROAD.find(x => x.id === id), st = appSt(id), box = () => document.getElementById('ffLetter');
  ui.busy.appLetter = true; st.letter = ''; render();
  let updates = 0;
  const text = await ai('abroadLetter', `პროგრამა: ${a.name}, ${a.host}, ${a.when}.\nსტუდენტი:\n${cvText()}\nინგლისური: ${appEnglish() || 'B2'}, ECTS: ${credits()}, საუკეთესო შედეგები: ${appBest()}`, () => appLetterDraft(a), t => { updates++; if (box()) box().value = t; });
  if (updates <= 1 && box()) { box().value = ''; await new Promise(r => setTimeout(r, 500)); if (box()) await appTypeInto(box(), text); }
  st.letter = text; ui.busy.appLetter = false; save(); render();
}
/* fields fill one after another from the student's data; the student's own entries are never touched */
async function appFill(id) {
  if (ui.busy.appFill || ui.busy.appLetter) return;
  appCollect(id);
  const st = appSt(id); ui.busy.appFill = true; render();
  for (const f of APP_FIELDS.filter(x => x.from)) {
    await new Promise(r => setTimeout(r, reduceMotion() ? 0 : 110));
    st.v[f.k] = f.from(); st.auto[f.k] = true; render();
  }
  ui.busy.appFill = false; save(); render();
  if (!st.letter.trim()) await appLetter(id);
  toast('ველები შეივსო, გადაამოწმე');
}

/* ---------- View ---------- */
function appField(f, st, locked) {
  const attrs = `id="ff-${f.k}" name="${f.k}" maxlength="${f.area ? 300 : 80}" ${locked ? 'readonly' : ''}`, val = esc(st.v[f.k] ?? '');
  return `<label for="ff-${f.k}" class="row between"><span>${f.l}</span>${st.auto[f.k] ? `<span class="pill blue">${f.src}</span>` : ''}</label>${f.area ? `<textarea ${attrs} rows="2">${val}</textarea>`
    : `<input ${attrs} type="${f.type || 'text'}" value="${val}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.type === 'date' ? `min="${APP_BORN_MIN}" max="${APP_BORN_MAX}"` : ''}>`}`;
}
function vAppForm(id) {
  const a = ABROAD.find(x => x.id === id); if (!a) return backBar('განაცხადის ფორმა');
  const st = appSt(id), locked = !!(ui.busy.appFill || ui.busy.appLetter), filled = APP_FIELDS.filter(f => st.v[f.k]).length, problems = ui.appCheck === id ? appProblems(st) : [];
  return backBar('განაცხადის ფორმა') + `<form data-f="appForm" data-id="${id}" class="stack" novalidate>
  <div class="card"><small>${esc(a.kind)}</small><b>${esc(a.name)}</b><small>${esc(a.host)}, ${esc(a.when)}</small></div>
  <div class="card insight"><div class="row between"><b>შევსებულია ${filled}/${APP_FIELDS.length}</b>${st.done ? '<span class="pill ok">მზადაა</span>' : ''}</div><div class="bar ok"><i style="width:${Math.round(filled / APP_FIELDS.length * 100)}%"></i></div>
  <p>პროფილი, ნიშნები და CV ველებს თავად ავსებს. დაბადების თარიღი და მოქალაქეობა შენ უნდა მიუთითო.</p>
  <button type="button" class="btn block" data-a="appFill" data-id="${id}" ${locked ? 'disabled' : ''}>${ui.busy.appFill ? 'ივსება' : filled ? 'თავიდან შევსება' : 'ველების შევსება'}</button></div>
  ${APP_SECTIONS.map(([title, fields]) => `<div class="card"><h3>${title}</h3>${fields.map(f => appField(f, st, locked)).join('')}</div>`).join('')}
  <div class="card"><div class="row between"><h3>სამოტივაციო წერილი</h3>${aiTag()}</div>
  <textarea id="ffLetter" name="letter" class="tall" maxlength="3000" placeholder="წერილი შენი მონაცემებით დაიწერება" ${locked ? 'readonly' : ''}>${esc(st.letter)}</textarea>
  ${ui.busy.appLetter ? `<div class="ai-thinking">${typing()}<small>წერილი იწერება შენი მონაცემებით</small></div>` : ''}
  <button type="button" class="btn ghost block" data-a="appLetter" data-id="${id}" ${locked ? 'disabled' : ''}>${st.letter ? 'ახლიდან დაწერა' : 'წერილის დაწერა'}</button></div>
  ${problems.length ? `<div class="notice" role="alert">${problems.map(esc).join('<br>')}</div>` : ''}
  <button class="btn block" ${locked ? 'disabled' : ''}>შენახვა</button>
  <button type="button" class="btn ghost block" data-a="appPdf" data-id="${id}" ${locked || ui.busy.appPdf ? 'disabled' : ''}>${ui.busy.appPdf ? 'მზადდება' : 'PDF-ის ჩამოტვირთვა'}</button></form>`;
}

/* ---------- PDF ---------- */
function appPdfDoc(id) {
  const a = ABROAD.find(x => x.id === id), st = appSt(id), transcript = S.certs.find(c => c.id === st.transcript), recs = S.recs.filter(r => r.status === 'approved');
  const f = pdfFlow(`${a.name}, განაცხადი`), { pdf, M, R, font, need, para, badge, heading } = f, VX = M + 160;
  const row = (label, value, verified) => {
    font(10.5); const lines = pdf.splitTextToSize(value, R - VX);
    need(lines.length * 15 + 6); font(9.5, 'normal', PDF_C.ink3); pdf.text(label, M, f.y + 1.5, { baseline: 'top' }); font(10.5);
    lines.forEach((l, i) => pdf.text(l, VX, f.y + i * 15, { baseline: 'top' }));
    if (verified) badge(VX + pdf.getTextWidth(lines[0]) + 6, f.y + 7);
    f.y += lines.length * 15 + 6;
  };
  font(22, 'bold'); pdf.text('Erasmus+ განაცხადის ფორმა', M, f.y, { baseline: 'top' }); f.y += 32;
  font(12, 'normal', PDF_C.ink2); pdf.text(a.name, M, f.y, { baseline: 'top' }); f.y += 18;
  font(10, 'normal', PDF_C.ink3); pdf.text(`${a.host}, ${a.when}`, M, f.y, { baseline: 'top' }); f.y += 4;

  heading('პროგრამა');
  row('პროგრამა', a.name); row('მასპინძელი', a.host); row('პერიოდი', a.when); row('დაფინანსება', a.fund);
  APP_SECTIONS.forEach(([title, fields]) => {
    heading(title);
    fields.filter(x => st.v[x.k]).forEach(x => row(x.l, x.k === 'born' ? appBornDate(st.v.born) : st.v[x.k], x.ver && st.auto[x.k]));
  });
  if (transcript || recs.length) {
    heading('დანართები');
    if (transcript) row('ტრანსკრიპტი', `ინგლისური ნიშნების ამონაწერი, კოდი ${transcript.code}`, true);
    recs.forEach(r => row('რეკომენდაცია', `${LECTURERS[r.lect].name}, ${LECTURERS[r.lect].title}`, true));
  }
  heading('სამოტივაციო წერილი'); font(10.5, 'normal', PDF_C.ink); para(st.letter, M, R - M, 15.5);
  need(80); f.y += 40;
  pdf.setDrawColor(PDF_C.ink3); pdf.setLineWidth(.6); pdf.line(M, f.y, M + 190, f.y); pdf.line(R - 150, f.y, R, f.y);
  font(9, 'normal', PDF_C.ink3); pdf.text('ხელმოწერა', M, f.y + 6, { baseline: 'top' }); pdf.text('თარიღი', R - 150, f.y + 6, { baseline: 'top' });
  font(10.5); pdf.text(appDate(st.done), R - 150, f.y - 6, { baseline: 'bottom' });
  f.footer();
  return pdf;
}

Object.assign(SUB, { appForm: vAppForm });
Object.assign(A, {
  appFill: el => appFill(el.dataset.id),
  appLetter: el => appLetter(el.dataset.id),
  appPdf: el => {
    const id = el.dataset.id; ui.appCheck = id;
    if (!appSave(id)) { render(); return; }
    exportPdf('appPdf', `Erasmus-${ME.name.replace(/\s+/g, '-')}.pdf`, () => appPdfDoc(id));
  },
});
Object.assign(F, {
  appForm: f => {
    const id = f.dataset.id; ui.appCheck = id;
    if (!appSave(id)) { render(); return; }
    A.back(); toast('განაცხადის ფორმა შენახულია');
  },
});
