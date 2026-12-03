// xG estimado de un partido (heurística transparente, no un modelo entrenado). Sin dependencias para poder usarse desde varios módulos.
const nn = (s) => String(s == null ? '' : s).trim().toLowerCase();
const normNick = nn;
const posOf = (part) => (part && part.pos && part.pos.t && part.pos.t.length >= 10 && part.pos.gx ? part.pos : null);
// Portería asumida de ±64 de alto; baja si hay rivales delante en la línea de tiro.
const GOAL_HALF = 64;
export function partXg(part) {
  const pos = posOf(part); if (!pos) return null;
  const half = Math.abs(pos.gx[1] - pos.gx[0]) / 2 || 1; const seen = new Set(); const list = [];
  const add = (pIdx, ki, goal) => {
    if (seen.has(ki) || !part.kicks[ki] || !part.players[pIdx]) return; seen.add(ki);
    const team = part.players[pIdx].team; if (team !== 'R' && team !== 'B') return;
    const k = part.kicks[ki]; const gxT = team === 'R' ? pos.gx[1] : pos.gx[0]; const dx = Math.max(6, Math.abs(gxT - k[1]));
    const ang = Math.abs(Math.atan2(GOAL_HALF - k[2], dx) - Math.atan2(-GOAL_HALF - k[2], dx));
    let xg = 0.03 + 0.8 * Math.pow(ang / Math.PI, 1.2) * (1 - 0.45 * Math.min(1, dx / (1.6 * half)));
    let near = 0; const t = k[3];
    if (t != null) { let j = 0; while (j < pos.t.length - 1 && pos.t[j] < t) j++; part.players.forEach((q, qi) => { if (q.team && q.team !== team && q.team !== 'RB' && pos.p[qi] && pos.p[qi][2 * j] != null) { const qx = pos.p[qi][2 * j], qy = pos.p[qi][2 * j + 1]; if ((qx - k[1]) * (gxT - qx) > 0 && Math.abs(qy - k[2] * (1 - (qx - k[1]) / (gxT - k[1] || 1))) < 28 && Math.abs(gxT - qx) > 4) near++; } }); }
    xg *= Math.pow(0.82, Math.min(near, 3)); xg = Math.max(0.02, Math.min(0.92, xg));
    list.push({ p: pIdx, team, ki, xg, goal, t });
  };
  part.shots.forEach((s) => add(s[0], s[1], false));
  part.goals.forEach((g) => { if (!g.own) add(g.s, g.ki, true); });
  part.goals.forEach((g) => { const e = list.find((x) => x.ki === g.ki); if (e && !g.own) e.goal = true; });
  const tot = { R: 0, B: 0 }, by = {}; list.forEach((s) => { tot[s.team] += s.xg; const nk = normNick(part.players[s.p].nick); by[nk] = (by[nk] || 0) + s.xg; });
  return { R: tot.R, B: tot.B, by, shots: list };
}
