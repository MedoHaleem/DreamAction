import { along, RUN_CONTACT } from "./gait";
import { STAND } from "./halt";
import { smoothstep } from "./sdf";
import { ankle, strideLength, tipped } from "./steps";
/** Place in the stride where the push begins; from here the first foot lands after 0.35 s. */
const BEGINS = 0.11;
/** Place in the stride where the swinging foot leaves the ground. */
const LEAVES = 0.19;
/** Metres the pushing foot can stay behind the hips, and the latest place in the stride for it to let go. */
const BEHIND = 0.42;
const LATEST = 0.45;
/** Where in the stride the even run has taken over. */
const JOINS = [0.83, 0.99];
/** Seconds in which a start that is held up gives way. */
const LAUNCH_FADE = 0.18;
/**
 * The first swing in the video, frames 21 to 36 at 24 a second: the height of the ankle above where it stands, in metres,
 * and the shin in degrees forward of straight down. How far it gets is set by eye, for the mannequin began with that foot
 * 41 cm behind the other and he with 8.
 */
const FIRST_SWING = {
    up: [0.07, 0.1, 0.12, 0.15, 0.17, 0.165, 0.16, 0.15, 0.13, 0.12, 0.1, 0.085, 0.07, 0.053, 0.03, 0],
    shin: [-44, -48, -50, -52, -53, -48, -44, -35, -27, -17, -8, 0, 8, 13, 14, 10],
};
const lerp = (a, b, t) => a + (b - a) * t;
/** How far ahead of the hips a running foot lands at this speed, and where it is while it stands, `at` into the stride. */
const standsAt = (speed, at) => strideLength(speed) * (RUN_CONTACT / 2 - at) - 0.07;
/** Begins a start in the half of the stride he stopped in, so that no landing is heard that nobody sees. */
export function planLaunch(stride) {
    const push = stride < 0.5 ? 0 : 1;
    return { launch: { push, at: BEGINS, gone: 0, lift: null, mark: null, dropped: 0 }, stride: push * 0.5 + BEGINS };
}
/** Goes on by `moved` metres and `turned` of a stride. */
export function followLaunch(launch, moved, turned, speed) {
    launch.gone += moved;
    launch.at += turned;
    if (!launch.lift && (launch.gone - STAND[launch.push] >= BEHIND || launch.at >= LATEST))
        launch.lift = { at: launch.at, gone: launch.gone };
    // It touched the ground somewhat before this moment, and has stood still since.
    if (launch.mark === null && launch.at >= 0.5)
        launch.mark = launch.gone + standsAt(speed, launch.at - 0.5);
}
export const launchDone = ({ at, dropped }) => at >= JOINS[1] || dropped > LAUNCH_FADE;
export function launched({ push, at, gone, lift, mark, dropped }, speed) {
    const even = (phase) => ankle(phase, strideLength(speed), RUN_CONTACT, 1);
    const apart = (a, b) => ({ y: a.y - b.y, z: a.z - b.z, pitch: a.pitch - b.pitch });
    const plus = (a, b, k) => ({ y: a.y + b.y * k, z: a.z + b.z * k, pitch: a.pitch + b.pitch * k });
    const pushing = () => {
        /** Still on the ground `far` metres after he stood; the heel comes up as the hips leave it behind. */
        const down = (far) => {
            const reach = STAND[push] - far;
            return tipped(reach, -52 * smoothstep(-0.05, -BEHIND, reach), 0);
        };
        if (!lift)
            return { ...down(gone), wide: 1 };
        const s = (at - lift.at) / (1 - lift.at);
        return { ...plus(even(at), apart(down(lift.gone), even(lift.at)), 1 - smoothstep(0, 0.75, s)), wide: 1 - smoothstep(0, 0.6, s) };
    };
    const swinging = () => {
        const own = at - 0.5;
        if (mark !== null) {
            // It stands on its mark; what that differs from the even run is made up in the air.
            const off = own < RUN_CONTACT ? mark - gone - standsAt(speed, own) : 0;
            return { ...plus(even(own), { y: 0, z: off, pitch: 0 }, 1), wide: 0 };
        }
        const from = STAND[1 - push];
        const heel = -44 * smoothstep(BEGINS, LEAVES, at);
        const up = tipped(from - gone, heel, 0);
        if (at < LEAVES)
            return { ...up, wide: 1 };
        const s = (at - LEAVES) / (0.5 - LEAVES);
        const to = even(0);
        const meet = (values, a, b) => along(values, s) + lerp(a - values[0], b - values.at(-1), s);
        return {
            y: meet(FIRST_SWING.up, up.y, to.y),
            z: lerp(up.z, to.z, smoothstep(0, 1, s)),
            pitch: meet(FIRST_SWING.shin, -44, (to.pitch * 180) / Math.PI) * (Math.PI / 180),
            wide: 1 - smoothstep(0, 0.8, s),
        };
    };
    const feet = push === 0 ? [pushing(), swinging()] : [swinging(), pushing()];
    return { weight: (1 - smoothstep(...JOINS, at)) * (1 - smoothstep(0, LAUNCH_FADE, dropped)), feet };
}
