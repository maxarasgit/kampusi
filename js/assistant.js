/* ---------- AI: university assistant ---------- */
function aiFallback(q) {
  const s = q.toLowerCase();
  if (/გადატან|ექიმ|ავად|ჯანმრთ/.test(s)) return { answer: 'გამოცდის გადატანა დასაშვებია საპატიო მიზეზით, დამადასტურებელი დოკუმენტით, გამოცდამდე ან გამოცდიდან 3 დღეში. გადაწყვეტილებას შენი პირადი მენეჯერი იღებს, ამიტომ საკითხს მას გადავცემ.', source: 'მუხლი 17', handoff: true };
  if (/ჩავიჭრ|აღდგენ|fx|ხელახლა|დამატებით/.test(s)) return { answer: 'თუ 41 ქულიდან 50 ქულამდე მიიღე (FX), უფასოდ გადიხარ დამატებით გამოცდას, შედეგების გამოქვეყნებიდან არანაკლებ 5 დღეში. თარიღი აპში გამოჩნდება. 40 ან ნაკლები ქულით (F) საგანი მომდევნო სემესტრში ხელახლა უნდა გაიარო: 50 ₾ კრედიტზე, ანუ 6-კრედიტიანი საგანი 300 ₾ ღირს.', source: 'მუხლები 12, 14, 15', handoff: false };
  if (/შვებულ|შეჩერ/.test(s)) return { answer: 'სტატუსის შეჩერება (აკადემიური შვებულება) შესაძლებელია 2 წლამდე. განცხადება შეიტანე სემესტრის დაწყებამდე ან დაწყებიდან 2 კვირაში. განცხადება ოფისის განყოფილებაშია.', source: 'მუხლი 20', handoff: false };
  if (/გაცდენ|დასწრებ/.test(s)) return { answer: 'თუ საათების 30%-ზე მეტს გააცდენ, დასკვნით გამოცდაზე არ დაიშვები. შენი გაცდენები ჩანს თითოეული საგნის გვერდზე.', source: 'მუხლი 18', handoff: false };
  if (/საფას|გადახდ|შენატან/.test(s)) return { answer: 'წლიური საფასური 4,500 ₾-ია, 4 თანაბარ შენატანად. დავალიანებით საგნებზე ვერ დარეგისტრირდები. გადახდა შეგიძლია ოფისის განყოფილებიდან.', source: 'მუხლი 24', handoff: false };
  if (/ცნობ|ტრანსკრ/.test(s)) return { answer: 'ცნობა და ნიშნების ამონაწერი გაიცემა ელექტრონულად, QR-კოდით და უფასოდ. მიიღებ ოფისის განყოფილებიდან.', source: 'მუხლი 22', handoff: false };
  return { answer: 'ამ კითხვაზე ზუსტი პასუხი დებულებაში ვერ ვიპოვე. სჯობს, შენმა მენეჯერმა გიპასუხოს, ამიტომ საკითხს მას გადავცემ.', source: '', handoff: true };
}

/* ---------- AI assistant: understands a request, proposes an action, acts after confirmation ---------- */
const COURSE_KEYS = [['CS301', /ბაზ|sql|მონაცემთა/i], ['CS305', /ვებ|web|react|javascript/i], ['CS320', /ხელოვნ|ინტელექტ|მანქანურ|\bai\b/i], ['ENG202', /ინგლის|english/i]];
const EVENT_KEYS = [['e8', /კონცერტ/], ['e2', /data|ჰაკათონ|მონაცემებით/i], ['e6', /fintech|ფინტექ/i], ['e5', /კარიერის დღ/], ['e1', /ფესტივალ/], ['e9', /კონფერენც/], ['e4', /კალათბურთ|ლიგა/], ['e7', /დებატ/], ['e3', /მოხალის|წიგნ/]];
const PURPOSE_KEYS = [[0, /სამხედრო|ჯარ|გადავადებ/], [1, /ბანკ/], [2, /ვიზ|საელჩო/], [3, /დამსაქმ|სამსახურ/], [4, /სოციალ/]];
const findCourse = q => COURSE_KEYS.find(([, r]) => r.test(q))?.[0];
const findEvent = q => { const k = EVENT_KEYS.find(([, r]) => r.test(q)); return k ? S.events.find(e => e.id === k[0]) : null; };
function dayOffset(q) {
  if (/ზეგ/.test(q)) return 2; if (/ხვალ/.test(q)) return 1; if (/დღეს/.test(q)) return 0;
  const i = WD.findIndex((w, k) => k > 0 && q.includes(w.slice(0, 4)));
  return i > 0 ? (i - new Date().getDay() + 7) % 7 : null;
}
const AI_START = ['ცნობა სამხედროსთვის', 'ხვალ რა ლექციები მაქვს?', 'რამდენი გაცდენა მაქვს?', 'დამარეგისტრირე კონცერტზე', 'ჩამწერე კონსულტაციაზე ბაზებში', 'რა სტიპენდია შემიძლია?'];

