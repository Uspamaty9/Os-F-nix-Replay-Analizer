// SELECCIÓN DE CLIPS: de los eventos detectados arma los tramos de la repetición que se grabarán.
// Reglas: segundos antes (incluye el inicio de la jugada), desarrollo completo, segundos después; eventos cercanos de una misma jugada = un solo clip;
// sin duplicados; orden cronológico; límites de duración y de cantidad según el modo.
import { TYPES } from './events.js';
import { pausedMs } from '../analysis.js';

export const MODES = [
  ['best', 'Resumen'], ['spike', 'Estilo Spike'], ['player', 'Un jugador'], ['goals', 'Solo goles'], ['full', 'Completo (largo)'], ['custom', 'Personalizado'],
];
// Segundos antes y después por tipo (se pueden cambiar en el modo personalizado)
export const DEFAULT_WIN = { goal: [6, 5], save: [4, 3.5], chance: [4.5, 3.5], counter: [3, 3.5], attack: [5.5, 3.5], combo: [4, 3], dribble: [4, 3.5], block: [4, 3.5], shot: [4, 3.5] };
// Colchón al final de cada clip (s) y cuánto puede alargarse un clip mientras la jugada sigue viva (s). Con tiempos aproximados (`loose`) las ventanas se agrandan.
export const TAIL = 1.2, MAX_EXT = 6, LOOSE = [1.5, 3];
// Estilo Spike: todos los goles + hasta 14 jugadas extra (paradas > bloqueos > tiros, dentro de cada tipo el tiro más fuerte primero), con las ventanas de Spike
// (segundos antes/después) y jugadas a menos de 0,5 s = un solo clip. «Un jugador»: sus goles, asistencias, tiros, paradas y bloqueos.
export const SPIKE_WIN = { goal: [6, 2.5], own: [5, 2.5], save: [4, 2], block: [3.5, 1.5], shot: [3.5, 1.5] };
const SPIKE_RANK = { save: 3, block: 2, chance: 1, shot: 1 };
export const DEFAULTS = { mode: 'best', types: ['goal', 'save', 'chance', 'counter', 'block'], maxClips: 12, maxSeconds: 150, pre: null, post: null, team: 'both', gap: 2.5 };

const score = (e) => e.importance * 10 + e.confidence * 5 + (e.xg || 0) * 4 + (e.tag ? 3 : 0);

// Duración objetivo del resumen (s de VIDEO final, con cámara lenta y fundidos): un % del partido con mínimo y máximo.
export const LENGTHS = [['short', 'Corto'], ['normal', 'Normal'], ['long', 'Largo']];
const LEN = { short: [0.05, 30, 75], normal: [0.09, 45, 150], long: [0.14, 75, 240] };
export const SLOW_SEC = 9, FADE_SEC = 0.4; // una repetición lenta de gol (4,5 s a 0,5×) dura 9 s de video
export function budgetFor(length, matchSec) { const [p, lo, hi] = LEN[length] || LEN.normal; const m = matchSec > 0 ? matchSec : 600; return Math.round(Math.max(lo, Math.min(hi, m * p))); }
export const clipCost = (c) => c.seconds + FADE_SEC + (c.slowGoals ? c.slowGoals.length * SLOW_SEC : 0);
export const totalCost = (clips) => clips.reduce((s, c) => s + clipCost(c), 0);

export function optionsFor(mode, custom) {
  const base = Object.assign({}, DEFAULTS, { mode });
  if (mode === 'spike' || mode === 'player') return Object.assign(base, { team: 'both', slow: false, maxClips: 99, maxSeconds: 0 }, custom || {});
  if (mode === 'goals') return Object.assign(base, { types: ['goal'], maxClips: 99, maxSeconds: 0 });
  if (mode === 'full') return Object.assign(base, { types: ['goal', 'save', 'chance', 'counter', 'attack', 'combo', 'dribble', 'block', 'shot'], maxClips: 60, maxSeconds: 0 });
  if (mode === 'best') return Object.assign(base, { types: ['goal', 'save', 'chance', 'counter', 'attack', 'combo', 'dribble', 'block', 'shot'], maxClips: 99, maxSeconds: 0, length: 'normal', slow: true });
  return Object.assign(base, custom || {});
}

