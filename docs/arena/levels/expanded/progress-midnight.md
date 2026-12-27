# Progress: midnight

State of 06:05. Everything is joined; nothing stands half finished.

**Done**
- Rules: `src/levels/places/midnight*.ts`, 1,047 m, 14 parts, 51 beats. `PLAY=all` passed at 06:01: fair 4 4 0 7 3, good 1 1, new 3 3 tries more, never stuck, at most 3 in one part.
- Picture: every new stretch is drawn, no grey box is left. `scripts/levels/places/midnight-`: `station`, `shop`, `house`, `works`, `sea`, `cellar`, `crosses`, what moves in `west-moves` and `under-moves`, what only passes by in `omens` (eye outside the house, shadow on the dial, carousel in rags, dolls on the shelf). Each part has a light of its own. 347,000 triangles of 650,000.
- The Nesting Doll is in the level from part 4 on. Every part was filmed after the last picture was joined.
- Plan and blueprint show what was built; [midnight.md](midnight.md) is written, with the list of what differs.

**Open**
- `midnight-parts.ts` has 622 lines (612 before the expansion), above the 500 of the house rule.
- Nobody has played it by hand.

## Weak spots mended (27 December 2026)
- **80 m without a heart**: it was there (78 m). A heart hangs on the last string, 4 m over the bell hall; now 40 m and 38 m. Tried: 50 health became 80 as the bar came down. Whoever stands at the rim of the bar, more than 1.1 m from its middle, passes it by.
- **The glance at the shadow**: tried without the machine, and kept. The turn worked, but the fingers of the hand hid the shadow; it is 2.3 times as large now and hangs higher (`midnight-omens.ts`).
- `PLAY=all` passes: fair 4 3 0 7 3, good 1 1, new 4 3, never stuck, at most 3 in one part.
- **Open**: no person has played it by hand.
