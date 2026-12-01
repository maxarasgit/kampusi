/* ---------- Recommendation letters: the parts the app, teacher.html and letter.html share ----------
   Loads after js/live.js (the Supabase client, liveCall) and js/ai.js (the relay). Requests go through the functions of supabase/reco.sql,
   called with the client the page hands in: the student's anonymous session in the app, liveDb() on the staff pages. */
const RECO = (() => {
  const UNI = 'ჰორიზონტის უნივერსიტეტი', UNI_GEN = 'ჰორიზონტის უნივერსიტეტის';
  const PURPOSES = ['გაცვლითი პროგრამა', 'მაგისტრატურა', 'სამსახური', 'სტიპენდია', 'სტაჟირება'];
  const PURPOSE_FOR = ['გაცვლით პროგრამაში მონაწილეობისთვის', 'მაგისტრატურაში სწავლისთვის', 'სამსახურისთვის', 'სტიპენდიისთვის', 'სტაჟირებისთვის'];
  const MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const LIMITS = { org: 80, reason: 1000, note: 300, letter: 4000 }, MIN = { reason: 20, letter: 100 };
  const MESSAGES = {
    bad_code: 'წვდომის კოდი არასწორია', bad_teacher: 'ლექტორი ვერ მოიძებნა', bad_deadline: 'ვადა არასწორია', too_many: 'დღეში 10 მოთხოვნის გაგზავნა შეიძლება',
    note_needed: 'დაწერე უარის მიზეზი', not_open: 'მოთხოვნა უკვე დამუშავებულია', bad_token: 'ხელმოწერა ვერ დადასტურდა',
  };
  class RecoError extends Error {
    constructor(code) { super(MESSAGES[code] || 'კავშირი ვერ მოხერხდა. სცადე თავიდან.'); this.code = code; }
  }
  const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const ms = iso => iso ? Date.parse(iso) : 0;
  const TOKEN = /^[\w-]+\.[\w-]+$/;

  /* every call goes through the Supabase client of js/live.js, which the page passes in; liveCall bounds it with the live timeout */
  async function rpc(db, name, args) {
    try { return await liveCall(db.rpc(name, args)); }
    catch (e) { throw new RecoError(e.message); }
  }

  /* what the teacher sees of a request */
  const fromRow = r => ({ id: r.id, status: r.status, course: r.course, courseName: r.course_name, purpose: r.purpose, org: r.org, deadline: r.deadline, reason: r.reason, profile: r.profile,
    note: r.note || '', text: r.letter || '', ts: ms(r.created_at), seenAt: ms(r.seen_at), decidedAt: ms(r.decided_at), readyAt: ms(r.ready_at) });

  /* the name of a letter's text inside its signature: the first 128 bits of SHA-256, which supabase/reco.sql computes the same way */
  const hash = async text => b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).slice(0, 16));
  /* the relay signs the lecturer, the course and the text's hash; the request id binds the token to one request */
  const sign = async (r, text) => (await relay('/sign/letter', { i: r.id, l: r.teacher, c: r.course, p: r.purpose, o: r.org, h: await hash(text) })).tok;

  const year = y => y.replace(/ი$/, 'ის');
  /* a timestamp, or a date written 2026-12-31 */
  const day = v => { const d = typeof v === 'string' ? new Date(`${v}T00:00`) : new Date(v); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const graded = r => r.profile.grades.find(g => g.code === r.course);

  /* the letter written from the student's real record, for the teacher to edit; also the local path when the AI relay is down */
  function draft(r, teacher) {
    const p = r.profile, g = graded(r), sk = p.skills.join(', ');
    return [
      'პატივცემულო კომისიავ,',
      `ვადასტურებ, რომ ${p.name}, ${UNI_GEN} ${year(p.year)} სტუდენტი (პროგრამა „${p.program}“), ჩემს საგანში „${r.courseName}“ შეფასებულია ${g.letter} ნიშნით (${g.points} ქულა). სტუდენტის საერთო GPA არის ${p.gpa}.${sk ? ` ჩემს საგნებში დადასტურებული აქვს უნარები: ${sk}.` : ''}`,
      `გულწრფელად ვუწევ მას რეკომენდაციას ${PURPOSE_FOR[r.purpose]}. ადრესატი: ${r.org}.`,
      `${teacher.name}\n${teacher.title}, ${UNI}`,
    ].join('\n\n');
  }
  /* the facts the AI writes the letter from: the same record, as plain lines */
  const aiInput = (r, teacher) => {
    const p = r.profile, g = graded(r);
    return [`ლექტორი: ${teacher.name}, ${teacher.title}, ${UNI}`, `სტუდენტი: ${p.name}, ${p.program}, ${p.year}, GPA ${p.gpa}`, `საგანი: ${r.courseName}, შეფასება ${g.letter} (${g.points} ქულა)`,
      `დადასტურებული უნარები: ${p.skills.join(', ') || 'არ არის'}`, `CV: ${[p.cv.headline, p.cv.about].filter(Boolean).join('. ') || 'არ არის'}`,
      `მიზანი: ${PURPOSE_FOR[r.purpose]}, ორგანიზაცია: ${r.org}`, `სტუდენტის მიზეზი: ${r.reason}`].join('\n');
  };

  return {
    PURPOSES, PURPOSE_FOR, LIMITS, MIN, UNI, RecoError, hash, sign, draft, aiInput, day,
    /* the student's two calls: a new request, and the state of the ones still open */
    send: (db, r) => rpc(db, 'reco_send', { p_teacher: r.teacher, p_course: r.course, p_course_name: r.courseName, p_purpose: r.purpose, p_org: r.org, p_deadline: r.deadline, p_reason: r.reason, p_student_id: r.profile.sid, p_profile: r.profile }),
    status: async (db, ids) => (await rpc(db, 'reco_status', { p_ids: ids })).map(r => ({ id: r.id, status: r.status, note: r.note || '', seenAt: ms(r.seen_at), decidedAt: ms(r.decided_at), readyAt: ms(r.ready_at), text: r.letter || '', tok: TOKEN.test(r.letter_token) ? r.letter_token : '' })),
    /* the teacher's calls, each with the access code */
    login: async (db, code) => (await rpc(db, 'reco_login', { p_code: code }))[0],
    inbox: async (db, code) => (await rpc(db, 'reco_inbox', { p_code: code })).map(fromRow),
    open: (db, code, id) => rpc(db, 'reco_open', { p_code: code, p_id: id }),
    decide: (db, code, id, accept, note) => rpc(db, 'reco_decide', { p_code: code, p_id: id, p_accept: accept, p_note: note }),
    deliver: (db, code, id, text, tok) => rpc(db, 'reco_deliver', { p_code: code, p_id: id, p_text: text, p_token: tok }),
    /* the public check: the text of a signed letter, or null */
    letter: async (db, id) => (await rpc(db, 'reco_letter', { p_id: id }))[0]?.letter || null,
  };
})();
