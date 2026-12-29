"""Writes the gflow batch for the six proposed cards: python docs/arena/reference/new-cards/batch.py <config.json> [name...]
Then: gflow run --config <config.json> --output-dir <folder>"""
import json, sys
STYLE = ("Museum-grade thick impasto oil painting on canvas in Van Gogh's Starry Night dream aesthetic, expressive swirling directional oil "
  "brushstrokes with luminous sculptural paint ridges, rich palette of Prussian blue, ultramarine, deep cobalt night sky, luminous cadmium "
  "yellow and hammered antique gold, with {accent}, no flat black. Vertical 3:4 full-bleed portrait composition, one clear moment of action, the focal "
  "subject filling the upper-middle 70 percent and calmer swirling dark cobalt brushwork near the bottom edge. Subject: ")
HERO = "the Banisher, a man in a long belted deep-blue trench coat and a navy fedora with a gold band, face hidden in shadow, "
FOE = "hooded violet shadow nightmares without legs, with small ember-red glowing eyes"
END = (" Gold light belongs only to the hero's magic, ember red only to the threats. Full-bleed edge to edge, no text, no letters, no numbers, "
  "no logos, no UI, no card frames, no borders, no watermarks.")
CARDS = {
  "sleepwalker": ("soft moonlit silver accents", "on the right " + HERO + "slips away sideways, crouched, his body fading into transparent blue brushstrokes; on the left stands his double, "
    "a sleepwalking copy of him made entirely of glowing golden starlight, same coat and hat, upright with both arms stretched out in front, trailing gold sparks. Three " + FOE + " have turned towards the golden double and claw at it, their backs to the real man."),
  "moonstep": ("tarnished lunar silver accents", "seen from the side, " + HERO + "bursts out of a large glowing silver-gold crescent moon that hangs upright like a doorway on the right, coat flying, one foot forward; "
    "an identical crescent moon door on the far left is closing behind him, and one blazing straight ribbon of gold moonlight joins the two doors, cutting cleanly through two " + FOE + " that stand between them."),
  "thread": ("one brilliant glowing golden thread", "seen from behind in the lower centre, " + HERO + "raises his left hand and holds a spool from which one bright golden thread runs out, stitched in a zigzag from chest to chest through four " + FOE + " "
    "in a half circle before him; a golden flash strikes the nearest one, and the same flash bursts at the same moment on the chests of all the others, travelling along the thread."),
  "dreamcatcher": ("pale feather white and turquoise accents", "seen from behind, " + HERO + "holds out his left hand, and before him stands a huge round dreamcatcher, taller than he is, its hoop of golden light, its web of shining golden strings with small stars at the knots, "
    "long white feathers hanging below. Ember-red bolts fly in from the dark on the far side; three are caught and glowing in the web, and two already fly back outwards, turned into bright golden arrows."),
  "lamp": ("warm honey-amber lamplight", "one tall old cast-iron street lamp has grown out of the cracked stone floor in the middle of a dark square, its glass lantern blazing like a small sun and throwing one wide solid turning beam of golden light across the picture to the right; "
    "in the beam two " + FOE + " dissolve into smoke and bright amber cracks open on their chests; others shrink back at the edge of the light. At the foot of the lamp stands " + HERO + "small, reloading a brass revolver in safety."),
  "sheep": ("creamy moonlit white wool", "a stampede of seven big round sheep made of thick swirling white and gold cloud, with dark faces and tiny gold bells, leaps in one long curving line over a glowing golden wooden fence straight towards the viewer, stars flying from their hooves; "
    "they bowl over several " + FOE + ", which tumble and drift off asleep with closed eyes. Behind the fence at the back " + HERO + "points the way forward with his left arm. Playful, powerful and dreamlike."),
  # The second six, of 29 December 2026: their pictures lie in second/.
  "milk": ("creamy warm white and honey accents", "a large old enamel cup of steaming warm milk glows like a small moon on the cracked stone floor in the middle of a cold blue night; its thick swirling white and gold steam rises and curls into a wide protective ring. "
    "Inside the ring " + HERO + "kneels on one knee with both hands held towards the warmth, and the steam closes glowing golden cracks on his coat like mended seams. Outside the ring three " + FOE + " wait in the dark. Tender, safe and quiet."),
  "cranes": ("crisp folded cream paper white", "seen from behind and a little above, " + HERO + "strides forward with his left arm raised, and seven big origami paper cranes folded from glowing golden and cream paper fly in a wide ring around him, trailing gold strokes of light; "
    "one crane has dived out of the ring and strikes a " + FOE.replace("shadows", "shadow").replace("nightmares", "nightmare") + " in the chest with a burst of gold sparks, while two others shrink back."),
  "kite": ("bright ribbon turquoise accents", "seen from low down, " + HERO + "leans back with both hands on a taut glowing golden string that runs steeply up to a huge diamond-shaped kite of golden cloth with a long ribbon tail, soaring in the swirling wind; "
    "caught in the ribbon tail high above the ground dangles one helpless " + FOE.replace("shadows", "shadow").replace("nightmares", "nightmare") + ", arms flailing; two others on the ground look up in alarm."),
  "minutes": ("old brass and pale moonlight accents", "a giant old brass alarm clock with two round bells hangs in the night sky, its hands sweeping backwards and leaving a glowing golden spiral of brushstrokes; along the spiral stand three fading transparent golden after-images of the same man, "
    "leading back to the solid figure of " + HERO + "in the lower left, who arrives safe and upright, while on the right a " + FOE.replace("shadows", "shadow").replace("nightmares", "nightmare") + " claws at the empty place where he was a moment ago. The clock face has plain strokes in place of numerals."),
  "musicbox": ("soft rose and mother-of-pearl accents", "a big open antique music box stands glowing on the floor, and on it turns a small ballerina made of golden light, one arm raised; wide spiralling ribbons of gold light run out from it like music. Around it five " + FOE + " are helplessly dancing, turning on the spot with raised arms and swirling robes. "
    "In the background " + HERO + "walks calmly between them, his brass revolver lowered. Eerie, graceful and dreamlike."),
  "wish": ("white-hot starlight and pale silver accents", "one enormous blazing golden shooting star falls from the swirling night sky in a steep diagonal with a long thick tail of gold and white strokes, about to strike a towering hooded violet shadow giant with ember-red eyes, whose chest already cracks with bright amber light; "
    "in the lower left foreground, seen from behind, " + HERO + "small against the giant, points up at the star with his left arm. Epic scale and strong diagonal movement."),
}
want = sys.argv[2:] or list(CARDS)
json.dump({"project": "b6ff895f-4044-48a5-b6dd-953a66767000", "prompts": [
  {"text": STYLE.format(accent=CARDS[n][0]) + CARDS[n][1] + END, "aspect_ratio": "3:4", "model": "nano2", "output_filename": n} for n in want]},
  open(sys.argv[1], "w", encoding="utf-8"), indent=1)
