import { clamp, damp } from '../lib/util';

export interface AudioFrame {
  bass: number;
  lowMid: number;
  mid: number;
  high: number;
  rms: number;
}

/**
 * I composti sono quasi tutti sotto il kilohertz: con una suddivisione a bande larghe
 * i registri alti resterebbero costantemente a zero e metà del visual sarebbe morta.
 * Le soglie sono strette in basso, e ogni banda è normalizzata su un inseguitore di
 * picco con decadimento lento — così ogni composto usa l'intera scala 0–1.
 */
const BANDS: Array<[number, number]> = [
  [1, 5],   // ~86–430 Hz   portanti, fondamentali del pad
  [5, 15],  // ~430–1.3k    corpo del pad
  [15, 48], // ~1.3k–4.1k   armoniche, rumore rosa
  [48, 150], // ~4.1k–13k   aria
];

const PEAK_FLOOR = 0.04;
const PEAK_DECAY = 0.06;

export class AudioAnalysis {
  // Niente annotazione esplicita: `getByteFrequencyData` vuole un Uint8Array su
  // ArrayBuffer non condiviso, e l'inferenza da `new ArrayBuffer` lo garantisce
  // sia con le lib TypeScript vecchie sia con quelle nuove.
  private freq = new Uint8Array(new ArrayBuffer(256));
  private time = new Uint8Array(new ArrayBuffer(256));
  private peaks = [PEAK_FLOOR, PEAK_FLOOR, PEAK_FLOOR, PEAK_FLOOR];
  private smooth: AudioFrame = { bass: 0, lowMid: 0, mid: 0, high: 0, rms: 0 };

  constructor(private analyser: AnalyserNode | null) {
    this.setAnalyser(analyser);
  }

  setAnalyser(analyser: AnalyserNode | null): void {
    this.analyser = analyser;
    if (analyser && this.freq.length !== analyser.frequencyBinCount) {
      const n = analyser.frequencyBinCount;
      this.freq = new Uint8Array(new ArrayBuffer(n));
      this.time = new Uint8Array(new ArrayBuffer(n));
    }
  }

  sample(dt: number): AudioFrame {
    const a = this.analyser;
    if (!a) {
      const s = this.smooth;
      s.bass = damp(s.bass, 0, 0.06, dt);
      s.lowMid = damp(s.lowMid, 0, 0.06, dt);
      s.mid = damp(s.mid, 0, 0.06, dt);
      s.high = damp(s.high, 0, 0.06, dt);
      s.rms = damp(s.rms, 0, 0.06, dt);
      return s;
    }

    a.getByteFrequencyData(this.freq);
    a.getByteTimeDomainData(this.time);

    const raw: number[] = [];
    for (let b = 0; b < BANDS.length; b++) {
      const [lo, hi] = BANDS[b];
      const end = Math.min(hi, this.freq.length);
      let sum = 0;
      let n = 0;
      for (let i = lo; i < end; i++) {
        sum += this.freq[i];
        n++;
      }
      const v = n > 0 ? sum / n / 255 : 0;
      this.peaks[b] = Math.max(v, this.peaks[b] - PEAK_DECAY * dt, PEAK_FLOOR);
      raw.push(clamp(v / this.peaks[b], 0, 1));
    }

    let sq = 0;
    for (let i = 0; i < this.time.length; i++) {
      const v = (this.time[i] - 128) / 128;
      sq += v * v;
    }
    const rms = clamp(Math.sqrt(sq / this.time.length) * 3.4, 0, 1);

    const s = this.smooth;
    s.bass = damp(s.bass, raw[0], 0.12, dt);
    s.lowMid = damp(s.lowMid, raw[1], 0.12, dt);
    s.mid = damp(s.mid, raw[2], 0.14, dt);
    s.high = damp(s.high, raw[3], 0.16, dt);
    s.rms = damp(s.rms, rms, 0.1, dt);
    return s;
  }
}
