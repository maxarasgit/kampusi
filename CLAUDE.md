# კამპუსი

Georgian student super app for the EduCreathon pitch. Phone-first web app, hosted free on GitHub Pages at https://maxarasgit.github.io/kampusi/. There is no build step: the files in this repo are the site.

## Pages

- `index.html` is the student app.
- `verify.html` is the public certificate check, opened from the certificate QR.
- `id.html` is the public student ID check, opened from the profile QR.
- `gate.html` is the entrance scanner for a phone, tablet or laptop at a gate.
- `js/idcheck.js` holds the student ID token check (`ID_CHECK`) shared by `id.html` and `gate.html`. It is not part of the app's script stack and loads after `js/ai.js`, for `RELAY`. The signed ID token carries only the photo hash `h`; the photo is a small JPEG kept by the relay in KV and checked against `h` by `ID_CHECK.photo()`.
- `pitch.html` is the laptop page to open before a pitch. "AI-ის მომზადება" sends the pitch's AI requests once, so their answers are cached for 24 hours, and shows which are cached; it also lists the relay's models and which are used up today. It loads the app's scripts except `js/boot.js`, so its inputs come from the same builders as the app's. The five assistant questions are the list `CHAT_QUESTIONS` at the top of the file.
- `lecturer.html` is the lecturer's attendance screen for a laptop or projector. Its QR changes every 10 seconds. Once a lecturer signs in, real check-ins from the app join the scripted ones, shown only for codes this screen issued.
- `kitchen.html` is the canteen kitchen screen. Staff sign in, see today's open orders live and move each one along; the student's phone hears every step.
- `teacher.html` is the lecturer's screen for recommendation requests. A lecturer signs in with an access code, accepts or declines, edits the AI draft and signs the letter.
- `letter.html` is the public recommendation letter check, opened from the letter QR. It checks the signature and the stored text.
- `supabase/setup.sql` is the whole database setup for the live backend (tables, row level security, column grants, realtime). Paste it into the Supabase SQL Editor; running it again is safe.
- `supabase/reco.sql` adds the recommendation tables and functions to the same project. Paste it into the SQL Editor after `setup.sql` (either order works, and running it again is safe); `supabase/README.md` has the steps.
- `vendor/` holds the bundled libraries: qrcode, jsQR, jspdf and supabase-js. Load anything not needed at startup with `loadLib()`.

## Non-negotiable rules

- UI copy is Georgian. Never use em dashes, en dashes, middots, arrows or checkmark characters in UI text. Grammatical hyphens such as `QR-კოდი` are fine.
- No "demo" or "test" labels in the UI. The only exception is the certificate watermark "ნიმუში".
- AI uses no paid services. Real AI is Google Gemini on its free tier, called only through the Cloudflare Worker relay in `worker/` (Lane F). The Gemini key lives only in the Worker as a secret and never in the site code.
- Every AI feature also has a local simulated path, built from the student's real data in `S` with thinking states and typing effects. The app calls the relay first and quietly falls back to the simulated path on any error, timeout (8 seconds, 28 for the long generations listed in `AI_LONG` in `js/ai.js`) or rate limit. The UI looks the same either way, so a dead network on stage never breaks a demo.
- Lecture recording uses the browser's built-in speech recognition (`webkitSpeechRecognition`, language `ka-GE`) for live transcription. Where it is not available, use an uploaded or sample transcript.
- White, premium, calm UI in Google Sans. Reuse the existing CSS variables and components. Never invent a new style for something that already exists.
- Production quality: no dead code, no duplicate logic, no unused files, consistent naming. Escape every dynamic value with `esc()`.

## Architecture (index.html, css/app.css, js/)

