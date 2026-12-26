/**
 * Films midnight and the great clock in the arena itself, and lays the pictures out as one sheet.
 *
 *   node scripts/arena-midnight.mjs <out.jpg> scene [--from=0 --to=13.2] [--steps=16] [--across=4] [--width=480] [--view=side] [--eye=x,y,z --at=x,y,z --fov=40]
 *   node scripts/arena-midnight.mjs <out.jpg> hours [--hours=8,8.5,9,10.25,11.9] [--look=yaw,pitch]     what he sees in the waves, at these hours
 *   node scripts/arena-midnight.mjs <out.jpg> stroke --from=0 --to=2.5                                  the clock as it strikes nine
 *   node scripts/arena-midnight.mjs <out.jpg> boss --from=0 --to=8                                      the fight that follows, and how it looks behind it
 *   node scripts/arena-midnight.mjs <out.jpg> won --from=0 --to=5                                       after the Marionette has fallen
 *
 * `scene` uses the cameras of the scene unless a view or an eye is given; its seconds are those of MIDNIGHT in src/arena/waves.ts.
 * --page photographs the whole page instead, with titles and black bars: slower. One picture: --steps=1 --from=7.7 --width=1400.
 * --cuts lists where the camera jumps by more than 1.5 m or 12 degrees between two pictures. Errors of the page end the script. Needs Chrome or Edge.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/arena-page.mjs";

const { positionals: [out, what], values } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: "string", default: "0" }, to: { type: "string" }, steps: { type: "string", default: "16" }, across: { type: "string", default: "4" }, width: { type: "string", default: "480" },
    view: { type: "string" }, eye: { type: "string" }, at: { type: "string" }, fov: { type: "string", default: "45" }, hours: { type: "string", default: "8,8.5,9,9.75,10.25,11,11.5,11.9" }, look: { type: "string", default: "0,-0.06" },
    page: { type: "boolean", default: false }, cuts: { type: "boolean", default: false },
  },
});
const LASTS = { scene: 13.2, hours: 0, stroke: 2.5, boss: 8, won: 5 };
if (!out || !(what in LASTS)) {
  console.error("Usage: node scripts/arena-midnight.mjs <out.jpg> <scene|hours|stroke|boss|won> [options]; see the top of this file");
  process.exit(1);
}
const list = (text) => text.split(",").map(Number);
const VIEWS = { side: { eye: [16, 5, 2], at: [0, 4, 2], fov: 50 }, front: { eye: [0, 4, 16], at: [0, 4, 0], fov: 50 }, above: { eye: [0, 26, -6], at: [0, 0, 2], fov: 50 } };
const shot = values.eye ? { eye: list(values.eye), at: list(values.at ?? "0,3,1"), fov: Number(values.fov) } : values.view ? VIEWS[values.view] : null;
if (shot === undefined) throw new Error(`No view ${values.view}`);
const w = { what, shot, from: Number(values.from), to: Number(values.to ?? LASTS[what]), steps: what === "hours" ? list(values.hours).length : Number(values.steps), across: Number(values.across), width: Number(values.width), hours: list(values.hours), look: list(values.look) };
const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/arena.html");
  for (let i = 0; !(await page.evaluate("Boolean(window.arena?.fight)")); i++) {
    if (i === 600) throw new Error("The arena did not open within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  await page.evaluate(`(async()=>{
    const w=${JSON.stringify(w)},A=window.arena,rules=await import("/src/arena/fight.ts"),waves=await import("/src/arena/waves.ts");
    const canvas=document.querySelector("#arena canvas");
    window.requestAnimationFrame=()=>0;
    A.begin(w.what==="hours"||w.what==="stroke"||w.what==="scene"?"run":"midnight");let f=A.fight;
    let t=0;const ms=[],cuts=[];
    const step=()=>{const a=performance.now();A.frame(1/60);ms.push(performance.now()-a);t+=1/60;f.hero.health=Math.max(f.hero.health,60)};
    const setHour=(h)=>{const wave=Math.min(3,Math.floor(h-8)),n=waves.WAVES[wave].comes.length;Object.assign(f.run,{wave,phase:"fight",t:0,next:1e9,queue:waves.WAVES[wave].comes.slice(Math.round((h-8-wave)*n))});f.blocks.length=0};
    if(w.what==="hours"||w.what==="stroke"){A.look(...w.look);setHour(8);for(let i=0;i<30;i++)step()}
    if(w.what==="stroke"){Object.assign(f.run,{phase:"fight",t:0,next:0,queue:[]});f.blocks.length=0}
    if(w.what==="boss"||w.what==="won"){rules.skipMidnight(f);for(let i=0;i<5;i++)step()}
    if(w.what==="won"){f.blocks[0].health=0;rules.fell(f,f.blocks[0],false,"shot")}
    // The scene follows the last wave, as in play.
    if(w.what==="scene"){setHour(11.9);for(let i=0;i<90;i++)step();A.begin("midnight");f=A.fight}
    A.watch(w.shot);t=0;ms.length=0;
    let last=null;
    window.film={goto(i){
      if(w.what==="hours"){setHour(w.hours[i]);for(let n=0;n<90;n++)step()}
      const goal=w.what==="hours"?t:w.from+(w.to-w.from)*(w.steps>1?i/(w.steps-1):0);
      while(t<goal-1e-6){step();if(f.run?.phase==="midnight"){const s=A.shotAt(f.run.t,{eye:[0,1.6,-8],at:[0,1.6,-3],fov:58}),d=s.at.map((v,i)=>v-s.eye[i]),l=Math.hypot(...d),dir=d.map(v=>v/l);
        if(last){const m=Math.hypot(...s.eye.map((v,i)=>v-last.eye[i])),a=Math.acos(Math.min(1,dir.reduce((q,v,i)=>q+v*last.dir[i],0)))*57.3;if(m>1.5||a>12)cuts.push(t.toFixed(2)+" s: "+m.toFixed(1)+" m, "+a.toFixed(0)+" degrees")}last={eye:s.eye,dir}}}
      if(!ms.length)step();return (w.what==="hours"?w.hours[i]+" o'clock":w.what+" "+t.toFixed(2)+" s")},
      ms,cuts,canvas}})()`);
  const high = Math.round((w.width * 9) / 16);
  await page.evaluate(`(()=>{const s=film.sheet=document.createElement("canvas");s.width=${w.width * Math.min(w.steps, w.across)};s.height=${high * Math.ceil(w.steps / w.across)};film.g=s.getContext("2d")})()`);
  for (let i = 0; i < w.steps; i++) {
    const label = await page.evaluate(`film.goto(${i})`);
    const place = `const x=${(i % w.across) * w.width},y=${Math.floor(i / w.across) * high};`;
    const name = `film.g.font="bold 15px sans-serif";film.g.fillStyle="#fff";film.g.fillText(${JSON.stringify(label)},x+8,y+20)`;
    const draw = (c) => `const c=${c},s=Math.min(c.width/16,c.height/9);film.g.drawImage(c,(c.width-s*16)/2,(c.height-s*9)/2,s*16,s*9,x,y,${w.width},${high});${name}`;
    if (values.page) {
      const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
      await page.evaluate(`(async()=>{${place}const img=new Image();img.src="data:image/jpeg;base64,${data}";await img.decode();${draw("img")}})()`);
    } else await page.evaluate(`(()=>{${place}A=arena;A.frame(0);${draw("film.canvas")}})()`);
  }
  const { picture, ms, cuts } = await page.evaluate(`({picture:film.sheet.toDataURL("image/jpeg",.9),cuts:film.cuts,ms:{slowest:Math.max(...film.ms),mean:film.ms.reduce((a,b)=>a+b,0)/film.ms.length}})`);
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, bytesOf(picture));
  console.log(`${out}: preparing a picture took ${ms.mean.toFixed(1)} ms on average, ${ms.slowest.toFixed(1)} at most`);
  if (values.cuts) console.log(cuts.length ? `The camera jumps at ${cuts.join("; ")}` : "The camera never jumps");
  if (page.errors?.length) throw new Error(page.errors.join("\n"));
} finally {
  await page?.close();
  await close();
}
