# NEUROTONE — Build Brief

> **Scopo di questo file:** è il documento di specifica auto-contenuto da ridare a Claude Code
> ("costruisci il progetto seguendo `NEUROTONE_BRIEF.md`"). Contiene ricerca, concept, architettura
> tecnica, design system, contenuti e piano di deploy. Non serve altro contesto.

---

## 0. TL;DR

**Neurotone** è una web app che tratta il *suono come nootropo*. L'utente sceglie un effetto cognitivo
desiderato — concentrazione, calma, flow, memoria, pensiero divergente, discesa al sonno — e riceve una
**sessione audio sintetizzata in tempo reale** (binaural beats + toni isocroni + drone + rumore colorato)
costruita sui protocolli di *brainwave entrainment* con il miglior supporto in letteratura, accompagnata da
una **scena generativa Three.js** che reagisce al suono.

Stack: **Vite + TypeScript + Three.js + Web Audio API**, zero asset audio (tutto sintetizzato), zero backend,
deploy su **GitHub Pages** via GitHub Actions.

Nome repo: `neurotone` · Licenza: MIT · URL: `https://<username>.github.io/neurotone/`

---

## 1. Ricerca: cosa sono i nootropi

### 1.1 Definizione

I **nootropi** (dal greco *noos* = mente, *tropein* = piegare/volgere; termine coniato da Corneliu Giurgea,
1972) sono composti naturali o sintetici che mirano a migliorare funzioni cognitive — memoria, attenzione,
apprendimento, motivazione — idealmente **senza tossicità significativa né potenziale di dipendenza**.
Sono comunemente chiamati "smart drugs" o *cognitive enhancers*.

### 1.2 Tassonomia

| Categoria | Esempi | Meccanismo dominante |
|---|---|---|
| **Integratori dietetici** | Caffeina, L-teanina, omega-3, creatina | Modulazione adenosina/GABA, substrato metabolico |
| **Erbe / adattogeni** | Bacopa monnieri, Ginkgo biloba, Panax ginseng, Rhodiola, Ashwagandha, Lion's Mane | Attività colinergica, flusso ematico cerebrale, neuroprotezione, riduzione stress ossidativo, NGF |
| **Sintetici** | Racetam (piracetam, aniracetam), modafinil | Vie glutammatergiche, orexina/dopamina |
| **Farmaci su prescrizione** | Metilfenidato, anfetamine (Adderall) | Rilascio dopamina/noradrenalina |

Distinzione utile: **adattogeni** = resilienza allo stress e tono dell'umore; **nootropi** = funzione cognitiva.
Alcune sostanze (rhodiola, ginseng) appartengono a entrambe le classi.

### 1.3 Cinetica: due famiglie

- **Fast-acting** (30–60 min): caffeina, L-teanina, agenti dopaminergici. Effetto acuto su vigilanza e attenzione.
  Lo stack caffeina+teanina è il caso canonico: la teanina smussa la stimolazione ed elimina il jitter.
- **Slow-building** (4–8 settimane di uso quotidiano): bacopa, lion's mane, ashwagandha, rhodiola.
  Agiscono per via strutturale — fattori di crescita, plasticità sinaptica, riduzione del danno ossidativo.

### 1.4 Onestà sull'evidenza (vincolo di progetto)

L'evidenza è **mista**. Molti composti mostrano miglioramenti modesti e circoscritti (tempi di reazione,
attenzione, resistenza alla fatica), spesso più marcati **sotto stress o deprivazione di sonno** che a
baseline. **Nessun integratore da banco ha dimostrato in modo conclusivo di potenziare la cognizione in
adulti sani.** Effetti avversi noti: insonnia e ansia da caffeina ad alte dosi, cefalea da racetam,
disturbi gastrici da bacopa, alterazione dell'architettura del sonno e potenziale dipendenza psicologica
con modafinil.

**Questo vincolo governa tutto il copy dell'app.** Neurotone non è un dispositivo medico, non promette
diagnosi né terapia, e ogni "composto" sonoro dichiara apertamente il proprio livello di evidenza.

