# Neurotone

**Sonic nootropics.** Sei composti sonori sintetizzati nel browser in tempo reale, ognuno costruito su un
protocollo di *brainwave entrainment* e accompagnato da una scena generativa Three.js agganciata alla
stessa fase del battimento.

Nessun file audio. Nessuna raccolta dati. Interfaccia in **inglese e italiano**.

Backend: nessuno, tranne — se lo colleghi — un contatore di dosi su Firestore. Anche senza, tutto funziona.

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

### Passo dell'animazione

Il render è **limitato a ~60 fps**. Su un pannello a 120 Hz il budget per frame è 8.3 ms: il campo
particellare ci sta dentro, ma senza margine, e ogni variazione sfora producendo micro-scatti. A 60 fps
il margine raddoppia e il passo diventa regolare — su un visual lento conta molto più del frame rate
nominale.

Insieme al cap, tre sorgenti di jank sono state rimosse:

- L'interfaccia di sessione non riscrive più `innerHTML` a ogni tick; ogni valore ha il suo nodo e viene
  toccato solo quando cambia davvero. Misurato: da ~16 riscritture del sottoalbero a **9 mutazioni DOM
  in 4 secondi**.
- `AudioEngine.getState()` e il frame passato alle scene riusano oggetti mutabili invece di allocarne
  di nuovi a ogni frame — niente spazzatura, niente GC a intermittenza.
- La dissolvenza dell'interfaccia non riscrive più `data-idle` a ogni movimento del mouse, ma solo al
  cambio di stato.

La soglia di degrado misura ora il **tempo speso davvero a disegnare** (`composer.render()`), non il
delta fra due `requestAnimationFrame`: con il cap attivo quel delta include l'attesa e non direbbe più
nulla sul costo.

Sull'hero del catalogo, dove il canvas convive con una pagina che scorre, servono quattro cose in più:

- **Tetto sulla dimensione dei punti** nel vertex shader. Senza, una particella che passa vicino alla
  camera cresce senza limite fino a coprire mezzo schermo: con blending additivo e decine di migliaia
  di punti il costo di riempimento esplode, e soprattutto *varia da frame a frame*. Era il difetto vero,
  non un semplice eccesso di carico.
- **Niente `backdrop-filter` sulla barra fissa.** Sfocare una barra sovrapposta a un canvas animato
  costringe il compositore a rifare il blur a ogni frame.
- **`contain: layout paint`** sull'hero, così quello che accade dentro non invalida il resto della pagina.
- **Il loop si ferma quando l'hero esce dalla vista** (`IntersectionObserver`): mentre si scorre verso le
  schede non si disegna più nulla.

L'hero gira inoltre a densità ridotta rispetto alla sessione — DPR 1.25 invece di 1.75 (−51% di pixel),
38.500 particelle invece di 70.000, bloom disattivato. È una fascia decorativa dietro al testo; la
sessione, dove il visual è il contenuto, resta a piena qualità.

### Sicurezza visiva

`safePulse()` limita il flicker: l'impulso passa intatto sotto i 3 Hz e viene compresso progressivamente
sopra. Su NT-04 (40 Hz) pulsano **solo** nodi e archi — elementi sottili, con fase individuale, mai una
superficie estesa. Il fondo di quella scena è guidato dall'RMS, che varia su scala di secondi.
`prefers-reduced-motion` è rispettato, e "Visual calmo" è sempre raggiungibile.

---

## Lingua

Inglese e italiano, con **l'inglese come primaria**: è il default e il fallback. Il selettore `EN / IT`
sta nella barra in alto e la scelta viene ricordata; `<html lang>` si aggiorna di conseguenza.

L'inglese in `src/i18n/en.ts` è la sorgente di verità — il tipo `Dict` è derivato da lì, quindi una
chiave mancante in italiano è un errore di compilazione, non una stringa vuota a schermo. `compounds.ts`
contiene solo struttura (frequenze, sintesi, colore, scena); tutta la prosa vive nei dizionari.

Il selettore non compare durante una sessione: ridisegnarla significherebbe fermare l'audio.

## Contatore delle dosi

Il numero in home conta quante volte è stata assunta una dose. Funziona in due modalità:

- **senza configurazione** — conta le dosi su quel dispositivo, e l'etichetta lo dice esplicitamente
  (“doses taken on this device”);
- **con Firestore collegato** — diventa un totale globale, più un contatore per composto sul foglietto.

Il collegamento è opzionale e usa l'**API REST di Firestore**, quindi non aggiunge dipendenze al bundle.
Ogni errore di rete ripiega in silenzio sul conteggio locale: il sito non deve mai rompersi per un
numero decorativo.

Procedura passo passo: **[FIREBASE.md](FIREBASE.md)**.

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
