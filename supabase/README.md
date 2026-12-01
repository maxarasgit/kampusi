# Recommendation letters on Supabase

Requests travel between the student's app and `teacher.html` through the same Supabase project as the canteen and check-ins, using the shared client in `js/live.js`. The anon key in `js/config.js` is public by design: the recommendation tables are closed to it, and the site reaches them only through the functions in `reco.sql`. The app polls every 4 seconds while a request is open instead of using realtime, because the tables are not readable by the site.

## Set up

1. Use the project that already runs `setup.sql` (the canteen and check-ins). Its URL and anon key are already in `js/config.js`, so nothing there changes.
2. Open the SQL Editor, paste all of `reco.sql` and run it. It does not touch `setup.sql`'s tables, and either file can be run first. The result lists one access code per lecturer. It is shown only this once, so copy the codes and hand each lecturer theirs. To replace a lost code, run `select public.reco_new_code('L1');`.
3. Lecturers open `teacher.html` and sign in with their code.

A free project pauses after a week without use: open it in the dashboard before a demo.

## How access works

- A student's request is identified by a random UUID that only their app holds. `reco_status` answers only for the ids it is given.
- A lecturer's access code is stored as a hash. Every teacher call carries it, and a lecturer sees only the requests addressed to them.
- A letter is stored only together with its relay signature, and the database checks that the signature names this request and exactly this text. `letter.html` shows the text only if it still matches.
- The student's record in a request is sent by the app. It is not verified, as with the relay's other routes: a real deployment needs the university's sign-in in front of them.
