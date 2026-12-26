/**
 * What makes a movement worked out from the time alone look like one that was filmed: curves that do not stop at every key, parts that
 * follow late and swing on, and a drift that never repeats. Everything here is a pure function of the second.
 */

/** A value led through keys of [second, value] in one flow: it stops only where it turns back, and never shoots beyond a key. `through` stops at each. */
export function flow(keys: readonly (readonly [number, number])[], t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  let i = 0;
  while (keys[i + 1]![0] <= t) i++;
  const rise = (n: number): number => (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [rise(n - 1), rise(n)];
    if (a * b <= 0) return 0;
    const [p, q] = [keys[n]![0] - keys[n - 1]![0], keys[n + 1]![0] - keys[n]![0]];
    return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  };
  const long = keys[i + 1]![0] - keys[i]![0];
  const x = (t - keys[i]![0]) / long;
  const [x2, x3] = [x * x, x * x * x];
  return keys[i]![1] * (2 * x3 - 3 * x2 + 1) + speed(i) * long * (x3 - 2 * x2 + x) + keys[i + 1]![1] * (3 * x2 - 2 * x3) + speed(i + 1) * long * (x3 - x2);
}

/** From 0 to 1 as an arm goes from one place to another: it neither starts nor stops with a jolt. */
export const ease = (from: number, to: number, t: number): number => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/**
 * What hangs on something else: it is drawn after `lead` by a spring, comes late, swings past and settles. `hz` is how fast it swings
 * (a heavy coat 1, a sleeve 2, a chain 1.5, a hand 4), `damp` how soon it is quiet (0.2 swings long, 1 not at all). `lead` is asked
 * for seconds before `t` as well, so let it hold its first value there.
 */
export function swing(lead: (t: number) => number, t: number, { hz = 2, damp = 0.35 }: { hz?: number; damp?: number } = {}): number {
  const w = hz * Math.PI * 2;
  const back = Math.min(2.4, 3.2 / (w * Math.max(0.12, damp)));
  const steps = Math.ceil(back * 90);
  const dt = back / steps;
  let [x, v] = [lead(t - back), 0];
  for (let i = 1; i <= steps; i++) {
    v += (w * w * (lead(t - back + i * dt) - x) - 2 * damp * w * v) * dt;
    x += v * dt;
  }
  return x;
}

/** The same movement a little later for each link down a chain: `lead` at `t`, less `by` for every one. */
export const late = (lead: (t: number) => number, t: number, by: number, link = 1): number => lead(t - by * link);

/** Never quite still and never twice the same, -1 to 1: `hz` about how often it turns back. Give each limb its own `seed`. */
export const drift = (time: number, seed: number, hz = 0.3): number => {
  const a = time * hz * Math.PI * 2;
  return 0.5 * Math.sin(a + seed * 12.9) + 0.31 * Math.sin(a * 1.618 + seed * 7.3) + 0.19 * Math.sin(a * 2.414 + seed * 3.1);
};

/**
 * A foot in the air, `k` from 0 as it lifts to 1 as it lands: how far it has come, 0 to 1, and how high it is. It leaves and lands at
 * the speed of the floor under it, so it goes back a little at both ends and nothing jolts.
 */
export const stride = (k: number): { along: number; up: number } => ({ along: 3 * k * k - 2 * k ** 3 - (k ** 3 - 2 * k * k + k) - (k ** 3 - k * k), up: Math.sin(Math.PI * k) ** 2 * (1.18 - 0.36 * k) });
