# What the Shuttered House needs from shared files

## 1. `src/levels/ground.ts`: a glance before each sum (the game and the tests get quicker, nothing else changes)

The house has about 1,100 walls and floors, and every ray, every step and every push asked each of them. One whole play of the finished house took 157 to 392 s
on this computer, so the nine plays of `PLAY=all` cannot fit into the 900 s that `levels.test.ts` allows them. With the glance below the same play is about
three times as quick: 134 s of play took 16.3 s before and 5.8 s after, with the same end to the last digit (place, health, lost health).
A wall or floor that rides on a mover is asked as before.

```diff
@@ -127,6 +127,10 @@
 export function footing(g: Ground, at: Spot, up = 0.6): Footing | null {
   let best: Footing | null = null;
   for (const floor of g.floors) {
+    if (floor.mover === undefined) {
+      const wide = floor.shape === "box" ? floor.hw + floor.hd : floor.r1;
+      if (Math.abs(at.x - floor.x) > wide || Math.abs(at.z - floor.z) > wide) continue;
+    }
     if (!isThere(g, floor)) continue;
     const pose = poseOf(g, floor.mover);
     const own = floor.mover === undefined ? at : into(pose, at);
@@ -143,6 +147,10 @@
   let met = false;
   for (let pass = 0; pass < 2; pass++) {
     for (const wall of g.walls) {
+      if (wall.mover === undefined) {
+        const wide = r + (wall.shape === "box" ? wall.hw + wall.hd : wall.r);
+        if (Math.abs(at.x - wall.x) >= wide || Math.abs(at.z - wall.z) >= wide) continue;
+      }
       if (!isThere(g, wall)) continue;
       const pose = poseOf(g, wall.mover);
       if (at.y + over >= wall.high + pose.y || at.y + tall <= wall.low + pose.y) continue;
@@ -268,7 +276,14 @@
     const pose = poseOf(g, mover);
     return [into(pose, o), wayInto(pose.turn, way)];
   };
+  // Most walls lie nowhere near the ray: a glance at how far it reaches spares the sum.
+  const [ex, ey, ez] = [o.x + way[0] * range, o.y + way[1] * range, o.z + way[2] * range];
+  const [x0, x1, y0, y1, z0, z1] = [Math.min(o.x, ex), Math.max(o.x, ex), Math.min(o.y, ey), Math.max(o.y, ey), Math.min(o.z, ez), Math.max(o.z, ez)];
   for (const wall of g.walls) {
+    if (wall.mover === undefined) {
+      const wide = wall.shape === "box" ? wall.hw + wall.hd : wall.r;
+      if (wall.high < y0 || wall.low > y1 || wall.x + wide < x0 || wall.x - wide > x1 || wall.z + wide < z0 || wall.z - wide > z1) continue;
+    }
     if ((wall.see && !solid) || !isThere(g, wall)) continue;
     const far = toWall(wall, ...local(wall.mover));
     if (far < best.far) Object.assign(best, { far, what: wall });
```

Three whole plays (fair 1, fair 2, good 3) end alike to the last digit with and without it. Tried only in the private copy; `src/levels/ground.ts` in the checkout is untouched. It has not been tried with the other levels: run their tests after putting it in.

## 2. Or, without that: the time limit in `src/levels/levels.test.ts`

The last line of "every pilot wins it" allows `900_000` ms. With the quicker sums the nine plays of `PLAY=all LEVEL=shuttered` take 655 s and pass. Without them they take about half an hour,
so the test should fail on time alone (worked out from single plays, not run). Then `3_600_000` would do. The number is yours to choose.
