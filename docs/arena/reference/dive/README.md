# The banisher's Max Payne shootdodge (diving jump)

Side-view videos of a 10-colour mannequin (distinct hue for each of the 8 limb segments plus both feet), made with `gflow` (`omni-1.2-flash`, 720p, 16:9, **45 credits total**: 3 × 15 cr; balance 10,050 → 10,005).

| File | What it shows | Starts from | Credits |
| --- | --- | --- | --- |
| `mannequin.png` | 10-colour orthographic side-profile ready stance (1280×720, 56% height) | `nano2` via `gflow run --config` | 0 (daily image quota) |
| `d1.mp4` | forward Max Payne shootdodge: coil, launch, airborne arch, pelvis-first landing, chest slide, prone aim | `mannequin.png` | 15 |
| `d2.mp4` | prone-to-standing combat get-up recovery (chest press, tripod knee tuck, planted-foot stand-up) | frame 90 of `d1.mp4` (`d1_prone.png`) | 15 |
| `d3.mp4` | backward supine shootdodge: coil, backward launch, scissored supine flight, glutes/back slide, propped supine aim | `mannequin.png` | 15 |

Overlay sheets (`d1-sheet.jpg`, `d2-sheet.jpg`, `d3-sheet.jpg`) draw the tracked bones and torso axis over 24 evenly spaced frames of each clip.

## Reproducing the measurements

In this folder:

```bash
python track.py d1.mp4 d1.json d1-sheet.jpg
python track.py d2.mp4 d2.json d2-sheet.jpg
python track.py d3.mp4 d3.json d3-sheet.jpg
python dive_keys.py
```

Angle convention:
- **Limbs** (`thN`, `shN`, `ftN`, `thF`, `shF`, `ftF`, `armN`, `forN`): degrees from straight down (`0°`), positive forward/right (`+90°` horizontal forward, `-90°` horizontal backward).
- **Torso pitch** (`torso`): degrees forward from straight up (`0°` upright, `+90°` horizontal prone chest-down, `-90°` horizontal supine).
- **Heights** (`hipY`, `shoY`, `lowY`): metres above the floor, scaled to the banisher's 1.75 m standing height (`399 px` at `d1`/`d3` frame 0 → `4.39 mm/px`; `553 px` at `d2` frame 90 → `3.16 mm/px`).

## Measured key poses

### Forward shootdodge (`d1.mp4`)

| Key pose | Frame / Video s | Normalized phase | hipY (m) | shoY (m) | Torso pitch | Near thigh / shin / foot | Far thigh / shin / foot |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| Stand ready | f000 / 0.00 s | 0.00 | 0.87 | 1.42 | -3.5° | +11° / -28° / +79° | +20° / -12° / +80° |
| Coil peak | f012 / 0.50 s | launch 0.55 | 0.67 | 1.05 | +35.6° | +40° / -62° / +65° | +47° / -36° / +78° |
| Toe-off (airborne) | f021 / 0.88 s | launch 1.00 / air 0.00 | 0.95 | 1.50 | +31.5° | -34° / -44° / +4° | -34° / -38° / +28° |
| Flight apex | f033 / 1.38 s | air 0.35 | 1.09 | 1.50 | +52.8° | -53° / -82° / -38° | -58° / -77° / -18° |
| Late flight stretch | f044 / 1.83 s | air 0.70 | 0.94 | 1.31 | +59.3° | -69° / -105° / -58° | -73° / -97° / -32° |
| Pelvis touchdown | f055 / 2.29 s | air 1.00 / slide 0.00 | 0.51 | 0.92 | +54.5° | -76° / -123° / -76° | -83° / -111° / -41° |
| Chest lowering | f062 / 2.58 s | slide 0.50 | 0.32 | 0.53 | +76.3° | -79° / -124° / -75° | -75° / -131° / -31° |
| Chest/forearm slide | f068 / 2.83 s | slide 1.00 / prone 0.00 | 0.28 | 0.27 | +90.4° | -87° / -110° / -60° | — / -122° / -62° |
| Prone aim hold | f090 / 3.75 s | prone 1.00 | 0.31 | 0.29 | +90.9° | -83° / -98° / -52° | -75° / -95° / -124° |

