// Análisis extra del Centro de análisis: mapa de calor acumulado, xG estimado y rendimiento por duplas.
// Todo sale de los datos ya guardados de cada partido (sin tocar el motor). Lo estimado se rotula como "estimado".
import React, { useMemo } from 'react';
import { Card, Empty, SortTable } from './ui';
import { normNick } from './ingest';
import { partXg } from './xg';
import { fmtNum, fmtDur, outcomeOf, ownTeamId } from './model';

const GW = 24, GH = 12;
const partOf = (m) => m.rec.parts[m.rec.partIdx];
const posOf = (part) => (part && part.pos && part.pos.t && part.pos.t.length >= 10 && part.pos.gx ? part.pos : null);
// Eje de ataque: +1 si el bando ataca hacia x positiva.
const attackDir = (pos, team) => { const d = Math.sign(pos.gx[1] - pos.gx[0]) || 1; return team === 'R' ? d : -d; };
const yRange = (pos) => { let m = 60; Object.keys(pos.p).forEach((k) => pos.p[k].forEach((v, i) => { if (i % 2 && v != null && Math.abs(v) > m) m = Math.abs(v); })); return m; };

// Mapa de calor de un jugador en un partido: cuadrícula GH×GW normalizada (su portería a la izquierda, la rival a la derecha).
export function heatOfPlayer(m, nickKeys) {
  const part = partOf(m); const pos = posOf(part); if (!pos) return null;
  const pi = part.players.findIndex((p) => nickKeys.has(normNick(p.nick)) && (p.team === 'R' || p.team === 'B')); if (pi < 0 || !pos.p[pi]) return null;
  const team = part.players[pi].team; const d = attackDir(pos, team); const cx = (pos.gx[0] + pos.gx[1]) / 2, half = Math.abs(pos.gx[1] - pos.gx[0]) / 2 || 1; const ym = yRange(pos);
  const g = new Array(GW * GH).fill(0); let n = 0; const a = pos.p[pi];
  for (let i = 0; i < a.length; i += 2) {
    if (a[i] == null) continue; const x = ((a[i] - cx) / half) * d, y = a[i + 1] / ym;
    const cxI = Math.max(0, Math.min(GW - 1, Math.floor(((x + 1.12) / 2.24) * GW))), cyI = Math.max(0, Math.min(GH - 1, Math.floor(((y + 1) / 2) * GH)));
    g[cyI * GW + cxI]++; n++;
  }
  return n ? { g, n } : null;
}
export function heatOfPlayerTotal(matches, player) {
  const keys = new Set([normNick(player.nick)].concat((player.aliases || []).map(normNick)));
  const g = new Array(GW * GH).fill(0); let n = 0, used = 0;
  matches.forEach((m) => { const h = heatOfPlayer(m, keys); if (h) { used++; n += h.n; h.g.forEach((v, i) => { g[i] += v; }); } });
  return used ? { g, n, used } : null;
}

export function HeatMap({ heat }) {
  const max = Math.max.apply(null, heat.g); const W = 480, H = 260, cw = W / GW, ch = H / GH;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sc-heat" role="img" aria-label="Mapa de calor">
      <rect width={W} height={H} rx="10" fill="#1d2a22" />
      {heat.g.map((v, i) => { if (!v) return null; const t = Math.pow(v / max, 0.6); return <rect key={i} x={(i % GW) * cw} y={Math.floor(i / GW) * ch} width={cw + 0.5} height={ch + 0.5} fill={`hsl(${Math.round(55 - 55 * t)},90%,${Math.round(40 + 12 * t)}%)`} opacity={0.15 + 0.8 * t} />; })}
      <g stroke="#fff" strokeOpacity="0.5" fill="none" strokeWidth="1.5"><rect x="1" y="1" width={W - 2} height={H - 2} rx="9" /><line x1={W / 2} y1="1" x2={W / 2} y2={H - 1} /><circle cx={W / 2} cy={H / 2} r="30" /></g>
      <text x="10" y={H - 8} fontSize="11" fill="#fff" opacity="0.8">Su portería</text><text x={W - 10} y={H - 8} textAnchor="end" fontSize="11" fill="#fff" opacity="0.8">Ataca →</text>
    </svg>
  );
}
export function PlayerHeat({ matches, player }) {
  const heat = useMemo(() => heatOfPlayerTotal(matches, player), [matches, player]);
  return (
    <Card title="Mapa de calor" right={<span className="sc-sub">{heat ? heat.used + (heat.used === 1 ? ' partido' : ' partidos') : ''}</span>}>
      {heat ? <><HeatMap heat={heat} /><p className="sc-note">Dónde estuvo el jugador (1 posición por segundo), siempre atacando hacia la derecha. Solo cuenta partidos analizados con posiciones.</p></> : <Empty small>Sin posiciones guardadas. Se llenará con las repeticiones que analices o vuelvas a abrir.</Empty>}
    </Card>
  );
}

