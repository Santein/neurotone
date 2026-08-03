/**
 * Genera public/og.png (1200×630) senza dipendenze: buffer RGBA, deflate, chunk PNG.
 *
 * L'immagine è puro grafismo — nessun testo. Titolo e descrizione della card social
 * arrivano dai meta tag, e disegnare lettere senza un rasterizzatore di font
 * costerebbe più di quanto valga.
 *
 *   node scripts/make-og.mjs
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 1200;
const H = 630;

const BG = [5, 5, 6];
const CORE = [95, 230, 255];
const DEEP = [10, 42, 51];

const px = new Uint8Array(W * H * 4);

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function set(x, y, r, g, b, a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = px[i] * (1 - a) + r * a;
  px[i + 1] = px[i + 1] * (1 - a) + g * a;
  px[i + 2] = px[i + 2] * (1 - a) + b * a;
  px[i + 3] = 255;
}

// ——— fondo: nero con un alone profondo spostato a destra
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - 830) / 640;
    const dy = (y - 300) / 430;
    const d = clamp01(1 - Math.sqrt(dx * dx + dy * dy));
    const k = Math.pow(d, 2.2);
    set(
      x,
      y,
      BG[0] + (DEEP[0] - BG[0]) * k,
      BG[1] + (DEEP[1] - BG[1]) * k,
      BG[2] + (DEEP[2] - BG[2]) * k,
    );
  }
}

// ——— reticolo di onde: la stessa idea del composto NT-01
for (let row = 0; row < 30; row++) {
  const baseY = 40 + row * 19;
  const env = Math.cos((row / 29 - 0.5) * Math.PI); // più ampio al centro
  const amp = 52 * env * env;
  const phase = row * 0.38;

  for (let x = 120; x < 1140; x++) {
    const t = (x - 120) / 1020;
    const fade = Math.pow(Math.sin(t * Math.PI), 0.8);
    const y = baseY + amp * Math.sin(t * Math.PI * 4 + phase);
    const a = 0.42 * fade * (0.35 + 0.65 * env);
    // due campioni verticali per un antialiasing povero ma sufficiente
    const yi = Math.floor(y);
    const f = y - yi;
    set(x, yi, CORE[0], CORE[1], CORE[2], a * (1 - f));
    set(x, yi + 1, CORE[0], CORE[1], CORE[2], a * f);
  }
}

// ——— filetti da scheda tecnica
for (let x = 72; x < 1128; x++) {
  set(x, 566, 38, 38, 44, 1);
  set(x, 64, 38, 38, 44, 1);
}

// ——— PNG
function crc32(buf) {
  let c;
  const table = crc32.table ?? (crc32.table = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })());
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
// filtro 0 su ogni riga: l'immagine è liscia, il guadagno di filtri adattivi
// non ripaga la complessità
const raw = Buffer.alloc(H * (W * 4 + 1));
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
}

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'og.png');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`og.png: ${W}×${H}, ${(png.length / 1024).toFixed(1)} KB → ${out}`);