**Key forward biomechanical findings**:
- **Arched/hollow flight**: Torso does NOT snap flat to 85° at launch — it pitches smoothly `+32° → +53° → +59°` while thighs sweep `-34° → -53° → -69°` and shins kick up `-44° → -82° → -105°` (28–36° knee bend, toes pointed). Shoulders & head remain high aiming straight ahead.
- **Pelvis-first touchdown**: At `f055`, the pelvis/thighs contact the floor while the chest stays arched up (`+55°`, `shoY = 0.92 m`), then the chest rolls smoothly down (`+76° → +90°`) during the slide.

### Combat get-up recovery (`d2.mp4`, contact-relative Y)

| Key pose | Frame / Video s | Normalized recover | hipY (m) | shoY (m) | Torso pitch | Near thigh / shin / foot | Far thigh / shin / foot |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| Prone start | f000 / 0.00 s | 0.00 | 0.14 | 0.17 | +87.5° | -82° / -98° / -53° | — / -109° / -127° |
| Hands pull back | f012 / 0.50 s | 0.12 | 0.19 | 0.28 | +79.9° | -85° / -98° / -47° | -78° / -97° / -114° |
| Chest press up | f016 / 0.67 s | 0.25 | 0.15 | 0.42 | +62.1° | -81° / -102° / -40° | — / -112° / -121° |
| Push-up plank | f020 / 0.83 s | 0.38 | 0.28 | 0.51 | +64.4° | -62° / -115° / -39° | — / -109° / -55° |
| Tripod knee tuck | f025 / 1.04 s | 0.52 | 0.47 | 0.64 | +74.5° | -18° / -128° / -23° | -26° / -95° / -38° |
| Near foot planted | f031 / 1.29 s | 0.68 | 0.59 | 0.66 | +83.2° | +45° / -73° / +41° | +1° / -91° / -8° |
| Deep crouch rise | f036 / 1.50 s | 0.78 | 0.72 | 0.84 | +75.6° | +45° / -52° / +60° | +39° / -68° / +53° |
| Half-upright drive | f041 / 1.71 s | 0.88 | 0.81 | 1.16 | +45.1° | +33° / -42° / +71° | +36° / -19° / +77° |
| Standing ready | f048 / 2.00 s | 1.00 | 0.91 | 1.42 | +4.9° | +3° / -23° / +75° | +11° / -7° / +79° |

**Key get-up biomechanical findings**:
- Chest pushes up first (`torso +88° → +62°`), then hips pike up (`torso +75°–83°`, `hipY 0.28 → 0.59 m`) while the near leg drives forward under the pelvis (`thighN -82° → +45°`, knee flexed ~118°), planting the near foot flat at `~68%` of recovery before straightening upright (`+45° → +5°`).

### Backward supine shootdodge (`d3.mp4`)

| Key pose | Frame / Video s | Normalized phase | hipY (m) | shoY (m) | Torso pitch | Near thigh / shin / foot | Far thigh / shin / foot |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| Stand ready | f000 / 0.00 s | 0.00 | 0.87 | 1.42 | -3.3° | +11° / -28° / +78° | +19° / -12° / +80° |
| Coil crouch | f006 / 0.25 s | launch 0.50 | 0.73 | 1.21 | +18.8° | +41° / -46° / +74° | +44° / -23° / +80° |
| Toe-off backward | f018 / 0.75 s | launch 1.00 / air 0.00 | 1.09 | 1.55 | -17.9° | +39° / -43° / +20° | +54° / +4° / +84° |
| Flight apex | f024 / 1.00 s | air 0.25 | 1.12 | 1.57 | -36.1° | +82° / -16° / +57° | +74° / +49° / +132° |
| Mid supine flight | f031 / 1.29 s | air 0.45 | 1.06 | 1.53 | -33.2° | +93° / +12° / +85° | +81° / +61° / +145° |
| Late flight scissor | f042 / 1.75 s | air 0.75 | 0.84 | 1.31 | -39.8° | +104° / +53° / +128° | +94° / +70° / +158° |
| Glutes touchdown | f058 / 2.42 s | air 1.00 / slide 0.00 | 0.21 | 0.66 | -47.0° | +127° / +81° / +165° | +115° / +73° / +169° |
| Back/shoulder slide | f067 / 2.79 s | slide 1.00 / prone 0.00 | 0.26 | 0.48 | -70.8° | +129° / +81° / +166° | +116° / +63° / +136° |
| Supine aim hold | f082 / 3.42 s | prone 1.00 | 0.23 | 0.50 | -67.0° | +110° / +68° / +140° | +104° / +61° / +165° |

