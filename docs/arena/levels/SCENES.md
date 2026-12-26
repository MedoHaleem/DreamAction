# The scenes in which he meets a boss

Each level ends with a boss, and he meets it in a scene of 10 to 16 seconds: the controls leave him, a story of a few shots is told, the name comes, and the fight begins from exactly where the last picture left him. The measure is the Marionette's arrival in the arena, `scripts/arena/midnight/` with its times in `src/arena/waves.ts`. Look at it before you build:

    node scripts/arena-midnight.mjs <sheet.jpg> scene --page

## Where things are

| What | Where |
| --- | --- |
| Times, places, the boss's act at each second | `src/levels/meets/<level>.ts`, a `Meeting` (every field explained in `src/levels/meet.ts`) |
| Cameras, the banisher's acting, effects, name, music | `scripts/levels/meets/<level>.ts` and as many `<level>-*.ts` beside it as it needs, a `Meet` (`meet.ts`) |
| Tools for cameras, his acting and the name | `camera.ts`, `hero.ts`, `title.ts` in the same folder |
| Brush strokes in the air, a sky of its own | `createStrokes(view)` in `scripts/arena/midnight/scene-strokes.ts`, `createDome(view, look)` in `scene-dome.ts` |
| What a scene may use of the page | `Kit` and `Scene` in `scripts/levels/things.ts`: light, mood, shake, sounds, painted meshes, the movers of the level |
| The boss's body and acts | `scripts/levels/creatures/<boss>*.ts`, his rules `src/levels/foes/<boss>.ts` |
| Music | `scripts/arena/sound/effects/meet-<boss>.mp3`, made by `scripts/levels/meets/sound/<boss>.py` |

## A second scene

A boss that takes a second form on a later beat can have a scene there as well: `second` beside `meeting` in the level, and `second` beside `meet` in the scene's module. The Shuttered House has both. The same rules and tests hold for it. `--second` films it with `levels-meet.mjs`, and the page has a button for it. For whoever goes straight to it, the first form has already been beaten.

## What every scene keeps to

- The rules in `src/` know nothing of pictures, and the picture is a pure function of the second `t`: stopped, skipped, filmed and repeated it looks the same. No state that adds up from picture to picture.
- The camera jumps at `cuts` and nowhere else. It leaves the player's camera smoothly from wherever he was (`leaves`), and gives it back without a seam (`returns`). A cut falls on something heard and seen: a blow, a stroke, a door.
- He is set in his place at `stages`, on a cut, while no picture shows him jump. He stays small, human and brave; he lowers his weapon, looks at what comes and has it up again at the end.
- `again` is a cut from which the rest makes sense alone, at most 6.5 s before the end: whoever fell sees only that.
- It ends or is skipped at any second without a trace: `hide()` puts back all that the scene changed.
- Colours keep their meaning: gold is his, ember `#ff4a22` is danger, amber `#ffb02e` is where to shoot. The boss's weak spot is shown once, in passing.
- No picture takes longer to prepare than about 12 ms, the first one included: build meshes in `create`, never in `show`.
- Nothing is cut through by the camera, nobody floats, slides or sinks, and no picture is empty or too dark to read.

## Trying it out

    LEVEL=<level> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/meets/meets
    node scripts/levels-meet.mjs <sheet.jpg> <level> --steps=24 --across=6
    node scripts/levels-meet.mjs <sheet.jpg> <level> --page --at=7.1,7.4,7.7 --width=900 --across=2
    node scripts/levels-meet.mjs <sheet.jpg> <level> --video=<film.mp4>
    node scripts/levels-meet.mjs <sheet.jpg> shuttered --second --page --steps=24 --across=6

The page `scripts/levels.html?level=<level>` has a button that goes straight to the scene.

An act that is new in a boss's body needs its measured balls again: `WRITE_SHAPES=<boss> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/shapes`, and then `FOE=<boss>` instead of `WRITE_SHAPES=<boss>` checks it.
