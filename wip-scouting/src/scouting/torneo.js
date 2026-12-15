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
