/**
 * Films a spell in the arena itself, with everything the player sees, and lays the pictures out as one sheet.
 *
 *   node scripts/arena-spells.mjs <out.jpg> <sight|embrace|angel|stand|blanket|collapse> [--view=player|side|front|above|close] [--from=0 --to=3] [--steps=12]
 *        [--across=4] [--width=480] [--who=intruder,intruder,teeth] [--away=6] [--fire] [--eye=x,y,z --at=x,y,z --fov=40]
 *
 * He stands at 0, 0 and looks along +z; the nightmares stand around x = 0, z = --away. Seconds count from the moment the card
 * is played. --fire lets him shoot meanwhile. One picture: --steps=1 --from=0.9 --width=1400. Errors of the page end the script.
 * It also prints the slowest and the mean time a picture took to prepare, in ms. Needs Chrome or Edge.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [out, spell], values } = parseArgs({
  allowPositionals: true,
  options: {
    view: { type: "string", default: "player" }, from: { type: "string", default: "0" }, to: { type: "string" }, steps: { type: "string", default: "12" },
    across: { type: "string", default: "4" }, width: { type: "string", default: "480" }, who: { type: "string", default: "intruder,intruder,teeth" },
    away: { type: "string", default: "6" }, fire: { type: "boolean", default: false }, eye: { type: "string" }, at: { type: "string" }, fov: { type: "string", default: "40" },
  },
});
if (!out || !["sight", "embrace", "angel", "stand", "blanket", "collapse"].includes(spell)) {
  console.error("Usage: node scripts/arena-spells.mjs <out.jpg> <sight|embrace|angel|stand|blanket|collapse> [options]; see the top of this file");
  process.exit(1);
}
const away = Number(values.away);
const VIEWS = {
  player: null,
  side: { eye: [9, 2.2, away], at: [0, 1.6, away], fov: 45 },
  front: { eye: [1.5, 2, away + 8], at: [0, 1.6, away], fov: 45 },
  above: { eye: [0, 11, away - 7], at: [0, 0, away], fov: 50 },
  close: { eye: [2.6, 1.8, away - 3], at: [0, 1.3, away], fov: 42 },
};
const list = (text) => text.split(",").map(Number);
const shot = values.eye ? { eye: list(values.eye), at: list(values.at ?? `0,1.2,${away}`), fov: Number(values.fov) } : VIEWS[values.view];
if (shot === undefined) throw new Error(`No view ${values.view}`);
const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/arena.html");
  for (let i = 0; !(await page.evaluate("Boolean(window.arena?.fight)")); i++) {
    if (i === 600) throw new Error("The arena did not open within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const { picture, ms } = await page.evaluate(`(async()=>{
    const A=window.arena,wanted=${JSON.stringify({ spell, shot, who: values.who.split(",").filter(Boolean), away, fire: values.fire, from: Number(values.from), to: values.to && Number(values.to), steps: Number(values.steps), across: Number(values.across), width: Number(values.width) })};
    A.begin(true);const f=A.fight;f.nextRise=1e9;f.hero.lucidity=3;A.look(0,.06);
    const health={intruder:40,teeth:10,phone:30,pursuer:200};
    wanted.who.forEach((kind,i)=>{const turn=i*2.4,r=i?1.5+i*.35:0,x=Math.sin(turn)*r,z=wanted.away+Math.cos(turn)*r;
      f.blocks.push({id:f.ids++,x,z,was:{x,z},heading:Math.PI,health:health[kind],mood:"chase",t:0,kx:0,kz:0,side:i%2?1:-1,struck:false,kind,slams:false,rests:0,way:0,pace:{ahead:0,left:0}})});
    const wide=wanted.width,high=Math.round(wide*9/16),n=wanted.steps,to=wanted.to??A.spells[wanted.spell].lasts;
    const sheet=document.createElement("canvas");sheet.width=wide*Math.min(n,wanted.across);sheet.height=high*Math.ceil(n/wanted.across);const g=sheet.getContext("2d");
    const canvas=document.querySelector("#arena canvas");
    const step=()=>A.frame(1/60);
    for(let i=0;i<10;i++)step();
    A.watch(wanted.shot);
    dispatchEvent(new KeyboardEvent("keydown",{code:{sight:"KeyQ",embrace:"KeyE",angel:"KeyF",stand:"KeyC",blanket:"KeyG",collapse:"KeyV"}[wanted.spell]}));
    let ms=[],t=0;for(let i=0;i<20&&!f[wanted.spell];i++)step();
    if(!f[wanted.spell])throw new Error("The card was not played: "+JSON.stringify(f.events));
    if(wanted.fire)A.held.add("Mouse0");
    for(let i=0;i<n;i++){const goal=wanted.from+(to-wanted.from)*(n>1?i/(n-1):0);
      while(t<goal-1e-6){const a=performance.now();step();ms.push(performance.now()-a);t+=1/60;f.hero.health=100}
      if(!ms.length)step();
      const s=Math.min(canvas.width/16,canvas.height/9),x=(i%wanted.across)*wide,y=Math.floor(i/wanted.across)*high;
      g.drawImage(canvas,(canvas.width-s*16)/2,(canvas.height-s*9)/2,s*16,s*9,x,y,wide,high);
      g.font="bold 15px sans-serif";g.fillStyle="#fff";g.fillText(t.toFixed(2)+" s",x+8,y+20)}
    return {picture:sheet.toDataURL("image/jpeg",.9),ms:{slowest:Math.max(...ms),mean:ms.reduce((a,b)=>a+b,0)/ms.length}}})()`);
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, bytesOf(picture));
  console.log(`${out}: preparing a picture took ${ms.mean.toFixed(1)} ms on average, ${ms.slowest.toFixed(1)} at most`);
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  await page?.close();
  await close();
}
