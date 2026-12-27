# Effects (`three.quarks`)

Always build visual effects — projectiles, bullets, trails, beams, splashes, shockwaves, sonic rings, muzzle flashes, sparks, smoke, embers, and impact bursts — with **`three.quarks`** on the shared `QuarksStage`. Do not add new instanced `Boxes` cube bursts or bespoke particle loops.

- Reuse `scripts/arena/vfx/atlas.ts` (4×4 sprite atlas, seamless trail texture, 5 shared materials, 5 sculpted 3D particle geometries) and `scripts/arena/vfx/pool.ts` (`QuarksStage`).
- Add weapons to `scripts/arena/vfx/weapons-solar.ts` / `weapons-prism.ts` (routed via `scripts/arena/shots.ts`) and enemy projectiles/impacts to `scripts/arena/vfx/combat.ts` (routed via `scripts/arena/page.ts` and `scripts/levels/page.ts`).

## Hard Rules

1. **Isolate in `view.vfx`**: Attach `BatchedRenderer` only to `view.vfx` (`TownView.vfx`), never `view.scene`. `view.scene` renders into the 2-attachment MRT `drawn` target and is mutated by `takeMood()`.
2. **One stage, one update, warm up first**: Both `arena/page.ts` and `levels/page.ts` share a single `QuarksStage`, call `vfxStage.update(live)` once per frame, register systems before `await view.warmUp()`, and guard `pagehide` disposal with `if (event.persisted) return;`.
3. **Math types**: Import `Vector3 as QVec3`, `Vector4 as QVec4`, `Quaternion as QQuat` from `"three.quarks"` (or use `q3`, `q4`, `hdr4`, `makeGradient` from `pool.ts`). Never pass `THREE.Vector*` to quarks generators/behaviors.
4. **Pooling & lifecycle**:
   - Never pass `maxParticle` (`VFXBatch` auto-expands).
   - Always `autoDestroy: false` and `softParticles: false` (dynamic-res `viewport < backingSize` breaks `soft_fragment`).
   - For something that burns wherever the rules say (along a flame that a wall cuts short, round a ring), use `createSpray` in `scripts/arena/vfx/spray.ts`: one system, each particle placed with `add(at, speed, lasts, size, roll, much)`. The boss of the train is made of it: `scripts/levels/creatures/stoker-fire.ts`. Over a violet floor, flames need `matAlpha`; added light turns pink there.
   - Use `stage.createPool` / `stage.createMoverPool` so `vfxScene.add(ps.emitter)` runs before `batchRenderer.addSystem(ps)`.
   - Use `looping: false` + `emissionOverTime` (or a single trail burst) on movers so `endEmit()` fades cleanly instead of looping forever.
5. **No NaN streaks**: Keep `StretchedBillBoard` speeds `>= 0.05` (`safeConstantSpeed` / `safeIntervalSpeed`).
6. **`TrailBatch` resolution**: `view.ts` syncs `uniforms.resolution` to `(w, h)` before rendering `vfx`; keep trail emitters on `atlas.matTrailAdd`.
7. **Batch budget**: Share the exact `atlas.ts` materials and geometries across systems (`BaseBatchedRenderer.equals` batches by exact `material.map` and `instancingGeometry` reference). Keep the **combined** real-wiring stage (`stage + shots + combatVfx`) at **`<= 10` GPU batches**.
8. **Static goal guard**: In level bolt loops, strictly skip `bolt.by < 0` (shootable cranks, switches, relays, bells).
9. **GRADE tonemap colours**: `GRADE` (`src/ui/campaign/town/shaders.ts:432-445`) runs per channel:
   `v = 1.62 * x; s = v * (1 + 0.12 * v) / (1 + 0.62 * v); out = pow(clamp(s, 0, 1), 1 / 2.2)`
   Any linear channel `>= 1.0` clips toward `1.0` and drains hue to pale cream. Keep coloured additive/mesh major channels `<= ~1.1` with saturated minor channels (e.g. brass `q3(0.95, 0.42, 0.06)`, amber `q3(1.15, 0.34, 0.04)`, silver `q3(0.56, 0.72, 1.15)`, ruby-amber `q3(1.10, 0.20, 0.03)`).
10. **Headless fallback**: Keep `createShotEffects(seed)` working with no `view`/`sharedStage` so headless `Boxes` tests stay untouched.

## Done When

All of these pass:

- **Combined batch test** (`npx vitest run scripts/arena/shots-quarks.test.ts`): combined `stage + shots + combatVfx` reports `<= 10` batches and `clear()` zeroes particles.
- **GRADE colour test**: new or changed colour stops are run through the exact `GRADE` formula above and assert their target hue ratios.
- **Typecheck & build**: `npx tsc -p scripts/arena --noEmit`, `npx tsc -p scripts/levels --noEmit`, and `npm run build` exit `0`.
- **Visual check**: capture with `node scripts/capture-projectile-vfx.mjs <out-dir> --tag=<before|after>` and `--compare`, and inspect the rendered PNGs for white-clipping, depth occlusion, and silhouette readability.
