/** A weight on a spring: it lags behind its target, shoots past it and settles. Exact for any step, so a slow frame cannot blow it up. */
export class Spring {
  x = 0;
  v = 0;
  /** Swings a second, and how much of each swing is damped away: 1 never overshoots. */
  constructor(readonly swings: number, readonly damped: number) {}

  step(target: number, dt: number): number {
    if (dt <= 0) return this.x;
    const w = this.swings * Math.PI * 2;
    const z = Math.min(0.999, this.damped);
    const wd = w * Math.sqrt(1 - z * z);
    const [y, v] = [this.x - target, this.v];
    const [e, c, s] = [Math.exp(-z * w * dt), Math.cos(wd * dt), Math.sin(wd * dt)];
    this.x = target + e * (y * c + ((v + z * w * y) / wd) * s);
    this.v = e * (v * c - ((w * w * y + z * w * v) / wd) * s);
    return this.x;
  }

  /** A blow that would carry it about this far, were it at rest. */
  hit(far: number): void {
    this.v += far * this.swings * Math.PI * 2 * Math.exp(this.damped * 0.9);
  }

  reset(x = 0): void {
    [this.x, this.v] = [x, 0];
  }
}