**Key backward/supine biomechanical findings**:
- Torso reclines smoothly `-18° → -36° → -47°` in mid-air (NEVER flat `-90°`!), landing on glutes/lower back first (`hipY ≈ 0.21 m`, `shoY ≈ 0.66 m`), then reclining to **propped supine `-67° to -72°`** (`shoY ≈ 0.48 m`) with knees bent ~40° (`thigh +105–112°`, `shin +66–73°`) so the banisher cleanly aims straight forward over his knees.

## Game timing vs video timing

Per `ANIMATION.md` step 3 ("Time is measured too"), `omni-1.2-flash` performed the dive in relaxed cinematic timing, whereas the game compresses the phases for crisp arcade responsiveness (and runs `launch`–`slide` in `0.40×` automatic bullet-time so the real-time feel matches the dramatic weight of the video!):

| Phase | Video (`d1` / `d2`) | Game sim (`DIVE`) | Real-time with `0.40×` bullet-time |
| --- | ---: | ---: | ---: |
| Launch coil + push-off | 0.88 s (`f000–f021`) | `0.10 s` (`0.00–0.10`) | `0.25 s` |
| Airborne flight | 1.41 s (`f021–f055`) | `0.36 s` (`0.10–0.46`) | `0.90 s` |
| Impact & ground slide | 0.54 s (`f055–f068`) | `0.28 s` (`0.46–0.74`) | `0.70 s` |
| Prone aim hold | ~0.92 s (`f068–f090`) | `0.16 s` (`0.74–0.90`) | `~0.24 s` (eases out) |
| Get-up recovery | 1.50 s (`d2 f012–f048`) | `0.35 s` (`0.90–1.25`) | `~0.38 s` |
| **Total dive + recover** | **~5.25 s** | **`1.25 s`** | **`~2.47 s`** |

