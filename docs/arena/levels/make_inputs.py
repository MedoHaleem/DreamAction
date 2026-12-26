"""Puts hero, place and monsters side by side, one picture per level: gflow turns a reused reference down.

    python docs/arena/levels/make_inputs.py
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
HERO = ("docs/campaign/reference/banisher-blue-coat.png", (0.72, 0, 1, 1))
SHEET = "docs/arena/reference/{}-sheet.png"
FRONT = {"intruder": (0, 0, 0.28, 1), "phone": (0, 0, 0.27, 1), "teeth": (0, 0, 0.27, 1), "pursuer": (0, 0, 0.29, 1), "clock": (0, 0, 0.36, 0.63)}
CARD = "src/assets/cards/{}.webp"
WHOLE = (0, 0, 1, 1)

LEVELS = {
    "train": [CARD.format("loc_terminal"), "intruder", "pursuer"],
    "street": [CARD.format("enemy_kamal_street"), "intruder", "teeth"],
    "pharmacy": [CARD.format("loc_mariam_queue"), "phone", "intruder"],
    "rooftops": ["docs/campaign/reference/town-night.png", "phone", "teeth"],
    "stairwell": [CARD.format("loc_stairwell"), "teeth", "clock"],
    "bridge": [CARD.format("fear_leviathan"), "intruder", "phone"],
}
for name, (place, *who) in LEVELS.items():
    parts = [HERO, (place, WHOLE), *((SHEET.format(w), FRONT[w]) for w in who)]
    pictures = []
    for file, (a, b, c, d) in parts:
        p = Image.open(ROOT / file).convert("RGB")
        p = p.crop((round(a * p.width), round(b * p.height), round(c * p.width), round(d * p.height)))
        pictures.append(p.resize((round(p.width * 900 / p.height), 900)))
    sheet = Image.new("RGB", (sum(p.width for p in pictures), 900), "white")
    x = 0
    for p in pictures:
        sheet.paste(p, (x, 0))
        x += p.width
    sheet.save(HERE / "inputs" / f"{name}.jpg", quality=90)