/* each intent returns a reply: text, optional list, optional action card, follow-up chips */
const INTENTS = [
  [/გამარჯობ|სალამ|^hi\b|hello/i, () => ({ text: `გამარჯობა, ${ME.first}. შემიძლია შენი სახელით საქმეები მოვაგვარო: ცნობის შეკვეთა, კონსულტაციაზე ჩაწერა, ბილეთი, გადახდა. ან უბრალოდ მკითხე ცხრილზე, ნიშნებზე და დებულებაზე.`, chips: AI_START.slice(0, 4) })],
  [/მადლობ/, () => ({ text: 'სიამოვნებით. სხვა რამეში თუ დაგჭირდები, აქ ვარ.', chips: ['ხვალ რა ლექციები მაქვს?', 'რამდენი XP მაქვს?'] })],
  [/ცნობ|ტრანსკრიპ|ამონაწერ/, q => {
    const p = PURPOSE_KEYS.find(([, r]) => r.test(q)), type = /ტრანსკრიპ|ამონაწერ|ნიშნ/.test(q) ? CERT_TYPES[1] : /ჩარიცხვ/.test(q) ? CERT_TYPES[2] : CERT_TYPES[0], lang = /ინგლის|english/i.test(q) ? 'ინგლისური' : 'ქართული';
    if (!p) return { text: `${type.name} რისთვის გჭირდება? მიზნის მიხედვით ცნობაში სწორ ფორმულირებას ჩავწერ.`, chips: ['სამხედრო აღრიცხვისთვის', 'ბანკისთვის', 'საელჩოსთვის, ვიზისთვის', 'დამსაქმებლისთვის'].map(x => `${type.id === 'grades' ? 'ტრანსკრიპტი' : 'ცნობა'} ${x}`) };
    return { text: 'მოვამზადე შეკვეთა. გადახედე და დაადასტურე, ცნობა რამდენიმე წამში მზად იქნება.', card: { kind: 'cert', title: type.name, rows: [['მიზანი', PURPOSES[p[0]]], ['ენა', lang], ['ფასი', 'უფასო'], ['ნამდვილობა', 'QR-კოდით მოწმდება']], confirm: 'შეკვეთა', params: { type: type.id, purpose: PURPOSES[p[0]], lang } } };
  }],
  [/კონსულტაც/, q => {
    const c = findCourse(q);
    if (!c) return { text: 'რომელ საგანში გინდა კონსულტაცია?', chips: Object.entries(COURSES).filter(([, x]) => x.current).map(([, x]) => `კონსულტაცია: ${x.name}`) };
    if (S.consults[c]) return { text: `${COURSES[c].name}-ში უკვე ჩაწერილი ხარ: ${COURSES[c].consult}.`, chips: ['კალენდრის ნახვა'] };
    return { text: `${LECTURERS[COURSES[c].lect].name} კონსულტაციას ატარებს ${COURSES[c].consult.split(',')[0]}-ს. ჩაგწერო?`, card: { kind: 'consult', title: `კონსულტაცია: ${COURSES[c].name}`, rows: [['ლექტორი', LECTURERS[COURSES[c].lect].name], ['დრო და ადგილი', COURSES[c].consult]], confirm: 'ჩაწერა', params: { c } } };
  }],
  [/დამარეგისტრირ|ჩამწერე|ბილეთ|წავალ|მოვდივარ/, q => {
    const e = findEvent(q);
    if (!e) return { text: 'რომელ ღონისძიებაზე? ეს ყველაზე ახლოსაა:', list: S.events.filter(x => !x.done).sort((a, b) => a.ts - b.ts).slice(0, 4).map(x => ({ t: x.title, sub: `${fmtDate(x.ts)}, ${fmtTime(x.ts)}${x.price ? `, ${gel(x.price)}` : ''}`, v: 'events' })), chips: ['დამარეგისტრირე კონცერტზე', 'დამარეგისტრირე ჰაკათონზე'] };
    if (S.tickets.some(t => t.ev === e.id) || (!e.price && e.rsvp)) return { text: `„${e.title}“-ზე უკვე ჩაწერილი ხარ.`, chips: ['კალენდრის ნახვა'] };
    return e.price
      ? { text: `„${e.title}“ ფასიანია. ბილეთს შენი ბარათით შევიძენ.`, card: { kind: 'ticket', title: e.title, rows: [['როდის', `${WD[new Date(e.ts).getDay()]}, ${fmtDate(e.ts)}, ${fmtTime(e.ts)}`], ['სად', e.place], ['ფასი', gel(e.price)], ['გადახდა', 'Visa, ბოლო ციფრები 4417']], confirm: `ყიდვა, ${gel(e.price)}`, params: { ev: e.id } } }
      : { text: `„${e.title}“ უფასოა. ჩაგწერო?`, card: { kind: 'rsvp', title: e.title, rows: [['როდის', `${WD[new Date(e.ts).getDay()]}, ${fmtDate(e.ts)}, ${fmtTime(e.ts)}`], ['სად', e.place], ['ჯილდო', `+${e.xp} XP`]], confirm: 'ჩაწერა', params: { ev: e.id } } };
  }],
  [/ღონისძიებ|რა ხდება|სად წავიდე/, () => ({ text: 'უახლოესი ღონისძიებები ყველა უნივერსიტეტიდან:', list: S.events.filter(x => !x.done).sort((a, b) => a.ts - b.ts).slice(0, 5).map(x => ({ t: x.title, sub: `${UNIS[x.uni]}, ${fmtDate(x.ts)}${x.price ? `, ${gel(x.price)}` : `, +${x.xp} XP`}`, v: 'events' })), chips: ['დამარეგისტრირე კონცერტზე', 'დამარეგისტრირე ჰაკათონზე'] })],
  [/გადატან|ავად|ექიმ|ვერ მივედი/, q => {
    const c = findCourse(q) || 'CS301', ex = S.exams.find(e => e.c === c);
    return { text: `საპატიო მიზეზით გამოცდის გადატანა შეიძლება, თუ დამადასტურებელ დოკუმენტს გამოცდამდე ან გამოცდიდან 3 დღეში წარადგენ. გადაწყვეტილებას ${MANAGER.first} იღებს. განცხადებას მე შევავსებ, ექიმის ცნობის ფოტოს კი მენეჯერთან ჩატში დაურთავ.`, source: 'მუხლი 17', card: { kind: 'app', title: 'განცხადება: გამოცდის გადატანა', rows: [['საგანი', COURSES[c].name], ['გამოცდა', ex ? `${fmtDate(ex.ts)}, ${fmtTime(ex.ts)}` : 'არ არის დანიშნული'], ['მიზეზი', 'ჯანმრთელობა, დოკუმენტით'], ['ადრესატი', MANAGER.name]], confirm: 'გაგზავნა', params: { c } } };
  }],
  [/გამოცდ/, q => {
    if (/ჩავიჭრ|აღდგენ|fx/i.test(q)) return null;
    const c = findCourse(q), list = S.exams.filter(e => !c || e.c === c);
    return { text: c ? `${COURSES[c].name}: ${list[0].kind} გამოცდა ${left(list[0].ts)}.` : `${list.length} გამოცდა გაქვს. პირველი ${left(list[0].ts)}:`, list: list.map(e => ({ t: COURSES[e.c].name, sub: `${e.kind}, ${WD[new Date(e.ts).getDay()]}, ${fmtDate(e.ts)}, ${fmtTime(e.ts)}, ${e.room}`, v: 'course', id: e.c })), chips: ['გამიკეთე მზადების გეგმა', 'რამდენი გაცდენა მაქვს?'] };
  }],
  [/გეგმ|მოვემზადო|მზადებ|რეპეტიტორი/, q => {
    const c = findCourse(q) || S.exams[0].c, plan = studyPlan(c).slice(0, 4);
    return { text: `${COURSES[c].name}: გამოცდამდე ${daysLeft(S.exams.find(e => e.c === c).ts)} დღეა. სუსტ თემებს წინ ვაყენებ, ასე დაიწყე:`, list: plan.map(p => ({ t: p.t, sub: `${WD[new Date(p.ts).getDay()]}, ${p.mins} წთ${p.weak ? ', სუსტი თემა' : ''}`, v: 'tutor', id: c })), chips: [`სავარჯიშო ტესტი: ${COURSES[c].name}`] };
  }],
  [/ტესტ|ბარათებ|ვისწავლო/, q => { const c = findCourse(q) || 'CS301'; return { text: `გავხსნი AI რეპეტიტორს: ${COURSES[c].name}. ბარათები, ტესტი და გეგმა ლექტორის მასალიდანაა.`, list: [{ t: 'AI რეპეტიტორი', sub: `მზადყოფნა ${readiness(c)}%`, v: 'tutor', id: c }] }; }],
  [/კალენდ|კვირის ცხრილ/, () => ({ text: 'კალენდარში ყველაფერი ერთადაა: ლექციები, გამოცდები, ღონისძიებები, გასაუბრებები და ვადები.', list: [{ t: 'კალენდარი', sub: 'დღე, კვირა, თვე', v: 'calendar' }] })],
  [/ცხრილ|ლექცი|რა მაქვს|სად მაქვს|ოთახ/, q => {
    const off = dayOffset(q) ?? 0, d = new Date(at(off)), list = slotsOn(d.getDay()), name = off === 0 ? 'დღეს' : off === 1 ? 'ხვალ' : WD[d.getDay()];
    if (!list.length) return { text: `${name} ლექციები არ გაქვს.`, chips: ['მთელი კვირის ცხრილი'] };
    const ch = list.filter(s => S.changes[s.id]);
    return { text: `${name} ${list.length} ლექცია გაქვს${ch.length ? `. ყურადღება: ${COURSES[ch[0].c].name} ${roomOf(ch[0])}-ში გადავიდა` : ''}.`, list: list.map(s => ({ t: `${s.start}, ${COURSES[s.c].name}`, sub: `${s.type}, ოთახი ${roomOf(s)}, ${dur(s.start, s.end)}`, v: 'course', id: s.c })), chips: [off === 0 ? 'ხვალ რა ლექციები მაქვს?' : 'დღეს რა მაქვს?', 'მთელი კვირის ცხრილი'] };
  }],
  [/გაცდენ|დასწრებ/, q => {
    const c = findCourse(q), rows = Object.entries(COURSES).filter(([k, x]) => x.current && (!c || k === c)).map(([k, x]) => ({ t: x.name, sub: `${S.absences[k] || 0} გაცდენა, დაგრჩა ${9 - (S.absences[k] || 0)}`, v: 'course', id: k }));
    const worst = Object.entries(S.absences).sort((a, b) => b[1] - a[1])[0];
    return { text: c ? `${COURSES[c].name}: ${S.absences[c]} გაცდენა გაქვს 9-დან. ${9 - S.absences[c]}-ის შემდეგ დასკვნით გამოცდაზე აღარ დაგიშვებენ.` : `ყველაზე მეტი გაცდენა ${COURSES[worst[0]].name}-ში გაქვს (${worst[1]}). დასწრების სერია ${S.streak.count} ლექციაა.`, source: 'მუხლი 18', list: rows };
  }],
  [/როგორ ავწიო/, () => ({ text: `ყველაზე სწრაფად ${COURSES[S.exams[0].c].name}-ის გამოცდა გიშველის. მზადყოფნა ${readiness(S.exams[0].c)}%-ია, სუსტი თემები გეგმაში წინ დავაყენე.`, list: [{ t: 'AI რეპეტიტორი', sub: COURSES[S.exams[0].c].name, v: 'tutor', id: S.exams[0].c }] })],
  [/gpa|ნიშნ|ქულ|შეფასებ|სტიპენდიამდე/i, () => {
    const g = gpa();
    return { text: `GPA ${g.toFixed(2)} გაქვს. ${g < 3.5 ? `სტიპენდიისთვის 3.5 გჭირდება. თუ ამ სემესტრის 4 საგანს A-ზე ჩააბარებ, GPA გახდება ${((g * 24 + 96) / 48).toFixed(2)}.` : 'სტიპენდიის ზღვარს აკმაყოფილებ.'} შუალედურები:`, list: Object.entries(S.midterms).map(([k, p]) => ({ t: COURSES[k].name, sub: `${p}/30`, v: 'course', id: k })), chips: ['გამიკეთე მზადების გეგმა', 'რა სტიპენდია შემიძლია?'] };
  }],
  [/გადასახდ|საფასურ|გადავიხად|შენატან|დავალიან/, () => {
    const p = S.pay.find(x => !x.paid);
    if (!p) return { text: 'დავალიანება არ გაქვს. შემდეგი შენატანის ვადამდე შეგახსენებ.' };
    return { text: `${p.label} ${gel(p.amount)}-ია, ვადა ${left(p.due)}. გადავიხადო შენი შენახული ბარათით?`, card: { kind: 'pay', title: p.label, rows: [['თანხა', gel(p.amount)], ['ვადა', fmtDate(p.due)], ['ბარათი', 'Visa, ბოლო ციფრები 4417']], confirm: `გადახდა, ${gel(p.amount)}`, params: { id: p.id } }, chips: ['მშობელს გადავახდევინებ ბმულით'] };
  }],
  [/მშობელ/, () => ({ text: 'მშობელს გაუგზავნე ბმული, საიდანაც ნებისმიერი ქვეყნიდან გადაიხდის ბარათით:', list: [{ t: 'სწავლის საფასური', sub: 'ბმულის კოპირება', v: 'pay' }] })],
  [/გაცვლ|სექცი/, () => {
    if (S.swaps.some(w => w.mine && w.status !== 'done')) return { text: 'გაცვლის მოთხოვნა უკვე გაქვს. სტატუსს აქ ნახავ:', list: [{ t: 'ჯგუფის გაცვლა', sub: COURSES.CS320.name, v: 'swap' }] };
    const cur = S.sec.CS320, want = cur === 'A' ? 'B' : 'A';
    return { text: `${COURSES.CS320.name}-ში ახლა ${SECTIONS.CS320[cur]}-ზე ხარ. ${SECTIONS.CS320[want]}-ზე გადასასვლელად 1 სტუდენტი ეძებს საპირისპირო გაცვლას.`, card: { kind: 'swap', title: 'ჯგუფის გაცვლა', rows: [['ახლა', SECTIONS.CS320[cur]], ['გინდა', SECTIONS.CS320[want]], ['ფასი', 'უფასო']], confirm: 'მოთხოვნის გამოქვეყნება', params: {} } };
  }],
  [/დავაგროვო/, () => ({ text: 'XP-ს ასე იღებ:', list: XP_WAYS.map(([t, x]) => ({ t, sub: x, v: 'rewards' })) })],
  [/xp|ჯილდო|ვაუჩერ/i, () => ({ text: `${num(S.xp)} XP გაქვს. ახლავე შეგიძლია აიღო:`, list: REWARDS.filter(r => r.xp <= S.xp).map(r => ({ t: r.title, sub: `${r.by}, ${num(r.xp)} XP`, v: 'rewards' })), chips: ['როგორ დავაგროვო XP?'] })],
  [/სტიპენდ|გრანტ|დაფინანს|სესხ/, () => { const ok = FUNDS.filter(f => eligible(f.rules)); return { text: `შენი მონაცემებით ${ok.length} დაფინანსებას აკმაყოფილებ:`, list: ok.map(f => ({ t: f.name, sub: `${f.amount}${f.deadline ? `, ვადა ${left(f.deadline)}` : ''}`, v: 'fund', id: f.id })), chips: ['როგორ ავწიო GPA?'] }; }],
  [/სამსახურ|სამუშაო|ვიმუშავ|გამოვიმუშავ|შემოსავალ|ფული/, () => ({ text: `უნივერსიტეტში ${GIGS.filter(g => freeFor(g.slots)).length} სამუშაო ერგება შენს ცხრილს:`, list: GIGS.filter(g => freeFor(g.slots)).map(g => ({ t: g.title, sub: `${g.dept}, ${g.rate} ₾ საათში`, v: 'gig', id: g.id })), chips: ['რეპეტიტორად ჩამრთე'] })],
  [/რეპეტიტორ/, () => S.tutoring.on ? { text: 'რეპეტიტორობა უკვე ჩართულია.', list: [{ t: 'რეპეტიტორობის პროგრამა', sub: `${S.tutoring.requests.length} მოთხოვნა`, v: 'tutoring' }] } : { text: `A მიიღე ${tutorCourses().map(c => COURSES[c].name).join(' და ')}-ში, ამიტომ უმცროსებს შეგიძლია ასწავლო.`, card: { kind: 'tutor', title: 'რეპეტიტორობის პროგრამა', rows: [['ანაზღაურება', `${TUTOR_RATE} ₾ საათში`], ['საგნები', tutorCourses().map(c => COURSES[c].name).join(', ')], ['საათები', 'მხოლოდ თავისუფალი']], confirm: 'ჩართვა', params: {} } }],
  [/ერაზმუს|erasmus|საზღვარგარეთ|daad|გაცვლით/i, () => ({ text: `შენი GPA-თი (${gpa().toFixed(2)}) და B2 ინგლისურით ეს პროგრამები გეკუთვნის:`, list: ABROAD.filter(a => eligible(a.req)).map(a => ({ t: a.name, sub: `${a.when}${a.deadline ? `, ვადა ${left(a.deadline)}` : ''}`, v: 'abroadItem', id: a.id })) })],
  [/სადილ|საჭმელ|მენიუ|სასადილო|ხაჭაპურ|ლობიან|ყავა/, () => ({ text: `სასადილოში დღეს: ${MENU.filter(m => m.hot).map(m => m.name).join(', ')}. შეუკვეთე აქედან და რიგში აღარ დადგები.`, list: [{ t: 'სასადილო', sub: 'მენიუ და შეკვეთა', v: 'canteen' }] })],
  [/საბუთ|დოკუმენტ|გავაზიარ/, () => ({ text: `საფულეში ${walletDocs().length} დოკუმენტი გაქვს. თითოეულს ვადიანი ბმულით გააზიარებ, მიმღები ნახავს, რომ ნამდვილია.`, list: [{ t: 'დოკუმენტების საფულე', sub: 'ცნობები, CV, ბილეთები, ვაუჩერები', v: 'wallet' }] })]
];
function aiReply(q) {
  for (const [re, fn] of INTENTS) if (re.test(q)) { const r = fn(q); if (r) return r; }
  const f = aiFallback(q);
  return { text: f.answer, source: f.source, handoff: f.handoff, chips: f.handoff ? [] : ['რამდენი გაცდენა მაქვს?'] };
}

