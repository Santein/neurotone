import * as THREE from 'three';
import { SIMPLEX3, UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

const NODES = 620;
const NEIGHBOURS = 3;
const RADIUS = 3.1;

/* —————————————————————————————————————————————————————————————
   NT-04 è il composto a 40 Hz: qui la pulsazione è agganciata alla fase
   esatta del battimento, non all'FFT. Il vincolo di sicurezza è che a
   quella frequenza possono pulsare SOLO archi e nodi — elementi sottili,
   con sfasamento individuale, mai una superficie estesa. Il fondo di
   questa scena è guidato da `uRms`, che varia su scala di secondi.
   ————————————————————————————————————————————————————————————— */

const NODE_VERT = /* glsl */ `
${UNIFORM_BLOCK}
uniform float uPixelRatio;
attribute float aPhase;
varying float vPulse;
${SIMPLEX3}

void main(){
  vec3 p = position;
  p += vec3(
    snoise(p * 0.4 + vec3(uTime * 0.06, 0.0, 0.0)),
    snoise(p * 0.4 + vec3(0.0, uTime * 0.06, 11.0)),
    snoise(p * 0.4 + vec3(0.0, 0.0, uTime * 0.06 + 23.0))
  ) * 0.13;

  float ph = fract(uBeat + aPhase);
  vPulse = pow(1.0 - abs(ph * 2.0 - 1.0), 6.0) * (1.0 - uCalm * 0.8);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // tetto sulla dimensione: senza, i nodi vicini diventano macchie e il bloom
  // le trasforma in quadrati
  gl_PointSize = min(
    (1.5 + vPulse * 3.2 + uRms * 0.8) * uPixelRatio * (9.0 / max(-mv.z, 0.8)),
    18.0 * uPixelRatio
  );
}
`;

const NODE_FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying float vPulse;

void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = dot(uv, uv);
  if (d > 0.25) discard;
  float f = pow(1.0 - d * 4.0, 2.0);

  vec3 col = mix(uCore, uGlow, vPulse * 0.8);
  gl_FragColor = vec4(col, f * (0.22 + vPulse * 0.72));
}
`;

const EDGE_VERT = /* glsl */ `
${UNIFORM_BLOCK}
attribute float aPhase;
attribute float aEnd;
varying float vPulse;
varying float vEnd;
${SIMPLEX3}

void main(){
  vec3 p = position;
  p += vec3(
    snoise(p * 0.4 + vec3(uTime * 0.06, 0.0, 0.0)),
    snoise(p * 0.4 + vec3(0.0, uTime * 0.06, 11.0)),
    snoise(p * 0.4 + vec3(0.0, 0.0, uTime * 0.06 + 23.0))
  ) * 0.13;

  float ph = fract(uBeat + aPhase);
  vPulse = pow(1.0 - abs(ph * 2.0 - 1.0), 8.0) * (1.0 - uCalm * 0.85);
  vEnd = aEnd;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const EDGE_FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying float vPulse;
varying float vEnd;

void main(){
  float base = 0.075 + 0.06 * uLowMid;
  float a = base + vPulse * 0.65;
  vec3 col = mix(uDeep * 2.2, uCore, min(1.0, base * 2.0 + vPulse));
  col = mix(col, uGlow, pow(vPulse, 2.0) * 0.6);
  gl_FragColor = vec4(col, a);
}
`;

export function createGraph(ctx: SceneContext): SceneModule {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < NODES; i++) {
    // distribuzione di Fibonacci sulla sfera, poi spinta verso l'interno a caso:
    // niente grumi, ma nemmeno una griglia riconoscibile
    const y = 1 - (i / (NODES - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * 2.399963;
    const shrink = 0.55 + 0.45 * Math.random();
    pts.push(
      new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(RADIUS * shrink),
    );
  }

  const nodePos = new Float32Array(NODES * 3);
  const nodePhase = new Float32Array(NODES);
  pts.forEach((p, i) => {
    nodePos[i * 3] = p.x;
    nodePos[i * 3 + 1] = p.y;
    nodePos[i * 3 + 2] = p.z;
    nodePhase[i] = Math.random();
  });

  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
  nodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(nodePhase, 1));
  nodeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RADIUS * 2);

  const nodeMat = new THREE.ShaderMaterial({
    uniforms: {
      ...(ctx.uniforms as unknown as Record<string, THREE.IUniform>),
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    },
    vertexShader: NODE_VERT,
    fragmentShader: NODE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  // archi verso i vicini più prossimi — la topologia deve leggersi come una rete,
  // non come un groviglio
  const ePos: number[] = [];
  const ePhase: number[] = [];
  const eEnd: number[] = [];
  for (let i = 0; i < NODES; i++) {
    const order = pts
      .map((p, j) => ({ j, d: p.distanceToSquared(pts[i]) }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, NEIGHBOURS);
    for (const { j } of order) {
      if (j < i) continue;
      const ph = Math.random();
      const a = pts[i];
      const b = pts[j];
      ePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      ePhase.push(ph, ph);
      eEnd.push(0, 1);
    }
  }

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
  edgeGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(ePhase, 1));
  edgeGeo.setAttribute('aEnd', new THREE.Float32BufferAttribute(eEnd, 1));
  edgeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RADIUS * 2);

  const edgeMat = new THREE.ShaderMaterial({
    uniforms: ctx.uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: EDGE_VERT,
    fragmentShader: EDGE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const nodes = new THREE.Points(nodeGeo, nodeMat);
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  nodes.frustumCulled = false;
  edges.frustumCulled = false;

  const root = new THREE.Group();
  root.add(edges, nodes);

  return {
    root,
    backdrop: 'gradient',
    cameraZ: 7.0,
    field: {
      ...DEFAULT_FIELD,
      count: 55000,
      shape: 'sphere',
      spread: 4.0,
      curlScale: 0.34,
      curlSpeed: 0.03,
      curlAmp: 0.4,
      size: 1.4,
      opacity: 0.24,
      beatKick: 0.0, // a 40 Hz il campo NON pulsa: pulsano solo nodi e archi
      audioAmp: 0.35,
    },
    update(s) {
      root.rotation.y += s.dt * 0.05 * (ctx.calm ? 0.3 : 1);
      root.rotation.x = Math.sin(s.time * 0.045) * 0.2;
    },
    dispose() {
      nodeGeo.dispose();
      edgeGeo.dispose();
      nodeMat.dispose();
      edgeMat.dispose();
    },
  };
}
