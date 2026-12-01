/* ---------- Canteen: order ahead, skip the queue ---------- */
const MENU = [
  { id: 'm1', cat: 'ცხელი კერძები', name: 'ლობიო ქოთანში მჭადით', price: 6.5, hot: true, veg: true, kcal: 520 },
  { id: 'm2', cat: 'ცხელი კერძები', name: 'ჩიხირთმა', price: 7, hot: true, kcal: 410 },
  { id: 'm3', cat: 'ცხელი კერძები', name: 'ქათმის მწვადი კარტოფილით', price: 9.5, hot: true, kcal: 680 },
  { id: 'm4', cat: 'ცომეული', name: 'იმერული ხაჭაპური', price: 5, veg: true, kcal: 740 },
  { id: 'm5', cat: 'ცომეული', name: 'ლობიანი', price: 3.5, veg: true, kcal: 560 },
  { id: 'm6', cat: 'ცომეული', name: 'ფენოვანი ხაჭაპური', price: 4, veg: true, kcal: 610 },
  { id: 'm7', cat: 'სალათები', name: 'ქართული სალათი ნიგვზით', price: 5.5, veg: true, kcal: 290 },
  { id: 'm8', cat: 'სალათები', name: 'ფხალის ასორტი', price: 6, veg: true, kcal: 340 },
  { id: 'm9', cat: 'სასმელები', name: 'ესპრესო', price: 3, kcal: 5 },
  { id: 'm10', cat: 'სასმელები', name: 'კაპუჩინო', price: 4.5, kcal: 120 },
  { id: 'm11', cat: 'სასმელები', name: 'ხილის კომპოტი', price: 2.5, veg: true, kcal: 90 }
];
const lari = n => `${n.toFixed(2)} ₾`;
const cartItems = () => Object.entries(S.cart).filter(([, q]) => q > 0).map(([id, q]) => ({ m: MENU.find(x => x.id === id), q }));
const cartTotal = () => cartItems().reduce((a, x) => a + x.m.price * x.q, 0);
function vCanteen() {
  const cat = ui.menuCat || 'ყველა', cats = ['ყველა', ...new Set(MENU.map(m => m.cat))], active = S.orders.find(o => o.status !== 'picked'), items = cartItems();
  return backBar('სასადილო') + `<p class="sub">მთავარი კორპუსი, პირველი სართული. ღიაა საღამოს 6 საათამდე.</p>
  <ol class="how" aria-label="როგორ შევუკვეთო">${[[IC.cup, 'აირჩიე მენიუდან'], [IC.wallet, 'გადაიხადე აპში'], [IC.check, 'აიღე დახლთან რიგის გარეშე']].map(([ic, l]) => `<li><span class="how-ic">${ic}</span><span>${l}</span></li>`).join('')}</ol>
  ${active ? `<button class="card link order-live" data-a="open" data-v="order" data-id="${active.id}"><div class="row between"><span><small>შენი შეკვეთა</small><b class="big-name">${active.no}</b></span>${orderPill(active)}</div></button>` : ''}
  <div class="chips-row">${cats.map(c => `<button class="chip${c === cat ? ' on' : ''}" data-a="menuCat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="list">${MENU.filter(m => cat === 'ყველა' || m.cat === cat).map(m => { const q = S.cart[m.id] || 0; return `<div class="item menu-item"><span class="grow"><span class="t">${esc(m.name)}</span><small>${lari(m.price)}, ${m.kcal} კკალ${m.veg ? ', ვეგეტარიანული' : ''}</small></span>${q ? `<span class="stepper"><button data-a="cart" data-id="${m.id}" data-v="-1" aria-label="მოკლება">${IC.minus}</button><b>${q}</b><button data-a="cart" data-id="${m.id}" data-v="1" aria-label="დამატება">${IC.plus}</button></span>` : `<button class="add-ic" data-a="cart" data-id="${m.id}" data-v="1" aria-label="დამატება">${IC.plus}</button>`}</div>`; }).join('')}</div>
  ${S.orders.length ? `<h2>წინა შეკვეთები</h2><div class="list">${S.orders.slice(0, 3).map(o => `<button class="item" data-a="open" data-v="order" data-id="${o.id}"><span class="grow"><span class="t">${o.no}, ${lari(o.total)}</span><small>${o.items.map(x => `${x.n} ×${x.q}`).join(', ')}</small></span>${orderPill(o)}</button>`).join('')}</div>` : ''}
  ${items.length ? `<div class="cart-bar"><span><b>${items.reduce((a, x) => a + x.q, 0)} კერძი</b><small>${lari(cartTotal())}</small></span><button class="btn" data-a="checkout">შეკვეთა</button></div>` : ''}`;
}
const orderPill = o => ({ accepted: '<span class="pill blue">მიღებულია</span>', cooking: '<span class="pill warn">მზადდება</span>', ready: '<span class="pill ok">მზადაა</span>', picked: '<span class="pill">აღებულია</span>' })[o.status];
function vOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return backBar('შეკვეთა');
  const steps = [['accepted', 'შეკვეთა მიღებულია'], ['cooking', 'მზადდება'], ['ready', 'მზადაა, აიღე დახლთან']], idx = steps.map(x => x[0]).indexOf(o.status);
  return backBar(`შეკვეთა ${o.no}`) + `<div class="card voucher"><div class="qr">${qrSvg(`KAMPUSI-ORDER:${o.no}`)}</div><b class="order-no">${o.no}</b><small>აიღე სწრაფი შეკვეთის დახლთან, ${o.pickup}</small></div>
  <div class="card"><ul class="steps">${steps.map(([k, l], i) => `<li class="${o.status === 'picked' || i < idx ? 'done' : i === idx ? 'now' : ''}">${l}</li>`).join('')}</ul></div>
  <div class="card"><dl class="kv">${o.items.map(x => `<dt>${esc(x.n)} ×${x.q}</dt><dd>${lari(x.p * x.q)}</dd>`).join('')}${o.xp ? `<dt>XP-ით</dt><dd>${o.xp} XP</dd>` : ''}<dt><b>სულ</b></dt><dd>${lari(o.total)}</dd></dl></div>
  ${o.status === 'ready' ? `<button class="btn block" data-a="orderPicked" data-id="${o.id}">ავიღე</button>` : ''}`;
}

/* ---------- Kitchen: the live one on kitchen.html through Supabase, or a simulated one when the backend is off or unreachable ---------- */
const ORDER_FLOW = ['accepted', 'cooking', 'ready', 'picked'];
/* the order's row from the backend ({ id, no }), or null for the simulated kitchen */
async function sendOrder(o) {
  try {
    const { db } = await studentDb();
    return await liveCall(db.from('orders').insert({ name: myHandle(), items: o.items.map(x => ({ n: x.n, q: x.q })), pickup: o.pickup }).select('id, no').single());
  } catch { return null; }
}
/* statuses only move forward, so a late or repeated update never takes an order back */
function orderStep(o, status) {
  if (!o || ORDER_FLOW.indexOf(status) <= ORDER_FLOW.indexOf(o.status)) return;
  o.status = status;
  if (status === 'ready') { notify(`შეკვეთა ${o.no} მზადაა, აიღე დახლთან`, 'order', o.id); buzz(); }
  save(); render();
}
function simulateKitchen(o) {
  const t = Date.now() - o.ts;
  setTimeout(() => orderStep(o, 'cooking'), Math.max(0, 2500 - t));
  setTimeout(() => orderStep(o, 'ready'), Math.max(0, 7000 - t));
}
const openLive = () => S.orders.filter(o => o.live && o.status !== 'picked');
let orderFeed = null;
/* one channel for the student's own orders; on every (re)subscribe it also reads their current status, for updates missed offline */
async function watchOrders() {
  if (orderFeed || !openLive().length) return;
  orderFeed = 'starting';
  try {
    const { db, uid } = await studentDb();
    const apply = row => orderStep(S.orders.find(o => o.live === row.id), row.status);
    orderFeed = db.channel('my-orders')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${uid}` }, p => {
        apply(p.new);
        if (!openLive().length) { db.removeChannel(orderFeed); orderFeed = null; }
      })
      .subscribe(state => { if (state === 'SUBSCRIBED') liveCall(db.from('orders').select('id, status').in('id', openLive().map(o => o.live))).then(rows => rows.forEach(apply)).catch(() => {}); });
  } catch {
    orderFeed = null; setTimeout(watchOrders, 15000);
  }
}
/* after a reload: live orders listen again, simulated ones finish their run */
function resumeOrders() {
  S.orders.filter(o => !o.live && o.status !== 'picked').forEach(simulateKitchen);
  watchOrders();
}

