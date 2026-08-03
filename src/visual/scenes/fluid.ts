import * as THREE from 'three';
import { FBM, SIMPLEX3, UNIFORM_BLOCK } from '../glsl/common';
import { DEFAULT_FIELD } from '../ParticleField';
import type { SceneContext, SceneModule } from './types';

const VERT = /* glsl */ `
${UNIFORM_BLOCK}
uniform float uRadius;
varying vec3 vNormalW;
varying vec3 vViewDir;
varying float vDisp;
${SIMPLEX3}
${FBM}

void main(){
  vec3 n = normalize(position);
  float t = uTime * mix(0.10, 0.035, uCalm);

  // due ottave a velocità diverse: la superficie non torna mai sulla stessa forma
  float d  = fbm(n * 1.35 + vec3(0.0, 0.0, t));
  d += 0.30 * snoise(n * 3.1 - vec3(t * 0.7, 0.0, 0.0));

  float swell = 1.0 + uBass * 0.10 + uRms * 0.07;
  // ampiezza contenuta: oltre ~0.2 il rumore sbilancia la massa da un lato
  // e la sfera smette di leggersi come un corpo centrato
  float amp = 0.16 * mix(1.0, 0.45, uCalm);
  vec3 p = n * uRadius * swell * (1.0 + d * amp);

  vDisp = d;
  vNormalW = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
${UNIFORM_BLOCK}
varying vec3 vNormalW;
varying vec3 vViewDir;
varying float vDisp;

void main(){
  float fres = pow(1.0 - clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0), 2.6);

  vec3 body = mix(uDeep * 0.7, uDeep * 1.8, smoothstep(-0.7, 0.9, vDisp));
  vec3 col = body + uCore * fres * (0.40 + 0.35 * uLowMid);
  col += uGlow * pow(fres, 4.0) * 0.35 * (0.3 + 0.7 * uMid);

  // il corpo resta quasi trasparente: quello che si vede è il bordo
  float a = clamp(0.10 + fres * 0.62, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}
`;

export function createFluid(ctx: SceneContext): SceneModule {
  const geo = new THREE.IcosahedronGeometry(1, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...(ctx.uniforms as unknown as Record<string, THREE.IUniform>),
      uRadius: { value: 1.5 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    // FrontSide: con DoubleSide le due superfici sommano l'alpha e la massa
    // diventa una macchia piatta invece di un volume
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  const root = new THREE.Group();
  root.add(mesh);

  return {
    root,
    backdrop: 'gradient',
    cameraZ: 6.0,
    field: {
      ...DEFAULT_FIELD,
      count: 90000,
      shape: 'shell',
      spread: 3.4,
      curlScale: 0.30,
      curlSpeed: 0.026,
      curlAmp: 0.75,
      size: 2.0,
      opacity: 0.38,
      beatKick: 0.03,
      audioAmp: 0.35,
    },
    update(s) {
      // tutto molto lento: è il composto della calma, non deve chiedere attenzione
      root.rotation.y += s.dt * 0.035 * (ctx.calm ? 0.3 : 1);
      root.rotation.z = Math.sin(s.time * 0.05) * 0.1;
      root.scale.setScalar(1 + s.safe * 0.012);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
