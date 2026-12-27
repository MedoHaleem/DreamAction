import "../../src/styles/brush.css";
import "../../src/styles/campaign.css";
import { createCampaignAudio } from "../../src/ui/campaign/campaign-audio";
import { CampaignScreen } from "../../src/ui/campaign/campaign-screen";

/** The town between the nights: `scripts/campaign.html`. A dream is played on the level page, which writes how it ended and comes back here. */

const audio = createCampaignAudio();
const screen = new CampaignScreen({
  createTown: async (options) => (await import("../../src/ui/campaign/town/stage")).createTownStage(options),
  onDream: (level) => location.assign(`levels.html?level=${level}&campaign=1`),
  onMute: () => audio.toggleMute(),
  isMuted: () => audio.muted,
  sound: audio.output,
});

// Browsers let a page be heard once it has been touched.
const touched = new AbortController();
for (const kind of ["pointerdown", "keydown"]) {
  window.addEventListener(kind, () => {
    touched.abort();
    audio.wake();
  }, { capture: true, signal: touched.signal });
}

screen.open();
// The browser's Back button brings this page back as it was when he fell asleep.
window.addEventListener("pageshow", ({ persisted }) => {
  if (persisted) screen.open();
});