*(Notice how the bullet-time airborne flight `0.90 s` and slide `0.70 s` land right in the cinematic sweet spot of `d1.mp4`'s `1.41 s` flight / `0.54 s` slide while keeping the launch snappy at `0.10 s` sim / `0.25 s` real!)*

## Set by eye & clip faults

- **Set by eye**: Side-flank roll (`left`/`right` dive orientation and continuous prone ↔ side-flank ↔ supine roll while sweeping 360° aim), exact coat billowing drag, and one-handed off-hand floor brace during get-up while the right hand keeps firing the weapon.
- **Faults of the clips**:
  - `d1.mp4`: Zero colour swaps and zero extra limbs across all 120 frames; `thighF` is briefly occluded behind `thighN` during `f060–f078` (seen 107/120), and `footF` points slightly inward after `f072`.
  - `d2.mp4`: Zero colour swaps and zero extra limbs; subtle camera pan down + zoom-in during stand-up (`f031–f050`, standing height grows `399 → 553 px`, compensated by contact-relative Y and `M2 = 1.75 / 553`); `thighF` & `armF` briefly occluded behind near limbs during mid-push-up (`f016–f023`).
  - `d3.mp4`: Zero colour swaps and zero extra limbs; faint ground shadow appears beneath the glutes from `f036–f054` (making `lowY` read `0.02 m` early, while `hipY`/`shoY` remain clean); `shinF` PCA axis flips 180° at `f078+` when nearly horizontal behind `shinN` (unwrapped in `dive_keys.py`).

## Prompts

**Still (`mannequin.png`)**, painted with `gflow run --config` (`nano2`, 16:9), then scaled to 56% height centred on pure white 1280×720 (`mannequin.png`):
> Smooth 3D rendered base mesh mannequin, one adult human with exactly two legs and exactly two arms, realistic proportions, bald featureless grey head. Strict orthographic side profile, facing the right edge of the picture, standing in a compact balanced athletic ready stance with knees slightly bent and feet close together about 20 cm apart on a flat horizontal ground line (near foot slightly behind, far foot slightly ahead, both feet flat). Both arms raised slightly forward in front of the torso at chest height as if aiming straight right, staggered slightly vertically so both arms are clearly separate and visible. Whole body visible, 55 percent of the picture height, centred horizontally and vertically with huge empty margins on left, right, top and bottom. Matte plastic, each limb segment and each foot in one solid saturated distinct colour. NEAR ARM: emerald green upper arm, bright orange forearm and hand. FAR ARM: vivid red upper arm, bright yellow forearm and hand. NEAR LEG: royal blue thigh, bright cyan shin, neon lime green foot. FAR LEG: deep purple thigh, hot pink shin, dark brown foot. Head, neck, torso and pelvis mid neutral grey. Plain solid white background, even flat studio light, no outlines, no mesh lines, no floor line, no shadow, no weapon, no text.

**`d1.mp4`** (from `mannequin.png`):
> Locked orthographic side view, strict profile, the camera tracks sideways smoothly at the mannequin's speed so the whole body stays centred in the picture at a constant size with generous empty white margin on all sides. Starting from the standing ready stance, the mannequin briefly coils down with bent knees, then launches explosively forward to the right into a full horizontal Max Payne diving jump (shootdodge) through the air: the torso pitches nearly horizontal chest-down, both legs stretch trailing behind with slight knee bend and pointed toes, while both arms stay extended forward aiming straight to the right throughout the entire flight. The mannequin arcs smoothly through the air, lands flat and athletic onto its chest, ribs and hips, slides forward across the flat ground line decelerating smoothly to a complete stop, and ends lying prone flat on the ground still aiming both arms straight forward to the right, holding motionless in that prone aiming pose until the end. Exactly two arms and two legs. The ten limb colours never change: near arm green upper arm and orange forearm and hand, far arm red upper arm and yellow forearm and hand, near leg blue thigh, cyan shin and neon lime green foot, far leg purple thigh, hot pink shin and dark brown foot, grey head and torso. Real-time natural speed, no slow motion, no cuts, no zoom, no camera turn, plain pure white background, silent.

**`d2.mp4`** (from `d1_prone.png`, frame 90 of `d1.mp4`):
> Locked orthographic side view, strict profile, the camera stays steady so the whole body stays centred in the picture at a constant size with generous empty white margin on all sides. Starting flat prone on the ground aiming forward to the right, the mannequin performs a quick athletic combat get-up recovery: it plants its hands beside its chest to push its torso up off the ground, tucks its near knee forward under its hips and plants that foot firmly on the floor, drives up smoothly to its feet with the far leg stepping up beside the near foot, raises both arms forward at chest height in a compact gun-ready stance facing right, and stands still and balanced until the end. Exactly two arms and two legs. The ten limb colours never change: near arm green upper arm and orange forearm and hand, far arm red upper arm and yellow forearm and hand, near leg blue thigh, cyan shin and neon lime green foot, far leg purple thigh, hot pink shin and dark brown foot, grey head and torso. Real-time natural speed, no slow motion, no cuts, no zoom, no camera turn, plain pure white background, silent.

**`d3.mp4`** (from `mannequin.png`):
> Locked orthographic side view, strict profile, the camera tracks sideways smoothly at the mannequin's speed so the whole body stays centred in the picture at a constant size with generous empty white margin on all sides. Starting from the standing ready stance facing right, the mannequin briefly crouches and launches explosively BACKWARD to the LEFT into a Max Payne backward supine diving jump (shootdodge) through the air while continuing to face and aim both arms straight to the RIGHT: the body leans backward into the air nearly horizontal on its back, head lifted forward looking right, both arms staying extended straight to the right aiming throughout the entire flight, while both legs kick forward and slightly bent to the right. The mannequin arcs smoothly backward through the air, lands athletically on its lower back, hips and shoulder blades, slides backward to the left along the flat ground line decelerating smoothly to a stop, and ends lying supine on its back with head and shoulders propped slightly up, knees slightly bent, still aiming both arms forward to the right, motionless until the end. Exactly two arms and two legs. The ten limb colours never change: near arm green upper arm and orange forearm and hand, far arm red upper arm and yellow forearm and hand, near leg blue thigh, cyan shin and neon lime green foot, far leg purple thigh, hot pink shin and dark brown foot, grey head and torso. Real-time natural speed, no slow motion, no cuts, no zoom, no camera turn, plain pure white background, silent.
