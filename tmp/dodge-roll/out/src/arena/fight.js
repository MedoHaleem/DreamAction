/**
 * The rules of the arena: where everybody is, who shoots and who gets hurt. No page and no picture, in fixed steps,
 * so that a fight can be tested and, later, turned back. The centre of the floor is 0, 0 and its top is y = 0.
 * Headings and the yaw run from +z towards +x, as in the town; a positive pitch looks down.
 */
export const STEP = 1 / 60;
/** Chance that is the same again for the same seed. */
function random(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), state | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** Everything there is to tune, in metres, seconds and points. */
export const TUNE = {
    floor: 14,
    hero: { radius: 0.32, health: 100, run: 4.8, aimed: 2.6, quick: 0.05, safe: 0.6 },
    dodge: { lasts: 0.28, safe: 0.25, speed: 11, wait: 0.9 },
    gun: { shots: 6, damage: 10, weak: 2, every: 0.24, reload: 1.1, range: 60, muzzleReach: 7, forgive: 0.12 },
    block: {
        radius: 0.42, low: 0.1, high: 1.3, weakUp: 1.55, weakRadius: 0.25, health: 40, speed: 3.1,
        rise: 1, near: 2.3, ring: 4.4, windup: 0.6, lunge: 0.26, lungeSpeed: 9.5, reach: 0.95, damage: 12, rest: 0.8, flinch: 0.16, stagger: 0.7, kick: 3.2,
    },
    /** How many may attack at the same time; the others circle. */
    attackers: 2,
    /** Blocks in the arena at first and at most, and how many have to fall for one more. */
    crowd: { first: 3, most: 7, each: 5, pause: 0.7, clear: 6 },
};
const { block: plain } = TUNE;
export const KINDS = {
    block: { ...plain, weakOut: 0 },
    intruder: { ...plain, radius: 0.32, high: 1.95, weakUp: 1.45, weakOut: 0.2, weakRadius: 0.22 },
    // One shot each: they come in packs, and leap from further away than they look.
    teeth: {
        ...plain, radius: 0.32, low: 0, high: 0.8, weakUp: 0.45, weakOut: 0.2, weakRadius: 0.2, health: 10, speed: 3.8, rise: 0.7,
        near: 3, ring: 4, windup: 0.4, lunge: 0.35, lungeSpeed: 9.5, reach: 0.8, damage: 6,
    },
    // Keeps away and sends rings of sound.
    phone: {
        ...plain, radius: 0.32, low: 1.25, high: 1.95, weakUp: 1.6, weakOut: 0.2, weakRadius: 0.24, health: 30, speed: 2,
        near: 11, ring: 7, windup: 0.9, lunge: 0.35, lungeSpeed: 0, damage: 10, rest: 2, flinch: 0.2, stagger: 1.2,
    },
    pursuer: {
        ...plain, radius: 0.55, low: 0, high: 2.6, weakUp: 1.95, weakOut: -0.45, weakRadius: 0.32, health: 200, speed: 2.2, rise: 1.6,
        near: 8.5, ring: 5, windup: 1, lunge: 1.2, lungeSpeed: 8.5, reach: 1.15, damage: 25, rest: 0.9, flinch: 0.2, stagger: 0.9, kick: 0.6,
    },
};
/** The Pursuer's other rules: iron in front, a slam when he is close, and a long kneel after a charge that missed. */
export const PURSUER = { front: 0.4, close: 3, raise: 0.8, slam: 0.35, slamReach: 2.6, slamAhead: 1.3, kneel: 2.5 };
export const RING = { speed: 9, up: 1.35, radius: 0.55, lasts: 3 };
export const POSTS = [0.5, 1.6, 2.7, 3.6, 4.9].map((turn, i) => {
    const out = i % 2 ? 9 : 6.4;
    return { x: Math.sin(turn * 1.2566) * out, z: Math.cos(turn * 1.2566) * out, r: 0.55, h: i % 2 ? 3.2 : 1.15 };
});
export function createFight(seed = 1, dream = false) {
    return {
        dream, rings: [],
        hero: {
            x: 0, z: 0, was: { x: 0, z: 0 }, vx: 0, vz: 0, yaw: 0, pitch: 0, aiming: false, health: TUNE.hero.health, shots: TUNE.gun.shots,
            cool: 0, reloading: 0, dodging: null, dodgeWait: 0, dx: 0, dz: 0, safe: 0,
        },
        blocks: [], time: 0, felled: 0, fired: 0, landed: 0, nextRise: 1, over: false, events: [], next: random(seed), ids: 0,
    };
}
export const lookOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const near = (from, to, half) => to + (from - to) * 2 ** (-STEP / half);
/** Where a shot leaves the revolver. */
export function muzzleOf({ x, z, yaw, pitch }) {
    const [fx, fy, fz] = lookOf(yaw, pitch);
    return [x + fx * 0.85 - Math.cos(yaw) * 0.12, 1.5 + fy * 0.85, z + fz * 0.85 + Math.sin(yaw) * 0.12];
}
/** Metres along a ray to an upright drum, or infinity. */
function toDrum(o, d, x, z, r, low, high) {
    const [ox, oz] = [o[0] - x, o[2] - z];
    const a = d[0] * d[0] + d[2] * d[2];
    const b = ox * d[0] + oz * d[2];
    const c = ox * ox + oz * oz - r * r;
    let best = Infinity;
    const root = b * b - a * c;
    if (a > 1e-9 && root >= 0) {
        const t = (-b - Math.sqrt(root)) / a;
        const y = o[1] + d[1] * t;
        if (t >= 0 && y >= low && y <= high)
            best = t;
    }
    if (Math.abs(d[1]) > 1e-9) {
        const t = (high - o[1]) / d[1];
        if (t >= 0 && t < best && Math.hypot(ox + d[0] * t, oz + d[2] * t) <= r)
            best = t;
    }
    return best;
}
function toBall(o, d, x, y, z, r) {
    const [ox, oy, oz] = [o[0] - x, o[1] - y, o[2] - z];
    const b = ox * d[0] + oy * d[1] + oz * d[2];
    const root = b * b - (ox * ox + oy * oy + oz * oz - r * r);
    if (root < 0)
        return Infinity;
    const t = -b - Math.sqrt(root);
    return t >= 0 ? t : Infinity;
}
/** The first thing on a ray. `wider` makes the blocks, and nothing else, that much thicker. */
function trace(blocks, from, way, range, wider = 0) {
    const hit = { far: range, block: null, weak: false, stone: false };
    for (const { x, z, r, h } of POSTS) {
        const far = toDrum(from, way, x, z, r, 0, h);
        if (far < hit.far)
            Object.assign(hit, { far, stone: true });
    }
    if (way[1] < 0) {
        const far = -from[1] / way[1];
        if (far < hit.far && Math.hypot(from[0] + way[0] * far, from[2] + way[2] * far) < TUNE.floor)
            Object.assign(hit, { far, stone: true });
    }
    for (const block of blocks) {
        if (block.mood === "rise")
            continue;
        const { radius, low, high, weakUp, weakOut, weakRadius } = KINDS[block.kind];
        const [wx, wz] = [block.x + Math.sin(block.heading) * weakOut, block.z + Math.cos(block.heading) * weakOut];
        const body = toDrum(from, way, block.x, block.z, radius + wider, low, high + wider);
        const weak = toBall(from, way, wx, weakUp, wz, weakRadius + wider);
        const far = Math.min(body, weak);
        if (far < hit.far)
            Object.assign(hit, { far, block, weak: weak <= body, stone: false });
    }
    return hit;
}
function shoot(f, eye) {
    const { hero } = f;
    const { gun } = TUNE;
    const way = lookOf(hero.yaw, hero.pitch);
    // Whatever stands between the camera and his back is not in his way.
    const skip = Math.max(0, (hero.x - eye[0]) * way[0] + (1.4 - eye[1]) * way[1] + (hero.z - eye[2]) * way[2]) + 0.35;
    const start = [eye[0] + way[0] * skip, eye[1] + way[1] * skip, eye[2] + way[2] * skip];
    let hit = trace(f.blocks, start, way, gun.range);
    // A near miss counts for the player, though never as a shot at the weak spot and never through stone.
    if (!hit.block) {
        const almost = trace(f.blocks, start, way, gun.range, gun.forgive);
        if (almost.block)
            hit = { ...almost, weak: false };
    }
    let to = [start[0] + way[0] * hit.far, start[1] + way[1] * hit.far, start[2] + way[2] * hit.far];
    // Close to the barrel something may stand in the way that the camera looks past.
    const from = muzzleOf(hero);
    const gap = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const far = Math.hypot(...gap) || 1;
    const straight = [gap[0] / far, gap[1] / far, gap[2] / far];
    const first = trace(f.blocks, from, straight, Math.min(far - 0.05, gun.muzzleReach));
    if (first.block || first.stone) {
        hit = first;
        to = [from[0] + straight[0] * first.far, from[1] + straight[1] * first.far, from[2] + straight[2] * first.far];
    }
    f.fired++;
    f.events.push({ kind: "shot", from, to, hit: hit.block ? (hit.weak ? "weak" : "block") : hit.stone ? "stone" : "air", id: hit.block?.id ?? null });
    if (!hit.block)
        return;
    f.landed++;
    // Pushed the way he looks: right up against him, the way from the barrel could point back.
    strike(f, hit.block, hit.weak, way);
}
function strike(f, block, weak, way) {
    const { gun } = TUNE;
    const own = KINDS[block.kind];
    const heavy = block.kind === "pursuer";
    const iron = heavy && !weak && way[0] * Math.sin(block.heading) + way[2] * Math.cos(block.heading) < -0.2;
    block.health -= gun.damage * (weak ? gun.weak : iron ? PURSUER.front : 1);
    const push = own.kick * (weak ? 1.7 : 1);
    const flat = Math.hypot(way[0], way[2]) || 1;
    block.kx = (way[0] / flat) * push;
    block.kz = (way[2] / flat) * push;
    if (block.health <= 0) {
        f.felled++;
        f.blocks.splice(f.blocks.indexOf(block), 1);
        f.events.push({ kind: "fall", x: block.x, z: block.z, heading: block.heading, weak, who: block.kind, id: block.id, way: block.way });
        return;
    }
    // The weak spot breaks an attack; a shot at the body only makes it flinch, and nothing stops it once it leaps.
    if (block.mood === "lunge" || (heavy && block.mood !== "chase"))
        return;
    if (weak && !heavy)
        mood(block, "stagger");
    else if (block.mood === "chase" || block.mood === "rest")
        mood(block, "flinch");
}
function mood(block, now) {
    block.mood = now;
    block.t = 0;
    block.struck = false;
}
/** Keeps a circle on the floor and out of the posts. */
function settle(at, r) {
    for (const post of POSTS) {
        const [dx, dz] = [at.x - post.x, at.z - post.z];
        const gap = Math.hypot(dx, dz);
        if (gap >= r + post.r)
            continue;
        const k = (r + post.r) / (gap || 1);
        at.x = post.x + (gap ? dx * k : r + post.r);
        at.z = post.z + dz * k;
    }
    const out = Math.hypot(at.x, at.z);
    const most = TUNE.floor - r - 0.25;
    if (out > most) {
        at.x *= most / out;
        at.z *= most / out;
    }
}
function moveHero(f, orders) {
    const { hero } = f;
    const { hero: own, dodge, gun } = TUNE;
    hero.was = { x: hero.x, z: hero.z };
    hero.yaw = orders.yaw;
    hero.pitch = orders.pitch;
    hero.aiming = orders.aim && hero.dodging === null;
    hero.cool = Math.max(0, hero.cool - STEP);
    hero.safe = Math.max(0, hero.safe - STEP);
    hero.dodgeWait = Math.max(0, hero.dodgeWait - STEP);
    if (hero.reloading > 0) {
        hero.reloading = Math.max(0, hero.reloading - STEP);
        if (hero.reloading === 0) {
            hero.shots = gun.shots;
            f.events.push({ kind: "loaded" });
        }
    }
    const [sin, cos] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
    const push = Math.min(1, Math.hypot(orders.ahead, orders.right));
    const size = Math.hypot(orders.ahead, orders.right) || 1;
    const [ahead, right] = [orders.ahead / size, orders.right / size];
    const [wx, wz] = [sin * ahead - cos * right, cos * ahead + sin * right];
    if (orders.dodge && hero.dodging === null && hero.dodgeWait === 0) {
        hero.dodging = 0;
        // Without a direction he leaps back.
        [hero.dx, hero.dz] = push > 0.05 ? [wx, wz] : [-sin, -cos];
        f.events.push({ kind: "dodge" });
    }
    if (hero.dodging !== null) {
        hero.dodging += STEP;
        // Fast at first, and back to a run at the end.
        const speed = dodge.speed + (own.run - dodge.speed) * (hero.dodging / dodge.lasts) ** 2;
        [hero.vx, hero.vz] = [hero.dx * speed, hero.dz * speed];
        if (hero.dodging >= dodge.lasts) {
            hero.dodging = null;
            hero.dodgeWait = dodge.wait;
        }
    }
    else {
        const speed = push * (hero.aiming ? own.aimed : own.run);
        hero.vx = near(hero.vx, wx * speed, own.quick);
        hero.vz = near(hero.vz, wz * speed, own.quick);
    }
    hero.x += hero.vx * STEP;
    hero.z += hero.vz * STEP;
    for (const block of f.blocks) {
        if (block.mood === "rise" || hero.dodging !== null)
            continue;
        const [dx, dz] = [hero.x - block.x, hero.z - block.z];
        const gap = Math.hypot(dx, dz);
        if (block.kind === "phone")
            continue; // it hangs above his shoulders
        const least = own.radius + KINDS[block.kind].radius;
        if (gap >= least)
            continue;
        const k = (least - gap) / (gap || 1);
        hero.x += gap ? dx * k : least;
        hero.z += dz * k;
    }
    settle(hero, own.radius);
    const load = () => {
        hero.reloading = gun.reload;
        f.events.push({ kind: "reload" });
    };
    if (orders.reload && hero.reloading === 0 && hero.shots < gun.shots)
        load();
    if (!orders.fire || hero.cool > 0 || hero.reloading > 0 || hero.dodging !== null)
        return;
    if (hero.shots === 0) {
        load();
        return;
    }
    hero.shots--;
    hero.cool = gun.every;
    shoot(f, orders.eye);
    if (hero.shots === 0)
        f.events.push({ kind: "empty" });
}
export const isSafe = ({ dodging, safe }) => safe > 0 || (dodging !== null && dodging <= TUNE.dodge.safe);
function hurt(f, damage, x, z) {
    const { hero } = f;
    hero.health = Math.max(0, hero.health - damage);
    hero.safe = TUNE.hero.safe;
    f.events.push({ kind: "hurt", x, z });
}
/** Whether it stands against a post or the rim, with its face to it. */
function blocked({ x, z, heading }, r) {
    const [ax, az] = [x + Math.sin(heading) * 0.12, z + Math.cos(heading) * 0.12];
    return Math.hypot(ax, az) > TUNE.floor - r - 0.25 || POSTS.some((post) => Math.hypot(ax - post.x, az - post.z) < r + post.r);
}
function moveRing(f, ring) {
    const { hero } = f;
    ring.was = { x: ring.x, z: ring.z };
    ring.t += STEP;
    ring.x += Math.sin(ring.heading) * RING.speed * STEP;
    ring.z += Math.cos(ring.heading) * RING.speed * STEP;
    if (Math.hypot(ring.x - hero.x, ring.z - hero.z) < RING.radius && !isSafe(hero)) {
        hurt(f, KINDS.phone.damage, ring.x, ring.z);
        return false;
    }
    return ring.t < RING.lasts && !POSTS.some(({ x, z, r: wide, h }) => h > RING.up && Math.hypot(ring.x - x, ring.z - z) < wide);
}
function moveBlock(f, block) {
    const { hero } = f;
    const own = KINDS[block.kind];
    const [far, heavy] = [block.kind === "phone", block.kind === "pursuer"];
    const slams = block.slams && heavy;
    block.was = { x: block.x, z: block.z };
    block.t += STEP;
    const [dx, dz] = [hero.x - block.x, hero.z - block.z];
    const gap = Math.hypot(dx, dz) || 1;
    const toHero = Math.atan2(dx, dz);
    let [vx, vz] = [0, 0];
    const after = (seconds, now) => {
        if (block.t >= seconds)
            mood(block, now);
    };
    switch (block.mood) {
        case "rise":
            after(own.rise, "chase");
            break;
        case "chase": {
            block.heading += turnTo(block.heading, toHero) * 0.2;
            // One from afar and two up close, never more.
            const attacking = f.blocks.filter(({ mood: m, kind }) => (m === "windup" || m === "lunge") && (kind === "phone") === far).length;
            const free = attacking < (far ? 1 : TUNE.attackers);
            if (free && gap < own.near && (!(far || heavy) || block.t > 0.8)) {
                mood(block, "windup");
                block.slams = heavy && gap < PURSUER.close;
                f.events.push({ kind: "windup", x: block.x, z: block.z, who: block.kind });
                break;
            }
            // The two nearest come on; the rest keep a ring around him and circle.
            const closer = f.blocks.filter((other) => other !== block && other.mood !== "rise" && other.kind !== "phone" && Math.hypot(hero.x - other.x, hero.z - other.z) < gap).length;
            const wait = far || (!heavy && (!free || closer >= TUNE.attackers));
            const inward = wait ? Math.max(-1, Math.min(1, (gap - own.ring) * 1.5)) : 1;
            const around = wait ? 0.55 * block.side * (1 - Math.abs(inward) * 0.6) : 0;
            vx = ((dx / gap) * inward + (dz / gap) * around) * own.speed;
            vz = ((dz / gap) * inward - (dx / gap) * around) * own.speed;
            break;
        }
        case "windup":
            // It follows him until shortly before it leaps, so that a late dodge is worth more than an early one.
            if (block.t < (slams ? PURSUER.raise : own.windup) * 0.7)
                block.heading += turnTo(block.heading, toHero) * 0.25;
            if (block.t < (slams ? PURSUER.raise : own.windup))
                break;
            mood(block, "lunge");
            f.events.push({ kind: "lunge", x: block.x, z: block.z, who: block.kind });
            if (far) {
                const at = { x: block.x + Math.sin(block.heading) * 0.4, z: block.z + Math.cos(block.heading) * 0.4 };
                f.rings.push({ ...at, was: { ...at }, heading: Math.atan2(hero.x - at.x, hero.z - at.z), t: 0 });
            }
            break;
        case "lunge": {
            const speed = slams ? 0 : own.lungeSpeed;
            vx = Math.sin(block.heading) * speed;
            vz = Math.cos(block.heading) * speed;
            // The fists come down a little before the end, some way in front of him.
            const [sx, sz] = [dx - Math.sin(block.heading) * PURSUER.slamAhead, dz - Math.cos(block.heading) * PURSUER.slamAhead];
            const near_ = slams ? block.t > PURSUER.slam * 0.5 && Math.hypot(sx, sz) < PURSUER.slamReach : !far && gap < own.reach;
            if (!block.struck && near_ && !isSafe(hero)) {
                block.struck = true;
                hurt(f, own.damage, block.x, block.z);
            }
            // A charge ends at a post or the rim: he runs himself to a stop.
            const stopped = heavy && !slams && block.t > 0.15 && (block.struck || blocked(block, own.radius));
            if (block.t < (slams ? PURSUER.slam : own.lunge) && !stopped)
                break;
            block.rests = heavy && !slams && !block.struck ? PURSUER.kneel : own.rest;
            mood(block, "rest");
            break;
        }
        case "rest":
            after(block.rests, "chase");
            break;
        case "flinch":
            after(own.flinch, "chase");
            break;
        case "stagger":
            after(own.stagger, "chase");
            break;
    }
    block.x += (vx + block.kx) * STEP;
    block.z += (vz + block.kz) * STEP;
    block.way += (vx * Math.sin(block.heading) + vz * Math.cos(block.heading)) * STEP;
    block.kx = near(block.kx, 0, 0.06);
    block.kz = near(block.kz, 0, 0.06);
    for (const other of f.blocks) {
        if (other === block || other.mood === "rise" || block.mood === "rise")
            continue;
        const [ox, oz] = [block.x - other.x, block.z - other.z];
        const apart = Math.hypot(ox, oz);
        const least = own.radius + KINDS[other.kind].radius + 0.15;
        if (apart >= least || apart === 0)
            continue;
        if (heavy && other.kind !== "pursuer")
            continue; // he does not give way
        const k = ((least - apart) / apart) * 0.5;
        block.x += ox * k;
        block.z += oz * k;
    }
    settle(block, own.radius);
}
/** How many there should be by now. */
export const crowdOf = (felled) => Math.min(TUNE.crowd.most, TUNE.crowd.first + Math.floor(felled / TUNE.crowd.each));
/** Who comes next: Intruders alone at first, then a Phone, a pack of Teeth, and at last the Pursuer. */
export function nextKind(f) {
    if (!f.dream)
        return "block";
    const here = (kind) => f.blocks.filter((one) => one.kind === kind).length;
    if (f.felled >= 14 && f.ids % 9 === 0 && here("pursuer") === 0)
        return "pursuer";
    if (f.felled >= 4 && here("phone") < (f.felled >= 12 ? 2 : 1) && f.ids % 3 === 0)
        return "phone";
    if (f.felled >= 8 && Math.floor(f.ids / 4) % 2 === 0)
        return "teeth";
    return "intruder";
}
function bringMore(f) {
    if (f.blocks.length >= crowdOf(f.felled) || f.time < f.nextRise)
        return;
    f.nextRise = f.time + TUNE.crowd.pause;
    const at = { x: 0, z: 0 };
    // The floor is wide enough that a few tries always find a place; the far side is one for certain.
    for (let i = 0; i < 12; i++) {
        const turn = i < 11 ? f.next() * Math.PI * 2 : Math.atan2(-f.hero.x, -f.hero.z);
        at.x = Math.sin(turn) * (TUNE.floor - 1.6);
        at.z = Math.cos(turn) * (TUNE.floor - 1.6);
        const free = f.blocks.every((other) => Math.hypot(other.x - at.x, other.z - at.z) > 1.4);
        if (free && Math.hypot(at.x - f.hero.x, at.z - f.hero.z) >= TUNE.crowd.clear)
            break;
    }
    const kind = nextKind(f);
    f.blocks.push({
        kind, slams: false, rests: 0, way: 0,
        id: f.ids++, ...at, was: { ...at }, heading: Math.atan2(f.hero.x - at.x, f.hero.z - at.z), health: KINDS[kind].health,
        mood: "rise", t: 0, kx: 0, kz: 0, side: f.next() < 0.5 ? 1 : -1, struck: false,
    });
    f.events.push({ kind: "rise", ...at, who: kind });
}
/** One step of the fight. */
export function advance(f, orders) {
    if (f.over)
        return;
    f.time += STEP;
    moveHero(f, orders);
    for (const block of [...f.blocks])
        moveBlock(f, block);
    f.rings = f.rings.filter((ring) => moveRing(f, ring));
    bringMore(f);
    if (f.hero.health > 0)
        return;
    f.over = true;
    f.events.push({ kind: "over" });
}
