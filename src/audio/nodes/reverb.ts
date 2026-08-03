/**
 * Risposta all'impulso generata proceduralmente: rumore stereo con inviluppo esponenziale,
 * più un pre-delay e un taglio delle alte per non ottenere una coda metallica.
 * Nessun file .wav nel repository.
 */
export function createImpulseResponse(
  ctx: BaseAudioContext,
  seconds = 3.6,
  decay = 3.2,
): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const preDelay = Math.floor(rate * 0.012);
  const buf = ctx.createBuffer(2, len, rate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      if (i < preDelay) {
        out[i] = 0;
        continue;
      }
      const t = (i - preDelay) / (len - preDelay);
      const env = Math.pow(1 - t, decay);
      // lowpass a un polo che si chiude con la coda: le alte muoiono prima delle basse
      const cut = 0.32 - 0.24 * t;
      lp += cut * ((Math.random() * 2 - 1) - lp);
      out[i] = lp * env;
    }
  }

  return buf;
}
