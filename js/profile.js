/* Profile, notifications and settings. */
function vNotifs() {
  const item = n => `<button class="item" data-a="notif" data-id="${n.id}"><span class="lead${n.read ? ' read' : ''}"></span><span class="grow"><span class="t${n.read ? ' read' : ''}">${esc(n.text)}</span><small>${fmtTime(n.ts)}${new Date(n.ts).toDateString() === new Date().toDateString() ? '' : `, ${fmtDate(n.ts)}`}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  const today = S.notifs.filter(n => new Date(n.ts).toDateString() === new Date().toDateString()), older = S.notifs.filter(n => !today.includes(n));
  if (!S.notifs.length) return backBar('შეტყობინებები') + '<div class="card empty">ახალი არაფერია. ყველაფერი, რაც შენ გეხება, აქ გამოჩნდება.</div>';
  return backBar('შეტყობინებები') + `${unreadNotifs() ? '<button class="more-row" data-a="readAll">ყველას წაკითხულად მონიშვნა</button>' : ''}
  ${today.length ? `<h2>დღეს</h2><div class="list">${today.map(item).join('')}</div>` : ''}${older.length ? `<h2>ადრე</h2><div class="list">${older.map(item).join('')}</div>` : ''}
  ${group([cell('notifSettings', IC.bell, 'შეტყობინებების პარამეტრები', 'აირჩიე, რის შესახებ გინდა შეტყობინება')])}`;
}

/* ---------- Profile and settings ---------- */
function vProfile() {
  return `<div class="idcard"><div class="row between"><span class="id-uni">${esc(CONFIG.uni)}</span><span class="id-chip">აქტიური</span></div>
  <div class="row">${myAvatar('xl')}<span class="grow"><b class="id-name">${esc(ME.name)}</b><small>${esc(ME.program)}</small><small>${esc(ME.year)}, ID ${esc(ME.id)}</small></span></div>
  ${rotBox()}<small class="id-valid">მიადე სკანერს შესასვლელთან, ბიბლიოთეკაში, ღონისძიებებზე და პარტნიორ მაღაზიებში</small></div>
  ${walletRow()}
  <div class="card id-share"><div class="row between"><b>QR-ით გაზიარება</b><a class="link-btn sm" data-idlink href="${idTok.url || '#'}" target="_blank" rel="noopener">როგორ ჩანს</a></div><small>სკანირებისას ნებისმიერი ტელეფონი ნახავს სახელს, უნივერსიტეტს და სტატუსს. დანარჩენს შენ ირჩევ.</small><div class="sc-pick">${ID_SHARE.map(([k, l]) => `<button class="chip${S.idShare[k] ? ' on' : ''}" data-a="idShare" data-v="${k}" aria-pressed="${!!S.idShare[k]}">${l}</button>`).join('')}</div>${S.idShare.photo && !S.cv.photo ? '<button class="link-btn sm" data-a="open" data-v="cv">ფოტო ჯერ არ გაქვს. ატვირთე CV-ში</button>' : ''}</div>
  <div class="card"><div class="stat-row three"><div><small>GPA</small><div class="stat md">${gpa().toFixed(2)}</div></div><div><small>კრედიტი</small><div class="stat md">${credits()}</div></div><div><small>XP</small><div class="stat md">${num(S.xp)}</div></div></div></div>
  <h2>მიღწევები<span class="count ok">${BADGES.filter(badgeDone).length}</span></h2><div class="badges">${BADGES.map(badgeTile).join('')}</div>
  ${managerCard()}
  <h2>ანგარიში</h2>${group([cell('personal', IC.mentor, 'პირადი ინფორმაცია', S.contact.email), cell('talent', IC.career, 'პროფილი კომპანიებისთვის', S.talent.visible ? 'ხილულია' : 'დამალულია')])}
  <h2>პარამეტრები</h2>${group([cell('notifSettings', IC.bell, 'შეტყობინებები', `${Object.values(S.settings.notif).filter(Boolean).length} კატეგორია ჩართულია`), cell('privacy', IC.lock, 'კონფიდენციალურობა', 'ვინ რას ხედავს'), cell('security', IC.shield, 'უსაფრთხოება', S.settings.twofa ? 'ორსაფეხურიანი დაცვა ჩართულია' : 'ორსაფეხურიანი დაცვა გამორთულია'), ``, cell('calendar', IC.cal, 'კალენდრის სინქრონიზაცია', 'Google Calendar')])}
  <h2>დახმარება</h2>${group([cell('help', IC.chat, 'დახმარება და კითხვები', 'პასუხები და მენეჯერთან კავშირი'), cell('about', IC.campus, 'აპის შესახებ', `${CONFIG.app} 1.0`)])}
  <button class="btn line block" data-a="signOut">ანგარიშიდან გასვლა</button>`;
}
function vPersonal() {
  const rows = [['სახელი, გვარი', ME.name], ['სტუდენტის ID', ME.id], ['ფაკულტეტი', CONFIG.faculty], ['პროგრამა', ME.program], ['კურსი', ME.year], ['ჩარიცხვის წელი', '2023'], ['სტატუსი', 'აქტიური']];
  return backBar('პირადი ინფორმაცია') + `<div class="list">${rows.map(([k, v]) => `<div class="item"><span class="grow"><small>${k}</small><span class="t">${esc(v)}</span></span></div>`).join('')}</div>
  <p class="note">ეს მონაცემები უნივერსიტეტის სისტემიდან მოდის. შესაცვლელად მიწერე პირად მენეჯერს.</p>
  <h2>კონტაქტი</h2><form class="card" data-f="contact"><label for="pe">ელფოსტა</label><input id="pe" name="email" type="email" required value="${esc(S.contact.email)}"><label for="pp">ტელეფონი</label><input id="pp" name="phone" type="tel" required value="${esc(S.contact.phone)}"><button class="btn block">შენახვა</button></form>
  <h2>პირადი მენეჯერი</h2>${group([cell('chat', IC.chat, MANAGER.name, 'ჩვეულებრივ პასუხობს 10 წუთში')])}`;
}
function vNotifSettings() {
  const n = S.settings.notif, rows = [['changes', 'ცხრილის ცვლილებები', 'ოთახი, დრო, გაუქმებული ლექცია'], ['grades', 'ნიშნები და გამოცდები', 'ახალი შეფასება, გამოცდის თარიღი'], ['money', 'გადახდები და დაფინანსება', 'ვადები, სტიპენდიები, შემოსავალი'], ['events', 'ღონისძიებები და კლუბები', 'ახალი ღონისძიება, კლუბის კენჭისყრა'], ['career', 'კარიერა', 'მოწვევები, ვაკანსიები, გამოწვევები']];
  return backBar('შეტყობინებები') + `<div class="card">${rows.map(([k, t, sub]) => toggle('notifSet', n[k], `<b>${t}</b><small>${sub}</small>`, k)).join('')}</div>
  <div class="card">${toggle('quiet', S.settings.quiet, '<b>მშვიდი საათები</b><small>23:00-დან 08:00-მდე მხოლოდ სასწრაფო შეტყობინებები</small>')}</div>`;
}
function vPrivacy() {
  return backBar('კონფიდენციალურობა') + `<div class="card">${toggle('talentVis', S.talent.visible, '<b>პროფილი კომპანიებისთვის</b><small>ვერიფიცირებული უნარები და თავისუფალი საათები</small>')}${toggle('talentGpa', S.talent.showGpa, '<b>GPA-ს ჩვენება</b><small>კომპანიებისთვის და მენტორებისთვის</small>')}${toggle('fullName', S.settings.fullName, '<b>სრული სახელი ბლოგში</b><small>გამორთვისას ჩანს სახელი და გვარის პირველი ასო</small>')}</div>
  <h2>შენი მონაცემები</h2>${group([`<button class="cell" data-a="exportData"><span class="ic">${IC.doc}</span><span class="grow"><b>მონაცემების ჩამოტვირთვა</b><small>ყველაფერი, რაც აპში შენზე ინახება, ერთ ფაილად</small></span><span class="chev" aria-hidden="true">›</span></button>`, `<button class="cell" data-a="resetAsk"><span class="ic">${IC.x}</span><span class="grow"><b>ლოკალური მონაცემების გასუფთავება</b><small>ამ მოწყობილობაზე შენახული ასლი წაიშლება</small></span><span class="chev" aria-hidden="true">›</span></button>`])}`;
}
function vSecurity() {
  const devices = [['iPhone 15', 'ეს მოწყობილობა, თბილისი', true], ['MacBook Air, Chrome', 'თბილისი, 2 დღის წინ', false], ['iPad, Safari', 'ბათუმი, 3 კვირის წინ', false]].filter(d => !S.loggedOutDevices.includes(d[0]));
  return backBar('უსაფრთხოება') + `<div class="card">${toggle('twofa', S.settings.twofa, '<b>ორსაფეხურიანი დაცვა</b><small>შესვლისას კოდი მოვა SMS-ით</small>')}</div>
  <h2>აქტიური სესიები</h2><div class="list">${devices.map(([d, sub, cur]) => `<div class="item"><span class="grow"><span class="t">${esc(d)}</span><small>${esc(sub)}</small></span>${cur ? '<span class="pill ok">ახლა</span>' : `<button class="btn sm ghost" data-a="deviceOut" data-id="${esc(d)}">გასვლა</button>`}</div>`).join('')}</div>
  <p class="note">უცნობ მოწყობილობას თუ ხედავ, გამოდი მისგან და შეცვალე უნივერსიტეტის ანგარიშის პაროლი.</p>`;
}
const FAQ = [
  ['როგორ ავიღო ცნობა სამხედრო გადავადებისთვის?', 'სწავლა, საბუთები, ცნობა QR-კოდით. მიზნად აირჩიე სამხედრო აღრიცხვის სამსახური. ცნობა მზადაა რამდენიმე წამში და ნამდვილობა კოდით მოწმდება.'],
  ['რა მოხდება, თუ გამოცდაზე ვერ მივედი?', 'საპატიო მიზეზის შემთხვევაში ახალ განცხადებაში აირჩიე გამოცდის გადატანა და დაურთე დოკუმენტი. გადაწყვეტილებას პირადი მენეჯერი იღებს.'],
  ['როგორ ვხედავ, რამდენი გაცდენა დამრჩა?', 'საგნის გვერდზე, სწავლის ჩანართში. დასწრება QR-ით ავტომატურად აღირიცხება.'],
  ['როგორ მუშაობს Campus XP?', 'XP-ს იღებ ღონისძიებებზე, მოხალისეობით, დასწრებით და უმცროსი კურსელების დახმარებით. გადაცვალე ჯილდოებზე ან შესწირე კლუბს.'],
  ['ვინ ხედავს ჩემს ნიშნებს?', 'კომპანიები ხედავენ მხოლოდ ვერიფიცირებულ უნარებს, GPA-ს კი მხოლოდ მაშინ, თუ კონფიდენციალურობაში ჩართული გაქვს.']
];
function vHelp() {
  return backBar('დახმარება') + `<div class="list">${FAQ.map(([q, a]) => `<details class="item topic"><summary><span class="t">${esc(q)}</span></summary><p>${esc(a)}</p></details>`).join('')}</div>
  <h2>ვერ იპოვე პასუხი?</h2>${group([cell('ai', IC.ai, 'AI ასისტენტი', 'პასუხობს შენს მონაცემებსა და დებულებაზე, 24 საათი'), cell('chat', IC.chat, 'პირადი მენეჯერი', MANAGER.name)])}
  <h2>პრობლემის შეტყობინება</h2><form class="card" data-f="feedback"><label for="fb">რა მოხდა?</label><textarea id="fb" name="text" required placeholder="აღწერე, რა გააკეთე და რა მოხდა"></textarea><button class="btn block">გაგზავნა</button></form>`;
}
function vAbout() {
  return backBar('აპის შესახებ') + `<div class="card about"><span class="mk big" aria-hidden="true">კ</span><b>${esc(CONFIG.app)}</b><small>ვერსია 1.0, ${esc(CONFIG.uni)}</small><p class="muted">სტუდენტის ერთი აპი: სწავლა, საბუთები, ფინანსები, კარიერა და კამპუსი.</p></div>
  ${group(['მომსახურების პირობები', 'კონფიდენციალურობის პოლიტიკა', 'ღია კოდის ლიცენზიები'].map(t => `<button class="cell" data-a="docSheet" data-v="${t}"><span class="grow"><b>${t}</b></span><span class="chev" aria-hidden="true">›</span></button>`))}`;
}
function vSignedOut() {
  return `<div class="signin"><span class="mk big" aria-hidden="true">კ</span><h1>${esc(CONFIG.app)}</h1><p class="muted">სწავლა, საბუთები, ფინანსები და კარიერა ერთ აპში</p>
  <button class="btn block" data-a="signIn">შესვლა უნივერსიტეტის ანგარიშით</button><small>შესვლისას გამოიყენე ${esc(CONFIG.uniGen)} ელფოსტა</small></div>`;
}

Object.assign(SUB, { notifs: vNotifs, profile: vProfile, personal: vPersonal, notifSettings: vNotifSettings, privacy: vPrivacy, security: vSecurity, help: vHelp, about: vAbout });
Object.assign(A, {
  readAll: () => { S.notifs.forEach(n => { n.read = true; }); save(); render(); },
  notif: el => { const n = S.notifs.find(x => x.id === el.dataset.id); if (!n) return; n.read = true; save(); if (n.go) land(n.go, n.ref); else render(); },
  notifSet: el => { const k = el.dataset.id; S.settings.notif[k] = !S.settings.notif[k]; save(); render(); },
  quiet: () => { S.settings.quiet = !S.settings.quiet; save(); render(); },
  fullName: () => { S.settings.fullName = !S.settings.fullName; save(); render(); },
  twofa: () => { S.settings.twofa = !S.settings.twofa; save(); render(); toast(S.settings.twofa ? 'ორსაფეხურიანი დაცვა ჩაირთო' : 'ორსაფეხურიანი დაცვა გამოირთო'); },
  deviceOut: el => { S.loggedOutDevices.push(el.dataset.id); save(); render(); toast(`${el.dataset.id}: სესია დასრულდა`); },
  exportData: () => saveFile('kampusi-data.json', JSON.stringify(S, null, 2)),
  resetAsk: () => openSheet(`<h3>მონაცემების გასუფთავება</h3><p class="muted">ამ მოწყობილობაზე შენახული ასლი წაიშლება. უნივერსიტეტის სისტემაში ყველაფერი რჩება.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">გაუქმება</button><button class="btn" data-a="reset">გასუფთავება</button></div>`),
  docSheet: el => openSheet(`<h3>${esc(el.dataset.v)}</h3><p class="muted">სრული ტექსტი ხელმისაწვდომია უნივერსიტეტის ვებგვერდზე. აპი იყენებს მხოლოდ იმ მონაცემებს, რაც სწავლისთვის, საბუთებისთვის და შენ მიერ ჩართული სერვისებისთვის არის საჭირო.</p><button class="btn ghost block" data-a="closeSheet">დახურვა</button>`),
  signOut: () => openSheet(`<h3>გასვლა</h3><p class="muted">შემდეგ შესვლაზე უნივერსიტეტის ანგარიში დაგჭირდება.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">გაუქმება</button><button class="btn" data-a="signOutDo">გასვლა</button></div>`),
  signOutDo: () => { closeSheet(); ui.signedOut = true; ui.stack = []; render(); },
  signIn: () => { ui.signedOut = false; ui.tab = 'today'; render(); toast(`გამარჯობა, ${ME.first}`); },
});
Object.assign(F, {
  contact: f => { S.contact = { email: f.elements.email.value.trim(), phone: f.elements.phone.value.trim() }; save(); render(); toast('კონტაქტი განახლდა'); },
  feedback: f => { f.elements.text.value = ''; toast('მივიღეთ, მადლობა. პასუხს შეტყობინებებში მიიღებ.'); },
});
