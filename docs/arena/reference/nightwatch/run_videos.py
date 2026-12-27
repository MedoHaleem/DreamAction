"""Sequentially generates all 12 orthographic front+side gflow attack clips for Stage 3 Night Watch."""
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
    "plain solid light-grey studio background throughout. The exact 3D gothic boss from the starting frame "
    "keeps its exact anatomy, colours and proportions throughout: exactly four white porcelain arms, two tall "
    "porcelain legs, glowing amber chest lantern, twin pleated brown leather bellows canopy wings with dark purple "
    "and cream curtains, exactly two chained black iron bedframes held by the lower hands, and exactly two hovering "
    "ember-rimmed wooden window shutters flanking the upper arms. Never duplicate or spawn extra bedframes, shutters or limbs. "
)

SIDE_HEADER = (
    "Locked orthographic 90-degree side profile view facing strictly to the LEFT edge of the frame throughout, "
    "completely static camera, no zoom, no pan, no rotation, no cuts, never turning toward the camera, "
    "plain solid light-grey studio background throughout. The exact 3D gothic boss from the starting frame "
    "keeps its exact side-profile anatomy, colours and proportions throughout: four white porcelain arms, two tall "
    "porcelain legs, glowing amber chest lantern inside the open ribs, tall pleated brown leather bellows canopy wings "
    "with dark purple and cream curtains behind the back, two chained black iron bedframes held by the lower hands, "
    "and two hovering ember-rimmed wooden window shutters hovering ahead of the torso. Never duplicate or spawn extra bedframes, shutters or limbs. "
)

FOOTER = (
    " Clear 4-phase animation timing: 0.0-1.3s slow heavy wind-up gather, 1.3-1.7s tense held silhouette, "
    "1.7-2.8s fast explosive strike, 2.8-5.0s heavy momentum overshoot and smooth recovery back to the neutral standing pose "
    "with feet planted cleanly on the invisible ground line. Real-time heavy weight, no camera movement, no text, silent."
)

CLIPS = [
    (
        "01-bed-sweep-front",
        "still-front.png",
        FRONT_HEADER + "Attack 1 — Chained Bedframe Horizontal Sweep: bends knees and coils torso back to viewer left hauling both chained iron bedframes back, then whips hips and torso explosively across dragging both iron bedframes on taut chains in a wide low sweeping horizontal arc right across the floor in front of its legs, followed by heavy chain momentum overshoot and recovery." + FOOTER,
    ),
    (
        "01-bed-sweep-side",
        "still-side.png",
        SIDE_HEADER + "Attack 1 — Chained Bedframe Horizontal Sweep (side profile facing left): bends porcelain knees and leans torso slightly back to the right while drawing both lower arms and chained black iron bedframes backward behind the hips in a heavy wind-up as the curtains sway back; then whips torso forward to the left, swinging both chained iron bedframes forward in a wide low sweeping arc right above the ground ahead of its left-facing legs with taut chains and trailing momentum, then settles smoothly back upright to the neutral side stance." + FOOTER,
    ),
    (
        "02-bed-slam-front",
        "still-front.png",
        FRONT_HEADER + "Attack 2 — Overhead Double Bedframe Crush: sinks slightly then rears tall, flaring its pleated leather bellows wings while both lower porcelain arms hoist both heavy chained black iron bedframes high up overhead beside the iron headboard in a towering held silhouette with hanging chains taut; then slams both lower arms and heavy iron bedframes straight down hard onto the invisible floor in front of its feet as the knees compress under heavy impact and chains recoil, then rises smoothly back to the upright starting stance." + FOOTER,
    ),
    (
        "02-bed-slam-side",
        "still-side.png",
        SIDE_HEADER + "Attack 2 — Overhead Double Bedframe Crush (side profile facing left): sinks slightly then rears tall and arches slightly back while both lower porcelain arms hoist the heavy chained black iron bedframes high overhead in front of the top canopy wings in a dramatic held silhouette; then violently drives both arms and iron bedframes straight down in a forward-left downward arc to smash hard onto the ground line ahead of its feet as the torso crunches forward and porcelain knees compress on impact, then slowly lifts the bedframes and recovers upright to neutral." + FOOTER,
    ),
    (
        "03-shutter-clap-front",
        "still-front.png",
        FRONT_HEADER + "Attack 3 — Telekinetic Iron Shutter Clap: plants feet firmly and spreads both upper outer porcelain arms wide outward, telekinetically pushing the two glowing ember-rimmed wooden window shutters further apart to the left and right edges in a tense vibrating held gather while lower arms and bedframes stay low and steady; then violently snaps both upper arms straight inward across the chest as both hovering shutters slam flat together right in front of the ribcage like snapping iron jaws with a brief bright ember flare, holds the impact briefly, then opens both arms as the shutters glide cleanly back to their flanking positions." + FOOTER,
    ),
    (
        "03-shutter-clap-side",
        "still-side.png",
        SIDE_HEADER + "Attack 3 — Telekinetic Iron Shutter Clap (side profile facing left): plants feet firmly, pulls shoulders and upper porcelain arms back while levitating the hovering ember-rimmed wooden window shutters slightly back and vibrating in a tense held gather; then whips both upper arms forcefully forward to the left as the twin hovering shutters surge forward ahead of the chest and slam tightly together in front of the glowing amber lantern with a sharp torso recoil and brief ember flare, then gently floats the shutters back to the neutral starting position." + FOOTER,
    ),
    (
        "04-bellows-inhale-front",
        "still-front.png",
        FRONT_HEADER + "Attack 4 — The House's Great Inhale and Exhale Heave: plants porcelain feet wide, arches torso and shoulders upward and backward, tilts the bandaged porcelain mask skyward, spreads all four arms wide and flares the twin pleated leather bellows canopy wings wider open as the purple-and-cream curtains billow dramatically backward while the caged amber chest lantern pulses intensely bright drawing air inward; then snaps the bellows wings inward and hunches the ribcage and four arms sharply forward in a heavy compressed exhale heave before smoothly straightening back to the neutral stance." + FOOTER,
    ),
    (
        "04-bellows-inhale-side",
        "still-side.png",
        SIDE_HEADER + "Attack 4 — The House's Great Inhale and Exhale Heave (side profile facing left): plants feet solidly, arches the spine dramatically backward to the right and tilts the bandaged porcelain head upward while the tall pleated leather bellows canopy wings lean back and expand with the purple-and-cream curtains billowing sharply rightward and the glowing amber chest lantern surging intensely bright during a deep inhale; then whips the spine, head, bellows wings and all four arms sharply forward to the left in a hunched explosive exhale heave before smoothly unfolding back upright to the neutral side profile." + FOOTER,
    ),
    (
        "05-lantern-lullaby-front",
        "still-front.png",
        FRONT_HEADER + "Attack 5 — Watch-Lantern Lullaby Pulse: stands tall and eerie with feet planted, slowly draws both upper and lower porcelain arms gently inward around the torso to frame the open pale-bone ribcage while the chained bedframes and hovering shutters hang completely hushed and still; tilts the bandaged porcelain mask slowly to the left then to the right like a hypnotizing lullaby while the suspended amber caged Watch-Lantern swings forward and surges with two slow rhythmic blinding amber light pulses radiating across the ribs and porcelain, then gently relaxes all four arms outward back to neutral." + FOOTER,
    ),
    (
        "05-lantern-lullaby-side",
        "still-side.png",
        SIDE_HEADER + "Attack 5 — Watch-Lantern Lullaby Pulse (side profile facing left): stands eerily poised with feet planted, softly draws the four porcelain arms forward-inward framing the open ribcage while the chained bedframes and hovering shutters remain hushed and still; gently nods and tilts the bandaged porcelain head forward and back in a haunting lullaby cadence while the suspended caged amber Watch-Lantern swings forward to the left inside the open ribs and swells through two strong luminous amber pulses, then smoothly lowers the arms back to the neutral side stance." + FOOTER,
    ),
    (
        "06-stilt-lunge-front",
        "still-front.png",
        FRONT_HEADER + "Attack 6 — Gaunt Stilt-Leg Scissor Lunge: sinks deep into a predatory crouch bending both tall porcelain knees and lowering the pelvis while sweeping both upper outer porcelain arms wide and high above the shoulders and trailing the chained bedframes back; then explodes forward in a fierce towering stride stepping one skeletal foot solidly forward while both upper porcelain arms slash violently downward across each other in a sharp X-shaped crossing scissor strike right in front of the chest, holds the predatory low lunge impact briefly with chains whipping forward, then steps cleanly back upright into the neutral front pose." + FOOTER,
    ),
    (
        "06-stilt-lunge-side",
        "still-side.png",
        SIDE_HEADER + "Attack 6 — Gaunt Stilt-Leg Scissor Lunge (side profile facing left): sinks low into a tense predatory crouch bending both tall porcelain knees and hinging the spine forward to the left while raising both upper porcelain arms high back over the shoulders and trailing the chained iron bedframes to the right; then drives explosively forward to the LEFT in one long gaunt stilt-leg lunge step (near skeletal foot striding far forward to the left while rear leg extends long behind) as both upper porcelain arms slash violently downward and forward to the left in a heavy scissor strike with chained bedframes swinging forward, plants firmly on impact, then pulls the front leg back to recover cleanly to the neutral standing side profile." + FOOTER,
    ),
]


