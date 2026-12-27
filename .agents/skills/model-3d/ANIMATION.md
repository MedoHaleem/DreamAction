# Animation & viewport reference videos

All movement is code: joints worked out from **numbers** every frame. The game plays no animation files. Three kinds of body, each with its own home:

| Who | Where | Then |
| --- | --- | --- |
| **The banisher** | `scripts/arena/bearing.ts` and what it calls | read [BANISHER.md](BANISHER.md) |
| **A nightmare / boss**, or held weapon | `scripts/arena/creatures/`, `scripts/levels/creatures/` | step 1 Mode A below + "A creature" in `docs/arena/levels/BUILDING.md` |
| **Townspeople**, and the filmed run under sprint | `src/ui/campaign/town/` | continue here (Mode B + steps 2–5) |

New bones, an outside mesh, or HY-Motion: [RIGGING.md](RIGGING.md). Townspeople and `motion.ts` came from the card game; only `town-*` scripts draw them.

## What makes it good

- **Weight:** lean into a start, overshoot a stop; heavy mass sinks before it rises.
- **Follow-through:** hips lead, chest and head follow a beat later, hands/cloth/weapons last.
- **Gather, hold, blow, settle:** opposite motion first, held readable silhouette, explosive strike (`0.08–0.2 s`), heavy recovery.
- **Feet stay planted:** a foot moves through the air or not at all; measure slide.
- **Alive & responsive:** subtle uneven idle breath/habits; player input answers on the next frame and never alters aim or rules position.

## Where a movement comes from

- **By eye** — short non-repeating moves (reloads, simple blows, falls): write timed key poses, inspect, and mark `"by eye"`.
- **From `gflow` video (step 1)** — multi-attack boss/creature sets (Mode A: Front + Side renders of the finished 3D model) or locomotion cycles + start/stop transitions (Mode B: colour-coded side mannequin).
- **From HY-Motion** — only after user licence approval ([RIGGING.md](RIGGING.md)).

Worked examples:
- **Dual-viewport boss attacks:** `docs/arena/reference/nightwatch/README.md` (12 Front+Side clips, `run_videos.py`, `make_sheet.py`, `generation-log.json`, audited sheets).
- **Dive:** `docs/arena/reference/dive/README.md`.
- **Run cycle & transitions:** `D:\prog_src\Dream\docs\campaign\reference\run\README.md` (fall back to `dive/` if absent).

## 1. Video

### Credit gate & sequential runner (both modes)

- **Videos spend the user's Flow credits** (`3 cr/s` = `15 cr` per `5 s` `720p` clip on `omni-1.2-flash`). **Ask the user first** with clip count, model, duration, resolution, aspect ratio, `--max-credits` cap per clip, and estimated total cost.
- **Pilot first, never parallel:** generate Clip 1, check remaining credit balance, then run the remaining clips **strictly one at a time**. For 3+ clips, run a resumable script in a background session (skips valid existing `.mp4`s, logs JSON + credits to `generation-log.json`, stops immediately on `gflow` exit codes `4`, `10`, `47` — see [REFERENCES.md](REFERENCES.md)).
- Command (set `GFLOW_CLI_AGENT_CENTRIC_COMPOSER=1` only for this invocation after user approval; `<id>` is `project` in `docs/arena/reference/references.json` or `docs/arena/levels/references.json`):

```
GFLOW_CLI_AGENT_CENTRIC_COMPOSER=1 gflow video i2v -i <still>.png "<prompt>" --project <id> --model omni-1.2-flash --duration 5 --resolution 720p --aspect 16:9 --max-credits 30 --out-file <clip>.mp4 --json
```

### Mode A — Dual-viewport (Front + Side) orthographic model videos (attacks, creatures, bosses)

Use whenever the 3D model is already assembled:

1. **Render starting stills directly from the assembled 3D model** (`1280×720`, `16:9`, neutral studio grey `#cfd4d0`, generous margin `--pad=1.42` so wide swings never crop — e.g. `node scripts/nightwatch-views.mjs <out> <who> --views=front,side --flatOnly --flatWide=1280 --flatSize=720 --bg=#cfd4d0 --pad=1.42 --yShift=0.05`):
   - `still-front.png` — dead-on square front orthographic view.
   - `still-side.png` — strictly 90° side orthographic profile facing **left**.
2. **Generate a Front + Side pair per attack/move** (`N` moves = `2N` clips).
3. **Lock every prompt with three fixed blocks** (see `docs/arena/reference/nightwatch/run_videos.py`):
   - **Locked camera header:** *"Locked orthographic front view [or 90-degree side profile facing strictly LEFT], completely static camera, no zoom, no pan, no rotation, no cuts, plain solid light-grey studio background throughout."*
   - **Locked anatomy guard:** enumerate exact limb, weapon, and silhouette counts from the still and forbid duplicating or spawning extra limbs or props.
   - **4-phase timing footer:** explicit windows for wind-up `gather` (`0.0–1.3s`), `held silhouette` (`1.3–1.7s`), explosive `strike` (`1.7–2.8s`), and heavy `overshoot + smooth recovery` to neutral planted feet (`2.8–5.0s`); real-time weight, no text, silent.

### Mode B — Colour-coded side mannequin videos (locomotion cycles & transitions)

- **Distinct colours per segment:** give all eight limb segments and both feet far-apart hues so `track.py` never confuses foot with shin or forearm with shin.
- **Settle the still first:** paint with `gflow run --config` (as `reference-views.mjs` does), verify arm/leg count, and match the game's starting stance width.
- **Chain clips:** take a clean frame from one clip as the next clip's start so body scale and pace carry over.

