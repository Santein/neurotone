# Neurotone

**Sonic nootropics.** Sei composti sonori sintetizzati nel browser in tempo reale, ognuno costruito su un
protocollo di *brainwave entrainment* e accompagnato da una scena generativa Three.js agganciata alla
stessa fase del battimento.

Nessun file audio. Nessun backend. Nessuna raccolta dati.

> Non è un dispositivo medico. Non diagnostica, non cura e non sostituisce alcuna terapia.

---

## La farmacopea

| Codice | Nome | Effetto | Analogo | Banda | Battimento | Modo | Scena | Evidenza |
|---|---|---|---|---|---|---|---|---|
| NT-01 | **CLARITAS** | Attenzione sostenuta | Caffeina + L-teanina | beta | 14 → 18 Hz | binaurale + isocrono | reticolo | preliminare |
| NT-02 | **SERENUM** | Calma vigile | L-teanina, Ashwagandha | alpha | 12 → 9 Hz | binaurale | fluido | preliminare |
| NT-03 | **FLUXUS** | Flow prolungato | Modafinil (analogo funzionale) | alpha | 10 → 12 Hz | isocrono | corrente | esplorativa |
| NT-04 | **MNEMOSYNE** | Codifica e richiamo | Bacopa, Lion's Mane | gamma | **40 Hz** | binaurale + isocrono | grafo | moderata |
| NT-05 | **NEBULA** | Pensiero divergente | Modalità diffusa | theta | 8 → 5.5 Hz | binaurale | nebulosa | esplorativa |
| NT-06 | **SOMNUS** | Discesa al sonno | Melatonina, glicina | delta | 6 → 2 Hz | binaurale | orizzonte | preliminare |

Ogni composto ha un foglietto illustrativo che dichiara composizione, meccanismo, livello di evidenza
e avvertenze. `esplorativa` significa esattamente quello: un'ipotesi di lavoro, non un risultato.

---

## Onestà scientifica

Questa sezione non sta in fondo per caso: sta anche dentro l'app, in prima pagina.

**Sui nootropi.** Sono composti naturali o sintetici che mirano a migliorare memoria, attenzione e
apprendimento senza tossicità né dipendenza. L'evidenza è **mista**: molti mostrano miglioramenti modesti e
circoscritti, spesso più marcati sotto stress o deprivazione di sonno che a baseline. Nessun integratore da
banco ha dimostrato in modo conclusivo di potenziare la cognizione in adulti sani.

**Sull'entrainment uditivo.** L'ipotesi è che una stimolazione periodica a frequenza *f* porti l'attività
elettrocorticale a oscillare alla stessa frequenza. Cosa si sa:

- I **40 Hz in banda gamma** hanno il supporto migliore — il training con battimenti a quella frequenza
  riduce l'*attentional blink*, e studi pilota riportano effetti su memoria e umore.
- I **toni isocroni** producono in EEG un entrainment corticale più marcato dei battimenti binaurali, ma
  sono meno studiati.
- I **battimenti binaurali richiedono cuffie**: nascono nel complesso olivare superiore dalla differenza
  fra le due orecchie. In altoparlante non esistono — per questo, senza cuffie, l'app li sostituisce
  con toni isocroni.
- Una review su quattordici studi trova esiti **incoerenti**: cinque a favore, otto contro, uno misto.
  E uno studio del 2021 ha osservato il miglioramento dell'attenzione a 40 Hz *senza* rilevare in EEG
  l'entrainment neurale atteso — l'effetto comportamentale potrebbe esserci per un'altra via.

Gli "analoghi farmacologici" della tabella sono **analogie funzionali**, non equivalenze: nessun suono
riproduce la farmacocinetica di una molecola.

### Fonti

