# Dream Action

The action game that grew out of [Lucid Dreaming](../Dream), the card game. The banisher fights through nine painted dreams in third person, with six weapons and six cards, and a boss waits at the end of each.

It became a project of its own on 26 December 2026, from commit `db6df40` of the card game's repository. Its history before that day is there, on the branch `feat/linear-arena-levels`.

## Running it

```sh
npm ci              # once
npm run dev         # the levels: http://localhost:5198/
npm run dev:arena   # the arena:  http://localhost:5199/scripts/arena.html
npm run build       # the site, into dist/
npm run preview     # looks at it: http://localhost:5200/
npm test
npm run typecheck
```

A save does not reload the page, so that work on the code does not end a fight: reload it yourself.

`npm run build` makes a site of plain files (`scripts/site/vite.config.ts`): the menu, the nine levels, the arena and both workshops, about 56 MB. Its addresses are relative, so it can lie in any folder, as GitHub Pages wants it. It publishes nothing. The build stops if `gait-hy.ts` gets into it: that sprint was generated with HY-Motion, whose licence excludes the EU, the UK and South Korea.

## Where things are

| Folder | What it holds |
|---|---|
| `src/levels`, `src/arena` | the rules: levels, enemies, bosses, weapons, spells |
| `scripts/levels`, `scripts/arena` | what is seen and heard: places, bodies, effects, sounds, and the pages |
| `src/ui/campaign/town`, `src/game`, `src/assets` | **copied from the card game**: the painter, the people and how they move |
| `assets` | the pictures and music everything was made from |
| `docs/arena` | the plan, and how to build a level, a creature or a scene |

The copied files are no longer kept in step: a fix to the painter or the people in one game has to be made in the other as well. Some comments and names still speak of the town and the campaign for that reason.
