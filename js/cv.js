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
  <div class="grid2"><button class="btn" data-a="cvSave">ჩამოტვირთვა</button><button class="btn ghost" data-a="shareSheet" data-k="cv">${IC.share}გაზიარება</button></div>`;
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
async function cvSave() {
  const c = cvData(), sk = skills(), exp = cvExperience();
  const html = `<!DOCTYPE html><html lang="ka"><head><meta charset="utf-8"><title>${esc(ME.name)}, CV</title><style>body{font:15px/1.55 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#15171b}header{display:flex;gap:20px;align-items:center}img{width:96px;height:96px;border-radius:50%;object-fit:cover}h1{margin:0}h2{font-size:16px;margin:28px 0 8px;border-bottom:1px solid #e5e6e9;padding-bottom:6px}small{color:#5c616a}ul{padding-left:18px}li{margin:4px 0}.v{color:#2348d8;font-weight:600}.chips span{display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:99px;background:#eef1fe}</style></head><body>
<header>${c.photo ? `<img src="${c.photo}" alt="">` : ''}<div><h1>${esc(ME.name)}</h1>${c.headline ? `<div>${esc(c.headline)}</div>` : ''}<small>${esc(ME.program)}, ${esc(CONFIG.uni)}, ${esc(ME.year)}, GPA ${gpa().toFixed(2)}<br>${esc(ME.email)}${Object.values(c.links).filter(Boolean).map(l => `<br>${esc(l)}`).join('')}</small></div></header>
${c.about ? `<h2>ჩემ შესახებ</h2><p>${esc(c.about)}</p>` : ''}
<h2>უნარები</h2><div class="chips">${sk.map(s => `<span>${esc(s.name)} <span class="v">(დადასტურებული, ${s.grade})</span></span>`).join('')}${c.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div>
${c.langs.length ? `<h2>ენები</h2><ul>${c.langs.map(l => `<li>${esc(l.n)}: ${esc(l.lvl)}</li>`).join('')}</ul>` : ''}
${exp.length ? `<h2>გამოცდილება</h2><ul>${exp.map(e => `<li><b>${esc(e.role)}</b>, ${esc(e.org)}, ${esc(e.when)}${e.verified ? ' <span class="v">(დადასტურებული)</span>' : ''}${e.text ? `<br><small>${esc(e.text)}</small>` : ''}</li>`).join('')}</ul>` : ''}
<h2>აქტივობები</h2><ul>${S.clubs.filter(x => x.joined).map(x => `<li>${esc(x.name)}</li>`).join('')}<li>მოხალისეობა: ${S.vol} საათი</li></ul>
${S.recs.filter(r => r.status === 'approved').map(r => `<h2>რეკომენდაცია: ${esc(LECTURERS[r.lect].name)}</h2><p>${esc(r.text)}</p>`).join('')}
<p><small>„დადასტურებული“ ნიშნით მონიშნულს ადასტურებს ${esc(CONFIG.uni)}.</small></p></body></html>`;
  await saveFile(`CV-${ME.name.replace(/\s+/g, '-')}.html`, html);
}

Object.assign(SUB, { cv: vCV });
Object.assign(A, {
  cvSave: () => cvSave(),
  cvEdit: el => cvEditSheet(el.dataset.v),
  cvDelSkill: el => { S.cv.skills.splice(+el.dataset.i, 1); save(); render(); },
  cvDelLang: el => { S.cv.langs.splice(+el.dataset.i, 1); save(); render(); },
  cvDelExp: el => { S.cv.exp.splice(+el.dataset.i, 1); save(); render(); toast('წაიშალა'); },
  cvQuickSkill: el => { if (!S.cv.skills.includes(el.dataset.v)) S.cv.skills.push(el.dataset.v); save(); render(); cvEditSheet('skills'); },
  cvAboutAI: async () => {
    ui.busy.cvAbout = true; cvEditSheet('about');
    const r = await ask(`დაწერე სტუდენტის CV-ს „ჩემ შესახებ“ ნაწილი ქართულად, პირველ პირში, 3 წინადადებით, ტირეების გარეშე. მონაცემები: ${ME.program}, ${ME.year}, ${CONFIG.uni}, GPA ${gpa().toFixed(2)}, დადასტურებული უნარები: ${skills().map(s => s.name).join(', ')}, საკუთარი უნარები: ${S.cv.skills.join(', ') || 'არ არის'}, აქტივობები: ${S.clubs.filter(x => x.joined).map(x => x.name).join(', ')}, მოხალისეობა ${S.vol} საათი. მხოლოდ ტექსტი დააბრუნე.`, cvAboutFallback);
    ui.busy.cvAbout = false; cvEditSheet('about'); const ta = document.querySelector('#sheet textarea[name=v]'); if (ta) ta.value = r.text;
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
