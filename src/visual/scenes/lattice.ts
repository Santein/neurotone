import * as THREE from 'three';
import { SIMPLEX3, UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

const VERT = /* glsl */ `
${UNIFORM_BLOCK}
attribute float aT;
attribute float aAxis;
varying float vT;
varying float vAxis;
${SIMPLEX3}

void main(){
  vec3 p = position;
  float wobble = snoise(p * 0.25 + vec3(0.0, 0.0, uTime * 0.05)) * 0.10;
  p += normalize(p + 0.0001) * wobble * (1.0 - uCalm * 0.7);

  vT = aT;
  vAxis = aAxis;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying float vT;
varying float vAxis;

void main(){
  float speed = 0.22 + 0.30 * uMid;
  // tre correnti sfasate, una per asse: il reticolo non lampeggia in blocco
  float phase = vT * 1.6 - uTime * speed - vAxis * 0.33 - uBeat * 0.12;
  float w = fract(phase);
  float pulse = pow(1.0 - abs(w * 2.0 - 1.0), 9.0);

  float base = 0.10 + 0.08 * uLowMid;
  float amt = base + pulse * (0.85 - uCalm * 0.55) * (0.45 + 0.55 * uRms);

  vec3 col = mix(uDeep * 2.0, uCore, amt);
  col = mix(col, uGlow, pow(pulse, 3.0) * 0.7);

  gl_FragColor = vec4(col, clamp(amt * 1.5, 0.05, 1.0));
}
`;

export function createLattice(ctx: SceneContext): SceneModule {
  const N = 8;
  const step = 0.72;
  const half = ((N - 1) * step) / 2;

  const verts: number[] = [];
  const ts: number[] = [];
  const axes: number[] = [];

  const at = (i: number, j: number, k: number): [number, number, number] => [
    i * step - half,
    j * step - half,
    k * step - half,
  ];

  // un segmento per ogni coppia adiacente lungo i tre assi
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        const a = at(i, j, k);
        if (i < N - 1) {
          const b = at(i + 1, j, k);
          verts.push(...a, ...b);
          ts.push(i / N, (i + 1) / N);
          axes.push(0, 0);
        }
        if (j < N - 1) {
          const b = at(i, j + 1, k);
          verts.push(...a, ...b);
          ts.push(j / N, (j + 1) / N);
          axes.push(1, 1);
        }
        if (k < N - 1) {
          const b = at(i, j, k + 1);
          verts.push(...a, ...b);
          ts.push(k / N, (k + 1) / N);
          axes.push(2, 2);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1));
  geo.setAttribute('aAxis', new THREE.Float32BufferAttribute(axes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: ctx.uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lines = new THREE.LineSegments(geo, mat);
  const root = new THREE.Group();
  root.add(lines);

  return {
    root,
    backdrop: 'gradient',
    cameraZ: 7.4,
    field: {
      ...DEFAULT_FIELD,
      count: 70000,
      shape: 'box',
      spread: 3.0,
      curlScale: 0.55,
      curlSpeed: 0.03,
      curlAmp: 0.28,
      size: 1.7,
      opacity: 0.34,
      beatKick: 0.05,
    },
    update(s) {
      root.rotation.y += s.dt * (0.045 + s.mid * 0.05) * (ctx.calm ? 0.3 : 1);
      root.rotation.x = Math.sin(s.time * 0.07) * 0.16;
      const k = 1 + s.safe * 0.02 + s.bass * 0.03;
      root.scale.setScalar(k);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