- `index.html` is the page shell. Its styles are in `css/app.css` and its code is in ordered classic scripts in `js/`: `core.js` first, then `data.js`, then one file per area, then `boot.js` last. All files share one global scope, so a name must be unique across `js/`.
- A feature file may only use other files' code at load time if those files load before it. It registers its screens, actions and forms at its end with `Object.assign(SUB, …)`, `Object.assign(A, …)` and `Object.assign(F, …)`. A new file needs its `<script>` tag in `index.html` before `boot.js`.
- Views are functions that return HTML strings. `render()` redraws the app.
- Clicks are delegated: `data-a="name"` calls `A.name(el)`, and `data-f="name"` forms call `F.name(form)`.
- `S` is persisted state in localStorage, merged with the seed by `hydrate()`. `ui` holds transient state.
- Navigation:
  - `TABS` holds the five tabs and `SUB` holds the sub-screens;
  - `go(v, id)` pushes a screen and `land(v, id)` sets a tab and screen;
  - the service tiles are registered in `SVC`.
- `js/cv.js` holds `pdfFlow()` and `exportPdf()`, the page writer and download flow every typeset PDF uses, including the Erasmus+ application in `js/forms.js`.
- `js/config.js` holds the Supabase project URL and anon key; both empty keeps the canteen and check-ins on their local path. `js/live.js` is shared by `index.html`, `kitchen.html` and `lecturer.html`: `liveDb()`, `liveCall()` (8 second timeout) and the staff sign-in. In the app, `studentDb()` in `js/core.js` loads supabase-js with `loadLib()` and signs the student in anonymously. Staff are Supabase users with a row in `public.staff` (`kitchen` or `lecturer`).
- `js/recoapi.js` holds `RECO`, the recommendation code shared by `index.html`, `teacher.html` and `letter.html`: the calls to the `reco_*` functions, the text hash and the letter template. It has no client of its own: the page passes in a Supabase client (`studentDb()` in the app, `liveDb()` on the staff pages) and `liveCall()` bounds each call. It loads after `js/live.js` and `js/ai.js`. If the backend is off or a send fails, the app keeps the request with a simulated lecturer behind the same calls, as the canteen does.
- The relay's `/ai` tries the models of `GEMINI_MODELS` (`worker/wrangler.toml`) in order, then any other free text model its daily ListModels call finds. Input is capped at 9,000 characters, 40,000 for the long generations; the app trims a lecture transcript to `LEC_AI_MAX` and says so on the processing screen. Every refused `/ai` request is logged. Thinking is off or minimal. Quick features get 7.5 seconds across the models, the long generations 25. A 429 marks a model unavailable until midnight Pacific when Gemini names a per-day quota, otherwise for 60 seconds; a 404 until midnight Pacific, a timeout for 10 minutes ("slow"), a 500 or 503 moves on to the next, and only when all fail does the app use its local answers. Every finished answer is cached 24 hours by a hash of feature and input and streams back from the cache. `GET /models` shows the chain. KV namespace `STATE` holds all of this; `PHOTOS` holds only ID photos.
- The relay in `worker/` signs with ECDSA P-256; the site holds only the public keys and checks tokens with `verifyToken()`. `js/ai.js` holds the relay address and `relay()`, which `ai()`, the student ID, certificates and `lecturer.html` share.

## Verify before you report

1. Check for syntax errors.
2. Run `npm install` once, then `node tests/smoke.js index.html`. It must print `ERRORS []`.
3. Click through the feature you changed in a real browser at phone size (390 by 844). Check that its empty, error and success states all look right.
4. Grep your new UI strings for the forbidden characters.

## Working style

Do one step at a time. When it is finished, say in plain words what was built and how it was checked, then stop.

## Lanes

`index.html` is one large file, so parallel sessions editing it will conflict. Lane 0 runs alone first. After that, each lane works on its own branch in its own git worktree and touches only its own files.

- **Lane 0, split the app (run alone, first):**
  - move the CSS into `css/app.css`;
  - move the JavaScript into ordered classic scripts in `js/`: `core.js` (state, helpers, render, navigation), `data.js` (seed data), one file per area, and `boot.js` last;
  - make each feature file register itself with `Object.assign(A, …)`, `Object.assign(SUB, …)` and `SVC`;
  - behaviour and visuals must stay identical, with smoke passing;
  - merge to `main` before any other lane starts.
