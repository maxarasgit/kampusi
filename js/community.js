/* ---------- Student blog: team listings, university problems, questions, marketplace ---------- */
const BOARDS = [['all', 'ყველა'], ['team', 'გუნდები'], ['problem', 'პრობლემები'], ['q', 'კითხვები'], ['market', 'ნივთები']];
const BOARD_LABEL = { team: 'ვეძებ გუნდს', problem: 'უნივერსიტეტის პრობლემა', q: 'კითხვა', market: 'ნივთი' };
const PROBLEM_CATS = ['ინფრასტრუქტურა', 'სწავლება', 'კვება', 'ადმინისტრაცია', 'ციფრული სერვისები'];
const ESCALATE = 50;
const timeAgo = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'ახლახან' : m < 60 ? `${m} წთ` : m < 1440 ? `${Math.round(m / 60)} სთ` : fmtDate(ts); };
const isMine = p => p.author === myHandle();
const problemStatus = p => p.official ? '<span class="pill ok">უნივერსიტეტმა უპასუხა</span>' : p.likes >= ESCALATE ? '<span class="pill blue">გადაეგზავნა ადმინისტრაციას</span>' : `<span class="pill">${ESCALATE - p.likes} ხმა ადმინისტრაციამდე</span>`;
function postActions(p) {
  return `<div class="post-actions"><button class="pa${p.liked ? ' on' : ''}" data-a="like" data-id="${p.id}" aria-pressed="${!!p.liked}">${p.board === 'problem' ? IC.up : IC.heart}<span>${p.board === 'problem' ? `მეც, ${p.likes}` : p.likes}</span></button>
  <button class="pa" data-a="open" data-v="post" data-id="${p.id}">${IC.chat}<span>${p.replies.length}</span></button>
  ${isMine(p) ? '' : `<button class="pa" data-a="dmStart" data-id="${p.id}">${IC.send}<span>მიწერა</span></button>`}</div>`;
}
function postCard(p) {
  return `<article class="card post"><div class="row"><span class="avatar sm">${esc(initials(p.author))}</span><span class="grow who"><b>${esc(p.author)}</b><small>${esc(UNIS[p.uni])}</small></span><small class="when">${timeAgo(p.ts)}</small></div>
  <button class="post-body" data-a="open" data-v="post" data-id="${p.id}"><span class="kind kind-${p.board}">${BOARD_LABEL[p.board]}</span><h3>${esc(p.title)}</h3><p class="clamp3">${esc(p.text)}</p></button>
  ${p.roles ? `<div class="roles">${p.roles.map(r => `<span class="role${r.taken ? ' taken' : ''}">${r.taken ? IC.check : ''}${esc(r.r)}</span>`).join('')}${p.event ? `<small>${esc(p.event)}</small>` : ''}</div>` : ''}
  ${p.board === 'problem' ? `<div class="row between"><small>${esc(p.cat)}</small>${problemStatus(p)}</div>` : ''}
  ${postActions(p)}</article>`;
}
function vCommunity() {
  const b = ui.board || 'all', sort = ui.blogSort || 'new';
  const list = S.posts.filter(p => b === 'all' || p.board === b).sort((x, y) => sort === 'top' ? (y.likes + y.replies.length * 2) - (x.likes + x.replies.length * 2) : y.ts - x.ts);
  return backBar('სტუდენტური ბლოგი') + `<p class="sub">გუნდები, უნივერსიტეტის პრობლემები და კითხვები. წერენ მხოლოდ ვერიფიცირებული სტუდენტები.</p>
  <button class="compose" data-a="open" data-v="postNew">${myAvatar('sm')}<span class="grow">რას ეძებ ან რა გაწუხებს?</span><span class="pill blue">დაწერე</span></button>
  <div class="chips-row">${BOARDS.map(([v, l]) => `<button class="chip${v === b ? ' on' : ''}" data-a="board" data-v="${v}">${l}</button>`).join('')}</div>
  <div class="sort-row"><button class="${sort === 'new' ? 'on' : ''}" data-a="blogSort" data-v="new">ახალი</button><button class="${sort === 'top' ? 'on' : ''}" data-a="blogSort" data-v="top">პოპულარული</button></div>
  ${b === 'problem' ? `<div class="notice neutral">პრობლემა, რომელიც ${ESCALATE} ხმას მიიღებს, ავტომატურად გადაეგზავნება ადმინისტრაციას. პასუხი აქვე გამოჩნდება.</div>` : ''}
  <div class="stack">${list.map(postCard).join('') || '<div class="card empty">აქ ჯერ არაფერია. დაწერე პირველი.</div>'}</div>`;
}
function vPost(id) {
  const p = S.posts.find(x => x.id === id); if (!p) return backBar('პოსტი');
  return backBar(BOARD_LABEL[p.board]) + `<article class="card post full"><div class="row"><span class="avatar">${esc(initials(p.author))}</span><span class="grow who"><b>${esc(p.author)} <span class="verified" title="ვერიფიცირებული სტუდენტი">${check()}</span></b><small>${esc(p.program)}</small><small>${esc(UNIS[p.uni])}</small></span></div>
  <h2>${esc(p.title)}</h2><p>${nl(p.text)}</p><small>${fmtDate(p.ts)}, ${fmtTime(p.ts)}${p.cat ? `, ${esc(p.cat)}` : ''}</small>
  ${p.roles ? `<div class="divider"><span class="grow"><b>გუნდს სჭირდება</b>${p.event ? `<small>${esc(p.event)}</small>` : ''}</span><div class="role-list">${p.roles.map((r, i) => `<div class="role-row"><span class="grow"><b>${esc(r.r)}</b><small>${r.taken ? 'შევსებულია' : 'თავისუფალია'}</small></span>${r.taken ? `<span class="ok-ic">${IC.check}</span>` : isMine(p) ? '' : `<button class="btn sm" data-a="joinRole" data-id="${p.id}" data-i="${i}">მინდა</button>`}</div>`).join('')}</div></div>` : ''}
  ${p.board === 'problem' ? `<div class="divider row between"><span class="grow"><b>${p.likes} სტუდენტი</b><small>აწყდება ამავე პრობლემას</small></span>${problemStatus(p)}</div>` : ''}
  ${postActions(p)}</article>
  ${p.official ? `<div class="card official"><div class="row"><span class="mk" aria-hidden="true">კ</span><span class="grow"><b>${esc(p.official.from)}</b><small>ოფიციალური პასუხი, ${fmtDate(p.official.ts)}</small></span></div><p>${nl(p.official.text)}</p></div>` : ''}
  <h2>კომენტარები<span class="count ok">${p.replies.length}</span></h2>
  ${p.replies.length ? `<div class="list">${p.replies.map((r, i) => `<div class="item comment"><span class="avatar sm">${esc(initials(r.author))}</span><span class="grow"><span class="row between"><span class="t">${esc(r.author)}</span><small>${timeAgo(r.ts)}</small></span><small>${esc(UNIS[r.uni])}</small><p class="reply">${nl(r.text)}</p><button class="pa sm${r.liked ? ' on' : ''}" data-a="likeReply" data-id="${p.id}" data-i="${i}">${IC.heart}<span>${r.likes || 0}</span></button></span></div>`).join('')}</div>` : '<div class="card empty">ჯერ კომენტარი არ არის. დაწერე პირველი.</div>'}
  <form class="composer" data-f="reply" data-id="${id}"><textarea name="m" rows="1" placeholder="კომენტარი" aria-label="კომენტარი"></textarea><button class="icon-btn send" aria-label="გაგზავნა">${IC.send}</button></form>`;
}
function vPostNew() {
  const t = ui.newKind || (ui.board && ui.board !== 'all' ? ui.board : 'team');
  return backBar('ახალი პოსტი') + `<div class="chips-row">${BOARDS.slice(1).map(([v, l]) => `<button class="chip${v === t ? ' on' : ''}" data-a="newKind" data-v="${v}">${l}</button>`).join('')}</div>
  <form class="card" data-f="post2" data-kind="${t}"><label for="pt2">სათაური</label><input id="pt2" name="title" required maxlength="90" placeholder="${t === 'team' ? 'მაგ.: ჰაკათონისთვის ვეძებ დიზაინერს' : t === 'problem' ? 'მაგ.: სამკითხველო დარბაზში ადგილი არ არის' : t === 'market' ? 'მაგ.: ვყიდი სახელმძღვანელოს' : 'მაგ.: ვინ გაიარა ეს საგანი?'}">
  <label for="pb3">ტექსტი</label><textarea id="pb3" name="text" required maxlength="1200" placeholder="${t === 'problem' ? 'აღწერე, რა ხდება, როდის და ვის აწუხებს' : 'დეტალები'}"></textarea>
  ${t === 'team' ? '<label for="pr">ვის ეძებ</label><input id="pr" name="roles" required placeholder="მაგ.: დიზაინერი, React, SQL"><label for="pe2">რისთვის</label><input id="pe2" name="event" placeholder="ჰაკათონი, პროექტი ან კონკურსი">' : ''}
  ${t === 'problem' ? `<label for="pc">კატეგორია</label><select id="pc" name="cat">${PROBLEM_CATS.map(c => `<option>${c}</option>`).join('')}</select>` : ''}
  <button class="btn block">გამოქვეყნება</button></form>
  <p class="note">პოსტთან ჩანს შენი სახელი და უნივერსიტეტი. ასე აქ ყალბი ანგარიშები და სპამი არ არის.</p>`;
}
function blogPreview() {
  const top = [...S.posts].sort((a, b) => (b.likes + b.replies.length * 2) - (a.likes + a.replies.length * 2)).slice(0, 1);
  return `<h2>ბლოგში პოპულარული<button class="more" data-a="open" data-v="community">ყველა</button></h2><div class="stack">${top.map(postCard).join('')}</div>`;
}
function openDm(p, text) {
  const key = p.author.replace(/\.$/, '');
  let d = S.dms.find(x => x.who.startsWith(key));
  if (!d) { d = { id: uid(), who: p.author, uni: p.uni, msgs: [], unread: 0 }; S.dms.unshift(d); }
  save(); go('dm', d.id);
  if (text) F.dm({ elements: { m: { value: text } }, dataset: { id: d.id } });
}

