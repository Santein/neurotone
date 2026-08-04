import * as THREE from 'three';
import { CURL, SIMPLEX3, UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

const SEGMENTS = 18;
// Oltre il migliaio le scie si sovrappongono e il campo smette di leggersi come
// una corrente: diventa un groviglio uniforme che copre anche l'interfaccia.
const STREAMLINES = 900;

const VERT = /* glsl */ `
${UNIFORM_BLOCK}
attribute float aStep;   // 0..1 lungo la scia
attribute float aSeedId;
varying float vStep;
varying float vSeed;
${SIMPLEX3}
${CURL}

void main(){
  vec3 seed = position;
  float t = uTime * 0.05;

  // La scia è approssimata con una singola valutazione del curl per vertice, scalata
  // lungo il parametro: integrare davvero il campo costerebbe 18 chiamate a vertice.
  // scala bassa = vicini allineati: è quello che fa leggere una direzione
  vec3 dir = curl(seed * 0.22 + vec3(aStep * 0.5), t);
  float len = 0.75 * (1.0 + uMid * 0.7) * mix(1.0, 0.45, uCalm);
  vec3 p = seed + dir * len * aStep;

  // deriva d'insieme: la corrente ha una direzione, non è solo turbolenza
  p.x += sin(uTime * 0.06 + aSeedId * 0.3) * 0.22;

  vStep = aStep;
  vSeed = aSeedId;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying float vStep;
varying float vSeed;

void main(){
  // La scia svanisce in coda; l'iniezione e' agganciata al battimento, ma con una
  // triangolare invece che con smoothstep sul dente di sega: quest'ultima saltava a
  // ogni giro di uBeat, e il salto si vedeva su tutte le scie insieme.
  float head = smoothstep(1.0, 0.15, vStep);
  float w = fract(vSeed * 0.618 + uBeat);
  float alive = 0.55 + 0.45 * (1.0 - abs(w * 2.0 - 1.0));

  float a = head * alive * (0.30 + 0.45 * uRms);
  vec3 col = mix(uCore, uGlow, pow(head, 2.5) * (0.35 + 0.65 * uHigh));

  gl_FragColor = vec4(col, a * 0.26);
}
`;

export function createFlow(ctx: SceneContext): SceneModule {
  const count = STREAMLINES * SEGMENTS;
  const pos = new Float32Array(count * 3);
  const steps = new Float32Array(count);
  const ids = new Float32Array(count);
  const index: number[] = [];

  for (let l = 0; l < STREAMLINES; l++) {
    const th = Math.random() * Math.PI * 2;
    const r = 3.6 * Math.sqrt(Math.random());
    const x = r * Math.cos(th);
    const y = (Math.random() - 0.5) * 3.4;
    const z = r * Math.sin(th);

    for (let s = 0; s < SEGMENTS; s++) {
      const i = l * SEGMENTS + s;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      steps[i] = s / (SEGMENTS - 1);
      ids[i] = l;
      if (s < SEGMENTS - 1) index.push(i, i + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aStep', new THREE.BufferAttribute(steps, 1));
  geo.setAttribute('aSeedId', new THREE.BufferAttribute(ids, 1));
  geo.setIndex(index);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);

  const mat = new THREE.ShaderMaterial({
    uniforms: ctx.uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;

  const root = new THREE.Group();
  root.add(lines);

  return {
    root,
    backdrop: 'gradient',
    cameraZ: 8.2,
    field: {
      ...DEFAULT_FIELD,
      count: 60000,
      shape: 'disc',
      spread: 4.2,
      curlScale: 0.30,
      curlSpeed: 0.05,
      curlAmp: 0.65,
      size: 1.5,
      opacity: 0.3,
      beatKick: 0.04,
      audioAmp: 0.6,
    },
    update(s) {
      root.rotation.y += s.dt * 0.028 * (ctx.calm ? 0.3 : 1);
      root.rotation.x = -0.18 + Math.sin(s.time * 0.04) * 0.07;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
