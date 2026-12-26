"""Puts the art style (left) beside the card to model (right), one picture per item: gflow turns a reused reference down.

    python docs/arena/reference/make_inputs.py
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
HERO = "docs/campaign/reference/banisher-front.png"
BACK = "docs/campaign/reference/banisher-back.png"
NIGHT = "docs/campaign/reference/town-night.png"
CARD = "src/assets/cards/{}.webp"

PAIRS = {
    "intruder-sheet": [HERO, CARD.format("terror_intruder")],
    "phone-sheet": [HERO, CARD.format("enemy_mariam_phone")],
    "teeth-sheet": [HERO, CARD.format("terror_teeth")],
    "pursuer-sheet": [HERO, CARD.format("enemy_pursuer")],
    "clock-sheet": [HERO, CARD.format("fear_clock")],
    "weapons-sheet": [HERO, CARD.format("ability_fight")],
    "arena-key-art": [BACK, NIGHT, CARD.format("fear_clock")],
}
# The boards start from the finished sheets, so that every pose keeps the design.
SHEET = "docs/arena/reference/{}.png"
for who in ("intruder", "phone", "teeth", "pursuer", "clock"):
    PAIRS[f"{who}-board"] = [SHEET.format(f"{who}-sheet")]
PAIRS["banisher-board"] = [HERO, "docs/campaign/reference/banisher-side.png", SHEET.format("weapons-sheet")]
for name, parts in PAIRS.items():
    if not all((ROOT / p).exists() for p in parts):
        continue  # its sheet is not painted yet
    pictures = [Image.open(ROOT / p).convert("RGB") for p in parts]
    pictures = [p.resize((round(p.width * 900 / p.height), 900)) for p in pictures]
    sheet = Image.new("RGB", (sum(p.width for p in pictures), 900), "white")
    x = 0
    for p in pictures:
        sheet.paste(p, (x, 0))
        x += p.width
    sheet.save(HERE / "inputs" / f"{name}.jpg", quality=90)
