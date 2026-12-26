/**
 * Films the Marionette in the arena itself, with everything the player sees, and lays the pictures out as one sheet.
 *
 *   node scripts/arena-boss.mjs <out.jpg> <sweep|drop|hand|strings|snare|whirl|rise|slump|snap|walk|idle|death> [--view=player|side|front|back|above|close]
 *        [--from=0 --to=3] [--steps=12] [--across=4] [--width=480] [--away=6] [--phase=0] [--fire] [--dodge=1.0:right] [--keys=KeyD]
 *        [--eye=x,y,z --at=x,y,z --fov=40]
 *
 * It stands at 0, 0 and he at z = -(--away), looking at it along +z. Seconds count from the moment the attack begins. `snap` is
 * the slump between two parts of the fight. --dodge presses Space at that second, with A or D held for left or right.
 * One picture: --steps=1 --from=0.9 --width=1400. Errors of the page end the script. It also prints how long a picture
 * took to prepare, in ms, and what he lost. Needs Chrome or Edge.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [out, act], values } = parseArgs({
  allowPositionals: true,
  options: {
    view: { type: "string", default: "player" }, from: { type: "string", default: "0" }, to: { type: "string" }, steps: { type: "string", default: "12" },
    across: { type: "string", default: "4" }, width: { type: "string", default: "480" }, away: { type: "string", default: "6" }, phase: { type: "string", default: "0" },
    fire: { type: "boolean", default: false }, dodge: { type: "string" }, keys: { type: "string", default: "" },
    eye: { type: "string" }, at: { type: "string" }, fov: { type: "string", default: "40" },
  },
});
const LASTS = { sweep: 2.1, drop: 3.2, hand: 2.5, strings: 3, snare: 2.4, whirl: 3.4, rise: 3, slump: 3, snap: 4.2, walk: 1.6, idle: 4, death: 3 };
if (!out || !(act in LASTS)) {
  console.error(`Usage: node scripts/arena-boss.mjs <out.jpg> <${Object.keys(LASTS).join("|")}> [options]; see the top of this file`);
  process.exit(1);
}
const VIEWS = {
  player: null,
  side: { eye: [8.5, 2.6, -2], at: [0, 2.4, -2], fov: 62 },
  front: { eye: [2.5, 2.2, -11], at: [0, 2.2, 0], fov: 42 },
  back: { eye: [-3, 2.6, 10], at: [0, 2.2, 0], fov: 42 },
  above: { eye: [0, 17, -7], at: [0, 0, -1.5], fov: 50 },
  close: { eye: [2.4, 3.2, -4.4], at: [0, 2.6, 0], fov: 45 },
};
const list = (text) => text.split(",").map(Number);
const shot = values.eye ? { eye: list(values.eye), at: list(values.at ?? "0,2.2,0"), fov: Number(values.fov) } : VIEWS[values.view];
if (shot === undefined) throw new Error(`No view ${values.view}`);
const [dodgeAt, dodgeTo] = (values.dodge ?? "").split(":");
const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/arena.html");
  for (let i = 0; !(await page.evaluate("Boolean(window.arena?.fight)")); i++) {
    if (i === 600) throw new Error("The arena did not open within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const { picture, ms, lost } = await page.evaluate(`(async()=>{
    const rules=await import("/src/arena/marionette.ts");
    const A=window.arena,w=${JSON.stringify({ act, shot, away: Number(values.away), phase: Number(values.phase), fire: values.fire, dodge: dodgeAt ? Number(dodgeAt) : null, side: dodgeTo ?? "", keys: values.keys.split(",").filter(Boolean), from: Number(values.from), to: Number(values.to ?? LASTS[act]), steps: Number(values.steps), across: Number(values.across), width: Number(values.width) })};
    A.begin("marionette");const f=A.fight,b=f.blocks[0];A.watch(w.shot);
    const put=(more)=>Object.assign(b,{x:0,z:0,was:{x:0,z:0},heading:Math.PI,attack:null,at:0,t:0,...more});
    Object.assign(f.hero,{x:0,z:-w.away,was:{x:0,z:-w.away}});A.look(0,-.06);
    f.boss.phase=w.phase;
    const step=()=>A.frame(1/60);
    if(w.act==="rise")put({mood:"rise"});else{put({mood:"chase",t:-99});for(let i=0;i<20;i++){put({mood:"chase",t:-99});step()}}
    f.hero.health=100;
    const ACT={sweep:1,drop:1,hand:1,strings:1,snare:1,whirl:1};
    if(ACT[w.act])rules.attack(f,b,w.act);
    if(w.act==="slump")rules.slump(f,b,3);
    if(w.act==="snap"){b.health=1800*.69;f.boss.phase=0}
    if(w.act==="walk")put({mood:"chase",t:-99,z:7,was:{x:0,z:7}});
    if(w.act==="death"){b.health=1;const m=await import("/src/arena/fight.ts");b.health=0;m.fell(f,b,false,"shot")}
    const wide=w.width,high=Math.round(wide*9/16),n=w.steps;
    const sheet=document.createElement("canvas");sheet.width=wide*Math.min(n,w.across);sheet.height=high*Math.ceil(n/w.across);const g=sheet.getContext("2d");
    const canvas=document.querySelector("#arena canvas");
    for(const k of w.keys)A.held.add(k);if(w.fire)A.held.add("Mouse0");
    let ms=[],t=0,least=100;
    for(let i=0;i<n;i++){const goal=w.from+(w.to-w.from)*(n>1?i/(n-1):0);
      while(t<goal-1e-6){
        if(w.dodge!==null&&t<w.dodge&&t+1/60>=w.dodge){const k={left:"KeyA",right:"KeyD"}[w.side];if(k)A.held.add(k);dispatchEvent(new KeyboardEvent("keydown",{code:"Space"}))}
        if(w.act==="idle")Object.assign(b,{mood:"chase",t:-99,x:0,z:0});
        const a=performance.now();A.frame(1/60);ms.push(performance.now()-a);t+=1/60;least=Math.min(least,f.hero.health);if(f.hero.health<30)f.hero.health=30}
      if(!ms.length)A.frame(1/60);
      const s=Math.min(canvas.width/16,canvas.height/9),x=(i%w.across)*wide,y=Math.floor(i/w.across)*high;
      g.drawImage(canvas,(canvas.width-s*16)/2,(canvas.height-s*9)/2,s*16,s*9,x,y,wide,high);
      g.font="bold 15px sans-serif";g.fillStyle="#fff";g.fillText(w.act+" "+t.toFixed(2)+" s  "+Math.round(f.hero.health),x+8,y+20)}
    return {picture:sheet.toDataURL("image/jpeg",.9),lost:100-least,ms:ms.length?{slowest:Math.max(...ms),mean:ms.reduce((a,b)=>a+b,0)/ms.length}:{slowest:0,mean:0}}})()`);
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, bytesOf(picture));
  console.log(`${out}: preparing a picture took ${ms.mean.toFixed(1)} ms on average, ${ms.slowest.toFixed(1)} at most; he lost ${lost}`);
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  await page?.close();
  await close();
}
