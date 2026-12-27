import * as THREE from "three";
import { WATCH, WATCH_BOSS, WATCH_HERO } from "../../src/levels/meets/nightwatch";
import type { CameraShot } from "../../src/ui/campaign/town/motion";
import { createView, type TownView } from "../../src/ui/campaign/town/view";
import { createBoxes } from "../arena/boxes";
import { createHerd } from "../arena/creatures/herd";
import { Rig, strike } from "../arena/creatures/rig";
import { createGunman } from "../arena/gunman";
import { createQuarksStage } from "../arena/vfx/pool";
import { ease } from "./creatures/motion";
import { creature as nightwatch } from "./creatures/nightwatch";
import { createNightwatchMeet } from "./meets/nightwatch";
import { createNightwatchCutsceneVfx } from "./meets/nightwatch-vfx";
import { createTitle } from "./meets/title";
import { bakeField, mixMood, raise, readyMood, setField, setMood, setSky, takeMood } from "./mood";
import { makeCutsceneHero } from "./nightwatch-arena-preview";
import { buildSanctum, createSanctumRuntime } from "./places/nightwatch-arena";
import { SANCTUM_MOOD } from "./places/nightwatch-arena-kit";
import { createThing, type Kit, quickOf } from "./things";

/**
 * Interactive & deterministic-filming DreamAction Stage 3 Boss Intro Cutscene player ("The Night Watch").
 *
 * Mounts:
 *   - Stage 3 Sanctum Arena (`buildSanctum` + `createSanctumRuntime`)
 *   - Banisher (`createGunman`) acted by `plan.stare`
 *   - The Night Watch (`nightwatch` playing 15.60 s `nightwatch-wakes`)
 *   - `QuarksStage` (`view.vfx`) + `createNightwatchCutsceneVfx` (`<= 10` GPU batches)
 *   - DreamAction 2.39:1 letterbox bars, flashes, blacks, and Cinzel `"THE NIGHT WATCH"` title (`createTitle`)
 *   - Synchronized score `scripts/arena/sound/effects/meet-nightwatch.mp3`
 *
 * Query params:
 *   - `?film=1`: hides UI bar and switches to deterministic headless frame stepping via `window.cutscene`.
 */

/** Exact gameplay follow camera matching DreamAction's `behind(hero, hero.heading, -0.06)` contract. */
function followCamera(): CameraShot {
  const { x, y, z, heading } = WATCH_HERO;
  const pitch = -0.06;
  const fx = Math.sin(heading) * Math.cos(pitch);
  const fy = -Math.sin(pitch);
  const fz = Math.cos(heading) * Math.cos(pitch);
  const eye: [number, number, number] = [
    x - Math.cos(heading) * 0.62 - fx * 3.1,
    y + 1.62 - fy * 3.1,
    z + Math.sin(heading) * 0.62 - fz * 3.1,
  ];
  return { eye, at: [eye[0] + fx * 5, eye[1] + fy * 5, eye[2] + fz * 5], fov: 60 };
}

/** Bone-tracked piercing crimson eye-ember pinpoint halos rendered in `view.vfx` (zero desaturation/stroke washout!). */
function createBossEyeEmbers(view: TownView): { update(left: THREE.Vector3, right: THREE.Vector3, power: number): void } {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setDrawRange(0, 6);
  const centres = new Float32Array(2 * 4);
  const attr = new THREE.InstancedBufferAttribute(centres, 4);
  attr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("centre", attr);
  geometry.instanceCount = 2;

  const uPower = { value: 0.0 };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...view.shared, uPower },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
precision highp float;
in vec3 position;
in vec4 centre;
uniform mat4 uVP;
uniform vec3 uEye,uRight,uUp;
uniform float uPower;
out vec2 vQ;
void main(){
  vec3 at=centre.xyz;
  vec3 to=uEye-at;
  float gap=max(length(to),.01);
  float rad=centre.w*(.85+.25*uPower);
  vQ=position.xy;
  // Pull slightly forward along view ray so recessed eye-socket brow never clips the crimson gleam!
  vec3 p=at+(to/gap)*.12+(uRight*position.x+uUp*position.y)*rad;
  gl_Position=uVP*vec4(p,1.);
}`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec2 vQ;
uniform float uPower;
layout(location=0) out vec4 o0;
void main(){
  if(uPower<=.01)discard;
  // Piercing ruby-crimson eye-slit pinpoint + fiery red iris glow (pure deep crimson -> vivid red through GRADE!)
  vec2 q=vec2(vQ.x*.82,vQ.y*1.38);
  float r2=dot(q,q);
  if(r2>=1.)discard;
  float core=exp(-r2*14.0);
  float halo=exp(-r2*3.4)*(1.-sqrt(r2));
  vec3 col=mix(vec3(1.75,.025,.010),vec3(2.10,.14,.025),core);
  float a=(core*1.25+halo*.88)*uPower;
  if(a<.005)discard;
  o0=vec4(col*a,1.);
}`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 100;
  view.vfx.add(mesh);

  return {
    update(left, right, power) {
      uPower.value = power;
      mesh.visible = power > 0.01;
      centres[0] = left.x;
      centres[1] = left.y;
      centres[2] = left.z;
      centres[3] = 0.072;
      centres[4] = right.x;
      centres[5] = right.y;
      centres[6] = right.z;
      centres[7] = 0.072;
      attr.needsUpdate = true;
    },
  };
}

