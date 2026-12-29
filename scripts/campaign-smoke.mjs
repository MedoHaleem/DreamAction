/**
 * Plays the campaign in a hidden browser: the prologue, the first neighbour's talk and dream, the waking in town;
 * then, from a save with eight nights won, the last dream and the ending. It stops at the first thing that is wrong.
 *
 *   node scripts/campaign-smoke.mjs            All of it, in about a minute.
 *   node scripts/campaign-smoke.mjs --levels   Only the level page, as if the town had just sent him there.
 *
 * In the first dream he comes to the second part, and the page is loaded again there: it must go on with the same cards.
 * In a dream the machine plays the last part and beats the boss by the game's own rules; the parts before are left out.
 * Needs Chrome or Edge.
 */
import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import { servePages } from "./lib/arena-page.mjs";

const { values: { levels: levelsOnly } } = parseArgs({ options: { levels: { type: "boolean", default: false } } });
const [TOWN, LEVELS] = ["scripts/campaign.html", "scripts/levels.html"];
const began = Date.now();
const say = (text) => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(3)} s  ${text}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const { open, close } = await servePages();
let page;
try {
  page = await open(levelsOnly ? `${LEVELS}?level=train` : TOWN);
  const { evaluate } = page;
  /** Asks again until the page answers something; a page that is just being left answers nothing. */
  const until = async (expression, what, seconds = 60) => {
    for (const end = Date.now() + seconds * 1000; ; await sleep(50)) {
      const answer = await evaluate(expression);
      if (answer) return answer;
      if (Date.now() > end) throw new Error(`Waited ${seconds} s for ${what}`);
    }
  };
  const click = async (selector, what = selector) => {
    const there = `document.querySelector(${JSON.stringify(selector)})`;
    await until(`Boolean(${there} && !${there}.disabled && !${there}.closest("[hidden]"))`, what);
    await evaluate(`void ${there}.click()`);
  };
  const isAt = (file) => `location.pathname.endsWith(${JSON.stringify(file)}) && document.readyState === "complete"`;
  /** The save, read by the game's own code. */
  const journey = () => evaluate(`import("/src/game/campaign/journey.ts").then((j) => j.loadJourney(localStorage))`);
  const opened = (address) => evaluate(`void location.assign(${JSON.stringify(`/${address}`)})`);

  // ---------- In town ----------

  /** Reads a conversation to its end, or until it leads away, and answers with its lines. */
  const listen = async (what, choose = (ids) => ids[0]) => {
    const heard = [];
    await until(`Boolean(document.querySelector(".talk:not([hidden])"))`, what);
    for (const end = Date.now() + 30_000; ; ) {
      const now = await evaluate(`(() => { const talk = document.querySelector(".talk:not([hidden])"); return talk && {
        line: talk.querySelector(".talk__spoken").textContent, ids: [...talk.querySelectorAll("[data-option-id]:not(:disabled)")].map((one) => one.dataset.optionId) }; })()`);
      if (!now) return heard;
      if (now.line !== heard.at(-1)) heard.push(now.line);
      await evaluate(`void document.querySelector(${JSON.stringify(now.ids.length ? `.talk [data-option-id="${choose(now.ids)}"]` : '.talk [data-action="next"]')})?.click()`);
      if (Date.now() > end) throw new Error(`Half a minute was not enough for ${what}; the last line was: ${now.line}`);
    }
  };
  /** Finds somebody in the notebook, hears them out, asks for the dream and enters it with this memory. */
  const askFor = async (level, gift) => {
    await click('[data-action="notebook"]', "the notebook");
    await click(`[data-level="${level}"] [data-action="talk"]`, `the dreamer of ${level} in the notebook`);
    const asked = new Set();
    const heard = await listen(`the talk before ${level}`, (ids) => {
      const next = [gift, "look", "dream", ...ids].find((id) => ids.includes(id) && !asked.has(id));
      assert(next, `only ${ids.join(", ")} are offered before ${level}`);
      asked.add(next);
      return next;
    });
    assert(asked.has("dream") && asked.has(gift), `the dream was told and ${gift} lent before ${level}`);
    return heard;
  };

  // ---------- Asleep ----------

  /** The level page as the town has opened it: who dreams, what he carries, and no way out but back to town. */
  const dream = async (level, gift, reloads = false) => {
    await until(`${isAt("levels.html")} && Boolean(window.levels && window.levels.ready)`, `the level ${level}`, 90);
    const { inside, nights } = await journey();
    assert.deepEqual([inside, nights[level].gift], [level, gift], "the save says where he is, and with what");
    const look = () => evaluate(`(() => {
      // Whatever is folded away in a panel still has a size, but nobody sees it.
      const seen = (one) => one.checkVisibility();
      const root = document.querySelector("#level"), part = (name) => root.querySelector('[data-part="' + name + '"]');
      return {
        heading: root.querySelector("h1").textContent, memory: part("memory")?.textContent, parts: seen(part("parts")),
        buttons: [...part("veil").querySelectorAll("button:not([data-part=sound], [data-pick])")].filter(seen).map((one) => one.textContent), links: [...part("veil").querySelectorAll("a")].filter(seen).map((one) => one.getAttribute("href") + ": " + one.textContent),
        upgrades: [...levels.w.upgrades], shown: [...root.querySelectorAll("[data-weapon][data-upgraded], [data-card][data-upgraded]")].map((one) => one.dataset.weapon ?? one.dataset.card),
      };
    })()`);
    const before = await look();
    assert(/dream$/.test(before.heading) && before.memory, `the veil says whose dream it is: ${JSON.stringify(before)}`);
    assert.deepEqual([before.parts, before.buttons, before.links], [false, ["Begin"], ["campaign.html: Wake Up & Leave Dream"]]);
    assert.deepEqual([before.upgrades, before.shown], [[gift], [gift]], "the memory is his from the first picture on");
    say(`${before.heading}. ${before.memory}`);
    const hand = () => evaluate(`({ held: [...levels.w.hand], shown: [...document.querySelectorAll(".cards [data-card]")].map((one) => one.dataset.card), picks: [...document.querySelectorAll('.deck:not([hidden]) [data-pick][aria-pressed="true"]')].filter((one) => one.getClientRects().length > 0).map((one) => one.dataset.pick) })`);
    const holds = async (held, what) => assert.deepEqual(await hand(), { held, shown: held, picks: held }, what);
    await holds(["sight", "embrace", "angel", "stand", "blanket", "collapse"], "a dream begins with the first six cards");
    if (reloads) await click('[data-part="deck"] [data-pick="moon"]', "Moonstep on the veil");
    const swapped = ["sight", "embrace", "angel", "moon", "blanket", "collapse"];
    if (reloads) await holds(swapped, "a card is swapped before the dream begins");
    await click('[data-part="go-on"]');
    await evaluate("void levels.pause()");
    assert.deepEqual((await look()).links, ["campaign.html: Wake Up & Leave Dream"]);

    if (reloads) {
      await click('[data-part="go-on"]');
      // The first part is taken for done, and he for somebody who has walked to the second.
      await evaluate(`import("/src/levels/world.ts").then(({ pathAt }) => {
        const { w } = levels, { x, y, z } = pathAt(w.level, w.level.parts[1].at + 0.5);
        levels.film(320, 180);
        for (const { part, id } of w.level.beats) if (part === 0) Object.assign(w.beats[id], { begun: 0, done: 0, queue: [] });
        w.foes.length = 0;
        Object.assign(w.hero, { x, y, z });
        Object.assign(w, { s: w.level.parts[1].at + 0.5 });
        levels.go(0.1);
      })`);
      await holds(swapped, "the cards are his to change with every awakening");
      await click('[data-upgrade="deck"] [data-pick="musicbox"]', "Music Box beside the awakenings");
      swapped[5] = "musicbox";
      const { reached } = (await journey()).nights[level];
      assert.deepEqual(reached?.hand, swapped, "the hand is kept with the part");
      assert.deepEqual([reached?.part, reached?.upgrades, reached?.choices?.length], [1, [gift], 3], "the second part is kept, with the cards on the table");
      await evaluate("void (window.levels = null, location.reload())");
      await until(`${isAt("levels.html")} && Boolean(window.levels && window.levels.ready)`, "the level again", 90);
      const again = await look();
      assert.deepEqual([again.buttons, again.upgrades], [["Continue Dream", "Start a New Dream"], [gift]]);
      await holds(swapped, "and is his again");
      await click('[data-part="go-on"]');
      await click(`[data-upgrade-id="${reached.choices[1]}"]`, "the cards that were on the table");
      await until("levels.w.time > 0", "the dream to go on");
      const now = (await journey()).nights[level];
      assert.deepEqual([now.tries, now.reached.part, now.reached.upgrades, now.reached.choices], [1, 1, [gift, reached.choices[1]], undefined], "the card is kept, and going on is no new try");
      say("Loaded again in part 2, with the same three cards");
    }

    await evaluate(`(() => { levels.film(320, 180); levels.auto("good"); levels.begin(levels.w.level.parts.length - 1); })()`);
    assert.deepEqual((await look()).upgrades, [gift], "a part begins with the memory too");
    // One fall on purpose: the machine may not have one of its own.
    await evaluate(`(() => { levels.grantUpgrade("toy"); levels.w.hero.health = 0; levels.go(0.1); })()`);
    const fallen = await look();
    assert(fallen.heading.startsWith("Fallen in"), fallen.heading);
    assert.deepEqual([fallen.buttons.length, fallen.links], [1, ["campaign.html: Wake Up & Leave Dream"]], "after a fall he can try again or leave");
    await evaluate("levels.begin()");
    assert.deepEqual((await look()).upgrades.sort(), [gift, "toy"].sort(), "a retry keeps the memory and what else he had");
    let [played, falls] = [0, 0];
    for (; ; played += 10) {
      const { over, won } = await evaluate("(() => { levels.go(10); return { over: levels.w.over, won: levels.w.won !== null }; })()");
      if (won && over) break;
      if (!over) {
        assert(played < 900, "the machine wins the last part within a quarter of an hour of play");
        continue;
      }
      assert(++falls < 8, "the machine wins the last part within eight tries");
      await evaluate("levels.begin()");
    }
    const after = await journey();
    assert.deepEqual([after.inside, after.nights[level].status, after.nights[level].reached, after.waking], [null, "won", undefined, { level, how: "won", news: true }], "the win is kept at once, and the dream is over");
    const end = await look();
    assert.deepEqual([end.buttons, end.links], [[], ["campaign.html: Wake Up"]]);
    say(`${end.heading}, after ${played + 10} s of play and ${falls} falls of its own`);
  };
  const wakeUp = async () => {
    await click('[data-part="next"]', "Wake Up");
    await until(`${isAt("campaign.html")} && Boolean(document.querySelector("#town"))`, "the town");
  };
  const isWonInTown = async (count) => assert.match(await evaluate(`document.querySelector(".town__progress").textContent`), new RegExp(`\\b${count}/9\\b`));
  /** Eight nights won, one to go. With `inside` the town has already sent him into it. */
  const eightWon = (inside) => evaluate(`Promise.all([import("/src/game/campaign/journey.ts"), import("/src/game/campaign/nights.ts")]).then(([j, { NIGHTS }]) => {
    let now = NIGHTS.slice(0, -1).reduce((all, { level, gifts }) => j.told(j.woke(j.entered(all, level, gifts[0]), level, "won")), j.prologueSeen(j.restart()));
    now = j.actSeen(now);
    j.saveJourney(localStorage, ${inside} ? j.entered(now, NIGHTS.at(-1).level, NIGHTS.at(-1).gifts[0]) : now);
  })`);

  if (levelsOnly) {
    await until(`${isAt("levels.html")} && Boolean(window.levels && window.levels.ready)`, "the level by itself", 90);
    assert(await evaluate(`!document.querySelector('[data-panel="sections"]').hidden && document.querySelector('[data-part="parts"]').childElementCount > 0 && !document.querySelector('[data-part="memory"]')`), "without the campaign the page is as it was");
    await evaluate(`import("/src/game/campaign/journey.ts").then((j) => j.saveJourney(localStorage, j.entered(j.restart(), "train", "lamplighter")))`);
    await opened(`${LEVELS}?level=train&campaign=1`);
    await until(`location.search.includes("campaign")`, "the dream");
    await dream("train", "lamplighter", true);
    await eightWon(true);
    await opened(`${LEVELS}?level=shuttered&campaign=1`);
    await until(`location.search.includes("shuttered")`, "the last dream");
    await dream("shuttered", "lamplighter");
  } else {
    const prologue = await listen("the prologue");
    assert((await journey()).prologueSeen, "the prologue is played once");
    say(`The prologue, ${prologue.length} lines`);
    const talk = await askFor("train", "lamplighter");
    say(`The talk with Sayed, ${talk.length} lines`);
    await dream("train", "lamplighter", true);
    await wakeUp();
    const waking = await listen("the waking");
    await isWonInTown(1);
    assert.equal(await evaluate(`document.querySelector("#town").dataset.view`), "street", "he wakes in the town itself");
    assert.equal((await journey()).waking, null, "the waking is told once");
    say(`Awake beside Sayed, ${waking.length} lines, 1/9`);

    await eightWon(false);
    await evaluate("void location.reload()");
    await sleep(500);
    await until(`${isAt("campaign.html")} && document.querySelector(".town__progress")?.textContent.includes("8/9")`, "the town with eight nights won");
    await askFor("shuttered", "lamplighter");
    await dream("shuttered", "lamplighter");
    await wakeUp();
    // The ending follows in the same breath, so both may be heard as one.
    const heard = await listen("the last waking");
    if (!(await journey()).endingSeen) heard.push(...(await listen("the ending")));
    const last = await evaluate(`import("/src/game/campaign/night-stories.ts").then(({ SCENES }) => SCENES.ending.at(-1).text)`);
    assert(heard.at(-1).endsWith(last), `the ending is read to its last line, not to: ${heard.at(-1)}`);
    assert((await journey()).endingSeen, "the ending is played once");
    await isWonInTown(9);
    say(`The last waking and the ending, ${heard.length} lines, 9/9`);
  }
  console.log("The campaign holds together.");
} finally {
  await page?.close();
  await close();
}
