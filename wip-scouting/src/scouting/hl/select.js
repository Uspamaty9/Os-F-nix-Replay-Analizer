// SELECCIÓN DE CLIPS: de los eventos detectados arma los tramos de la repetición que se grabarán.
// Reglas: segundos antes (incluye el inicio de la jugada), desarrollo completo, segundos después; eventos cercanos de una misma jugada = un solo clip;
// sin duplicados; orden cronológico; límites de duración y de cantidad según el modo.
import { TYPES } from './events.js';

export const MODES = [
  ['full', 'Resumen completo'], ['best', 'Mejores jugadas'], ['goals', 'Solo goles'], ['custom', 'Personalizado'],
];
// Segundos antes y después por tipo (se pueden cambiar en el modo personalizado)
export const DEFAULT_WIN = { goal: [6, 5], save: [4, 3.5], chance: [4.5, 3.5], counter: [3, 3.5], attack: [5.5, 3.5], combo: [4, 3], block: [4, 3.5], shot: [4, 3.5] };
// Colchón al final de cada clip (s) y cuánto puede alargarse un clip mientras la jugada sigue viva (s). Con tiempos aproximados (`loose`) las ventanas se agrandan.
export const TAIL = 1.2, MAX_EXT = 6, LOOSE = [1.5, 3];
export const DEFAULTS = { mode: 'best', types: ['goal', 'save', 'chance', 'counter', 'block'], maxClips: 12, maxSeconds: 150, pre: null, post: null, team: 'both', gap: 2.5 };

const score = (e) => e.importance * 10 + e.confidence * 5 + (e.xg || 0) * 4 + (e.tag ? 3 : 0);

export function optionsFor(mode, custom) {
  const base = Object.assign({}, DEFAULTS, { mode });
  if (mode === 'goals') return Object.assign(base, { types: ['goal'], maxClips: 99, maxSeconds: 0 });
  if (mode === 'full') return Object.assign(base, { types: ['goal', 'save', 'chance', 'counter', 'attack', 'combo', 'block', 'shot'], maxClips: 60, maxSeconds: 0 });
  if (mode === 'best') return Object.assign(base, { types: ['goal', 'save', 'chance', 'counter', 'block'], maxClips: 12, maxSeconds: 150 });
  return Object.assign(base, custom || {});
}

// events: salida de detectEvents. Devuelve clips ordenados: { id, replay, t0, t1 (ms de repetición), seconds, main, events, type, label, score, selected }
export function selectClips(events, opts, repLens) {
  const o = Object.assign({}, DEFAULTS, opts || {}); const want = new Set(o.types);
  let list = (events || []).filter((e) => want.has(e.type) && (o.team === 'both' || e.team === o.team || (e.players || []).includes(o.nick)));
  if (o.mode === 'goals') list = list.filter((e) => e.type === 'goal');
  const win = (e) => { const d = DEFAULT_WIN[e.type] || [4, 3]; return [o.pre != null ? o.pre : d[0], o.post != null ? o.post : d[1]]; };
  // 1) lo que entra: siempre todos los goles; el resto por puntuación hasta el máximo de clips
  const goals = list.filter((e) => e.type === 'goal'); let rest = list.filter((e) => e.type !== 'goal').sort((a, b) => score(b) - score(a));
  // evita duplicados: el mismo tipo de evento a menos de 1,5 s es el mismo suceso (los de tipos distintos de una misma jugada se fusionan en un clip)
  const kept = []; rest.forEach((e) => { if (!kept.some((k) => k.replay === e.replay && k.type === e.type && Math.abs(k.ms - e.ms) < 1500)) kept.push(e); });
  const cap = Math.max(0, o.maxClips - goals.length);
  let chosen = goals.concat(kept.slice(0, cap));
  // 2) ventanas y fusión de jugadas cercanas
  const mk = (e) => {
    const [a0, b0] = win(e); const a = a0 + (o.loose ? LOOSE[0] : 0), b = b0 + (o.loose ? LOOSE[1] : 0);
    const start = e.f0 != null ? Math.min(e.ms - a * 1000, (e.f0 * 1000) / 60 - 1500) : e.ms - a * 1000;
    let t1 = e.ms + b * 1000; if (e.fEnd != null) t1 = Math.max(t1, Math.min((e.fEnd * 1000) / 60, e.ms + (b + MAX_EXT) * 1000)); // cierre por contenido: hasta que muere la jugada
    return { replay: e.replay, t0: Math.max(0, Math.max(start, e.ms - (a + 5) * 1000)), t1: t1 + TAIL * 1000, events: [e] };
  };
  const build = (arr) => {
    const cl = []; arr.slice().sort((a, b) => (a.replay - b.replay) || (a.ms - b.ms)).forEach((e) => {
      const c = mk(e); const last = cl[cl.length - 1];
      if (last && last.replay === c.replay && c.t0 <= last.t1 + o.gap * 1000) { last.t1 = Math.max(last.t1, c.t1); last.t0 = Math.min(last.t0, c.t0); last.events.push(e); } else cl.push(c);
    });
    cl.forEach((c) => { const L = repLens && repLens[c.replay]; if (L) c.t1 = Math.min(c.t1, L - 500); c.t0 = Math.max(0, c.t0); c.main = c.events.slice().sort((a, b) => score(b) - score(a))[0]; c.type = c.main.type; c.label = c.main.label + (c.events.length > 1 ? ' · ' + c.events.length + ' jugadas' : ''); c.seconds = (c.t1 - c.t0) / 1000; c.score = Math.max(...c.events.map(score)); c.goals = c.events.filter((e) => e.type === 'goal').map((e) => e.ms); c.id = 'c' + c.replay + '-' + Math.round(c.t0); c.selected = true; });
    return cl.filter((c) => c.seconds >= 2);
  };
  let clips = build(chosen);
  // 3) tope de duración (nunca se quitan goles; se quitan antes las jugadas de menor puntuación)
  if (o.maxSeconds > 0) { while (clips.reduce((s, c) => s + c.seconds, 0) > o.maxSeconds) { const drop = clips.filter((c) => c.type !== 'goal').sort((a, b) => a.score - b.score)[0]; if (!drop) break; clips = clips.filter((c) => c !== drop); } }
  return clips;
}
export const totalSeconds = (clips) => clips.filter((c) => c.selected).reduce((s, c) => s + c.seconds, 0);
export const typeInfo = (t) => TYPES[t];
