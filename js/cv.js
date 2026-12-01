/* ---------- CV builder: university-verified facts plus what the student adds ---------- */
const LANG_LEVELS = ['მშობლიური', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'];
const cvData = () => S.cv;
const myAvatar = (cls = '') => S.cv.photo ? `<span class="avatar ${cls} photo"><img src="${S.cv.photo}" alt=""></span>` : `<span class="avatar ${cls}">${esc(initials(ME.name))}</span>`;
function cvChecklist() {
  const c = cvData();
  return [['photo', 'ფოტო', !!c.photo], ['headline', 'სათაური', !!c.headline], ['about', 'ჩემ შესახებ', c.about.length > 40], ['skills', 'შენი უნარები', c.skills.length >= 3], ['langs', 'ენები', c.langs.length >= 2], ['exp', 'გამოცდილება', cvExperience().length >= 1], ['links', 'ბმულები', Object.values(c.links).some(Boolean)]];
}
/* jobs the university confirmed appear on their own, next to what the student adds */
function cvExperience() {
  const hired = GIGS.filter(g => S.gigs[g.id] === 'hired').map(g => ({ role: g.title, org: CONFIG.uni, when: 'ამჟამად', text: g.about, verified: true }));
  const tutor = S.tutoring.on ? [{ role: 'რეპეტიტორი', org: `${CONFIG.uni}, რეპეტიტორობის პროგრამა`, when: 'ამჟამად', text: tutorCourses().map(c => COURSES[c].name).join(', '), verified: true }] : [];
  return [...hired, ...tutor, ...cvData().exp];
}
const cvSection = (title, key, body, empty) => `<section class="cv-sec"><div class="row between"><h3>${title}</h3><button class="link-btn" data-a="cvEdit" data-v="${key}">${body ? 'შეცვლა' : 'დამატება'}</button></div>${body || `<button class="cv-empty" data-a="cvEdit" data-v="${key}">${IC.plus}<span>${empty}</span></button>`}</section>`;
function vCV() {
  const c = cvData(), sk = skills(), list = cvChecklist(), done = list.filter(x => x[2]).length, pct = Math.round(done / list.length * 100), next = list.find(x => !x[2]);
  const clubs = S.clubs.filter(x => x.joined), recs = S.recs.filter(r => r.status === 'approved'), exp = cvExperience();
  const links = [['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['web', 'პორტფოლიო']].filter(([k]) => c.links[k]);
  return backBar('ჩემი CV') + `<div class="card cv-meter"><div class="row between"><b class="nowrap">CV შევსებულია ${pct}%</b>${next ? `<button class="link-btn sm" data-a="cvEdit" data-v="${next[0]}">+ ${next[1]}</button>` : '<span class="pill ok">მზადაა</span>'}</div><div class="bar ok"><i style="width:${pct}%"></i></div></div>
  <div class="card cv-head"><label class="cv-photo" aria-label="ფოტოს ატვირთვა">${myAvatar('xl')}<span class="cv-cam">${IC.plus}</span><input type="file" accept="image/*" data-a="cvPhoto" hidden></label>
  <span class="grow"><b class="big-name">${esc(ME.name)}</b><small>${esc(c.headline || 'დაამატე სათაური, მაგ.: მონაცემთა ანალიტიკოსი, სტაჟიორი')}</small><small>${esc(ME.email)}</small></span><button class="icon-btn" data-a="cvEdit" data-v="headline" aria-label="სათაურის შეცვლა">${IC.edit}</button></div>
  ${cvSection('ჩემ შესახებ', 'about', c.about ? `<p class="cv-about">${nl(c.about)}</p>` : '', 'რამდენიმე წინადადება შენზე. AI დაგეხმარება')}
  <section class="cv-sec"><div class="row between"><h3>უნარები</h3><button class="link-btn" data-a="cvEdit" data-v="skills">დამატება</button></div>
  <small class="cv-label">${check()} დადასტურებული უნივერსიტეტის მიერ</small><div class="cv-chips">${sk.map(s => `<span class="chip-v">${esc(s.name)}<i>${esc(s.grade)}</i></span>`).join('')}</div>
  ${c.skills.length ? `<small class="cv-label">ჩემი უნარები</small><div class="cv-chips">${c.skills.map((s, i) => `<span class="chip-o">${esc(s)}<button data-a="cvDelSkill" data-i="${i}" aria-label="წაშლა: ${esc(s)}">${IC.x}</button></span>`).join('')}</div>` : ''}</section>
  ${cvSection('ენები', 'langs', c.langs.length ? `<div class="list flat">${c.langs.map((l, i) => `<div class="item"><span class="grow"><span class="t">${esc(l.n)}</span></span><span class="pill">${esc(l.lvl)}</span><button class="icon-btn sm" data-a="cvDelLang" data-i="${i}" aria-label="წაშლა: ${esc(l.n)}">${IC.x}</button></div>`).join('')}</div>` : '', 'რომელ ენებზე საუბრობ')}
  ${cvSection('გამოცდილება', 'exp', exp.length ? `<div class="list flat">${exp.map(e => `<div class="item cv-exp"><span class="grow"><span class="t">${esc(e.role)}</span><small>${esc(e.org)}, ${esc(e.when)}</small>${e.text ? `<small class="clamp">${esc(e.text)}</small>` : ''}</span>${e.verified ? `<span class="verified">${check()}</span>` : `<button class="icon-btn sm" data-a="cvDelExp" data-i="${c.exp.indexOf(e)}" aria-label="წაშლა">${IC.x}</button>`}</div>`).join('')}</div>` : '', 'სამსახური, სტაჟირება, პროექტი')}
  <section class="cv-sec"><h3>აქტივობები</h3><div class="list flat">${clubs.map(x => `<div class="item"><span class="grow"><span class="t">${esc(x.name)}</span><small>კლუბის წევრი</small></span><span class="verified">${check()}</span></div>`).join('')}<div class="item"><span class="grow"><span class="t">მოხალისეობა</span><small>${S.vol} საათი</small></span><span class="verified">${check()}</span></div>${recs.map(r => `<div class="item"><span class="grow"><span class="t">რეკომენდაცია: ${esc(LECTURERS[r.lect].name)}</span><small>${esc(LECTURERS[r.lect].title)}</small></span><span class="verified">${check()}</span></div>`).join('')}</div></section>
  ${cvSection('ბმულები', 'links', links.length ? `<div class="list flat">${links.map(([k, l]) => `<div class="item"><span class="grow"><span class="t">${l}</span><small class="clamp">${esc(c.links[k])}</small></span></div>`).join('')}</div>` : '', 'LinkedIn, GitHub, პორტფოლიო')}
  <p class="note">${check()} ნიშნით მონიშნულს უნივერსიტეტი ადასტურებს. დანარჩენს შენ ამატებ.</p>
  <div class="grid2"><button class="btn" data-a="cvPdf" ${ui.busy.cvPdf ? 'disabled' : ''}>${ui.busy.cvPdf ? 'მზადდება' : 'ჩამოტვირთვა'}</button><button class="btn ghost" data-a="shareSheet" data-k="cv">${IC.share}გაზიარება</button></div>`;
}
function cvEditSheet(key) {
  const c = cvData();
  const forms = {
    headline: `<h3>სათაური</h3><form data-f="cvHeadline"><input name="v" maxlength="70" value="${esc(c.headline)}" placeholder="მაგ.: მონაცემთა ანალიტიკოსი, სტაჟიორი"><button class="btn block">შენახვა</button></form>`,
    about: `<h3>ჩემ შესახებ</h3><form data-f="cvAbout"><textarea name="v" rows="6" maxlength="600" placeholder="ვინ ხარ, რა გაინტერესებს და რას ეძებ">${esc(c.about)}</textarea><div class="grid2"><button type="button" class="btn ghost" data-a="cvAboutAI" ${ui.busy.cvAbout ? 'disabled' : ''}>${IC.ai}${ui.busy.cvAbout ? 'იწერება' : 'AI დაწერს'}</button><button class="btn">შენახვა</button></div></form>`,
    skills: `<h3>ჩემი უნარები</h3><p class="muted">დაამატე ის, რაც ნიშნებში არ ჩანს: პროგრამები, ხელსაწყოები, პირადი უნარები.</p><form data-f="cvSkill"><input name="v" maxlength="40" placeholder="მაგ.: Figma, Excel, გუნდური მუშაობა" required><button class="btn block">დამატება</button></form>
    <div class="sc-pick">${['Excel', 'Figma', 'Git', 'Power BI', 'საჯარო გამოსვლა', 'გუნდური მუშაობა'].filter(x => !c.skills.includes(x)).map(x => `<button class="chip" data-a="cvQuickSkill" data-v="${esc(x)}">${IC.plus}${esc(x)}</button>`).join('')}</div><button class="btn ghost block" data-a="closeSheet">მზადაა</button>`,
    langs: `<h3>ენა</h3><form data-f="cvLang"><label for="ln">ენა</label><input id="ln" name="n" maxlength="30" placeholder="მაგ.: გერმანული" required><label for="ll">დონე</label><select id="ll" name="lvl">${LANG_LEVELS.map(l => `<option>${l}</option>`).join('')}</select><button class="btn block">დამატება</button></form>`,
    exp: `<h3>გამოცდილება</h3><form data-f="cvExp"><label for="er">პოზიცია</label><input id="er" name="role" maxlength="60" placeholder="მაგ.: SQL სტაჟიორი" required><label for="eo">ორგანიზაცია</label><input id="eo" name="org" maxlength="60" placeholder="მაგ.: GeoRetail" required><label for="ew">პერიოდი</label><input id="ew" name="when" maxlength="40" placeholder="მაგ.: ზაფხული 2026"><label for="et">რას აკეთებდი</label><textarea id="et" name="text" rows="3" maxlength="300"></textarea><button class="btn block">დამატება</button></form>`,
    links: `<h3>ბმულები</h3><form data-f="cvLinks">${[['linkedin', 'LinkedIn', 'linkedin.com/in/'], ['github', 'GitHub', 'github.com/'], ['web', 'პორტფოლიო', 'https://']].map(([k, l, p]) => `<label for="lk-${k}">${l}</label><input id="lk-${k}" name="${k}" type="url" inputmode="url" value="${esc(c.links[k] || '')}" placeholder="${p}">`).join('')}<button class="btn block">შენახვა</button></form>`
  };
  if (key === 'photo') { document.querySelector('[data-a=cvPhoto]')?.click(); return; }
  openSheet(forms[key]);
}
const cvAboutFallback = () => `${CONFIG.uniGen} ${ME.year.replace(/ი$/, 'ის')} სტუდენტი ვარ, პროგრამა „${ME.program.replace(/ \(.+\)/, '')}“. ძლიერი მხარეებია ${skills().slice(0, 3).map(s => s.name).join(', ')}, რაც ნიშნებით არის დადასტურებული. ვეძებ სტაჟირებას, სადაც მონაცემებთან და პროდუქტთან ვიმუშავებ.`;
/* the photo is resized on the phone before it is stored */
function cvPhotoPick(file) {
  if (!file || !file.type.startsWith('image/')) { toast('აირჩიე სურათი'); return; }
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const side = Math.min(img.width, img.height), cnv = document.createElement('canvas'); cnv.width = cnv.height = 320;
    cnv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
    URL.revokeObjectURL(url); S.cv.photo = cnv.toDataURL('image/jpeg', .85); save(); render(); toast('ფოტო განახლდა');
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('ფოტო ვერ ჩაიტვირთა'); };
  img.src = url;
}
/* ---------- CV as a typeset A4 PDF: real text in Google Sans, drawn with jspdf ---------- */
const PDF_C = { ink: '#0b0c0e', ink2: '#4b5059', ink3: '#686e78', line: '#e6e7ea', fill: '#f1f2f4', accent: '#2457f5', accentSoft: '#ebf0ff' };
/* the photo is cut to a circle on a canvas, so the PDF holds a plain JPEG */
function cvRoundPhoto(src) {
  return new Promise(ok => {
    const img = new Image();
    img.onload = () => {
      const n = 360, cnv = document.createElement('canvas'), g = cnv.getContext('2d'); cnv.width = cnv.height = n;
      g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, Math.PI * 2); g.clip(); g.drawImage(img, 0, 0, n, n);
      ok(cnv.toDataURL('image/jpeg', .9));
    };
    img.onerror = () => ok(null);
    img.src = src;
  });
}
async function cvPdf() {
  await exportPdf('cvPdf', `CV-${ME.name.replace(/\s+/g, '-')}.pdf`, async () => cvPdfDoc(S.cv.photo ? await cvRoundPhoto(S.cv.photo) : null));
}
/* builds a PDF with the bundled libraries and hands it to the student, one export at a time per document */
async function exportPdf(busyKey, filename, build) {
  if (ui.busy[busyKey]) return;
  ui.busy[busyKey] = true; render();
  try {
    await Promise.all([loadLib('vendor/jspdf.umd.min.js'), loadLib('vendor/pdf-fonts.js')]);
    await saveFile(filename, (await build()).output('blob'));
  } catch { toast('PDF ვერ შეიქმნა. სცადე თავიდან.'); }
  ui.busy[busyKey] = false; render();
}
/* the page writer behind every PDF the app makes: Google Sans, a cursor that breaks pages, headings, paragraphs and the footer */
function pdfFlow(title) {
  const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  pdf.addFileToVFS('GoogleSans-400.ttf', window.PDF_FONTS.regular); pdf.addFont('GoogleSans-400.ttf', 'GoogleSans', 'normal');
  pdf.addFileToVFS('GoogleSans-600.ttf', window.PDF_FONTS.semibold); pdf.addFont('GoogleSans-600.ttf', 'GoogleSans', 'bold');
  pdf.setProperties({ title, author: ME.name, creator: CONFIG.app }); pdf.setLanguage('ka');
  const W = 595.28, H = 841.89, M = 50, R = W - M, TOP = 56, BOTTOM = H - 64;
  const f = { pdf, M, R, y: M };
  f.font = (size, weight = 'normal', color = PDF_C.ink) => { pdf.setFont('GoogleSans', weight); pdf.setFontSize(size); pdf.setTextColor(color); };
  f.need = h => { if (f.y + h > BOTTOM) { pdf.addPage(); f.y = TOP; } };
  /* a wrapped paragraph that starts at the cursor and moves it down, breaking pages as needed */
  f.para = (text, x, width, lh) => { pdf.splitTextToSize(text, width).forEach(l => { f.need(lh); pdf.text(l, x, f.y, { baseline: 'top' }); f.y += lh; }); };
  /* the university's mark: a filled accent circle with a drawn tick */
  f.badge = (x, cy, r = 4.5) => {
    pdf.setFillColor(PDF_C.accent); pdf.circle(x + r, cy, r, 'F');
    pdf.setDrawColor('#ffffff'); pdf.setLineWidth(1.1); pdf.setLineCap('round'); pdf.setLineJoin('round');
    pdf.lines([[r * .38, r * .38], [r * .72, -r * .8]], x + r * .55, cy + r * .02);
    return x + r * 2;
  };
  f.heading = text => { f.need(46); f.y += 18; f.font(10.5, 'bold', PDF_C.accent); pdf.text(text, M, f.y, { baseline: 'top' }); f.y += 17; pdf.setDrawColor(PDF_C.line); pdf.setLineWidth(.6); pdf.line(M, f.y, R, f.y); f.y += 10; };
  /* footer on every page */
  f.footer = () => {
    const n = pdf.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i); pdf.setDrawColor(PDF_C.line); pdf.setLineWidth(.6); pdf.line(M, H - 44, R, H - 44);
      const bx = f.badge(M, H - 31, 3.5); f.font(8, 'normal', PDF_C.ink3);
      pdf.text(`ამ ნიშნით მონიშნულს ადასტურებს ${CONFIG.uni}. შექმნილია აპლიკაციაში „${CONFIG.app}“.`, bx + 6, H - 31, { baseline: 'middle' });
      if (n > 1) pdf.text(`${i} / ${n}`, R, H - 31, { align: 'right', baseline: 'middle' });
    }
  };
  return f;
}
function cvPdfDoc(photo) {
  const c = cvData(), sk = skills(), exp = cvExperience(), clubs = S.clubs.filter(x => x.joined), recs = S.recs.filter(r => r.status === 'approved');
  const f = pdfFlow(`${ME.name}, CV`), { pdf, M, R, font, need, para, badge, heading } = f;
  /* chips wrap across rows like the app's cv-chips */
  const chips = (items, bg) => {
    const h = 19, gap = 6; let x = M; need(h + gap);
    for (const { text, tail } of items) {
      font(9.5); const tw = pdf.getTextWidth(text); font(9.5, 'bold'); const lw = tail ? pdf.getTextWidth(tail) + 5 : 0; const w = tw + lw + 18;
      if (x + w > R) { x = M; f.y += h + gap; need(h + gap); }
      pdf.setFillColor(bg); pdf.roundedRect(x, f.y, w, h, h / 2, h / 2, 'F');
      font(9.5); pdf.text(text, x + 9, f.y + h / 2, { baseline: 'middle' });
      if (tail) { font(9.5, 'bold', PDF_C.accent); pdf.text(tail, x + 9 + tw + 5, f.y + h / 2, { baseline: 'middle' }); }
      x += w + gap;
    }
    f.y += h + gap;
  };

  /* header: photo, name, headline, contacts */
  const P = 78, tx = M + P + 20;
  if (photo) pdf.addImage(photo, 'JPEG', M, f.y, P, P);
  else { pdf.setFillColor(PDF_C.accentSoft); pdf.circle(M + P / 2, f.y + P / 2, P / 2, 'F'); font(26, 'bold', PDF_C.accent); pdf.text(initials(ME.name), M + P / 2, f.y + P / 2, { align: 'center', baseline: 'middle' }); }
  font(24, 'bold'); pdf.text(ME.name, tx, f.y + 4, { baseline: 'top' });
  let hy = f.y + 36;
  if (c.headline) { font(12, 'normal', PDF_C.ink2); pdf.text(c.headline, tx, hy, { baseline: 'top' }); hy += 19; }
  font(9.5, 'normal', PDF_C.ink3);
  const contacts = [ME.email, ME.phone, ...Object.values(c.links).filter(Boolean)];
  let cx = tx;
  for (const t of contacts) { const w = pdf.getTextWidth(t); if (cx > tx && cx + w > R) { cx = tx; hy += 14; } pdf.text(t, cx, hy, { baseline: 'top' }); cx += w + 16; }
  f.y = Math.max(f.y + P, hy + 14) + 18;

  /* key facts strip */
  const facts = [[gpa().toFixed(2), 'GPA'], [String(credits()), 'ECTS კრედიტი'], [String(sk.length), 'დადასტურებული უნარი'], [`${S.vol}`, 'მოხალისეობის საათი']];
  const fw = (R - M) / facts.length;
  pdf.setFillColor(PDF_C.accentSoft); pdf.roundedRect(M, f.y, R - M, 54, 10, 10, 'F');
  facts.forEach(([v, l], i) => { const fx = M + 16 + i * fw; font(17, 'bold'); pdf.text(v, fx, f.y + 11, { baseline: 'top' }); font(8.5, 'normal', PDF_C.ink2); pdf.text(l, fx, f.y + 34, { baseline: 'top' }); });
  f.y += 54;

  if (c.about) { heading('ჩემ შესახებ'); font(10.5, 'normal', PDF_C.ink); para(c.about, M, R - M, 15.5); }

  heading('განათლება');
  need(34); font(11, 'bold'); pdf.text(ME.program, M, f.y, { baseline: 'top' }); font(9.5, 'normal', PDF_C.ink3); pdf.text(ME.year, R, f.y + 1, { align: 'right', baseline: 'top' }); f.y += 16;
  font(10, 'normal', PDF_C.ink2); pdf.text(`${CONFIG.uni}, ${CONFIG.faculty}`, M, f.y, { baseline: 'top' }); f.y += 15;

  heading('უნარები');
  if (sk.length) {
    need(40); const bx = badge(M, f.y + 6); font(9, 'normal', PDF_C.ink2); pdf.text('დადასტურებული უნივერსიტეტის მიერ, ნიშნით', bx + 6, f.y + 6, { baseline: 'middle' }); f.y += 17;
    chips(sk.map(s => ({ text: s.name, tail: s.grade })), PDF_C.accentSoft);
  }
  if (c.skills.length) { need(40); f.y += 2; font(9, 'normal', PDF_C.ink2); pdf.text('საკუთარი უნარები', M, f.y + 6, { baseline: 'middle' }); f.y += 17; chips(c.skills.map(text => ({ text })), PDF_C.fill); }

  if (c.langs.length) {
    heading('ენები');
    const half = (R - M) / 2;
    c.langs.forEach((l, i) => { const x = M + (i % 2) * half; if (i % 2 === 0) need(18); font(10.5); pdf.text(l.n, x, f.y, { baseline: 'top' }); font(10, 'normal', PDF_C.ink3); pdf.text(l.lvl, i % 2 ? R : x + half - 24, f.y, { align: 'right', baseline: 'top' }); if (i % 2 || i === c.langs.length - 1) f.y += 18; });
  }

  if (exp.length) {
    heading('გამოცდილება');
    exp.forEach((e, i) => {
      need(36); if (i) f.y += 8;
      font(11, 'bold'); pdf.text(e.role, M, f.y, { baseline: 'top' });
      if (e.verified) badge(M + pdf.getTextWidth(e.role) + 6, f.y + 7);
      font(9.5, 'normal', PDF_C.ink3); pdf.text(e.when, R, f.y + 1, { align: 'right', baseline: 'top' }); f.y += 16;
      font(10, 'normal', PDF_C.ink2); para(e.org, M, R - M - 90, 14);
      if (e.text) { font(10, 'normal', PDF_C.ink); f.y += 2; para(e.text, M, R - M, 14.5); }
    });
  }

  heading('აქტივობები');
  [...clubs.map(x => [x.name, 'კლუბის წევრი']), ['მოხალისეობა', `${S.vol} საათი`]].forEach(([t, sub]) => {
    need(18); font(10.5); pdf.text(t, M, f.y, { baseline: 'top' }); badge(M + pdf.getTextWidth(t) + 6, f.y + 7);
    font(9.5, 'normal', PDF_C.ink3); pdf.text(sub, R, f.y + 1, { align: 'right', baseline: 'top' }); f.y += 18;
  });

  recs.forEach(r => {
    const L = LECTURERS[r.lect];
    heading(`რეკომენდაცია: ${L.name}`);
    font(9.5, 'normal', PDF_C.ink3); need(16); pdf.text(L.title, M, f.y, { baseline: 'top' }); f.y += 17;
    font(10, 'normal', PDF_C.ink2); para(r.text, M, R - M, 14.5);
  });

  f.footer();
  return pdf;
}


