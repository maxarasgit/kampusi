/* ---------- Relay: the Cloudflare Worker in worker/ answers AI requests and signs codes ---------- */
/* the Worker's address after `wrangler deploy` (see worker/README.md); empty keeps every feature on its local path */
const RELAY = 'https://kampusi-relay.kampusi.workers.dev';
const RELAY_WAIT = 8000; // a silent relay for this long counts as down
/* the long generations: the relay gives each up to 25 seconds across its models, so the app waits a little longer. Keep in step with LONG_FEATURES in worker/src/index.js. */
const RELAY_WAIT_LONG = 28000;
const AI_LONG = new Set(['copilot', 'abroadLetter', 'jobLetter', 'interviewReview', 'recoLetter']);
/* model text uses the app's punctuation: no em dashes */
const tidy = t => t.replace(/(\d)\s*[–—]\s*(\d)/g, '$1-დან $2-მდე').replace(/\s+[–—-]\s+|\s*[–—]\s*/g, ', ').replace(/,\s*([.,])/g, '$1');

/* JSON in; JSON out, or the streamed text when onChunk is given. onHead receives the response headers first. Throws when offline, slow, limited or refused. */
async function relay(path, body, onChunk, onHead) {
  if (!RELAY || typeof fetch !== 'function') throw new Error('relay off');
  const stop = new AbortController();
  const limit = path === '/ai' && AI_LONG.has(body.feature) ? RELAY_WAIT_LONG : RELAY_WAIT;
  let timer;
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), limit); };
  wait();
  try {
    /* plain text skips the CORS preflight, one round trip less */
    const res = await fetch(RELAY + path, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body), signal: stop.signal });
    if (!res.ok) throw new Error(`relay ${res.status}`);
    onHead?.(res.headers);
    if (!onChunk) return await res.json();
    const reader = res.body.getReader(), dec = new TextDecoder();
    let text = '';
    for (;;) { wait(); const { done, value } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); onChunk(text); }
    return text + dec.decode();
  } finally { clearTimeout(timer); }
}

/* an AI text types itself into a field, unless the visitor asked for less motion */
async function typeInto(el, text) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { el.value = text; return; }
  for (let n = 0; n < text.length && el.isConnected; n += 6) { el.value = text.slice(0, n); await new Promise(r => setTimeout(r, 16)); }
  if (el.isConnected) el.value = text;
}

/* Gemini through the relay, or the feature's local path on any error, timeout or rate limit.
   onText receives the text so far while it streams; the promise resolves to the final text. */
async function ai(feature, input, fallback, onText) {
  try {
    const text = tidy((await relay('/ai', { feature, input }, t => onText?.(tidy(t)))).trim());
    if (text) { onText?.(text); return text; }
  } catch { /* the local path answers instead */ }
  const text = fallback();
  onText?.(text);
  return text;
}
