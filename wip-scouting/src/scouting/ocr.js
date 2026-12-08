// Lectura de imágenes dentro de la app (sin internet): Tesseract (JS + WASM) empaquetado en /offline/ocr.
// Se carga solo cuando se usa. Aquí también está el analizador de tablas de clasificación (puro, se prueba en Node).
import { cleanNick } from './ingest';

const BASE = () => ((typeof process !== 'undefined' && process.env && process.env.PUBLIC_URL) || '.').replace(/\/$/, '') + '/offline/ocr/';

let loading = null;
function loadScript(src) { return new Promise((res, rej) => { if (window.Tesseract) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('No se encontró el lector de imágenes dentro de la app (offline/ocr).')); document.head.appendChild(s); }); }

// Prepara la captura para leerla mejor: más grande, en grises, fondo claro y contraste.
export function prepareImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image(); im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No pude abrir la imagen')); };
    im.onload = () => {
      const k = Math.max(1, Math.min(2.5, 1800 / im.width)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data; let sum = 0; const g = new Uint8ClampedArray(p.length / 4);
      for (let i = 0, j = 0; i < p.length; i += 4, j++) { const v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; g[j] = v; sum += v; }
      const inv = sum / g.length < 128; let lo = 255, hi = 0; const h = new Uint32Array(256); g.forEach((v) => { h[v | 0]++; });
      let acc = 0; const n = g.length; for (let v = 0; v < 256; v++) { acc += h[v]; if (acc > n * 0.01 && lo === 255) lo = v; if (acc > n * 0.99 && hi === 0) hi = v; }
      const span = Math.max(40, hi - lo);
      for (let i = 0, j = 0; i < p.length; i += 4, j++) { let v = Math.max(0, Math.min(255, ((g[j] - lo) * 255) / span)); if (inv) v = 255 - v; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
      x.putImageData(d, 0, 0); c.toBlob((b) => (b ? res(b) : rej(new Error('No pude preparar la imagen'))), 'image/png');
    };
    im.src = url;
  });
}

export async function readText(file, onProgress) {
  if (!loading) loading = loadScript(BASE() + 'tesseract.min.js').catch((e) => { loading = null; throw e; });
  await loading;
  const img = await prepareImage(file);
  const w = await window.Tesseract.createWorker('spa+eng', 1, { workerPath: BASE() + 'worker.min.js', corePath: BASE(), langPath: BASE(), gzip: false, workerBlobURL: false, logger: (m) => { if (onProgress && m && m.status === 'recognizing text') onProgress(m.progress || 0); } });
  try { await w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' }); const r = await w.recognize(img); return (r && r.data && r.data.text) || ''; } finally { try { await w.terminate(); } catch (e) { /* nada */ } }
}

// ---- Clasificación ----
export const LAYOUTS = [
  { id: '8', label: 'PJ G E P GF GC DG Pts', keys: ['pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts'] },
  { id: '7', label: 'PJ G E P GF GC Pts', keys: ['pj', 'g', 'e', 'p', 'gf', 'gc', 'pts'] },
  { id: '6', label: 'PJ G E P DG Pts', keys: ['pj', 'g', 'e', 'p', 'dg', 'pts'] },
  { id: '5', label: 'PJ G E P Pts', keys: ['pj', 'g', 'e', 'p', 'pts'] },
  { id: '4', label: 'PJ G P Pts', keys: ['pj', 'g', 'p', 'pts'] },
  { id: '2', label: 'PJ Pts', keys: ['pj', 'pts'] },
  { id: '1', label: 'Solo puntos', keys: ['pts'] },
];
export const COL_LABEL = { pj: 'PJ', g: 'G', e: 'E', p: 'P', gf: 'GF', gc: 'GC', dg: 'DG', pts: 'Pts' };

const fixDigits = (t) => t.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/−|–/g, '-');
const isNum = (t, loose) => (loose ? /^[+-]?\d{1,3}$/.test(fixDigits(t)) : /^[+−–-]?\d{1,3}$/.test(t));

// Texto leído → filas { name, nums[] }. Un nombre seguido de números al final de la línea.
export function parseRows(text) {
  const rows = [];
  String(text || '').split(/\r?\n/).forEach((raw) => {
    let line = raw.replace(/[\t|]+/g, ' ').replace(/(\d)\s*:\s*(\d)/g, '$1 $2').replace(/(\d)\s*[-–]\s+(?=\d)/g, '$1 ').replace(/(\d)-(?=\d)/g, '$1 ').trim(); if (!line) return;
    const tk = line.split(/\s+/); const nums = [];
    const loose = tk.slice(-10).filter((t) => isNum(t)).length >= 3; // «O»→0, «l»→1 solo si la línea ya parece una fila de tabla
    while (tk.length > 1 && isNum(tk[tk.length - 1], loose)) nums.unshift(parseInt(fixDigits(tk.pop()), 10));
    if (nums.length < 1 || !tk.length) return;
    if (tk.length > 1 && /^#?\d{1,2}[.)]?$/.test(tk[0])) tk.shift(); // posición «1» «1.» «#1»
    const name = cleanNick(tk.join(' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})\]!.]+$/gu, '').trim());
    if (!/\p{L}/u.test(name)) return;
    rows.push({ name, nums });
  });
  return rows;
}

// Elige la disposición de columnas más probable (la longitud de números más repetida).
export function guessLayout(rows) {
  const cnt = {}; rows.forEach((r) => { cnt[r.nums.length] = (cnt[r.nums.length] || 0) + 1; });
  const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0];
  const L = LAYOUTS.find((l) => l.keys.length === +best); return L || LAYOUTS[0];
}

// Rellena columnas y calcula lo que falte (DG, PJ…).
export function buildTable(rows, layout) {
  const out = rows.map((r) => {
    const v = {}; const n = r.nums.slice(-layout.keys.length); const off = layout.keys.length - n.length;
    n.forEach((x, i) => { v[layout.keys[off + i]] = x; });
    if (v.dg == null && v.gf != null && v.gc != null) v.dg = v.gf - v.gc;
    if (v.pj == null && v.g != null && v.e != null && v.p != null) v.pj = v.g + v.e + v.p;
    return { name: r.name, v, ok: r.nums.length === layout.keys.length };
  });
  return out.sort((a, b) => (b.v.pts == null ? -1e9 : b.v.pts) - (a.v.pts == null ? -1e9 : a.v.pts) || (b.v.dg || 0) - (a.v.dg || 0));
}
