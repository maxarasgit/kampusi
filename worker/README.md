# Kampusi relay

A Cloudflare Worker on the free plan. It does three jobs:

- **AI:** it forwards the app's AI requests to Google's free models (Gemini and Gemma) and streams the answer back as plain text. Each feature has a fixed system prompt in `src/index.js`; the app sends only the data.
- **Signing:** it signs certificates, student ID codes, attendance codes and recommendation letters with ECDSA P-256. The private keys exist only as Worker secrets. ID and attendance codes are signed 10 minutes ahead, so the QR codes keep working if the network drops.
- **ID photos:** the student ID QR carries only the hash `h` of the photo. The Worker keeps the 160 px JPEG in a free KV namespace (`PHOTOS`) under that hash for 30 days, and `id.html` and `gate.html` fetch it and check that it hashes to the signed `h`.

## Routes

Requests from any origin other than `ORIGIN` are refused, and each IP may make 30 requests a minute. Every route is `POST` with a JSON body, except `/photo/<h>` and `/models`.

| Route | Body | Answer |
| --- | --- | --- |
| `/ai` | `{ feature, input }`, input up to 9,000 characters, or 40,000 for the long generations (`LONG_FEATURES`) | streamed text; headers `x-cache` and `x-model` |
| `/sign/id` | `{ id, program, year, gpa?, email?, img? }`, `img` a JPEG of up to 12,000 bytes, base64url | `{ step: 30, tokens: [[window, token], …] }`; with `img` the tokens carry its hash as `h` |
| `/sign/cert` | `{ i, t, u, ut?, l }` | `{ tok }` |
| `/sign/att` | `{ c, r }` | `{ step: 10, tokens: [[window, token], …] }` |
| `/sign/letter` | `{ i, l, c, p, o, h }`: request id (UUID), lecturer, course, purpose number, organisation, hash of the letter text | `{ tok }`; the university key signs it, the lecturer's name and title and the course name come from the Worker's own record, and the relay sets the date |
| `GET /photo/<h>` | none | the JPEG stored under `h`, or 404 |
| `GET /models` | none | `{ day, models: [{ model, extra, state }] }`, state `ready`, `quota`, `busy`, `slow` or `missing` |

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
- No first words within the model's wait (a timeout): the model is marked slow in the same record and skipped for 10 minutes, so later requests go straight to a model that answers. Only a model that had its full wait is marked, not one cut short by the end of the budget. If every other model is unavailable, the slow ones are tried anyway.
- 500, 503, any other failure or an empty answer: the next model is tried, and the model is not marked. When every model has failed the relay answers 429 or 502 and the app uses its local answers.
- Time budgets by feature. Quick features (chat, tutor, interview, recommendation reason, CV text) get 3.5 seconds per model to its first words and 7.5 seconds in total, under the app's 8 second limit. The long generations (`copilot`, `abroadLetter`, `jobLetter`, `interviewReview`, `recoLetter`, the list `LONG_FEATURES`) get 10 seconds per model and 25 seconds in total; the app waits 28 seconds for them (`AI_LONG`, `RELAY_WAIT_LONG` in `js/ai.js`). A test keeps the two lists equal.
- Thinking is off for Gemini 2.5 (`thinkingBudget` 0) and at its minimum for Gemini 3 (`thinkingLevel` `minimal`), because a thinking model spends seconds before its first word. Gemma and other models get no thinking setting, as they reject it.
- Gemma models take no system instruction, so the feature's prompt goes first in the user text.
- Every finished answer is cached for 24 hours under a hash of the feature and the input, and later requests stream from the cache. The `x-cache` (`hit` or `miss`) and `x-model` response headers say which.
- Every `/ai` request refused before a model is tried writes `ai rejected status=413 reason=input-too-long feature=copilot size=40001`: the reason is `origin-<origin>`, `rate-limit`, `body-too-long`, `json`, `feature`, `input`, `input-too-long` or `error-<message>`, and `size` counts the input's characters (the body's when there is no input).
- Each model attempt writes one line to the log, so `npx wrangler tail` shows `ai feature=copilot model=gemini-3.5-flash status=200 ms=1840 cache=miss`. `status` is the HTTP status, or `timeout`, `empty` or `error`; `mark=` appears when a 429 or 404 marks the model; a cached answer logs `cache=hit`.
- `GET /models` (from `ORIGIN` only) lists the chain and which models are used up today, busy for a minute or slow for 10 minutes. `pitch.html` shows it.

The cache, the used-up marks and the model list live in the `STATE` KV namespace; the first `npx wrangler deploy` after this change asks to create it, so answer yes.

## Test

```
npm run test:worker
```