// ---- xG estimado: heurística transparente (no es un modelo entrenado) ----
// Parte del ángulo con que se ve la portería y la distancia; baja si hay rivales delante en la línea de tiro. Portería asumida de 128 de alto.
const GOAL_HALF = 64;
export function matchXg(m) { return partXg(partOf(m)); }
export function playerXg(matches, player) {
  const keys = [normNick(player.nick)].concat((player.aliases || []).map(normNick)); let xg = 0, n = 0;
  matches.forEach((m) => { const x = matchXg(m); if (!x) return; let got = false; keys.forEach((k) => { if (x.by[k] != null) { xg += x.by[k]; got = true; } }); if (got) n++; });
  return n ? { xg, n } : null;
}
export const mmss = (ticks) => fmtDur(ticks);

// ---- Rendimiento por duplas del equipo propio ----
export function pairStats(model, matches) {
  const own = ownTeamId(model); if (!own) return [];
  const byMatch = new Map(); model.rows.forEach((r) => { if (r.teamId !== own || !r.playerId) return; if (!byMatch.has(r.matchId)) byMatch.set(r.matchId, new Set()); byMatch.get(r.matchId).add(r.playerId); });
  const acc = new Map();
  matches.forEach((m) => {
    const set = byMatch.get(m.id); if (!set || set.size < 2) return; const side = m.redTeamId === own ? 'R' : m.blueTeamId === own ? 'B' : null; if (!side) return;
    const gf = m.score[side === 'R' ? 0 : 1], ga = m.score[side === 'R' ? 1 : 0]; const o = outcomeOf(gf, ga); const ids = Array.from(set).sort();
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = ids[i] + '|' + ids[j]; const e = acc.get(k) || { a: ids[i], b: ids[j], n: 0, W: 0, D: 0, L: 0, gf: 0, ga: 0 }; e.n++; e[o]++; e.gf += gf; e.ga += ga; acc.set(k, e); }
  });
  return Array.from(acc.values()).filter((e) => e.n >= 2).sort((x, y) => (y.W - y.L) / y.n - (x.W - x.L) / x.n || y.n - x.n);
}
export function PairsCard({ model, matches }) {
  const rows = useMemo(() => pairStats(model, matches).slice(0, 8), [model, matches]);
  const nm = (id) => { const p = model.playerById.get(id); return p ? p.nick : '—'; };
  return (
    <Card title="Duplas que mejor funcionan" right={<span className="sc-sub">mín. 2 partidos juntos</span>}>
      {!rows.length ? <Empty small>Hacen falta al menos 2 partidos de tu equipo con los mismos dos jugadores.</Empty> : <div className="sc-scrollx"><SortTable def={1} rowKey={(e) => e.a + e.b} cols={[{ label: 'Dupla', text: true, get: (e) => nm(e.a) + ' + ' + nm(e.b) }, { label: 'PJ', get: (e) => e.n }, { label: 'V-E-D', get: (e) => (e.W * 3 + e.D) / Math.max(1, e.n), cell: (e) => e.W + '-' + e.D + '-' + e.L }, { label: 'Dif.', get: (e) => e.gf - e.ga, cell: (e) => (e.gf - e.ga > 0 ? '+' : '') + (e.gf - e.ga) }]} rows={rows} /></div>}
    </Card>
  );
}
export { fmtNum };
