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
  try {
    let out = { text: '', chars: [] };
    for (const psm of ['6', '4']) {
      await w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: psm }); const r = await w.recognize(img); const d = (r && r.data) || {};
      const syms = (d.symbols || []).filter((x) => x && x.bbox).map((x) => ({ t: x.text, x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 }));
      const sy = parseSymbols(syms); out = { text: d.text || '', chars: syms, keys: sy.keys, symRows: sy.rows }; if (sy.rows.length >= 2 || parseRows(d.text).length >= 2) break;
    }
    return out;
  } finally { try { await w.terminate(); } catch (e) { /* nada */ } }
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
    // Formato con etiquetas: «1. Boca de Cali | PJ: 1 | PG: 1 | PE: 0 | PP: 0 | GF: 7 | GC: 0 | DG: +7 | Pts: 3 | Rend.: 100,0%»
    const lab = {}; let nl = 0; raw.replace(/\b(PJ|PG|PE|PP|GF|GC|DG|PTS|G|E|P|J)\s*[:=]\s*([+\-−–]?\d+)/gi, (m, k, v) => { const K = k.toLowerCase(); const key = { pg: 'g', pe: 'e', pp: 'p', j: 'pj' }[K] || K; if (!(key in lab)) { lab[key] = parseInt(v.replace(/[−–]/, '-'), 10); nl++; } return m; });
    if (nl >= 3) {
      const nm = cleanNick(raw.split(/\s*[|;\t]\s*|\s+(?=\b(?:PJ|PG|PE|PP|GF|GC|DG|PTS)\s*[:=])/i)[0].replace(/^\s*#?\d{1,2}\s*[.)\-:]?\s*/, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})\]!.]+$/gu, '').trim());
      if (/\p{L}/u.test(nm)) rows.push({ name: nm, nums: ['pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts'].filter((k) => k in lab).map((k) => lab[k]), labeled: true });
      return;
    }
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
export function guessLayout(rows, keys) {
  if (keys && keys.length) { const ks = keys.map((k, i) => k || "x" + i); return { id: "auto", label: "Según el encabezado: " + ks.map((k) => COL_LABEL[k] || "·").join(" "), keys: ks }; }
  const cnt = {}; rows.forEach((r) => { cnt[r.nums.length] = (cnt[r.nums.length] || 0) + 1; });
  const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0];
  const L = LAYOUTS.find((l) => l.keys.length === +best); return L || LAYOUTS[0];
}

// Rellena columnas y calcula lo que falte (DG, PJ…).
export function buildTable(rows, layout) {
  const out = rows.map((r) => {
    const v = {}; const n = r.nums.slice(-layout.keys.length); const off = layout.keys.length - n.length;
    n.forEach((x, i) => { if (layout.keys[off + i]) v[layout.keys[off + i]] = x; });
    if (v.dg == null && v.gf != null && v.gc != null) v.dg = v.gf - v.gc;
    if (v.pj == null && v.g != null && v.e != null && v.p != null) v.pj = v.g + v.e + v.p;
    return { name: r.name, v, ok: r.nums.length === layout.keys.length };
  });
  // Coherencia: DG = GF − GC, PJ = G + E + P y (si casi todas las filas cumplen) Pts = 3·G + E → corrige lo que el OCR leyó mal (signos «−» perdidos, dígitos pegados)
  const ptsRule = out.filter((r) => r.v.g != null && r.v.e != null && r.v.pts != null);
  const useRule = ptsRule.length >= 3 && ptsRule.filter((r) => r.v.pts === r.v.g * 3 + r.v.e).length >= 0.6 * ptsRule.length;
  out.forEach((r) => { const v = r.v; if (v.gf != null && v.gc != null && v.dg != null && v.dg !== v.gf - v.gc) v.dg = v.gf - v.gc; if (v.g != null && v.e != null && v.p != null && v.pj !== v.g + v.e + v.p && (v.pj == null || Math.abs(v.pj - (v.g + v.e + v.p)) > 0)) v.pj = v.g + v.e + v.p; if (useRule && v.g != null && v.e != null && v.pts !== v.g * 3 + v.e) v.pts = v.g * 3 + v.e; });
  return out.sort((a, b) => (b.v.pts == null ? -1e9 : b.v.pts) - (a.v.pts == null ? -1e9 : a.v.pts) || (b.v.dg || 0) - (a.v.dg || 0));
}

// ---- Lectura por posición de cada carácter (más fiable que el texto suelto: separa números pegados y celdas vacías) ----
const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const DIG = /[0-9]/, SIGN = /[+\-−–]/, LOOK = /[OoIl]/;
const toDigit = (c) => (/[Oo]/.test(c) ? '0' : /[Il]/.test(c) ? '1' : c);
const HEAD = { pj: ['PJ', 'J', 'PL', 'PLD', 'MP', 'JUG', 'PART', 'PP.'], g: ['G', 'W', 'V', 'PG', 'GAN', 'WIN'], e: ['E', 'D', 'T', 'EMP', 'DRAW', 'PE'], p: ['P', 'L', 'PP', 'PER', 'LOSS', 'PD'], gf: ['GF', 'F', 'GA+', 'GFA'], gc: ['GC', 'A', 'GE', 'GA', 'GEC'], dg: ['DG', 'DIF', 'GD', 'DF', '+/-'], pts: ['PTS', 'PT', 'PUNTOS', 'PTOS', 'P'] };

// chars: [{ t, x0, y0, x1, y1 }] en cualquier orden. Devuelve { rows:[{name, nums}], keys:[…]|null } (keys = columnas leídas del encabezado, si se entienden).
export function parseSymbols(chars) {
  const cs = (chars || []).filter((c) => c && c.t && /\S/.test(c.t) && c.x1 > c.x0 && c.y1 > c.y0).map((c) => ({ ...c, yc: (c.y0 + c.y1) / 2 }));
  if (cs.length < 8) return { rows: [], keys: null };
  const alnum = cs.filter((c) => /[\p{L}\p{N}]/u.test(c.t)); const h = med(alnum.map((c) => c.y1 - c.y0)) || 12;
  // 1) filas por altura
  cs.sort((a, b) => a.yc - b.yc); const lines = [];
  cs.forEach((c) => { const L = lines[lines.length - 1]; if (L && Math.abs(c.yc - L.m) <= 0.6 * h) { L.cs.push(c); L.m = (L.m * (L.cs.length - 1) + c.yc) / L.cs.length; } else lines.push({ m: c.yc, cs: [c] }); });
  lines.forEach((L) => L.cs.sort((a, b) => a.x0 - b.x0));
  const isNumC = (c) => DIG.test(c.t) || SIGN.test(c.t) || c.t === ':' || (LOOK.test(c.t) && c.y1 - c.y0 >= 0.6 * h);
  // 2) dónde empieza la parte numérica de cada fila (sufijo de números)
  const starts = lines.map((L) => { let i = L.cs.length; while (i > 0) { const c = L.cs[i - 1]; if (DIG.test(c.t) || SIGN.test(c.t) || c.t === ':' || (i < L.cs.length && isNumC(c))) i--; else break; } return { n: L.cs.length - i, x: i < L.cs.length ? L.cs[i].x0 : null }; });
  const good = starts.filter((s) => s.x != null && s.n >= 3).map((s) => s.x); if (good.length < 2) return { rows: [], keys: null };
  const xs = med(good) - 0.4 * h;
  // 3) columnas = bandas verticales con caracteres (proyección), usando los dígitos de la zona numérica
  const tailC = []; lines.forEach((L) => L.cs.forEach((c) => { if (c.x0 >= xs && (isNumC(c) || /[A-Za-z%]/.test(c.t))) tailC.push(c); }));
  const bandsOf = (list, tol) => { const b = []; list.slice().sort((a, c) => a.x0 - c.x0).forEach((c) => { const L = b[b.length - 1]; if (L && c.x0 <= L.x1 + tol) { L.x1 = Math.max(L.x1, c.x1); L.n++; } else b.push({ x0: c.x0, x1: c.x1, n: 1 }); }); return b; };
  const dataLines = lines.filter((L, k) => starts[k].n >= 2);
  const numOnly = []; dataLines.forEach((L) => L.cs.forEach((c) => { if (c.x0 >= xs && isNumC(c)) numOnly.push(c); }));
  let cols = bandsOf(numOnly, 0.12 * h).filter((b) => b.n >= Math.max(2, 0.3 * dataLines.length));
  if (!cols.length) return { rows: [], keys: null };
  // columnas casi pegadas (dos columnas leídas como una): si una banda es mucho más ancha que las demás, se parte por su valle de caracteres
  const wmed = med(cols.map((b) => b.x1 - b.x0)); const split = [];
  cols.forEach((b) => {
    const w = b.x1 - b.x0; if (cols.length < 3 || w < 1.7 * wmed || numOnly.some((c) => c.t === ':' && c.x0 >= b.x0 - 1 && c.x1 <= b.x1 + 1)) { split.push(b); return; }
    const cov = new Array(Math.ceil(w) + 1).fill(0); numOnly.forEach((c) => { if (c.x0 >= b.x0 - 1 && c.x1 <= b.x1 + 1) for (let x = Math.max(0, Math.floor(c.x0 - b.x0)); x <= Math.min(cov.length - 1, Math.ceil(c.x1 - b.x0)); x++) cov[x]++; });
    const mx = Math.max.apply(null, cov); let bi = -1, bv = 1e9; for (let x = Math.floor(0.25 * w); x <= Math.ceil(0.75 * w); x++) if (cov[x] < bv) { bv = cov[x]; bi = x; }
    if (bi >= 0 && bv <= 0.4 * mx) { split.push({ x0: b.x0, x1: b.x0 + bi, n: b.n }, { x0: b.x0 + bi, x1: b.x1, n: b.n }); } else split.push(b);
  });
  cols = split;
  // 4) cada fila: nombre (a la izquierda) + una celda por columna
  const rows = [];
  lines.forEach((L, k) => {
    if (starts[k].n < 1) return;
    const nameC = L.cs.filter((c) => c.x0 < xs), cells = cols.map(() => []);
    L.cs.forEach((c) => { if (c.x0 < xs) return; const xc = (c.x0 + c.x1) / 2; let j = cols.findIndex((b) => xc >= b.x0 - 0.1 * h && xc <= b.x1 + 0.1 * h); if (j < 0) { let d = 1e9; cols.forEach((b, q) => { const dd = Math.abs(xc - (b.x0 + b.x1) / 2); if (dd < d) { d = dd; j = q; } }); if (d > 1.5 * h) return; } cells[j].push(c); });
    // nombre con espacios donde hay hueco
    let name = ''; nameC.forEach((c, i) => { if (i && c.x0 - nameC[i - 1].x1 > 0.3 * h) name += ' '; name += c.t; });
    rows.push({ name, cells: cells.map((l) => l.sort((a, b) => a.x0 - b.x0).map((c) => c.t).join('')), y: L.m });
  });
  // 5) ¿alguna columna es «GF:GC» en una sola celda? se separa en dos
  const sepRe = /^(\d+)[:\-–](\d+)$/;
  for (let j = cols.length - 1; j >= 0; j--) { const filled = rows.filter((r) => r.cells[j]); const sp = filled.filter((r) => sepRe.test(r.cells[j].replace(/\s/g, ''))); if (filled.length && sp.length >= 0.5 * filled.length) rows.forEach((r) => { const m = sepRe.exec((r.cells[j] || '').replace(/\s/g, '')); r.cells.splice(j, 1, m ? m[1] : '', m ? m[2] : ''); }); }
  const nc = rows.length ? rows[0].cells.length : 0;
  // 6) encabezado (si se entiende): fila de arriba con textos tipo PJ G E P GF GC DG Pts
  let keys = null; const head = rows.find((r) => /[A-Za-z]/.test(r.cells.join('')) && r.cells.filter((c) => /^[A-Za-z+/.\-]{1,6}$/.test(c)).length >= Math.max(3, nc - 2));
  if (head && head.cells.length === nc) {
    const k = head.cells.map((c, i) => { const u = String(c).toUpperCase(); if (u === 'P') return i === nc - 1 ? 'pts' : 'p'; return Object.keys(HEAD).find((key) => HEAD[key].includes(u)) || null; });
    if (new Set(k.filter(Boolean)).size === k.filter(Boolean).length && k.includes('pts') && k.filter(Boolean).length >= nc - 1) keys = k;
  }
  const rank = rows.filter((r) => /^[^\p{L}\p{N}]*#?\d{1,2}[.)]?\s*[^\p{N}]/u.test(r.name)).length >= 0.6 * rows.length;
  const clean0 = (n) => { let t = n.replace(/^[^\p{L}\p{N}]+/u, ''); if (rank) t = t.replace(/^#?\d{1,2}[.)]?\s*/, ''); return t.replace(/^[^\p{L}\p{N}]+/u, ''); };
  const lone = rows.filter((r) => /^\S\s+\S/.test(clean0(r.name))).length >= 0.5 * rows.length; // el escudo del equipo leído como una letra suelta
  const out = [];
  rows.forEach((r) => {
    if (r === head) return; const nums = r.cells.map((c) => { const t = c.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/−|–/g, '-').replace(/[^0-9+\-]/g, ''); return t === '' || t === '+' || t === '-' ? null : parseInt(t, 10); });
    let name = clean0(r.name); if (lone) name = name.replace(/^\S\s+(?=\S)/, ''); name = cleanNick(name.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})\]!.]+$/gu, '').trim());
    if (!/\p{L}/u.test(name) || nums.filter((x) => x != null).length < 1) return; out.push({ name, nums: nums.map((x) => (x == null ? 0 : x)) });
  });
  return { rows: out, keys };
}
