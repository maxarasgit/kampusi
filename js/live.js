/* ---------- Live: the Supabase client, shared by index.html, kitchen.html and lecturer.html. Loads after js/config.js ---------- */
/* vendor/supabase.js must be loaded before the first liveDb() call: the staff pages load it with a tag, the app with loadLib() */
const LIVE_ON = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const LIVE_WAIT = 8000; // a silent backend for this long counts as down
let liveClient = null;
/* students and staff keep separate sessions, so one laptop can run the kitchen screen and the app side by side */
const liveDb = who => liveClient ||= supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storageKey: `kampusi-${who}` } });
/* a Supabase request's data; throws on its error or when it takes longer than LIVE_WAIT */
async function liveCall(request) {
  let timer;
  try {
    const { data, error } = await Promise.race([request, new Promise((_, no) => { timer = setTimeout(() => no(new Error('live timeout')), LIVE_WAIT); })]);
    if (error) throw error;
    return data;
  } finally { clearTimeout(timer); }
}

/* ---------- Staff screens: an email and password made in Supabase, plus a row in public.staff for the role ---------- */
async function staffHas(role) {
  const db = liveDb('staff'), { session } = await liveCall(db.auth.getSession());
  return !!session && (await liveCall(db.from('staff').select('role').eq('role', role))).length > 0;
}
/* resolves when signed in with the role; otherwise throws an Error whose message is Georgian copy for the form */
async function staffSignIn(email, password, role) {
  const db = liveDb('staff');
  try { await liveCall(db.auth.signInWithPassword({ email, password })); }
  catch (e) { throw new Error(e?.status === 400 ? 'ელფოსტა ან პაროლი არასწორია.' : 'სერვერს ვერ დავუკავშირდი. შეამოწმე ინტერნეტი და სცადე თავიდან.'); }
  if (!await staffHas(role)) { await db.auth.signOut(); throw new Error('ამ ანგარიშს ამ ეკრანზე წვდომა არ აქვს.'); }
}
