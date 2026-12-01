# Kampusi relay

A Cloudflare Worker on the free plan. It does three jobs:

- **AI:** it forwards the app's AI requests to Google's free models (Gemini and Gemma) and streams the answer back as plain text. Each feature has a fixed system prompt in `src/index.js`; the app sends only the data.
- **Signing:** it signs certificates, student ID codes, attendance codes and recommendation letters with ECDSA P-256. The private keys exist only as Worker secrets. ID and attendance codes are signed 10 minutes ahead, so the QR codes keep working if the network drops.
- **ID photos:** the student ID QR carries only the hash `h` of the photo. The Worker keeps the 160 px JPEG in a free KV namespace (`PHOTOS`) under that hash for 30 days, and `id.html` and `gate.html` fetch it and check that it hashes to the signed `h`.

## Routes

Requests from any origin other than `ORIGIN` are refused, and each IP may make 30 requests a minute. Every route is `POST` with a JSON body, except `/photo/<h>` and `/models`.

| Route | Body | Answer |
| --- | --- | --- |
| `/ai` | `{ feature, input }`, input up to 9,000 characters | streamed text; headers `x-cache` and `x-model` |
| `/sign/id` | `{ id, program, year, gpa?, email?, img? }`, `img` a JPEG of up to 12,000 bytes, base64url | `{ step: 30, tokens: [[window, token], …] }`; with `img` the tokens carry its hash as `h` |
| `/sign/cert` | `{ i, t, u, ut?, l }` | `{ tok }` |
| `/sign/att` | `{ c, r }` | `{ step: 10, tokens: [[window, token], …] }` |
| `/sign/letter` | `{ i, l, c, p, o, h }`: request id (UUID), lecturer, course, purpose number, organisation, hash of the letter text | `{ tok }`; the university key signs it, the lecturer's name and title and the course name come from the Worker's own record, and the relay sets the date |
| `GET /photo/<h>` | none | the JPEG stored under `h`, or 404 |
| `GET /models` | none | `{ day, models: [{ model, extra, state }] }`, state `ready`, `quota`, `busy` or `missing` |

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

### AI models and cache

`GEMINI_MODELS` in `wrangler.toml` is the ordered list of free models. For each request the relay tries them in order, then any other text model that Google's ListModels call (once a day, kept in KV) reports as supporting `generateContent`; embedding, image, audio, TTS, live, robotics, computer-use and pro models are skipped.

- 429: the relay reads the quota named in Gemini's error. A per-day quota marks the model used up until midnight Pacific; a per-minute quota, or an error it cannot read, skips the model for 60 seconds. Later requests skip it at once. 404 marks it missing until midnight Pacific.
- 500, 503, any other failure or no answer within 3.5 seconds: the next model is tried, and the model is not marked. All tries stay inside 7.5 seconds, under the app's 8 second limit. When every model has failed the relay answers 429 or 502 and the app uses its local answers.
- Gemma models take no system instruction, so the feature's prompt goes first in the user text.
- Every finished answer is cached for 24 hours under a hash of the feature and the input, and later requests stream from the cache. The `x-cache` (`hit` or `miss`) and `x-model` response headers say which.
- `GET /models` (from `ORIGIN` only) lists the chain and which models are used up today or busy for a minute. `pitch.html` shows it.

The cache, the used-up marks and the model list live in the `STATE` KV namespace; the first `npx wrangler deploy` after this change asks to create it, so answer yes.

## Test

```
npm run test:worker
```
