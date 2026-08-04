/**
 * English is the source of truth: `Dict` is derived from this object, so any key
 * missing from another locale is a compile error rather than a blank string on screen.
 */
export const en = {
  htmlLang: 'en',
  name: 'English',

  common: {
    brand: 'Neurotone',
    tagline: 'Sonic nootropics · v1.0',
    back: 'All compounds',
    backShort: 'Back',
    language: 'Language',
    minutes: 'min',
  },

  onboarding: {
    eyebrow: 'Before you start',
    whatTitle: 'What this is.',
    whatBody:
      'Six sound compounds synthesised in your browser, built on auditory entrainment protocols. It is not a medical device and does not replace any treatment.',
    headphonesTitle: 'Headphones matter.',
    headphonesBody:
      'A binaural beat arises from the difference between your two ears — on speakers it does not exist. Without headphones it is replaced by an isochronic tone.',
    flickerTitle: 'Photosensitive epilepsy.',
    flickerBody:
      'The visuals pulse. Full-screen luminance changes are capped for safety, but if you are at risk turn on “Calm visuals” or keep the screen off.',
    ok: 'Understood',
  },

  catalog: {
    heroTitle: 'Six compounds. No molecules. Just waves.',
    heroBody:
      'Each compound is an auditory entrainment protocol synthesised in real time, with a generative scene locked to the same beat phase.',
    specBand: 'band',
    specBeat: 'beat',
    specAnalogue: 'analogue',
    /** L'ordine delle parole cambia fra le lingue: template, non concatenazione. */
    evidenceBadge: '{level} evidence',
    dosesTaken: 'doses taken',
    dosesLocal: 'doses taken on this device',

    methodTitle: 'Method',
    methodP1:
      'The <strong>brainwave entrainment</strong> hypothesis is that periodic stimulation at frequency <em>f</em> drives electrocortical activity to oscillate at the same frequency. Each compound picks a band, ramps into it slowly, then holds it.',
    methodP2:
      'A <strong>binaural beat</strong> arises in the superior olivary complex from the difference between your two ears: it needs headphones. An <strong>isochronic tone</strong> is a sharp amplitude modulation, produces stronger cortical entrainment in EEG, and works on speakers too.',
    methodP3:
      'No audio files: carriers, pads, reverb and noise are all generated in the browser. The visuals do not just read the spectrum — the main pulse is the <strong>exact beat phase</strong>, taken from the audio clock, so there is no latency and no drift.',

    evidenceTitle: 'Evidence',
    evidenceP1:
      'It is mixed, and that belongs here rather than in a footnote. <strong>40 Hz gamma</strong> has the best support: training with beats at that frequency reduces the <em>attentional blink</em>, and pilot studies report effects on memory and mood.',
    evidenceP2:
      'A review of fourteen studies nevertheless finds inconsistent outcomes — five in favour, eight against, one mixed. And a 2021 study observed the attention improvement at 40 Hz <em>without</em> detecting the expected neural entrainment in EEG: the behavioural effect may arrive by another route.',
    evidenceP3:
      'Every compound declares its own level. “Exploratory” means exactly that: a working hypothesis, not a result.',

    warningsTitle: 'Warnings',
    warnings: [
      'Not a medical device. It does not diagnose, treat, or replace any therapy.',
      'Do not use while driving or operating machinery.',
      'If you have photosensitive epilepsy, turn on “Calm visuals” or keep the screen off — the audio works on its own.',
      'Start quiet. The limiter is always engaged, but prolonged loud listening on headphones damages hearing.',
      'Nothing leaves your browser: no account, no analytics, no cookies.',
    ],
  },

  leaflet: {
    administration: 'Administration',
    composition: 'Composition',
    beat: 'Beat',
    band: 'Band',
    mode: 'Mode',
    bed: 'Bed',
    analogue: 'Analogue',
    dosage: 'Dosage',
    volume: 'Volume',
    carrier: 'carrier',
    fixed: 'fixed',
    rampIn: 'in',
    noiseBed: 'noise',
    takeDose: 'Take dose',
    mechanism: 'Mechanism',
    evidence: 'Evidence',
    warnings: 'Warnings',
    timesTaken: 'times taken',

    headphones: 'Headphones',
    headphonesHint:
      'A binaural beat only exists on headphones. Without them it is replaced by an isochronic tone.',
    calm: 'Calm visuals',
    calmHint: 'No fast pulsing, reduced motion, bloom disabled.',
    pacer: 'Breath pacer',
    pacerHint: 'A wave that swells and recedes on a {cycle} cycle.',
  },

  session: {
    start: 'Start session',
    startBody: 'Browsers only open audio after a tap. One click and the session begins.',
    pause: 'Pause',
    resume: 'Resume',
    exit: 'Exit',
    paused: 'Paused',
    elapsed: 'elapsed',
    phases: {
      priming: 'Priming',
      sustain: 'Sustain',
      taper: 'Taper',
      complete: 'Complete',
    },
    pacer: {
      in: 'Inhale',
      hold: 'Hold',
      out: 'Exhale',
      rest: 'Rest',
    },
    announce: '{n} minutes remaining, phase {phase}.',
    outroTitle: 'Session complete.',
    outroBody:
      'Do not chain another one straight away: let the effect, if there is one, show up in what you do next.',
    outroBack: 'Back to catalogue',
  },

  bands: {
    delta: { name: 'delta', range: '0.5–4 Hz', state: 'deep sleep' },
    theta: { name: 'theta', range: '4–8 Hz', state: 'hypnagogia, diffuse thinking' },
    alpha: { name: 'alpha', range: '8–13 Hz', state: 'alert relaxation' },
    beta: { name: 'beta', range: '13–30 Hz', state: 'focused attention' },
    gamma: { name: 'gamma', range: '30–100 Hz', state: 'perceptual binding, memory' },
  },

  evidenceLevels: {
    esplorativa: 'exploratory',
    preliminare: 'preliminary',
    moderata: 'moderate',
  },

  noise: {
    white: 'white',
    pink: 'pink',
    brown: 'brown',
  },

  modes: {
    binaural: 'binaural',
    isochronic: 'isochronic',
    both: 'binaural + isochronic',
    substituted: 'isochronic tone (replaces binaural)',
  },

  sharedWarnings: [
    'Not a medical device, and no substitute for any treatment.',
    'Do not use while driving or operating machinery.',
    'If you have photosensitive epilepsy, turn on “Calm visuals” or keep the screen off.',
  ],

  compounds: {
    claritas: {
      subtitle: 'Sustained attention',
      analog: 'Caffeine + L-theanine',
      claim: 'Steady clarity, without the stimulant’s nervous edge.',
      mechanism:
        'A beat in the beta band, climbing gradually from 14 to 18 Hz over the first six minutes. Beta accompanies states of focused attention and active processing. The brown noise bed and low carrier mask the room without adding information that competes with the task.',
      evidence:
        'Beta is associated with focused attention, but entrainment studies in this band are fewer and less consistent than those in gamma. Treat it as a masking aid with a plausible rhythmic component.',
      warnings: [] as string[],
    },
    serenum: {
      subtitle: 'Alert calm',
      analog: 'L-theanine, Ashwagandha',
      claim: 'Lowers arousal without switching off vigilance.',
      mechanism:
        'A slow descent from the beta edge into the heart of the alpha band, the electrocortical signature of alert relaxation. It includes a breath pacer: a wide wave that swells and recedes on a 4-2-6-1 cycle, longer on the out-breath — it is the extended exhale that shifts the balance toward parasympathetic tone.',
      evidence:
        'The effect of extended-exhale breathing on autonomic arousal is well documented and is probably this compound’s strongest component. How much is attributable to the binaural beat itself is less clear.',
      warnings: [] as string[],
    },
    fluxus: {
      subtitle: 'Sustained flow',
      analog: 'Modafinil (functional analogue)',
      claim: 'A steady current, built not to end.',
      mechanism:
        'Settles on the upper edge of the alpha band, where relaxation meets activation. Isochronic mode: the amplitude pulse is sharp and works on speakers too. The harmonic structure is open — fifths and ninths, no thirds — so it never suggests an emotional colour that asks for attention.',
      evidence:
        '“Flow” is not an EEG band, and no acoustic protocol is shown to induce it. This compound is designed as an environment for long work: no surprises, no structure to follow. The modafinil analogy is functional, not pharmacological.',
      warnings: [] as string[],
    },
    mnemosyne: {
      subtitle: 'Encoding and recall',
      analog: 'Bacopa monnieri, Lion’s Mane',
      claim: 'Forty pulses a second. This is where the evidence is least weak.',
      mechanism:
        'A fixed 40 Hz beat in the gamma band, binaural and isochronic at once. Gamma is associated with perceptual binding and memory processes. The visual scene pulses in exact phase with the beat, computed analytically from the audio clock rather than inferred from spectral analysis.',
      evidence:
        'This is the frequency with the best experimental support: training with 40 Hz beats reduces the attentional blink, and pilot studies report effects on memory and mood. It should be said that a 2021 study observed the behavioural improvement without detecting the expected neural entrainment in EEG — the effect may arrive by another route.',
      warnings: [
        'The 40 Hz visual pulse is confined to small elements: no full-screen luminance change.',
      ],
    },
    nebula: {
      subtitle: 'Divergent thinking',
      analog: 'Diffuse mode, hypnagogia',
      claim: 'Widens the focus until distant things touch.',
      mechanism:
        'A descent into theta, the borderland between waking and sleep where association loosens. Long reverb, a closed filter, deliberately unresolved tuning: the intervals never settle, so attention finds nothing to fix on.',
      evidence:
        'The link between theta and divergent thinking is observed as a correlation, not established as an inducible causal relationship. Treat it as a working condition for vague ideas, not a switch for creativity.',
      warnings: ['May cause drowsiness: do not use when you need to stay alert.'],
    },
    somnus: {
      subtitle: 'Descent into sleep',
      analog: 'Melatonin, glycine',
      claim: 'A long descent that puts itself out.',
      mechanism:
        'A downward ramp from theta to delta across fifteen minutes, then a hold. The carrier drops to 110 Hz and the brown noise rises to cover the room. The scene darkens along with the session: by the end the screen is black before the audio finishes.',
      evidence:
        'Low-frequency noise has decent support as a masker for falling asleep. The delta entrainment component is more speculative: below 4 Hz a binaural beat is hard to perceive and harder to study.',
      warnings: [
        'Do not fall asleep with in-ear headphones: risk of pressure injury and occlusion.',
      ],
    },
  },
};

export type Dict = typeof en;
