/* Chats: the personal manager and direct messages between students. */
function chatBubbles(t, meSide) {
  const lastMine = [...t.msgs].reverse().find(m => m.from === meSide);
  let prevDay = '';
  return t.msgs.map(m => {
    const day = fmtDate(m.ts), sep = day !== prevDay ? `<div class="day-sep">${Date.now() - m.ts < DAY && new Date(m.ts).getDate() === new Date().getDate() ? 'დღეს' : day}</div>` : ''; prevDay = day;
    return `${sep}<div class="bub ${m.from === meSide ? 'me' : 'them'}">${m.img ? `<img src="${esc(m.img)}" alt="მიმაგრებული ფოტო">` : ''}${m.text ? nl(m.text) : ''}<small>${fmtTime(m.ts)}</small></div>${m === lastMine && t.seenAt && t.seenAt >= m.ts ? '<div class="seen">ნანახია</div>' : ''}`;
  }).join('');
}
function vChat() {
  const t = myThread();
  return `<div class="chat" id="chatlog">${chatBubbles(t, 'student')}${ui.typing === 't-nino' ? typing() : ''}</div>
  <form class="composer" data-f="chat"><label class="icon-btn" aria-label="ფოტოს მიმაგრება">${IC.clip}<input type="file" accept="image/*" data-a="attach" hidden></label><textarea name="m" rows="1" placeholder="შეტყობინება" aria-label="შეტყობინება"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}
/* ---------- Manager chat ---------- */
function managerCanned(text) {
  if (/გადატან|ექიმ|ავად/.test(text)) return 'რა თქმა უნდა, ნინო. გამომიგზავნე ექიმის ცნობის ფოტო და გამოცდას გადავიტან. ახალ თარიღს აპში ნახავ.';
  if (/ფოტო|ცნობის ფოტო/.test(text) || text === '') return 'მივიღე, მადლობა! გამოცდა გადატანილია. ახალი თარიღი „გამოცდების“ განყოფილებაში გამოჩნდება.';
  return 'მივიღე, ნინო. გადავამოწმებ და დღესვე მოგწერ.';
}
function autoManagerReply() {
  const t = myThread(), last = t.msgs.at(-1);
  setTimeout(() => { t.seenAt = Date.now(); save(); render(); }, 900);
  setTimeout(() => { ui.typing = 't-nino'; render(); }, 1600);
  later(4200, () => {
    ui.typing = null;
    const reply = last.img ? managerCanned('') : managerCanned(last.text || '');
    t.msgs.push({ from: 'manager', text: reply, ts: Date.now() });
    if (last.img) {
      const ex = S.exams.find(e => e.c === 'CS301'); if (ex && !ex.moved) { ex.ts += 7 * DAY; ex.moved = true; S.exams.sort((a, b) => a.ts - b.ts); }
      notify('მონაცემთა ბაზების გამოცდა გადაიტანეს. ახალი თარიღი გამოცდებშია.', 'exams');
    } else if (!(ui.stack.at(-1)?.v === 'chat')) notify(`${MANAGER.first}: ${reply.length > 60 ? `${reply.slice(0, 60)}…` : reply}`, 'chat');
  });
}
function studentSend(text, img) {
  const t = myThread(); t.msgs.push({ from: 'student', text, img, ts: Date.now() }); save(); render(); autoManagerReply();
}

/* ---------- Chats: manager, assistant and verified students ---------- */
const dmUnread = () => S.dms.reduce((a, d) => a + (d.unread || 0), 0);
const mgrUnread = () => { const t = myThread(), l = t.msgs.at(-1); return l.from === 'manager' && (!t.readAt || t.readAt < l.ts) ? 1 : 0; };
function vInbox() {
  const t = myThread(), lm = t.msgs.at(-1), la = S.ai.at(-1);
  return backBar('ჩატები') + `<div class="list"><button class="item" data-a="open" data-v="chat"><span class="avatar on">${esc(initials(MANAGER.name))}</span><span class="grow"><span class="row between"><span class="t">${esc(MANAGER.name)}</span><small>${fmtTime(lm.ts)}</small></span><small class="clamp">${esc(lm.text || 'ფოტო')}</small></span>${mgrUnread() ? '<span class="dot static">1</span>' : ''}</button>
  <button class="item" data-a="open" data-v="ai"><span class="avatar ai">${IC.ai}</span><span class="grow"><span class="t">AI ასისტენტი</span><small class="clamp">${esc(la?.text || 'ცნობა, კონსულტაცია, ბილეთი, გადახდა')}</small></span></button></div>
  <h2>სტუდენტები</h2><div class="list">${S.dms.map(d => { const l = d.msgs.at(-1); return `<button class="item" data-a="open" data-v="dm" data-id="${d.id}"><span class="avatar">${esc(initials(d.who))}</span><span class="grow"><span class="row between"><span class="t">${esc(d.who)}</span><small>${fmtTime(l.ts)}</small></span><small class="clamp">${l.me ? 'შენ: ' : ''}${esc(l.text)}</small></span>${d.unread ? `<span class="dot static">${d.unread}</span>` : ''}</button>`; }).join('')}</div>
  <p class="note">მიწერა შეგიძლია ნებისმიერ ვერიფიცირებულ სტუდენტს ბლოგის პოსტიდან.</p>`;
}
function vDm(id) {
  const d = S.dms.find(x => x.id === id); if (!d) return backBar('ჩატი');
  return `<div class="chat" id="chatlog">${d.msgs.map(m => `<div class="bub ${m.me ? 'me' : 'them'}">${nl(m.text)}<small>${fmtTime(m.ts)}</small></div>`).join('')}${ui.typing === id ? typing() : ''}</div>
  <form class="composer" data-f="dm" data-id="${id}"><textarea name="m" rows="1" placeholder="შეტყობინება" aria-label="შეტყობინება"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}

Object.assign(SUB, { chat: vChat, inbox: vInbox, dm: vDm });
Object.assign(F, {
  chat: f => { const m = f.elements.m.value.trim(); if (!m) return; f.elements.m.value = ''; studentSend(m); },
  dm: f => {
    const m = f.elements.m.value.trim(); if (!m) return; const d = S.dms.find(x => x.id === f.dataset.id);
    d.msgs.push({ me: true, text: m, ts: Date.now() }); save(); render();
    const replies = ['კარგი, ხვალ ლექციის შემდეგ ბიბლიოთეკასთან?', 'მადლობა! ბმულს აქვე გამოგიგზავნი.', 'სუპერ, შენი პროფილი ვნახე, SQL ზუსტად ის არის, რაც გვჭირდება.'];
    setTimeout(() => { ui.typing = d.id; render(); }, 900);
    later(2600, () => { ui.typing = null; d.msgs.push({ me: false, text: replies[d.msgs.filter(x => x.me).length % replies.length], ts: Date.now() }); if (ui.stack.at(-1)?.id !== d.id) { d.unread = (d.unread || 0) + 1; notify(`${d.who}: ახალი შეტყობინება`, 'dm', d.id); } });
  },
});
