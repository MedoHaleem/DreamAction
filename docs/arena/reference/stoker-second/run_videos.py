"""Sequentially generates all 12 orthographic front+side gflow attack clips for Form 2 Stoker (The Uncoupled Engine)."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECT = "b6ff895f-4044-48a5-b6dd-953a66767000"
MODEL = "omni-1.2-flash"
DURATION = "5"
RESOLUTION = "720p"
ASPECT = "16:9"
MAX_CREDITS = "30"

FRONT_HEADER = (
    "Locked orthographic front view, completely static camera, no zoom, no pan, no rotation, no cuts, "
    "plain solid light-grey studio background throughout. The exact 3D iron locomotive boss from the starting frame "
    "keeps its exact anatomy, colours and proportions throughout: horned iron grate helmet with twin smokestacks, "
    "two glowing amber collar orbs in bronze cages, five pairs of black iron boiler ribs around one glowing amber firebox core, "
    "two canted half-boiler drum wings with copper shoulder pipes, exactly two piston arms (viewer-right hand gripping one tall "
    "upright iron clinker-hook halberd with glowing red inner hooks, viewer-left hand holding one heavy chained spiked iron coupling flail), "
    "and two legs with vertical 12-spoke iron driving wheels and broad 3-claw boots. Never duplicate or spawn extra halberds, flails, wheels or limbs. "
)

SIDE_HEADER = (
    "Locked orthographic 90-degree side profile view facing strictly to the LEFT edge of the frame throughout, "
    "completely static camera, no zoom, no pan, no rotation, no cuts, never turning toward the camera, "
    "plain solid light-grey studio background throughout. The exact 3D iron locomotive boss from the starting frame "
    "keeps its exact side-profile anatomy, colours and proportions throughout: horned iron helmet with twin rear smokestacks, "
    "glowing amber collar orbs and amber firebox core inside black iron boiler ribs, canted rear half-boiler drum wings, "
    "two steam-piston arms (one gripping the tall dark iron clinker-hook halberd with glowing red hooks, the other holding the "
    "heavy chained spiked iron coupling flail), and two legs with vertical 12-spoke locomotive driving wheels and 3-claw boots. "
    "Never duplicate or spawn extra halberds, flails, wheels or limbs. "
)

FOOTER = (
    " Clear 4-phase animation timing: 0.0-1.3s slow heavy wind-up gather, 1.3-1.7s tense held silhouette, "
    "1.7-2.8s fast explosive strike, 2.8-5.0s heavy momentum overshoot and smooth recovery back to the neutral standing pose "
    "with boots planted cleanly on the invisible ground line. Real-time heavy industrial weight, no camera movement, no text, silent."
)

CLIPS = [
    (
        "01-hook-sweep-front",
        "still-front.png",
        FRONT_HEADER + "Attack 1 — Clinker-Hook Cleave: bends driving-wheel knees and coils torso toward viewer right hauling the tall clinker-hook halberd high and wide to viewer right in a looming held wind-up while the chained coupling flail counterbalances low on viewer left; then whips hips and torso explosively across to viewer left driving the blazing clinker-hook halberd in a massive wide horizontal cleave across the front at waist height with bright ember trail, heavy follow-through momentum, then smoothly lifts the halberd upright back to neutral." + FOOTER,
    ),
    (
        "01-hook-sweep-side",
        "still-side.png",
        SIDE_HEADER + "Attack 1 — Clinker-Hook Cleave (side profile facing left): compresses driving-wheel knees and twists shoulders back to the right hauling the tall clinker-hook halberd backward over the shoulder in a heavy held wind-up; then violently lunges chest forward to the left whipping the tall halberd blade forward in a wide horizontal sweeping arc straight out ahead of its left-facing stance with red-hot clinker hooks flashing forward, heavy overshoot deceleration, then draws the halberd cleanly back upright to neutral." + FOOTER,
    ),
    (
        "02-flail-whip-front",
        "still-front.png",
        FRONT_HEADER + "Attack 2 — Coupling-Chain Lash and Slam: plants broad iron boots wide, leans back to viewer right, and whips the viewer-left piston arm upward and overhead spinning the heavy chained spiked coupling head in one taut overhead arc into a tense towering held gather while the upright halberd anchors firmly on viewer right; then violently whips the right arm straight down smashing the spiked coupling head hard onto the ground line directly in front of its boots on a taut iron chain with recoil, then reels the flail cleanly back hanging beside its right gauntlet." + FOOTER,
    ),
    (
        "02-flail-whip-side",
        "still-side.png",
        SIDE_HEADER + "Attack 2 — Coupling-Chain Lash and Slam (side profile facing left): plants iron boots solidly, arches torso back to the right and hoists the flail arm high overhead swinging the heavy spiked coupling head high behind the helmet on a taut iron chain in a dramatic held silhouette; then violently snaps the torso and arm forward-down to the left slamming the spiked coupling head straight down onto the ground line far ahead of its left-facing boots as knees compress on impact, then smoothly recovers upright letting the flail hang neutral." + FOOTER,
    ),
    (
        "03-piston-vault-front",
        "still-front.png",
        FRONT_HEADER + "Attack 3 — Drive-Wheel Leap Slam: crouches deep bending both driving-wheel legs low while spinning both vertical knee wheels and venting steam from the rear boiler drums, hoisting both the clinker-hook halberd and chained coupling flail high above the shoulders; then springs vertically upward into a brief suspended airborne apex tucked tightly over the frame before plunging straight down to slam both iron rail-clamp boots and the halberd butt hard onto the ground line in a heavy knee-compressing landing shockwave, then rises tall back to neutral." + FOOTER,
    ),
    (
        "03-piston-vault-side",
        "still-side.png",
        SIDE_HEADER + "Attack 3 — Drive-Wheel Leap Slam (side profile facing left): compresses deep into a crouched locomotive coil as the vertical 12-spoke knee driving wheels spin rapidly and rear boiler drums flare back, raising the halberd high overhead; then launches upward and forward slightly to the left into a heavy airborne arc with legs tucked and flail trailing behind, before driving straight down to smash both 3-claw boots and halberd head onto the ground line ahead in a crushing impact crouch, then straightens smoothly back to the neutral side profile." + FOOTER,
    ),
    (
        "04-cinder-barrage-front",
        "still-front.png",
        FRONT_HEADER + "Attack 4 — Boiler-Wing Slag Volleys: plants iron boots wide and sinks slightly, leaning chest back and cranking both rear half-boiler drum wings wide forward-outward as the twin smokestacks and wing nozzles flare brightly and the amber chest core and two collar orbs surge intensely; then jerks torso and boiler drums sharply forward twice in a heavy twin-salvo artillery recoil discharging molten red cinder arcs upward and outward from both boiler wings while arms brace wide with halberd and flail grounded, then folds wings smoothly back to neutral." + FOOTER,
    ),
    (
        "04-cinder-barrage-side",
        "still-side.png",
        SIDE_HEADER + "Attack 4 — Boiler-Wing Slag Volleys (side profile facing left): plants boots firmly, tilts torso and helmet slightly back to the right and pitches the rear half-boiler drum wings sharply forward over the shoulders while the amber firebox core swells bright in pressurized wind-up; then kicks sharply backward in two heavy artillery recoil jolts as the angled boiler-wing nozzles blast glowing cinder volleys forward-upward to the left, bracing hard on its driving-wheel legs before folding the boiler drums smoothly back to the neutral side stance." + FOOTER,
    ),
    (
        "05-rail-charge-front",
        "still-front.png",
        FRONT_HEADER + "Attack 5 — Runaway Piston Ram: drops into a low aggressive forward locomotive crouch lowering the horned grate helmet straight toward viewer, couching the tall clinker-hook halberd low forward like a heavy lance while trailing the chained flail behind and spinning both vertical knee driving wheels rapidly in place with steam venting; then drives violently forward in a heavy stomping piston charge thrusting helmet, chest, and halberd point straight ahead before braking hard on both wide iron boots with body leaning back and rising smoothly back to neutral." + FOOTER,
    ),
    (
        "05-rail-charge-side",
        "still-side.png",
        SIDE_HEADER + "Attack 5 — Runaway Piston Ram (side profile facing left): drops deep into a bull-like forward locomotive crouch hinging the torso horizontally toward the left edge, lowering the horned iron helmet forward and couching the long clinker-hook halberd straight ahead to the left like a horizontal iron ram while the chained flail trails back to the right and both 12-spoke knee driving wheels spin fiercely; then surges explosively forward to the LEFT in heavy driving piston strides before digging both 3-claw iron boots in to skid-brake upright back to neutral." + FOOTER,
    ),
    (
        "06-meltdown-vent-front",
        "still-front.png",
        FRONT_HEADER + "Attack 6 — Overpressure Furnace Nova: plants both iron boots wide, hunches tightly inward crossing the halberd and flail arms across the ribcage as the boiler ribs shudder and the exposed amber firebox core and two collar governor orbs pulse violently bright in critical overpressure; then violently flings both piston arms, halberd, flail, and both rear boiler-drum wings wide open to the sides tilting the horned helmet skyward in an explosive radial furnace blast shockwave radiating outward from the open chest core, then sags briefly in steaming recovery before straightening to neutral." + FOOTER,
    ),
    (
        "06-meltdown-vent-side",
        "still-side.png",
        SIDE_HEADER + "Attack 6 — Overpressure Furnace Nova (side profile facing left): plants iron boots wide, curls torso, horned helmet, and both arms tightly inward around the chest as the amber firebox core and collar governor orbs surge intensely bright under pressurized compression; then explodes dramatically open arching the spine back, thrusting the glowing amber core chest forward to the left, throwing the halberd and chained flail wide and flaring the rear half-boiler drum wings open in a violent radial furnace blast, before slumping briefly in steaming recoil and settling back upright to neutral." + FOOTER,
    ),
]


def main() -> None:
    only = None
    for arg in sys.argv[1:]:
        if arg.startswith("--only="):
            only = arg.split("=", 1)[1]

    log_path = ROOT / "generation-log.json"
    records = json.loads(log_path.read_text(encoding="utf-8")) if log_path.exists() else {}
    env = {
        **os.environ,
        "GFLOW_CLI_AGENT_CENTRIC_COMPOSER": "1",
        "GFLOW_CLI_UPDATE_CHECK": "0",
        "PYTHONIOENCODING": "utf-8",
    }

    for name, still, prompt in CLIPS:
        if only and name != only:
            continue
        assert len(prompt) < 1950, f"Prompt too long for {name}: {len(prompt)} chars"
        mp4 = ROOT / f"{name}.mp4"
        sheet = ROOT / "sheets" / f"{name}-sheet.jpg"
        if mp4.exists() and mp4.stat().st_size > 10_000:
            if not sheet.exists():
                subprocess.run([sys.executable, str(ROOT / "make_sheet.py"), str(mp4), str(sheet)], check=True)
            print(f"SKIP {name} (already exists)", flush=True)
            continue

        for attempt in range(2):
            t0 = time.time()
            cmd = [
                "gflow", "video", "i2v",
                "-i", str(ROOT / still),
                prompt,
                "--project", PROJECT,
                "--model", MODEL,
                "--duration", DURATION,
                "--resolution", RESOLUTION,
                "--aspect", ASPECT,
                "--max-credits", MAX_CREDITS,
                "--out-file", str(mp4),
                "--json",
            ]
            res = subprocess.run(cmd, cwd=str(ROOT), env=env, capture_output=True, text=True)
            elapsed = round(time.time() - t0, 1)
            entry = {
                "still": still,
                "exit_code": res.returncode,
                "elapsed_s": elapsed,
                "attempt": attempt + 1,
                "prompt": prompt,
            }
            try:
                parsed = json.loads(res.stdout)
                entry["media_id"] = parsed.get("media_id")
                entry["quoted_credits"] = parsed.get("quoted_credits")
                entry["status"] = parsed.get("status")
                entry["failure_reasons"] = parsed.get("failure_reasons")
                if parsed.get("error"):
                    entry["error"] = parsed.get("error")
            except Exception:
                entry["stdout_tail"] = res.stdout[-600:]
                entry["stderr_tail"] = res.stderr[-600:]
            if res.returncode != 0:
                entry["stderr_tail"] = res.stderr[-600:]
            records[name] = entry
            log_path.write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")

            if res.returncode == 0 and mp4.exists():
                break
            if res.returncode in (4, 10, 47):
                print(f"FAIL {name} (exit {res.returncode}, {elapsed}s) — STOPPED_ON_LIMIT_OR_BOT_CODE", flush=True)
                sys.exit(res.returncode)
            if res.returncode == 9 and attempt == 0:
                print(f"RETRY {name} after transient exit 9 ({elapsed}s)", flush=True)
                time.sleep(5)
                continue
            print(f"FAIL {name} (exit {res.returncode}, {elapsed}s) — stopping per policy", flush=True)
            sys.exit(res.returncode or 1)

        subprocess.run([sys.executable, str(ROOT / "make_sheet.py"), str(mp4), str(sheet)], check=True)
        print(f"OK {name} ({elapsed}s, {entry.get('quoted_credits')} cr)", flush=True)

    print("PILOT_DONE" if only else "ALL_12_CLIPS_DONE", flush=True)


if __name__ == "__main__":
    main()
