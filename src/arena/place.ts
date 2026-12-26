/** Where the arena is: a round floor with the middle at 0, 0 and its top at y = 0, and five stone posts on it. */

/** How far the floor reaches from its middle, in metres. */
export const FLOOR = 14;

/** Stone posts to hide behind. */
export interface Post {
  x: number;
  z: number;
  r: number;
  h: number;
}
export const POSTS: readonly Post[] = [0.5, 1.6, 2.7, 3.6, 4.9].map((turn, i) => {
  const out = i % 2 ? 9 : 6.4;
  return { x: Math.sin(turn * 1.2566) * out, z: Math.cos(turn * 1.2566) * out, r: 0.55, h: i % 2 ? 3.2 : 1.15 };
});
