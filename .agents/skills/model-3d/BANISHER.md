# The banisher's movement

Follow [ANIMATION.md](ANIMATION.md); this page says what is particular to him. He is worked out in layers, sixty times a second, and no animation file is played. So a change begins with one question: **which layer says this?**

| File in `scripts/arena/` | Says |
| --- | --- |
| `bearing.ts` | the order of the layers, and where each weapon is held (`WEAPONS`) |
| `sprint.ts` | speed, stride, launch and halt of his run, and the weapon carried in a sprint |
| `acting.ts` | what his body does on top: weight, breath, nerves, recoil (`HEFT`), blows, idle habits, the seconds of his fall (`FALL`) |
| `handling.ts` | both hands: reloads, the gun carried low, changing guns, hat and ribs |
| `footing.ts` | feet that keep their place, stepping round, and legs put to a goal (`setLegs`) |
| `dive.ts` | the dive, which is his dodge as well |
| `spring.ts` | `Spring`: lags, shoots past, settles, at any frame rate |
| `gunman.ts` | drawing him; no movement |

In `src/ui/campaign/town/`: `gait-sprint.ts` holds the sprint's stride and the lift of the coat, `gait.ts` the filmed run under it, `pose.ts` turns all of it into joints. `dodge-step.ts` still has its place in `bearing.ts`, but every dodge of today's rules is a dive (`dives` in `src/arena/banisher.ts`), so nobody sees it.

## The order in a picture

`bearing.show` goes through this, and a later step has the last word:

1. `footing.turn` decides where his hips face, and `sprint.ts` his stride.
2. `actor.update` answers with an `Acting`: the `body` layer, the swing of the gun, how calm he is, his face, the coat.
3. `placed(side)` blends a hand from one purpose to the next: aim, low, hat or ribs, changing guns, loading, a card, sprint, falling, a scene.
4. `pose()` works out the joints. It applies `body` **before** it reaches for the hands, so the aim stays true whatever his back does.
5. Then the finished bones are changed: `twist` at the waist, `footing.apply`, legs in the air, the fall, the dive, a scene's stare.

## Where a change goes

- **Heavier, softer, more nervous**: a number in `acting.ts`. Give a blow or a shot to a spring (`hit`) and let it settle; a value eased towards a target never overshoots, and looks weightless.
- **A hand somewhere else**: a `HandPlace` in `handling.ts`: the wrist in his own metres (left, up, forward), where the fingers point, which way the palm looks. A place on the gun is `onGun(right, [up, along, left])`, in metres of the gun. Keep a wrist within 0.6 m of the shoulder: beyond that the arm is stretched and the hand misses.
- **A reload**: keys in the weapon's own seconds, as in `acts.reload` of `creatures/<weapon>.ts`, so that the hand is there when the latch opens. The game stretches both together.
- **Another weapon**: a line in `WEAPONS`, `HEFT` and `handling.ts` each.
- **Feet**: planted through `footing.ts`. Whoever else takes the legs over for a while calls `footing.rest()`.
- **Something new that happens to him**: the rules tell of it, `Bearing` gets a call like `struck`, and **both** pages make it: `scripts/levels/page.ts` and `scripts/arena/page.ts`.

## Traps

- `+x` is his **left**. In `Body`, turns are [forward, to his left, onto his right side]. `hero.pitch` above 0 looks **down**. In the gun's own frame `+x` is up, `+y` along the barrel, `+z` left.
- Before the first `pose` the bones are all zeros. Whoever reads them first asks whether `bones[15]` is 1, as `footing.turn` does.
- The run's tables are shared by everybody who runs. `blendSprint(0)` after `puppet.show` puts them back; keep it there.
- The coat is moved in the shader, away from the legs. A knee higher than some 25 degrees is cleared by `coatLift` alone, and a heel far behind still comes through its back. Look at a new stride from the side **and** from behind.
- A shot leaves from where he aims. Whatever lowers or swings the gun is gone the moment he fires (`calm` is set to 0).
- When he aims, his habits stop. Movement on the aim itself is felt as bad controls, however good it looks.

## Check

Copy `src` and `scripts` to your scratch folder before the first edit: that is the code before. Then:

```
node scripts/banisher-film.mjs <folder> --moves=<moves> --view=side
node scripts/banisher-film.mjs --measure
node scripts/banisher-film.mjs --measure --old=<copy>
node node_modules/vitest/vitest.mjs run scripts/arena/bearing scripts/arena/acting scripts/arena/footing scripts/arena/sprint scripts/arena/dive
```

The top of the script lists the moves and says what the numbers mean. Film your move from two sides, with `--every=1` when it is quick, and film those it leads into. Different folders can be filmed at once.

December 2026, to compare with: standing, turning, shooting and loading slide 0 cm, jogging and sprinting about 2, going left and straight back right 25. While he aims or shoots, the weapon is within half a degree of the aim. With his gun lowered some 50 degrees are right.

Done when the numbers are no worse than before in **every** move, you have looked at the sheets, and the tests pass. For tests of your own `barePuppet()` gives him bones without a page: see `bearing.test.ts`.
