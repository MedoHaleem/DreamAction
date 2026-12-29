"""Cuts the paintings of assets/hud-raw out of their flat ground and saves them for the glass.

    python scripts/cut-hud-art.py            # writes scripts/arena/hud/art/*.webp and art.json
    python scripts/cut-hud-art.py heart      # only this sheet; the others stay as they are

Every sheet holds its things side by side: three candles, three flames, and each round of ammunition whole on the
left and fired on the right. Both of a pair keep one scale and one ground line, so that one can take the other's place.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "assets/hud-raw", ROOT / "scripts/arena/hud/art"
WEAPONS = ["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"]
PAIRS = [*WEAPONS, "heart"]
HIGH = {"telescope": 440, "candles": 220, "flames": 160, "heart": 130}


def clear(name: str) -> np.ndarray:
    """The sheet as RGBA, 0..1, without its ground."""
    rgb = np.asarray(Image.open(RAW / f"{name}.jpg").convert("RGB"), dtype=np.float32) / 255
    r, g, b = np.moveaxis(rgb, 2, 0)
    if name == "flames":
        solid = np.clip((rgb.max(axis=2) - 0.1) / 0.28, 0, 1)
    else:
        # How much greener than anything else: 1 on the ground, 0 on the thing.
        spill = g - np.maximum(r, b)
        solid = 1 - np.clip((spill - 0.1) / 0.45, 0, 1)
        g = np.minimum(g, np.maximum(r, b) + 0.02)
    colour = np.stack([r, g, b], axis=2)
    if name == "flames":
        # A pixel on the edge is half black: take that out again, or a dark line stays.
        colour = np.clip(colour / np.maximum(solid[..., None], 0.35), 0, 1)
    return np.dstack([colour, solid])


def split(sheet: np.ndarray, count: int) -> list[tuple[int, int, int, int]]:
    """Left, top, right and bottom of the `count` things that stand side by side."""
    solid = sheet[..., 3] > 0.5
    filled = np.concatenate([[False], solid.sum(axis=0) > 2, [False]]).astype(int)
    starts, ends = np.where(np.diff(filled) == 1)[0], np.where(np.diff(filled) == -1)[0]
    # A splinter that lies apart belongs to its neighbour: only the widest gaps part two things.
    gaps = sorted(range(len(starts) - 1), key=lambda i: starts[i + 1] - ends[i], reverse=True)[: count - 1]
    if len(gaps) != count - 1:
        raise SystemExit(f"Expected {count} things side by side, found {len(starts)}")
    edges = [0, *(int(i) + 1 for i in sorted(gaps)), len(starts)]
    boxes = []
    for a, b in zip(edges, edges[1:]):
        left, right = int(starts[a]), int(ends[b - 1])
        rows = np.where(solid[:, left:right].sum(axis=1) > 1)[0]
        boxes.append((left, int(rows[0]), right, int(rows[-1]) + 1))
    return boxes


def save(name: str, sheet: np.ndarray, box: tuple[int, int, int, int], scale: float) -> dict:
    left, top, right, bottom = box
    piece = sheet[max(0, top - 2) : bottom + 2, max(0, left - 2) : right + 2].copy()
    # Scaled with its colours weighed by how solid they are, or the ground's shine through at the edge.
    piece[..., :3] *= piece[..., 3:]
    size = (max(1, round(piece.shape[1] * scale)), max(1, round(piece.shape[0] * scale)))
    small = np.dstack([np.asarray(Image.fromarray(piece[..., i]).resize(size, Image.LANCZOS)) for i in range(4)])
    solid = np.clip(small[..., 3:], 0, 1)
    small = np.dstack([np.clip(small[..., :3] / np.maximum(solid, 1e-3), 0, 1), solid])
    Image.fromarray((small * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT / f"{name}.webp", quality=90, method=6)
    entry = {"w": size[0], "h": size[1]}
    if name.startswith("candle"):
        # Its topmost point is the tip of the wick.
        tip = np.where(solid[: max(4, size[1] // 40), :, 0] > 0.5)[1]
        entry["wick"] = round(float(tip.mean()) / size[0], 3)
    return entry


OUT.mkdir(parents=True, exist_ok=True)
only = sys.argv[1:]
art = json.loads((OUT / "art.json").read_text(encoding="utf8")) if only else {}
for group, one in (("candles", "candle"), ("flames", "flame")):
    if only and group not in only:
        continue
    sheet = clear(group)
    boxes = split(sheet, 3)
    tallest = max(bottom - top for _, top, _, bottom in boxes)
    for i, box in enumerate(boxes):
        art[f"{one}-{i}"] = save(f"{one}-{i}", sheet, box, HIGH[group] / tallest)
for weapon in PAIRS:
    if only and weapon not in only:
        continue
    sheet = clear(weapon)
    live, spent = split(sheet, 2)
    # Same top and foot for both: the fired one is lower when its bullet is gone.
    top, bottom = min(live[1], spent[1]), max(live[3], spent[3])
    for state, (left, _, right, _) in (("live", live), ("spent", spent)):
        art[f"{weapon}-{state}"] = save(f"{weapon}-{state}", sheet, (left, top, right, bottom), HIGH.get(weapon, 240) / (bottom - top))
(OUT / "art.json").write_text(json.dumps(art, indent=2) + "\n", encoding="utf8")
print("\n".join(f"{name}: {entry}" for name, entry in art.items()))
print(f"{sum(file.stat().st_size for file in OUT.glob('*.webp')) / 1024:.0f} KB together")
