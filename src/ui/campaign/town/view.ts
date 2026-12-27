import * as THREE from "three";
import type { PatientId } from "../../../game/campaign/story";
import { bakeContact } from "./contact";
import { CAST, type Lamp, type Solid } from "./layout";
import { bakeLight, type LightField } from "./light";
import { breathe, type PaintMesh, Skin, STRIDE, type Vec3 } from "./mesh";
import type { CameraShot } from "./motion";
import {
  BAKE_SKY, BAKE_TILE, EDGES, FULLSCREEN, GRADE, HALO_FRAGMENT, HALO_VERTEX, PAINT, RELIEF, SIGN_FRAGMENT, SIGN_VERTEX, TOWN_FRAGMENT, TOWN_VERTEX,
} from "./shaders";
import { drawSigns } from "./signs";
import type { TownScene } from "./kit";
import { buildTown } from "./town";

/**
 * Draws the town with three.js in five passes: the scene, the painter that
 * covers it in strokes, the relief lighting (with depth-tested HDR VFX drawn
 * into it), colour grading, and edge smoothing.
 */

/** Something small that people carry about. */
export interface Prop {
  /** Turns it by `turn` about its upright axis and puts its foot at a point, tipped `tip` radians towards `heading`; null takes it out of the picture. */
  put(at: Vec3 | null, tip?: number, heading?: number, turn?: number): void;
}

/** A place that takes over the picture from the town, with lamps of its own. */
export interface Elsewhere {
  mesh: PaintMesh;
  lamps: readonly Lamp[];
  /** What keeps the light in. */
  walls: readonly Solid[];
  /** Keeps the river and the far bank in the picture. */
  river: boolean;
}

/** Stroke spacing in pixels on a 1080-line picture. */
const STROKE_PIXELS = 12.5;
const FAR_LIGHTS = 24;
const SKYWARD = [0, 1, 0] as const;
/** What stands beyond this, west of the river wall, is seen across the water. */
const FAR_SIDE = -50;

type Uniforms = Record<string, THREE.IUniform>;

export interface TownView {
  readonly canvas: HTMLCanvasElement;
  /** The graphics card dropped the picture at some point, even if the browser gave the card back. */
  readonly lost: boolean;
  /** Shared by every material in the scene, the people included. */
  readonly shared: Uniforms;
  readonly scene: THREE.Scene;
  /** Linear HDR particle and VFX scene, hardware-depth-tested against the town and graded with it. */
  readonly vfx: THREE.Scene;
  /** Contact shadows: x, z, radius, ground height. */
  readonly feet: THREE.Vector4[];
  /** `scale` is the share of the canvas really painted, in each direction; up to `most`, changing it costs nothing extra. */
  resize(width: number, height: number, scale: number, most?: number): void;
  /** Shows the things around a patient as they are before or after the healing. */
  arrange(patient: PatientId, settled: boolean): void;
  /** How many of the lights across the river are still on, 0..1, and whether the lamp in the last window burns. */
  awake(share: number, lamp?: boolean): void;
  /** Adds something that moves, modelled around the origin. It is out of the picture until it is put somewhere. */
  prop(mesh: PaintMesh): Prop;
  /**
   * Builds another place, out of the same coordinates as the town; the answer shows it instead of the town, or
   * gives the town back. Its mesh is one of its own, so round things in it need a stroke mapping without a table.
   */
  elsewhere(place: Elsewhere): (shown: boolean) => void;
  /** `fade` darkens the picture, `fall` winds it up and `dawn` brings the morning closer, each 0..1. */
  draw(shot: CameraShot, time: number, fade: number, fall?: number, dawn?: number): void;
  /** Where a point lands on the canvas, in canvas pixels; `ahead` is false behind the camera. */
  project(point: readonly [number, number, number]): { x: number; y: number; ahead: boolean };
  /** Readies the shaders of everything in the scene, and of `more`, without holding up the page. */
  warmUp(more?: readonly THREE.Mesh[]): Promise<void>;
  /**
   * Begins on the shaders that are in the scene by now, and of `more`, while the page goes on building. It works on
   * twins of the materials, which `dress` may change the way the page will. All of it is done before `warmUp` answers,
   * except what is not needed at once and may come `later`: that waits for `rest`.
   */
  rehearse(more?: readonly THREE.Mesh[], dress?: (twin: THREE.RawShaderMaterial) => void, later?: boolean): void;
  /** Finishes what may come later, one shader at a time between the pictures. */
  rest(): Promise<void>;
  dispose(): void;
}

