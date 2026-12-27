# Multipart modelling, parallel polish, and seam review

Disclosed reference for **multipart** builds (bosses, creatures, articulated props) in [SKILL.md](SKILL.md).

## 1. Decomposition & shared kit (`<name>-kit.ts`)

Split the subject into 4–8 structural modules (e.g. `head`, `torso`, `canopy`, `arms`, `legs`, `weapons`), one assembler (`<name>.ts`), and one shared kit (`<name>-kit.ts`). Lock every cross-part contract in `<name>-kit.ts` **before** any part is modelled:

- **`JOINTS`**: exact 3D anchor coordinates in metres (`+x` left, `+y` up, `+z` forward) shared by adjacent parts and the `Rig` skeleton.
- **Palette & colour grammar**: shared colour/skin tokens (`NW` / `C`). Enforce strict glow roles for nightmares/bosses — `lit: "weak"` amber `#ffb02e` **only** on shootable weak spots, `lit: "threat"` ember `#ff4a22` **only** on lethal/telegraph elements, `lit: "plain"` everywhere else.
- **Shared finish & standalone wrapper**: export `Finish` and a `standalonePart(...)` helper so every part renders identically standalone and assembled.
- **Triangle budget**: assign per-part budgets summing under the model cap (`<= 7,000` enemy, `<= 16,000` boss), leaving ~10% headroom for seam collars and chains.

## 2. Workshop & lockfile-serialized renderer

Follow the `scripts/nightwatch-views.mjs` + `scripts/nightwatch-workshop.{html,ts}` pattern:

- **Per-part outputs** (`<scratch>/<part>/pass{1,2,3}/`):
  - Orthographic flat views (`front.png`, `side.png`, `back.png`, `three-quarter.png`) on flat green for `compare-views.py`.
  - `painted-sheet.png`: 6-panel turnaround in the game's actual impasto WebGL shader (`Front`, `3/4 Front-Left`, `Left Side`, `Back`, `3/4 Front-Right`, `Close-Up`).
  - `check.json`: bounding box in cm, triangle count, bone count, and `lowest` Y across test poses (`idle`, `rest`, extreme pose).
- **Full-assembly extra outputs** (`<scratch>/assembly/pass{1,2,3}/`):
  - `seams-sheet.png`: 6-panel zoomed close-up sheet targeting every inter-part junction (neck/yoke, chest/shoulders, back/spine, pelvis/hips, knees/ankles, hands/weapons).
- **Video-still export flag**: support `--flatOnly --flatWide=1280 --flatSize=720 --bg=#cfd4d0 --pad=1.42 --yShift=0.05` so the same workshop outputs clean `16:9` neutral-studio orthographic stills for [ANIMATION.md](ANIMATION.md).
- **Lockfile serialization**: wrap headless Chrome launch in an OS lockfile (`openSync(lockPath, "wx")` with stale-lock cleanup >3 min) so parallel part workers never collide on ports or WebGL contexts.

## 3. Parallel part workers & visual context hygiene

- Independent parts can fan out in parallel to scoped worker subagents: each worker owns **only** `<name>-<part>.ts` and its scratch pass folders, must not edit `<name>-kit.ts` or sibling parts, and runs all 3 **ugliest**-first screenshot passes plus `tsc -p scripts/levels/tsconfig.json --noEmit` before reporting done.
- **Image context hygiene**: inspecting many sheets in the main session bloats prompt context and slows turns. When auditing 4+ sheets (viewport batches, multi-part sheets, or 12-clip animation sheets), delegate visual inspection to a read-only auditor or **fresh critic** subagent returning **text-only** findings with exact views, seams, and measurements.

## 4. Assembly & seam rules (verify every pass)

1. **Shared anchors do not guarantee clearance**: verify cross-part bounding overlap mathematically **and** in `seams-sheet.png` — anchors alone miss collars stabbing pauldrons, spine crests poking through rear plates, or held props clipping wrists and legs.
2. **Arc-length spacing on curved chains/links**: when placing or reducing discrete links along a sagging 3D curve, space links by **arc length** (never uniform parametric `t`) and verify consecutive 3D chord distances stay smaller than inner link hole spans so steep ends never open air gaps.
3. **Cross-part value/material consistency**: check `painted-sheet.png` across seams so bone, porcelain, wood, and iron share exact `<name>-kit.ts` tokens instead of drifting in hue or brightness.
4. **Triangle-cap discipline**: track total triangles from Pass 1; trim hidden back faces, duplicate internal caps, and oversized lathe segment counts before reducing visible silhouette detail.
5. **Seam collars & grounding**: overlap bent joints or add joint collars/sockets so poses never gape, and assert `lowest: 0` across every grounded pose in `check.json`.
