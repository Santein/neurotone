import * as THREE from 'three';
import { CURL, SIMPLEX3, UNIFORM_BLOCK } from './glsl/common';
import type { VisualUniforms } from './uniforms';

export type FieldShape = 'sphere' | 'shell' | 'disc' | 'column' | 'box';

export interface ParticleParams {
  count: number;
  shape: FieldShape;
  spread: number;
  curlScale: number;
  curlSpeed: number;
  curlAmp: number;
  size: number;
  opacity: number;
  /** Quanto l'impulso del battimento dilata il campo. */
  beatKick: number;
  /** Quanto le bande audio modulano l'ampiezza del curl. */
  audioAmp: number;
  /** Deriva costante lungo Y (usata da `horizon`). */
  drift: number;
}

export const DEFAULT_FIELD: ParticleParams = {
  count: 120000,
  shape: 'sphere',
  spread: 3.2,
  curlScale: 0.42,
  curlSpeed: 0.045,
  curlAmp: 0.55,
  size: 2.1,
  opacity: 0.5,
  beatKick: 0.06,
  audioAmp: 0.5,
  drift: 0,
};

const VERT = /* glsl */ `
${UNIFORM_BLOCK}
uniform float uSize;
uniform float uPixelRatio;
uniform float uCurlScale;
uniform float uCurlSpeed;
uniform float uCurlAmp;
uniform float uBeatKick;
uniform float uAudioAmp;
uniform float uDrift;

attribute float aRand;
attribute float aBand;

varying float vGlowMix;
varying float vAlpha;

${SIMPLEX3}
${CURL}

void main(){
  vec3 seed = position;

  float t = uTime * uCurlSpeed * mix(1.0, 0.35, uCalm);
  float amp = uCurlAmp * (1.0 + uAudioAmp * (uBass * 0.7 + uMid * 0.5));

  vec3 flow = curl(seed * uCurlScale, t) * amp;

  // L'impulso del battimento dilata il campo dal centro. Su una nuvola di punti
  // sottili questo non produce variazione di luminanza a schermo intero.
  float kick = uBeatKick * pow(1.0 - abs(uBeat * 2.0 - 1.0), 3.0) * (1.0 - uCalm * 0.85);
  vec3 p = seed + flow + normalize(seed + 0.0001) * kick;

  p.y += mod(uDrift * uTime + aRand * 12.0, 12.0) * step(0.001, uDrift) * -1.0;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float dist = -mv.z;
  float band = mix(0.35, 1.0, aBand);

  // Tetto sulla dimensione. Senza, una particella che passa vicino alla camera
  // esplode fino a coprire mezzo schermo: con blending additivo e 70k punti il
  // costo di riempimento diventa enorme e — soprattutto — varia da frame a frame,
  // che è esattamente ciò che si percepisce come scatto.
  gl_PointSize = min(
    uSize * uPixelRatio * band * (1.0 + uRms * 0.8) * (14.0 / max(dist, 0.6)),
    10.0 * uPixelRatio
  );

  vGlowMix = clamp(aBand * 0.6 + uHigh * 0.5 + kick * 3.0, 0.0, 1.0);
  vAlpha = smoothstep(28.0, 3.0, dist) * mix(0.35, 1.0, aRand);
}
`;

const FRAG = /* glsl */ `
${UNIFORM_BLOCK}
uniform float uOpacity;

varying float vGlowMix;
varying float vAlpha;

void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = dot(uv, uv);
  if (d > 0.25) discard;

  float falloff = pow(1.0 - d * 4.0, 2.2);
  vec3 col = mix(uCore, uGlow, vGlowMix);
  col = mix(uDeep * 1.5, col, 0.15 + 0.85 * falloff);

  float a = falloff * vAlpha * uOpacity * (1.0 - uProgress * 0.0);
  gl_FragColor = vec4(col, a);
}
`;

function seedPositions(count: number, shape: FieldShape, spread: number): Float32Array {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;
    const r = Math.random();

    if (shape === 'sphere' || shape === 'shell') {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rad = shape === 'shell' ? spread * (0.86 + 0.14 * r) : spread * Math.cbrt(r);
      x = rad * s * Math.cos(th);
      y = rad * s * Math.sin(th);
      z = rad * u;
    } else if (shape === 'disc') {
      const th = Math.random() * Math.PI * 2;
      const rad = spread * Math.sqrt(r);
      x = rad * Math.cos(th);
      y = (Math.random() - 0.5) * spread * 0.22;
      z = rad * Math.sin(th);
    } else if (shape === 'column') {
      const th = Math.random() * Math.PI * 2;
      const rad = spread * 0.6 * Math.sqrt(Math.random());
      x = rad * Math.cos(th);
      y = (Math.random() - 0.5) * spread * 2.6;
      z = rad * Math.sin(th);
    } else {
      x = (Math.random() - 0.5) * spread * 2;
      y = (Math.random() - 0.5) * spread * 2;
      z = (Math.random() - 0.5) * spread * 2;
    }

    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
  }
  return pos;
}

/**
 * Campo di particelle senza stato: la posizione di ogni punto è una funzione pura
 * di (seme, tempo), calcolata nel vertex shader. Niente ping-pong su render target,
 * niente dipendenze aggiuntive, e 120k punti restano sostenibili su GPU integrata.
 */
export class ParticleField {
  readonly points: THREE.Points;
  private geo: THREE.BufferGeometry;
  private mat: THREE.ShaderMaterial;
  private full: number;

  constructor(shared: VisualUniforms, params: ParticleParams, pixelRatio: number) {
    const count = params.count;
    this.full = count;

    const rand = new Float32Array(count);
    const band = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      rand[i] = Math.random();
      band[i] = Math.pow(Math.random(), 2.4);
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute(
      'position',
      new THREE.BufferAttribute(seedPositions(count, params.shape, params.spread), 3),
    );
    this.geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    this.geo.setAttribute('aBand', new THREE.BufferAttribute(band, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), params.spread * 4);

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        uSize: { value: params.size },
        uPixelRatio: { value: pixelRatio },
        uCurlScale: { value: params.curlScale },
        uCurlSpeed: { value: params.curlSpeed },
        uCurlAmp: { value: params.curlAmp },
        uBeatKick: { value: params.beatKick },
        uAudioAmp: { value: params.audioAmp },
        uDrift: { value: params.drift },
        uOpacity: { value: params.opacity },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
  }

  setPixelRatio(v: number): void {
    this.mat.uniforms.uPixelRatio.value = v;
  }

  /** Degrado di qualità: si disegna una frazione dei punti, senza ricostruire nulla. */
  setQuality(fraction: number): void {
    this.geo.setDrawRange(0, Math.floor(this.full * fraction));
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