export async function createView(): Promise<TownView | null> {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!context) return null;
  if (!context.getExtension("EXT_color_buffer_float") && !context.getExtension("EXT_color_buffer_half_float")) return null;
  let lost = false;
  canvas.addEventListener("webglcontextlost", () => (lost = true));
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false, alpha: false, depth: false });
  renderer.autoClear = false;
  renderer.info.autoReset = true;
  // Asked now, while the graphics card has nothing to do; the first texture that wants to know would wait behind the shaders.
  renderer.capabilities.getMaxAnisotropy();
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T): T => {
    trash.push(thing);
    return thing;
  };

  const screen = fullscreen(renderer, keep);
  const bakery = screen.pass(BAKE_TILE, { uKind: { value: 0 } });
  const skyBakery = screen.pass(BAKE_SKY, { uWhat: { value: 0 }, uSize: { value: new THREE.Vector2(1536, 512) } });
  // Programs are compiled for the kind of target they draw into, so each is warmed up with one like it.
  const sample = keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));
  await screen.warm([{ thing: bakery, target: sample }, { thing: skyBakery, target: sample }]);
  const tile = (kind: number): THREE.Texture => {
    const target = keep(new THREE.WebGLRenderTarget(1024, 1024, {
      depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    }));
    bakery.uniforms.uKind!.value = kind;
    screen.draw(bakery, target);
    return target.texture;
  };
  const skyMap = (what: number, type: THREE.TextureDataType): THREE.Texture => {
    const target = keep(new THREE.WebGLRenderTarget(1536, 512, {
      depthBuffer: false, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping,
    }));
    skyBakery.uniforms.uWhat!.value = what;
    screen.draw(skyBakery, target);
    return target.texture;
  };

  await breathe();
  const town = buildTown();
  await breathe();
  const field = bakeLight();
  await breathe();
  const shadows = bakeContact([town.mesh, ...town.loose.map(({ mesh }) => mesh)].map(({ footprints }) => footprints));
  const contact = keep(new THREE.DataTexture(shadows.data, shadows.width, shadows.height));
  contact.magFilter = THREE.LinearFilter;
  contact.minFilter = THREE.LinearMipmapNearestFilter;
  contact.generateMipmaps = true;
  contact.needsUpdate = true;
  /** Another place has none of the street's shadows on its floor. */
  const bare = keep(new THREE.DataTexture(new Uint8Array(4), 1, 1));
  bare.needsUpdate = true;
  const half = (data: Float32Array): THREE.DataTexture => {
    const packed = new Uint16Array(data.length);
    for (let i = 0; i < data.length; i++) packed[i] = THREE.DataUtils.toHalfFloat(data[i]!);
    const texture = keep(new THREE.DataTexture(packed, field.width, field.height, THREE.RGBAFormat, THREE.HalfFloatType));
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };
  const roundData = new Float32Array(200 * 4);
  town.mesh.rounds.forEach((round, i) => roundData.set(round, i * 4));
  const rounds = keep(new THREE.DataTexture(roundData, 200, 1, THREE.RGBAFormat, THREE.FloatType));
  rounds.needsUpdate = true;

  const passes = (): Rehearsal[] => ([[paint, painted], [relief, lit], [grade, varnished], [edges, null]] as const).map(([thing, target]) => ({ thing, target }));
  /** Materials whose shaders were begun early. */
  const rehearsed = new WeakSet<THREE.Material>();
  const feet = CAST.map(() => new THREE.Vector4());
  const talk = new THREE.Vector4();
  /** Which layers of the contact shadows show: the town's own, then one for each loose piece, of which there can be three. */
  const stands = new THREE.Vector4(1, 0, 0, 0);
  const wall = tile(0);
  const glints = farLights();
  const lampLight = glints.map(({ w }) => w);
  const shared: Uniforms = {
    uVP: { value: new THREE.Matrix4() },
    uInvVP: { value: new THREE.Matrix4() },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uStroke: { value: 0.01 },
    uSize: { value: new THREE.Vector2(1, 1) },
    uField: { value: new THREE.Vector4(field.x, field.z, 1 / field.spanX, 1 / field.spanZ) },
    uFeet: { value: feet },
    uTalk: { value: talk },
    uGlint: { value: glints },
    tLamp: { value: half(field.light) },
    tLampDir: { value: half(field.toward) },
    tContact: { value: contact },
    uStands: { value: stands },
    tWall: { value: wall },
    tGround: { value: tile(1) },
    tRound: { value: tile(2) },
    tLong: { value: tile(3) },
    tFlow: { value: skyMap(0, THREE.UnsignedByteType) },
    tSky: { value: skyMap(1, THREE.HalfFloatType) },
    tRounds: { value: rounds },
  };

  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const vfx = new THREE.Scene();
  const material = (vertexShader: string, fragmentShader: string, uniforms: Uniforms, side: THREE.Side = THREE.FrontSide): THREE.RawShaderMaterial =>
    keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, side, blending: THREE.NoBlending }));
  /** The town on this side of the river, and the river with its far bank. People and what they carry belong to neither. */
  const [street, river] = [new THREE.Object3D(), new THREE.Object3D()];
  scene.add(street, river);
  const add = (geometry: THREE.BufferGeometry, paint: THREE.RawShaderMaterial): void => {
    const mesh = new THREE.Mesh(keep(geometry), paint);
    mesh.frustumCulled = false;
    street.add(mesh);
  };
  const walls = material(TOWN_VERTEX, TOWN_FRAGMENT, shared);
  /** For what never changes its shape. */
  const build = (mesh: PaintMesh): ReturnType<typeof packMesh> => {
    const pieces = packMesh(mesh);
    freeOnceUploaded(pieces.water); // which shares its attributes with the blocks
    return pieces;
  };
  const stand = (geometry: THREE.BufferGeometry, among: THREE.Object3D): THREE.Mesh => {
    const mesh = new THREE.Mesh(keep(geometry), walls);
    among.add(mesh);
    return mesh;
  };
  const { blocks, water } = build(town.mesh);
  const still = blocks.map((block) => stand(block, block.boundingSphere!.center.x < FAR_SIDE ? river : street));
  // The river costs the most to paint, so it comes after everything that may cover it.
  stand(water, river).renderOrder = 1e6;
  const loose = town.loose.map(({ patient, settled, mesh }) => ({ patient, settled, parts: build(mesh).blocks.map((block) => stand(block, street)) }));
  const arrange: TownView["arrange"] = (patient, settled) => {
    for (const [i, piece] of loose.entries()) {
      if (piece.patient !== patient) continue;
      const there = piece.settled === settled;
      for (const part of piece.parts) part.visible = there;
      stands.setComponent(i + 1, there ? 1 : 0);
    }
  };
  for (const { patient, parts } of loose) {
    still.push(...parts);
    arrange(patient, false);
  }
  const { groups, last } = town.far;
  const far = groups.map((mesh) => build(mesh).blocks.map((block) => stand(block, river)));
  for (const parts of far) still.push(...parts);
  const lastGlint = glints.reduce((a, b) => (Math.abs(b.y - last.z) < Math.abs(a.y - last.z) ? b : a));
  const awake: TownView["awake"] = (share, lamp = true) => {
    // The shore lamps are the last group but one: the river keeps their light until they go out.
    const gone = Math.round((1 - share) * (far.length - 1));
    for (const [i, parts] of far.entries()) for (const part of parts) part.visible = i < far.length - 1 ? i >= gone : lamp;
    for (const [i, glint] of glints.entries()) glint.w = gone < far.length - 1 ? lampLight[i]! : lamp && glint === lastGlint ? lampLight[i]! * 0.6 : 0;
  };
  const prop: TownView["prop"] = (mesh) => {
    const [geometry] = packMesh(mesh, Infinity).blocks;
    const position = geometry!.getAttribute("position") as THREE.BufferAttribute;
    const normal = geometry!.getAttribute("normal") as THREE.BufferAttribute;
    const [model, facing] = [position.array.slice(), normal.array.slice()];
    const { center, radius } = geometry!.boundingSphere!;
    const reach = center.length() + radius;
    const body = stand(geometry!, scene);
    body.visible = false;
    const [point, turn, was, spin, axis] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3()];
    return {
      put(at, tip = 0, heading = 0, turned = 0) {
        body.visible = at !== null;
        if (!at) return;
        turn.setFromAxisAngle(axis.set(Math.cos(heading), 0, -Math.sin(heading)), tip);
        if (turned) turn.multiply(spin.setFromAxisAngle(axis.set(0, 1, 0), turned));
        for (let i = 0; i < position.count; i++) {
          point.fromArray(model, i * 3).applyQuaternion(turn);
          position.setXYZ(i, point.x + at[0], point.y + at[1], point.z + at[2]);
        }
        position.needsUpdate = true;
        geometry!.boundingSphere!.set(point.set(...at), reach);
        if (turn.equals(was)) return;
        // Light and brush strokes follow the way a surface faces.
        was.copy(turn);
        for (let i = 0; i < normal.count; i++) {
          point.fromArray(facing, i * 4).applyQuaternion(turn);
          for (let k = 0; k < 3; k++) normal.array[i * 4 + k] = Math.round(point.getComponent(k));
        }
        normal.needsUpdate = true;
      },
    };
  };
  const lampsOf = ({ light, toward }: LightField): { lamp: THREE.Texture; dir: THREE.Texture } => ({ lamp: half(light), dir: half(toward) });
  const home = { lamp: shared.tLamp!.value as THREE.Texture, dir: shared.tLampDir!.value as THREE.Texture };
  const elsewhere: TownView["elsewhere"] = ({ mesh, lamps, walls: solids, river: keepsRiver }) => {
    const place = new THREE.Object3D();
    place.visible = false;
    scene.add(place);
    still.push(...build(mesh).blocks.map((block) => stand(block, place)));
    const own = lampsOf(bakeLight(lamps, solids));
    return (shown) => {
      place.visible = shown;
      street.visible = !shown;
      river.visible = !shown || keepsRiver;
      const { lamp, dir } = shown ? own : home;
      shared.tLamp!.value = lamp;
      shared.tLampDir!.value = dir;
      shared.tContact!.value = shown ? bare : contact;
    };
  };
  const sheet = drawSigns(town.signs);
  if (sheet) {
    const texture = keep(new THREE.CanvasTexture(sheet.canvas));
    texture.anisotropy = 8;
    add(signGeometry(town, sheet.areas), material(SIGN_VERTEX, SIGN_FRAGMENT, { ...shared, tSigns: { value: texture } }));
  }
  add(haloGeometry(town), material(HALO_VERTEX, HALO_FRAGMENT, shared, THREE.DoubleSide));

  const drawn = keep(new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const depth = keep(new THREE.DepthTexture(4, 4, THREE.UnsignedIntType));
  drawn.depthTexture = depth;
  const info = drawn.textures[1]!;
  info.type = THREE.UnsignedByteType;
  info.minFilter = info.magFilter = THREE.NearestFilter;
  const painted = keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType }));
  const lit = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const litDepth = keep(new THREE.DepthTexture(4, 4, THREE.UnsignedIntType));
  lit.depthTexture = litDepth;
  const varnished = keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));

  const dawning = { value: 0 };
  const paint = screen.pass(PAINT, { ...shared, uDawn: dawning, tColor: { value: drawn.textures[0] }, tInfo: { value: info }, tDepth: { value: depth } });
  const reliefUniforms: Uniforms = { tPaint: { value: painted.texture }, uSize: shared.uSize!, uRelief: { value: 1.05 } };
  const relief = screen.pass(RELIEF, reliefUniforms);
  const gradeUniforms: Uniforms = {
    tLit: { value: lit.texture }, uSize: shared.uSize!, uFade: { value: 0 }, uFall: { value: 0 },
    uFadeTo: { value: new THREE.Vector3(0.012, 0.02, 0.06) },
  };
  const grade = screen.pass(GRADE, gradeUniforms);
  const out = new THREE.Vector2(1, 1);
  const edges = screen.pass(EDGES, { tPicture: { value: varnished.texture }, uSize: shared.uSize!, uOut: { value: out } });

  const camera = new THREE.PerspectiveCamera(55, 1, 0.12, 700);
  renderer.setClearColor(0x000000, 0);
  const spot = new THREE.Vector4();
  const depthBox = new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(4, 4));
  const zero2 = new THREE.Vector2(0, 0);
  const syncVfxResolution = (obj: THREE.Object3D): void => {
    if (!(obj instanceof THREE.Mesh)) return;
    const size = shared.uSize!.value as THREE.Vector2;
    const sync = (mat: THREE.Material): void => {
      const res = (mat as THREE.ShaderMaterial).uniforms?.resolution?.value;
      if (res instanceof THREE.Vector2) res.copy(size);
    };
    if (Array.isArray(obj.material)) {
      for (const mat of obj.material) sync(mat);
    } else if (obj.material) {
      sync(obj.material);
    }
  };

  return {
    canvas,
    get lost() {
      return lost || context.isContextLost();
    },
    shared,
    scene,
    vfx,
    feet,
    arrange,
    awake,
    prop,
    elsewhere,
    resize(width, height, scale, most = scale) {
      const anew = out.x !== width || out.y !== height;
      if (anew) {
        renderer.setSize(width, height, false);
        out.set(width, height);
      }
      const w = Math.max(2, Math.round(width * scale));
      const h = Math.max(2, Math.round(height * scale));
      (shared.uSize!.value as THREE.Vector2).set(w, h);
      // A coarser picture uses a corner of what is there: new textures would hold up the very frames that are late.
      for (const target of [drawn, painted, lit, varnished]) {
        if (anew || w > target.width || h > target.height) target.setSize(Math.max(w, Math.round(width * most)), Math.max(h, Math.round(height * most)));
        target.viewport.set(0, 0, w, h);
      }
      camera.aspect = w / h;
    },
    draw(shot, time, fade, fall = 0, dawn = 0) {
      // Tall screens keep their view of the street by widening the lens.
      const tall = Math.min(1, camera.aspect / 1.25);
      const lens = 2 * Math.atan(Math.tan((shot.fov * Math.PI) / 360) * Math.min(1.45, 1 / Math.sqrt(tall)));
      camera.fov = (lens * 180) / Math.PI;
      camera.position.set(...shot.eye);
      camera.up.set(...(shot.up ?? SKYWARD));
      camera.lookAt(...shot.at);
      camera.updateProjectionMatrix();
      if (shot.shift) {
        camera.projectionMatrix.elements[8] = -shot.shift[0];
        camera.projectionMatrix.elements[9] = -shot.shift[1];
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      camera.updateMatrixWorld();
      const toScreen = shared.uVP!.value as THREE.Matrix4;
      toScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      (shared.uInvVP!.value as THREE.Matrix4).copy(toScreen).invert();
      (shared.uEye!.value as THREE.Vector3).copy(camera.position);
      (shared.uRight!.value as THREE.Vector3).setFromMatrixColumn(camera.matrixWorld, 0);
      (shared.uUp!.value as THREE.Vector3).setFromMatrixColumn(camera.matrixWorld, 1);
      if (shot.lit) talk.set(...shot.lit.at, shot.lit.amount);
      else talk.w = 0;
      shared.uTime!.value = time;
      shared.uStroke!.value = (STROKE_PIXELS * 2 * Math.tan(lens / 2)) / 1080;
      const size = shared.uSize!.value as THREE.Vector2;
      reliefUniforms.uRelief!.value = 1.05 * Math.max(0.7, Math.min(1.4, size.y / 1080));
      gradeUniforms.uFade!.value = fade;
      gradeUniforms.uFall!.value = fall;
      dawning.value = dawn;
      // Nearest block first, so the paint behind it is never worked out.
      for (const block of still) {
        const { center, radius } = block.geometry.boundingSphere!;
        block.renderOrder = center.distanceTo(camera.position) - radius;
      }
      renderer.setRenderTarget(drawn);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      screen.draw(paint, painted);
      screen.draw(relief, lit);
      if (vfx.children.length > 0) {
        depthBox.max.set(size.x, size.y);
        renderer.copyTextureToTexture(depth, litDepth, depthBox, zero2);
        vfx.traverse(syncVfxResolution);
        renderer.setRenderTarget(lit);
        renderer.render(vfx, camera);
      }
      screen.draw(grade, varnished);
      screen.draw(edges, null);
    },
    project([x, y, z]) {
      spot.set(x, y, z, 1).applyMatrix4(shared.uVP!.value as THREE.Matrix4);
      const w = Math.abs(spot.w) || 1e-6;
      return { x: ((spot.x / w) * 0.5 + 0.5) * out.x, y: (0.5 - (spot.y / w) * 0.5) * out.y, ahead: spot.w > 0 };
    },
    warmUp(more = []) {
      const isInVfx = (obj: THREE.Object3D): boolean => {
        for (let p: THREE.Object3D | null = obj; p; p = p.parent) if (p === vfx) return true;
        return false;
      };
      const seenMeshes = new Set<THREE.Mesh>();
      const addMeshes = (meshes: readonly THREE.Mesh[], defaultTarget?: THREE.WebGLRenderTarget): Rehearsal[] =>
        meshes.flatMap((thing) => {
          if (seenMeshes.has(thing)) return [];
          seenMeshes.add(thing);
          const { geometry, material } = thing;
          return [material].flat().map((one) => {
            const target = defaultTarget ?? (isInVfx(thing) || !(one instanceof THREE.RawShaderMaterial) ? lit : drawn);
            // What comes in numbers has none yet, and a shader that draws nothing stays unfinished until it stalls the game.
            const shape = geometry instanceof THREE.InstancedBufferGeometry && one instanceof THREE.RawShaderMaterial ? keep(speckOf(geometry)) : geometry;
            return { thing: new THREE.Mesh(shape, one), target, eye: camera };
          });
        });
      const sceneMeshes: THREE.Mesh[] = [];
      scene.traverse((thing) => {
        if (thing instanceof THREE.Mesh) sceneMeshes.push(thing);
      });
      const vfxMeshes: THREE.Mesh[] = [];
      vfx.traverse((thing) => {
        if (thing instanceof THREE.Mesh) vfxMeshes.push(thing);
      });
      const solo = [
        ...addMeshes(more),
        ...addMeshes(sceneMeshes, drawn),
        ...addMeshes(vfxMeshes, lit),
      ];
      return screen.warm([...solo, ...passes()]);
    },
    rest: () => screen.rest(),
    rehearse(more = [], dress, later = false) {
      const list: Rehearsal[] = [];
      const add = (thing: THREE.Object3D): void => {
        if (!(thing instanceof THREE.Mesh)) return;
        for (const own of [thing.material].flat() as THREE.Material[]) {
          if (!(own instanceof THREE.RawShaderMaterial) || rehearsed.has(own)) continue;
          rehearsed.add(own);
          const twin = keep(new THREE.RawShaderMaterial());
          THREE.Material.prototype.copy.call(twin, own);
          Object.assign(twin, { vertexShader: own.vertexShader, fragmentShader: own.fragmentShader, glslVersion: own.glslVersion, defines: { ...own.defines }, uniforms: { ...own.uniforms } });
          dress?.(twin);
          list.push({ thing: new THREE.Mesh(keep(speckOf(thing.geometry)), twin), target: drawn, eye: camera });
        }
      };
      more.forEach(add);
      scene.traverse(add);
      vfx.traverse((thing) => {
        if (thing instanceof THREE.Mesh) for (const one of [thing.material].flat()) list.push({ thing: new THREE.Mesh(thing.geometry, one), target: lit, eye: camera });
      });
      screen.begin([...list, ...passes()], later);
    },
    dispose() {
      for (const thing of trash) thing.dispose();
      scene.clear();
      vfx.clear();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

interface Rehearsal {
  /** A pass over the whole picture, or a mesh. */
  thing: THREE.RawShaderMaterial | THREE.Mesh;
  target: THREE.WebGLRenderTarget | null;
  eye?: THREE.Camera;
}

interface Screen {
  pass(fragmentShader: string, uniforms: Uniforms): THREE.RawShaderMaterial;
  draw(material: THREE.RawShaderMaterial, target: THREE.WebGLRenderTarget | null): void;
  /**
   * Compiles everything side by side, then draws each thing once: Windows only
   * finishes a shader when it is first drawn with. Waits for the graphics card
   * without holding up the page.
   */
  warm(list: readonly Rehearsal[]): Promise<void>;
  /** The same behind the page's back, all drawn in one go. `warm` waits for it, unless it may come `later`: then `rest` does it. */
  begin(list: readonly Rehearsal[], later?: boolean): void;
  rest(): Promise<void>;
}

function fullscreen(renderer: THREE.WebGLRenderer, keep: <T extends { dispose(): void }>(thing: T) => T): Screen {
  const geometry = keep(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(geometry);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.Camera();
  const make = (fragmentShader: string, uniforms: Uniforms): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const draw: Screen["draw"] = (material, target) => {
    mesh.material = material;
    renderer.setRenderTarget(target);
    // Every pixel is painted over, so phones need not fetch the last picture first.
    if (target) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    renderer.render(scene, camera);
  };
  type Scene = { set: THREE.Scene; target: THREE.WebGLRenderTarget | null; eye: THREE.Camera };
  /** Shaders that are ready or being readied, each for its kind of target. */
  const seen = new Set<string>();
  let begun: Promise<void> = Promise.resolve();
  const waiting: Scene[] = [];
  const fresh = (list: readonly Rehearsal[]): Scene[] => list.flatMap(({ thing, target, eye = camera }) => {
    const player = thing instanceof THREE.Mesh ? thing : new THREE.Mesh(geometry, thing);
    const mat = player.material as THREE.Material & { vertexShader?: string; fragmentShader?: string; defines?: Record<string, unknown> };
    const defines = mat.defines
      ? Object.entries(mat.defines).filter(([, value]) => value !== undefined).map(([k, v]) => `${k}=${String(v)}`).sort().join(",")
      : "";
    const shaderKey = mat.fragmentShader ? `${mat.vertexShader ?? ""}\0${mat.fragmentShader}\0${defines}` : mat.uuid;
    const key = `${target ? target.textures[0]?.uuid ?? "" : "screen"}\0${shaderKey}`;
    if (seen.has(key)) return [];
    seen.add(key);
    player.frustumCulled = false;
    return { set: new THREE.Scene().add(player), target, eye };
  });
  const compile = (scenes: readonly Scene[]): Promise<unknown> => Promise.all(scenes.map(({ set, target, eye }) => {
    renderer.setRenderTarget(target);
    return renderer.compileAsync(set, eye);
  }));
  const show = ({ set, target, eye }: Scene): void => {
    renderer.setRenderTarget(target);
    renderer.render(set, eye);
  };
  /** Until the graphics card has done all it was told. */
  const finished = async (): Promise<void> => {
    const drawn = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    while (drawn && !gl.isContextLost() && gl.getSyncParameter(drawn, gl.SYNC_STATUS) !== gl.SIGNALED) await breathe();
    gl.deleteSync(drawn);
  };
  return {
    pass: (fragmentShader, uniforms) => keep(make(fragmentShader, uniforms)),
    draw,
    async rest() {
      await begun;
      for (let one = waiting.shift(); one && !gl.isContextLost(); one = waiting.shift()) {
        show(one);
        await finished();
        await new Promise(requestAnimationFrame);
      }
    },
    begin(list, later = false) {
      const scenes = fresh(list);
      if (scenes.length === 0) return;
      const compiled = compile(scenes);
      if (later) return void waiting.push(...scenes);
      begun = begun.then(async () => {
        await compiled;
        if (gl.isContextLost()) return;
        // The questions first: asked between two drawings, each would hold up the page until the one before it is done.
        // Those of the next lot are still in the queue, and asking about them would hold it up just as long.
        for (const program of renderer.info.programs ?? []) {
          if (!(program as unknown as { isReady(): boolean }).isReady()) continue;
          program.getUniforms();
          program.getAttributes();
        }
        for (const one of scenes) show(one);
        await finished();
      });
    },
    async warm(list) {
      await begun;
      const scenes = fresh(list);
      await compile(scenes);
      for (const one of scenes) {
        if (gl.isContextLost()) return;
        show(one);
        await finished();
      }
    },
  };
}

/** Lamps on the far bank, mirrored in the river: x, z, height, strength. */
function farLights(): THREE.Vector4[] {
  return Array.from({ length: FAR_LIGHTS }, (_, i) => {
    const z = -200 + (i / (FAR_LIGHTS - 1)) * 400 + Math.sin(i * 12.9) * 5;
    return new THREE.Vector4(-198, z, 3, 0.75 + 0.5 * Math.abs(Math.sin(i * 7.7)));
  });
}

/** One triangle with the same kinds of numbers in it: enough to draw a shader once, and nothing to send. */
function speckOf(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const speck = geometry instanceof THREE.InstancedBufferGeometry ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  if (speck instanceof THREE.InstancedBufferGeometry) speck.instanceCount = 1;
  // Without an index three.js looks for `position`, and draws nothing where the corners go by another name.
  speck.setIndex([0, 1, 2]);
  for (const [name, own] of Object.entries(geometry.attributes)) {
    const Numbers = own.array.constructor as new (length: number) => THREE.TypedArray;
    const each = own instanceof THREE.InstancedBufferAttribute;
    const numbers = new Numbers((each ? 1 : 3) * own.itemSize);
    speck.setAttribute(name, each ? new THREE.InstancedBufferAttribute(numbers, own.itemSize, own.normalized) : new THREE.BufferAttribute(numbers, own.itemSize, own.normalized));
  }
  return speck;
}

/** Lets go of the shape once the graphics card has it. It cannot be changed after that. */
export function freeOnceUploaded(geometry: THREE.BufferGeometry): void {
  for (const attribute of Object.values(geometry.attributes)) {
    if (!(attribute instanceof THREE.BufferAttribute)) continue;
    attribute.onUpload(() => {
      attribute.array = new (attribute.array.constructor as new (length: number) => THREE.TypedArray)(0);
    });
  }
}

/** Blocks are this many metres wide; the ones out of sight are not drawn. */
const BLOCK = 12;

/** Vertices and halos round their sway alike, so a bulb and its halo never part. */
const millimetres = (sway: number): number => Math.round(sway * 1000);

/** Squeezes vertices to 24 bytes (colour as a square root, glow in fiftieths, sway in millimetres) and sorts the triangles into blocks, `wide` metres each. */
function packMesh(mesh: PaintMesh, wide = BLOCK): { blocks: THREE.BufferGeometry[]; water: THREE.BufferGeometry } {
  const { data } = mesh;
  const count = data.length / STRIDE;
  const members = new Map<number, number[]>();
  const river: number[] = [];
  for (let v = 0; v < count; v += 3) {
    if (data[v * STRIDE + 12] === Skin.water) {
      river.push(v);
      continue;
    }
    const middle = (k: number): number => Math.floor((data[v * STRIDE + k]! + data[(v + 1) * STRIDE + k]! + data[(v + 2) * STRIDE + k]!) / 3 / wide);
    const block = middle(0) * 1000 + middle(2);
    const list = members.get(block);
    if (list) list.push(v);
    else members.set(block, [v]);
  }
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new THREE.BufferAttribute(new Int8Array(count * 4), 4, true);
  const color = new THREE.BufferAttribute(new Uint8Array(count * 4), 4, true);
  const info = new THREE.BufferAttribute(new Uint8Array(count * 4), 4);
  const corner = new THREE.Vector3();
  const box = new THREE.Box3();
  let to = 0;
  const pack = (triangles: readonly number[]): THREE.BufferGeometry => {
    const first = to;
    box.makeEmpty();
    for (const triangle of triangles) {
      for (let from = triangle; from < triangle + 3; from++, to++) {
        const at = from * STRIDE;
        box.expandByPoint(corner.set(data[at]!, data[at + 1]!, data[at + 2]!));
        position.array.set([corner.x, corner.y, corner.z], to * 3);
        for (let k = 0; k < 3; k++) {
          normal.array[to * 4 + k] = Math.round(data[at + 3 + k]! * 127);
          color.array[to * 4 + k] = Math.round(Math.sqrt(Math.min(1, data[at + 6 + k]!)) * 255);
        }
        normal.array[to * 4 + 3] = millimetres(data[at + 13]!);
        info.array[to * 4] = data[at + 9]!;
        info.array[to * 4 + 1] = data[at + 10]!;
        info.array[to * 4 + 2] = Math.min(255, Math.round(data[at + 11]! * 50));
        info.array[to * 4 + 3] = data[at + 12]!;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", color);
    geometry.setAttribute("info", info);
    geometry.setDrawRange(first, to - first);
    geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return geometry;
  };
  return { blocks: [...members.values()].map(pack), water: pack(river) };
}

function signGeometry(town: TownScene, areas: readonly (readonly [number, number, number, number])[]): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uvGlow: number[] = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  town.signs.forEach((sign, i) => {
    const [u0, v0, u1, v1] = areas[i]!;
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const;
    a.set(...sign.corners[0]);
    b.set(...sign.corners[1]).sub(a);
    c.set(...sign.corners[3]).sub(a);
    b.cross(c).normalize();
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...sign.corners[k]!);
      normal.push(b.x, b.y, b.z);
      uvGlow.push(uv[k]![0], uv[k]![1], sign.glow);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uvGlow", new THREE.Float32BufferAttribute(uvGlow, 3));
  return geometry;
}

function haloGeometry(town: TownScene): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("centre", new THREE.InstancedBufferAttribute(new Float32Array(town.halos.flatMap((h) => [...h.at, h.size])), 4));
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(town.halos.flatMap((h) => [...h.color])), 3));
  geometry.setAttribute("sway", new THREE.InstancedBufferAttribute(new Float32Array(town.halos.map((h) => millimetres(h.sway ?? 0) / 1000)), 1));
  geometry.instanceCount = town.halos.length;
  return geometry;
}