/* the relay gets a compact snapshot of the student's own data with each question; the model's answers rest on it.
   The clock is given to the hour and the next lecture by itself, so the question reads the same all hour and the relay's cached answers match. */
const assistantContext = () => {
  const now = Date.now(), current = Object.keys(COURSES).filter(k => COURSES[k].current), next = nextClass();
  return [
    `დღეს: ${WD[new Date(now).getDay()]}, ${fmtDate(now)}, ${String(new Date(now).getHours()).padStart(2, '0')}:00`,
    `შემდეგი ლექცია: ${next ? `${WD[next.day]}, ${next.s.start} ${COURSES[next.s.c].name} (${next.s.type}, ოთახი ${roomOf(next.s)})` : 'არ არის'}`,
    `სტუდენტი: ${ME.name}, ${ME.program}, ${ME.year}, GPA ${gpa().toFixed(2)}, ${credits()} კრედიტი, ${num(S.xp)} XP. მენეჯერი: ${MANAGER.name}`,
    `ცხრილი: ${[1, 2, 3, 4, 5].map(d => `${WD[d]} ${slotsOn(d).map(s => `${s.start} ${COURSES[s.c].name} (${s.type}, ოთახი ${roomOf(s)})`).join(', ') || 'ლექცია არ არის'}`).join('. ')}`,
    `ნიშნები: ${gradeList().map(x => `${COURSES[x.c].name} ${x.p} (${x.l})`).join(', ')}`,
    `შუალედურები 30-დან: ${current.map(k => `${COURSES[k].name} ${S.midterms[k]}`).join(', ')}`,
    `გაცდენები 9-დან: ${current.map(k => `${COURSES[k].name} ${S.absences[k] || 0}`).join(', ')}`,
    `გამოცდები: ${S.exams.map(e => `${COURSES[e.c].name}, ${e.kind}, ${fmtDate(e.ts)} ${fmtTime(e.ts)}, ${e.room}`).join('; ')}`,
    `გადასახდელი: ${S.pay.filter(p => !p.paid).map(p => `${p.label} ${gel(p.amount)}, ვადა ${fmtDate(p.due)}`).join('; ') || 'დავალიანება არ არის'}`,
    `დაფინანსება და პროგრამები ვადით: ${[...FUNDS.map(f => [f.name, f.deadline, eligible(f.rules)]), ...ABROAD.map(a => [a.name, a.deadline, eligible(a.req)])].filter(x => x[1]).map(([n, d, ok]) => `${n}, ვადა ${fmtDate(d)}, ${ok ? 'აკმაყოფილებს' : 'არ აკმაყოფილებს'}`).join('; ')}`,
    `ღონისძიებები: ${S.events.filter(e => !e.done).sort((a, b) => a.ts - b.ts).slice(0, 4).map(e => `${e.title}, ${fmtDate(e.ts)}, ${e.price ? gel(e.price) : 'უფასო'}`).join('; ')}`,
    `აპის სერვისები: ${Object.values(SVC).map(v => v[1]).join(', ')}`
  ].join('\n');
};
const assistantInput = (q, chat) => `მონაცემები:\n${assistantContext()}\n\n${REGULATIONS}\n\nწინა შეტყობინებები:\n${chat.slice(-7, -1).map(m => `${m.from === 'me' ? 'სტუდენტი' : 'ასისტენტი'}: ${m.text.slice(0, 300)}`).join('\n') || 'არ არის'}\n\nსტუდენტის კითხვა: ${q}`;

