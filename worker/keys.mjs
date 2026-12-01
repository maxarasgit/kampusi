// New signing keys: node worker/keys.mjs
// Writes the private keys to worker/.secrets.json (git-ignored) for `wrangler secret bulk`,
// and the public keys into every page that verifies. Old codes, IDs and certificates stop verifying.
import { webcrypto as crypto } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pair = async () => {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', k.privateKey);
  return { priv: { kty, crv, x, y, d }, pub: { kty, crv, x, y } };
};
const uni = await pair(), att = await pair();
writeFileSync(`${root}worker/.secrets.json`, JSON.stringify({ UNI_KEY: JSON.stringify(uni.priv), ATT_KEY: JSON.stringify(att.priv) }, null, 2) + '\n', { mode: 0o600 });

const jwk = k => JSON.stringify(k).replace(/,/g, ', ').replace(/":/g, '": ');
const PAGES = { 'js/core.js': { UNI_PUB: uni, ATT_PUB: att }, 'js/idcheck.js': { UNI_PUB: uni }, 'verify.html': { UNI_PUB: uni }, 'letter.html': { UNI_PUB: uni } };
for (const [file, names] of Object.entries(PAGES)) {
  let src = readFileSync(root + file, 'utf8');
  for (const [name, k] of Object.entries(names)) {
    const re = new RegExp(`const ${name} = \\{[^}]*\\};`);
    if (!re.test(src)) throw new Error(`${name} not found in ${file}`);
    src = src.replace(re, `const ${name} = ${jwk(k.pub)};`);
  }
  writeFileSync(root + file, src);
}
console.log('private keys: worker/.secrets.json\npublic keys updated in', Object.keys(PAGES).join(', '));
