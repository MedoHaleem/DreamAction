import type { FallWords } from "../../src/levels/fallen";

/** The bar over the button that begins again: where he fell, where his best try was, and what is still to do. */
export function createFallBar(at: HTMLElement): (words: FallWords | null) => void {
  at.innerHTML = `<b></b><i><u hidden></u></i><span></span>`;
  const [said, bar, mark, note] = ["b", "i", "u", "span"].map((one) => at.querySelector<HTMLElement>(one)!) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  return (words) => {
    at.hidden = !words;
    if (!words) return;
    const { best, record } = words;
    said.textContent = words.said;
    bar.style.setProperty("--full", words.share.toFixed(3));
    mark.hidden = !best;
    if (best) mark.style.left = `${(best.share * 100).toFixed(1)}%`;
    note.textContent = record ? "Your best try yet" : (best?.said ?? "");
    note.hidden = !note.textContent;
    at.toggleAttribute("data-record", record);
  };
}
