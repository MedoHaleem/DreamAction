export function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

/** Answers cannot be pressed this soon after they appear: the press was meant for whatever they replaced. */
const ANSWER_GUARD_MS = 400;

/** `shownAt` is a `performance.now()` reading. */
export const isTooSoon = (shownAt: number): boolean => performance.now() - shownAt < ANSWER_GUARD_MS;

function matches(query: string): boolean {
  try {
    return window.matchMedia?.(query).matches ?? false;
  } catch {
    return false;
  }
}

export const prefersReducedMotion = (): boolean => matches("(prefers-reduced-motion: reduce)");

/** Fingers and no mouse: the town can be walked with them, but no level can be played. */
export const hasOnlyTouch = (): boolean => matches("(any-pointer: coarse)") && !matches("(any-pointer: fine)");
