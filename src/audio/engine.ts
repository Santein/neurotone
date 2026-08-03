import { AudioEngine } from './AudioEngine';

/**
 * Istanza unica. L'avvio deve avvenire dentro il gesto che lo richiede — il click su
 * "Assumi dose" — altrimenti il browser tiene l'AudioContext sospeso. Per questo il
 * motore vive fuori dalle schermate: parte nel foglietto illustrativo e la sessione
 * si limita ad attaccarcisi.
 */
export const engine = new AudioEngine();

if (import.meta.env.DEV) {
  // comodo per ispezionare l'analyser dalla console durante lo sviluppo
  (window as unknown as { __engine: AudioEngine }).__engine = engine;
}
