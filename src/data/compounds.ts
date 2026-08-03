export type Band = 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma';
export type NoiseColor = 'white' | 'pink' | 'brown';
export type Mode = 'binaural' | 'isochronic' | 'both';
export type Evidence = 'esplorativa' | 'preliminare' | 'moderata';
export type SceneId = 'lattice' | 'fluid' | 'flow' | 'graph' | 'nebula' | 'horizon';

export interface Compound {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  /** Analogo farmacologico — è un'analogia funzionale, non un'equivalenza. */
  analog: string;
  claim: string;
  band: Band;
  /** Battimento di entrainment in Hz: parte da `start`, sale/scende a `target` in `rampMin` minuti. */
  beat: { start: number; target: number; rampMin: number };
  /** Frequenza verso cui scende il battimento negli ultimi 90 s (fase di taper). */
  taperTo: number;
  /** Portante in Hz. */
  carrier: number;
  mode: Mode;
  noise: { color: NoiseColor; gain: number };
  pad: {
    /** Fondamentale in Hz. */
    root: number;
    /** Intervalli in semitoni sopra la fondamentale. */
    intervals: number[];
    /** Detune in cents applicato a coppie di voci. */
    detune: number;
    /** Cutoff del lowpass in Hz. */
    lpf: number;
    /** Quota di riverbero, 0–1. */
    reverb: number;
    gain: number;
  };
  /** Pacer respiratorio opzionale: secondi per fase (inspira, trattieni, espira, pausa). */
  pacer?: { in: number; hold: number; out: number; rest: number };
  durations: number[];
  evidence: Evidence;
  mechanism: string;
  evidenceNote: string;
  warnings: string[];
  palette: { core: string; glow: string; deep: string };
  scene: SceneId;
}

export const BAND_HZ: Record<Band, string> = {
  delta: '0.5–4 Hz',
  theta: '4–8 Hz',
  alpha: '8–13 Hz',
  beta: '13–30 Hz',
  gamma: '30–100 Hz',
};

export const BAND_STATE: Record<Band, string> = {
  delta: 'sonno profondo',
  theta: 'ipnagogia, pensiero diffuso',
  alpha: 'rilassamento vigile',
  beta: 'attenzione focalizzata',
  gamma: 'binding percettivo, memoria',
};

const COMMON_WARNINGS = [
  'Non è un dispositivo medico e non sostituisce alcuna terapia.',
  'Non usare durante la guida o l’uso di macchinari.',
  'In caso di epilessia fotosensibile, attiva “Visual calmo” o tieni lo schermo spento.',
];