/**
 * Pure ruby-crimson concentric arcane ground rings tightly encircling the boss's boots (`r = 1.38, 2.22, 3.08 m`)
 * in `view.vfx` so glowing red warning circles stay vividly visible right around the feet across 9.55s–13.45s!
 */
function createPlinthCrimsonRings(view: TownView): { update(t: number, power: number): void } {
  const y = 0.022;
  const half = 4.2;
  const cx = WATCH_BOSS.x;
  const cz = WATCH_BOSS.z;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        cx - half, y, cz - half,
        cx + half, y, cz - half,
        cx + half, y, cz + half,
        cx - half, y, cz - half,
        cx + half, y, cz + half,
        cx - half, y, cz + half,
      ],
      3,
    ),
  );
  const uClock = { value: 0 };
  const uPower = { value: 0 };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...view.shared, uClock, uPower },
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: "precision highp float;in vec3 position;uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}",
    fragmentShader: /* glsl */ `
precision highp float;
in vec3 vP;
uniform float uClock,uPower;
layout(location=0) out vec4 o0;
void main(){
  if(uPower<=.01)discard;
  vec2 rel=vP.xz-vec2(${WATCH_BOSS.x.toFixed(1)},${WATCH_BOSS.z.toFixed(1)});
  float r=length(rel);
  if(r>4.15)discard;
  float ang=atan(rel.y,rel.x);
  float w=.045*sin(ang*3.+uClock*1.1)+.025*cos(ang*6.-uClock*.7);
  // Three razor-crisp concentric ruby-crimson rings tightly ringing the boss's boots & plinth bezel!
  float r1=exp(-pow((r-1.38+w)/.052,2.));
  float r2=exp(-pow((r-2.22-w*.9)/.062,2.));
  float r3=exp(-pow((r-3.06+w*.8)/.072,2.));
  float core=exp(-pow((r-1.38+w)/.018,2.))+exp(-pow((r-2.22-w*.9)/.022,2.))+exp(-pow((r-3.06+w*.8)/.024,2.));
  float shimmer=.75+.25*sin(ang*5.-uClock*2.2+r*3.0);
  float mask=(r1+r2+r3)*shimmer;
  vec3 col=(vec3(1.55,.035,.012)*mask+vec3(1.85,.12,.025)*core*.55)*uPower;
  if(col.r<.01)discard;
  o0=vec4(col,1.);
}`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 25;
  view.vfx.add(mesh);

  return {
    update(t, power) {
      uClock.value = t;
      uPower.value = power;
      mesh.visible = power > 0.01;
    },
  };
}