### 1.5 Il ponte: entrainment acustico

Neurotone non vende molecole — vende il **ponte concettuale** fra farmacologia cognitiva ed entrainment
uditivo. Ipotesi di *brainwave entrainment*: una stimolazione esterna periodica a frequenza *f* può portare
l'attività elettrocorticale a oscillare alla stessa frequenza (*frequency following response*).

Cosa dice la letteratura:
- **Gamma 40 Hz** è la frequenza con il supporto più interessante: associata a effetti su memoria,
  attenzione e umore; studi mostrano che il training con battimenti binaurali a 40 Hz riduce
  l'*attentional blink*.
- **Toni isocroni** (modulazione d'ampiezza a impulsi netti) producono in EEG un entrainment corticale
  **più forte** dei battimenti binaurali, perché il segnale ritmico è più marcato. Sono però meno studiati.
- **I battimenti binaurali richiedono cuffie**: il battimento nasce nel complesso olivare superiore dalla
  differenza fra le due orecchie. Su altoparlanti l'effetto non esiste. I toni isocroni funzionano ovunque.
- **Caveat onesto**: una review su 14 studi trova esiti incoerenti (5 a favore, 8 contro, 1 misto). Uno
  studio del 2021 rileva miglioramento dell'attenzione a 40 Hz **senza** l'entrainment neurale atteso in EEG:
  l'effetto comportamentale può esistere anche senza il meccanismo ipotizzato.

Bande di riferimento usate nell'app:

| Banda | Hz | Stato associato |
|---|---|---|
| Delta | 0.5–4 | Sonno profondo |
| Theta | 4–8 | Sonnolenza, ipnagogia, pensiero diffuso |
| Alpha | 8–13 | Rilassamento vigile, calma |
| Beta | 13–30 | Attenzione focalizzata, elaborazione attiva |
| Gamma | 30–100 (40 nominale) | Binding percettivo, memoria, attenzione |

### 1.6 Fonti

- [What Are Nootropics? Mechanisms, Efficacy, and Safety — News-Medical](https://www.news-medical.net/health/What-Are-Nootropics-Mechanisms-Efficacy-and-Safety-of-Cognitive-Enhancers.aspx)
- [Do Nootropics Work? Examining the Evidence — CU Independent](https://www.cuindependent.com/do-nootropics-work-examining-the-evidence-behind-popular-brain-boosters)
- [Cognitive enhancers — Alcohol and Drug Foundation](https://adf.org.au/drug-facts/cognitive-enhancers/)
- [Nootropics Overview: Major Categories](https://noredfarms.com/articles/nootropics-overview-guide.html)
- [Effects of binaural beats and isochronic tones on brain wave modulation: Literature review — SciELO](https://www.scielo.org.mx/scielo.php?script=sci_arttext&pid=S1665-50442021000600238)
- [40-Hz Binaural beats enhance training to mitigate the attentional blink — PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7181825/)
- [Gamma entrainment frequency affects mood, memory and cognition — PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7683678/)
- [A parametric investigation of binaural beats for brain entrainment — Scientific Reports](https://www.nature.com/articles/s41598-025-88517-z)
- [Binaural Beats vs. Isochronic Tones — Neurosity](https://neurosity.co/guides/binaural-beats-vs-isochronic-tones)
- [Coding a 3D Audio Visualizer with Three.js & Web Audio API — Codrops](https://tympanus.net/codrops/2025/06/18/coding-a-3d-audio-visualizer-with-three-js-gsap-web-audio-api/)

---

## 2. Concept

> **Neurotone — Sonic Nootropics.**
> Sei composti. Nessuna molecola. Solo onde.

L'app si presenta come il **catalogo di un laboratorio farmaceutico** che produce composti sonori. Ogni
composto ha una sigla, un principio attivo (la frequenza), una posologia (durata), un foglietto illustrativo
(meccanismo + evidenza + avvertenze) e un colore. L'utente "assume una dose": parte l'audio, parte la scena
3D, e la stanza diventa il composto.

Tre schermate: **Catalogo → Foglietto illustrativo → Sessione**.

---

## 3. La farmacopea — 6 composti

Ogni composto è definito da questo oggetto (`src/data/compounds.ts`):

```ts
export interface Compound {
  id: string; code: string; name: string; subtitle: string;
  analog: string;            // analogo farmacologico
  claim: string;             // effetto in una riga
  band: 'delta'|'theta'|'alpha'|'beta'|'gamma';
  beat: { start: number; target: number; rampMin: number }; // Hz di battimento, ramp in minuti
  carrier: number;           // Hz portante
  mode: 'binaural'|'isochronic'|'both';
  noise: { color: 'white'|'pink'|'brown'; gain: number };
  pad: { root: number; intervals: number[]; detune: number; lpf: number; reverb: number };
  durations: number[];       // minuti selezionabili
  evidence: 'esplorativa'|'preliminare'|'moderata';
  mechanism: string; warnings: string[];
  palette: { core: string; glow: string; deep: string };
  scene: 'lattice'|'fluid'|'flow'|'graph'|'nebula'|'horizon';
}
```

| # | Codice | Nome | Effetto | Analogo | Banda | Battimento | Portante | Modo | Rumore | Scena | Palette |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **NT-01** | CLARITAS | Attenzione sostenuta, lucidità | Caffeina + L-teanina | Beta→Gamma | 14 → 18 Hz (ramp 6′) | 220 Hz | both | brown 0.10 | `lattice` | ciano `#5FE6FF` / `#0A2A33` |
| 2 | **NT-02** | SERENUM | Calma vigile, ansiolisi | L-teanina, Ashwagandha | Alpha | 12 → 9 Hz (ramp 8′) | 180 Hz | binaural | pink 0.14 | `fluid` | salvia `#8FE3B0` / `#0C2A20` |
| 3 | **NT-03** | FLUXUS | Flow, deep work prolungato | Modafinil (analogo funzionale) | Alpha alta | 10 → 12 Hz (ramp 12′) | 160 Hz | isochronic | brown 0.08 | `flow` | ambra `#FFB05C` / `#2E1704` |
| 4 | **NT-04** | MNEMOSYNE | Codifica e richiamo mnestico | Bacopa, Lion's Mane | Gamma | 40 → 40 Hz (ramp 3′) | 240 Hz | both | pink 0.06 | `graph` | magenta `#FF6BD6` / `#2A0A24` |
| 5 | **NT-05** | NEBULA | Pensiero divergente, associazione | Modalità diffusa / ipnagogia | Theta | 8 → 5.5 Hz (ramp 10′) | 136.1 Hz | binaural | pink 0.18 | `nebula` | viola `#B08CFF` / `#190A33` |
| 6 | **NT-06** | SOMNUS | Discesa al sonno | Melatonina, glicina | Theta→Delta | 6 → 2 Hz (ramp 15′) | 110 Hz | binaural | brown 0.22 | `horizon` | indaco `#5A7CFF` / `#080B26` |

Durate: `[10, 20, 30, 45, 60]` minuti (SOMNUS: `[20, 45, 90]`).
Evidenza dichiarata: NT-04 `moderata`; NT-01, NT-02, NT-06 `preliminare`; NT-03, NT-05 `esplorativa`.

---

## 4. Motore audio

**Principio: nessun file audio.** Tutto sintetizzato con Web Audio API. Il repo resta leggero, la sessione
è di durata arbitraria, non si ripete mai, e i parametri di sintesi alimentano direttamente il visual.

### 4.1 Grafo

```
                                    ┌─ carrierL (sine, fc)      ─→ pannerL(-1) ─┐
              binaural  ────────────┤                                           ├─→ binauralGain ─┐
                                    └─ carrierR (sine, fc + Δ)  ─→ pannerR(+1) ─┘                 │
                                                                                                  │
              isochronic ─ osc(sine, fc) ─→ isoVCA(Gain) ←── lfo(Δ Hz) ─→ shaper ─→ isoGain ──────┤
                                                                                                  │
              pad ─ 4× osc(triangle, root·ratio, ±detune) ─→ lpf(BiquadFilter, LFO 0.05 Hz) ──────┤
                                                          └─→ convolver(IR procedurale) ─→ wetGain┤
                                                                                                  │
              noise ─ AudioBufferSource(loop 4 s, generato) ─→ noiseFilter ─→ noiseGain ──────────┤
                                                                                                  │
              pacer ─ osc(sine) ─→ envVCA (opz., respiro 4-7-8) ─────────────────────────────────┤
                                                                                                  │
                                                                                                  ▼
                                                  masterGain ─→ limiter(DynamicsCompressor) ─→ destination
                                                       │
                                                       └─→ analyser (fftSize 512, smoothing 0.82)
```

### 4.2 Regole di implementazione

- `AudioContext` creato **solo dopo un gesto utente** (click su "Assumi dose"). Gestire `resume()`.
- **Rumore**: generare un `AudioBuffer` di 4 s di rumore bianco una volta sola; pink/brown ottenuti via
  filtro (pink ≈ lowpass 1-pole a −3 dB/oct approssimato con cascata di biquad; brown = lowpass 200 Hz +
  integratore). Loop con `loop = true`.
- **IR del riverbero**: generare proceduralmente — buffer stereo di 3–5 s di rumore con inviluppo
  `pow(1 - t/T, decay)`, decay 2.5–4. Nessun file `.wav`.
- **Ramp di frequenza**: tutte le variazioni con `setTargetAtTime` / `linearRampToValueAtTime` sui parametri
  `AudioParam` — mai assegnazioni dirette (evita click). La rampa del battimento va da `beat.start` a
  `beat.target` in `beat.rampMin` minuti: si parte vicino allo stato plausibile dell'utente e lo si accompagna.
- **Limiter obbligatorio**: `DynamicsCompressor` con `threshold -6`, `knee 0`, `ratio 20`, `attack 0.003`,
  `release 0.25`. Protegge da picchi in cuffia.
- **Fade**: 8 s in ingresso, 20 s in uscita. La sessione ha 4 fasi — `priming` (ramp in) → `sustain` →
  `taper` (ultimi 90 s, discesa del battimento verso alpha) → `complete`.
- **Volume master**: default **0.45**, non 1.0. Slider sempre visibile.
- **Modo**: se `mode === 'both'` e l'utente dichiara "senza cuffie", disattivare il ramo binaurale e alzare
  l'isocrono. Se il composto è solo binaurale, mostrare un avviso non bloccante.
- **Rilevamento cuffie**: impossibile in modo affidabile via API. Chiedere all'utente con un toggle esplicito
  in schermata di posologia. Ricordare la scelta in `localStorage`.
- Fermare e disconnettere **tutti** i nodi a fine sessione; nessun oscillatore orfano.

### 4.3 Estrazione dati per il visual — sorgente doppia

Non usare solo l'FFT: ha latenza e smoothing. Usare **due sorgenti**.

1. **Analitica (esatta, zero latenza)** — la fase del battimento è nota:
   `beatPhase = (audioCtx.currentTime * currentBeatHz) % 1`. È questo il segnale che guida la pulsazione
   principale della scena, perfettamente in fase con l'entrainment.
2. **FFT (texture, dinamica)** — `getByteFrequencyData` su `fftSize 512` (256 bin). Aggregare in 4 bande
   normalizzate 0–1: `bass` (bin 0–8), `lowMid` (9–32), `mid` (33–96), `high` (97–255). Più `rms` da
   `getByteTimeDomainData`. Applicare **lerp per frame** (`v += (target - v) * 0.08`) per morbidezza.

Uniform passati agli shader: `uTime, uBeatPhase, uBass, uMid, uHigh, uRms, uIntensity, uProgress,
uColorCore, uColorGlow, uColorDeep, uReduceMotion`.

---

## 5. Visual — Three.js

### 5.1 Architettura

```
Renderer (WebGLRenderer, antialias false, DPR min(devicePixelRatio, 1.75))
 └─ EffectComposer
     ├─ RenderPass
     ├─ UnrealBloomPass (strength ~0.9 modulata da uRms, radius 0.6, threshold 0.35)
     └─ Custom ShaderPass "grain+vignette+chromatic" (grana filmica animata, molto sottile)

Scene
 ├─ backdropQuad     — fullscreen ShaderMaterial, campo di rumore lento, gradiente deep→glow
 ├─ particleField    — THREE.Points, 120k (desktop) / 40k (mobile), posizione calcolata NEL VERTEX SHADER
 │                     via curl-noise 3D su seed stabile → stateless, deterministico, zero GPGPU
 └─ coreObject       — la forma specifica del composto (vedi 5.2)
```

**Perché curl-noise nel vertex shader e non un simulatore GPGPU**: nessuna dipendenza extra, nessuna
ping-pong FBO, deterministico, e sopporta 120k punti anche su hardware modesto. La posizione di ogni
particella è `p0 + curl(p0 * scale, uTime * speed) * amplitude`, con `amplitude` modulata dall'audio.

### 5.2 Sei scene, una per composto

| Scena | Forma | Reattività |
|---|---|---|
| `lattice` | Reticolo cristallino ortogonale, linee sottili, `LineSegments` su griglia 3D | `uBeatPhase` fa scattare impulsi lungo gli assi; `uHigh` accende i nodi |
| `fluid` | Superficie `IcosahedronGeometry(2, 64)` deformata da simplex noise a bassa frequenza | `uBass` gonfia il raggio; `uRms` la viscosità; movimento sempre lento |
| `flow` | Flow field: le particelle seguono un campo curl orientato, scie lunghe | `uMid` piega il campo; `uBeatPhase` inietta nuove particelle a impulsi |
| `graph` | Grafo che si costruisce: nodi + archi che appaiono e si spengono a 40 Hz | pulsazione **rigorosamente** su `uBeatPhase` — è il composto gamma |
| `nebula` | Raymarching volumetrico in un fragment shader fullscreen (FBM 4 ottave, ~48 step) | `uBass` la densità; `uHigh` le scintille; deriva continua, mai ciclica |
| `horizon` | Orizzonte piatto, cielo che scurisce progressivamente, particelle che cadono lente | guidata da `uProgress`: la scena si spegne insieme alla sessione |

### 5.3 Prestazioni e sicurezza

- **Cap del flicker**: nessun elemento a schermo intero può variare di luminanza > 10% oltre i 3 Hz. Su
  `graph` (40 Hz) la pulsazione riguarda **solo** elementi piccoli e localizzati, mai il fondo. Questo è un
  requisito di sicurezza, non un'ottimizzazione: rischio di epilessia fotosensibile.
- Rispettare `prefers-reduced-motion`: attiva `uReduceMotion` → particelle statiche con deriva minima,
  bloom ridotto, nessuna pulsazione sopra 1 Hz. Toggle manuale "Visual calmo" sempre disponibile.
- `requestAnimationFrame` sospeso su `visibilitychange` (l'audio continua — è quello il punto).
- Monitorare il frame time: se la media su 120 frame supera 22 ms, dimezzare le particelle e disattivare il bloom.
- Nessun `console.log` in produzione. Cleanup completo di geometrie/materiali/render target all'uscita.

---

## 6. Design system

### 6.1 Direzione grafica

**Brutalismo clinico + bioluminescenza.**
Il chrome dell'interfaccia è un **foglietto illustrativo farmaceutico**: fondo quasi nero, tipografia
monospace, filetti sottili da 1 px, tabelle di dati, numeri di lotto, etichette in maiuscoletto spaziato,
nessuna ombra morbida, nessun bordo arrotondato oltre i 2 px. Dentro questa cornice austera vive
l'unica cosa organica e luminosa: la scena 3D. Il contrasto fra il referto e la sostanza *è* il design.

Riferimenti mentali: schede tecniche di reagenti da laboratorio, packaging svizzero, monitor CRT,
strumenti ISO. **Da evitare assolutamente**: glassmorphism, gradienti viola SaaS, illustrazioni 3D
morbide, emoji, "✨".

### 6.2 Token (`src/styles/tokens.css`)

```css
:root {
  /* fondo */
  --bg-void:  #050506;
  --bg-panel: #0B0B0D;
  --bg-raise: #131317;
  --line:     #26262C;
  --line-hot: #3A3A44;

  /* testo */
  --ink-hi:  #EDEDF0;
  --ink-mid: #9A9AA6;
  --ink-low: #5C5C68;

  /* accento: iniettato a runtime dal composto attivo */
  --core: #5FE6FF;
  --glow: #B8F4FF;
  --deep: #0A2A33;

  /* tipografia */
  --font-mono: 'IBM Plex Mono', ui-monospace, 'SF Mono', Menlo, monospace;
  --font-sans: 'Inter Tight', 'Inter', system-ui, -apple-system, sans-serif;

  /* scala tipografica */
  --t-micro: 0.6875rem;  /* 11px — label, tracking 0.14em, uppercase */
  --t-body:  0.875rem;   /* 14px */
  --t-lead:  1.125rem;
  --t-code:  clamp(2.5rem, 9vw, 6rem);   /* codice composto */
  --t-huge:  clamp(3rem, 14vw, 11rem);   /* timer sessione */

  /* spazio: scala 4px */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s6:24px; --s8:32px; --s12:48px; --s16:64px;

  --radius: 2px;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
}
```

Font: **IBM Plex Mono** + **Inter Tight** self-hosted in `public/fonts/` come `.woff2` subsettati
(latin), con `font-display: swap`. Niente Google Fonts CDN — privacy e resilienza offline.

### 6.3 Regole compositive

- Griglia a 12 colonne, gutter 24 px, max-width 1320 px, margini generosi.
- **Ogni pannello ha un'intestazione tecnica**: `NT-04 / GAMMA / 40.0 Hz / LOT 2026-08` in `--t-micro`,
  `--ink-low`, tracking largo.
- Il colore del composto compare **solo** in: linea di stato, valori numerici attivi, glow della scena.
  Mai su grandi superfici. La sostanza è rara.
- Transizioni: 220 ms `--ease` per lo stato, 900 ms per il cambio di composto (crossfade audio + visual).
- Numeri sempre `font-variant-numeric: tabular-nums`.
- Micro-dettaglio d'identità: un **contatore di sessione** in basso a destra, sempre visibile,
  `HH:MM:SS · Δ 39.8 Hz · fc 240 Hz`, come il display di uno strumento.

---

## 7. Flusso e schermate

### 7.1 `/` — Catalogo

- Header: `NEUROTONE` a sinistra, `SONIC NOOTROPICS · v1.0` a destra, filetto sotto.
- Riga di apertura, secca: *"Sei composti. Nessuna molecola. Solo onde."*
- **Griglia 6 card**, ognuna una scheda-reagente: codice, nome, claim in una riga, banda + Hz,
  analogo farmacologico, badge di evidenza. Su hover: la card si illumina del proprio `--core` e una
  micro-anteprima della scena 3D parte in un canvas dedicato (una sola istanza riusata, non sei).
- In fondo: blocco **AVVERTENZE** e blocco **METODO** (come funziona l'entrainment, in 5 righe oneste).

### 7.2 `/compound/:id` — Foglietto illustrativo

Impaginato come un bugiardino, in due colonne:

```
COMPOSIZIONE      portante 240 Hz · battimento 40.0 Hz · gamma
MODALITÀ          binaurale + isocrono · cuffie consigliate
POSOLOGIA         [10] [20] [30] [45] [60] min      ← selettore
MECCANISMO        3–4 righe, prosa piana
EVIDENZA          badge + una riga che dice davvero cosa si sa e cosa no
AVVERTENZE        epilessia fotosensibile · non durante la guida · non è un dispositivo medico
```

Toggle: **Cuffie** (sì/no) · **Visual calmo** (on/off) · **Volume**.
CTA unica, larga, in mono maiuscolo: `ASSUMI DOSE →`

### 7.3 `/session` — Sessione

Schermo pieno occupato dalla scena 3D. L'UI si dissolve dopo 6 s di inattività e riappare al movimento del
mouse / tap.

- Timer gigante al centro-basso (`--t-huge`), tabular, che **conta alla rovescia**.
- Barra di progresso a filo dello schermo, spessa 2 px, colore `--core`.
- Indicatore di fase: `PRIMING · SUSTAIN · TAPER`.
- Controlli: pausa, volume, esci. Nient'altro.
- **A fine sessione**: fade a nero in 20 s, poi una schermata di chiusura sobria — durata effettiva,
  composto, e un invito a non incatenare due sessioni di seguito. Nessun punteggio, nessuna streak,
  nessuna gamification. È il contrario di quello che fa il resto del web.

### 7.4 Prima visita

Un overlay una tantum, tre righe: cos'è, che servono le cuffie, l'avvertenza epilessia. Un solo pulsante
`HO CAPITO`. Salvato in `localStorage`. Nessun cookie, nessun tracker, nessuna analytics.

---

## 8. Struttura del repository

```
neurotone/
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts                  # base: '/neurotone/'
├─ LICENSE                         # MIT
├─ README.md
├─ .github/workflows/deploy.yml
├─ public/
│  ├─ fonts/                       # .woff2 subsettati
│  ├─ og.png                       # 1200×630, generata dalla scena
│  └─ favicon.svg
└─ src/
   ├─ main.ts                      # bootstrap + router
   ├─ router.ts                    # hash router, 3 rotte, zero dipendenze
   ├─ state.ts                     # store minimale (pub/sub, no framework)
   ├─ data/
   │  └─ compounds.ts              # la farmacopea (§3)
   ├─ audio/
   │  ├─ AudioEngine.ts            # ciclo di vita, master, limiter, analyser
   │  ├─ nodes/binaural.ts
   │  ├─ nodes/isochronic.ts
   │  ├─ nodes/pad.ts
   │  ├─ nodes/noise.ts            # generazione buffer + colori
   │  ├─ nodes/reverb.ts           # IR procedurale
   │  └─ AudioAnalysis.ts          # bande, rms, smoothing, beatPhase
   ├─ visual/
   │  ├─ Stage.ts                  # renderer, composer, loop, resize, cleanup
   │  ├─ ParticleField.ts
   │  ├─ Backdrop.ts
   │  ├─ scenes/{Lattice,Fluid,Flow,Graph,Nebula,Horizon}.ts
   │  └─ shaders/*.glsl            # importati con ?raw
   ├─ ui/
   │  ├─ Catalog.ts  Leaflet.ts  Session.ts  Onboarding.ts
   │  └─ components/{Card,Toggle,Slider,Timer,Meter}.ts
   ├─ lib/{curlNoise.glsl, fbm.glsl, lerp.ts, format.ts, storage.ts}
   └─ styles/{tokens.css, base.css, layout.css}
```

Dipendenze: `three` e basta. Dev: `vite`, `typescript`, `vite-plugin-glsl`.
**No React, no framework UI, no Tailwind, no GSAP** — l'app ha 3 schermate; il DOM a mano è più piccolo,
più veloce e non invecchia.

---

## 9. Deploy su GitHub Pages

`vite.config.ts`:

```ts
export default defineConfig({
  base: '/neurotone/',
  plugins: [glsl()],
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
```

`.github/workflows/deploy.yml` — workflow standard `actions/configure-pages` +
`actions/upload-pages-artifact` + `actions/deploy-pages`, trigger su push a `main`, permessi
`pages: write` e `id-token: write`, concurrency group `pages`.

Nel repo: **Settings → Pages → Source: GitHub Actions**.

`index.html`: `<title>Neurotone — Sonic Nootropics</title>`, meta description, OG/Twitter card,
`theme-color: #050506`, `lang="it"`.

### README.md deve contenere

Cos'è · screenshot/GIF della sessione · la tabella dei 6 composti · come funziona (audio + visual in
sintesi) · **la sezione onestà scientifica** (§1.4/§1.5 condensata, con le fonti) · avvertenze ·
`npm i && npm run dev` · licenza MIT · credits.

---

## 10. Accessibilità e vincoli non negoziabili

1. **Non è un dispositivo medico.** Nessuna promessa terapeutica, nessun linguaggio diagnostico.
   Il disclaimer è visibile in catalogo e in ogni foglietto, non nascosto in un footer.
2. **Avvertenza epilessia fotosensibile** prima della prima sessione, sempre.
3. **Nessun claim non supportato**: ogni composto dichiara il proprio livello di evidenza, e
   `esplorativa` significa esattamente quello che dice.
4. Contrasto testo ≥ 4.5:1 su `--bg-void` (verificare `--ink-mid` e `--ink-low` su testo piccolo;
   `--ink-low` è ammesso solo per label decorative non essenziali).
5. Navigazione completa da tastiera, focus visibile (outline 2 px `--core`), landmark ARIA,
   `aria-live="polite"` sul timer con annuncio ogni 5 minuti (non ogni secondo).
6. `prefers-reduced-motion` rispettato ovunque.
7. Volume di partenza basso, limiter sempre inserito.
8. Zero raccolta dati. Zero rete a runtime dopo il caricamento. Funziona offline dopo la prima visita.

---

## 11. Tono di voce

Piano, tecnico, asciutto. Frasi brevi. Nessun entusiasmo di marketing, nessun superlativo, nessuna
seconda persona imperativa da coach ("Sblocca il tuo potenziale!"). L'app parla come una scheda tecnica
scritta bene: dice cosa fa, come, e cosa non sa.

Buono: *"Battimento a 40 Hz. È la frequenza con il supporto sperimentale più solido per memoria e attenzione — che, va detto, resta modesto."*
Cattivo: *"Potenzia la tua memoria con la scienza dei 40 Hz! 🧠"*

---

## 12. Piano di build

| Fase | Contenuto | Verifica |
|---|---|---|
| **1** | Scaffold Vite+TS, tokens, router, dati dei 6 composti | `npm run dev` mostra il catalogo statico |
| **2** | `AudioEngine` completo + un composto (NT-04) | 40 Hz udibile e stabile, nessun click, limiter attivo |
| **3** | `Stage` Three.js + `ParticleField` + bloom, uniform audio collegati | le particelle reagiscono al suono in modo leggibile |
| **4** | Le 6 scene + le 6 preset audio | ogni composto suona e appare distinto |
| **5** | Schermate Leaflet e Session, timer, fasi, fade | sessione da 10 min completa senza perdite né glitch |
| **6** | A11y, reduced-motion, onboarding, avvertenze, mobile | audit tastiera + contrasto puliti; 60 fps su laptop integrata |
| **7** | README, OG image, workflow Pages, deploy | il sito è live e funziona da URL pubblico |

**Definition of done:** una sessione di 30 minuti su NT-04 in cuffia, su un laptop con GPU integrata,
resta sopra i 55 fps, non produce artefatti audio, e il visual pulsa in fase con il battimento.

---

## 13. Prompt di attivazione

Da incollare a Claude Code nella working directory del progetto:

> Costruisci il progetto descritto in `NEUROTONE_BRIEF.md`. Segui la struttura di file della §8, la
> farmacopea della §3, il grafo audio della §4 e il design system della §6. Procedi per le fasi della §12,
> verificando ogni fase prima di passare alla successiva. Non usare framework UI né dipendenze oltre a
> `three`. Rispetta tutti i vincoli della §10 — in particolare il cap sul flicker e le avvertenze.
> Alla fine inizializza il repository git, scrivi il README e configura il workflow di deploy su GitHub Pages.
