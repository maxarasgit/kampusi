# Recommendation letters on Supabase

Requests travel between the student's app and `teacher.html` through a free Supabase project. The anon key in `js/config.js` is public by design: the tables are closed to it, and the site reaches them only through the functions in `reco.sql`.

## Set up

1. Create a project at supabase.com (free plan).
2. Open the SQL Editor, paste all of `reco.sql` and run it. The result lists one access code per lecturer. It is shown only this once, so copy the codes and hand each lecturer theirs. To replace a lost code, run `select public.reco_new_code('L1');`.
3. In Project Settings, API, copy the project URL and the anon (publishable) key into `js/config.js`, then commit.
4. Lecturers open `teacher.html` and sign in with their code.

A free project pauses after a week without use: open it in the dashboard before a demo.

## How access works

- A student's request is identified by a random UUID that only their app holds. `reco_status` answers only for the ids it is given.
- A lecturer's access code is stored as a hash. Every teacher call carries it, and a lecturer sees only the requests addressed to them.
- A letter is stored only together with its relay signature, and the database checks that the signature names this request and exactly this text. `letter.html` shows the text only if it still matches.
- The student's record in a request is sent by the app. It is not verified, as with the relay's other routes: a real deployment needs the university's sign-in in front of them.
