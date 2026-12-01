const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
/* the app's own scripts in js/ run inline, each as its own script and in page order; vendor libraries are left out,
   and the live backend is switched off, so every feature runs its local path */
const page = process.argv[2];
const inline = src => { const code = fs.readFileSync(path.join(path.dirname(page), src), 'utf8'); return src === 'js/config.js' ? code.replace(/= '[^']*';/g, "= '';") : code; };
const html = fs.readFileSync(page, 'utf8').replace(/<script src="([^"]+)"><\/script>/g, (tag, src) => src.startsWith('js/') ? `<script>${inline(src)}</script>` : '');
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://example.test/#today', pretendToBeVisual: true });
const { window } = dom; const doc = window.document;
const errors = [];
window.addEventListener('error', e => errors.push(e.message));
window.HTMLElement.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
const click = sel => { const el = doc.querySelector(sel); if (!el) throw new Error('missing ' + sel); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); };
const submit = (sel, vals = {}) => { const f = doc.querySelector(sel); if (!f) throw new Error('missing ' + sel); for (const [k, v] of Object.entries(vals)) f.elements[k].value = v; f.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, max = 9000) => { for (let t = 0; t < max && !fn(); t += 100) await wait(100); return !!fn(); };
const open = (v, id) => { const b = doc.createElement('button'); b.dataset.a = 'open'; b.dataset.v = v; if (id) b.dataset.id = id; doc.body.appendChild(b); b.click(); b.remove(); };
const home = () => { let k = 0; while (doc.querySelector('header .back') && k++ < 10) click('header .back'); };
const S = () => JSON.parse(window.localStorage.getItem('kampusi'));
const text = () => doc.getElementById('main').textContent;
const dash = () => { const t = doc.getElementById('app').textContent + doc.getElementById('sheet').textContent; const m = t.match(/.{0,30}[–—].{0,30}/); if (m) throw new Error('dash on screen: ' + m[0]); };
(async () => {
  await wait(300); click('[data-a=start]'); await wait(500);
  for (const t of ['today', 'study', 'career', 'money', 'campus']) { click(`[data-a=tab][data-v=${t}]`); if (!doc.querySelector('h1')) throw new Error('no h1 ' + t); dash(); }
  const subs = [['needs'], ['work'], ['funds'], ['news'], ['perks'], ['notifs'], ['ai'], ['chat'], ['course', 'CS301'], ['tutor', 'CS301'], ['copilot'], ['lecNew'], ['lecture', 'gone'], ['calendar'], ['wallet'], ['canteen'], ['inbox'], ['dm', 'dm1'], ['search'], ['swap'], ['electives'], ['grades'], ['exams'], ['group', 'CS301'], ['certNew'], ['appNew'], ['requests'], ['app', 'a0'], ['abroad'], ['abroadItem', 'ab1'], ['abroadItem', 'ab3'], ['pay'], ['perks'], ['gig', 'gig1'], ['gig', 'gig2'], ['tutoring'], ['fund', 'f-it'], ['fund', 'f-uni'], ['cv'], ['profile'], ['invite', 'iv1'], ['recos'], ['recoNew'], ['jobs'], ['job', 'j1'], ['interview'], ['mentors'], ['events'], ['community'], ['post', 'p1'], ['postNew'], ['clubs'], ['club', 'bb'], ['clubNew'], ['scan'], ['rewards'], ['profile'], ['personal'], ['notifSettings'], ['privacy'], ['security'], ['help'], ['about'], ['talent'], ['challenges'], ['challenge', 'ch1'], ['club', 'deb']];
  for (const [v, id] of subs) { home(); open(v, id); if (!doc.querySelector('h1') && !doc.querySelector('.chat') && !doc.querySelector('.idcard') && !doc.querySelector('.search-bar')) throw new Error('empty ' + v); dash(); }
  home();
  // tutor: cards, quiz, plan, ask
  open('tutor', 'CS301'); console.log('tutor hero', !!doc.querySelector('.tutor-hero'), doc.querySelectorAll('details.topic').length);
  click('[data-a=seg][data-v=cards]'); for (let i = 0; i < 6; i++) { click('[data-a=fcFlip]'); click(`[data-a=fcMark][data-v="${i % 2}"]`); } console.log('deck done', !!doc.querySelector('[data-a=fcRestart][data-v=left]')); click('[data-a=fcRestart][data-v=left]'); console.log('repeat left', text().includes('ბარათი 1/3'));
  click('[data-a=seg][data-v=quiz]'); click('[data-a=quizStart][data-v=all]'); for (let i = 0; i < 5 && doc.querySelector('[data-a=quizAnswer]'); i++) { click(`[data-a=quizAnswer][data-v="${i % 2}"]`); console.log('feedback', !!doc.querySelector('.feedback')); click('[data-a=quizNext2]'); }
  console.log('quiz result', doc.querySelector('.result')?.textContent.replace(/\s+/g, ' ').slice(0, 90)); if (doc.querySelector('[data-a=quizStart][data-v=wrong]')) { click('[data-a=quizStart][data-v=wrong]'); console.log('retry wrong', !!doc.querySelector('[data-a=quizAnswer]')); }
  click('[data-a=seg][data-v=plan]'); click('[data-a=planDone]'); console.log('plan items', doc.querySelectorAll('[data-a=planDone]').length);
  click('[data-a=seg][data-v=sum]'); submit('form[data-f=tutorAsk]', { q: 'რით განსხვავდება INNER JOIN და LEFT JOIN?' }); await wait(50); console.log('tutor qa', doc.querySelectorAll('.qa').length);
  // lecture copilot: empty state, too short, lecturer transcript, pipeline, outputs, kit views, delete
  home(); open('copilot'); console.log('copilot empty', !!doc.querySelector('.card.empty'));
  open('lecNew'); submit('form[data-f=lecProcess]', { text: 'ძალიან მოკლე ტექსტი' }); console.log('copilot short', !!doc.querySelector('.notice[role=alert]'));
  click('[data-a=lecSample]'); console.log('copilot sample', doc.getElementById('lecText').value.length > 300); const ta = doc.getElementById('lecText'); ta.value = 'ჩემი ჩანაწერი'; ta.dispatchEvent(new window.Event('change', { bubbles: true })); click('[data-a=lecSample]'); console.log('copilot replace asks', !!doc.querySelector('#sheet [data-a=lecSampleDo]')); click('#sheet [data-a=lecSampleDo]');
  submit('form[data-f=lecProcess]', { title: 'მიმოხილვითი ლექცია' }); console.log('copilot pipeline', doc.querySelectorAll('.steps li').length); await wait(4900);
  const lec = S().lectures[0]; console.log('copilot result', !!lec, lec.summary.length, lec.terms.length, lec.cards.length, lec.quiz.length, lec.likely.length, lec.topics.length, text().includes('მთავარი აზრები'));
  click('[data-a=seg][data-v=cards]'); click('[data-a=fcFlip]'); click('[data-a=fcMark][data-v="1"]'); console.log('copilot card', S().lectures[0].st.known[0] === true);
  click('[data-a=seg][data-v=quiz]'); click('[data-a=quizStart][data-v=all]'); while (doc.querySelector('[data-a=quizAnswer]')) { click('[data-a=quizAnswer][data-v="0"]'); click('[data-a=quizNext2]'); } console.log('copilot quiz', !!doc.querySelector('.result'), S().lectures[0].st.best !== undefined);
  click('[data-a=seg][data-v=plan]'); console.log('copilot plan', doc.querySelectorAll('[data-a=planDone]').length); dash();
  click('[data-a=seg][data-v=sum]'); click('[data-a=lecDel]'); click('#sheet [data-a=lecDelDo]'); console.log('copilot delete', S().lectures.length === 0, text().includes('ჯერ ჩანაწერი'));
  // money: tutoring, gig, fund
  home(); open('tutoring'); click('[data-a=tutorToggle]'); await wait(2700); click('[data-a=tutorReq][data-v=booked]'); click('[data-a=tutorReq][data-v=done]');
  home(); open('gig', 'gig2'); click('[data-a=gigApply]'); home(); open('fund', 'f-it'); click('[data-a=fundApply]');
  home(); click('[data-a=tab][data-v=money]'); console.log('money', doc.querySelector('.card.money')?.textContent.replace(/\s+/g, ' ').slice(0, 120));
  // abroad
  home(); open('abroadItem', 'ab1'); click('[data-a=abroadTranscript]'); click('[data-a=open][data-v=appForm]');
  click('[data-a=appFill]'); console.log('form filling', doc.querySelector('[data-a=appFill]').disabled); await wait(4500);
  const form = () => S().abroad.ab1.form; console.log('form autofill', form().v.gpa, form().v.sid, form().v.english, form().letter.length > 150, Object.keys(form().auto).length);
  submit('form[data-f=appForm]'); console.log('form incomplete', doc.querySelector('.notice[role=alert]').textContent, !form().done); dash();
  const fv = doc.querySelector('form[data-f=appForm]'); fv.elements.born.value = '2020-01-01'; fv.elements.citizen.value = 'საქართველო';
  submit('form[data-f=appForm]'); console.log('form born check', doc.querySelector('.notice[role=alert]').textContent, !form().done);
  doc.getElementById('ff-born').value = '2003-05-14'; submit('form[data-f=appForm]'); console.log('form saved', !!form().done, form().v.born, doc.querySelector('.count.ok').textContent, doc.querySelector('[data-a=abroadSubmit]').disabled);
  click('[data-a=open][data-v=appForm]'); console.log('form reopened', doc.getElementById('ff-citizen').value, doc.getElementById('ffLetter').value.length > 100); dash();
  // recommendation letters: request, live status from the simulated lecturer, signed letter, wallet, CV and the declined state
  window.TextEncoder = TextEncoder; Object.defineProperty(window.crypto, 'subtle', { value: require('crypto').webcrypto.subtle }); // jsdom has neither
  const signed = []; window.fetch = async (url, init) => { if (String(url).endsWith('/sign/letter')) { signed.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ tok: 'e30.AA' }) }; } return { ok: false, status: 503 }; };
  home(); open('recos'); console.log('reco empty', !!doc.querySelector('.card.empty'));
  open('recoNew'); submit('form[data-f=reco]', { org: 'x', reason: 'მოკლე' }); console.log('reco invalid', doc.querySelector('.notice[role=alert]').textContent, S().reco.length === 0); dash();
  click('[data-a=recoWrite]'); await until(() => !doc.querySelector('[data-a=recoWrite]').disabled); console.log('reco ai reason', doc.getElementById('rr').value.length > 100, doc.getElementById('rr').value.includes('„'));
  doc.getElementById('ro').value = 'ბერლინის ტექნიკური უნივერსიტეტი'; doc.getElementById('rp').value = '1'; doc.getElementById('rc').value = 'CS210';
  submit('form[data-f=reco]'); await until(() => S().reco.length); const rq = S().reco[0]; console.log('reco sent', S().reco.length, rq.status, rq.teacher === 'L1', rq.profile.grades.length, rq.profile.grades[0].letter, !!rq.profile.cv, /^[\da-f-]{36}$/.test(rq.id), text().includes('გაგზავნილია')); dash();
  console.log('reco seen', await until(() => S().reco[0].status === 'seen'));
  console.log('reco accepted', await until(() => S().reco[0].status === 'accepted'), doc.querySelectorAll('.steps li.done').length, S().notifs[0].text.includes('დათანხმდა')); dash();
  console.log('reco ready', await until(() => S().reco[0].status === 'ready')); const done = S().reco[0];
  console.log('reco letter', done.text.includes('ლევან კაპანაძე'), done.text.includes('ბერლინის'), done.ready > done.decided, done.tok === 'e30.AA', !!doc.querySelector('.verify-link'), !!doc.querySelector('[data-a=recoPdf]'), S().notifs[0].text.includes('მზადაა'), signed.length === 1 && signed[0].i === done.id && signed[0].l === 'L1' && signed[0].c === 'CS210' && signed[0].p === 1 && signed[0].h.length === 22); dash();
  home(); open('wallet'); console.log('reco wallet', text().includes('რეკომენდაცია: ლევან კაპანაძე'));
  open('cv'); console.log('reco cv', text().includes('რეკომენდაცია: ლევან კაპანაძე'));
  open('abroadItem', 'ab1'); console.log('reco abroad', text().includes('დადასტურებულია'));
  home(); open('recos'); console.log('reco list', doc.querySelectorAll('.list .item').length, text().includes('მზადაა'));
  window.eval("Object.assign(S.reco[0], { status: 'declined', note: 'ამ წელს ვერ მოვახერხებ', ready: 0, text: '', tok: '' }); render()"); open('reco', S().reco[0].id);
  console.log('reco declined', !!doc.querySelector('.steps li.fail'), doc.querySelectorAll('.steps li').length === 3, text().includes('ამ წელს ვერ მოვახერხებ'), !!doc.querySelector('[data-a=open][data-v=recoNew]'), !doc.querySelector('[data-a=recoPdf]')); dash();
  delete window.fetch;
  // invite
  home(); open('invite', 'iv1'); click('[data-a=inviteAccept]'); console.log('invite', !!doc.querySelector('.card.success'));
  // community
  home(); open('community'); for (const b of ['team', 'problem', 'q', 'market', 'all']) { click(`[data-a=board][data-v=${b}]`); dash(); } click('[data-a=blogSort][data-v=top]');
  click('[data-a=board][data-v=problem]'); const before = S().posts.find(p => p.id === 'p2').likes; click('[data-a=like][data-id=p2]'); console.log('upvote', S().posts.find(p => p.id === 'p2').likes === before + 1, S().notifs[0].text.includes('ადმინისტრაციას'));
  open('post', 'p3'); console.log('official', !!doc.querySelector('.official')); click('[data-a=likeReply]');
  open('post', 'p1'); click('[data-a=joinRole]'); await wait(50); console.log('joinRole dm', S().dms[0].who === 'დავით ლომიძე', S().dms[0].msgs.some(m => m.me && m.text.includes('SQL')));
  home(); open('post', 'p6'); click('[data-a=dmStart][data-id=p6]'); console.log('dm from post', S().dms[0].who === 'ანა ტ.');
  home(); open('community'); open('postNew'); click('[data-a=newKind][data-v=problem]'); submit('form[data-f=post2]', { title: 'ბიბლიოთეკა ადრე იკეტება', text: 'სესიის დროს 22:00-მდე უნდა იყოს ღია' }); console.log('problem post', text().includes('ბიბლიოთეკა ადრე'));
  const track = () => [...doc.querySelectorAll('.steps li.done')].length;
  const mine = () => S().posts.find(p => p.title === 'ბიბლიოთეკა ადრე იკეტება');
  open('post', mine().id); console.log('problem timeline', track() === 1, !doc.querySelector('.official')); await wait(5300);
  console.log('problem escalated', !!mine().escalatedAt, mine().likes >= 50, text().includes('გადაეგზავნა'), track() === 2); await wait(5300);
  console.log('problem review', !!mine().reviewAt, track() === 3); await wait(9300);
  console.log('problem resolved', !!mine().official, track() === 4, !!doc.querySelector('.official'), S().notifs[0].text.includes('უპასუხა')); dash();
  console.log('vote escalates', !!S().posts.find(p => p.id === 'p2').escalatedAt);
  home(); open('community'); click('[data-a=board][data-v=problem]'); console.log('problem stats', doc.querySelectorAll('.stat-row.three .stat').length === 3); dash();
  home(); open('postNew'); click('[data-a=newKind][data-v=team]'); submit('form[data-f=post2]', { title: 'ვეძებ გუნდს ჰაკათონისთვის', text: 'სამი ადამიანი გვჭირდება', roles: 'React, SQL', event: 'ჰაკათონი' }); console.log('post', text().includes('ვეძებ გუნდს'), doc.querySelectorAll('[data-a=joinRole]').length === 0); dash();
  submit('form[data-f=reply]', { m: 'მეც მაინტერესებს' }); console.log('reply', text().includes('მეც მაინტერესებს'));
  home(); open('profile'); click('[data-a=passAdd][data-v=apple]'); click('[data-a=passConfirm]'); console.log('pass', !!S().passes.apple, !!doc.querySelector('#sheet .lock')); dash(); click('[data-a=closeSheet]');
  click('[data-a=passView]'); click('[data-a=passAdd][data-v=google]'); click('[data-a=passConfirm]'); click('[data-a=closeSheet]'); console.log('pass both', text().includes('Google Wallet')); open('wallet'); console.log('wallet doc', text().includes('Apple Wallet'));
  home(); open('profile'); click('[data-a=passView]'); click('[data-a=passRemove]'); console.log('pass removed', !S().passes.apple);
  home(); click('[data-a=tab][data-v=today]'); console.log('ask bar', !!doc.querySelector('.ask-bar'), doc.querySelectorAll('.svc button').length === 4, !doc.querySelector('.fab'));
  click('[data-a=scEdit]'); click('[data-a=scToggle][data-v=jobs]'); click('[data-a=closeSheet]'); console.log('shortcut edit', S().shortcuts.includes('jobs'), S().shortcuts.length === 4);
  open('search'); const q = doc.getElementById('q'); q.value = 'ცნობა'; q.dispatchEvent(new window.Event('input', { bubbles: true })); console.log('search ai row', !!doc.querySelector('.ai-row'));
  home(); open('wallet'); console.log('doc hub', !!doc.querySelector('.doc-actions'), text().includes('მოთხოვნები')); open('rewards'); click('[data-a=seg][data-k=offers][data-v=perks]'); console.log('offers perks', text().includes('ფასდაკლებები'), !!doc.querySelector('[data-a=perk]'));
  click('[data-a=seg][data-k=offers][data-v=xp]');
  for (const t of ['study', 'career', 'money', 'campus']) { home(); click(`[data-a=tab][data-v=${t}]`); for (const b of [...doc.querySelectorAll('.svc button')].map(x => x.dataset.v)) { home(); click(`[data-a=tab][data-v=${t}]`); click(`.svc [data-v=${b}]`); if (!doc.querySelector('h1') && !doc.querySelector('.idcard')) throw new Error('tile ' + b); dash(); } }
  console.log('tiles ok');
  home(); open('cv'); console.log('cv meter', !!doc.querySelector('.cv-meter'), !!doc.querySelector('[data-a=cvPhoto]'));
  click('[data-a=cvEdit][data-v=headline]'); submit('#sheet form[data-f=cvHeadline]', { v: 'მონაცემთა ანალიტიკოსი, სტაჟიორი' });
  click('[data-a=cvEdit][data-v=skills]'); submit('#sheet form[data-f=cvSkill]', { v: 'Power BI' }); click('[data-a=cvQuickSkill]'); click('[data-a=closeSheet]');
  click('[data-a=cvEdit][data-v=langs]'); submit('#sheet form[data-f=cvLang]', { n: 'გერმანული', lvl: 'A2' });
  click('[data-a=cvEdit][data-v=exp]'); submit('#sheet form[data-f=cvExp]', { role: 'SQL სტაჟიორი', org: 'GeoRetail', when: 'ზაფხული 2026', text: 'ანგარიშები' });
  click('[data-a=cvEdit][data-v=links]'); submit('#sheet form[data-f=cvLinks]', { linkedin: 'linkedin.com/in/nino', github: '', web: '' });
  click('[data-a=cvEdit][data-v=about]'); click('[data-a=cvAboutAI]'); await wait(100); const about = doc.querySelector('#sheet textarea[name=v]')?.value || ''; submit('#sheet form[data-f=cvAbout]', { v: about });
  const cv = S().cv; console.log('cv data', cv.headline.length > 0, cv.skills.includes('Power BI'), cv.langs.length === 3, cv.exp.length === 1, !!cv.links.linkedin, cv.about.length > 40, text().includes('CV შევსებულია 86%'));
  click('[data-a=cvDelSkill]'); click('[data-a=cvDelExp]'); console.log('cv delete', S().cv.exp.length === 0); dash();
  // events
  home(); open('events'); click('[data-a=evf][data-v=ჰაკათონი]'); click('[data-a=rsvp]'); click('[data-a=checkin]');
  // attendance by camera
  home(); open('scan'); click('[data-a=camStart]'); await wait(50); console.log('scan', !!doc.querySelector('.att-err[role=alert]'));
  // club fund, tickets, challenge, settings
  home(); open('club', 'bb'); click('[data-a=donateSheet][data-id=bb]'); click('[data-a=donate][data-id=bb][data-v="20"]'); console.log('fund', text().includes('1,280'), S().clubs.find(c => c.id === 'bb').fund.xp === 1280);
  home(); open('events'); click('[data-a=evf][data-v=ყველა]'); click('[data-a=buyTicket]'); click('[data-a=buyDo]'); console.log('ticket', !!doc.querySelector('.ticket-pass'));
  home(); open('challenge', 'ch1'); submit('form[data-f=challenge]', { answer: 'SELECT * FROM orders' }); await wait(5300); console.log('challenge', text().includes('9/10'));
  home(); open('notifs'); if (doc.querySelector('[data-a=readAll]')) click('[data-a=readAll]');
  home(); open('notifSettings'); click('[data-a=notifSet]'); home(); open('security'); click('[data-a=deviceOut]'); click('[data-a=twofa]');
  home(); open('personal'); submit('form[data-f=contact]', { email: 'nino@horizon.edu.ge', phone: '+995 555 00 00 00' });
  home(); open('profile'); click('[data-a=signOut]'); click('[data-a=signOutDo]'); console.log('signed out', !!doc.querySelector('.signin')); click('[data-a=signIn]');
  // AI assistant: actions with confirmation
  home(); open('ai'); if (doc.querySelector('[data-a=aiClear]')) click('[data-a=aiClear]');
  const say = async q => { submit('form[data-f=ai]', { q }); await wait(2600); };
  await say('ცნობა სამხედროსთვის'); click('[data-a=aiDo][data-v="1"]'); await wait(1500); console.log('ai cert', S().certs.length > 0);
  await say('ჩამწერე კონსულტაციაზე ბაზებში'); click('[data-a=aiDo][data-v="1"]'); await wait(1200); console.log('ai consult', !!S().consults.CS301);
  await say('დამარეგისტრირე კონფერენციაზე'); click('[data-a=aiDo][data-v="1"]'); await wait(1200); console.log('ai ticket', S().tickets.length);
  await say('ხვალ რა ლექციები მაქვს?'); console.log('ai schedule', doc.querySelectorAll('.ai-row').length > 0);
  await say('რამდენი გაცდენა მაქვს?'); await say('როგორ ავიღო აკადემიური შვებულება?'); console.log('ai msgs', S().ai.length);
  // AI assistant through the relay: the data snapshot goes out, the reply streams in, a dropped relay falls back to the local answer
  const sent = []; let relayDown = false;
  window.TextDecoder = TextDecoder;
  window.fetch = async (url, init) => {
    sent.push(JSON.parse(init.body));
    if (relayDown) throw new Error('offline');
    const chunks = ['ხვალ ორი ლექცია გაქვს – ', 'ბაზები და ვებ.'].map(c => new TextEncoder().encode(c));
    return { ok: true, body: { getReader: () => ({ read: async () => chunks.length ? { done: false, value: chunks.shift() } : { done: true } }) } };
  };
  await say('რა მირჩევ ვარჯიშისთვის?');
  const asked = sent.at(-1), reply = S().ai.at(-1);
  console.log('ai relay', asked.feature === 'assistant', /ცხრილი: .*ორშაბათი/.test(asked.input) && /ნიშნები: /.test(asked.input) && /გადასახდელი: /.test(asked.input) && /მუხლი 12/.test(asked.input), reply.text === 'ხვალ ორი ლექცია გაქვს, ბაზები და ვებ.');
  await say('ცნობა ბანკისთვის'); console.log('ai action stays local', sent.length === 1, S().ai.at(-1).card?.state === 'pending');
  relayDown = true; await say('რა დროა?'); console.log('ai fallback', sent.length === 2, !S().ai.at(-1).text.includes('ორი ლექცია'), doc.querySelector('.ai-thinking') === null);
  delete window.fetch;
  // calendar views
  home(); open('calendar'); click('[data-a=seg][data-v=month]'); click('[data-a=calPick]'); click('[data-a=seg][data-v=day]'); click('[data-a=calNav][data-v="1"]'); click('[data-a=gsync]');
  // wallet share
  home(); open('wallet'); click('[data-a=shareSheet]'); click('[data-a=shareMake][data-v="7"]'); console.log('share', text().includes('kampusi.ge/v/')); click('[data-a=open][data-v=verify]'); console.log('verify', text().includes('ნამდვილია'));
  // canteen
  home(); open('canteen'); click('[data-a=cart][data-v="1"]'); click('[data-a=cart][data-v="1"]'); click('[data-a=checkout]'); click('[data-a=orderDo]'); await wait(50); console.log('order', text().includes('A41')); await wait(7300); console.log('order ready', text().includes('მზადაა'));
  // dm
  home(); open('dm', 'dm1'); submit('form[data-f=dm]', { m: 'კი, დაინტერესებული ვარ' }); await wait(2800); console.log('dm reply', doc.querySelectorAll('.bub').length);
  // search
  home(); open('search'); const qi = doc.getElementById('q'); qi.value = 'ბაზ'; qi.dispatchEvent(new window.Event('input', { bubbles: true })); console.log('search hits', doc.querySelectorAll('#searchResults [data-a=searchOpen]').length); click('[data-a=searchOpen]');
  // older flows
  home(); open('ai'); await say('მადლობა'); click('[data-a=aiAsk]'); await wait(50); console.log('ai msgs', doc.querySelectorAll('.bub').length);
  home(); open('certNew'); submit('form[data-f=cert]'); await wait(2400); console.log('cert', !!doc.getElementById('certCanvas'));
  home(); open('club', 'bb'); click('[data-a=join]'); click('[data-a=vote]');
  home(); click('[data-a=tab][data-v=today]'); console.log('needs', [...doc.querySelectorAll('.list .item .t')].slice(0, 5).map(x => x.textContent).join(' | '));
  home(); click('[data-a=tab][data-v=campus]'); click('.svc [data-v=rewards]'); click('[data-a=rwc][data-v=კვება]'); click('[data-a=redeem]'); click('[data-a=redeemDo]'); console.log('voucher', !!doc.querySelector('.voucher'), text().includes('RW-')); click('[data-a=voucherUse]');
  home(); open('rewards'); dash();
  dash();
  console.log('ERRORS', errors);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message, errors); process.exit(1); });
