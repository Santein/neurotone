import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { AudioFrame } from '../audio/AudioAnalysis';
import type { EngineState } from '../audio/AudioEngine';
import type { Compound } from '../data/compounds';
import { clamp, damp, isCoarsePointer } from '../lib/util';
import { Backdrop } from './Backdrop';
import { DEFAULT_FIELD, ParticleField } from './ParticleField';
import { createScene, type SceneModule } from './scenes';
import { createUniforms, safePulse, type VisualUniforms } from './uniforms';

export interface FrameData {
  audio: AudioFrame;
  state: EngineState;
}

export interface StageOptions {
  /** Tetto sul pixel ratio, oltre a quello che la scena dichiara. */
  dprCap?: number;
  /** Moltiplicatore sul numero di particelle. */
  particleScale?: number;
  /** Bloom attivo. Su una fascia larga e bassa costa quanto a schermo intero e rende poco. */
  bloom?: boolean;
}

/** Grana filmica, vignettatura e una minima aberrazione cromatica ai bordi. */
const GrainShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uAmount: { value: 0.035 },
    uVignette: { value: 0.9 },
    uAberration: { value: 0.0016 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAmount;
    uniform float uVignette;
    uniform float uAberration;
    varying vec2 vUv;

    void main(){
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);

      vec2 off = d * uAberration * r2 * 6.0;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;

      float vig = 1.0 - uVignette * r2 * 1.25;
      col *= clamp(vig, 0.0, 1.0);

      float n = fract(sin(dot(vUv * (1.0 + fract(uTime)), vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * uAmount;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private grain: ShaderPass;

  private uniforms: VisualUniforms;
  private module: SceneModule;
  private field: ParticleField;
  private backdrop: Backdrop;

  private raf = 0;
  private last = 0;
  private time = 0;
  private running = false;
  private disposed = false;

  /**
   * Dimezzamento del frame rate sui pannelli ad alta frequenza, deciso a parità di
   * conteggio e non con una soglia sul tempo trascorso.
   *
   * La prima versione confrontava il delta con 16.13 ms: su un pannello a 60 Hz, dove
   * il delta oscilla intorno a 16.67, bastava un jitter di mezzo millisecondo per
   * saltare il frame e produrre un vuoto da 33 ms. Il rimedio era peggio del male.
   * Contare i frame non ha soglie da sbagliare.
   */
  private halve = false;
  private parity = 0;
  private refresh: number[] = [];
  /** Solo in sviluppo: intervalli fra i frame disegnati, per l'ispezione da console. */
  private log: number[] = [];

  private dpr: number;
  private bloomEnabled = true;
  /** Fuori dallo schermo il loop si ferma: non ha senso disegnare ciò che nessuno vede. */
  private onScreen = true;
  private frameAcc = 0;
  private frameCount = 0;
  private degraded = false;

  /** Riusato a ogni frame: allocare qui produce spazzatura a 60 Hz e GC visibile. */
  private readonly frameState = {
    dt: 0,
    time: 0,
    beat: 0,
    beatHz: 0,
    progress: 0,
    bass: 0,
    mid: 0,
    high: 0,
    rms: 0,
    safe: 0,
  };

  private target = {
    core: new THREE.Color(),
    glow: new THREE.Color(),
    deep: new THREE.Color(),
  };

  private onResize = () => this.resize();
  private onVisibility = () => {
    if (document.hidden) this.pauseLoop();
    else if (this.running && this.onScreen) this.resumeLoop();
  };

  private observer: IntersectionObserver | null = null;

  constructor(
    private container: HTMLElement,
    compound: Compound,
    calm: boolean,
    private provider: () => FrameData,
    options: StageOptions = {},
  ) {
    const coarse = isCoarsePointer();
    this.dpr = Math.min(
      window.devicePixelRatio || 1,
      coarse ? 1.35 : 1.75,
      options.dprCap ?? Infinity,
    );

    // La scena va costruita prima del renderer: è lei a dire quale pixel ratio
    // può reggere (`dprCap`), e quel valore deve essere noto al primo setPixelRatio.
    this.uniforms = createUniforms(compound, calm);
    this.target.core.copy(this.uniforms.uCore.value);
    this.target.glow.copy(this.uniforms.uGlow.value);
    this.target.deep.copy(this.uniforms.uDeep.value);
    this.module = createScene(compound.scene, { uniforms: this.uniforms, compound, calm });
    this.dpr = Math.min(this.dpr, this.module.dprCap ?? Infinity);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setClearColor(0x050506, 1);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
    this.camera.position.set(0, 0, this.module.cameraZ);

    this.backdrop = new Backdrop(this.uniforms, this.module.backdrop);
    this.scene.add(this.backdrop.mesh);

    // su mobile la nuvola scende a un terzo: è la voce di costo dominante
    const params = {
      ...DEFAULT_FIELD,
      ...this.module.field,
      count: Math.round(
        this.module.field.count * (coarse ? 0.33 : 1) * (options.particleScale ?? 1),
      ),
    };
    this.field = new ParticleField(this.uniforms, params, this.dpr);
    this.scene.add(this.field.points);
    this.scene.add(this.module.root);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // soglia alta: deve accendere solo i picchi, non sollevare l'intera scena
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.5, 0.62);
    this.bloomEnabled = !calm && (options.bloom ?? true);
    if (this.bloomEnabled) this.composer.addPass(this.bloom);

    this.composer.addPass(new OutputPass());

    this.grain = new ShaderPass(GrainShader);
    this.grain.uniforms.uAmount.value = calm ? 0.018 : 0.035;
    this.composer.addPass(this.grain);

    this.resize();
    // Compilazione anticipata: senza, i primi secondi di sessione perdono frame
    // mentre il driver compila gli shader. Meglio pagare tutto qui, una volta.
    this.renderer.compile(this.scene, this.camera);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);

    // Sull'hero del catalogo la scena esce dalla vista appena si scorre: continuare a
    // disegnarla ruba tempo al compositore proprio mentre l'utente sta scorrendo.
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        ([entry]) => {
          this.onScreen = entry.isIntersecting;
          if (!this.running) return;
          if (this.onScreen && !document.hidden) this.resumeLoop();
          else this.pauseLoop();
        },
        { rootMargin: '96px' },
      );
      this.observer.observe(container);
    }

    if (import.meta.env.DEV) {
      (window as unknown as { __stage: Stage }).__stage = this;
    }
  }

  /** Solo per ispezione in sviluppo. */
  get debug() {
    return { camera: this.camera, scene: this.scene, module: this.module, dpr: this.dpr };
  }

  /**
   * Cambia la tavolozza senza ricostruire la scena: le uniform di colore sono
   * condivise da tutti i materiali, quindi basta interpolarle. È così che il
   * catalogo mostra il colore del composto sotto il cursore senza ricompilare nulla.
   */
  setPalette(p: { core: string; glow: string; deep: string }): void {
    this.target.core.set(p.core);
    this.target.glow.set(p.glow);
    this.target.deep.set(p.deep);
  }

  start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.resumeLoop();
  }

  private resumeLoop(): void {
    this.last = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
  }

  private pauseLoop(): void {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);

    const rawMs = now - this.last;

    // Refresh del pannello stimato sui primi 40 intervalli validi. Si dimezza solo
    // sopra i ~90 Hz: a 60 e a 75 Hz si disegna ogni frame.
    if (this.refresh.length < 40) {
      if (rawMs > 1 && rawMs < 100) this.refresh.push(rawMs);
      if (this.refresh.length === 40) {
        const sorted = [...this.refresh].sort((a, b) => a - b);
        this.halve = sorted[20] < 11;
      }
    }

    if (this.halve) {
      this.parity ^= 1;
      if (this.parity) return;
    }

    this.last = now;

    if (import.meta.env.DEV) {
      this.log.push(rawMs);
      if (this.log.length > 900) this.log.splice(0, 300);
      (window as unknown as { __frames: number[] }).__frames = this.log;
    }

    const dt = clamp(rawMs / 1000, 0, 0.1);
    this.time += dt;

    const { audio, state } = this.provider();
    const u = this.uniforms;

    u.uTime.value = this.time;
    u.uBass.value = audio.bass;
    u.uLowMid.value = audio.lowMid;
    u.uMid.value = audio.mid;
    u.uHigh.value = audio.high;
    u.uRms.value = audio.rms;
    u.uProgress.value = damp(u.uProgress.value, state.progress, 0.2, dt);

    const beat = state.beatPhase - Math.floor(state.beatPhase);
    u.uBeat.value = beat;

    const k = 1 - Math.pow(0.02, dt);
    u.uCore.value.lerp(this.target.core, k);
    u.uGlow.value.lerp(this.target.glow, k);
    u.uDeep.value.lerp(this.target.deep, k);

    const calm = u.uCalm.value > 0.5;
    const safe = safePulse(beat, state.beatHz || 1, calm);

    const f = this.frameState;
    f.dt = dt;
    f.time = this.time;
    f.beat = beat;
    f.beatHz = state.beatHz;
    f.progress = state.progress;
    f.bass = audio.bass;
    f.mid = audio.mid;
    f.high = audio.high;
    f.rms = audio.rms;
    f.safe = safe;
    this.module.update(f);

    if (this.bloomEnabled && !this.degraded) {
      // il bloom respira sull'inviluppo, non sul battimento: nessuno sfarfallio globale
      this.bloom.strength = 0.4 + audio.rms * 0.3 + audio.bass * 0.12;
    }
    this.grain.uniforms.uTime.value = this.time;

    const t0 = performance.now();
    this.composer.render();
    this.measure(performance.now() - t0);
  };

  /**
   * Misura il tempo speso davvero a disegnare, non il delta fra rAF: con il cap
   * a 60 fps il delta include l'attesa, quindi non dice più nulla sul costo.
   * Se il lavoro medio per frame supera i 12 ms si degrada, una volta sola.
   */
  private measure(workMs: number): void {
    this.frameAcc += workMs;
    this.frameCount++;
    if (this.frameCount < 120) return;
    const avg = this.frameAcc / this.frameCount;
    this.frameAcc = 0;
    this.frameCount = 0;
    if (this.degraded || avg <= 12) return;

    this.degraded = true;
    this.field.setQuality(0.5);
    this.dpr = 1;
    this.renderer.setPixelRatio(1);
    this.field.setPixelRatio(1);
    this.bloom.enabled = false;
    this.resize();
  }

  private resize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    // In verticale la FOV orizzontale si stringe e la scena viene tagliata:
    // si arretra la camera quanto basta, senza sfondare in lontananza.
    this.camera.position.z =
      this.module.cameraZ * clamp(Math.pow(1.3 / this.camera.aspect, 0.6), 1, 1.9);
    this.camera.updateProjectionMatrix();
    // updateStyle = true (default): three scrive width/height in CSS px sul canvas.
    // Con `false` il buffer resta a w·dpr senza dimensione CSS e l'elemento deborda
    // dal contenitore — si vedrebbe solo un angolo della scena, ingrandito.
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.uniforms.uResolution.value.set(w * this.dpr, h * this.dpr);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.pauseLoop();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.observer?.disconnect();
    this.observer = null;

    this.module.dispose();
    this.field.dispose();
    this.backdrop.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.scene.clear();
  }
}
