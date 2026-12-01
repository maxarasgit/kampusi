// Relay checks with fresh keys and a fake Gemini: node tests/worker.mjs
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';

const ORIGIN = 'https://maxarasgit.github.io';
const pair = async () => {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { priv: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)), pub: k.publicKey };
};
const uni = await pair(), att = await pair();
let limited = false;
/* in-memory KV that records every write and its expiry */
const kv = new Map(), writes = [];
const PHOTOS = {
  get: async (k, type) => kv.has(k) ? (type === 'stream' ? new Blob([kv.get(k)]).stream() : kv.get(k).slice().buffer) : null,
  put: async (k, v, o) => { kv.set(k, new Uint8Array(v)); writes.push({ k, ttl: o.expirationTtl }); },
};
const env = { ORIGIN, PHOTOS, GEMINI_MODEL: 'flash-test', GEMINI_FALLBACK_MODEL: 'lite-test', GEMINI_KEY: 'key-test', UNI_KEY: uni.priv, ATT_KEY: att.priv, LIMITER: { limit: async () => ({ success: !limited }) } };

/* fake Gemini: one event split across two network chunks, then a second event */
let gemini = { status: 200 }, seen, tried = [];
globalThis.fetch = async (url, init) => {
  seen = { url, headers: init.headers, body: JSON.parse(init.body) };
  tried.push(url.match(/models\/([\w-]+):/)[1]);
  const status = gemini.sequence ? gemini.sequence.shift() : gemini.status;
  if (status !== 200) return new Response('no', { status });
  const ev = t => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })}\r\n\r\n`;
  const first = ev('გამარჯობა, '), parts = [first.slice(0, 20), first.slice(20), ev('ნინო.')];
  return new Response(new ReadableStream({ start(c) { parts.forEach(p => c.enqueue(new TextEncoder().encode(p))); c.close(); } }));
};

const call = (path, body, { origin = ORIGIN, method = 'POST' } = {}) => worker.fetch(new Request(`https://relay.test${path}`, { method, headers: origin ? { origin } : {}, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), env);
const b64u = bytes => { let s = ''; new Uint8Array(bytes).forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const jpeg = n => Uint8Array.from({ length: n }, (_, i) => i < 3 ? [0xff, 0xd8, 0xff][i] : i % 251);
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const open = async (tok, key) => {
  const [p, s] = tok.split('.');
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64u(s), unb64u(p)), 'signature verifies');
  return JSON.parse(new TextDecoder().decode(unb64u(p)));
};
const checks = [];
const check = (name, fn) => checks.push([name, fn]);

