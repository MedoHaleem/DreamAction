# Stage 3 Final Boss (*The Night Watch*) — Six Attack Reference Videos

Locked orthographic **Front** and **Side (facing left)** animation reference videos for the six Stage 3 attacks of **The Night Watch** (`scripts/levels/creatures/nightwatch.ts`), generated with `gflow` (`omni-1.2-flash`, `720p`, `16:9`, `5 s` each, **180 credits total**: `12 × 15 cr`; Flow balance `9,920` after Clip 1 → `9,755` after Clip 12; Flow project `b6ff895f-4044-48a5-b6dd-953a66767000`).

## Starting Viewport Stills

Both starting frames were rendered directly from the `@critic`-accepted assembled 3D model (`15,634` triangles, `36` bones) via `scripts/nightwatch-views.mjs` on a flat neutral studio backdrop (`#cfd4d0`, `1280×720`, `--pad=1.42 --yShift=0.05`):

- `still-front.png` — dead-on orthographic front elevation, facing straight toward camera.
- `still-side.png` — strict 90° orthographic side profile, facing left (`+z` → left edge).

## All 12 Clips (6 Attacks × Front & Side)

Every clip has a 12-frame timestamped contact sheet (`f00 0.00s`–`f11 4.95s`) under `sheets/<clip>-sheet.jpg` extracted by `make_sheet.py`. Exact prompts, `media_id`s, and timings are saved in `generation-log.json` and `run_videos.py`.

| # | Attack | Clip | Starts from | Credits | Audited 4-Phase Timing (`gather / held / blow / settle`) | Honest Clip Faults (to compensate when authoring `Rig` poses) |
| :-: | :--- | :--- | :--- | :-: | :--- | :--- |
| 1 | **Chained Bedframe Sweep** | `01-bed-sweep-front.mp4` | `still-front.png` | 15 | `0.46–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked. Brief duplicate trailing bedframe on viewer right in `f07–f08`; torso twists ~90° at `f05` while shutters stay flat front; minor foot pivot `f05–f08`. |
| 1 | **Chained Bedframe Sweep** | `01-bed-sweep-side.mp4` | `still-side.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–2.75s` / `3.20–4.95s` | Camera locked left. Noticeable forward foot step/slide `f02–f08` returning at `f09`; both bedframes stack forward at `f05` and cross near torso at `f07`. |
| 2 | **Overhead Double Bedframe Slam** | `02-bed-slam-front.mp4` | `still-front.png` | 15 | `0.46–1.37s` / `1.83s` / `2.29–2.75s` / `3.20–4.95s` | Camera locked. Persistent dark ground bar/shadow remains under bedframes `f07–f11`; shutters hop up at `f04`; knees compress lightly on `f05` impact (exaggerate knee compression in code). |
| 2 | **Overhead Double Bedframe Slam** | `02-bed-slam-side.mp4` | `still-side.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–2.75s` / `3.20–4.95s` | Camera locked left. Extra tumbling bar fragment ahead of bedframe `f05–f06` leaving persistent ground bar `f07–f11`; slight trailing foot shift `f03–f07`. |
| 3 | **Telekinetic Iron Shutter Clap** | `03-shutter-clap-front.mp4` | `still-front.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | **Cleanest clip overall** — camera locked, feet planted, crisp wide-spread gather to explosive shutter clap + ember splinter burst; minor upper-arm overlap with shutters at `f07`. |
| 3 | **Telekinetic Iron Shutter Clap** | `03-shutter-clap-side.mp4` | `still-side.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked left. Both shutters overlap in profile depth until `f08`; raised knee `f03–f09` crowds the hanging bedframe (keep legs planted in code). |
| 4 | **The House's Great Inhale / Heave** | `04-bellows-inhale-front.mp4` | `still-front.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked. Wings/ribs expand subtly so `f06–f08` reads strongest as the exhale shockwave ring; slight left-foot wobble at `f04` (exaggerate wing flare in `Rig` inhale). |
| 4 | **The House's Great Inhale / Heave** | `04-bellows-inhale-side.mp4` | `still-side.png` | 15 | `0.92–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked left. Great wing-flare gather `f02–f03` and strong forward exhale heave `f05–f06` (shutter/bedframe briefly tangle in plume; minor foot shift `f02–f06`). |
| 5 | **Watch-Lantern Lullaby Pulse** | `05-lantern-lullaby-front.mp4` | `still-front.png` | 15 | `0.00–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked, feet planted. Very subtle body gather (`f00–f03`) before abrupt chest light orb (`f04`) and wide arm-flare pulse (`f05–f07`); add slower hypnotic head tilt + arm framing by eye in code. |
| 5 | **Watch-Lantern Lullaby Pulse** | `05-lantern-lullaby-side.mp4` | `still-side.png` | 15 | `0.46–1.37s` / `1.83s` / `2.75s` / `3.20–4.95s` | Camera locked left, solidly planted stance. Double-peaked VFX (`f04` flash → `f05` dip → `f06` main shockwave ring); shutters stagger visibly side-by-side at `f04–f07`. |
| 6 | **Gaunt Stilt-Leg Scissor Lunge** | `06-stilt-lunge-front.mp4` | `still-front.png` | 15 | `0.46–1.37s` / `1.83s` / `2.29–3.20s` / `3.66–4.95s` | Camera locked, feet solidly planted. Clear deep crouch (`f01–f03`) and one-legged held silhouette (`f04`); forward depth flattens in orthographic front `f05–f07` (use side clip for stride length). |
| 6 | **Gaunt Stilt-Leg Scissor Lunge** | `06-stilt-lunge-side.mp4` | `still-side.png` | 15 | `0.46–1.83s` / `1.83s` / `2.29–3.66s` / `4.12–4.95s` | Camera locked left. Strong predatory high-knee gather (`f04`) and dramatic horizontal lunge across frame (`f05–f08`); abrupt jump back to neutral between `f08` and `f09` (author smooth step-back recovery by eye). |

## Reproducing Stills & Sheets

```bash
# Re-render the 1280x720 orthographic stills from the assembled 3D model (from DreamAction root):
node scripts/nightwatch-views.mjs docs/arena/reference/nightwatch nightwatch --views=front,side --flatSize=720 --flatWide=1280 --bg=#cfd4d0 --pad=1.42 --yShift=0.05 --flatOnly

# Re-extract a 12-frame contact sheet from any clip (from this folder):
python make_sheet.py 01-bed-sweep-front.mp4 sheets/01-bed-sweep-front-sheet.jpg
```
