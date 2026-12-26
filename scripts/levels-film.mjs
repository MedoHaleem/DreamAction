/**
 * Plays a level by machine in a hidden browser and puts pictures of it on one sheet.
 *
 *   node scripts/levels-film.mjs <file.jpg> <level> [--part=0] [--every=4] [--count=16] [--from=0] [--skill=good] [--grey] [--row=4] [--wide=640]
 *        One picture every so many seconds of play, from the start of a part. It also prints where he was and who was there.
 *   node scripts/levels-film.mjs <file.jpg> <level> --shots='[{"eye":[0,3,-4],"at":[0,1,6],"fov":60}]' [--part=0] [--after=0]
 *        Pictures from cameras of your own, after so many seconds of play from that part.
 *   node scripts/levels-film.mjs <file.jpg> trial:<creature> [--count-of=1] [--only=<attack>] [...the same options]
 *        The creature alone on a bare floor, fighting him. A boss that is given `only` keeps to that one attack.
 *   --every-frame draws all that lies between two pictures as well: slower, for what a level times by its own pictures.
 *   Without it only the last three steps before a picture are drawn, so a movement that has just begun may still show the pose before it.
 *
 * Needs Chrome or Edge. Takes some twenty seconds, and about one more for every ten seconds of play.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [file, level], values } = parseArgs({
  allowPositionals: true,
  options: {
    part: { type: "string", default: "0" }, every: { type: "string", default: "4" }, count: { type: "string", default: "16" }, from: { type: "string", default: "0" },
    skill: { type: "string", default: "good" }, grey: { type: "boolean", default: false }, shots: { type: "string" }, after: { type: "string", default: "0" },
    "every-frame": { type: "boolean", default: false }, "count-of": { type: "string", default: "1" }, only: { type: "string" }, wide: { type: "string", default: "640" }, row: { type: "string", default: "4" },
  },
});
if (!file || !level) {
  console.error("Usage: node scripts/levels-film.mjs <file.jpg> <level> [options]; see the top of this file");
  process.exit(1);
}
mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
const { open, close } = await servePages();
let page;
try {
  const [kind, who] = level.split(":");
  const asked = kind === "trial" ? `trial=${who}&count=${values["count-of"]}${values.only ? `&only=${values.only}` : ""}` : `level=${level}`;
  page = await open(`scripts/levels.html?${asked}&part=${values.part}${values.grey ? "&grey" : ""}`);
  for (let i = 0; !(await page.evaluate("Boolean(window.levels && window.levels.ready)")); i++) {
    if (i === 900) throw new Error("The level did not open within a minute and a half");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const wide = Number(values.wide);
  const high = Math.round((wide * 9) / 16);
  await page.evaluate(`(() => { levels.film(${wide * 2 > 1600 ? 1600 : wide * 2}, ${wide * 2 > 1600 ? 900 : high * 2}); document.querySelector('[data-part="veil"]').hidden = true; levels.auto(${JSON.stringify(values.skill)}); levels.begin(${Number(values.part)}); })()`);
  const pictures = [];
  const note = () => page.evaluate(`(() => { const { w } = levels, h = w.hero; return [w.time.toFixed(1) + " s", "part " + (w.part + 1), "s " + w.s.toFixed(0), "at " + [h.x, h.y, h.z].map((v) => v.toFixed(1)).join(" "), "hp " + h.health.toFixed(0), w.foes.map((f) => f.who + ":" + (f.attack ?? f.mood)).join(" "), w.over ? (w.won !== null ? "WON" : "FELL") : ""].join(" | "); })()`);
  if (values.shots) {
    if (Number(values.after) > 0) await page.evaluate(`void levels.go(${Number(values.after)})`);
    for (const shot of JSON.parse(values.shots)) {
      await page.evaluate(`void levels.watch(${JSON.stringify(shot)})`);
      pictures.push([await page.evaluate("levels.go(0.05)"), JSON.stringify(shot.at)]);
    }
  } else {
    for (let left = Number(values.from); left > 0; left -= 10) await page.evaluate(`void levels.go(${Math.min(10, left)})`);
    for (let i = 0; i < Number(values.count); i++) {
      const picture = await page.evaluate(`levels.go(${i === 0 ? 0.2 : Number(values.every)}, ${values["every-frame"]})`);
      const text = await note();
      console.log(text);
      pictures.push([picture, text]);
      if (/WON|FELL/.test(text)) break;
    }
  }
  const row = Math.min(Number(values.row), pictures.length);
  // The pictures go over one by one: all at once would be more than one message holds.
  await page.evaluate(`(() => { const c = document.createElement("canvas"); c.width = ${wide * row}; c.height = ${high * Math.ceil(pictures.length / row)}; window.sheet = c; })()`);
  for (const [i, [picture, text]] of pictures.entries()) {
    await page.evaluate(`(async () => { const p = new Image(); p.src = ${JSON.stringify(picture)}; await p.decode(); const g = window.sheet.getContext("2d"), x = ${(i % row) * wide}, y = ${Math.floor(i / row) * high};
      g.drawImage(p, x, y, ${wide}, ${high}); g.font = "bold 14px sans-serif"; g.lineWidth = 3; g.strokeStyle = "#000"; g.fillStyle = "#fff"; g.strokeText(${JSON.stringify(text)}, x + 8, y + 20); g.fillText(${JSON.stringify(text)}, x + 8, y + 20); })()`);
  }
  writeFileSync(file, bytesOf(await page.evaluate(`window.sheet.toDataURL("image/jpeg", 0.88)`)));
} finally {
  await page?.close();
  await close();
}
