---
name: model-3d
description: Model 3D props, people, creatures or multipart bosses, rig skeletons (UniRig/HY-Motion), animate characters or attacks, generate gflow orthographic viewports, paint-overs or front-and-side animation videos, or build three.quarks visual effects.
---

# Modelling from measured orthographic references

Shape is settled by **numbers**: centimetres read off **orthographic** views. Every part and every assembly goes through **3 screenshot review passes**, fixing the **ugliest** defect first, before a **fresh critic** signs off.

- **Only reference pictures wanted?** Follow [REFERENCES.md](REFERENCES.md) to its completion criterion and stop.
- **Animation or front-and-side attack/movement videos?** Follow [ANIMATION.md](ANIMATION.md) in place of the steps below. The banisher also uses [BANISHER.md](BANISHER.md).
- **Visual effect?** Always use `three.quarks` and follow [EFFECTS.md](EFFECTS.md) in place of the steps below.
- **Bones, UniRig, or HY-Motion?** Read [RIGGING.md](RIGGING.md).
- **Multipart model (boss, creature, or complex assembly)?** Read [MULTIPART.md](MULTIPART.md) before step 1 for kit anchors, parallel workers, seam close-ups, and lockfile-serialized renders.
- **A nightmare, boss, or held weapon?** Read "A creature" in `docs/arena/levels/BUILDING.md` as well: it covers creature rules, colour grammar, and capture scripts.
- **A person (`.rhai`) or something worn/carried?** Read [PEOPLE.md](PEOPLE.md) as well: people are rendered, posed, and checked differently.

Single town props are `PaintMesh` calls in `src/ui/campaign/town/*.ts` (placed by `layout.ts`), rendered flat with:

```
node scripts/prop-views.mjs <folder> --at=<x>,<z> --radius=<m> --heading=<rad> --high=<m>
```

Read a script's opening comment before its first run. Check `git status` before editing a tracked file; if uncommitted work exists, agree with the user who goes first and keep a backup in your scratch folder. Renders, sheets, and check JSON go to your scratch folder. Commit only when asked.

**Editing an existing model:** render it first and record size, triangles, `paint id`, and warnings. Step 2 lists only changed parts and what they touch. Preserve `paint id` (give added parts a look with an explicit `id`; call `mesh.freshId()` for each removed part) so downstream brush strokes stay unchanged. Report unrelated differences and leave them untouched.

## Steps

### 1. Decompose & Reference

Decide single-piece vs **multipart**. For any complex subject (boss, creature, intricate multi-section prop), break it into named parts first ([MULTIPART.md](MULTIPART.md)).

Reuse existing **orthographic** views in `docs/campaign/reference/views/<name>/` (or `docs/campaign/reference/banisher-front.png`, `-side`, `-back`). Otherwise paint them with [REFERENCES.md](REFERENCES.md): for a **multipart** build, paint the whole-body viewport set **and** one isolated orthographic set per part.

**Done when** every whole-body and per-part view meets [REFERENCES.md](REFERENCES.md)'s completion criterion (every view opened and audited; every fault or view disagreement logged with which view wins). If views cannot be painted, ask the user whether to wait or proceed from agreed sizes; if proceeding, log them under `settled` and report step 1 and `pair` checks as not done.

### 2. Numbers & Shared Anchors

Measure centimetres off orthographic views:

```
python scripts/compare-views.py read <view> --height <m> --up 8,45 --across=-20,0
```

Write them to `parts.json` beside the views, in centimetres on the subject's axes:

```json
{
  "size": { "wide": 50.6, "high": 92, "deep": 50.9 },
  "parts": {
    "seat": { "side": [-25, 25], "up": [38.8, 45], "front": [-25, 25], "colour": "C.cane", "on": "legs" },
    "rear legs": {
      "pair": true, "colour": "C.wood", "on": "ground",
      "rows [up, side, side, front, front]": [[0, 16.1, 21.6, -25, -19], [45, 15.6, 20.5, -23.2, -17.5], [92, 19.2, 23.6, -25.4, -22]]
    }
  },
  "settled": ["The side view repeats the front's inner legs, 15.6-18.9 across: left out."]
}
```

- `+side` runs to the subject's left (right in front view). `+front` runs forward: flip the sign read from left-facing side views (`views/`); keep the sign and pass `--mirror` to `pair` for right-facing side views (`banisher-side.png`).
- Zero is the ground placement anchor (`--at` or `.rhai` origin). `read` measures from the outline midpoint instead; calibrate the offset on an asymmetric render against a known code coordinate.
- Read `side` and `up` from front, `front` from side. Tapered/leaning parts use `rows`; round parts use `rows [up, radius]`; mirrored pairs are written once.
- Keep colours within the project's palette (`C` in `kit.ts`, `.rhai` header, or creature colour grammar). Report view-vs-palette mismatches and change only when asked. Any dimension absent from views comes from the user.
- For **multipart** builds, lock shared joint anchors (`JOINTS`), shared palette/finish tokens, and per-part + total triangle budgets in `<name>-kit.ts` before modeling any part ([MULTIPART.md](MULTIPART.md)).