Object.assign(SUB, { community: vCommunity, post: vPost, postNew: vPostNew });
Object.assign(A, {
  board: el => { ui.board = el.dataset.v; render(); },
  blogSort: el => { ui.blogSort = el.dataset.v; render(); },
  newKind: el => { ui.newKind = el.dataset.v; render(); },
  like: el => {
    const p = S.posts.find(x => x.id === el.dataset.id); p.liked = !p.liked; p.likes += p.liked ? 1 : -1;
    if (p.board === 'problem' && p.liked && p.likes === ESCALATE) notify('შენი ხმით პრობლემა ადმინისტრაციას გადაეგზავნა', 'post', p.id);
    buzz(); save(); render();
  },
  likeReply: el => { const r = S.posts.find(x => x.id === el.dataset.id).replies[+el.dataset.i]; r.liked = !r.liked; r.likes = (r.likes || 0) + (r.liked ? 1 : -1); save(); render(); },
  dmStart: el => openDm(S.posts.find(x => x.id === el.dataset.id)),
  joinRole: el => { const p = S.posts.find(x => x.id === el.dataset.id), r = p.roles[+el.dataset.i]; openDm(p, `გამარჯობა! „${p.title}“ ვნახე. ${r.r}-ის როლზე მინდა გუნდში. ჩემი ვერიფიცირებული უნარები პროფილზეა.`); },
});
Object.assign(F, {
  reply: f => { const m = f.elements.m.value.trim(); if (!m) return; const p = S.posts.find(x => x.id === f.dataset.id); p.replies.push({ author: myHandle(), uni: 'DU', text: m, ts: Date.now(), likes: 0 }); save(); render();
    if (!isMine(p)) later(4000, () => { p.replies.push({ author: p.author, uni: p.uni, text: 'მადლობა, კარგი აზრია! პირადში მოგწერ.', ts: Date.now(), likes: 0 }); pushNotif(`${p.author}-მ გიპასუხა: ${p.title}`, 'post', p.id); }); },
  post2: f => {
    const kind = f.dataset.kind, title = f.elements.title.value.trim(), text = f.elements.text.value.trim(); if (!title || !text) return;
    const p = { id: uid(), board: kind, title, text, author: myHandle(), uni: 'DU', program: `ინფორმატიკა, ${ME.year}`, ts: Date.now(), likes: 0, replies: [] };
    if (kind === 'team') { p.roles = f.elements.roles.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 6).map(r => ({ r, taken: false })); p.event = f.elements.event.value.trim(); }
    if (kind === 'problem') { p.cat = f.elements.cat.value; p.likes = 1; p.liked = true; }
    S.posts.unshift(p); ui.board = kind; ui.newKind = null; save(); land('post', p.id); toast('გამოქვეყნდა');
    later(5000, () => { if (kind === 'problem') p.likes += 23; p.replies.push({ author: 'ლევანი რ.', uni: 'DU', text: kind === 'team' ? 'მაინტერესებს, პირადში მოგწერე.' : kind === 'problem' ? 'მეც იგივე მაქვს, ყოველ დღე.' : 'კარგი კითხვაა, მეც მაინტერესებს.', ts: Date.now(), likes: 0 }); pushNotif(`ახალი კომენტარი: ${p.title}`, 'post', p.id); });
  },
});
