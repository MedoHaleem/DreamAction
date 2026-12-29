// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { createSettingsPanel } from "../../scripts/levels/settings-panel";
import { fitGlass } from "../../scripts/levels/glass-fit";
import { keepSettings, recallSettings, type Settings, SETTINGS_KEY, usualSettings } from "./settings";

const storage = (text?: string) => {
  const kept = new Map<string, string>(text === undefined ? [] : [[SETTINGS_KEY, text]]);
  return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
};

test("what he has set comes back, and only that is kept", () => {
  const box = storage();
  keepSettings({ ...usualSettings(), music: 0.2, aimToggle: true }, box);
  expect(JSON.parse(box.kept.get(SETTINGS_KEY)!)).toEqual({ music: 0.2, aimToggle: true });
  expect(recallSettings(box)).toEqual({ ...usualSettings(), music: 0.2, aimToggle: true });
});
test("a damaged save is as usual, and no number leaves its range", () => {
  for (const text of ["{", "null", "[]", "7", '{"music":"loud","aimToggle":1,"other":true}']) expect(recallSettings(storage(text)), text).toEqual(usualSettings());
  expect(recallSettings(storage('{"text":40,"look":-3,"shake":0}'))).toMatchObject({ text: 1.6, look: 0.4, shake: 0 });
  expect(recallSettings(null)).toEqual(usualSettings());
});
test("the panel shows what is set, tells of every change and goes back to the usual", () => {
  const host = document.createElement("div");
  let now: Settings = { ...usualSettings(), knows: true, shake: 0.5 };
  createSettingsPanel(host, now, (next) => (now = next));
  const input = (name: string): HTMLInputElement => host.querySelector(`[data-setting="${name}"]`)!;
  expect([input("shake").value, input("shake").parentElement!.querySelector("output")!.textContent]).toEqual(["0.5", "50%"]);
  input("music").value = "0.25";
  input("music").dispatchEvent(new Event("input"));
  input("invert").checked = true;
  input("invert").dispatchEvent(new Event("change"));
  expect(now).toMatchObject({ music: 0.25, invert: true, shake: 0.5 });
  host.querySelector<HTMLButtonElement>('[data-part="reset"]')!.click();
  expect(now).toEqual({ ...usualSettings(), knows: true });
  expect([input("music").value, input("invert").checked]).toEqual(["1", false]);
});

const usual = { hud: 1, text: 1, edge: 3 };
test("the glass grows with the window and stays in the middle of a very wide one", () => {
  expect(fitGlass(1920, 1080, usual).hud).toBe(1);
  expect(fitGlass(2560, 1440, usual).hud).toBeCloseTo(4 / 3);
  const [flat, wide] = [fitGlass(2560, 1440, usual), fitGlass(5120, 1440, usual)];
  expect(wide.hud).toBe(flat.hud);
  expect(wide.side).toBeCloseTo(flat.side + 1280);
});
test("the bars never run into the cards, however large he wants them", () => {
  for (const [width, height] of [[1280, 720], [1280, 800], [1366, 768], [1920, 1080], [2560, 1080], [3840, 2160]] as const) {
    const { hud, side } = fitGlass(width, height, { hud: 1.5, text: 1, edge: 10 });
    if (hud > 1) expect(width / 2 - side - (301 + 250) * hud, `${width} by ${height}`).toBeGreaterThan(0);
  }
});
