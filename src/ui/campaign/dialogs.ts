import { escapeHtml, isTooSoon } from "../dom";

export interface Question {
  title: string;
  /** What a yes throws away. */
  text: string;
  yes: string;
  no: string;
}

/** The open confirmation dialog, if one covers the screen. */
export function openDialog(): HTMLElement | null {
  const dialog = document.getElementById("veil");
  return dialog && !dialog.hidden ? dialog : null;
}

/**
 * Asks before something is lost; Escape and the first button that has the focus both keep it.
 * It is called `veil` because the talks, the gamepad and the street all wait while there is one.
 */
export function confirmChoice({ title, text, yes, no }: Question): Promise<boolean> {
  const before = document.activeElement;
  const dialog = document.createElement("dialog");
  dialog.id = "veil";
  dialog.setAttribute("aria-labelledby", "veil-title");
  dialog.setAttribute("aria-describedby", "veil-text");
  dialog.innerHTML =
    `<h2 id="veil-title">${escapeHtml(title)}</h2><p id="veil-text">${escapeHtml(text)}</p>` +
    `<div class="row"><button type="button" class="go" data-answer="no">${escapeHtml(no)}</button>` +
    `<button type="button" class="ghost" data-answer="yes">${escapeHtml(yes)}</button></div>`;
  document.body.append(dialog);
  const shownAt = performance.now();
  return new Promise((resolve) => {
    const finish = (answer: boolean): void => {
      if (!dialog.isConnected) return;
      dialog.close();
      dialog.remove();
      if (before instanceof HTMLElement && before.isConnected) before.focus();
      resolve(answer);
    };
    dialog.addEventListener("click", (event) => {
      const answer = event.target instanceof Element && event.target.closest<HTMLElement>("[data-answer]")?.dataset.answer;
      // The second half of a double click was meant for the button below; a click from the keyboard has no detail.
      if (answer && !(event.detail > 0 && isTooSoon(shownAt))) finish(answer === "yes");
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        // The page behind has a use for this key as well.
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      } else if (event.key === "Enter" && event.repeat) event.preventDefault();
    });
    // On a phone the system's own way back closes it too.
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(false);
    });
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-answer="no"]')!.focus();
  });
}
