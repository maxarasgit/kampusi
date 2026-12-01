/* ---------- Student ID check, shared by id.html and gate.html. Public key only: these pages never sign ---------- */
const ID_CHECK = (() => {
  const UNI_PUB = {"kty": "EC", "crv": "P-256", "x": "rVoba_IJ-XPK6AxB_muC01Nc8G8JmiOMdmq_uatOklg", "y": "7abii5RhxBnaQpLhuJ3bre4yfHVO80Q5cvgaRCYj_M8"};
  /* fixed grayscale JPEG header that matches the encoder in the app; the QR carries only the compressed scan */
  const FACE_HEAD = '_9j_4AAQSkZJRgABAQAAAQABAAD_2wBDAAsICAoIBwsKCQoNDAsNERwSEQ8PESIZGhQcKSQrKigkJyctMkA3LTA9MCcnOEw5PUNFSElIKzZPVU5GVEBHSEX_wAALCAA4ADgBAREA_8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL_8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4-Tl5ufo6erx8vP09fb3-Pn6_9oACAEBAAA_AA';
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  let key;
  /* the photo travels as a compressed scan; rebuild a viewable JPEG from it */
  const photo = ph => URL.createObjectURL(new Blob([unb64u(FACE_HEAD), unb64u(ph), new Uint8Array([0xff, 0xd9])], { type: 'image/jpeg' }));
  /* the token from a scanned QR text or a page hash: everything after "id.html#" */
  const fromText = text => { const m = String(text).match(/id\.html#([\w.%-]+)$/); return m ? decodeURIComponent(m[1]) : ''; };
  /* state: ok, fake (signature, kind or photo do not match), old (older than maxAge seconds) or nocrypto */
  async function check(token, maxAge) {
    if (!window.crypto?.subtle) return { state: 'nocrypto' };
    try {
      const [p, s, ph] = token.split('.'), data = unb64u(p);
      key ||= await crypto.subtle.importKey('jwk', UNI_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64u(s), data)) return { state: 'fake' };
      const c = JSON.parse(new TextDecoder().decode(data));
      if (c.k !== 'i' || typeof c.n !== 'string' || typeof c.d !== 'number') return { state: 'fake' };
      if (c.h && (!ph || b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', unb64u(ph))).slice(0, 12)) !== c.h)) return { state: 'fake' };
      const age = Math.round(Date.now() / 1000 - c.d);
      /* id names the signed content, not the signature text: signatures and base64 have more than one valid spelling */
      const id = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
      return { state: Math.abs(age) > maxAge ? 'old' : 'ok', c, age, id, ph: c.h ? ph : '' };
    } catch { return { state: 'fake' }; }
  }
  return { check, photo, fromText };
})();
