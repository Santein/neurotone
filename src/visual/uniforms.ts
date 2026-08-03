import * as THREE from 'three';
import type { Compound } from '../data/compounds';

export interface VisualUniforms {
  uTime: { value: number };
  /** Parte frazionaria della fase del battimento, 0–1. Esatta, presa dal clock audio. */
  uBeat: { value: number };
  uBass: { value: number };
  uLowMid: { value: number };
  uMid: { value: number };
  uHigh: { value: number };
  uRms: { value: number };
  uProgress: { value: number };
  /** 1 = visual calmo: niente pulsazioni sopra 1 Hz, moto ridotto. */
  uCalm: { value: number };
  uCore: { value: THREE.Color };
  uGlow: { value: THREE.Color };
  uDeep: { value: THREE.Color };
  uResolution: { value: THREE.Vector2 };
}

export function createUniforms(compound: Compound, calm: boolean): VisualUniforms {
  return {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uBass: { value: 0 },
    uLowMid: { value: 0 },
    uMid: { value: 0 },
    uHigh: { value: 0 },
    uRms: { value: 0 },
    uProgress: { value: 0 },
    uCalm: { value: calm ? 1 : 0 },
    uCore: { value: new THREE.Color(compound.palette.core) },
    uGlow: { value: new THREE.Color(compound.palette.glow) },
    uDeep: { value: new THREE.Color(compound.palette.deep) },
    uResolution: { value: new THREE.Vector2(1, 1) },
  };
}

/**
 * Cap di sicurezza sul flicker.
 *
 * `uBeat` arriva fino a 40 Hz. Portarlo su una superficie estesa produrrebbe uno sfarfallio
 * a schermo intero — un rischio reale per l'epilessia fotosensibile, non un dettaglio estetico.
 * Questa funzione restituisce l'impulso attenuato da usare su tutto ciò che è grande:
 * lo lascia intatto sotto i 4 Hz e lo comprime progressivamente sopra.
 */
export function safePulse(beatFrac: number, beatHz: number, calm: boolean): number {
  const raw = Math.pow(1 - Math.abs(beatFrac * 2 - 1), 2);
  if (calm) return 0.04 * raw;
  const attenuation = beatHz <= 3 ? 1 : Math.max(0.08, 3 / beatHz);
  return raw * attenuation;
}