// events: salida de detectEvents. Devuelve clips ordenados: { id, replay, t0, t1 (ms de repetición), seconds, main, events, type, label, score, selected }
function selectSpike(events, o, repLens) {
  const win = (e) => SPIKE_WIN[e.type === 'goal' && e.own ? 'own' : e.type === 'chance' ? 'shot' : e.type] || null;
  let list = (events || []).filter((e) => win(e) && (o.team === 'both' || e.team === o.team)); const player = o.mode === 'player';
  if (player) list = list.filter((e) => (e.players || []).includes(o.nick));
  const goals = list.filter((e) => e.type === 'goal'); const rest = list.filter((e) => e.type !== 'goal').sort((a, b) => (SPIKE_RANK[b.type] - SPIKE_RANK[a.type]) || ((b.speed || 0) - (a.speed || 0)) || (score(b) - score(a)));
  const pick = goals.concat(rest.slice(0, player ? 60 : 14)); const cl = [];
  pick.sort((a, b) => (a.replay - b.replay) || (a.ms - b.ms)).forEach((e) => {
    const [a, b] = win(e); const c = { replay: e.replay, t0: Math.max(0, e.ms - a * 1000), t1: e.ms + b * 1000, events: [e] }; const last = cl[cl.length - 1];
    if (last && last.replay === c.replay && c.t0 <= last.t1 + 500) { last.t1 = Math.max(last.t1, c.t1); last.events.push(e); } else cl.push(c);
  });
  cl.forEach((c) => { const L = repLens && repLens[c.replay]; if (L) c.t1 = Math.min(c.t1, L - 500); c.main = c.events.slice().sort((a, b) => (b.type === 'goal') - (a.type === 'goal') || (SPIKE_RANK[b.type] || 0) - (SPIKE_RANK[a.type] || 0) || score(b) - score(a))[0]; c.type = c.main.type; c.label = c.main.label + (c.events.length > 1 ? ' · ' + c.events.length + ' jugadas' : ''); c.seconds = (c.t1 - c.t0) / 1000; c.score = Math.max(...c.events.map(score)); c.goals = c.events.filter((e) => e.type === 'goal').map((e) => e.ms); c.slowGoals = o.slow ? c.goals.slice(0, 3) : []; c.id = 'c' + c.replay + '-' + Math.round(c.t0); c.selected = true; });
  return cl.filter((c) => c.seconds >= 2);
}