/* replies appear the way a person types; a reply still arriving from the relay keeps growing while the typer follows it */
let streamTimer = null;
function streamLast(open = false) {
  const i = S.ai.length - 1; ui.stream = { i, n: 0, open }; render();
  clearInterval(streamTimer);
  streamTimer = setInterval(() => {
    const st = ui.stream, m = st && S.ai[st.i];
    if (!m) { clearInterval(streamTimer); return; }
    const el = document.querySelector('[data-stream]');
    st.n = Math.min(m.text.length, st.n + 3);
    if (el) el.textContent = m.text.slice(0, st.n);
    if (st.n >= m.text.length && !st.open) { clearInterval(streamTimer); ui.stream = null; render(); }
  }, 16);
}
/* the relay answers first; any failure quietly gives the local reply. Actions with a card always stay local, so only a tap confirms them. */
async function askAI(q) {
  q = q.trim(); if (!q || ui.busy.ai) return;
  const chat = S.ai, local = aiReply(q), pause = new Promise(r => setTimeout(r, 650 + Math.min(900, q.length * 12)));
  chat.push({ from: 'me', text: q }); ui.busy.ai = true; save(); render();
  if (local.card) {
    await pause;
    if (S.ai !== chat) return;
    chat.push({ from: 'ai', q, ...local, card: { ...local.card, state: 'pending' } }); ui.busy.ai = false; save(); streamLast(); return;
  }
  /* the first words wait out the thinking pause, so the relay and the local path look the same */
  let m = null, text = '', waited = false, offline = false;
  const show = () => {
    if (S.ai !== chat || !waited || !text) return;
    if (m) { m.text = text; return; }
    m = { from: 'ai', q, text, source: local.source, list: local.list, chips: local.chips, link: local.link };
    chat.push(m); ui.busy.ai = false; save(); streamLast(true);
  };
  pause.then(() => { waited = true; show(); });
  const final = await ai('assistant', assistantInput(q, chat), () => { offline = true; if (m && ui.stream?.i === chat.indexOf(m)) ui.stream.n = 0; return local.text; }, t => { text = t.trimStart(); show(); });
  await pause;
  if (S.ai !== chat) return;
  m.text = final; m.handoff = offline ? local.handoff : /მენეჯერ/.test(final);
  if (ui.stream?.i === chat.indexOf(m)) ui.stream.open = false;
  save();
}
function aiDo(i, ok) {
  const m = S.ai[i], c = m?.card; if (!c || c.state !== 'pending') return;
  if (!ok) { c.state = 'cancelled'; S.ai.push({ from: 'ai', text: 'გაუქმდა. სხვა რამით დაგეხმარო?', chips: AI_START.slice(0, 3) }); save(); streamLast(); return; }
  const p = c.params; let done;
  if (c.kind === 'cert') {
    const type = CERT_TYPES.find(t => t.id === p.type), cert = { id: uid(), type: type.id, typeName: type.name, purpose: p.purpose, lang: p.lang, code: `${CONFIG.uniShort}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`, ts: Date.now(), status: 'processing' };
    S.certs.unshift(cert); certToken(cert); later(2200, () => { cert.status = 'ready'; notify(`${cert.typeName} მზადაა`, 'cert', cert.id); celebrate(); });
    done = { text: `შევუკვეთე. ${type.name} 2 წამში მზად იქნება, მზადობისას შეგატყობინებ. ნომერი ${cert.code}.`, link: { t: 'ცნობის გახსნა', v: 'cert', id: cert.id } };
  } else if (c.kind === 'consult') {
    S.consults[p.c] = true; done = { text: `ჩაგწერე: ${COURSES[p.c].consult}. კალენდარშიც დაგიმატე და დღით ადრე შეგახსენებ.`, link: { t: 'კალენდარი', v: 'calendar' } };
  } else if (c.kind === 'ticket') {
    const e = S.events.find(x => x.id === p.ev), t = { id: uid(), ev: e.id, code: `TK-${Math.floor(100000 + Math.random() * 900000)}`, xp: 0, paid: e.price };
    S.tickets.unshift(t); e.rsvp = true; done = { text: `ბილეთი შევიძინე, ${gel(e.price)}. შესასვლელთან QR-კოდი აჩვენე.`, link: { t: 'ბილეთის ნახვა', v: 'ticket', id: t.id } };
  } else if (c.kind === 'rsvp') {
    const e = S.events.find(x => x.id === p.ev); e.rsvp = true; done = { text: `ჩაგწერე. დასწრებისას +${e.xp} XP დაგერიცხება.`, link: { t: 'ღონისძიებები', v: 'events' } };
  } else if (c.kind === 'pay') {
    const pay = S.pay.find(x => x.id === p.id); pay.paid = true; done = { text: `${pay.label} გადახდილია, ${gel(pay.amount)}. ქვითარი ${S.contact.email}-ზე გამოგიგზავნე.`, link: { t: 'გადახდები', v: 'pay' } };
  } else if (c.kind === 'swap') {
    A.swapPost(); done = { text: 'მოთხოვნა გამოვაქვეყნე. წყვილის პოვნისთანავე დაგიდასტურებინებ.', link: { t: 'გაცვლის სტატუსი', v: 'swap' } };
  } else if (c.kind === 'app') {
    const a = { id: uid(), type: 'გამოცდის გადატანა', course: p.c, text: 'ჯანმრთელობის მდგომარეობის გამო ვითხოვ გამოცდის გადატანას. ექიმის ცნობას მენეჯერთან ჩატში დავურთავ.', file: '', ts: Date.now(), status: 'sent' };
    S.apps.unshift(a); later(2500, () => { a.status = 'review'; notify(`„${a.type}“ განხილვაშია`, 'app', a.id); });
    done = { text: `განცხადება ${MANAGER.first}ს გავუგზავნე. ექიმის ცნობის ფოტო ჩატში დაურთე და გადაწყვეტილებას დღესვე მიიღებ.`, link: { t: 'მენეჯერთან ჩატი', v: 'chat' } };
  } else if (c.kind === 'tutor') {
    A.tutorToggle(); done = { text: 'ჩაგრთე. უმცროსი კურსელები ახლა გხედავენ, პირველ მოთხოვნას აქვე გაჩვენებ.', link: { t: 'რეპეტიტორობა', v: 'tutoring' } };
  }
  c.state = 'done'; buzz();
  S.ai.push({ from: 'ai', text: done.text, link: done.link }); save(); streamLast();
}
function handoff(i) {
  const m = S.ai[i]; if (!m) return;
  myThread().msgs.push({ from: 'student', text: m.q || 'მჭირდება დახმარება', ts: Date.now(), viaAI: true });
  m.handoff = false; S.ai.push({ from: 'ai', text: `გადავეცი ${MANAGER.first}ს. ჩვეულებრივ 10 წუთში პასუხობს.`, link: { t: 'ჩატის გახსნა', v: 'chat' } });
  save(); streamLast(); autoManagerReply();
}
function aiCard(c, i) {
  return `<div class="ai-card${c.state !== 'pending' ? ` ${c.state}` : ''}"><div class="row between"><b>${esc(c.title)}</b>${c.state === 'done' ? '<span class="pill ok">შესრულდა</span>' : c.state === 'cancelled' ? '<span class="pill">გაუქმდა</span>' : '<span class="pill blue">დასადასტურებელი</span>'}</div>
  <dl class="kv">${c.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  ${c.state === 'pending' ? `<div class="grid2"><button class="btn ghost sm" data-a="aiDo" data-i="${i}" data-v="0">გაუქმება</button><button class="btn sm" data-a="aiDo" data-i="${i}" data-v="1">${esc(c.confirm)}</button></div>` : ''}</div>`;
}
function vAI() {
  const msgs = S.ai, last = msgs.at(-1), streaming = ui.stream;
  const body = msgs.map((m, i) => {
    if (m.from === 'me') return `<div class="bub me">${nl(m.text)}</div>`;
    if (streaming && streaming.i === i) return `<div class="bub them ai-bub"><span data-stream>${esc(m.text.slice(0, streaming.n))}</span></div>`;
    return `<div class="bub them ai-bub">${nl(m.text)}${m.source ? `<small>წყარო: დებულება, ${esc(m.source)}</small>` : ''}
    ${m.list ? `<div class="ai-list">${m.list.map(x => `<button class="ai-row" data-a="open" data-v="${x.v}"${x.id ? ` data-id="${x.id}"` : ''}><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>` : ''}
    ${m.card ? aiCard(m.card, i) : ''}${m.link ? `<button class="btn sm ghost ai-link" data-a="open" data-v="${m.link.v}"${m.link.id ? ` data-id="${m.link.id}"` : ''}>${esc(m.link.t)}</button>` : ''}
    ${m.handoff ? `<button class="btn sm ai-link" data-a="handoff" data-i="${i}">მენეჯერისთვის გადაცემა</button>` : ''}</div>`;
  }).join('');
  const chips = !streaming && !ui.busy.ai && last?.from === 'ai' && last.chips?.length ? `<div class="chip-row">${last.chips.map(c => `<button class="chip" data-a="aiAsk" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
  return `${msgs.length ? `<button class="more-row" data-a="aiClear">ახალი საუბარი</button>` : `<div class="intro"><span class="intro-ic">${IC.ai}</span><h3>რით დაგეხმარო, ${esc(ME.first)}?</h3><p class="muted">შენი სახელით მოვაგვარებ საქმეებს: ცნობას, კონსულტაციას, ბილეთს, გადახდას. ვხედავ შენს ცხრილს, ნიშნებს და დებულებას.</p></div><div class="ai-starts">${AI_START.map(c => `<button data-a="aiAsk" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>`}
  <div class="chat" id="chatlog">${body}${ui.busy.ai ? `<div class="ai-thinking">${typing()}<small>ვამოწმებ შენს მონაცემებს</small></div>` : ''}${chips}</div>
  <form class="composer" data-f="ai"><textarea name="q" rows="1" placeholder="მაგ.: ცნობა ბანკისთვის" aria-label="შეტყობინება ასისტენტს"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}

Object.assign(SUB, { ai: vAI });
Object.assign(A, {
  aiAsk: el => askAI(el.dataset.q),
  handoff: el => handoff(+el.dataset.i),
  aiDo: el => aiDo(+el.dataset.i, el.dataset.v === '1'),
  aiClear: () => { clearInterval(streamTimer); ui.stream = null; ui.busy.ai = false; S.ai = []; save(); render(); },
  aiAskOpen: el => { go('ai'); askAI(el.dataset.q); },
});
Object.assign(F, {
  ai: f => { const q = f.elements.q.value; f.elements.q.value = ''; askAI(q); },
});
