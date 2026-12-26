# Animation

All movement is code: joints worked out from a few numbers, every frame. The game plays no animation files. Three kinds of body, and each has its own place:

| Who | Where | Then |
| --- | --- | --- |
| **The banisher** | `scripts/arena/bearing.ts` and what it calls | read [BANISHER.md](BANISHER.md) |
| **A nightmare**, and a weapon in his hand | `scripts/arena/creatures/`, `scripts/levels/creatures/` | read "A creature" in `docs/arena/levels/BUILDING.md` |
| **The townspeople**, and the filmed run under his sprint | `src/ui/campaign/town/` | go on here |

New bones, a mesh from elsewhere, or a movement made by a program: [RIGGING.md](RIGGING.md).

The townspeople and `motion.ts` came along from the card game. This game shows neither; only the scripts called `town-` do.

## What makes it good

For all three, and what a critic looks at first:

- **Weight.** The body leans into a start and is carried on by a stop. A heavy thing sinks before it rises and swings past where it comes to rest.
- **One thing after another.** Hips lead, chest and head follow a moment later, hands, coat and gun come last. Everything at once looks like a puppet.
- **Gather, blow, settle.** The opposite way first, then quick, then slowly out of it. Hold the pose that has to be read.
- **Feet stay planted.** A foot moves through the air or not at all. Measure it; the eye forgives a slide that the player feels.
- **Never quite still, never twice the same.** Breath, a shift of weight, a habit now and then. Uneven, so that no loop shows.
- **The player comes first.** An answer to a key begins in the next picture, and nothing drawn moves the aim or the place where the rules have him.

## Where a movement comes from

- **By eye**, for whatever is short or never repeats: a reload, a blow, a fall. Write key poses with their seconds, build, look, and mark them "by eye".
- **From a video**, for a cycle or a movement of the whole body: steps 1 and 2 below. A movement has two halves that fail separately: the **cycle** (a stride that repeats) and the **transitions** (setting off, stopping). A cycle that matches its video still looks bad when the transitions were left to easing.
- **From HY-Motion**, only after the user said yes to its licence: [RIGGING.md](RIGGING.md).

Two worked examples, with videos, readers, prompts and what was set by eye. The dive is here: `docs/arena/reference/dive/README.md`. The run stayed in the card game's repository, `docs/campaign/reference/run/README.md` there, on the user's machine in `D:\prog_src\Dream`. "The README" below is the run's; when that folder is missing, work from the dive's.

## 1. Video

One clip for the cycle and one for each transition, side view, of a mannequin that has a colour for every limb.

- **Colours are how it is read.** Give all eight limb segments and both feet hues of their own, far apart. In the run, foot and shin shared one, so how the foot tips could not be read, and a teal forearm passed for a cyan shin.
- **Settle the still first.** Its prompt is in the README; paint it with `gflow run --config`, as `reference-views.mjs` does. Count its arms and legs, for the first one had three legs and every clip inherits its still. Stand it as he stands in the game: the run's mannequin began with one foot 41 cm behind the other and he with 8, so the first swing could not be read off.
- **Chain the clips**: take a clean frame of one clip as the start of the next, so that body, size and pace carry over. Reuse the prompts in the README and change only what the body does.
- **Videos cost the user's credits**, 3 a second in December 2026. Ask first, with the number of clips and a limit for each; make one, read the balance, then go on. The command, from the folder with the still:

```
GFLOW_CLI_AGENT_CENTRIC_COMPOSER=1 gflow video i2v -i <still>.png "<prompt>" --project <id> --model omni-1.2-flash --duration 5 --resolution 720p --aspect 16:9 --max-credits 50 --out-file <clip>.mp4 --json
```

The variable accepts a price that gflow cannot promise. Set it for this one command, after the user's yes. `<id>` is the `project` in `docs/arena/reference/references.json`.

Done when you have looked at every clip as a sheet of frames and written down where limbs swap colour, vanish or skip.

## 2. Numbers

Copy `track.py` and, for a cycle, `cycle.py` from the run's folder; the dive's `track.py` also reads a body that lies down, and its `dive_keys.py` prints key poses. `track.py` prints in how many frames it saw each limb; set its hues (`SEG`) to your mannequin and look at its overlay sheet. `cycle.py` finds the period and averages the strides, but carries the run's own numbers: the range it looks for a period in (23 to 28 frames), the frame of a landing (`t0`), and the height of the mannequin in pixels (529, its head at 101). Set those to your clip, and `tall` in `track.py` too.

For each transition, list its **key poses**: the frame and second of every landing and lift-off, which foot, and at each one the lean, the height of the head, the knees and the elbows. Print it, frame by frame, from the JSON that `track.py` writes, as `start.py` does for the start. Each limb has `a` (degrees forward of straight down), `up_end` and `low_end`; `top` and `low` are the highest and lowest pixel.

Done when the cycle is a table, every transition is a list of key poses with seconds, and whatever the video does not show is marked "by eye".

## 3. Build

Before the first edit, copy `src` and `scripts` to your scratch folder, both at the same moment. That copy is **the code before**; `HEAD` can be older than the uncommitted work you start from.

