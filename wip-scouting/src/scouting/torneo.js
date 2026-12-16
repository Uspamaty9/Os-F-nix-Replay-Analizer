import { standings } from './model';
// Cálculos puros de torneos: tabla de puntos, estadísticas, goleadores y calendario todos-contra-todos. Sin datos inventados:
// todo sale de los partidos con repetición y de los resultados escritos a mano de las jornadas (model.results).

// Tabla con TODOS los equipos de la competición (los que aún no juegan salen con ceros)
export function tabla(model, comp) {
  const rows = standings(model, comp.id); const seen = new Set(rows.map((r) => r.teamId));
  (comp.teamIds || []).forEach((id) => { if (!seen.has(id)) rows.push({ teamId: id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }); });
  return rows.filter((r) => model.teamById.get(r.teamId));
}

// Estadísticas del torneo a partir de los resultados (cada partido cuenta una sola vez)
export function estadisticas(model, comp) {
  const res = model.results.filter((r) => r.competitionId === comp.id);
  const once = new Map(); res.forEach((r) => { const k = r.matchId || r.fixtureId; if (!once.has(k) || r.gf >= r.ga) once.set(k, r); });
  const games = Array.from(once.values()); const goals = games.reduce((s, r) => s + r.gf + r.ga, 0);
  const tb = tabla(model, comp).filter((r) => r.pj > 0);
  const best = (f, asc) => tb.slice().sort((a, b) => (asc ? f(a) - f(b) : f(b) - f(a)))[0] || null;
  const big = games.slice().sort((a, b) => Math.abs(b.gf - b.ga) - Math.abs(a.gf - a.ga) || (b.gf + b.ga) - (a.gf + a.ga))[0] || null;
  return { partidos: games.length, goles: goals, promedio: games.length ? goals / games.length : null, ataque: best((r) => r.gf), defensa: best((r) => r.gc / r.pj, true), goleada: big, empates: games.filter((r) => r.gf === r.ga).length };
}

// Goleadores de los partidos con repetición vinculados al torneo (todos los equipos)
export function goleadores(model, comp) {
  const by = new Map();
  model.rows.filter((r) => r.competitionId === comp.id).forEach((r) => {
    const k = r.playerId || 'n:' + r.nick; const x = by.get(k) || { k, nick: r.nick, teamId: r.teamId, g: 0, a: 0, pj: 0 };
    x.g += r.goals || 0; x.a += r.assists || 0; x.pj++; by.set(k, x);
  });
  return Array.from(by.values()).filter((x) => x.g || x.a).sort((a, b) => b.g - a.g || b.a - a.a || a.pj - b.pj);
}

// Todos contra todos (método del círculo). Devuelve rondas de pares [local, visitante]. Con equipos impares uno descansa cada ronda.
export function todosContraTodos(ids, vuelta) {
  const t = ids.slice(); if (t.length < 2) return []; if (t.length % 2) t.push(null);
  const n = t.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) pairs.push(r % 2 ? [b, a] : [a, b]); }
    rounds.push(pairs); t.splice(1, 0, t.pop());
  }
  return vuelta ? rounds.concat(rounds.map((rd) => rd.map((p) => [p[1], p[0]]))) : rounds;
}

// ===== Formato libre por fases =====
// comp.phases = [{ id, name, kind: 'liga'|'grupos'|'eliminatoria'|'manual', vueltas, ngroups, perGroup, extra, top, pair, teamIds, groups, byes, generated }]
// comp.pts = { w, d, l }. Cada fixture lleva phase (id de fase) y, en grupos, group.
export const PTS0 = { w: 3, d: 1, l: 0 };
export const ptsCfg = (comp) => Object.assign({}, PTS0, comp && comp.pts);
export const pow2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };
export const pairUpIds = (ids) => { const out = []; for (let i = 0; i + 1 < ids.length; i += 2) out.push([ids[i], ids[i + 1]]); return out; };

// goles de un fixture: repetición vinculada o resultado escrito a mano. goalsOf(f) -> [local, visitante] | null
export function fxOfPhase(comp, phase, fixtures) {
  const first = comp.phases[0] === phase; const man = comp.phases.find((p) => p.kind === 'manual');
  return fixtures.filter((f) => f.competitionId === comp.id && (f.phase === phase.id || (!f.phase && (man ? man === phase : first))));
}
// Tabla de unos equipos con sus fixtures. Orden: puntos, diferencia, goles a favor, nombre.
export function tablaDe(fixtures, teamIds, goalsOf, pts, nameOf) {
  const t = new Map(teamIds.map((id) => [id, { teamId: id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }]));
  fixtures.forEach((f) => {
    const g = goalsOf(f); if (!g || !t.has(f.homeId) || !t.has(f.awayId)) return;
    [[f.homeId, g[0], g[1]], [f.awayId, g[1], g[0]]].forEach(([id, a, b]) => { const x = t.get(id); x.pj++; x.gf += a; x.gc += b; if (a > b) { x.g++; x.pts += pts.w; } else if (a === b) { x.e++; x.pts += pts.d; } else { x.p++; x.pts += pts.l; } });
  });
  return Array.from(t.values()).sort((a, b) => (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)) || (b.gf - a.gf) || (nameOf ? nameOf(a.teamId).localeCompare(nameOf(b.teamId)) : 0));
}
export function ganadorDe(f, goalsOf) {
  const g = goalsOf(f); if (!g) return null; if (g[0] !== g[1]) return g[0] > g[1] ? f.homeId : f.awayId; return f.pen === 'H' ? f.homeId : f.pen === 'A' ? f.awayId : null;
}
// ¿Quedan partidos de la fase sin resultado?
export const faseCompleta = (fixtures, goalsOf) => fixtures.length > 0 && fixtures.every((f) => !!goalsOf(f));

