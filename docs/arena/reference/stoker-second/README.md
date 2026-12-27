# Form 2 Stoker (*The Uncoupled Engine*) — Six Attack Reference Videos

Locked orthographic **Front** and **Side (facing left)** animation reference videos for the six Form 2 attacks of **The Stoker — The Uncoupled Engine** (`scripts/levels/creatures/stoker-second-acts.ts`), generated with `gflow` (`omni-1.2-flash`, `720p`, `16:9`, `5 s` each, **180 credits total**: `12 × 15 cr`; Flow balance `9,755` → `9,740` after pilot Clip 1 → `9,575` after Clip 12; Flow project `b6ff895f-4044-48a5-b6dd-953a66767000`).

## Starting Viewport Stills

Both starting frames were rendered directly from the `@critic`-accepted assembled 3D model (`14,326` triangles, `33` bones, `310.3 × 410.0 × 140.5 cm`, `lowest: 0`) via `scripts/stoker-second-views.mjs` on a flat neutral studio backdrop (`#cfd4d0`, `1280×720`, `--pad=1.42 --yShift=0.05`):

- `still-front.png` — dead-on orthographic front elevation, facing straight toward camera.
- `still-side.png` — strict 90° orthographic side profile, facing left (`+z` → left edge).

## All 12 Clips (6 Attacks × Front & Side)

Every clip has a 12-frame timestamped contact sheet (`f00 0.00s`–`f11 4.95s`) under `sheets/<clip>-sheet.jpg` extracted by `make_sheet.py`. Exact prompts, `media_id`s, and timings are saved in `generation-log.json` and `run_videos.py`.

