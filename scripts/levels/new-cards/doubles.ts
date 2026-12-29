import * as THREE from "three";
import type { Banisher } from "../../../src/levels/world";
import { addPerson, type PersonFigure } from "../../../src/ui/campaign/town/people-view";
import { strideLength } from "../../../src/ui/campaign/town/steps";
import type { TownView } from "../../../src/ui/campaign/town/view";

/** Sleepwalker: a golden double of the banisher, who walks with both arms out before him. It is his own figure in other paint. */
export interface GoldenDouble {
  show(body: Banisher, at: { x: number; y: number; z: number }, dt: number, clock: number, shaken: number): void;
  hide(): void;
}

/** What it is painted with, instead of all his colours: gold in the shade, pale gold in the light, brightest at its edge. */
const GILT = /* glsl */ `
  {float g=lum(max(c,0.)),edge=pow(1.-max(dot(N,V),0.),2.2);
  c=mix(vec3(.40,.15,.02),vec3(1.02,.62,.15),smoothstep(.0,.16,g+.10*alb.g+.05*r));c=mix(c,vec3(1.15,.95,.5),clamp(smoothstep(.12,.5,g)*.7+edge*.8,0.,1.));c*=.86+.3*r;}
`;
const BEFORE = "  o0=vec4(squash(c),1.);";

export async function createDouble(view: TownView, shadow: number): Promise<GoldenDouble> {
  const known = new Set(view.scene.children);
  const figure: PersonFigure = await addPerson(view, "banisher", shadow);
  const paints = new Set(view.scene.children.filter((one): one is THREE.Mesh => !known.has(one) && one instanceof THREE.Mesh).flatMap(({ material }) => [material].flat() as THREE.RawShaderMaterial[]));
  let gilded = 0;
  for (const paint of paints) {
    if (!paint.fragmentShader.includes(BEFORE)) continue;
    paint.fragmentShader = paint.fragmentShader.replace(BEFORE, GILT + BEFORE);
    gilded++;
  }
  if (gilded !== 2) throw new Error("The golden double finds no place for its paint in people-shaders.ts");
  figure.withdraw();
  let stride = 0;
  let shown = false;
  return {
    show(body, at, dt, clock, shaken) {
      const speed = Math.hypot(body.vx, body.vz);
      stride = (stride + (speed * dt) / strideLength(Math.max(0.5, speed))) % 1;
      const sway = Math.sin(clock * 1.7) * 0.02;
      if (!shown) figure.setVisible((shown = true));
      figure.show({ ...at, heading: body.yaw, scale: 1 }, {
        time: clock, speed, stride, look: { yaw: Math.sin(clock * 0.9) * 0.08, nod: 0.1 + shaken * 0.25 }, talking: 0, rest: "act",
        hands: {
          1: { at: [0.17, 1.38 + sway - shaken * 0.08, 0.56], fingers: [0, 0.1, 0.99], palm: [0, -0.99, 0.1] },
          [-1]: { at: [-0.17, 1.4 - sway - shaken * 0.05, 0.55], fingers: [0, 0.06, 0.99], palm: [0, -0.99, 0.06] },
        },
        bow: 0.03 - shaken * 0.16,
      }, { blink: 1, mouth: 0, browLift: 0.2, gaze: { x: 0, y: 0 }, ease: 0.6 }, { x: -Math.sin(body.yaw) * speed * 0.03, z: -Math.cos(body.yaw) * speed * 0.03 });
    },
    hide() {
      if (shown) figure.withdraw();
      shown = false;
    },
  };
}
