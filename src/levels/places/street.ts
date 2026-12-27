/**
 * The Erased Street. The level itself is put together in `street-next.ts`: what its stretches share is in `street-common.ts`,
 * the old town in `street-town.ts`, what lies behind the houses in `street-west.ts`, the school in `street-school.ts`.
 */
export * from "./street-common";
export { street } from "./street-next";
export { CHALKS } from "./street-town";