export async function openNightwatchCutscene(root: HTMLElement): Promise<void> {
  const params = new URLSearchParams(location.search);
  const filmMode = params.get("film") === "1";

  const view = await createView();
  if (!view) throw new Error("This browser has no WebGL 2");
  readyMood(view);

  const built = buildSanctum();
  const boxes = createBoxes(view);
  const quick = quickOf(boxes);
  const vfxStage = createQuarksStage(view.vfx);
  const cutsceneVfx = createNightwatchCutsceneVfx(vfxStage);

  const onPageHide = (event: PageTransitionEvent): void => {
    if (event.persisted) return;
    window.removeEventListener("pagehide", onPageHide);
    cutsceneVfx.clear();
    vfxStage.dispose();
  };
  window.addEventListener("pagehide", onPageHide);

  // Static arena mesh + lightmap + swirling Starry Night sky & full moon
  view.elsewhere({ mesh: built.mesh, lamps: [], walls: [], river: false })(true);
  setField(view, bakeField(built.lamps, [], built.bounds, built.storeys));
  setMood(view, SANCTUM_MOOD);
  setSky(view, SANCTUM_MOOD.sky);

  let activeMood = SANCTUM_MOOD;
  const kit: Kit = {
    view,
    level: {} as Kit["level"],
    root,
    thing: (mesh, most) => createThing(view, mesh, most),
    quick,
    vfx: vfxStage,
    burst: () => {},
    sound: () => {},
    shake: () => {},
    mood(towards, k) {
      activeMood = k <= 0.001 ? SANCTUM_MOOD : mixMood(SANCTUM_MOOD, towards, Math.min(1, Math.max(0, k)));
      setMood(view, activeMood);
    },
  };

  const runtime = createSanctumRuntime(kit, built);
  const eyeEmbers = createBossEyeEmbers(view);
  const plinthRings = createPlinthCrimsonRings(view);
  const eyeRig = new Rig(nightwatch.bones);
  const bossWorldMat = new THREE.Matrix4().makeRotationY(WATCH_BOSS.heading).setPosition(WATCH_BOSS.x, WATCH_BOSS.y, WATCH_BOSS.z);
  const eyeL = new THREE.Vector3();
  const eyeR = new THREE.Vector3();
  const him = await raise(view, () => createGunman(view));
  const bossHerd = createHerd(view, nightwatch, 1);

  const meetDef = createNightwatchMeet({ runtime, vfx: cutsceneVfx });
  const meetShow = meetDef.create(kit);
  const title = createTitle(root, meetDef.plan.title, WATCH.ends, meetDef.plan.curtain);

  takeMood(view);
  await view.warmUp();
  // Ensure Cinzel webfont finishes loading before filming frames!
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
  }
  root.prepend(view.canvas);

  const hero = makeCutsceneHero();
  const follow = followCamera();

  // Audio score synced to timeline in interactive browser mode
  const audio = new Audio("./arena/sound/effects/meet-nightwatch.mp3");
  audio.preload = "auto";

  const controls = root.querySelector<HTMLElement>("#controls")!;
  const playBtn = root.querySelector<HTMLButtonElement>("#play")!;
  const restartBtn = root.querySelector<HTMLButtonElement>("#restart")!;
  const muteBtn = root.querySelector<HTMLButtonElement>("#mute")!;
  const scrub = root.querySelector<HTMLInputElement>("#scrub")!;
  const statusEl = root.querySelector<HTMLElement>("#status")!;
  if (filmMode) controls.classList.add("hidden");

  let t = 0;
  let paused = filmMode;
  let muted = false;
  let lastShot: CameraShot = follow;

  const renderFrame = (dt: number): CameraShot => {
    const shot = meetDef.plan.shot(t, follow);
    lastShot = shot;

    boxes.clear();
    bossHerd.clear();
    view.feet.forEach((f) => f.set(0, 0, 0, 0));

    // Update Banisher acting via `plan.stare`
    him.made.setVisible(true);
    him.y = WATCH_HERO.y;
    const stare = meetDef.plan.stare(t, { x: WATCH_HERO.x, y: WATCH_HERO.y, z: WATCH_HERO.z, yaw: WATCH_HERO.heading }, t);
    him.made.show(hero, { x: WATCH_HERO.x, z: WATCH_HERO.z }, 0, t, Math.max(dt, 1 / 60), stare);

    // Update Night Watch procedural awakening act (`nightwatch-wakes`) + EXACT bone-tracked crimson eye pinpoints (`eyeRig.point` subtracts JOINTS.head!)
    const bossMoment = { act: "nightwatch-wakes", t: Math.min(WATCH.ends, t), time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 } };
    bossHerd.add({ x: WATCH_BOSS.x, y: WATCH_BOSS.y, z: WATCH_BOSS.z, heading: WATCH_BOSS.heading }, bossMoment);
    strike(nightwatch, eyeRig, bossMoment);
    const pL = eyeRig.point("head", [0.072, 3.832, 0.245]);
    const pR = eyeRig.point("head", [-0.072, 3.832, 0.245]);
    eyeL.set(pL[0], pL[1], pL[2]).applyMatrix4(bossWorldMat);
    eyeR.set(pR[0], pR[1], pR[2]).applyMatrix4(bossWorldMat);
    const eyePower =
      ease(WATCH.snap - 0.04, WATCH.snap + 0.10, t) *
      (1.20 + 0.45 * ease(WATCH.roar - 0.06, WATCH.roar + 0.16, t) * (1 - ease(WATCH.calms, WATCH.ends, t)));
    eyeEmbers.update(eyeL, eyeR, eyePower);
    // Tight crimson arcane rings encircling the boss's boots from ignite through the final confrontation!
    const ringPower =
      0.28 * ease(WATCH.still, WATCH.gasp, t) +
      0.85 * ease(WATCH.ignite, WATCH.hoist + 0.15, t) +
      0.45 * ease(WATCH.roar - 0.05, WATCH.roar + 0.15, t) * (1 - ease(WATCH.calms, WATCH.ends, t));
    plinthRings.update(t, ringPower);

    view.feet[0]!.set(WATCH_HERO.x, WATCH_HERO.z, 0.65, WATCH_HERO.y);
    view.feet[1]!.set(WATCH_BOSS.x, WATCH_BOSS.z, 2.25, WATCH_BOSS.y);

    // Update cutscene mood, shutters, water ember pulse, film grain, VFX bursts, and 2.39:1 title overlay
    meetShow.show({
      w: {} as never,
      k: 1,
      hero: { x: WATCH_HERO.x, y: WATCH_HERO.y, z: WATCH_HERO.z, yaw: WATCH_HERO.heading },
      eye: shot.eye,
      follow,
      clock: t,
      dream: t,
      dt,
      mover: () => ({ x: 0, y: 0, z: 0, turn: 0 }),
      t,
      boss: null,
    });
    title.show(t <= WATCH.ends ? t : null);
    // In standalone cutscene playback/filming (no gameplay HUD boss bar), keep the title locked cleanly at top=23%
    // and fade smoothly to opacity 0 over 14.40..14.85 s so the final 15.25 s return frame is 100% unobstructed!
    const titleEl = root.querySelector<HTMLElement>("[data-meet] > b");
    if (titleEl) {
      const fadeOut = t < 14.35 ? 1 : Math.max(0, 1 - (t - 14.35) / 0.45);
      titleEl.style.transform = "none";
      titleEl.style.opacity = fadeOut.toFixed(3);
      titleEl.style.textShadow =
        "0 0 28px #9e240e, 0 0 10px #040710, 0 4px 12px #02040a, 0 0 54px #02040a";
    }

    // Step `three.quarks` particle systems inside `view.vfx` once per frame
    if (dt > 0) vfxStage.update(dt);

    bossHerd.show();
    boxes.show();
    view.draw(shot, t, 0);

    if (!filmMode) {
      scrub.value = t.toFixed(2);
      statusEl.textContent = `${t.toFixed(2)} / ${WATCH.ends.toFixed(2)} s · ${vfxStage.stats.batches} VFX batches`;
    }
    return shot;
  };

  const fit = (): void => {
    if (filmMode) return;
    view.resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio), 1);
  };
  addEventListener("resize", fit);
  if (filmMode) view.resize(1280, 720, 1);
  else fit();

  const syncAudio = (): void => {
    if (filmMode || muted) return;
    if (Math.abs(audio.currentTime - t) > 0.18) audio.currentTime = Math.min(audio.duration || WATCH.ends, t);
    if (!paused && audio.paused && t < WATCH.ends) void audio.play().catch(() => {});
    if ((paused || t >= WATCH.ends) && !audio.paused) audio.pause();
  };

  playBtn.addEventListener("click", () => {
    paused = !paused;
    playBtn.textContent = paused ? "Play" : "Pause";
    if (!paused && t >= WATCH.ends) {
      t = 0;
      vfxStage.clear();
    }
    syncAudio();
  });
  restartBtn.addEventListener("click", () => {
    t = 0;
    paused = false;
    playBtn.textContent = "Pause";
    vfxStage.clear();
    audio.currentTime = 0;
    syncAudio();
  });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    audio.muted = muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    syncAudio();
  });
  scrub.addEventListener("input", () => {
    t = Number(scrub.value);
    vfxStage.clear();
    renderFrame(1 / 60);
    syncAudio();
  });

  // Render initial frame immediately
  renderFrame(0);

  let prev = 0;
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    if (filmMode) return;
    const dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0);
    prev = now;
    if (!paused) {
      t = Math.min(WATCH.ends + 0.6, t + dt);
      if (t >= WATCH.ends + 0.6) {
        paused = true;
        playBtn.textContent = "Replay";
        audio.pause();
      } else {
        syncAudio();
      }
    }
    renderFrame(paused ? 0 : dt);
  };
  requestAnimationFrame(tick);

  Object.assign(window, {
    cutscene: {
      ready: true,
      lasts: WATCH.ends,
      cuts: [...meetDef.plan.cuts],
      score: meetDef.plan.score,
      setSize(w: number, h: number): void {
        view.resize(w, h, 1);
      },
      reset(): void {
        t = 0;
        vfxStage.clear();
        renderFrame(0);
      },
      step(dt = 1 / 60): { t: number; shot: CameraShot } {
        t += dt;
        const shot = renderFrame(dt);
        return { t, shot };
      },
      lens: () => lastShot,
      vfxStats: () => ({ ...vfxStage.stats }),
    },
  });
}