export function selectClips(events, opts, repLens) {
  const o = Object.assign({}, DEFAULTS, opts || {});
  if (o.mode === 'spike' || o.mode === 'player') return selectSpike(events, o, repLens); const want = new Set(o.types);
  let list = (events || []).filter((e) => want.has(e.type) && (o.team === 'both' || e.team === o.team || (e.players || []).includes(o.nick)));
  if (o.mode === 'goals') list = list.filter((e) => e.type === 'goal');
  const win = (e) => { const d = DEFAULT_WIN[e.type] || [4, 3]; return [o.pre != null ? o.pre : d[0], o.post != null ? o.post : d[1]]; };
  const mk = (e, kk) => { // ventana del clip: segundos antes/después (por tipo), cierre por contenido (hasta que muere la jugada) y colchón
    const [a0, b0] = win(e).map((v) => v * (kk || 1)); const a = a0 + (o.loose ? LOOSE[0] : 0), b = b0 + (o.loose ? LOOSE[1] : 0);
    const start = e.f0 != null ? Math.min(e.ms - a * 1000, (e.f0 * 1000) / 60 - 1500) : e.ms - a * 1000;
    let t1 = e.ms + b * 1000; if (e.fEnd != null) t1 = Math.max(t1, Math.min((e.fEnd * 1000) / 60, e.ms + (b + MAX_EXT) * 1000));
    return { replay: e.replay, t0: Math.max(0, Math.max(start, e.ms - (a + 5) * 1000)), t1: t1 + TAIL * 1000, events: [e] };
  };
  const slowOn = !!o.slow; const noSlow = new Set(); // goles (ms) a los que se les quita la cámara lenta si no caben
  const goals = list.filter((e) => e.type === 'goal'); const rest = list.filter((e) => e.type !== 'goal').sort((a, b) => score(b) - score(a));
  // evita duplicados: el mismo tipo de evento a menos de 1,5 s es el mismo suceso (los de tipos distintos de una misma jugada se fusionan en un clip)
  const kept = []; rest.forEach((e) => { if (!kept.some((k) => k.replay === e.replay && k.type === e.type && Math.abs(k.ms - e.ms) < 1500)) kept.push(e); });
  // ventanas y fusión de jugadas cercanas
  let k = 1;
  const build = (arr) => {
    const cl = []; arr.slice().sort((a, b) => (a.replay - b.replay) || (a.ms - b.ms)).forEach((e) => {
      const c = mk(e, k); const last = cl[cl.length - 1];
      if (last && last.replay === c.replay && c.t0 <= last.t1 + o.gap * 1000) { last.t1 = Math.max(last.t1, c.t1); last.t0 = Math.min(last.t0, c.t0); last.events.push(e); } else cl.push(c);
    });
    cl.forEach((c) => { const L = repLens && repLens[c.replay]; if (L) c.t1 = Math.min(c.t1, L - 500); c.t0 = Math.max(0, c.t0); c.main = c.events.slice().sort((a, b) => score(b) - score(a))[0]; c.type = c.main.type; c.label = c.main.label + (c.events.length > 1 ? ' · ' + c.events.length + ' jugadas' : ''); c.skipMs = o.pauses ? pausedMs(o.pauses, c.replay, c.t0, c.t1) : 0; c.seconds = (c.t1 - c.t0 - c.skipMs) / 1000; /* las pausas no salen en el video */ c.score = Math.max(...c.events.map(score)); c.goals = c.events.filter((e) => e.type === 'goal').map((e) => e.ms); c.slowGoals = slowOn ? c.goals.filter((ms) => !noSlow.has(ms)).slice(0, 3) : []; c.id = 'c' + c.replay + '-' + Math.round(c.t0); c.selected = true; });
    return cl.filter((c) => c.seconds >= 2);
  };
  let clips;
  if (o.mode === 'best') {
    // RESUMEN CON PRESUPUESTO: duración objetivo en segundos de video final (cámara lenta y fundidos incluidos).
    const budget = o.budget != null ? o.budget : budgetFor(o.length, o.matchSec);
    clips = build(goals);
    if (totalCost(clips) > budget) { // los goles solos no caben: 1) se quita la cámara lenta empezando por los goles menos importantes; 2) se acortan las ventanas (hasta 60 %)
      goals.slice().sort((a, b) => score(a) - score(b)).forEach((g) => { if (totalCost(clips) > budget) { noSlow.add(g.ms); clips = build(goals); } });
      while (totalCost(clips) > budget && k > 0.6) { k = Math.round((k - 0.1) * 10) / 10; clips = build(goals); }
    }
    // el resto se llena con las mejores jugadas, con variedad (se penaliza repetir tipo o cargar un solo equipo)
    const pool = kept.slice(); const picked = []; const cnt = {}, tm = { R: 0, B: 0 };
    while (pool.length) {
      let bi = 0, bs = -1e9;
      pool.forEach((e, i) => { const other = e.team === 'R' ? 'B' : 'R'; const sc = score(e) - 2.5 * (cnt[e.type] || 0) - 5 * Math.max(0, (tm[e.team] || 0) - (tm[other] || 0)); if (sc > bs) { bs = sc; bi = i; } });
      const e = pool.splice(bi, 1)[0]; const trial = build(goals.concat(picked, [e]));
      if (totalCost(trial) <= budget) { picked.push(e); cnt[e.type] = (cnt[e.type] || 0) + 1; tm[e.team] = (tm[e.team] || 0) + 1; clips = trial; }
    }
    clips.budget = budget;
  } else {
    // modos sin presupuesto: siempre todos los goles; el resto por puntuación hasta el máximo de clips
    const cap = Math.max(0, o.maxClips - goals.length);
    clips = build(goals.concat(kept.slice(0, cap)));
    // tope de duración (nunca se quitan goles; se quitan antes las jugadas de menor puntuación)
    if (o.maxSeconds > 0) { while (clips.reduce((s, c) => s + c.seconds, 0) > o.maxSeconds) { const drop = clips.filter((c) => c.type !== 'goal').sort((a, b) => a.score - b.score)[0]; if (!drop) break; clips = clips.filter((c) => c !== drop); } }
  }
  return clips;
}
export const totalSeconds = (clips) => clips.filter((c) => c.selected).reduce((s, c) => s + c.seconds, 0);
export const typeInfo = (t) => TYPES[t];