export const COMPOUNDS: Compound[] = [
  {
    id: 'claritas',
    code: 'NT-01',
    name: 'CLARITAS',
    subtitle: 'Attenzione sostenuta',
    analog: 'Caffeina + L-teanina',
    claim: 'Lucidità stabile, senza il bordo nervoso dello stimolante.',
    band: 'beta',
    beat: { start: 14, target: 18, rampMin: 6 },
    taperTo: 10,
    carrier: 220,
    mode: 'both',
    noise: { color: 'brown', gain: 0.1 },
    pad: { root: 110, intervals: [0, 7, 12, 19], detune: 6, lpf: 1100, reverb: 0.22, gain: 0.16 },
    durations: [10, 20, 30, 45, 60],
    evidence: 'preliminare',
    mechanism:
      'Battimento in banda beta, con salita graduale da 14 a 18 Hz nei primi sei minuti. La banda beta accompagna gli stati di attenzione focalizzata ed elaborazione attiva. Il letto di rumore bruno e la portante bassa mascherano il rumore ambientale senza aggiungere contenuto informativo che competa con il compito.',
    evidenceNote:
      'La banda beta è associata all’attenzione focalizzata, ma gli studi di entrainment in questa banda sono meno numerosi e meno concordi di quelli in gamma. Trattalo come un supporto di mascheramento con una plausibile componente ritmica.',
    warnings: COMMON_WARNINGS,
    palette: { core: '#5FE6FF', glow: '#B8F4FF', deep: '#0A2A33' },
    scene: 'lattice',
  },
  {
    id: 'serenum',
    code: 'NT-02',
    name: 'SERENUM',
    subtitle: 'Calma vigile',
    analog: 'L-teanina, Ashwagandha',
    claim: 'Abbassa l’attivazione senza spegnere la vigilanza.',
    band: 'alpha',
    beat: { start: 12, target: 9, rampMin: 8 },
    taperTo: 8.5,
    carrier: 180,
    mode: 'binaural',
    noise: { color: 'pink', gain: 0.14 },
    pad: { root: 90, intervals: [0, 5, 12, 17], detune: 9, lpf: 700, reverb: 0.42, gain: 0.2 },
    pacer: { in: 4, hold: 2, out: 6, rest: 1 },
    durations: [10, 20, 30, 45, 60],
    evidence: 'preliminare',
    mechanism:
      'Discesa lenta dal margine beta al cuore della banda alpha, la firma elettrocorticale del rilassamento vigile. Include un pacer respiratorio: un’onda sonora larga che si gonfia e si ritira su un ciclo 4-2-6-1, più lungo in espirazione che in inspirazione — è l’espirazione prolungata a spostare il bilancio verso il tono parasimpatico.',
    evidenceNote:
      'L’effetto della respirazione a espirazione prolungata sull’attivazione autonomica è ben documentato ed è probabilmente la componente più solida di questo composto. La quota attribuibile al battimento binaurale in sé è meno chiara.',
    warnings: COMMON_WARNINGS,
    palette: { core: '#8FE3B0', glow: '#D6FFE7', deep: '#0C2A20' },
    scene: 'fluid',
  },
  {
    id: 'fluxus',
    code: 'NT-03',
    name: 'FLUXUS',
    subtitle: 'Flow prolungato',
    analog: 'Modafinil (analogo funzionale)',
    claim: 'Una corrente costante, costruita per non finire.',
    band: 'alpha',
    beat: { start: 10, target: 12, rampMin: 12 },
    taperTo: 9,
    carrier: 160,
    mode: 'isochronic',
    noise: { color: 'brown', gain: 0.08 },
    pad: { root: 80, intervals: [0, 7, 14, 24], detune: 4, lpf: 950, reverb: 0.3, gain: 0.18 },
    durations: [20, 30, 45, 60],
    evidence: 'esplorativa',
    mechanism:
      'Si stabilizza sul confine alto della banda alpha, dove il rilassamento incontra l’attivazione. Modalità isocrona: l’impulso di ampiezza è netto e funziona anche in altoparlante. La struttura armonica è aperta — quinte e none, nessuna terza — per non suggerire un colore emotivo che chieda attenzione.',
    evidenceNote:
      'Il "flow" non è una banda EEG e nessun protocollo acustico è dimostrato indurlo. Questo composto è progettato come ambiente di lavoro prolungato: nessuna sorpresa, nessuna struttura da seguire. L’analogia con il modafinil è funzionale, non farmacologica.',
    warnings: COMMON_WARNINGS,
    palette: { core: '#FFB05C', glow: '#FFE0BC', deep: '#2E1704' },
    scene: 'flow',
  },
  {
    id: 'mnemosyne',
    code: 'NT-04',
    name: 'MNEMOSYNE',
    subtitle: 'Codifica e richiamo',
    analog: 'Bacopa monnieri, Lion’s Mane',
    claim: 'Quaranta impulsi al secondo. È qui che l’evidenza è meno debole.',
    band: 'gamma',
    beat: { start: 40, target: 40, rampMin: 3 },
    taperTo: 10,
    carrier: 240,
    mode: 'both',
    noise: { color: 'pink', gain: 0.06 },
    pad: { root: 120, intervals: [0, 7, 12, 16], detune: 3, lpf: 1400, reverb: 0.18, gain: 0.14 },
    durations: [10, 20, 30, 45],
    evidence: 'moderata',
    mechanism:
      'Battimento fisso a 40 Hz, in banda gamma, in modalità binaurale e isocrona insieme. La gamma è associata al binding percettivo e ai processi di memoria. La scena visiva pulsa in fase esatta con il battimento, calcolata analiticamente dal clock audio anziché dedotta dall’analisi spettrale.',
    evidenceNote:
      'È la frequenza con il supporto sperimentale migliore: il training con battimenti a 40 Hz riduce l’attentional blink, e studi pilota riportano effetti su memoria e umore. Va detto che uno studio del 2021 ha osservato il miglioramento comportamentale senza rilevare in EEG l’entrainment neurale atteso — l’effetto potrebbe esserci per un’altra via.',
    warnings: [
      ...COMMON_WARNINGS,
      'La pulsazione visiva a 40 Hz è limitata a elementi piccoli: nessuna variazione di luminanza a schermo intero.',
    ],
    palette: { core: '#FF6BD6', glow: '#FFC4EF', deep: '#2A0A24' },
    scene: 'graph',
  },
  {
    id: 'nebula',
    code: 'NT-05',
    name: 'NEBULA',
    subtitle: 'Pensiero divergente',
    analog: 'Modalità diffusa, ipnagogia',
    claim: 'Allarga il fuoco finché le cose lontane si toccano.',
    band: 'theta',
    beat: { start: 8, target: 5.5, rampMin: 10 },
    taperTo: 7,
    carrier: 136.1,
    mode: 'binaural',
    noise: { color: 'pink', gain: 0.18 },
    pad: { root: 68.05, intervals: [0, 10, 15, 22], detune: 14, lpf: 520, reverb: 0.62, gain: 0.22 },
    durations: [15, 25, 40],
    evidence: 'esplorativa',
    mechanism:
      'Discesa in banda theta, lo stato di confine fra veglia e sonno in cui l’associazione si allenta. Riverbero lungo, filtro chiuso, intonazione volutamente irregolare: gli intervalli non si risolvono, così l’attenzione non trova un appiglio su cui fissarsi.',
    evidenceNote:
      'Il legame fra theta e pensiero divergente è osservato in correlazione, non stabilito come rapporto causale inducibile. Considerala una condizione di lavoro per idee vaghe, non un interruttore per la creatività.',
    warnings: [
      ...COMMON_WARNINGS,
      'Può indurre sonnolenza: non usare quando devi restare all’erta.',
    ],
    palette: { core: '#B08CFF', glow: '#E3D6FF', deep: '#190A33' },
    scene: 'nebula',
  },
  {
    id: 'somnus',
    code: 'NT-06',
    name: 'SOMNUS',
    subtitle: 'Discesa al sonno',
    analog: 'Melatonina, glicina',
    claim: 'Una discesa lunga, che si spegne da sola.',
    band: 'delta',
    beat: { start: 6, target: 2, rampMin: 15 },
    taperTo: 1.2,
    carrier: 110,
    mode: 'binaural',
    noise: { color: 'brown', gain: 0.22 },
    pad: { root: 55, intervals: [0, 7, 12, 19], detune: 5, lpf: 380, reverb: 0.5, gain: 0.2 },
    pacer: { in: 4, hold: 4, out: 8, rest: 2 },
    durations: [20, 45, 90],
    evidence: 'preliminare',
    mechanism:
      'Rampa discendente da theta a delta lungo quindici minuti, poi mantenimento. La portante scende a 110 Hz e il rumore bruno si alza per coprire l’ambiente. La scena si oscura progressivamente con la sessione: alla fine lo schermo è nero prima che l’audio finisca.',
    evidenceNote:
      'Il rumore a bassa frequenza ha un supporto discreto come mascheratore per l’addormentamento. La componente di entrainment in delta è più speculativa: sotto i 4 Hz il battimento binaurale è difficile da percepire e più difficile da studiare.',
    warnings: [
      ...COMMON_WARNINGS,
      'Non addormentarti con le cuffie in-ear: rischio di lesione da pressione e di occlusione.',
    ],
    palette: { core: '#5A7CFF', glow: '#C3CEFF', deep: '#080B26' },
    scene: 'horizon',
  },
];

export function findCompound(id: string): Compound | undefined {
  return COMPOUNDS.find((c) => c.id === id);
}