// Genera los partidos de una fase con unos equipos ya ordenados (semillas). Devuelve { fixtures, groups, byes }.
// manualGroups (solo grupos): [{ name, teamIds }] con la composición elegida por el usuario (tamaños libres, también impares).
export const letter = (i) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '');
export function generarFase(phase, ids, manualGroups, groupOf) {
  const out = { fixtures: [], groups: null, byes: [] }; const base = { phase: phase.id };
  const rrN = (list, extra) => { const v = Math.max(1, +phase.vueltas || 1); const rounds = todosContraTodos(list, false); let n = 0; for (let k = 0; k < v; k++) rounds.forEach((rd) => { n++; rd.forEach((p) => out.fixtures.push(Object.assign({ round: String(n), homeId: k % 2 ? p[1] : p[0], awayId: k % 2 ? p[0] : p[1] }, base, extra))); }); };
  if (phase.kind === 'liga') rrN(ids);
  else if (phase.kind === 'grupos') {
    const g = Math.max(1, +phase.ngroups || 2); const names = phase.groupNames || [];
    out.groups = manualGroups || Array.from({ length: g }, (_, i) => ({ name: (names[i] || '').trim() || letter(i), teamIds: ids.filter((_, k) => k % g === i) }));
    out.groups.forEach((gr) => rrN(gr.teamIds, { group: gr.name }));
  } else if (phase.kind === 'eliminatoria') {
    const nb = pow2(ids.length) - ids.length; out.byes = ids.slice(0, nb); const play = ids.slice(nb);
    if (phase.pair === 'orden') pairUpIds(play).forEach((p) => out.fixtures.push(Object.assign({ round: '1', homeId: p[0], awayId: p[1] }, base)));
    else {
      const pairs = []; for (let i = 0; i < play.length / 2; i++) pairs.push([play[i], play[play.length - 1 - i]]);
      // evita cruces de equipos del mismo grupo cuando se puede (intercambia rivales entre cruces)
      if (groupOf) { const bad = (p) => { const a = groupOf(p[0]), b = groupOf(p[1]); return a != null && a === b; };
        for (let i = 0; i < pairs.length; i++) if (bad(pairs[i])) for (let j = 0; j < pairs.length; j++) { if (j === i) continue; const A = [pairs[i][0], pairs[j][1]], B = [pairs[j][0], pairs[i][1]]; if (!bad(A) && !bad(B)) { pairs[i] = A; pairs[j] = B; break; } } }
      pairs.forEach((p) => out.fixtures.push(Object.assign({ round: '1', homeId: p[0], awayId: p[1] }, base)));
    }
  }
  return out;
}
// Equipos que pasan de una fase a la siguiente, ordenados por semilla (mejor primero).
export function clasificadosDe(phase, fixtures, goalsOf, pts, nameOf) {
  if (phase.kind === 'eliminatoria') {
    const rounds = {}; fixtures.forEach((f) => { (rounds[f.round] = rounds[f.round] || []).push(f); });
    const ks = Object.keys(rounds).sort((a, b) => a - b); if (!ks.length) return [];
    const last = rounds[ks[ks.length - 1]]; return last.map((f) => ganadorDe(f, goalsOf)).filter(Boolean);
  }
  if (phase.kind === 'grupos' && phase.groups) {
    const per = Math.max(1, +phase.perGroup || 1); const tabs = phase.groups.map((g) => tablaDe(fixtures.filter((f) => f.group === g.name), g.teamIds, goalsOf, pts, nameOf));
    const main = []; for (let pos = 0; pos < per; pos++) tabs.forEach((t) => { if (t[pos]) main.push(t[pos]); });
    const rest = []; tabs.forEach((t) => t.slice(per).forEach((r) => rest.push(r)));
    rest.sort((a, b) => (b.pts / (b.pj || 1) - a.pts / (a.pj || 1)) || ((b.gf - b.gc) - (a.gf - a.gc)) || (b.gf - a.gf));
    return main.concat(rest.slice(0, Math.max(0, +phase.extra || 0))).map((r) => r.teamId);
  }
  const ids = phase.teamIds || []; return tablaDe(fixtures, ids, goalsOf, pts, nameOf).slice(0, Math.max(2, +phase.top || ids.length)).map((r) => r.teamId);
}
export const KINDS = [['liga', 'Liga (todos contra todos)'], ['grupos', 'Grupos'], ['eliminatoria', 'Eliminación directa'], ['manual', 'Libre (tú programas los partidos)']];
// Plantillas para empezar rápido; después se edita todo
export function plantilla(k) {
  const P = (o) => Object.assign({ id: '', name: '', kind: 'liga', vueltas: 1, ngroups: 2, perGroup: 2, extra: 0, top: 4, pair: 'seed' }, o);
  const l = { liga: [P({ name: 'Liga', kind: 'liga', top: 0 })], copa: [P({ name: 'Eliminatoria', kind: 'eliminatoria', pair: 'orden' })], grupos: [P({ name: 'Fase de grupos', kind: 'grupos' }), P({ name: 'Fase final', kind: 'eliminatoria' })], ligafinal: [P({ name: 'Liga', kind: 'liga', top: 4 }), P({ name: 'Playoffs', kind: 'eliminatoria' })], vacio: [P({ name: 'Fase 1', kind: 'manual' })] };
  return (l[k] || l.vacio).map((p, i) => Object.assign(p, { id: 'p' + (i + 1) }));
}

// Un torneo es lo creado con el constructor de «Más → Torneos» (lleva `format`); una liga es lo que se sigue en la pestaña «Ligas» (sin `format`).
export const isTorneo = (c) => !!(c && c.format);
