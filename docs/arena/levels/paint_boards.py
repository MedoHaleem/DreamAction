"""Writes boards.json: pose boards for the movements of the 18 creatures, for scripts that run `gflow run --config`."""
import json, pathlib
here = pathlib.Path(__file__).parent
made = {c["name"]: c for c in json.loads((here / "creatures.json").read_text("utf8"))["creatures"]}
rows = {
 "stoker": [("a wide sweep with the huge shovel from its right to its left", "throwing a shovelful of burning coals in a high bow"), ("slamming its big left fist on the floor so that sparks burst out in a ring", "rushing forward with the shovel held low in front like a snow plough, then stuck"), ("blowing hot steam out of both sides of its body, arms spread", "firebox door wide open, leaning forward, a beam of fire shooting out of its belly")],
 "chair": [("rearing up and stabbing down with one front leg", "leaping up high with folded legs and sitting down hard on the ground, legs splayed"), ("both empty jacket sleeves reaching far out to the sides and then clapping together in front", "running sideways, low and tilted, and ramming with the edge of the seat"), ("arching its back forward and shooting cane splinters out of the backrest", "stamping with both front legs on the ground, whole body jerking")],
 "wrongname": [("both box fists raised over its head and smashed down in front", "a flat sweep with the left arm followed by a sweep back with the right arm"), ("pulling a box out of its own shoulder and throwing it overarm", "collapsing into a loose heap of boxes and stacking itself up again"), ("stamping with one foot, arms up, looking at the ceiling", "writing in the air with one fist, a red stroke of fire following the hand")],
 "cistern": [("lifting one front leg high and stomping down", "both side pipes pointing forward and shooting water, the tank bracing back"), ("tipping the whole tank forward and pouring a wave out of the round front hatch", "squatting low with folded legs and spinning with both pipes stretched out"), ("throwing the tank back and spitting big round drops of water upwards", "leaning forward on spread legs and sucking air in through the hatch, then swollen and leaning back")],
 "bell": [("the whole bell swinging far to one side and back so that it rings", "pounding the ground with the left stone fist, then the right, then both"), ("crouching, leaping up and dropping down mouth first over a spot, sitting flat on the ground, then heaving itself up", "swinging the iron clapper ball out from under its rim on its rope and pulling it back"), ("spinning with both stone arms stretched out", "standing tall with both arms raised to the sky, ringing, the crack blazing")],
 "leviathan": [("drawing the head far back and striking forward and down with open jaws, head lying on the ground", "head sweeping from its right to its left while spraying a stream of ember spray"), ("raising the neck straight up and slapping it sideways onto the water", "gulping, the throat pouch swelling, and spitting a ball upwards"), ("arching the neck into a hoop and crashing down sideways", "bursting straight up out of the ground with open jaws, then hanging limp and swaying")],
}
enemy = {
 "conductor": ("leaning back and throwing a fan of tickets with the left hand", "striking with the iron ticket punch in the right hand", "a stiff long-legged walk"),
 "trunk": ("rearing up on its two hind arms with the lid wide open and throwing itself forward to bite", "lying open and dazed on its belly, arms spread", "scuttling on four arms"),
 "blank": ("a wide flat stroke with the brush arm across the body", "flicking the brush arm overhead to throw paint", "a slow hesitant walk with tilted head"),
 "hound": ("crouching low and leaping with open jaws", "skidding on its side after a miss and scrambling up", "a full gallop seen from the side"),
 "queuer": ("raising both big hands above the shoulders and grabbing forward", "being hit, folding backwards", "a fast stiff run with hanging arms"),
 "blister": ("lifting the front half of its body and spitting pills from the bottle neck", "curling its tail over its head and stabbing with the needle like a scorpion", "crawling in a wave"),
 "washing": ("spreading out wide like a net and wrapping itself around something", "lashing with one long sleeve", "gliding through the air, the sheet trailing"),
 "dish": ("planting its three legs and shooting a thin beam from the receiver, dish tilted down", "staggering, dish hanging", "a careful three-legged walk like a crane"),
 "cuckoo": ("folding the wings back and diving beak first", "stuck with its beak in the floor, wings flapping", "flapping flight, wings up and wings down"),
 "winder": ("a lunging thrust with the long clock hand", "a wide cut across with the long clock hand", "bending forward and winding the key in its own back"),
 "crab": ("snapping forward with the huge right claw", "drawing in its legs and ramming forward, car body lowered", "lying on its back with waving legs, belly showing"),
 "lampeel": ("rearing back and spitting an ember out of the lantern", "striking down to the ground with the lantern like a hammer", "dazed, head hanging, lantern dark"),
}
def prompt(thing, phases):
    text = (f"Movement board for a 3D game animator. The creature of the attached picture, unchanged in its design, parts, proportions and colours: {thing.split(':')[0][:160]}. "
      "Exactly eight separate full-body poses in two rows of four, all the same size, seen from the front at a three-quarter angle, each pose fully inside its own cell with free space around it, on one plain white background. "
      f"Top row, left to right, one attack: {phases[0]}: 1 beginning to wind up, 2 the widest wind-up, 3 the blow at its furthest, 4 what it looks like right after. "
      f"Bottom row, left to right: {phases[1]}: 5 beginning, 6 the widest wind-up, 7 the blow at its furthest, 8 right after. "
      "Strong, clear, exaggerated silhouettes with the weight of the body in the pose. Stylised low-poly 3D look with crisp flat facets and hand-painted oil brushwork, even studio light. No text, no numbers, no arrows, no other creature, no ground, no effects apart from the creature itself.")
    assert len(text) < 2000, len(text)
    return text
items = []
for name, pairs in rows.items():
    for i, pair in enumerate(pairs, 1):
        items.append({"name": f"{name}-{i}", "prompt": prompt(made[name]["thing"], pair), "of": name})
for name, (one, two, way) in enemy.items():
    items.append({"name": f"{name}-1", "prompt": prompt(made[name]["thing"], (one, two)), "of": name})
    items.append({"name": f"{name}-2", "prompt": prompt(made[name]["thing"], (way + ", four moments of one stride", "being shot and staggering back")).replace("one attack: ", "one way of moving: ").replace("1 beginning to wind up, 2 the widest wind-up, 3 the blow at its furthest, 4 what it looks like right after", "four evenly spaced moments").replace("5 beginning, 6 the widest wind-up, 7 the blow at its furthest, 8 right after", "5 the hit, 6 furthest back, 7 catching itself, 8 standing again"), "of": name})
(here / "boards-queue.json").write_text(json.dumps(items, indent=1), "utf8")
print(len(items), "boards")
