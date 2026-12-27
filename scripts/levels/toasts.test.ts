// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { FOES } from "../../src/levels/foes";
import { LEVELS } from "../../src/levels/index";
import { createToast, readingTime } from "./toasts";

const LINES = [...Object.values(FOES).map(({ says }) => says), ...Object.values(LEVELS).flatMap(({ beats }) => beats.map(({ says }) => says))].filter((one) => one !== undefined);

test("every line stands there for as long as somebody needs who fights meanwhile", () => {
  // Three words a second is slow reading, and he looks up only after a second or two.
  for (const line of LINES) expect(readingTime(line), line).toBeGreaterThan(2 + line.split(" ").length / 3);
});
test("a toast stands still while nobody can read it, and goes when it has been read", () => {
  const at = document.createElement("div");
  const toast = createToast(at);
  expect(toast.isOn()).toBe(false);
  toast.show("<b>Roof run</b>");
  toast.step(1);
  expect([toast.isOn(), toast.isRead(), at.style.opacity]).toEqual([true, false, "1"]);
  toast.step(0);
  expect(toast.isOn()).toBe(true);
  toast.step(4);
  expect([toast.isOn(), toast.isRead()]).toEqual([true, true]);
  toast.step(9);
  expect([toast.isOn(), at.style.opacity]).toEqual([false, "0"]);
});
test("another one takes its place at once, from its beginning", () => {
  const at = document.createElement("div");
  const toast = createToast(at);
  toast.show("one");
  toast.step(5);
  toast.show("two");
  expect([at.textContent, toast.isRead(), toast.isOn()]).toEqual(["two", false, true]);
  toast.hide();
  expect(toast.isOn()).toBe(false);
});