**Done when** every visible part (for an existing model, changed parts and what they touch) is listed in `parts.json`, every step 1 fault is in `settled`, shared kit anchors/budget are locked (if multipart), and the user approves the list.

### 3. Model Each Part — 3 Ugliest-First Review Passes

- **Single-piece prop:** check callers first (`SEAT`/`handGoal` in `pose.ts`, `layout.ts` solid, `town.test.ts` limits), block out every part at its numbers (so total height scales `compare-views.py` accurately) to within 1 cm of `parts.json`, then refine one part at a time.
- **Multipart model:** build each part independently in its own module against its per-part orthographic views and shared kit anchors (parallel scoped workers allowed when the workshop renderer serializes Chrome via lockfile; see [MULTIPART.md](MULTIPART.md)).

Run **3 distinct visual review passes (`pass1`, `pass2`, `pass3`)** on every part:

1. Render orthographic views (`front`, `side`, `back`, `three-quarter`), a **6-angle painted turnaround sheet** (`painted-sheet.png`), and metrics (`check.json`: cm bounds, triangle count, bones, lowest Y). For outline checks against reference views, run:
   ```
   python scripts/compare-views.py pair <reference> <render> --height <m> --tolerance 1.5 --sheet <sheet>.png
   ```
   Use `--between <lo>,<hi>` to isolate one part's height band; default 3% tolerance is loose for single parts.
2. Open and inspect every rendered screenshot (compare silhouette panels for interior details `pair` cannot see).
3. Name the **ugliest** defect visible (broken silhouette, boxy primitive, floating/clipping mount, wrong shading/colour, >1–2 cm drift) and fix it — plus measured `pair` deltas — then re-render into the next pass folder.

**Done when** every part has completed all 3 passes (`pass1`, `pass2`, `pass3` saved in scratch), matches `parts.json` bounds, fits its triangle budget, and typechecks cleanly (`tsc` exit `0`). If visible faults remain after pass 3, show the user the pass-3 sheet and what is still off.

### 4. Assemble & 3-Pass Fresh Critic Review

Assemble all parts on the shared anchors/skeleton. Render full orthographic views, 6-angle `painted-sheet.png`, a **6-panel seam close-up sheet** (`seams-sheet.png` covering every inter-part junction; see [MULTIPART.md](MULTIPART.md)), and `check.json`.

Run **3 assembly review passes** with a **fresh critic** — a read-only subagent given only the reference views, assembled renders, turnaround + seam sheets, and `check.json`, with nothing about how you built it:

1. Ask the **fresh critic** for `ACCEPT` or `REJECT` and up to 5 problems, **ugliest/worst first**, each naming the view/seam and the concrete fix (cm offset, clearance, curve spacing, material, or tri cut).
2. Fix every blocking/ugliest defect, re-render, re-typecheck, and submit the next pass until all 3 passes complete.

**Done when** all of these hold:

- All 3 assembly review passes have completed and the final **fresh critic** verdict is `ACCEPT` (or remaining trade-offs are shown to the user with reasons).
- Bounding size matches `parts.json` to 1 cm; before/after triangle counts are reported and within cap.
- Zero unaddressed `CUT OFF?`, `LOOSE`, `FLOATS`, `SUNK`, or `lowest < 0` warnings.
- `compare-views.py pair` is within tolerance in front, side, and back, or every residual difference is justified in `settled` / user-approved.
- In-place check and tests pass:
  - Town props: `node scripts/town-capture.mjs <folder> close '{"shot":{"eye":[-16.4,1.5,4.2],"at":[-14.55,0.5,2.05],"fov":40}}' player '{"hero":[-15.2,0.4,0.45]}'` and `node node_modules/vitest/vitest.mjs run src/ui/campaign/town`.
  - Nightmares/bosses: `node node_modules/typescript/bin/tsc -p scripts/levels/tsconfig.json --noEmit` exits `0` (plus `levels-views.mjs`, shape, and motion tests from `BUILDING.md` once wired).
  - Report any check that could not run as not done.

### 5. Reference Videos & Handoff (when animating)

When the finished assembly needs attack or movement animations, render clean `16:9` neutral-studio orthographic **front** and **side** starting stills from the assembled model and continue in [ANIMATION.md](ANIMATION.md).

## Corrections

When the user corrects a model, update its `parts.json` (the number, or a line under `settled`). Add a rule here or in [MULTIPART.md](MULTIPART.md) only when it holds for future models too, merging it into an existing rule rather than duplicating.
