# What the Erased Street needs from shared files

## 1. He is drawn without colour (asked for early; the level works without it)

In the school a wet sponge takes his colour for up to twelve seconds: his coat and hat are then bare paper with pencil lines round them. The rules are in `src/levels/places/street-pale.ts`; the level says how pale he is, 0 to 1. Until this is made the level shows it with what it can draw itself: a rim of bare canvas round the picture, and chalk about his feet.

- `src/ui/campaign/town/people-view.ts`, `wardrobe`, in `uniforms`, after `uCoatRide: { value: new THREE.Vector2() },` add `uPale: { value: 0 },`
- `src/ui/campaign/town/people-shaders.ts`, `personFragment`: beside `uniform int uWho;` add `uniform float uPale;`, and straight before `o0=vec4(squash(c),1.);` add
  `if(uPale>0.){float g=lum(alb);vec3 paper=mix(vec3(.30,.33,.33),vec3(.62,.66,.62),S(.0,.10,g))*(.86+.28*r)*shut;c=mix(c,paper,uPale);}`
  (`CONTOUR_FRAGMENT` stays as it is: its dark, wavering line is the pencil.)
- `scripts/arena/gunman.ts`: in `Gunman` add `/** How much of his colour is gone, 0..1. */ pale(k: number): void;`, and in the object `pale: (k) => void (uniforms.uPale!.value = k),`
- `scripts/levels/things.ts`, `Shown`: add `/** How much of his colour is gone, 0..1. */ pale?(w: World): number;`
- `scripts/levels/page.ts`, straight before `him.made.show(`: add `him.made.pale(Math.max(0, ...scenery.map((one) => one.pale?.(w) ?? 0)));`

**Answer, 27 December, 06:25: the pencil look needs no other numbers.** Photographed at 0, 0.5 and 1 before the tall white windows, before a dark wall in the class room, and in the yard, painted and bare. At 1 his outline and the folds of the coat carry him: before white panes he is a shade darker than they are, before a dark wall he is the brightest thing. He is never without colour outside the school, so he never stands white on bare canvas. Seen from behind only; his face has not been photographed.
