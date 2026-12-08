// Clasificación propia a partir de texto pegado (analizador puro, se prueba en Node).
// Acepta «1. Equipo | PJ: 1 | PG: 1 | PE: 0 | PP: 0 | GF: 7 | GC: 0 | DG: +7 | Pts: 3» y también filas «Equipo 1 1 0 0 7 0 7 3».
import { cleanNick } from './ingest';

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
