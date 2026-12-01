// Relay checks with fresh keys and a fake Gemini: node tests/worker.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker/src/index.js';

const ORIGIN = 'https://maxarasgit.github.io';
const pair = async () => {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { priv: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)), pub: k.publicKey };
};
/* the relay's one line per model attempt goes to lines, so the run stays readable */
const lines = [], consoleLog = console.log;
console.log = (...a) => typeof a[0] === 'string' && a[0].startsWith('ai ') ? lines.push(a[0]) : consoleLog(...a);
/* a clock the fake Gemini can move forward, to test the time budgets without waiting */
let clock = 0; const realNow = Date.now; Date.now = () => realNow() + clock;
const uni = await pair(), att = await pair();
let limited = false;
/* in-memory KV that records every write and its expiry */
const kv = new Map(), writes = [];
const PHOTOS = {
  get: async (k, type) => kv.has(k) ? (type === 'stream' ? new Blob([kv.get(k)]).stream() : kv.get(k).slice().buffer) : null,
  put: async (k, v, o) => { kv.set(k, new Uint8Array(v)); writes.push({ k, ttl: o.expirationTtl }); },
};
/* in-memory KV for answers, used-up models and the model list, and the Worker's waitUntil */
const state = new Map(), stateWrites = [], pending = [];
const STATE = {
  get: async (k, type) => state.has(k) ? (type === 'json' ? JSON.parse(state.get(k)) : state.get(k)) : null,
  put: async (k, v, o) => { state.set(k, v); stateWrites.push({ k, ttl: o.expirationTtl }); },
};
const ctx = { waitUntil: p => { pending.push(p); } };
const settle = async () => { while (pending.length) await pending.shift(); };
const env = { ORIGIN, PHOTOS, STATE, GEMINI_MODELS: 'flash-a, flash-b,gemma-c', GEMINI_KEY: 'key-test', UNI_KEY: uni.priv, ATT_KEY: att.priv, LIMITER: { limit: async () => ({ success: !limited }) } };

/* fake Gemini: one event split across two network chunks, then a second event. gemini maps a model to the status it answers
   (an object adds a delay before answering, a stall that gives no words, or takes: milliseconds on the clock; 'empty' ends at once); text replaces the answer.
   The model list comes in two pages. */