### Contact sheet extraction & visual audit

Extract a **4×3 (12-frame) timestamped contact sheet** (`f00 0.00s` … `f11 4.92s`) from every `.mp4` via `ffmpeg`/`ffprobe` (or `cv2`) + PIL (`docs/arena/reference/nightwatch/make_sheet.py`). Open and inspect **every** sheet (delegate batches of 4+ sheets to read-only auditor subagents returning text-only findings).

**Done when** every `.mp4` has an audited 12-frame **contact sheet** with logged 4-phase timestamps (or limb-swap/skip faults) and honest per-clip I2V artifact notes (camera drift, duplicated props/trails, floor shadow bars, abrupt recovery snaps).

## 2. Numbers

- **Mode A (attacks / creature moves):** read 4-phase timestamps (`gather`, `hold`, `strike`, `recover` in seconds) and key silhouettes from both Front and Side **contact sheets**; note every I2V fault procedural `Rig` code must override.
- **Mode B (locomotion cycles & transitions):** copy `track.py` and (for cycles) `cycle.py` from `run/` (or `dive/track.py` + `dive_keys.py` for prone/dive motion). Set `SEG` hues, `tall`, period search window, landing frame `t0`, and pixel height to your clip and inspect the overlay sheet. Print frame-by-frame landing/lift-off key poses (`a`, `up_end`, `low_end`, `top`, `low`) from `track.py`'s JSON.

**Done when** cycles are tables, every attack or transition is a list of timed key poses with seconds, and anything unread from video is marked `"by eye"`.

## 3. Build (gait & transitions)

Before the first edit, copy `src` and `scripts` to your scratch folder at the same moment (**the code before**; `HEAD` can lag uncommitted work).

| File in `src/ui/campaign/town/` | Holds |
| --- | --- |
| `gait.ts` | filmed cycle tables |
| `gait-sprint.ts` | banisher sprint deltas |
| `steps.ts` | foot placement across walk/run strides |
| `launch.ts` | start from stand, as planned steps |
| `halt.ts` | stop, as planned steps |
| `fist.ts` | closed hand shader target |
| `motion.ts` | 60 Hz speed/stride/transition (`scripts/arena/sprint.ts` for banisher) |
| `pose.ts` | joint solver |

- **Feet stay planted:** ground foot moves back at exact body speed; hold landing foot clear until the final `0.07 s`.
- **Transitions are planned steps** (not speed easing). Compare transition seconds with the video and let the user pick responsiveness vs realism; keep existing acceleration until told otherwise.
- **Left foot lands at stride `0`, right at `0.5`.**
- **Shared `pose.ts`:** keep new `PoseInput` fields optional with zero effect when omitted (`< 1.4 m/s` townspeople stay untouched by `> 1.9 m/s` sprint rules). Pass new fields through all four call sites (`puppet.show` in `scripts/arena/bearing.ts`, `gather` in `scripts/town-lab.ts`, `input` in `scripts/town-film.mjs`, and the pose test).
- **Boneless parts deform in shaders** (`fist.ts` + `people-shaders.ts`, normals included).

**Done when** every timed key pose from step 2 occurs in code, in order.

## 4. Check (gait & transitions)

Film the banisher in game context with `scripts/banisher-film.mjs` ([BANISHER.md](BANISHER.md)). When editing `gait.ts`, `steps.ts`, `launch.ts`, or `halt.ts`, also run 16 gait takes (~10 s each):

```
node scripts/town-film.mjs <folder> --play="0.2 stand, 1.8 run, 1.5 stand"
node scripts/town-film.mjs --takes --play="0.2 stand, 1.8 run, 1.5 stand"
```

Keep judged slices short (`slide` sums heel + ball drift). Photograph other people with `town-capture.mjs` ([PEOPLE.md](PEOPLE.md)).

1. **Inspect** `sheet.jpg` beside the video **contact sheet**, side and `--view=behind` (`--every=1 --from=<s>` for fast transitions; `town-capture.mjs` for close-ups).
2. **Vary entry timing:** `--takes` covers 16 stride/release moments; mirror them in the test plus mid-transition reversal, mid-launch release, and `--wall`.
3. **Regression diff against code before:** import old `pose` from your scratch copy by absolute path and verify `0` bone delta across all `rest` states for speeds `0..1.9` unless changed by request.
4. **Live check:** `npm run dev`, open a level (`W` + `Shift`; page does not auto-reload; `servePages` in `scripts/lib/town-page.mjs` can dispatch keys; note explicitly if not felt by hand).
5. Run town tests and `npm run typecheck`.

If a case fails, measure it on **the code before** across all 16 takes before touching assertions; if already failing there, exclude with a comment and report to the user.

**Done when** all five checks have run, every transition take slides `< 6 cm`, and no point jumps `>= 20 cm` in one step (or known exceptions like flat wall impact / walk-to-run are no worse than before and reported numerically).

## 5. Record

Save videos, stills, runner/sheet scripts, `generation-log.json`, and `sheets/*.jpg` in `docs/arena/reference/<name>/` (transitions go inside their movement's folder). Write `README.md` (pattern: `docs/arena/reference/nightwatch/README.md` or `dive/README.md`) with clips, credit spend, 4-phase timestamps or tables, what was set by eye, honest per-clip I2V faults, and game-vs-video durations.

**Done when** another session can reproduce or re-measure the animation from that folder alone. A movement set purely by eye needs no folder (note `"by eye"` at the top of its source file).