def main() -> None:
    log_path = ROOT / "generation-log.json"
    records = json.loads(log_path.read_text(encoding="utf-8")) if log_path.exists() else {}
    env = {
        **os.environ,
        "GFLOW_CLI_AGENT_CENTRIC_COMPOSER": "1",
        "GFLOW_CLI_UPDATE_CHECK": "0",
        "PYTHONIOENCODING": "utf-8",
    }

    for name, still, prompt in CLIPS:
        mp4 = ROOT / f"{name}.mp4"
        sheet = ROOT / "sheets" / f"{name}-sheet.jpg"
        if mp4.exists() and mp4.stat().st_size > 10_000:
            if not sheet.exists():
                subprocess.run([sys.executable, str(ROOT / "make_sheet.py"), str(mp4), str(sheet)], check=True)
            print(f"SKIP {name} (already exists)", flush=True)
            continue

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
            "prompt": prompt,
        }
        try:
            parsed = json.loads(res.stdout)
            entry["media_id"] = parsed.get("media_id")
            entry["quoted_credits"] = parsed.get("quoted_credits")
            entry["status"] = parsed.get("status")
            entry["failure_reasons"] = parsed.get("failure_reasons")
        except Exception:
            entry["stdout_tail"] = res.stdout[-600:]
            entry["stderr_tail"] = res.stderr[-600:]
        records[name] = entry
        log_path.write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")

        if res.returncode != 0 or not mp4.exists():
            print(f"FAIL {name} (exit {res.returncode}, {elapsed}s) — stopping per policy", flush=True)
            if res.returncode in (4, 10, 47):
                print("STOPPED_ON_LIMIT_OR_BOT_CODE", flush=True)
            sys.exit(res.returncode or 1)

        subprocess.run([sys.executable, str(ROOT / "make_sheet.py"), str(mp4), str(sheet)], check=True)
        print(f"OK {name} ({elapsed}s, {entry.get('quoted_credits')} cr)", flush=True)

    print("ALL_12_CLIPS_DONE", flush=True)


if __name__ == "__main__":
    main()
