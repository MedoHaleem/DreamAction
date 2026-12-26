"""Reads the pose of the 10-colour dive mannequin in every frame of a side-view video.
usage: python track.py <video> <out.json> [<overlay_sheet.jpg>]
Each of the 8 limb segments and both feet has its own distinct HSV cluster.
Angles are degrees from straight down (+Y down in image), positive towards the right (+X, facing direction).
Torso pitch is degrees forward from straight up (0 = upright, +90 = horizontal prone chest-down, -90 = horizontal supine).
"""
import json
import sys
import cv2
import numpy as np

# OpenCV HSV: H 0..179, S 0..255, V 0..255 -> (h_ranges, s_min, v_min, v_max)
SEG = {
    "thighN": ([(104, 126)], 100, 70, 255),          # royal blue
    "shinN":  ([(86, 103)], 115, 110, 255),          # bright cyan
    "footN":  ([(34, 56)], 90, 110, 255),            # neon lime green
    "thighF": ([(130, 157)], 75, 50, 255),           # deep purple
    "shinF":  ([(158, 174)], 100, 100, 255),         # hot pink
    "footF":  ([(6, 22)], 60, 35, 162),              # dark brown
    "armN":   ([(62, 85)], 85, 65, 255),             # emerald green
    "foreN":  ([(8, 22)], 110, 163, 255),            # bright orange
    "armF":   ([(0, 7), (174, 179)], 100, 85, 255),  # vivid red
    "foreF":  ([(22, 34)], 95, 105, 255),            # bright yellow
}

PARENT = {
    "thighN": "grey", "thighF": "grey",
    "armN": "grey", "armF": "grey",
    "shinN": "thighN", "shinF": "thighF",
    "footN": "shinN", "footF": "shinF",
    "foreN": "armN", "foreF": "armF",
}

CHILD = {
    "thighN": "shinN", "thighF": "shinF",
    "shinN": "footN", "shinF": "footF",
    "armN": "foreN", "armF": "foreF",
}


def masks(hsv, fg):
    h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    out = {}
    for k, (ranges, smin, vmin, vmax) in SEG.items():
        hm = np.zeros(h.shape, dtype=bool)
        for a, b in ranges:
            hm |= (h >= a) & (h <= b)
        out[k] = fg & hm & (s >= smin) & (v >= vmin) & (v <= vmax)
    return out


def biggest(m, near=None, min_area=40):
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return None
    if near is not None:
        cands = [j for j in range(1, n) if st[j, cv2.CC_STAT_AREA] >= min_area]
        if not cands:
            return None
        i = min(
            cands,
            key=lambda j: np.hypot(cen[j][0] - near[0], cen[j][1] - near[1]) / (1.0 + 0.002 * st[j, cv2.CC_STAT_AREA]),
        )
    else:
        i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        if st[i, cv2.CC_STAT_AREA] < min_area:
            return None
    keep = np.isin(
        lab,
        [
            j for j in range(1, n)
            if st[j, cv2.CC_STAT_AREA] > 0.15 * st[i, cv2.CC_STAT_AREA]
            and np.hypot(cen[j][0] - cen[i][0], cen[j][1] - cen[i][1]) < 90
        ],
    )
    ys, xs = np.nonzero(keep)
    return np.stack([xs, ys], 1).astype(float)


def axis(p):
    c = p.mean(0)
    q = p - c
    w, v = np.linalg.eigh(q.T @ q / max(len(q), 1))
    d = v[:, 1]
    t = q @ d
    return c, d, float(np.percentile(t, 2)), float(np.percentile(t, 98)), float(np.sqrt(w[1] / max(w[0], 1e-6)))


