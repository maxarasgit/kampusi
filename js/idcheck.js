/* ---------- Student ID check, shared by id.html and gate.html. Public key only: these pages never sign. Loads after js/ai.js, for RELAY ---------- */
const ID_CHECK = (() => {
  const UNI_PUB = {"kty": "EC", "crv": "P-256", "x": "rVoba_IJ-XPK6AxB_muC01Nc8G8JmiOMdmq_uatOklg", "y": "7abii5RhxBnaQpLhuJ3bre4yfHVO80Q5cvgaRCYj_M8"};
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const PHOTO_WAIT = 4000;
  let key;
  const pics = {};
  /* The signed code carries only the photo's hash h. The picture comes from the relay, and is shown only if it hashes to h.
     state: ok (url), fake (the picture does not match h) or missing (the relay could not give it) */
  const photo = h => pics[h] ||= (async () => {
    try {
      const res = await fetch(`${RELAY}/photo/${encodeURIComponent(h)}`, { signal: AbortSignal.timeout(PHOTO_WAIT) });
      if (!res.ok) return { state: 'missing' };
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 12)) !== h) return { state: 'fake' };
      return { state: 'ok', url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })) };
    } catch { return { state: 'missing' }; }
  })().then(r => { if (r.state === 'missing') delete pics[h]; return r; });
  /* the token from a scanned QR text or a page hash: everything after "id.html#" */
  const fromText = text => { const m = String(text).match(/id\.html#([\w.%-]+)$/); return m ? decodeURIComponent(m[1]) : ''; };
  /* state: ok, fake (signature or kind do not match), old (older than maxAge seconds) or nocrypto */
  async function check(token, maxAge) {
    if (!window.crypto?.subtle) return { state: 'nocrypto' };
    try {
      const [p, s] = token.split('.'), data = unb64u(p);
      key ||= await crypto.subtle.importKey('jwk', UNI_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64u(s), data)) return { state: 'fake' };
      const c = JSON.parse(new TextDecoder().decode(data));
      if (c.k !== 'i' || typeof c.n !== 'string' || typeof c.d !== 'number') return { state: 'fake' };
      const age = Math.round(Date.now() / 1000 - c.d);
      /* id names the signed content, not the signature text: signatures and base64 have more than one valid spelling */
      const id = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
      return { state: Math.abs(age) > maxAge ? 'old' : 'ok', c, age, id, h: c.h || '' };
    } catch { return { state: 'fake' }; }
  }
  return { check, photo, fromText };
})();