Object.assign(SUB, { cv: vCV });
Object.assign(A, {
  cvPdf: () => cvPdf(),
  cvEdit: el => cvEditSheet(el.dataset.v),
  cvDelSkill: el => { S.cv.skills.splice(+el.dataset.i, 1); save(); render(); },
  cvDelLang: el => { S.cv.langs.splice(+el.dataset.i, 1); save(); render(); },
  cvDelExp: el => { S.cv.exp.splice(+el.dataset.i, 1); save(); render(); toast('წაიშალა'); },
  cvQuickSkill: el => { if (!S.cv.skills.includes(el.dataset.v)) S.cv.skills.push(el.dataset.v); save(); render(); cvEditSheet('skills'); },
  cvAboutAI: async () => {
    ui.busy.cvAbout = true; cvEditSheet('about');
    const fill = t => { const ta = document.querySelector('#sheet textarea[name=v]'); if (ta) ta.value = t; };
    const text = await ai('cvAbout', `მონაცემები: ${ME.program}, ${ME.year}, ${CONFIG.uni}, GPA ${gpa().toFixed(2)}, დადასტურებული უნარები: ${skills().map(s => s.name).join(', ')}, საკუთარი უნარები: ${S.cv.skills.join(', ') || 'არ არის'}, აქტივობები: ${S.clubs.filter(x => x.joined).map(x => x.name).join(', ')}, მოხალისეობა ${S.vol} საათი.`, cvAboutFallback, fill);
    ui.busy.cvAbout = false; cvEditSheet('about'); fill(text);
  },
});
Object.assign(F, {
  cvHeadline: f => { S.cv.headline = f.elements.v.value.trim(); save(); closeSheet(); render(); toast('შენახულია'); },
  cvAbout: f => { S.cv.about = f.elements.v.value.trim(); save(); closeSheet(); render(); toast('შენახულია'); },
  cvSkill: f => { const v = f.elements.v.value.trim(); if (v && !S.cv.skills.includes(v)) S.cv.skills.push(v); save(); render(); cvEditSheet('skills'); },
  cvLang: f => { const n = f.elements.n.value.trim(); if (!n) return; S.cv.langs.push({ n, lvl: f.elements.lvl.value }); save(); closeSheet(); render(); },
  cvExp: f => { const e = f.elements; S.cv.exp.unshift({ role: e.role.value.trim(), org: e.org.value.trim(), when: e.when.value.trim() || 'ამჟამად', text: e.text.value.trim() }); save(); closeSheet(); render(); toast('დაემატა'); },
  cvLinks: f => { ['linkedin', 'github', 'web'].forEach(k => { S.cv.links[k] = f.elements[k].value.trim(); }); save(); closeSheet(); render(); toast('შენახულია'); },
});
