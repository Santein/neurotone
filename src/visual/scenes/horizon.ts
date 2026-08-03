import * as THREE from 'three';
import { UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

/* SOMNUS: la scena non "finisce", si spegne. Tutto qui è moltiplicato per un fattore
   che decade con `uProgress`, così negli ultimi minuti lo schermo è già nero mentre
   l'audio sta ancora scendendo. */

const BAND_VERT = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BAND_FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying vec2 vUv;

void main(){
  float fade = 1.0 - smoothstep(0.1, 0.92, uProgress);
  float band = exp(-abs(vUv.y - 0.5) * 26.0);
  float across = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

  vec3 col = mix(uCore, uGlow, 0.25 + 0.35 * uLowMid);
  float a = band * across * fade * (0.16 + 0.14 * uRms);
  gl_FragColor = vec4(col, a);
}
`;

export function createHorizon(ctx: SceneContext): SceneModule {
  const geo = new THREE.PlaneGeometry(18, 3.2);
  const mat = new THREE.ShaderMaterial({
    uniforms: ctx.uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: BAND_VERT,
    fragmentShader: BAND_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const band = new THREE.Mesh(geo, mat);
  band.position.set(0, -0.2, -2);

  const root = new THREE.Group();
  root.add(band);

  return {
    root,
    backdrop: 'horizon',
    cameraZ: 6.0,
    field: {
      ...DEFAULT_FIELD,
      count: 45000,
      shape: 'column',
      spread: 4.4,
      curlScale: 0.22,
      curlSpeed: 0.012,
      curlAmp: 0.45,
      size: 1.5,
      opacity: 0.22,
      beatKick: 0.02,
      audioAmp: 0.25,
      drift: 0.06,
    },
    update(s) {
      root.rotation.y = Math.sin(s.time * 0.012) * 0.06;
      // il campo si spegne insieme al resto
      root.visible = s.progress < 0.985;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