def main():
    video_path = sys.argv[1]
    out_json = sys.argv[2]
    sheet_path = sys.argv[3] if len(sys.argv) > 3 else None

    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    frames, pics = [], []

    while True:
        ok, im = cap.read()
        if not ok:
            break
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        bg = np.median(np.vstack([im[4, ::20], im[-5, ::20]]), axis=0).astype(np.uint8)
        fig = (cv2.absdiff(im, np.full_like(im, bg)).max(2) > 22)
        ys, xs = np.nonzero(fig)
        rec = {
            "low": int(np.percentile(ys, 99.8)) if len(ys) else None,
            "top": int(np.percentile(ys, 0.2)) if len(ys) else None,
            "left": int(np.percentile(xs, 0.2)) if len(xs) else None,
            "right": int(np.percentile(xs, 99.8)) if len(xs) else None,
        }
        grey = fig & (hsv[..., 1] < 45) & (hsv[..., 2] < 235)
        g = biggest(grey, min_area=200)
        if g is not None:
            c, d, lo, hi, _ = axis(g)
            rec["grey"] = {"c": c.tolist(), "d": d.tolist(), "lo": lo, "hi": hi, "n": len(g)}

        M = masks(hsv, fig)
        raw = {}
        # Pass 1: find blobs & unoriented principal axes
        order = ["thighN", "thighF", "armN", "armF", "shinN", "shinF", "foreN", "foreF", "footN", "footF"]
        for k in order:
            near = None
            par = PARENT[k]
            if par in raw:
                near = raw[par]["c"]
            elif par == "grey" and "grey" in rec:
                near = rec["grey"]["c"]
            min_a = 35 if k.startswith("foot") else 55
            p = biggest(M[k], near=near, min_area=min_a)
            if p is None:
                continue
            c, d, lo, hi, thin = axis(p)
            raw[k] = {"c": c, "e0": c + d * lo, "e1": c + d * hi, "n": len(p), "thin": thin}

        # Pass 2: orient up_end -> low_end using child centroid when available, else parent centroid!
        for k in order:
            if k not in raw:
                continue
            r = raw[k]
            e0, e1 = r["e0"].copy(), r["e1"].copy()
            ch = CHILD.get(k)
            par = PARENT[k]
            if ch and ch in raw:
                # low_end must be the end closer to child centroid
                cc = raw[ch]["c"]
                if np.hypot(*(e0 - cc)) < np.hypot(*(e1 - cc)):
                    e0, e1 = e1, e0
            elif par in rec and "low_end" in rec[par]:
                # up_end must be the end closer to parent low_end
                pc = np.array(rec[par]["low_end"])
                if np.hypot(*(e1 - pc)) < np.hypot(*(e0 - pc)):
                    e0, e1 = e1, e0
            elif par in raw:
                pc = raw[par]["c"]
                if np.hypot(*(e1 - pc)) < np.hypot(*(e0 - pc)):
                    e0, e1 = e1, e0
            elif par == "grey" and "grey" in rec:
                gc = np.array(rec["grey"]["c"])
                if np.hypot(*(e1 - gc)) < np.hypot(*(e0 - gc)):
                    e0, e1 = e1, e0
            v = e1 - e0
            rec[k] = {
                "c": r["c"].tolist(), "up_end": e0.tolist(), "low_end": e1.tolist(),
                "a": float(np.degrees(np.arctan2(v[0], v[1]))), "n": r["n"], "thin": r["thin"],
            }

        # Pelvis (prefer near thigh up_end; blend with far if visible & close) and Shoulder (near arm up_end)
        hip_pts = [rec[k]["up_end"] for k in ("thighN", "thighF") if k in rec]
        sho_pts = [rec[k]["up_end"] for k in ("armN", "armF") if k in rec]
        if hip_pts:
            hip_c = np.mean(hip_pts, axis=0)
            rec["hip"] = hip_c.tolist()
        if sho_pts:
            sho_c = np.mean(sho_pts, axis=0)
            rec["shoulder"] = sho_c.tolist()
        if hip_pts and sho_pts:
            vec = sho_c - hip_c  # pelvis -> shoulder
            rec["torso_pitch"] = float(np.degrees(np.arctan2(vec[0], -vec[1])))

        frames.append(rec)
        pics.append(im)

    cap.release()
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(
            {"fps": fps, "width": pics[0].shape[1] if pics else 0, "height": pics[0].shape[0] if pics else 0, "frames": frames},
            f,
        )

    print(f"{video_path}: {len(frames)} frames @ {fps:.2f} fps ({len(frames)/fps:.2f}s)")
    for k in SEG:
        print(f"  {k:7s}: seen in {sum(k in f for f in frames):3d}/{len(frames)}")

    if sheet_path and pics:
        cols, rows = 6, 4
        total = cols * rows
        idxs = np.linspace(0, len(pics) - 1, total, dtype=int)
        tw, th = 320, 180
        sheet = np.full((rows * th, cols * tw, 3), 255, dtype=np.uint8)
        for slot, fi in enumerate(idxs):
            im = pics[fi].copy()
            f = frames[fi]
            for k in SEG:
                if k in f:
                    u = tuple(map(int, f[k]["up_end"]))
                    l = tuple(map(int, f[k]["low_end"]))
                    cv2.line(im, u, l, (0, 0, 0), 3)
                    cv2.circle(im, u, 4, (0, 0, 0), -1)
            if "hip" in f and "shoulder" in f:
                cv2.line(im, tuple(map(int, f["hip"])), tuple(map(int, f["shoulder"])), (20, 20, 220), 4)
            tile = cv2.resize(im, (tw, th), interpolation=cv2.INTER_AREA)
            sec = fi / fps
            pitch_s = f"{f['torso_pitch']:.0f}d" if "torso_pitch" in f else "?"
            cv2.putText(tile, f"f{fi:03d} {sec:.2f}s p={pitch_s}", (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (0, 0, 0), 2)
            r, c = divmod(slot, cols)
            sheet[r * th:(r + 1) * th, c * tw:(c + 1) * tw] = tile
        cv2.imwrite(sheet_path, sheet, [cv2.IMWRITE_JPEG_QUALITY, 90])
        print(f"Wrote overlay sheet: {sheet_path}")


if __name__ == "__main__":
    main()
