# Kampusi relay

A Cloudflare Worker on the free plan. It does three jobs:

- **AI:** it forwards the app's AI requests to Google Gemini Flash on the free tier and streams the answer back as plain text. Each feature has a fixed system prompt in `src/index.js`; the app sends only the data.
- **Signing:** it signs certificates, student ID codes, attendance codes and recommendation letters with ECDSA P-256. The private keys exist only as Worker secrets. ID and attendance codes are signed 10 minutes ahead, so the QR codes keep working if the network drops.
- **ID photos:** the student ID QR carries only the hash `h` of the photo. The Worker keeps the 160 px JPEG in a free KV namespace (`PHOTOS`) under that hash for 30 days, and `id.html` and `gate.html` fetch it and check that it hashes to the signed `h`.

## Routes

Requests from any origin other than `ORIGIN` are refused, and each IP may make 30 requests a minute. Every route is `POST` with a JSON body, except `/photo/<h>`.

| Route | Body | Answer |
| --- | --- | --- |
| `/ai` | `{ feature, input }`, input up to 9,000 characters | streamed text |
| `/sign/id` | `{ id, program, year, gpa?, email?, img? }`, `img` a JPEG of up to 12,000 bytes, base64url | `{ step: 30, tokens: [[window, token], …] }`; with `img` the tokens carry its hash as `h` |
| `/sign/cert` | `{ i, t, u, ut?, l }` | `{ tok }` |
| `/sign/att` | `{ c, r }` | `{ step: 10, tokens: [[window, token], …] }` |
| `/sign/letter` | `{ i, l, c, p, o, h }`: request id (UUID), lecturer, course, purpose number, organisation, hash of the letter text | `{ tok }`; the university key signs it, the lecturer's name and title and the course name come from the Worker's own record, and the relay sets the date |
| `GET /photo/<h>` | none | the JPEG stored under `h`, or 404 |

The name, student ID, program and year in IDs and certificates come from the Worker's own record, and the relay sets every date. Without a sign-in, anyone who calls these routes can get the pitch student's codes; a real deployment needs the university's login in front of them.

## Deploy

1. Make the signing keys, once. This writes the private keys to `worker/.secrets.json` (git-ignored) and the public keys into `js/core.js`, `js/idcheck.js`, `verify.html` and `letter.html`:

   ```
   node worker/keys.mjs
   ```

   Running it again replaces the keys, and every code, ID and certificate signed before stops verifying.

2. From `worker/`, sign in to Cloudflare and upload the secrets:

   ```
   npx wrangler login
   npx wrangler secret bulk .secrets.json
   npx wrangler secret put GEMINI_KEY
   ```

   Get the Gemini key from Google AI Studio. Then delete `.secrets.json`, or keep it somewhere safe outside the repo.

3. Deploy. The first deploy also creates the `PHOTOS` KV namespace from `wrangler.toml`; say yes when Wrangler asks. Copy the `https://kampusi-relay.<your-subdomain>.workers.dev` address it prints:

   ```
   npx wrangler deploy
   ```

4. Put that address in `RELAY` at the top of `js/ai.js`, then commit the public keys and `RELAY` together.

To use another Gemini Flash model, change `GEMINI_MODEL` in `wrangler.toml`. When Gemini answers 429, 500 or 503, the relay tries the same model once more, then `GEMINI_FALLBACK_MODEL`, all inside the app's 8 second limit.

## Test

```
npm run test:worker
```