let gemini = {}, text = '', seen, tried = [], sent = [];
const listPages = [
  { models: [{ name: 'models/flash-a', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-9-flash-extra', supportedGenerationMethods: ['generateContent', 'countTokens'] }, { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }, { name: 'models/gemini-9-pro', supportedGenerationMethods: ['generateContent'] }], nextPageToken: 'p2' },
  { models: ['gemini-9-flash-image', 'gemini-9-flash-live', 'gemini-robotics-er-9', 'gemini-9-flash-tts', 'gemini-9-native-audio', 'gemini-9-computer-use', 'gemma-9-it'].map(n => ({ name: `models/${n}`, supportedGenerationMethods: ['generateContent'] })) },
];
let listCalls = 0;
/* Gemini's 429 names the quota it hit */
const limit = quotaId => ({ status: 429, body: { error: { code: 429, status: 'RESOURCE_EXHAUSTED', details: [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests', quotaId }] }] } } });
const DAILY = limit('GenerateRequestsPerDayPerProjectPerModel-FreeTier'), MINUTE = limit('GenerateRequestsPerMinutePerProjectPerModel-FreeTier');
globalThis.fetch = async (url, init) => {
  if (url.includes('?pageSize')) { if (!url.includes('pageToken')) listCalls++; return Response.json(listPages[url.includes('pageToken=p2') ? 1 : 0]); }
  const model = url.match(/models\/([\w.-]+):/)[1], answer = gemini[model] ?? 200, status = typeof answer === 'number' ? answer : answer.status ?? 200;
  seen = { url, headers: init.headers, body: JSON.parse(init.body) };
  tried.push(model); sent.push({ model, config: seen.body.generationConfig });
  clock += answer.takes || 0;
  if (answer.delay) await new Promise((ok, no) => { const t = setTimeout(ok, answer.delay); init.signal.addEventListener('abort', () => { clearTimeout(t); no(new Error('aborted')); }); });
  if (answer.stall) return new Response(new ReadableStream({ start(c) { init.signal.addEventListener('abort', () => c.error(new Error('aborted'))); } }));
  if (answer === 'empty') return new Response(new ReadableStream({ start(c) { c.close(); } }));
  if (status !== 200) return new Response(answer.body ? JSON.stringify(answer.body) : 'no', { status });
  const ev = t => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })}\r\n\n`;
  const first = ev(text || 'გამარჯობა, '), parts = [first.slice(0, 20), first.slice(20), ev(text ? '' : 'ნინო.')];
  return new Response(new ReadableStream({ start(c) { parts.forEach(p => c.enqueue(new TextEncoder().encode(p))); c.close(); } }));
};

const call = (path, body, { origin = ORIGIN, method = 'POST' } = {}) => worker.fetch(new Request(`https://relay.test${path}`, { method, headers: origin ? { origin } : {}, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), env, ctx);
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
  assert.equal((await call('/ai', 'x'.repeat(81001))).status, 413);
  assert.equal((await call('/sign/att', 'x'.repeat(20001))).status, 413, 'the other routes keep the small body cap');
});
const QUICK_FEATURES = ['tutor', 'interview', 'assistant', 'recoReason', 'cvAbout'], LONG_FEATURES = ['copilot', 'abroadLetter', 'jobLetter', 'interviewReview', 'recoLetter'];
check('input caps: 9,000 characters for quick features, 40,000 for the long generations', async () => {
  for (const feature of QUICK_FEATURES) {
    assert.equal((await call('/ai', { feature, input: 'x'.repeat(9000) })).status, 200, feature);
    assert.equal((await call('/ai', { feature, input: 'x'.repeat(9001) })).status, 413, feature);
  }
  for (const feature of LONG_FEATURES) {
    assert.equal((await call('/ai', { feature, input: 'ა'.repeat(40000) })).status, 200, feature);
    assert.equal((await call('/ai', { feature, input: 'ა'.repeat(40001) })).status, 413, feature);
  }
  assert.equal((await call('/ai', { feature: 'copilot', input: '"'.repeat(40000) })).status, 200, 'a body full of escapes still reaches the input check');
});
check('the app trims a transcript under the relay cap, with room for the course details', async () => {
  const appSrc = fs.readFileSync(new URL('../js/copilot.js', import.meta.url), 'utf8'), relaySrc = fs.readFileSync(new URL('../worker/src/index.js', import.meta.url), 'utf8');
  const trim = Number(appSrc.match(/LEC_AI_MAX = (\d+)/)[1]), cap = Number(relaySrc.match(/MAX_INPUT_LONG = (\d+)/)[1]);
  assert.ok(trim <= cap - 1000 && trim > 9000);
});
check('every /ai request refused before a model is tried logs a line: reason, feature, size', async () => {
  const rejected = async (path, body, opts) => { lines.length = 0; const r = await call(path, body, opts); return [r.status, ...lines]; };
  assert.deepEqual(await rejected('/ai', { feature: 'copilot', input: 'ა'.repeat(40001) }), [413, 'ai rejected status=413 reason=input-too-long feature=copilot size=40001']);
  assert.deepEqual(await rejected('/ai', { feature: 'tutor', input: 'x'.repeat(9001) }), [413, 'ai rejected status=413 reason=input-too-long feature=tutor size=9001']);
  assert.deepEqual(await rejected('/ai', { feature: 'free', input: 'x' }), [400, 'ai rejected status=400 reason=feature feature=unknown size=1']);
  assert.deepEqual(await rejected('/ai', { feature: 'copilot', input: '  ' }), [400, 'ai rejected status=400 reason=input feature=copilot size=2']);
  assert.deepEqual(await rejected('/ai', 'x'.repeat(81001)), [413, 'ai rejected status=413 reason=body-too-long feature=unknown size=81001']);
  assert.deepEqual(await rejected('/ai', '{nope'), [400, 'ai rejected status=400 reason=json feature=unknown size=5']);
  limited = true; const slow = await rejected('/ai', { feature: 'copilot', input: 'x' }); limited = false;
  assert.equal(slow[0], 429); assert.match(slow[1], /^ai rejected status=429 reason=rate-limit feature=unknown size=\d+$/);
  const evil = await rejected('/ai', { feature: 'copilot', input: 'x' }, { origin: 'https://evil.example' });
  assert.equal(evil[0], 403); assert.match(evil[1], /^ai rejected status=403 reason=origin-https:\/\/evil\.example feature=unknown size=\d+$/);
  assert.deepEqual(await rejected('/sign/att', 'x'.repeat(20001)), [413], 'other routes are not logged as AI');
  const broken = env.STATE; env.STATE = null;
  const failed = await rejected('/ai', { feature: 'copilot', input: 'xyz' });
  assert.equal(failed[0], 500); assert.match(failed[1], /^ai rejected status=500 reason=error-\S+ feature=copilot size=3$/, 'an unexpected error is no longer silent');
  env.STATE = broken;
});
check('AI streams Gemini text with the fixed system prompt and the secret key', async () => {
  const r = await call('/ai', { feature: 'tutor', input: 'კითხვა' });
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(await r.text(), 'გამარჯობა, ნინო.');
  assert.match(seen.url, /models\/flash-a:streamGenerateContent\?alt=sse$/);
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
const ask = async (input = 'კითხვა', feature = 'tutor') => { tried = []; lines.length = 0; const r = await call('/ai', { feature, input }); const out = [r.status, tried.join(' '), await r.text()]; await settle(); return out; };
const spentKeys = () => [...state.keys()].filter(k => k.startsWith('spent:'));
check('a model that answers 500 or 503 hands over to the next one, and is not marked', async () => {
  gemini = { 'flash-a': 500, 'flash-b': 503 };
  assert.deepEqual(await ask(), [200, 'flash-a flash-b gemma-c', 'გამარჯობა, ნინო.']);
  assert.deepEqual(spentKeys(), []);
  assert.deepEqual(await ask('ახალი კითხვა'), [200, 'flash-a flash-b gemma-c', 'გამარჯობა, ნინო.']);
});
check('a per-day 429 marks the model used up for the Pacific day, and later requests skip it at once', async () => {
  gemini = { 'flash-a': DAILY };
  assert.deepEqual(await ask('ერთი'), [200, 'flash-a flash-b', 'გამარჯობა, ნინო.']);
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  assert.deepEqual(spentKeys(), [`spent:${day}`]);
  assert.deepEqual(JSON.parse(state.get(`spent:${day}`)), { 'flash-a': { state: 'quota' } });
  assert.deepEqual(await ask('ორი'), [200, 'flash-b', 'გამარჯობა, ნინო.']);
  /* the next Pacific day starts with a clean slate */
  state.set('spent:2000-01-01', state.get(`spent:${day}`)); state.delete(`spent:${day}`);
  assert.deepEqual(await ask('სამი'), [200, 'flash-a flash-b', 'გამარჯობა, ნინო.']);
});
check('a per-minute 429, or one that does not say, skips the model for 60 seconds only', async () => {
  for (const answer of [MINUTE, 429, { status: 429, body: { error: { details: [] } } }]) {
    state.clear(); state.set('models', '[]'); gemini = { 'flash-a': answer };
    const before = Date.now();
    assert.deepEqual(await ask('ერთი'), [200, 'flash-a flash-b', 'გამარჯობა, ნინო.']);
    const mark = JSON.parse(state.get(spentKeys()[0]))['flash-a'];
    assert.equal(mark.state, 'busy'); assert.ok(mark.until >= before + 60000 && mark.until <= Date.now() + 60000);
    assert.deepEqual(await ask('ორი'), [200, 'flash-b', 'გამარჯობა, ნინო.']);
    assert.equal((await (await call('/models', null, { method: 'GET' })).json()).models[0].state, 'busy');
    /* a minute later the model is tried again, and the old mark is dropped when it is marked anew */
    const marks = JSON.parse(state.get(spentKeys()[0])); marks['flash-a'].until = Date.now() - 1; state.set(spentKeys()[0], JSON.stringify(marks));
    assert.deepEqual(await ask('სამი'), [200, 'flash-a flash-b', 'გამარჯობა, ნინო.']);
    assert.equal((await (await call('/models', null, { method: 'GET' })).json()).models[0].state, 'busy');
  }
  state.clear(); state.set('models', '[]'); gemini = { 'flash-a': MINUTE }; await ask('ერთი');
  const marks = JSON.parse(state.get(spentKeys()[0])); marks['flash-a'].until = Date.now() - 1; state.set(spentKeys()[0], JSON.stringify(marks));
  assert.equal((await (await call('/models', null, { method: 'GET' })).json()).models[0].state, 'ready');
});
check('a model Google does not know (404) is marked missing and skipped', async () => {
  gemini = { 'flash-a': 404 };
  await ask('ერთი'); assert.deepEqual(JSON.parse(state.get(spentKeys()[0])), { 'flash-a': { state: 'missing' } });
  assert.deepEqual(await ask('ორი'), [200, 'flash-b', 'გამარჯობა, ნინო.']);
});
check('only when every model has failed does the relay refuse', async () => {
  gemini = { 'flash-a': 503, 'flash-b': 500, 'gemma-c': 503 };
  assert.deepEqual(await ask(), [502, 'flash-a flash-b gemma-c', 'gemini 503']);
  gemini = { 'flash-a': DAILY, 'flash-b': MINUTE, 'gemma-c': DAILY };
  assert.deepEqual(await ask('ორი'), [429, 'flash-a flash-b gemma-c', 'gemini 429']);
  assert.deepEqual(await ask('სამი'), [429, '', 'gemini 429'], 'every model is used up: nothing is called');
  assert.deepEqual([...state.keys()].filter(k => k.startsWith('ai:')), [], 'a failure is never cached');
});
const models = async () => (await (await call('/models', null, { method: 'GET' })).json()).models.map(m => `${m.model} ${m.state}`).join(', ');
const expire = model => { const k = spentKeys()[0], marks = JSON.parse(state.get(k)); marks[model].until = Date.now() - 1; state.set(k, JSON.stringify(marks)); };
check('first words: a quick feature gives a model 3.5 seconds, a long one 10; a model that times out is marked slow for 10 minutes', async () => {
  gemini = { 'flash-a': { stall: true } };
  const t = Date.now(), quick = await ask('ერთი', 'assistant');
  assert.deepEqual(quick, [200, 'flash-a flash-b', 'გამარჯობა, ნინო.']);
  assert.ok(Date.now() - t >= 3400 && Date.now() - t < 5500);
  assert.match(lines[0], /^ai feature=assistant model=flash-a status=timeout ms=3[5-9]\d\d cache=miss mark=slow$/);
  const mark = JSON.parse(state.get(spentKeys()[0]))['flash-a'];
  assert.equal(mark.state, 'slow'); assert.ok(mark.until >= t + 600000 && mark.until <= Date.now() + 600000, 'ten minutes');
  assert.equal(await models(), 'flash-a slow, flash-b ready, gemma-c ready');
  assert.deepEqual(await ask('ერთი-ბ', 'assistant'), [200, 'flash-b', 'გამარჯობა, ნინო.'], 'later requests skip the slow model at once');
  expire('flash-a'); assert.equal(await models(), 'flash-a ready, flash-b ready, gemma-c ready');
  gemini = { 'flash-a': { delay: 4500 } };
  assert.deepEqual(await ask('ორი', 'copilot'), [200, 'flash-a', 'გამარჯობა, ნინო.']);
  assert.match(lines[0], /^ai feature=copilot model=flash-a status=200 ms=4[5-9]\d\d cache=miss$/);
});
check('time budget: quick features stop trying after 7.5 seconds, long ones after 25', async () => {
  const slow = ms => ({ 'flash-a': { status: 503, takes: ms }, 'flash-b': { status: 503, takes: ms }, 'gemma-c': { status: 503, takes: ms } });
  for (const feature of ['assistant', 'tutor', 'interview', 'recoReason', 'cvAbout']) { gemini = slow(4000); assert.deepEqual(await ask(feature, feature), [502, 'flash-a flash-b', 'gemini 503'], feature); }
  for (const feature of ['copilot', 'abroadLetter', 'jobLetter', 'interviewReview', 'recoLetter']) {
    gemini = slow(4000); assert.deepEqual(await ask(feature, feature), [502, 'flash-a flash-b gemma-c', 'gemini 503'], feature);
    gemini = slow(13000); assert.deepEqual(await ask(feature, feature), [502, 'flash-a flash-b', 'gemini 503'], feature);
  }
});
check('a timeout cut short by the end of the budget does not mark the model slow, and slow models are the last resort', async () => {
  gemini = { 'flash-a': { status: 503, takes: 7000 }, 'flash-b': { stall: true } };
  assert.deepEqual(await ask('ერთი'), [502, 'flash-a flash-b', 'gemini 504']);
  assert.deepEqual(spentKeys(), [], 'flash-b had only half a second left');
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), slow = { state: 'slow', until: Date.now() + 600000 };
  gemini = {};
  state.set(`spent:${day}`, JSON.stringify({ 'flash-a': slow, 'flash-b': slow, 'gemma-c': slow }));
  assert.deepEqual(await ask('ორი'), [200, 'flash-a', 'გამარჯობა, ნინო.'], 'every model is slow: they are tried anyway');
  state.set(`spent:${day}`, JSON.stringify({ 'flash-a': { state: 'quota' }, 'flash-b': slow, 'gemma-c': { state: 'quota' } }));
  assert.deepEqual(await ask('სამი'), [200, 'flash-b', 'გამარჯობა, ნინო.'], 'a slow model is tried before giving up, a used-up one never');
});
check('the app waits longer than the relay for the same features', async () => {
  const relaySrc = fs.readFileSync(new URL('../worker/src/index.js', import.meta.url), 'utf8'), appSrc = fs.readFileSync(new URL('../js/ai.js', import.meta.url), 'utf8');
  const list = src => src.match(/(?:LONG_FEATURES|AI_LONG) = new Set\(\[([^\]]+)\]/)[1];
  assert.equal(list(appSrc), list(relaySrc));
  assert.ok(Number(appSrc.match(/RELAY_WAIT_LONG = (\d+)/)[1]) > Number(relaySrc.match(/LONG = \{ total: (\d+)/)[1]));
  assert.ok(Number(appSrc.match(/RELAY_WAIT = (\d+)/)[1]) > Number(relaySrc.match(/QUICK = \{ total: (\d+)/)[1]));
});
check('thinking is off or at its minimum, and only where the model takes the setting', async () => {
  env.GEMINI_MODELS = 'gemini-3.5-flash,gemini-2.5-flash-lite,gemini-2.0-flash,gemma-4-31b-it,gemini-flash-latest';
  try {
    gemini = Object.fromEntries(env.GEMINI_MODELS.split(',').map(m => [m, 503])); sent = [];
    await ask();
    assert.deepEqual(sent.map(x => x.model), env.GEMINI_MODELS.split(','));
    const base = { maxOutputTokens: 2048, temperature: 0.6 };
    assert.deepEqual(sent.map(x => x.config), [{ ...base, thinkingConfig: { thinkingLevel: 'minimal' } }, { ...base, thinkingConfig: { thinkingBudget: 0 } }, base, base, base]);
  } finally { env.GEMINI_MODELS = 'flash-a, flash-b,gemma-c'; }
});
check('every model attempt logs one line: model, status, milliseconds and cache', async () => {
  gemini = { 'flash-a': 503 }; await ask('ერთი');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^ai feature=tutor model=flash-a status=503 ms=\d+ cache=miss$/); assert.match(lines[1], /^ai feature=tutor model=flash-b status=200 ms=\d+ cache=miss$/);
  await ask('ერთი');
  assert.equal(lines.length, 1); assert.match(lines[0], /^ai feature=tutor model=flash-b status=200 ms=\d+ cache=hit$/);
  gemini = { 'flash-a': DAILY, 'flash-b': 'empty' }; await ask('ორი');
  assert.match(lines[0], /^ai feature=tutor model=flash-a status=429 ms=\d+ cache=miss mark=quota$/); assert.match(lines[1], /^ai feature=tutor model=flash-b status=empty ms=\d+ cache=miss$/);
  assert.match(lines[2], /^ai feature=tutor model=gemma-c status=200 /);
  state.clear(); state.set('models', '[]'); gemini = { 'flash-a': MINUTE }; await ask('სამი'); assert.match(lines[0], /status=429 .* mark=busy$/);
});
check('Gemma takes the system prompt at the start of the user text, Gemini takes it as a system instruction', async () => {
  gemini = { 'flash-a': 503, 'flash-b': 503 };
  await ask('კითხვა');
  assert.equal(seen.body.system_instruction, undefined);
  assert.equal(seen.body.contents.length, 1);
  assert.match(seen.body.contents[0].parts[0].text, /^შენ ხარ AI რეპეტიტორი[^]*\n\nკითხვა$/);
  gemini = {}; await ask('სხვა');
  assert.match(seen.body.system_instruction.parts[0].text, /რეპეტიტორი/);
  assert.equal(seen.body.contents[0].parts[0].text, 'სხვა');
});
check('answers are cached for 24 hours and stream again from the cache with the same effect', async () => {
  text = 'ახალი ცოდნა. '.repeat(40);
  const first = await call('/ai', { feature: 'tutor', input: 'კეში' });
  assert.equal(first.headers.get('x-cache'), 'miss'); assert.equal(first.headers.get('x-model'), 'flash-a');
  assert.equal(first.headers.get('access-control-expose-headers'), 'x-cache, x-model');
  const live = await first.text(); await settle();
  assert.equal(live, text); assert.equal(stateWrites.filter(w => w.k.startsWith('ai:')).length, 1); assert.equal(stateWrites.find(w => w.k.startsWith('ai:')).ttl, 86400);
  tried = []; text = 'other';
  const again = await call('/ai', { feature: 'tutor', input: 'კეში' });
  assert.equal(again.headers.get('x-cache'), 'hit'); assert.equal(again.headers.get('x-model'), 'flash-a');
  const chunks = []; for await (const c of again.body) chunks.push(c);
  assert.ok(chunks.length > 5, 'streams in steps'); assert.equal(new TextDecoder().decode(await new Blob(chunks).arrayBuffer()), live);
  assert.deepEqual(tried, [], 'Gemini is not called');
  assert.equal((await call('/ai', { feature: 'assistant', input: 'კეში' })).headers.get('x-cache'), 'miss', 'the feature is part of the key');
  text = '';
});
check('model list: other free text models are added after the chain once Google lists them, once a day', async () => {
  state.delete('models');
  assert.deepEqual(await ask('ერთი'), [200, 'flash-a', 'გამარჯობა, ნინო.']); assert.equal(listCalls, 1);
  assert.equal(stateWrites.find(w => w.k === 'models').ttl, 86400);
  assert.deepEqual(JSON.parse(state.get('models')), ['flash-a', 'gemini-9-flash-extra', 'gemma-9-it']);
  gemini = { 'flash-a': 503, 'flash-b': 503, 'gemma-c': 503, 'gemini-9-flash-extra': 503 };
  assert.deepEqual(await ask('ორი'), [200, 'flash-a flash-b gemma-c gemini-9-flash-extra gemma-9-it', 'გამარჯობა, ნინო.']);
  assert.equal(listCalls, 1);
});
check('model list that cannot be read is retried in an hour, and the chain still works', async () => {
  state.delete('models');
  const real = globalThis.fetch; globalThis.fetch = async (url, init) => url.includes('?pageSize') ? new Response('no', { status: 500 }) : real(url, init);
  assert.deepEqual(await ask('ერთი'), [200, 'flash-a', 'გამარჯობა, ნინო.']);
  assert.equal(stateWrites.find(w => w.k === 'models').ttl, 3600); assert.equal(state.get('models'), '[]');
  globalThis.fetch = real;
});
check('GET /models shows the chain, the extra models and which are used up today, for ORIGIN only', async () => {
  state.set('models', JSON.stringify(['flash-a', 'gemini-9-flash-extra', 'gemma-9-it']));
  gemini = { 'flash-a': DAILY, 'flash-b': MINUTE }; await ask('ერთი'); await ask('ორი');
  const r = await call('/models', null, { method: 'GET' }), j = await r.json();
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN); assert.match(j.day, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(j.models.map(m => [m.model, m.state, m.extra]), [['flash-a', 'quota', false], ['flash-b', 'busy', false], ['gemma-c', 'ready', false], ['gemini-9-flash-extra', 'ready', true], ['gemma-9-it', 'ready', true]]);
  assert.equal((await call('/models', null, { method: 'GET', origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/models', {})).status, 404);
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
  state.clear(); state.set('models', '[]'); stateWrites.length = 0; gemini = {}; text = ''; tried = []; sent = []; lines.length = 0; clock = 0; listCalls = 0;
  try { await fn(); console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '\n     ', e.message); }
}
console.log(failed ? `${failed} failed` : `all ${checks.length} passed`);
process.exit(failed ? 1 : 0);
