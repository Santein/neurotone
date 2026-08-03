import * as THREE from 'three';
import { FBM, FBM2, SIMPLEX3, UNIFORM_BLOCK } from './glsl/common';
import type { VisualUniforms } from './uniforms';

export type BackdropVariant = 'gradient' | 'nebula' | 'horizon';

/** Quad a schermo intero: nessuna proiezione, profondità fissata al fondo del buffer. */
const VERT = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

const HEAD = /* glsl */ `
${UNIFORM_BLOCK}
uniform vec2 uResolution;
varying vec2 vUv;
${SIMPLEX3}
${FBM}

// dithering ordinato: senza, i gradienti scuri mostrano banding evidente su OLED
float dither(vec2 p){
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
}
`;

const GRADIENT = /* glsl */ `
${HEAD}
void main(){
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);

  float n = fbm(vec3(p * 1.6, uTime * 0.012));
  float radial = 1.0 - length(p * vec2(0.9, 1.15));

  float glowAmt = smoothstep(-0.25, 1.0, radial + n * 0.28);
  glowAmt *= 0.55 + 0.45 * uRms;

  vec3 col = mix(vec3(0.02, 0.02, 0.024), uDeep, clamp(glowAmt, 0.0, 1.0));
  col += uCore * pow(max(glowAmt, 0.0), 4.0) * 0.10 * (0.6 + 0.4 * uLowMid);

  gl_FragColor = vec4(col + dither(gl_FragCoord.xy), 1.0);
}
`;

/** Raymarching volumetrico: la nebulosa deve avere spessore, non essere un gradiente. */
const NEBULA = /* glsl */ `
${HEAD}
${FBM2}

float density(vec3 p){
  float d = fbm2(p * 0.9 + vec3(0.0, 0.0, uTime * 0.02));
  d += 0.5 * fbm2(p * 2.3 - vec3(uTime * 0.014, 0.0, 0.0));
  float shell = 1.0 - smoothstep(0.4, 2.1, length(p));
  return max(0.0, d * shell);
}

void main(){
  vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0) * 2.0;

  vec3 ro = vec3(0.0, 0.0, -3.4);
  vec3 rd = normalize(vec3(p, 1.6));

  float rot = uTime * 0.018;
  mat2 m = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
  rd.xz = m * rd.xz;
  ro.xz = m * ro.xz;

  vec3 acc = vec3(0.0);
  float trans = 1.0;
  float t = 1.2;

  const int STEPS = 26;
  for (int i = 0; i < STEPS; i++){
    vec3 pos = ro + rd * t;
    float d = density(pos) * (0.6 + 0.8 * uBass);
    if (d > 0.001){
      float a = d * 0.145;
      vec3 col = mix(uDeep * 2.2, uCore, smoothstep(0.0, 1.1, d));
      col = mix(col, uGlow, pow(max(d - 0.55, 0.0), 2.0) * (0.4 + uHigh));
      acc += col * a * trans;
      trans *= 1.0 - a;
      if (trans < 0.02) break;
    }
    t += 0.145;
  }

  acc += uDeep * 0.35 * (1.0 - length(p) * 0.35);
  gl_FragColor = vec4(acc + dither(gl_FragCoord.xy), 1.0);
}
`;

/** Orizzonte che si spegne con la sessione: alla fine lo schermo è nero. */
const HORIZON = /* glsl */ `
${HEAD}
void main(){
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);

  float fade = 1.0 - smoothstep(0.15, 0.98, uProgress);

  float h = p.y + 0.06 * fbm(vec3(p.x * 2.4, 0.0, uTime * 0.02));
  float sky = smoothstep(-0.02, 0.55, h);
  float ground = smoothstep(0.02, -0.5, h);

  float band = exp(-abs(h) * 22.0);

  vec3 col = mix(vec3(0.015), uDeep, sky * 0.9);
  col += uCore * band * 0.30 * fade * (0.5 + 0.5 * uLowMid);
  col = mix(col, vec3(0.008, 0.008, 0.012), ground * 0.85);
  col *= fade;

  gl_FragColor = vec4(col + dither(gl_FragCoord.xy), 1.0);
}
`;

const SOURCES: Record<BackdropVariant, string> = {
  gradient: GRADIENT,
  nebula: NEBULA,
  horizon: HORIZON,
};

export class Backdrop {
  readonly mesh: THREE.Mesh;
  private geo: THREE.PlaneGeometry;
  private mat: THREE.ShaderMaterial;

  constructor(shared: VisualUniforms, variant: BackdropVariant) {
    this.geo = new THREE.PlaneGeometry(2, 2);
    this.mat = new THREE.ShaderMaterial({
      uniforms: shared as unknown as Record<string, THREE.IUniform>,
      vertexShader: VERT,
      fragmentShader: SOURCES[variant],
      depthWrite: false,
      depthTest: false,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -100;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
