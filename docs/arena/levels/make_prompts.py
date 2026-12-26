"""Writes references.json, so that the six levels share their style, camera and hero word for word.

    python docs/arena/levels/make_prompts.py
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
STYLE = "Thick, clearly visible Van Gogh oil brushwork, with big Starry Night swirls in every sky, cloud, wave and glow, on a crisp low-poly 3D world with clean silhouettes."
COLOURS = "Strong value contrast: gold only for the hero's light, ember red only for threats"
CLEAN = "No interface, no text, no letters, no signs with writing, no numbers, no logos, no watermark, no panels, no frames."

# name: (what the reference shows after the hero, the view in play, the rest of the palette, the whole level from start to end)
LEVELS = {
    "train": (
        "a night railway station for mood, a hooded violet shadow figure without legs, and a hooded giant with iron forearms",
        "A long old Egyptian passenger train races through the night sky on a railway viaduct above clouds. The hero runs forward along the flat roofs of the carriages, which stretch away in one straight line to the steam-wreathed engine far ahead. The gap between two carriages lies just in front of him. Two hooded violet shadow figures glide towards him over the next roof, and far ahead the iron-armed giant stands on the engine against a red glow. Open roof hatches throw warm light up, sparks and smoke stream past, a signal gantry comes near",
        "deep violet and indigo all else",
        "a long night train of six carriages on a viaduct above clouds. From left to right: a small lamp-lit station platform; a passenger carriage with its side cut away to show seats and an aisle; a run over two carriage roofs with a gap to jump; a dining carriage cut away, with tables as cover; an open flat goods wagon with crates; the big black engine with a red glowing firebox where the giant waits",
    ),
    "street": (
        "a drained teal street with houses for mood, a hooded violet shadow figure without legs, and a pair of jaws on six golden legs",
        "A narrow modern Egyptian side street at night, with brick apartment blocks, balconies, laundry, a coffee house awning and parked cars, is being erased: on the left and at the near edge walls, road and lamps break up into broad pale strokes and end in bare white canvas that eats its way after the hero. He runs down the middle of the street, away from the white, towards one warm lit coffee house far at the end. Three hooded violet shadow figures block the road ahead, and two jaws on golden legs scuttle out of an alley. Whole houses stand half unpainted, as pencil outlines",
        "drained teal, grey-green and bare canvas white all else",
        "one winding Egyptian side street. From left to right: bare white canvas where the street is already erased, with only pencil outlines of houses; a street with parked cars and shop shutters; a small square with a dry fountain and an empty kiosk; a narrow alley under hanging laundry; a school yard with a gate; a warm lit coffee house with a single empty wooden chair in front, casting a giant shadow",
    ),
    "pharmacy": (
        "a green night pharmacy with a queue for mood, a floating telephone monster with an orange eye, and a hooded violet shadow figure without legs",
        "The inside of an impossible, endless night pharmacy: one long straight aisle of polished floor between shelves three storeys high, full of plain white medicine boxes, under flickering mint fluorescent tubes that vanish to a point. The hero advances down the aisle past overturned trolleys. A silent queue of grey faceless customers stands along the left shelves. Two floating telephone monsters with glowing orange eyes hover between the shelves ahead, a hooded violet shadow figure comes round a shelf end, and boxes pour off the shelves like a waterfall. Far at the end rises a giant shape made of stacked white boxes behind a glowing counter",
        "cold mint green, turquoise and dark bottle green all else",
        "one endless pharmacy, cut open like a doll's house. From left to right: a small street front with a glass door; a waiting hall with a queue of grey faceless people; a long straight aisle between very high shelves; a storeroom where conveyor belts carry white boxes; a cold room with blue glass bottles; a round counter hall where a giant made of stacked white boxes waits",
    ),
    "rooftops": (
        "an Egyptian riverside town under a starry night sky for mood, a floating telephone monster with an orange eye, and a pair of jaws on six golden legs",
        "High over a modern Egyptian town at night the roofs of brick apartment blocks form one path: the blocks have torn loose and float at different heights in the swirling starry sky, joined by planks, clothes lines and fallen antenna masts. The hero stands at the edge of a flat roof with laundry, satellite dishes, a water tank and a wooden pigeon loft. A plank leads to the next, lower roof, where three jaws on golden legs scurry, and two floating telephone monsters with glowing orange eyes hang in the gap. The chain of roofs leads on to a tall tower block under a huge blood-red moon",
        "rich ultramarine, cobalt and brick brown all else",
        "a chain of floating roofs of Egyptian brick apartment blocks in the starry sky, stepping up from low to high. From left to right: a stairwell door on a roof with laundry; a plank to a roof full of satellite dishes; a big roof garden with pot plants and a wooden pigeon loft; a swaying clothes line bridge; a half-built roof of bare concrete pillars; the highest roof with a round water tower under a blood-red moon",
    ),
    "stairwell": (
        "an endless spiral staircase for mood, a pair of jaws on six golden legs, and a giant brass clock with a scythe pendulum",
        "The inside of a colossal round clock tower that goes down without end. A broad stone stair without railing winds down along the wall in a spiral, broken by landings and gaps, with huge brass gears turning out of the wall as moving bridges. High camera behind the hero, who walks down the stair on the right side of the shaft and aims down across it. Five jaws on golden legs climb up the stair below him, a great pendulum swings through the middle of the shaft, lit windows in the wall show pieces of a night sky, and deep down in the red glow the giant brass clock face lies waiting like a floor",
        "plum violet, old brass and cold stone grey all else",
        "a tall round clock tower cut open lengthwise, seen from outside, with one spiral stair as the only path from top to bottom. From top to bottom: an attic door under the starry sky; a stair with gaps; a landing with a wall of small clocks; a bridge of turning brass gears; a broken stretch of stair hanging on chains; at the very bottom a round floor which is the giant glowing red clock face",
    ),
    "bridge": (
        "a horned sea serpent in a storm for mood, a hooded violet shadow figure without legs, and a floating telephone monster with an orange eye",
        "A long old iron girder bridge crosses a river as wide as a sea in a storm. The road deck runs in one straight line to the far bank, broken in places, with stranded cars, street lamps and hanging girders. The hero runs along the wet deck. Beside the bridge a gigantic horned sea serpent with crimson fins rises out of the waves and arches right over the road, its coils breaking the deck further ahead. Two hooded violet shadow figures come between the cars, a floating telephone monster with a glowing orange eye hangs from a girder, and waves of thick paint break over the railing",
        "stormy turquoise, petrol and wet black-blue all else",
        "one long iron girder bridge over a stormy river. From left to right: a riverside promenade with palms and lamps; a deck with stranded cars as cover; a broken gap crossed over a fallen girder; a swing span in the middle with a round turntable and a small control cabin; a flooded, sagging deck wound round by the coils of a giant sea serpent; the far bank with a stone gate where the serpent's head waits",
    ),
}
items = []
for name, (shown, play, rest, _) in LEVELS.items():
    items.append({"name": f"{name}-play", "aspect": "16:9", "ref": f"docs/arena/levels/inputs/{name}.jpg", "prompt": (
        f"Third-person action game screenshot, concept art for a linear level that is played from one end to the other. The reference shows, from left to right: the hero from behind, then {shown}. {STYLE} "
        f"One single wide picture. {play}. The hero, in a plain blue trench coat and navy fedora with a gold band, is seen from behind in the left third, about half the picture high, holding one revolver whose cylinder is a small glowing lantern. "
        f"The way forward is clear at a glance and there is room to dodge left and right. {COLOURS}, {rest}. {CLEAN}")})
for name, (_, _, rest, whole) in LEVELS.items():
    tall = name == "stairwell"
    items.append({"name": f"{name}-map", "aspect": "9:16" if tall else "16:9", "ref": f"docs/arena/levels/{name}-play.png", "prompt": (
        f"Level overview for a game designer, of the same place, with the same painted style, colours and materials as in the reference image, but seen as a whole from far away: {whole}. {STYLE} "
        f"High isometric view of the complete level as one long miniature model floating before a dark, plain painted night background, start and end both fully in the picture, nothing cropped. All six parts are clearly different, about equally long and joined by one continuous walkable path, marked by a thin line of golden light on the ground. "
        f"No hero and no other people except those named, no weapons. Threats glow ember red, {rest}. {CLEAN}")})
(HERE / "references.json").write_text(json.dumps({"model": "nano2", "modelName": "Nano Banana 2.1", "project": "b6ff895f-4044-48a5-b6dd-953a66767000", "items": items}, indent=2) + "\n", encoding="utf8")
