# Reference pictures with gflow

Two kinds, for two questions. **Orthographic flat views** say what shape a thing is. A **paint-over** says how light, colour, and surface should feel in the finished town. Read **numbers** only from orthographic views: a paint-over follows the picture under it, keeps old shapes even when words ask for new ones, and invents patterns.

Both spend the daily quota of the user's Google account: run **strictly one `gflow` job at a time** (never concurrent).

## Orthographic flat views

```
node scripts/reference-views.mjs <name> "<what it is>" --height <m> [--from <picture>] [--person] [--page "light green"]
```

The front is painted first, and every other view is derived from it (~30 s per view; run in the background).

- **Describe parts by count, shape, symmetry, and colour**: `"four straight legs, a flat square seat, two posts, one wide top rail"`. Anything left vague drifts between views.
- **`--from` requires a true square-on front image of the subject alone.** Crop it out of a sheet first (`*-turnaround.png` "side" views are 3/4 views, so take only the front). **Never pass a 3/4-perspective concept art image into `--from`**: `gflow` copies the 3/4 pose into `front.jpg` and `side.jpg`, ruining orthographic measurement. Starting from 3/4 concept art, omit `--from` and describe every part explicitly by count, shape, and colour instead.
- **`--page` for white or pale subjects**: pass `--page "light green"` so pale edges do not merge into a white page during `compare-views.py`.
- **`--height`** is real height in metres (ask the user when neither the game nor common knowledge sets it).

### Multipart per-part viewports

For a **multipart** model ([MULTIPART.md](MULTIPART.md)):

1. Paint the **whole-body** orthographic set (`<name>`) first so proportions and shared silhouette are settled.
2. Paint **one isolated orthographic set per part** (`<name>-head`, `<name>-torso`, `<name>-arms`, etc.) sequentially, carrying the exact material/colour phrasing and part height from the whole-body set so parts match at assembly.

### Visual audit

Open and inspect **every** generated picture (for multipart batches of 4+ sets, delegate inspection to a read-only auditor subagent returning a text-only fault table). `compare-views.py set` checks outlines only, so look for what it cannot see:

- a part present in one view and missing or duplicated in another
- a front or side view showing 3/4 perspective bleed (or a side view repeating the front's arches/legs)
- far legs ending higher than near ones (perspective foreshortening — they reach the ground)
- a top view whose dimensions disagree with front and side

Repaint an odd view with `node scripts/reference-views.mjs <name> --views <view>`, **twice at most**. When the front is wrong, re-run the whole command (dropping `--from` if 3/4 bleed came from the source image). If views still disagree, trust front for width/height and side for depth.

**Done when** every whole-body and per-part view has been opened and audited, every visual fault and `compare-views.py set` disagreement is recorded with the view you believe, and no 3/4 bleed remains in front/side/back.

## Paint-over of the town as it is

1. Photograph the view: `node scripts/town-capture.mjs <folder> <name> '{"shot":{"eye":[x,y,z],"at":[x,y,z],"fov":46}}'`. (`scripts/town-lab.ts` lists valid pose fields.)
2. Save as `docs/campaign/reference/inputs/<name>.jpg`. In `docs/campaign/reference/references.json`, copy the `city-ahwa` entry, update what is in the picture, and keep its opening (place, style, light) plus `"paint-over of this exact view, same camera and layout"`.
3. Run `node scripts/build-campaign-reference.mjs <name>`.

**Done when** the paint-over lines up with the photograph (same camera, everything in place). After two drifting repaints, show the user both pictures.

## When gflow stops

Single source of truth for `gflow` exit codes across references and videos. Wrapper scripts exit `1`; read `gflow`'s own exit code in their output (`reference-views.mjs` prints the resume command).

| gflow exit | Meaning | Action |
| --- | --- | --- |
| `4` or `47` | Rate limit or daily quota exhausted | Stop immediately. Report what remains unpainted/ungenerated and any reset time printed. |
| `10` | Google flagged the profile as automated | Stop for at least an hour; retries worsen the lock. Tell the user. |
| `11` | Account uses Flow's agent composer whose price `gflow` cannot read | Nothing was charged. `gflow run --config` (`reference-views.mjs`) works; `build-campaign-reference.mjs` (`image i2i`) stops — tell the user. For videos, see [ANIMATION.md](ANIMATION.md). |
| other | Run `gflow docs errors` | Follow the documented recovery for that code. |
