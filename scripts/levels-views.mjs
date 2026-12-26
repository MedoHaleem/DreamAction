/**
 * Photographs a nightmare of the levels, for measuring and for looking at.
 *
 *   node scripts/levels-views.mjs <folder> <who> flat [--views=front,side,back,top,three-quarter] [--act=<act> --t=<s>]
 *        Straight on, without perspective, on plain green: for compare-views.py. Without --act, the shape as modelled.
 *        In the side view the front points left; in the top view it points down.
 *   node scripts/levels-views.mjs <folder> <who> sheet [--acts=idle,glide] [--turn=0.6] [--steps=8] [--led=<act>] [--zoom=1] [--aim=0.48]
 *        One row per act, evenly spread over its time, as painted in the arena. --turn 0 sees its front, 1.57 its left
 *        side, 3.14 its back. --phase 1 or 2 shows how worn a boss is, where its body reads `moment.phase`. --led leads over from another act, --aim is the height looked at as a share of its own (0.8 for a face), and --t0 and --t1 choose a stretch of seconds.
 *   node scripts/levels-views.mjs <folder> <who> check
 *        Size in cm, triangles, and the lowest point of every act: below 0 it goes through the floor.
 *
 * Every mode prints the check. Pictures carry the act and the second. Needs Chrome or Edge and takes some ten seconds.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [folder, who, mode], values } = parseArgs({
  allowPositionals: true,
  options: {
    views: { type: "string", default: "front,side,back,top,three-quarter" }, act: { type: "string", default: "" }, t: { type: "string", default: "0" },
    acts: { type: "string" }, turn: { type: "string", default: "0.6" }, lift: { type: "string", default: "0.12" }, steps: { type: "string", default: "8" },
    led: { type: "string", default: "" }, zoom: { type: "string", default: "1" }, aim: { type: "string", default: "0.48" }, phase: { type: "string", default: "0" }, t0: { type: "string" }, t1: { type: "string" },
  },
});
if (!folder || !who || !["flat", "sheet", "check"].includes(mode)) {
  console.error("Usage: node scripts/levels-views.mjs <folder> <who> flat|sheet|check [options]; see the top of this file");
  process.exit(1);
}
mkdirSync(folder, { recursive: true });
const { open, close } = await servePages();
let page;
try {
  page = await open(`scripts/levels-workshop.html?who=${who}`);
  const call = (name, ...args) => page.evaluate(`window.workshop.${name}(${args.map((a) => JSON.stringify(a)).join(",")})`);
  for (let i = 0; !(await page.evaluate("Boolean(window.workshop && window.workshop.ready)")); i++) {
    if (i === 600) throw new Error("The workshop did not open within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const acts = await call("acts", who);
  if (!acts) throw new Error(`No creature called ${who}`);
  if (mode === "flat") {
    for (const view of values.views.split(",")) {
      const { picture } = await call("flat", who, view, values.act, Number(values.t), 1200);
      writeFileSync(path.join(folder, `${view}.png`), bytesOf(picture));
    }
  }
  if (mode === "sheet") {
    const steps = Number(values.steps);
    for (const act of values.acts ? values.acts.split(",") : Object.keys(acts)) {
      if (!acts[act]) throw new Error(`${who} has no act ${act}; it has ${Object.keys(acts)}`);
      const { seconds, loops } = acts[act];
      const [from, to] = [Number(values.t0 ?? 0), Number(values.t1 ?? (loops ? seconds * (1 - 1 / steps) : seconds))];
      const options = { turn: Number(values.turn), lift: Number(values.lift), zoom: Number(values.zoom), aim: Number(values.aim), led: values.led, phase: Number(values.phase) };
      const picture = await page.evaluate(`(async()=>{
        const [n,wide]=[${steps},360],row=Math.min(n,4),c=document.createElement("canvas");c.width=wide*row;c.height=wide*Math.ceil(n/row);const g=c.getContext("2d");
        for(let i=0;i<n;i++){const t=${from}+(${to}-${from})*i/Math.max(1,n-1);const p=new Image();p.src=window.workshop.paint(${JSON.stringify(who)},${JSON.stringify(act)},t,{...${JSON.stringify(options)},width:wide*2,height:wide*2});await p.decode();
          const [x,y]=[(i%row)*wide,Math.floor(i/row)*wide];g.drawImage(p,x,y,wide,wide);g.font="bold 18px sans-serif";g.fillStyle="#fff";g.fillText(${JSON.stringify(act)}+" "+t.toFixed(2)+" s",x+8,y+22);}
        return c.toDataURL("image/png")})()`);
      writeFileSync(path.join(folder, `${act}.png`), bytesOf(picture));
    }
  }
  console.log(JSON.stringify(await call("check", who), null, 1));
} finally {
  await page?.close();
  await close();
}
