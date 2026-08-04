import type { Dict } from './en';

export const it: Dict = {
  htmlLang: 'it',
  name: 'Italiano',

  common: {
    brand: 'Neurotone',
    tagline: 'Sonic nootropics · v1.0',
    back: 'Tutti i composti',
    backShort: 'Indietro',
    language: 'Lingua',
    minutes: 'min',
  },

  onboarding: {
    eyebrow: 'Prima di iniziare',
    whatTitle: 'Cos’è.',
    whatBody:
      'Sei composti sonori sintetizzati nel browser, costruiti sui protocolli di entrainment uditivo. Non è un dispositivo medico e non sostituisce alcuna terapia.',
    headphonesTitle: 'Servono le cuffie.',
    headphonesBody:
      'Il battimento binaurale nasce dalla differenza fra le due orecchie: in altoparlante non esiste. Senza cuffie viene sostituito da un tono isocrono.',
    flickerTitle: 'Epilessia fotosensibile.',
    flickerBody:
      'La scena visiva pulsa. Le variazioni a schermo intero sono limitate per sicurezza, ma se sei a rischio attiva “Visual calmo” o tieni lo schermo spento.',
    ok: 'Ho capito',
  },

  catalog: {
    heroTitle: 'Sei composti. Nessuna molecola. Solo onde.',
    heroBody:
      'Ogni composto è un protocollo di entrainment uditivo sintetizzato in tempo reale, con una scena generativa agganciata alla stessa fase del battimento.',
    specBand: 'banda',
    specBeat: 'battimento',
    specAnalogue: 'analogo',
    evidenceBadge: 'evidenza {level}',
    dosesTaken: 'dosi assunte',
    dosesLocal: 'dosi assunte su questo dispositivo',

    methodTitle: 'Metodo',
    methodP1:
      'L’ipotesi di <strong>brainwave entrainment</strong> è che una stimolazione periodica a frequenza <em>f</em> porti l’attività elettrocorticale a oscillare alla stessa frequenza. Ogni composto sceglie una banda, ci arriva con una rampa lenta e poi la mantiene.',
    methodP2:
      'Il <strong>battimento binaurale</strong> nasce nel complesso olivare superiore dalla differenza fra le due orecchie: richiede cuffie. Il <strong>tono isocrono</strong> è una modulazione d’ampiezza a impulsi netti, produce in EEG un entrainment più marcato e funziona anche in altoparlante.',
    methodP3:
      'Niente file audio: portanti, pad, riverbero e rumore sono generati nel browser. Il visual non legge solo lo spettro — la pulsazione principale è la <strong>fase esatta del battimento</strong>, calcolata dal clock audio, quindi senza latenza né sfasamento.',

    evidenceTitle: 'Evidenza',
    evidenceP1:
      'È mista, e vale la pena dirlo qui invece che in fondo. I <strong>40 Hz in banda gamma</strong> hanno il supporto migliore: il training con battimenti a quella frequenza riduce l’<em>attentional blink</em>, e studi pilota riportano effetti su memoria e umore.',
    evidenceP2:
      'Una review su quattordici studi trova però esiti incoerenti — cinque a favore, otto contro, uno misto. E uno studio del 2021 ha osservato il miglioramento dell’attenzione a 40 Hz <em>senza</em> rilevare in EEG l’entrainment neurale atteso: l’effetto comportamentale potrebbe esserci per un’altra via.',
    evidenceP3:
      'Ogni composto dichiara il proprio livello. “Esplorativa” significa esattamente quello: un’ipotesi di lavoro, non un risultato.',

    warningsTitle: 'Avvertenze',
    warnings: [
      'Non è un dispositivo medico. Non diagnostica, non cura, non sostituisce alcuna terapia.',
      'Non usare durante la guida o l’uso di macchinari.',
      'In caso di epilessia fotosensibile, attiva “Visual calmo” o tieni lo schermo spento: l’audio funziona da solo.',
      'Parti a volume basso. Il limiter è sempre inserito, ma l’ascolto prolungato in cuffia ad alto volume danneggia l’udito.',
      'Nessun dato lascia il tuo browser: niente account, niente analytics, niente cookie.',
    ],
  },

  leaflet: {
    administration: 'Somministrazione',
    composition: 'Composizione',
    beat: 'Battimento',
    band: 'Banda',
    mode: 'Modalità',
    bed: 'Letto',
    analogue: 'Analogo',
    dosage: 'Posologia',
    volume: 'Volume',
    carrier: 'portante',
    fixed: 'fisso',
    rampIn: 'in',
    noiseBed: 'rumore',
    takeDose: 'Assumi dose',
    mechanism: 'Meccanismo',
    evidence: 'Evidenza',
    warnings: 'Avvertenze',
    timesTaken: 'volte assunto',

    headphones: 'Cuffie',
    headphonesHint:
      'Il battimento binaurale esiste solo in cuffia. Senza, viene sostituito da un tono isocrono.',
    calm: 'Visual calmo',
    calmHint: 'Niente pulsazioni rapide, moto ridotto, bloom disattivato.',
    pacer: 'Pacer respiratorio',
    pacerHint: 'Un’onda che si gonfia e si ritira su un ciclo {cycle}.',
  },

  session: {
    start: 'Avvia sessione',
    startBody: 'Il browser apre l’audio solo dopo un tocco. Un click e la sessione parte.',
    pause: 'Pausa',
    resume: 'Riprendi',
    exit: 'Esci',
    paused: 'In pausa',
    elapsed: 'trascorsi',
    phases: {
      priming: 'Priming',
      sustain: 'Sustain',
      taper: 'Taper',
      complete: 'Completa',
    },
    pacer: {
      in: 'Inspira',
      hold: 'Trattieni',
      out: 'Espira',
      rest: 'Pausa',
    },
    announce: '{n} minuti rimanenti, fase {phase}.',
    outroTitle: 'Sessione completa.',
    outroBody:
      'Non incatenarne un’altra subito: lascia che l’effetto, se c’è, si veda su quello che fai dopo.',
    outroBack: 'Torna al catalogo',
  },

  bands: {
    delta: { name: 'delta', range: '0.5–4 Hz', state: 'sonno profondo' },
    theta: { name: 'theta', range: '4–8 Hz', state: 'ipnagogia, pensiero diffuso' },
    alpha: { name: 'alpha', range: '8–13 Hz', state: 'rilassamento vigile' },
    beta: { name: 'beta', range: '13–30 Hz', state: 'attenzione focalizzata' },
    gamma: { name: 'gamma', range: '30–100 Hz', state: 'binding percettivo, memoria' },
  },

  evidenceLevels: {
    esplorativa: 'esplorativa',
    preliminare: 'preliminare',
    moderata: 'moderata',
  },

  noise: {
    white: 'bianco',
    pink: 'rosa',
    brown: 'bruno',
  },

  modes: {
    binaural: 'binaurale',
    isochronic: 'isocrono',
    both: 'binaurale + isocrono',
    substituted: 'tono isocrono (sostituisce il binaurale)',
  },

  sharedWarnings: [
    'Non è un dispositivo medico e non sostituisce alcuna terapia.',
    'Non usare durante la guida o l’uso di macchinari.',
    'In caso di epilessia fotosensibile, attiva “Visual calmo” o tieni lo schermo spento.',
  ],

  compounds: {
    claritas: {
      subtitle: 'Attenzione sostenuta',
      analog: 'Caffeina + L-teanina',
      claim: 'Lucidità stabile, senza il bordo nervoso dello stimolante.',
      mechanism:
        'Battimento in banda beta, con salita graduale da 14 a 18 Hz nei primi sei minuti. La banda beta accompagna gli stati di attenzione focalizzata ed elaborazione attiva. Il letto di rumore bruno e la portante bassa mascherano il rumore ambientale senza aggiungere contenuto informativo che competa con il compito.',
      evidence:
        'La banda beta è associata all’attenzione focalizzata, ma gli studi di entrainment in questa banda sono meno numerosi e meno concordi di quelli in gamma. Trattalo come un supporto di mascheramento con una plausibile componente ritmica.',
      warnings: [],
    },
    serenum: {
      subtitle: 'Calma vigile',
      analog: 'L-teanina, Ashwagandha',
      claim: 'Abbassa l’attivazione senza spegnere la vigilanza.',
      mechanism:
        'Discesa lenta dal margine beta al cuore della banda alpha, la firma elettrocorticale del rilassamento vigile. Include un pacer respiratorio: un’onda sonora larga che si gonfia e si ritira su un ciclo 4-2-6-1, più lungo in espirazione che in inspirazione — è l’espirazione prolungata a spostare il bilancio verso il tono parasimpatico.',
      evidence:
        'L’effetto della respirazione a espirazione prolungata sull’attivazione autonomica è ben documentato ed è probabilmente la componente più solida di questo composto. La quota attribuibile al battimento binaurale in sé è meno chiara.',
      warnings: [],
    },
    fluxus: {
      subtitle: 'Flow prolungato',
      analog: 'Modafinil (analogo funzionale)',
      claim: 'Una corrente costante, costruita per non finire.',
      mechanism:
        'Si stabilizza sul confine alto della banda alpha, dove il rilassamento incontra l’attivazione. Modalità isocrona: l’impulso di ampiezza è netto e funziona anche in altoparlante. La struttura armonica è aperta — quinte e none, nessuna terza — per non suggerire un colore emotivo che chieda attenzione.',
      evidence:
        'Il "flow" non è una banda EEG e nessun protocollo acustico è dimostrato indurlo. Questo composto è progettato come ambiente di lavoro prolungato: nessuna sorpresa, nessuna struttura da seguire. L’analogia con il modafinil è funzionale, non farmacologica.',
      warnings: [],
    },
    mnemosyne: {
      subtitle: 'Codifica e richiamo',
      analog: 'Bacopa monnieri, Lion’s Mane',
      claim: 'Quaranta impulsi al secondo. È qui che l’evidenza è meno debole.',
      mechanism:
        'Battimento fisso a 40 Hz, in banda gamma, in modalità binaurale e isocrona insieme. La gamma è associata al binding percettivo e ai processi di memoria. La scena visiva pulsa in fase esatta con il battimento, calcolata analiticamente dal clock audio anziché dedotta dall’analisi spettrale.',
      evidence:
        'È la frequenza con il supporto sperimentale migliore: il training con battimenti a 40 Hz riduce l’attentional blink, e studi pilota riportano effetti su memoria e umore. Va detto che uno studio del 2021 ha osservato il miglioramento comportamentale senza rilevare in EEG l’entrainment neurale atteso — l’effetto potrebbe esserci per un’altra via.',
      warnings: [
        'La pulsazione visiva a 40 Hz è limitata a elementi piccoli: nessuna variazione di luminanza a schermo intero.',
      ],
    },
    nebula: {
      subtitle: 'Pensiero divergente',
      analog: 'Modalità diffusa, ipnagogia',
      claim: 'Allarga il fuoco finché le cose lontane si toccano.',
      mechanism:
        'Discesa in banda theta, lo stato di confine fra veglia e sonno in cui l’associazione si allenta. Riverbero lungo, filtro chiuso, intonazione volutamente irregolare: gli intervalli non si risolvono, così l’attenzione non trova un appiglio su cui fissarsi.',
      evidence:
        'Il legame fra theta e pensiero divergente è osservato in correlazione, non stabilito come rapporto causale inducibile. Consideralo una condizione di lavoro per idee vaghe, non un interruttore per la creatività.',
      warnings: ['Può indurre sonnolenza: non usare quando devi restare all’erta.'],
    },
    somnus: {
      subtitle: 'Discesa al sonno',
      analog: 'Melatonina, glicina',
      claim: 'Una discesa lunga, che si spegne da sola.',
      mechanism:
        'Rampa discendente da theta a delta lungo quindici minuti, poi mantenimento. La portante scende a 110 Hz e il rumore bruno si alza per coprire l’ambiente. La scena si oscura progressivamente con la sessione: alla fine lo schermo è nero prima che l’audio finisca.',
      evidence:
        'Il rumore a bassa frequenza ha un supporto discreto come mascheratore per l’addormentamento. La componente di entrainment in delta è più speculativa: sotto i 4 Hz il battimento binaurale è difficile da percepire e più difficile da studiare.',
      warnings: [
        'Non addormentarti con le cuffie in-ear: rischio di lesione da pressione e di occlusione.',
      ],
    },
  },
};