check('other origins and no origin are refused', async () => {
  assert.equal((await call('/ai', {}, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/ai', {}, { origin: null })).status, 403);
});
check('preflight answers with the allowed origin', async () => {
  const r = await call('/ai', null, { method: 'OPTIONS' });
  assert.equal(r.status, 204); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
});
check('unknown routes and GET are not found', async () => {
  assert.equal((await call('/nope', {})).status, 404);
  assert.equal((await call('/ai', null, { method: 'GET' })).status, 404);
});
check('rate limit refuses with 429', async () => {
  limited = true; const r = await call('/ai', { feature: 'tutor', input: 'x' }); limited = false;
  assert.equal(r.status, 429);
});
check('bad JSON, unknown feature, empty and oversized input are refused', async () => {
  assert.equal((await call('/ai', '{nope')).status, 400);
  assert.equal((await call('/ai', { feature: 'free', input: 'x' })).status, 400);
  assert.equal((await call('/ai', { feature: 'tutor', input: '  ' })).status, 400);
  assert.equal((await call('/ai', { feature: 'tutor', input: 'x'.repeat(9001) })).status, 413);
  assert.equal((await call('/ai', 'x'.repeat(20001))).status, 413);
});
check('AI streams Gemini text with the fixed system prompt and the secret key', async () => {
  const r = await call('/ai', { feature: 'tutor', input: 'კითხვა' });
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(await r.text(), 'გამარჯობა, ნინო.');
  assert.match(seen.url, /models\/flash-test:streamGenerateContent\?alt=sse$/);
  assert.equal(seen.headers['x-goog-api-key'], 'key-test');
  assert.match(seen.body.system_instruction.parts[0].text, /რეპეტიტორი/);
  assert.equal(seen.body.contents[0].parts[0].text, 'კითხვა');
});
check('assistant has its own fixed Georgian system prompt, and the question goes to Gemini as sent', async () => {
  const input = 'მონაცემები: ...\nსტუდენტის კითხვა: რა დროა?';
  const r = await call('/ai', { feature: 'assistant', input });
  assert.equal(r.status, 200); await r.text();
  assert.match(seen.body.system_instruction.parts[0].text, /ასისტენტი/);
  assert.match(seen.body.system_instruction.parts[0].text, /ტირე/);
  assert.equal(seen.body.contents[0].parts[0].text, input);
});
check('Gemini rate limit passes through as 429, other failures as 502', async () => {
  gemini = { status: 429 }; assert.equal((await call('/ai', { feature: 'assistant', input: 'x' })).status, 429);
  gemini = { status: 500 }; assert.equal((await call('/ai', { feature: 'assistant', input: 'x' })).status, 502);
  gemini = { status: 200 };
});
check('a busy Gemini is retried once, then the fallback model answers, still streaming', async () => {
  const ask = async sequence => { gemini = { sequence }; tried = []; const r = await call('/ai', { feature: 'tutor', input: 'x' }); return [r.status, tried.join(' '), await r.text()]; };
  assert.deepEqual(await ask([503, 200]), [200, 'flash-test flash-test', 'გამარჯობა, ნინო.']);
  assert.deepEqual(await ask([503, 429, 200]), [200, 'flash-test flash-test lite-test', 'გამარჯობა, ნინო.']);
  assert.deepEqual(await ask([500, 500, 503]), [502, 'flash-test flash-test lite-test', 'gemini 503']);
  assert.deepEqual(await ask([400]), [502, 'flash-test', 'gemini 400']);
  gemini = { status: 200 };
});
check('student ID: 10 minutes of codes, identity from the relay, choices from the student', async () => {
  const r = await (await call('/sign/id', { id: true, program: false, year: true, gpa: '3.45', h: 'abcdefghijklmnop', n: 'სხვა სახელი', s: 'FAKE' })).json();
  assert.equal(r.step, 30); assert.equal(r.tokens.length, 21);
  const now = Math.floor(Date.now() / 30000);
  for (const [w, tok] of r.tokens) {
    const o = await open(tok, uni.pub);
    assert.deepEqual(o, { k: 'i', n: 'ნინო ბერიძე', s: 'HZ-2023-0417', y: 'III კურსი', g: '3.45', d: w * 30 });
  }
  assert.equal(r.tokens[0][0], now);
  assert.equal((await call('/sign/id', { email: 'not an email' })).status, 400);
  assert.equal((await call('/sign/id', { gpa: '9.99' })).status, 400);
  assert.equal(writes.length, 0, 'no photo, nothing stored');
});
check('student ID photo: stored once under its hash, the signed code carries only the hash', async () => {
  const img = jpeg(7000), hash = b64u((await crypto.subtle.digest('SHA-256', img)).slice(0, 12));
  const r = await (await call('/sign/id', { id: true, img: b64u(img) })).json();
  assert.equal((await open(r.tokens[0][1], uni.pub)).h, hash);
  assert.deepEqual(writes, [{ k: hash, ttl: 30 * 86400 }]);
  await call('/sign/id', { id: true, img: b64u(img) });
  assert.equal(writes.length, 1, 'the same photo is not written twice');
  const got = await call(`/photo/${hash}`, null, { method: 'GET' });
  assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'image/jpeg'); assert.equal(got.headers.get('access-control-allow-origin'), ORIGIN);
  assert.deepEqual(new Uint8Array(await got.arrayBuffer()), img);
});
check('student ID photo: wrong type, oversized or malformed uploads are refused, and unknown photos are not found', async () => {
  const png = jpeg(500); png[0] = 0x89;
  for (const img of [b64u(png), b64u(jpeg(12001)), '!!', 42]) assert.equal((await call('/sign/id', { id: true, img })).status, 400);
  assert.equal((await call('/sign/id', { id: true, img: b64u(jpeg(40000)) })).status, 413, 'the body cap stops huge uploads first');
  assert.equal(writes.length, 1);
  assert.equal((await call('/photo/AAAAAAAAAAAAAAAA', null, { method: 'GET' })).status, 404);
  assert.equal((await call('/photo/short', null, { method: 'GET' })).status, 404);
  assert.equal((await call(`/photo/${writes[0].k}`, null, { method: 'GET', origin: 'https://evil.example' })).status, 403);
  assert.equal((await call(`/photo/${writes[0].k}`, {})).status, 404);
});
check('certificate: signed once with the relay clock and the student record', async () => {
  const before = Math.floor(Date.now() / 1000);
  const { tok } = await (await call('/sign/cert', { i: 'HZ-2026-123456', t: 0, u: -1, ut: 'კონფერენციისთვის', l: 1 })).json();
  const o = await open(tok, uni.pub);
  assert.equal(o.k, 'c'); assert.equal(o.n, 'ნინო ბერიძე'); assert.equal(o.ut, 'კონფერენციისთვის');
  assert.ok(o.d >= before && o.x === o.d + 90 * 86400);
  assert.equal((await call('/sign/cert', { i: 'HZ-2026-123456', t: 7, u: 0, l: 0 })).status, 400);
  assert.equal((await call('/sign/cert', { i: '<script>', t: 0, u: 0, l: 0 })).status, 400);
});
check('attendance: only known lectures in their rooms, signed with the attendance key', async () => {
  const t0 = performance.now();
  const r = await (await call('/sign/att', { c: 'CS301', r: '204' })).json();
  console.log(`  61 attendance codes signed in ${Math.round(performance.now() - t0)} ms`);
  assert.equal(r.step, 10); assert.equal(r.tokens.length, 61);
  const [w, tok] = r.tokens[5];
  assert.deepEqual(await open(tok, att.pub), { k: 'a', c: 'CS301', r: '204', t: w });
  await assert.rejects(open(tok, uni.pub), 'not valid under the university key');
  assert.equal((await call('/sign/att', { c: 'CS301', r: '999' })).status, 400);
  assert.equal((await call('/sign/att', { c: 'HACK', r: '204' })).status, 400);
});

check('recommendation letter: lecturer and course from the relay record, the text bound by its hash', async () => {
  const req = { i: '0b7e3c1a-52d4-4f0e-9a6b-1c2d3e4f5a6b', l: 'L1', c: 'CS210', p: 1, o: 'ბერლინის ტექნიკური უნივერსიტეტი', h: 'RridXM5N9fK3zoLxLBjLFQ' };
  const before = Math.floor(Date.now() / 1000);
  const { tok } = await (await call('/sign/letter', req)).json();
  const o = await open(tok, uni.pub);
  assert.deepEqual({ ...o, d: 0 }, { k: 'l', i: req.i, n: 'ნინო ბერიძე', s: 'HZ-2023-0417', l: 'ლევან კაპანაძე', t: 'ასოცირებული პროფესორი', c: 'ალგორითმები და მონაცემთა სტრუქტურები', p: 1, o: req.o, h: req.h, d: 0 });
  assert.ok(o.d >= before);
  await assert.rejects(open(tok, att.pub), 'not valid under the attendance key');
  const bad = patch => call('/sign/letter', { ...req, ...patch });
  for (const patch of [{ i: 'abc' }, { l: 'L9' }, { c: 'CS305' }, { c: 'NOPE' }, { p: 5 }, { p: '1' }, { o: 'x' }, { o: ' x ბერლინი' }, { o: 'x'.repeat(81) }, { h: 'short' }, { h: '!'.repeat(22) }]) assert.equal((await bad(patch)).status, 400, JSON.stringify(patch));
});
check('recommendation AI features have their own fixed system prompts', async () => {
  for (const [feature, word] of [['recoReason', 'მიზეზი'], ['recoLetter', 'სარეკომენდაციო წერილს']]) {
    assert.equal((await call('/ai', { feature, input: 'მონაცემები' })).status, 200);
    assert.match(seen.body.system_instruction.parts[0].text, new RegExp(word));
    assert.equal(seen.body.contents[0].parts[0].text, 'მონაცემები');
  }
});

let failed = 0;
for (const [name, fn] of checks) {
  try { await fn(); console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '\n     ', e.message); }
}
console.log(failed ? `${failed} failed` : `all ${checks.length} passed`);
process.exit(failed ? 1 : 0);