- **Lane A, lecture-to-exam copilot** (`js/copilot.js`):
  - record or upload a lecture, then a simulated processing pipeline;
  - outputs: summary, key terms, flashcards, a practice exam with scoring, likely exam questions and a day-by-day plan up to the exam date;
  - reuse the existing tutor components.
- **Lane B, AI form autofill** (`js/forms.js`): an Erasmus+ application that fills field by field from the student's profile, grades and CV, with a templated motivation letter the student can edit. Export it as a PDF.
- **Lane C, CV PDF export** (`js/cv.js`): a real, well-typeset PDF of the CV built with jspdf, including the photo.
- **Lane D, canteen live demo** (`js/canteen.js`, `kitchen.html`):
  - a student orders on the phone, the order appears instantly on the kitchen screen, the kitchen marks it ready, and the phone gets notified;
  - backend: a free Supabase project with realtime;
  - put the project URL and anon key in `js/config.js`; with row level security on, the anon key is safe to ship;
  - the same channel later makes `lecturer.html` show real check-ins.
- **Lane E, university problems showcase** (`js/problems.js`): the problem a student reports flows to escalation to the administration, a status timeline, and a resolution the student sees.

- **Lane F, AI relay** (`worker/`, `js/ai.js`):
  - a Cloudflare Worker that forwards prompts to Gemini Flash on the free tier;
  - the key is stored with `wrangler secret put GEMINI_KEY`;
  - only requests from `https://maxarasgit.github.io` are allowed, with a per-IP rate limit, a capped prompt size and a fixed system prompt per feature;
  - `js/ai.js` exposes `ai(feature, input, fallback)` with streaming, the timeout and the simulated fallback;
  - the same Worker also signs certificates, student ID tokens and attendance codes;
  - generate new ECDSA P-256 key pairs, store the private keys only as Worker secrets, and keep only the public keys in the site;
  - the app and `lecturer.html` fetch pre-signed batches for the next 10 minutes, so the QR codes keep working offline;
  - certificates are signed on issue;
  - remove the old private keys from `js/core.js` and `lecturer.html`.

  Lanes A, B and the AI assistant call `ai()`, so build Lane F early and let them use the fallback until it is live.

- **Lane G, recommendation letters** (`js/reco.js`, `teacher.html`):
  - **Student side:**
    - pick a lecturer from their own courses;
    - choose a purpose (Erasmus, master's, job, scholarship, internship), the recipient organisation and a deadline;
    - write the reason, with an AI "help me write" button;
    - the profile, grades in that lecturer's course and the CV are attached automatically;
    - track the status: sent, seen, accepted or declined, letter ready.
  - **Teacher screen (`teacher.html`):**
    - incoming requests with the student's grades and the reason;
    - accept or decline with a short note;
    - the AI drafts the letter from the student's real data, and the teacher edits it and signs.
  - **Result:** a signed PDF letter with a QR to a public check page (`letter.html`), signed through the Lane F Worker.
  - **Transport:** requests travel through the Supabase project from Lane D. Until it exists, use a local simulated teacher that replies after a delay, behind the same interface.
- **Lane H, entrance scanner** (`gate.html`):
  - a security or turnstile screen for a phone, tablet or laptop with a camera;
  - it continuously scans the student ID QR from the app (the same signed token `id.html` checks);
  - it verifies the signature, the photo hash and that the code is under 60 seconds old, and refuses a token already used at this gate;
  - it shows a full-screen result: green with the photo and name, or red with the reason (fake, expired, already used). Add a short sound and a vibration, then reset for the next person;
  - it keeps a live entry log and a count for today, plus a choice of gate name (main entrance, library, dormitory).
  - Once Lane D's Supabase exists, entries sync and the student's app shows "შესვლა დაფიქსირდა" with the time.
  - Share the token verification code with `id.html`; do not duplicate it.

Merge one lane at a time into `main` and run smoke after each merge.