Object.assign(SUB, { canteen: vCanteen, order: vOrder });
Object.assign(A, {
  menuCat: el => { ui.menuCat = el.dataset.v; render(); },
  cart: el => { const id = el.dataset.id; S.cart[id] = Math.max(0, (S.cart[id] || 0) + +el.dataset.v); save(); render(); },
  checkout: () => {
    const total = cartTotal(), xpUse = Math.min(Math.floor(S.xp / 20), Math.floor(total)) * 20, now = new Date(), slots = ['ახლავე, 10 წუთში', `${String(now.getHours() + 1).padStart(2, '0')}:00`, `${String(now.getHours() + 1).padStart(2, '0')}:30`];
    openSheet(`<h3>შეკვეთა, ${lari(total)}</h3><div class="list">${cartItems().map(x => `<div class="item"><span class="grow"><span class="t">${esc(x.m.name)}</span><small>${x.q} ცალი</small></span><b>${lari(x.m.price * x.q)}</b></div>`).join('')}</div>
    <h3>როდის აიღებ</h3><div class="chips-wrap">${slots.map((s2, i) => `<button class="chip${(ui.pickup ?? 0) === i ? ' on' : ''}" data-a="pickup" data-v="${i}">${s2}</button>`).join('')}</div>
    <h3>გადახდა</h3><div class="list"><button class="item" data-a="orderDo" data-v="0"><span class="grow"><span class="t">ბარათით, ${lari(total)}</span><small>Visa, ბოლო ციფრები 4417</small></span><span class="chev" aria-hidden="true">›</span></button>${xpUse ? `<button class="item" data-a="orderDo" data-v="${xpUse}"><span class="grow"><span class="t">${lari(total - xpUse / 20)} და ${xpUse} XP</span><small>20 XP ერთი ლარის ტოლია</small></span><span class="chev" aria-hidden="true">›</span></button>` : ''}</div>`);
    ui.slots = slots;
    /* sign in now, while the student chooses, so paying waits only for the order itself */
    if (LIVE_ON) studentDb().catch(() => { /* sendOrder tries again and falls back to the simulated kitchen */ });
  },
  pickup: el => { ui.pickup = +el.dataset.v; document.querySelectorAll('[data-a=pickup]').forEach(b => b.classList.toggle('on', b === el)); },
  orderDo: async el => {
    if (ui.busy.order) return;
    ui.busy.order = true;
    document.querySelectorAll('#sheet [data-a=orderDo]').forEach(b => { b.disabled = true; });
    el.querySelector('small').textContent = 'იგზავნება სასადილოში';
    const xp = +el.dataset.v, total = cartTotal(), o = { id: uid(), no: `A${41 + S.orders.length}`, items: cartItems().map(x => ({ n: x.m.name, q: x.q, p: x.m.price })), total: total - xp / 20, xp, pickup: ui.slots[ui.pickup ?? 0], status: 'accepted', ts: Date.now() };
    const row = await sendOrder(o);
    ui.busy.order = false;
    if (row) { o.live = row.id; o.no = `A${Number(row.no)}`; }
    S.xp -= xp; S.orders.unshift(o); S.cart = {}; ui.pickup = 0; closeSheet(); save(); go('order', o.id); buzz(); toast(`შეკვეთა ${o.no} მიღებულია`);
    if (o.live) watchOrders(); else simulateKitchen(o);
  },
  orderPicked: el => {
    const o = S.orders.find(x => x.id === el.dataset.id); orderStep(o, 'picked'); toast('გემრიელად მიირთვი');
    /* the kitchen screen can also hand the order out, so a failed update here only leaves it on that screen */
    if (o.live) studentDb().then(({ db }) => liveCall(db.from('orders').update({ status: 'picked' }).eq('id', o.live))).catch(() => {});
  },
});
