# Dream Action

The action game that grew out of [Lucid Dreaming](../Dream), the card game. The banisher fights through nine painted dreams in third person, with six weapons and six cards, and a boss waits at the end of each. *The Ninth Bed* is the campaign around them: a town at night, and nine people in it who cannot sleep.

It became a project of its own on 26 December 2026, from commit `db6df40` of the card game's repository. Its history before that day is there, on the branch `feat/linear-arena-levels`.

## Running it

```sh
npm ci              # once
npm run dev         # the levels: http://localhost:5198/
npm run dev:arena   # the arena:  http://localhost:5199/scripts/arena.html
npm run build       # the site, into dist/
npm run preview     # looks at it: http://localhost:5200/
npm test
npm run smoke       # plays the campaign in a hidden browser, in about a minute
npm run typecheck
```

A save does not reload the page, so that work on the code does not end a fight: reload it yourself.

`npm run build` makes a site of plain files (`scripts/site/vite.config.ts`): the menu, the campaign, the nine levels, the arena and both workshops, about 70 MB. Its addresses are relative, so it can lie in any folder, as GitHub Pages wants it. It publishes nothing. The build stops if `gait-hy.ts` gets into it: that sprint was generated with HY-Motion, whose licence excludes the EU, the UK and South Korea.

## The campaign

It is the first link of the menu, or http://localhost:5198/scripts/campaign.html. The player walks the town, hears somebody out and enters their dream; the level page writes how far he came and how it ended into the save (`localStorage`, `da_campaign`) and leads back. A dream that was left or closed stays open: it goes on at the beginning of the last part he reached, with his upgrades, until it is won or a new one begins. On a phone the town can be walked but no level played, so there a night can be told instead.

| What | Where it is | How it is made |
|---|---|---|
| Story | `docs/campaign/STORY.md`, and the same words as data in `src/game/campaign/night-stories.ts` and `townspeople.ts` | by hand, both together: a test compares them. Mariam's and Kamal's nights are in `story.ts` |
| Nights, acts, save | `src/game/campaign/nights.ts`, `journey.ts` | |
| Town, talks, scenes | `src/ui/campaign`; the page is `scripts/campaign.html` | |
| People | `assets/campaign-models/*.rhai` | `scripts/build-campaign-models.mjs` (needs GeoMeshy) |
| Paintings | the words in `docs/campaign/paintings.json`, the raw pictures in `assets/campaign-raw` | `scripts/build-campaign-paintings.mjs` (needs gflow). What a phone must show of one is in `HEARTS` in `campaign-art.ts` |
| Music | the takes in `assets/music-raw/campaign` | `scripts/build-campaign-music.mjs` cuts the loops |
| Voices | `scripts/voices/cast.mjs` says who speaks how, `tagged.txt` holds every line with its emotions; `scripts/voices/export.mjs --all` writes `assets/voices-raw/voices.ipynb`, which records them in Colab with Fish Audio S2 Pro (non-commercial licence) | `scripts/voices/build.mjs` makes the MP3s from the unpacked `voices.zip` |

## Where things are

| Folder | What it holds |
|---|---|
| `src/levels`, `src/arena` | the rules: levels, enemies, bosses, weapons, spells |
| `scripts/levels`, `scripts/arena` | what is seen and heard: places, bodies, effects, sounds, and the pages |
| `src/game/campaign`, `src/ui/campaign` | the campaign |
| `src/ui/campaign/town`, `src/game`, `src/assets` | **began as copies from the card game**: the painter, the people and how they move |
| `assets` | the pictures and music everything was made from |
| `docs/arena` | the plan, and how to build a level, a creature or a scene |

The copied files are no longer kept in step: a fix to the painter or the people in one game has to be made in the other as well. Some of them still hold what only the card game uses, such as the old ending in `story.ts`.
