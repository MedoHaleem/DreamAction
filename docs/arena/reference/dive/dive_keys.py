"""Prints key-pose measurements for d1.mp4 (forward shootdodge), d2.mp4 (get-up recovery),
and d3.mp4 (backward supine shootdodge) in real metres (scaled to 1.75 m standing height)
and joint angles in degrees.

usage:
  python track.py d1.mp4 d1.json d1-sheet.jpg
  python track.py d2.mp4 d2.json d2-sheet.jpg
  python track.py d3.mp4 d3.json d3-sheet.jpg
  python dive_keys.py
"""
import json
import os


def load(name):
    with open(name, encoding="utf-8") as f:
        return json.load(f)


def fmt_ang(f, k, unwrap_pos=False):
    if k not in f:
        return "     -"
    a = f[k]["a"]
    if unwrap_pos and a < -60:
        a += 180.0
    return f"{a:6.1f}"


def print_table(title, data, key_frames, ground_mode="fixed", fixed_ground=579, scale_m=1.75 / 399, unwrap_shinF=False):
    F, fps = data["frames"], data["fps"]
    print(f"\n=== {title} (scale={scale_m*1000:.2f} mm/px, fps={fps:.0f}) ===")
    print("label                 |  fr   sec | hipY  shoY  lowY | torso |   thN    shN    ftN |   thF    shF    ftF |  armN   forN")
    print("-" * 124)
    for label, fi in key_frames:
        f = F[fi]
        gy = f["low"] if ground_mode == "contact" else fixed_ground
        hipY = (gy - f["hip"][1]) * scale_m if "hip" in f else float("nan")
        shoY = (gy - f["shoulder"][1]) * scale_m if "shoulder" in f else float("nan")
        lowY = (fixed_ground - f["low"]) * scale_m if f["low"] is not None else float("nan")
        tp = f.get("torso_pitch", float("nan"))
        print(
            f"{label:21s} | {fi:3d} {fi/fps:5.2f} | {hipY:5.2f} {shoY:5.2f} {lowY:5.2f} | {tp:5.1f} |"
            f"{fmt_ang(f,'thighN')} {fmt_ang(f,'shinN')} {fmt_ang(f,'footN')} |"
            f"{fmt_ang(f,'thighF')} {fmt_ang(f,'shinF', unwrap_shinF)} {fmt_ang(f,'footF')} |"
            f"{fmt_ang(f,'armN')} {fmt_ang(f,'foreN')}"
        )


def main():
    d1 = load("d1.json")
    f0 = d1["frames"][0]
    ground_y = f0["low"]
    tall_px = f0["low"] - f0["top"]
    M = 1.75 / tall_px

    print_table(
        "d1.mp4 — Forward Max Payne Shootdodge (launch -> flight -> impact/slide -> prone)",
        d1,
        [
            ("stand ready", 0),
            ("coil start", 6),
            ("coil peak", 12),
            ("push-off extension", 18),
            ("toe-off (airborne)", 21),
            ("early ascent", 26),
            ("flight apex", 33),
            ("late flight stretch", 44),
            ("pelvis touchdown", 55),
            ("chest lowering", 62),
            ("chest/forearm slide", 68),
            ("prone aim hold", 90),
        ],
        ground_mode="fixed",
        fixed_ground=ground_y,
        scale_m=M,
    )

    if os.path.exists("d2.json"):
        d2 = load("d2.json")
        d2_stand = d2["frames"][90]
        d2_tall = d2_stand["low"] - d2_stand["top"]
        M2 = 1.75 / d2_tall
        print_table(
            f"d2.mp4 — Prone-to-Standing Combat Get-Up (contact-relative Y, stand tall={d2_tall}px)",
            d2,
            [
                ("prone start", 0),
                ("hands pull back", 12),
                ("chest press up", 16),
                ("push-up plank", 20),
                ("tripod knee tuck", 25),
                ("near foot planted", 31),
                ("deep crouch rise", 36),
                ("half-upright drive", 41),
                ("standing ready", 48),
                ("settled stand", 60),
            ],
            ground_mode="contact",
            fixed_ground=d2_stand["low"],
            scale_m=M2,
        )

    if os.path.exists("d3.json"):
        d3 = load("d3.json")
        f30 = d3["frames"][0]
        M3 = 1.75 / (f30["low"] - f30["top"])
        print_table(
            "d3.mp4 — Backward Supine Shootdodge (launch -> supine flight -> back slide -> supine aim)",
            d3,
            [
                ("stand ready", 0),
                ("coil crouch", 6),
                ("rear launch prep", 12),
                ("toe-off backward", 18),
                ("flight apex", 24),
                ("mid supine flight", 31),
                ("late flight scissor", 42),
                ("descent to glutes", 51),
                ("glutes touchdown", 58),
                ("back/shoulder slide", 67),
                ("supine aim hold", 82),
                ("settled supine", 96),
            ],
            ground_mode="fixed",
            fixed_ground=f30["low"],
            scale_m=M3,
            unwrap_shinF=True,
        )


if __name__ == "__main__":
    main()
