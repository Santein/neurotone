import * as THREE from 'three';
import { SIMPLEX3, UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

/* Il corpo della scena è il raymarching nel backdrop. Qui sopra restano solo
   dei granuli luminosi sparsi, che danno una scala e un davanti alla nube. */

const MOTE_VERT = /* glsl */ `
${UNIFORM_BLOCK}
uniform float uPixelRatio;
attribute float aRand;
varying float vShine;
${SIMPLEX3}

void main(){
  vec3 p = position;
  float t = uTime * 0.02 * mix(1.0, 0.4, uCalm);
  p += vec3(
    snoise(p * 0.22 + vec3(t, 0.0, 0.0)),
    snoise(p * 0.22 + vec3(0.0, t, 7.0)),
    snoise(p * 0.22 + vec3(0.0, 0.0, t + 19.0))
  ) * 0.9;

  // scintillio molto lento e sfasato per granulo: theta è 5–8 Hz, non deve battere a vista
  vShine = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.5 + aRand * 40.0), 3.0);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.4 + aRand * 3.2) * vShine * uPixelRatio * (12.0 / max(-mv.z, 0.8));
}
`;

const MOTE_FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying float vShine;

void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = dot(uv, uv);
  if (d > 0.25) discard;
  float f = pow(1.0 - d * 4.0, 2.6);
  vec3 col = mix(uCore, uGlow, vShine);
  gl_FragColor = vec4(col, f * vShine * (0.22 + 0.35 * uHigh));
}
`;

export function createNebula(ctx: SceneContext): SceneModule {
  const N = 2600;
  const pos = new Float32Array(N * 3);
  const rand = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = 1.2 + 3.0 * Math.cbrt(Math.random());
    pos[i * 3] = r * s * Math.cos(th);
    pos[i * 3 + 1] = r * s * Math.sin(th);
    pos[i * 3 + 2] = r * u;
    rand[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...(ctx.uniforms as unknown as Record<string, THREE.IUniform>),
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    },
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const motes = new THREE.Points(geo, mat);
  motes.frustumCulled = false;

  const root = new THREE.Group();
  root.add(motes);

  return {
    root,
    backdrop: 'nebula',
    cameraZ: 6.6,
    // il raymarch è l'unica cosa costosa per pixel di tutto il progetto
    dprCap: 1,
    field: {
      ...DEFAULT_FIELD,
      count: 75000,
      shape: 'sphere',
      spread: 4.6,
      curlScale: 0.2,
      curlSpeed: 0.02,
      curlAmp: 1.0,
      size: 1.6,
      opacity: 0.2,
      beatKick: 0.05,
      audioAmp: 0.7,
    },
    update(s) {
      root.rotation.y += s.dt * 0.02 * (ctx.calm ? 0.3 : 1);
      root.rotation.x = Math.sin(s.time * 0.03) * 0.25;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
