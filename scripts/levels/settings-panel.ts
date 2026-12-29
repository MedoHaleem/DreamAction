import { RANGES, type Settings, usualSettings } from "../../src/ui/settings";

/** The settings on the pause screen. Every change counts at once, so that it can be seen and heard behind the panel. */

type Name<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
const percent = (v: number): string => `${Math.round(v * 100)}%`;
const slider = (name: keyof typeof RANGES, label: string, says = percent) => ({ kind: "slider", name, label, says }) as const;
const check = (name: Name<boolean>, label: string) => ({ kind: "check", name, label }) as const;

const GROUPS = [
  ["Sound", [slider("music", "Music"), slider("effects", "Sound effects")]],
  ["Controls", [slider("look", "Mouse sensitivity"), check("invert", "Invert vertical look"), check("aimToggle", "Right-click toggles aim"), check("sprintToggle", "Shift toggles sprint")]],
  ["Display", [slider("text", "Text size"), slider("hud", "HUD size"), slider("edge", "HUD distance from edges", (v) => `${v}%`), check("contrast", "High-contrast HUD")]],
  ["Comfort", [slider("shake", "Screen shake"), check("gentle", "Reduce flashes and motion")]],
] as const;

/** `change` hears of every new state. */
export function createSettingsPanel(host: HTMLElement, settings: Settings, change: (settings: Settings) => void): void {
  let now = settings;
  const refresh: (() => void)[] = [];
  const set = (one: Partial<Settings>): void => {
    now = { ...now, ...one };
    for (const show of refresh) show();
    change(now);
  };
  const groups = GROUPS.map(([title, rows]) => {
    const group = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = title;
    group.append(legend, ...rows.map((row) => {
      const line = document.createElement("label");
      const input = document.createElement("input");
      const words = document.createElement("span");
      words.textContent = row.label;
      input.dataset.setting = row.name;
      if (row.kind === "check") {
        input.type = "checkbox";
        input.addEventListener("change", () => set({ [row.name]: input.checked }));
        refresh.push(() => void (input.checked = now[row.name]));
        line.append(input, words);
        return line;
      }
      const [least, most, step] = RANGES[row.name];
      const value = document.createElement("output");
      input.type = "range";
      [input.min, input.max, input.step] = [String(least), String(most), String(step)];
      input.addEventListener("input", () => set({ [row.name]: Number(input.value) }));
      refresh.push(() => {
        input.value = String(now[row.name]);
        value.textContent = row.says(now[row.name]);
        input.setAttribute("aria-valuetext", value.textContent);
      });
      line.append(words, input, value);
      return line;
    }));
    return group;
  });
  const reset = document.createElement("button");
  reset.type = "button";
  reset.dataset.part = "reset";
  reset.textContent = "Reset to Default";
  reset.addEventListener("click", () => set({ ...usualSettings(), knows: now.knows }));
  host.replaceChildren(...groups, reset);
  for (const show of refresh) show();
}
