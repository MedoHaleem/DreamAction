# Task: one new nightmare

You build one nightmare of a third-person action game (TypeScript, three.js) in `D:/prog_src/DreamAction`: its rules, body, movements, effects. It is registered already and stands there as a plain block (`src/levels/foes/<n>.ts`, `scripts/levels/creatures/<n>.ts`): you replace that.

1. Read `docs/arena/levels/BUILDING.md` ("Who owns what", "The world", "A creature") and `.claude/skills/model-3d/SKILL.md`; the row of your nightmare in `docs/arena/levels/EXPANSION.md` (its job) and its words in `docs/arena/levels/creatures.json`. **Your files, and no others**: `src/levels/foes/<n>*.ts`, `scripts/levels/creatures/<n>*.ts`, `docs/campaign/reference/views/nightmare-<n>/parts.json`.
2. Look at the four flat views in `docs/campaign/reference/views/nightmare-<n>/`. Where they contradict one another, `creatures.json` and what can stand and move decide; write it under `settled`. `side.jpg` faces left.
3. Take as a pattern a finished one near to yours, both halves of it (rules and body), such as `clacker`, `sootling`, `cloche`, `trunk`, `crab`, `cuckoo`, `washing`, `conductor`. Use the shared pieces (`minds.ts`, `night-terror.ts`, `terror-kit.ts`, `motion.ts`, `sculpt.ts`, `finish.ts`).
4. The job comes first: the player must do something because of it that no other nightmare asks. Two attacks at most, or one attack and one thing it does to the place or to others. Warn 0.8 s or more, readable from the silhouette; an opening after every attack; the weak spot is amber and can be reached by whoever does the right thing. Damage 9 to 15. `says` is one line for the player, in the voice of the others: short, a little eerie, and it hints at the answer.
5. What a level may tell it goes into `own` of the arrival; write that into the opening comment of the rules, because the builders of the levels read it there. It must also behave without any `own`, on an open floor and in a corridor 3.5 m wide.
6. Write a small test `src/levels/foes/<n>.test.ts` for what is its own (its job works, the answer to it works, it never gets stuck in one mood).
7. The checks at the end of "A creature": shapes, creature and motion tests, `compare-views.py pair` in front, side and back, a sheet of every act and a trial film, each looked at with the Read tool. Compare the render with `three-quarter.jpg` as well: big shapes, colours and character must be the same creature at a glance. Then name the three weakest things about it yourself, and mend them.

House rules: no commits, no installs, no gflow, no other agents, never end a process that is not yours, one heavy command at a time, photographs into a scratch folder of your own below the system's temporary folder. The game is worked on by others at the same time: an error in a file that is not yours is not yours to mend; wait a minute and try again.

Answer with at most 15 lines: what it does and how one beats it, what `own` understands, health, damage, triangles, what the tests say, and what is still weak.