| # | Attack | Game Duration (`UNCOUPLED_TIMES`) | Clip | Credits | Audited 4-Phase Timing (`gather / held / strike / settle`) | Honest Clip Faults (compensated in `stoker-second-acts.ts`) |
| :-: | :--- | :---: | :--- | :-: | :--- | :--- |
| 1 | **Clinker-Hook Cleave** (`hookSweep`) | `2.75 s` | `01-hook-sweep-front.mp4` | 15 | `0.46–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked. Brief hand-swap scramble at `f05` before recovering at `f06–f08`; wheels flip edge-on ↔ broadside; abrupt settle snap `f07→f08` and static `f09–f11`. |
| 1 | **Clinker-Hook Cleave** (`hookSweep`) | `2.75 s` | `01-hook-sweep-side.mp4` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.66s` / `4.12–4.95s` | Camera locked left. Halberd occluded `f00–f01` and flips head backward at `f04` before thrusting forward `f05–f08`; root shifts forward then snaps upright `f08→f09`. Unified as wide horizontal waist cleave with hard-parented halberd. |
| 2 | **Coupling-Chain Lash & Slam** (`flailWhip`) | `2.85 s` | `02-flail-whip-front.mp4` | 15 | `0.46–1.37s` / `1.83s` / `2.29–2.75s` / `3.20–4.95s` | Camera locked. Chain collapses into a short stiff club at `f04` before regrowing at `f05`; halberd frozen vertical; flail slams between shins (shifted clear forward in code). |
| 2 | **Coupling-Chain Lash & Slam** (`flailWhip`) | `2.85 s` | `02-flail-whip-side.mp4` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Strongest flail silhouette: arches back overhead `f03–f04`, hinges ~50° forward slamming far ahead `f05` while dipping halberd ~35° forward in counter-motion. Lingers slack `f05–f08` before snapping upright `f08→f09` (smoothed in code). |
| 3 | **Drive-Wheel Leap Slam** (`pistonVault`) | `3.15 s` | `03-piston-vault-front.mp4` | 15 | `0.46–0.92s` / `1.37s` coil, `1.83–2.29s` air / `2.75–3.20s` / `3.66–4.95s` | Camera locked. Vertical hover on foot steam puffs; flail hidden at `f05`; left-knee float glitch on stand-up at `f08`. |
| 3 | **Drive-Wheel Leap Slam** (`pistonVault`) | `3.15 s` | `03-piston-vault-side.mp4` | 15 | `0.46–1.37s` / `1.83–2.29s` air / `2.75–3.66s` / `4.12–4.95s` | Strong forward-upward leaping arc with overhead halberd plunge (`f04–f07`). Blade flips backward at `f05`; broken settle `f10–f11` with stuck halberd and inverted U-chain (overridden with clean upright recovery in code). |
| 4 | **Boiler-Wing Slag Volleys** (`cinderBarrage`) | `3.10 s` | `04-cinder-barrage-front.mp4` | 15 | `0.46–0.92s` / `1.37s` / `1.83–3.20s` / `3.66–4.95s` | Clear bilateral dorsal mortar launch from boiler wings (`f04–f06`). Arms/weapons frozen rigid throughout; left-knee pop glitch at `f08` (added shoulder shock recoil & clean grounded brace in code). |
| 4 | **Boiler-Wing Slag Volleys** (`cinderBarrage`) | `3.10 s` | `04-cinder-barrage-side.mp4` | 15 | `0.92–1.37s` / `1.83s` / `2.29–2.75s` / `3.20–4.95s` | Diverges from front (fires forward chest/arm cannon instead of dorsal mortars) with extra firing-arm hallucination `f04–f05` and two-stage leg recovery. Used front's bilateral dorsal mortar choreography + side's backward artillery recoil lean. |
| 5 | **Runaway Piston Ram** (`railCharge`) | `3.85 s` | `05-rail-charge-front.mp4` | 15 | `0.46–0.92s` / `1.37s` / `1.83–2.75s` / `3.20–4.95s` | Camera locked. Halberd points sideways right instead of couching forward; treadmill leg cycle and sideways roll-brake `f07–f08`. |
| 5 | **Runaway Piston Ram** (`railCharge`) | `3.85 s` | `05-rail-charge-side.mp4` | 15 | `0.46–0.92s` / `1.37s` / `1.83–3.20s` / `3.66–4.95s` | **Cleanest overall silhouette**: pitches 45°–55° forward (`f02–f03`), couches halberd dead horizontal forward as a lance with flail streaming straight behind (`f04–f06`), digs in to brake (`f07`). Frozen scissor-leg slide replaced with driven spinning 12-spoke wheels + piston stride in code. |
| 6 | **Overpressure Furnace Nova** (`meltdownVent`) | `3.45 s` | `06-meltdown-vent-front.mp4` | 15 | `0.46–0.92s` / `1.37s` / `1.83–3.20s` / `3.66–4.95s` | Tight inward chest huddle (`f02–f03`) into blinding radial chest detonation & stack flame jets (`f04–f06`). Catastrophic halberd melt/deletion `f07–f11` and stiff upright legs. |
| 6 | **Overpressure Furnace Nova** (`meltdownVent`) | `3.45 s` | `06-meltdown-vent-side.mp4` | 15 | `0.92s` / `1.37s` / `1.83–2.75s` / `3.20–4.95s` | Great sagittal arc: forward chest huddle (`f02–f03`) → 30° chest-out back-arch blast (`f04–f06`) → ~45° exhausted forward slump (`f07–f08`) → smooth recovery (`f09–f11`). Rigid straight legs replaced with braced knee compression & hip counter-shift in code. |

## Procedural Rig Choices & Overrides (`scripts/levels/creatures/stoker-second-acts.ts`)

- **Game pacing compression**: Reference clips run `5.0 s` for slow cinematic readability; combat acts in `UNCOUPLED_TIMES` compress the same 4-phase rhythm (`gather → held silhouette → explosive strike → overshoot/settle`) to `2.75–3.85 s` so every Form 2 telegraph stays `>= 0.95 s` while keeping Form 2 fast and relentless.
- **By-eye acts**: `uncoupled-idle`, `uncoupled-walk`, `uncoupled-stagger`, `uncoupled-death`, `shows`, and `uncoupled-wakes` (the 14.8 s cutscene rig choreography) are authored procedurally by eye in `stoker-second-acts.ts`.

## Reproducing Stills & Sheets

```bash
# Re-render the 1280x720 orthographic stills from the assembled 3D model (from DreamAction root):
node scripts/stoker-second-views.mjs docs/arena/reference/stoker-second stoker-second --views=front,side --flatOnly --flatWide=1280 --flatSize=720 --bg=#cfd4d0 --pad=1.42 --yShift=0.05

# Re-extract a 12-frame contact sheet from any clip (from this folder):
python make_sheet.py 01-hook-sweep-front.mp4 sheets/01-hook-sweep-front-sheet.jpg
```