| File in `src/ui/campaign/town/` | Holds |
| --- | --- |
| `gait.ts` | the cycle's tables, as filmed |
| `gait-sprint.ts` | the banisher's sprint, as differences from them |
| `steps.ts` | where a foot is in a walking or running stride |
| `launch.ts` | the start from a stand, as planned steps |
| `halt.ts` | the stop, as planned steps |
| `fist.ts` | the closed hand |
| `motion.ts` | speed, stride and which transition is on, 60 times a second; for the banisher `scripts/arena/sprint.ts` does this |
| `pose.ts` | all of it turned into joints |

- **Feet stay planted.** A foot on the ground moves back under the body exactly as fast as the body moves forward. Take the swing of the leg from the video and the way of the standing foot from the game's speed. Hold a landing foot clear until its last 0.07 s: blended early into the pose it lands in, the braking heel skimmed the ground for 16 cm.
- **A transition is planned steps.** The first stop eased the speed down and blended the feet into the standing pose: 0.6 s, with some 30 cm of sliding on flat soles alone, and the user sent it back. `halt.ts` decides every landing the moment the player lets go, then moves the feet to those places. It takes 1.0 to 1.2 s; the video's takes 1.4.
- **Time is measured too.** Compare the seconds of each transition with the video's, and tell the user both. How far apart they may be is the user's call, because a short transition trades looks for quick controls, and a long stop carries him further after the key is let go. Until they say, keep the acceleration the game has.
- **The left foot lands at stride 0 and the right at 0.5.** Footsteps are heard from that.
- **Everybody shares `pose.ts`.** Make a new `PoseInput` field optional, and let its absence change nothing. The townspeople stay under 1.4 m/s, so whatever begins above walking speed (1.9) reaches the banisher alone.
- **A new field is passed on in four places**: the call of `puppet.show` in `scripts/arena/bearing.ts` for the game, `gather` in `scripts/town-lab.ts` for photographs, `input` in `scripts/town-film.mjs` for films, and the test that poses him. Where it is missing, you see or test the old movement and nothing complains.
- **What has no bone is moved in the shader.** Hands have one bone each. `fist.ts` works out where each corner goes, and `people-shaders.ts` blends towards it, normals included, for the paint and the contour alike.

Done when every key pose from step 2 happens in the code, in its order.

## 4. Check

**The banisher as the player sees him** is filmed and measured with `scripts/banisher-film.mjs`: [BANISHER.md](BANISHER.md). The script here shows the gait alone, steered by the card game's `motion.ts`, without a weapon and without his sprint. Use it when you change `gait.ts`, `steps.ts`, `launch.ts` or `halt.ts`, then film him in the game as well. Measure sixteen takes that differ in where the stride is. Each command takes about ten seconds:

```
node scripts/town-film.mjs <folder> --play="0.2 stand, 1.8 run, 1.5 stand"
node scripts/town-film.mjs --takes --play="0.2 stand, 1.8 run, 1.5 stand"
```

`slide` counts heels and balls of the feet, so an even run adds a few centimetres a second: keep the part you judge short.

Photograph anybody else with `town-capture.mjs`, as in [PEOPLE.md](PEOPLE.md).

1. **Look** at `sheet.jpg` beside a sheet of the video, key pose by key pose, from the side and with `--view=behind`. A transition fills three or four pictures of the usual sheet: add `--every=1 --from=<s>`. Take a close-up of a changed part with `town-capture.mjs`.
2. **Change the moment.** One good moment hides bad ones. For a stop, vary when he lets go; for a start, vary the stride he stands in. `--takes` does both; put the same sixteen into the test. Also cover: off again halfway through, letting go halfway through, and a wall in the way (`--wall`).
3. **Compare with the code before.** In a throwaway test, import `pose` from your copy by its absolute path (`C:/...`) and compare all `bones` with the new one, for every `rest` at speeds 0 to 1.9. The worst difference is 0, unless the user asked for a change there.
4. **Play it**: `npm run dev`, then a level at the address it prints, W with Shift held. The page does not reload by itself. Films do not use the game's keys or its camera. A script can press the keys: `servePages` in `scripts/lib/town-page.mjs` opens the page, and its `send` takes `Input.dispatchKeyEvent`. Say that nobody has felt it by hand.
5. Run the town tests and `npm run typecheck`.

When a case fails, measure it on the code before, in all sixteen takes, before you touch the test. A change to one transition shifts the stride in which the next one begins, so a case that passed at one moment by luck can fail through no fault of yours. If the code before is as bad in any take, leave the case out of the test, say so in a comment, and tell the user.

Done when all five have run, and in every take the transition slides less than 6 cm and no point jumps 20 cm in one step. Where a case misses that, it is no worse than before and the user has its numbers: running flat into a wall is one, and going from a walk into a run another.

## 5. Record

Put videos, readers and prompts into `docs/arena/reference/<movement>/`; a transition goes into the folder of the movement it belongs to. Its README is like the dive's: what came from which clip, what was set by eye, the faults of the clips, and the seconds in the game against the seconds in the video.

Done when somebody could measure the tables again from that folder alone. A movement set by eye needs no folder: the comment at the top of its file says so.