- [What Are Nootropics? Mechanisms, Efficacy, and Safety](https://www.news-medical.net/health/What-Are-Nootropics-Mechanisms-Efficacy-and-Safety-of-Cognitive-Enhancers.aspx) — News-Medical
- [Do Nootropics Work? Examining the Evidence](https://www.cuindependent.com/do-nootropics-work-examining-the-evidence-behind-popular-brain-boosters) — CU Independent
- [Cognitive enhancers](https://adf.org.au/drug-facts/cognitive-enhancers/) — Alcohol and Drug Foundation
- [Effects of binaural beats and isochronic tones on brain wave modulation](https://www.scielo.org.mx/scielo.php?script=sci_arttext&pid=S1665-50442021000600238) — SciELO
- [40-Hz binaural beats enhance training to mitigate the attentional blink](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7181825/) — PMC
- [Gamma entrainment frequency affects mood, memory and cognition](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7683678/) — PMC
- [A parametric investigation of binaural beats for brain entrainment](https://www.nature.com/articles/s41598-025-88517-z) — Scientific Reports

---

## Come funziona

### Audio

Tutto è sintetizzato con la Web Audio API — nessun `.wav`, nessun `.mp3`. Il repository resta leggero,
la sessione dura quanto vuoi e non si ripete mai.

```
binaurale    2 × oscillatore (fc ∓ Δ/2) → StereoPanner ±1
isocrono     oscillatore → VCA ← LFO(Δ Hz) → waveshaper (impulso asimmetrico)
pad          8 voci triangolari detunate → lowpass con LFO 0.03 Hz → convolver (IR procedurale)
rumore       buffer generato in JS (bianco / rosa Kellet / bruno) in loop con crossfade
pacer        rumore filtrato con inviluppo respiratorio programmato in lookahead
                                      ↓
                   masterGain → limiter → destination
                                      ↓
                                  analyser
```

Il limiter è **sempre** inserito e il volume parte a 0.45.

La pausa usa `AudioContext.suspend()`: congela anche `currentTime`, così tempo trascorso, rampe
programmate e fase del battimento restano allineati senza contabilità aggiuntiva.

### Visual

Il visual non legge solo l'FFT. Ha **due sorgenti**:

1. **Fase analitica** — la fase del battimento è l'integrale della frequenza programmata, calcolata dal
   clock audio (`FrequencySchedule.phaseAt`). È esatta, senza latenza né smoothing, ed è ciò che guida la
   pulsazione principale. Durante una rampa l'integrale e `t · f(t)` divergono: usare il secondo farebbe
   scattare la pulsazione.
2. **FFT** — quattro bande + RMS, con inseguitore di picco per normalizzare, che danno la texture dinamica.

Il campo di particelle è **stateless**: la posizione di ogni punto è una funzione pura di (seme, tempo)
calcolata nel vertex shader via curl noise. Niente ping-pong su render target, niente dipendenze extra,
120k punti sostenibili anche su GPU integrata.

### Sicurezza visiva

`safePulse()` limita il flicker: l'impulso passa intatto sotto i 3 Hz e viene compresso progressivamente
sopra. Su NT-04 (40 Hz) pulsano **solo** nodi e archi — elementi sottili, con fase individuale, mai una
superficie estesa. Il fondo di quella scena è guidato dall'RMS, che varia su scala di secondi.
`prefers-reduced-motion` è rispettato, e "Visual calmo" è sempre raggiungibile.

---

## Sviluppo

```bash
npm install
npm run dev
```

```bash
npm run build
```

Dipendenze di runtime: **solo `three`**. Nessun framework UI, nessun bundler di CSS, nessuna richiesta di
rete a runtime — i font sono lo stack di sistema.

Per rigenerare l'immagine social:

```bash
node scripts/make-og.mjs
```

### Struttura

```
src/
├─ audio/      AudioEngine, schedule (fase del battimento), nodi, analisi
├─ visual/     Stage (renderer + composer), ParticleField, Backdrop, 6 scene
├─ ui/         Catalog, Leaflet, Session, Onboarding — DOM a mano
├─ data/       la farmacopea
└─ lib/        utilità
```

---

## Deploy su GitHub Pages

Il workflow in `.github/workflows/deploy.yml` fa tutto a ogni push su `main`. Serve solo impostare
**Settings → Pages → Source: GitHub Actions**.

`base` di Vite viene passato dal workflow come `/<nome-repo>/`. Per un dominio alla radice:

```bash
NEUROTONE_BASE=/ npm run build
```

---

## Avvertenze

- Non è un dispositivo medico e non sostituisce alcuna terapia.
- Non usare durante la guida o l'uso di macchinari.
- In caso di epilessia fotosensibile, attiva "Visual calmo" o tieni lo schermo spento: l'audio funziona da solo.
- Parti a volume basso. L'ascolto prolungato in cuffia ad alto volume danneggia l'udito.
- NT-06 può indurre sonno: non addormentarti con auricolari in-ear.

---

## Licenza

MIT — vedi [LICENSE](LICENSE).

Il simplex noise 3D negli shader è l'implementazione di Ashima Arts / Stefan Gustavson.
