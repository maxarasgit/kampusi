/* Boot: load the saved state and start the app. Loads last. */
/* saved state merged with the seed: every file is loaded by now, so this runs first */
let S = hydrate(load());
function seedRoomChange() {
  if (S.changeSeeded) return; S.changeSeeded = true;
  const n = nextClass(); if (!n) return;
  const to = n.s.room === '310' ? '412' : '310';
  S.changes[n.s.id] = { to, ts: Date.now() - 40 * 6e4 };
  S.notifs.unshift({ id: uid(), text: `${COURSES[n.s.c].name}: ახალი ოთახი ${to}, იყო ${n.s.room}`, ts: Date.now() - 40 * 6e4, read: false, go: 'course', ref: n.s.c });
  save();
}
seedRoomChange();
resumeProblems();
resumeOrders();
resumeReco();
fromHash(); render(); pullToRefresh(); gestures();
setInterval(() => { const el = document.querySelector('[data-countdown]'); if (el) el.textContent = countdown(nextClass()); }, 30000);
setInterval(tickRot, 1000);
/* header hairline once content scrolls under it */
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 4), { passive: true });
