import * as THREE from "three";
import type { CameraShot } from "../../src/ui/campaign/town/motion";
import { createView } from "../../src/ui/campaign/town/view";
import { CREATURES as ALL } from "./creatures";
import { createHerd, type Herd } from "../arena/creatures/herd";
import { BLEND, cornersOf, type Creature, fetched, type Moment, Rig, strike } from "../arena/creatures/rig";
import { arenaFloor } from "../arena/floor";
import { FOES } from "../../src/levels/foes";
import { type FoeName, NEW_FOES } from "../../src/levels/world";

/** The workshop of the levels: every nightmare of theirs in the arena's light, one at a time and in any act. `scripts/levels-views.mjs` photographs through it. A copy of the arena's own. */

const CREATURES: Readonly<Record<string, Creature>> = Object.fromEntries(NEW_FOES.map((name) => [name, ALL[name]]));
const PACE: Record<string, number> = Object.fromEntries(NEW_FOES.map((name: FoeName) => [name, FOES[name].tune.speed]));
export const VIEWS = ["front", "side", "back", "top", "three-quarter"] as const;
export type ViewName = (typeof VIEWS)[number];

export async function openWorkshop(root: HTMLElement): Promise<void> {
  /** Only one of them, where the address names it: the others then need not be sound. */
  const asked = new URLSearchParams(location.search).get("who");
  const view = await createView();
  if (!view) throw new Error("This browser has no WebGL 2");
  view.elsewhere(arenaFloor())(true);
  const shown = Object.entries(CREATURES).filter(([name]) => (asked ?? name) === name);
  await Promise.all(shown.map(([, creature]) => fetched(creature)));
  const herds = new Map<string, Herd>(shown.map(([name, creature]) => [name, createHerd(view, creature)]));
  await view.warmUp();
  root.prepend(view.canvas);

  const pick = root.querySelector<HTMLSelectElement>("#who")!;
  const acts = root.querySelector<HTMLElement>("#acts")!;
  const say = root.querySelector<HTMLElement>("#say")!;
  for (const name of herds.keys()) pick.add(new Option(name[0]!.toUpperCase() + name.slice(1), name));
  let [act, since, before]: [string, number, Moment["before"]] = ["idle", 0, undefined];
  let [turn, lift, far, held] = [0.5, 0.18, 1, false];
  let [slow, crowd] = [1, 1];
  let clock = 0;
  let way = 0;

  const creature = (): Creature => CREATURES[pick.value]!;
  const start = (name: string): void => {
    [before, act, since] = [{ act, t: since }, name, 0];
    for (const button of acts.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.textContent === name));
  };
  const choose = (): void => {
    acts.replaceChildren(...Object.keys(creature().acts).map((name) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.addEventListener("click", () => start(name));
      return button;
    }));
    const first = Object.keys(creature().acts)[0]!;
    [act, since, before, way] = [first, 0, undefined, 0];
    start(first);
    before = undefined;
    say.textContent = `${creature().height} m · ${Math.round(herds.get(pick.value)!.triangles)} triangles · ${creature().bones.length} bones`;
  };
  pick.addEventListener("change", choose);
  root.querySelector<HTMLInputElement>("#slow")!.addEventListener("change", (event) => (slow = (event.target as HTMLInputElement).checked ? 0.25 : 1));
  root.querySelector<HTMLInputElement>("#crowd")!.addEventListener("change", (event) => (crowd = (event.target as HTMLInputElement).checked ? 12 : 1));
  view.canvas.addEventListener("pointerdown", (event) => {
    held = true;
    view.canvas.setPointerCapture(event.pointerId);
  });
  view.canvas.addEventListener("pointerup", () => (held = false));
  view.canvas.addEventListener("pointermove", (event) => {
    if (!held) return;
    turn -= event.movementX * 0.008;
    lift = Math.max(-0.1, Math.min(1.4, lift + event.movementY * 0.006));
  });
  view.canvas.addEventListener("wheel", (event) => {
    far = Math.max(0.35, Math.min(3, far * Math.exp(event.deltaY * 0.001)));
    event.preventDefault();
  }, { passive: false });
  choose();

  /** Whether an act carries it over the floor, by its name. */
  const moves = (name: string): boolean => /walk|trudge|glide|drift|scuttle|charge|run|crawl|gallop|roll|rock|stalk|slide|skitter/.test(name);
  const momentOf = (who: string, name: string, t: number, seed: number, gone: number, last?: Moment["before"]): Moment => ({
    act: name, t, time: t + seed * 1.7 + clock, seed, way: gone, speed: { ahead: moves(name) ? PACE[who]! * (name === "charge" ? 3 : 1) : 0, left: 0 }, ...(last && { before: last }),
  });

  /** For a boss that shows how far its fight has gone. */
  const worn = (moment: Moment, phase: number): Moment => (phase ? Object.assign(moment, { phase }) : moment);

  let still = false;
  const paint = (shot: CameraShot, list: readonly { who: string; at: { x: number; z: number; heading: number }; moment: Moment; flash?: number }[]): void => {
    for (const herd of herds.values()) herd.clear();
    view.feet.forEach((foot) => foot.set(0, 0, 0, 0));
    list.forEach(({ who, at, moment, flash }, i) => {
      herds.get(who)!.add(at, moment, flash);
      if (i < view.feet.length) view.feet[i]!.set(at.x, at.z, CREATURES[who]!.shadow * 1.4, 0);
    });
    for (const herd of herds.values()) herd.show();
    view.draw(shot, clock, 0);
  };
  const fit = (): void => view.resize(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio), 1);
  addEventListener("resize", () => !still && fit());
  fit();
  let last = 0;
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    if (still) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0) * slow;
    last = now;
    clock += dt;
    since += dt;
    const { seconds, loops } = creature().acts[act]!;
    // What does not loop plays again after a breath, or the last picture would be all there is to see.
    if (!loops && since > seconds + 0.9) start(act);
    const pace = moves(act) ? PACE[pick.value]! * (act === "charge" ? 3 : 1) : 0;
    way += pace * dt;
    const high = creature().height;
    const away = high * 2.1 * far * (crowd > 1 ? 2.4 : 1);
    const shot: CameraShot = {
      eye: [Math.sin(turn) * Math.cos(lift) * away, Math.max(0.1, high * 0.5 + Math.sin(lift) * away), Math.cos(turn) * Math.cos(lift) * away],
      at: [0, high * 0.48, 0], fov: 42,
    };
    const list = Array.from({ length: crowd }, (_, i) => {
      const row = Math.floor(i / 4) - (crowd > 1 ? 1 : 0);
      const gap = Math.max(1.2, creature().shadow * 3.2);
      return {
        who: pick.value, at: { x: crowd > 1 ? ((i % 4) - 1.5) * gap : 0, z: row * gap, heading: 0 },
        moment: momentOf(pick.value, act, loops ? since + i * 0.31 : Math.min(since, seconds), i, way + i * 0.4, before),
      };
    });
    paint(shot, list);
  };
  requestAnimationFrame(tick);

  // ---------- For the script that photographs ----------

  const shotSize = (width: number, height: number): void => {
    still = true;
    view.resize(width, height, 1);
  };
  let flat: THREE.WebGLRenderer | null = null;
  Object.assign(window, {
    workshop: {
      ready: true,
      acts: (who: string) => CREATURES[who]?.acts,
      /** One creature as painted in the arena. `turn` 0 sees its front, 1.57 its left side; `aim` is the height looked at, as a share of its own. */
      paint(who: string, name: string, t: number, { turn: side = 0.6, lift: up = 0.12, zoom = 1, aim = 0.48, width = 480, height = 480, led = "", seed = 0, phase = 0 } = {}): string {
        shotSize(width, height);
        const own = CREATURES[who]!;
        const away = (own.height * 2.05) / zoom;
        const { seconds } = own.acts[name]!;
        const pace = moves(name) ? PACE[who]! * (name === "charge" ? 3 : 1) : 0;
        clock = 0;
        paint({
          eye: [Math.sin(side) * Math.cos(up) * away, Math.max(0.08, own.height * (aim + 0.02) + Math.sin(up) * away), Math.cos(side) * Math.cos(up) * away],
          at: [0, own.height * aim, 0], fov: 42,
        }, [{ who, at: { x: 0, z: 0, heading: 0 }, moment: worn(momentOf(who, name, t, seed, pace * t, led ? { act: led, t: own.acts[led]!.seconds * 0.5 } : undefined), phase) }]);
        void seconds;
        return view.canvas.toDataURL("image/png");
      },
      /** Straight on, without perspective, on plain green: for compare-views.py. `act` "" is the shape as modelled. */
      flat(who: string, name: ViewName, act_: string, t: number, tall: number): { picture: string; metres: number } {
        const own = CREATURES[who]!;
        const rig = new Rig(own.bones);
        if (act_) strike(own, rig, momentOf(who, act_, t, 0, 0));
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0.1, 0.8, 0.15);
        const all = new THREE.Box3();
        for (const { part, points } of cornersOf(own, rig)) {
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
        const span = all.getSize(new THREE.Vector3()).length() * 1.04;
        const ways: Record<ViewName, [number, number, number]> = { front: [0, 0, 1], side: [1, 0, 0], back: [0, 0, -1], top: [0, 1, 0], "three-quarter": [-0.6, 0.35, 0.75] };
        const camera = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.01, span * 6);
        const [x, y, z] = ways[name];
        if (name === "top") camera.up.set(0, 0, -1);
        camera.position.copy(middle).add(new THREE.Vector3(x, y, z).normalize().multiplyScalar(span * 2));
        camera.lookAt(middle);
        sun.position.copy(camera.position).add(new THREE.Vector3(span, span * 2, 0));
        scene.add(sun, sun.target);
        sun.target.position.copy(middle);
        flat ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        flat.setSize(tall, tall, false);
        flat.render(scene, camera);
        return { picture: flat.domElement.toDataURL("image/png"), metres: span };
      },
      /** Sizes and faults, in centimetres: the shape as modelled, and the lowest point of every act. */
      check(who: string) {
        const own = CREATURES[who]!;
        const rig = new Rig(own.bones);
        const parts = own.parts();
        const box = (): THREE.Box3 => {
          const out = new THREE.Box3();
          for (const { points } of cornersOf(own, rig, parts)) for (const p of points) out.expandByPoint(new THREE.Vector3(...p));
          return out;
        };
        const cm = (v: number): number => Math.round(v * 1000) / 10;
        rig.reset();
        const rest = box();
        const size = rest.getSize(new THREE.Vector3());
        const lowest = Object.fromEntries(Object.entries(own.acts).map(([name, { seconds }]) => {
          let low = Infinity;
          for (let i = 0; i <= 24; i++) {
            strike(own, rig, momentOf(who, name, (seconds * i) / 24, 0, moves(name) ? (PACE[who]! * (name === "charge" ? 3 : 1) * seconds * i) / 24 : 0));
            low = Math.min(low, box().min.y);
          }
          return [name, cm(low)];
        }));
        return { size: { wide: cm(size.x), high: cm(size.y), deep: cm(size.z) }, from: rest.min.toArray().map(cm), to: rest.max.toArray().map(cm), triangles: herds.get(who)!.triangles, bones: own.bones.length, lowest, blend: BLEND };
      },
    },
  });
}
