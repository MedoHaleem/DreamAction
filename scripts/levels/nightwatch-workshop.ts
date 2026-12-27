import * as THREE from "three";
import type { CameraShot } from "../../src/ui/campaign/town/motion";
import { createView } from "../../src/ui/campaign/town/view";
import { createHerd, type Herd } from "../arena/creatures/herd";
import { cornersOf, type Moment, Rig, strike } from "../arena/creatures/rig";
import { arenaFloor } from "../arena/floor";
import { PREVIEW_TARGETS } from "./creatures/nightwatch";

export const VIEWS = ["front", "side", "back", "top", "three-quarter"] as const;
export type ViewName = (typeof VIEWS)[number];

const WALK_SPEED = 2.2 / 1.6;

/** Dedicated workshop page for photographing & interactively previewing Night Watch parts, rig, and acts. */
export async function openNightwatchWorkshop(root: HTMLElement): Promise<void> {
  const params = new URLSearchParams(location.search);
  const asked = (params.get("who") ?? "nightwatch") as keyof typeof PREVIEW_TARGETS;
  const factory = PREVIEW_TARGETS[asked] ?? PREVIEW_TARGETS.nightwatch;
  const view = await createView();
  if (!view) throw new Error("This browser has no WebGL 2");
  view.elsewhere(arenaFloor())(true);
  const creature = factory();
  const herd: Herd = createHerd(view, creature);
  await view.warmUp();
  root.prepend(view.canvas);

  const pick = root.querySelector<HTMLSelectElement>("#who")!;
  const actPick = root.querySelector<HTMLSelectElement>("#act");
  const playBtn = root.querySelector<HTMLButtonElement>("#play");
  const ratePick = root.querySelector<HTMLSelectElement>("#rate");
  const say = root.querySelector<HTMLElement>("#say")!;

  for (const name of Object.keys(PREVIEW_TARGETS)) {
    const opt = new Option(name, name);
    opt.selected = name === asked;
    pick.add(opt);
  }
  const actNames = Object.keys(creature.acts);
  let activeAct = params.get("act") && creature.acts[params.get("act")!] ? params.get("act")! : (creature.acts.idle ? "idle" : actNames[0]!);
  if (actPick) {
    for (const name of actNames) {
      const opt = new Option(`${name} (${creature.acts[name]!.seconds}s)`, name);
      opt.selected = name === activeAct;
      actPick.add(opt);
    }
    actPick.addEventListener("change", () => {
      activeAct = actPick.value;
      actClock = 0;
    });
  }

  let paused = false;
  let rate = 1;
  playBtn?.addEventListener("click", () => {
    paused = !paused;
    playBtn.textContent = paused ? "Play" : "Pause";
  });
  ratePick?.addEventListener("change", () => {
    rate = Number(ratePick.value) || 1;
  });

  pick.addEventListener("change", () => {
    location.search = `?who=${encodeURIComponent(pick.value)}`;
  });

  let still = false;
  let [turn, lift, far, held] = [0.55, 0.14, 1.0, false];
  view.canvas.addEventListener("pointerdown", (e) => {
    held = true;
    view.canvas.setPointerCapture(e.pointerId);
  });
  view.canvas.addEventListener("pointerup", () => (held = false));
  view.canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    turn -= e.movementX * 0.008;
    lift = Math.max(-0.2, Math.min(1.4, lift + e.movementY * 0.006));
  });
  view.canvas.addEventListener("wheel", (e) => {
    far = Math.max(0.35, Math.min(3, far * Math.exp(e.deltaY * 0.001)));
    e.preventDefault();
  }, { passive: false });

  const momentOf = (act: string, t: number): Moment => {
    const way = act === "walk" ? t * WALK_SPEED : 0;
    return {
      act,
      t,
      time: t,
      seed: 0,
      way,
      trod: way,
      speed: { ahead: act === "walk" ? WALK_SPEED : 0, left: 0 },
    };
  };

  // Compute true bounding sphere so wide parts (arms/canopy/weapons) frame cleanly without cropping.
  const restRig = new Rig(creature.bones);
  const restBox = new THREE.Box3();
  for (const { points } of cornersOf(creature, restRig)) {
    for (const p of points) restBox.expandByPoint(new THREE.Vector3(...p));
  }
  const boxCenter = restBox.getCenter(new THREE.Vector3());
  const boxSize = restBox.getSize(new THREE.Vector3());
  const radius = Math.max(0.25, boxSize.length() * 0.52);

  const renderPainted = (shot: CameraShot, act: string, t: number): void => {
    herd.clear();
    view.feet.forEach((f) => f.set(0, 0, 0, 0));
    herd.add({ x: 0, z: 0, heading: 0 }, momentOf(act, t));
    view.feet[0]!.set(0, 0, creature.shadow * 1.4, 0);
    herd.show();
    view.draw(shot, t, 0);
  };

  const fit = (): void => view.resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio), 1);
  addEventListener("resize", () => !still && fit());
  fit();

  let actClock = 0;
  let last = 0;
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    if (still) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    const meta = creature.acts[activeAct] ?? { seconds: 4, loops: true };
    if (!paused) {
      actClock += dt * rate;
      if (actClock > meta.seconds + (meta.loops ? 0 : 0.45)) actClock = 0;
    }
    const sampleT = Math.min(meta.seconds, actClock);
    say.textContent = `${asked} · ${activeAct} ${sampleT.toFixed(2)}/${meta.seconds.toFixed(1)}s · ${Math.round(herd.triangles)} tris · ${creature.bones.length} bones`;
    const away = radius * 3.1 * far;
    renderPainted({
      eye: [boxCenter.x + Math.sin(turn) * Math.cos(lift) * away, Math.max(0.1, boxCenter.y + Math.sin(lift) * away), boxCenter.z + Math.cos(turn) * Math.cos(lift) * away],
      at: [boxCenter.x, boxCenter.y, boxCenter.z],
      fov: 40,
    }, activeAct, sampleT);
  };
  requestAnimationFrame(tick);

  let flat: THREE.WebGLRenderer | null = null;
  Object.assign(window, {
    workshop: {
      ready: true,
      acts: () => creature.acts,
      paint(act = "idle", t = 0, { turn: side = 0.55, lift: up = 0.14, zoom = 1, aimY = boxCenter.y, width = 720, height = 720 } = {}): string {
        still = true;
        view.resize(width, height, 1);
        const away = (radius * 2.95) / zoom;
        renderPainted({
          eye: [boxCenter.x + Math.sin(side) * Math.cos(up) * away, Math.max(0.08, aimY + Math.sin(up) * away), boxCenter.z + Math.cos(side) * Math.cos(up) * away],
          at: [boxCenter.x, aimY, boxCenter.z],
          fov: 40,
        }, act, t);
        return view.canvas.toDataURL("image/png");
      },
      flat(name: ViewName, act_ = "", t = 0, tall = 1024, wide = tall, bg = "", pad = 1.18, yShift = 0): { picture: string; metres: number } {
        const rig = new Rig(creature.bones);
        if (act_) strike(creature, rig, momentOf(act_, t));
        const scene = new THREE.Scene();
        scene.background = bg ? new THREE.Color(bg) : new THREE.Color(0.1, 0.8, 0.15);
        const all = new THREE.Box3();
        for (const { part, points } of cornersOf(creature, rig)) {
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
          const colors = new Float32Array(points.length * 3);
          for (let i = 0; i < points.length; i++) for (let k = 0; k < 3; k++) colors[i * 3 + k] = part.mesh.data[i * 14 + 6 + k]!;
          geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
          geometry.computeVertexNormals();
          points.forEach((p) => all.expandByPoint(new THREE.Vector3(...p)));
          const shines = part.lit !== undefined && part.lit !== "plain" && part.lit !== "sculpt";
          scene.add(new THREE.Mesh(geometry, shines ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
        }
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8888aa, 3));
        const sun = new THREE.DirectionalLight(0xffffff, 2);
        const middle = all.getCenter(new THREE.Vector3());
        const size = all.getSize(new THREE.Vector3());
        middle.y += size.y * yShift;
        const aspect = wide / tall;
        const spanY = Math.max(size.y, size.x / aspect, size.z / aspect) * pad;
        const spanX = spanY * aspect;
        const ways: Record<ViewName, [number, number, number]> = { front: [0, 0, 1], side: [1, 0, 0], back: [0, 0, -1], top: [0, 1, 0], "three-quarter": [-0.55, 0.25, 0.8] };
        const camera = new THREE.OrthographicCamera(-spanX / 2, spanX / 2, spanY / 2, -spanY / 2, 0.01, spanY * 6);
        const [x, y, z] = ways[name];
        if (name === "top") camera.up.set(0, 0, -1);
        camera.position.copy(middle).add(new THREE.Vector3(x, y, z).normalize().multiplyScalar(spanY * 2));
        camera.lookAt(middle);
        sun.position.copy(camera.position).add(new THREE.Vector3(spanY, spanY * 2, 0));
        scene.add(sun, sun.target);
        sun.target.position.copy(middle);
        flat ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        flat.setSize(wide, tall, false);
        flat.render(scene, camera);
        return { picture: flat.domElement.toDataURL("image/png"), metres: spanY };
      },
      check() {
        const rig = new Rig(creature.bones);
        const parts = creature.parts();
        const box = (): THREE.Box3 => {
          const out = new THREE.Box3();
          for (const { points } of cornersOf(creature, rig, parts)) for (const p of points) out.expandByPoint(new THREE.Vector3(...p));
          return out;
        };
        const cm = (v: number): number => Math.round(v * 1000) / 10;
        rig.reset();
        const rest = box();
        const size = rest.getSize(new THREE.Vector3());
        const lowest = Object.fromEntries(Object.entries(creature.acts).map(([name, { seconds }]) => {
          let low = Infinity;
          for (let i = 0; i <= 24; i++) {
            strike(creature, rig, momentOf(name, (seconds * i) / 24));
            low = Math.min(low, box().min.y);
          }
          return [name, cm(low)];
        }));
        return {
          who: asked,
          size: { wide: cm(size.x), high: cm(size.y), deep: cm(size.z) },
          from: rest.min.toArray().map(cm),
          to: rest.max.toArray().map(cm),
          triangles: Math.round(herd.triangles),
          bones: creature.bones.length,
          lowest,
        };
      },
    },
  });
}
