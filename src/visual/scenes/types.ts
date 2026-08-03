import type * as THREE from 'three';
import type { Compound } from '../../data/compounds';
import type { BackdropVariant } from '../Backdrop';
import type { ParticleParams } from '../ParticleField';
import type { VisualUniforms } from '../uniforms';

export interface SceneContext {
  uniforms: VisualUniforms;
  compound: Compound;
  calm: boolean;
}

export interface FrameState {
  dt: number;
  time: number;
  /** Parte frazionaria della fase del battimento. */
  beat: number;
  beatHz: number;
  progress: number;
  bass: number;
  mid: number;
  high: number;
  rms: number;
  /** Impulso già limitato dal cap sul flicker: usalo per tutto ciò che è grande. */
  safe: number;
}

export interface SceneModule {
  root: THREE.Object3D;
  field: ParticleParams;
  backdrop: BackdropVariant;
  cameraZ: number;
  /** Tetto sul pixel ratio, per le scene con costo per pixel elevato (raymarching). */
  dprCap?: number;
  update(s: FrameState): void;
  dispose(): void;
}
