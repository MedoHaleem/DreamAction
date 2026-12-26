# Music of the levels

Made on 2026-12-25 with Google Flow Music (`fmusic`, model Lyria 4). Nobody has listened to it yet: it was judged by measurement alone.

Every level has three loops of its own in `scripts/levels/music/`: `<level>_calm` for walking, `<level>_fight`, made from the calm one as a cover so that it keeps its melody, and `<level>_boss`. Piano and violin were asked for in all of them, a wordless choir with the bosses only. The arena page keeps its own loops (`docs/arena/sound/MUSIC.md`); victory and defeat are shared with it.

- Prompts: `assets/music-raw/levels/tracks.json`. The WAVs are not in git; `fmusic clips download <id>` fetches one.
- Another take: `node scripts/generate-campaign-audio.mjs --set levels --only train_boss --again`, then name it with `"take"` in `tracks.json`. About 5 credits.
- Cut and encode: `node scripts/build-campaign-music.mjs --set levels --only train_boss`. Where it may cut is in `LEVELS` there. Everything is about -18.4 LUFS, like the arena's.
- Calm and fight go on where they were left; a boss always begins at the beginning.

| Loop | Title | Length | Clip |
| --- | --- | --- | --- |
| `train_calm` | Night Train | 70.1 s | `7888f2d4-47b4-457e-bb5f-9f4f3c0b1ff3` |
| `train_fight` | Night Train | 82.3 s | `7532a6c4-74b1-40c7-8f79-bbe90710ce6f` |
| `train_boss` | The Stoker | 105.6 s | `7a9c9851-45eb-49ad-8c1f-4dc0eaf19e7d` |
| `street_calm` | Erased Street | 96.0 s | `38da5178-166f-48f6-86d0-ff801eadadcb` |
| `street_fight` | Erased Street | 96.0 s | `b928abd7-603a-47d0-a561-f2377ed35b10` |
| `street_boss` | The Empty Chair | 90.4 s | `7ef8e9ce-5597-48c6-bbba-18b4b3396216` |
| `pharmacy_calm` | Midnight Dispensary | 72.0 s | `04e2635c-5a6b-42e6-96f0-efb8c27b0316` |
| `pharmacy_fight` | Midnight Combat | 72.0 s | `f9151f6c-adfd-42b8-b313-6cfc80262433` |
| `pharmacy_boss` | The Wrong Name | 80.0 s | `a531c443-a499-40e0-82fe-72b241e470be` |
| `rooftops_calm` | Drifting Spires | 82.3 s | `41e1f2ec-4333-448d-adb7-cd832b28ac0c` |
| `rooftops_fight` | Drifting Spires | 82.3 s | `2dea8ca7-de02-4c30-b76d-2bb812d967ff` |
| `rooftops_boss` | The Cistern | 106.7 s | `199634f7-eb1d-4e6a-b692-4e95cd52bfbe` |
| `stairwell_calm` | Pendulum Tower | 96.0 s | `ce001c4c-4a9a-44b8-96bb-db8f934950bd` |
| `stairwell_fight` | Pendulum Tower | 80.0 s | `fa0d092a-f41c-443e-9565-1c8955b8cc84` |
| `stairwell_boss` | The Toll | 72.0 s | `06a0209e-3e93-4b88-8d54-1b34ce656318` |
| `bridge_calm` | Dark Water | 103.4 s | `0d642206-c516-4d8b-9e75-44e231c8e212` |
| `bridge_fight` | Dark Water | 88.6 s | `9dd66a35-c8c0-48f5-b7ef-2ec0b555d17c` |
| `bridge_boss` | Leviathan | 90.0 s | `af8ce42c-374c-43cf-af74-c354e2d266f4` |
| `midnight_calm` | Midnight Puppet Waltz | 84.7 s | `6a98d644-a5a8-4d22-9bbb-e3df4d1a2d58` |
| `midnight_fight` | Midnight Combat Waltz | 84.7 s | `e5e4481e-daa1-4cde-a4f6-2f926b7e34b5` |
| `midnight_boss` | The Marionette | 91.4 s | `da6434ce-2ff4-46df-81fd-1ebb9038215e` |
| `opera_calm` | The Hushed Opera | 75.0 s | `58ad7f04-6a23-4e64-bdea-6a673741679e` |
| `opera_fight` | Iron Cadence | 75.0 s | `6c00e5ef-0e31-41f8-b141-1043ff96bd98` |
| `opera_boss` | Silent Scream | 96.0 s | `c46ce1ff-8fee-43d9-81dc-815224276884` |

`python scripts/levels/meets/sound/scream.py` cuts the exploration and boss recordings to the 15.6-second reveal. The orchestra falls silent just before the mouth opens and returns when the shock hits.
