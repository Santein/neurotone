import type { NoiseColor } from '../../data/compounds';

/**
 * Rumore generato in JS, non filtrato a posteriori: il rosa usa il filtro di Paul Kellet
 * (approssimazione a −3 dB/ottava molto vicina), il bruno un integratore con perdita.
 * I due canali sono decorrelati — su cuffia il letto risulta largo invece che al centro.
 */
export function createNoiseBuffer(ctx: BaseAudioContext, color: NoiseColor, seconds = 6): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let brown = 0;

    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;

      if (color === 'white') {
        out[i] = white * 0.6;
      } else if (color === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      } else {
        brown = (brown + white * 0.02) / 1.02;
        out[i] = brown * 3.2;
      }
    }

    // Crossfade sul giro del loop: senza, il punto di ricongiunzione produce un click udibile.
    const fade = Math.min(2048, Math.floor(len / 8));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      out[i] = out[i] * t + out[len - fade + i] * (1 - t);
    }
  }

  return buf;
}
