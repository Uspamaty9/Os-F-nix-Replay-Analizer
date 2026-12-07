// Centro de análisis · movimiento: mapa de pases en el campo, mapas de calor del equipo y tiempo de reacción.
// Solo de tu equipo (Mi equipo). Todo sale de datos guardados al analizar la repetición (posiciones, toques y reacciones del motor).
import React, { useMemo, useState } from 'react';
import { Card, Empty, Seg, Select, Hint } from './ui';
import { normNick } from './ingest';
import { ownTeamId, fmtNum, fmtPct } from './model';
import { HeatMap, heatOfPlayer } from './insights';

const partOf = (m) => m.rec.parts[m.rec.partIdx];
export const ownSideOf = (model, m) => { const o = ownTeamId(model); return o ? (m.redTeamId === o ? 'R' : m.blueTeamId === o ? 'B' : null) : null; };
const PALETTE = ['#C89A3D', '#5BC0BE', '#E56B6F', '#9B8CE0', '#8BC34A', '#F29E4C', '#4CC9F0', '#F72585'];

// Líneas de pase (toque de un jugador → siguiente toque de un compañero distinto), siempre atacando hacia la derecha.
export function passLines(part, side, nick) {
  const K = part.kicks || [], P = part.players || []; const brk = new Set(part.breaks || []);
  const gx = part.pos && part.pos.gx; const dRed = gx ? (Math.sign(gx[1] - gx[0]) || 1) : 1; const d = side === 'R' ? dRed : -dRed;
  const shots = new Set((part.shots || []).map((s) => s[1])); const lines = [];
  for (let i = 1; i < K.length; i++) {
    if (brk.has(i - 1)) continue; const a = K[i - 1], b = K[i]; if (a[0] === b[0] || shots.has(i - 1)) continue;
    const pa = P[a[0]], pb = P[b[0]]; if (!pa || !pb || pa.team !== side || pb.team !== side) continue;
    if (nick && pa.nick !== nick) continue;
    lines.push({ x1: a[1] * d, y1: a[2], x2: b[1] * d, y2: b[2], a: pa.nick, b: pb.nick });
  }
  // Tamaño real de la cancha de este partido: largo = línea de gol, alto = mayor |y| visto (toques y posiciones).
  let ym = 0; K.forEach((k) => { if (k[2] != null && Math.abs(k[2]) > ym) ym = Math.abs(k[2]); });
  if (part.pos && part.pos.p) Object.keys(part.pos.p).forEach((k) => part.pos.p[k].forEach((v, i) => { if (i % 2 && v != null && Math.abs(v) > ym) ym = Math.abs(v); }));
  const half = gx ? Math.max(Math.abs(gx[0]), Math.abs(gx[1]), 50) : 370;
  return { lines, half, hy: Math.max(ym, 0.3 * half, 60) };
}

// Las coordenadas llegan normalizadas (-1..1 en cada eje, por partido); `ratio` = alto/largo medio de las canchas.
function Pitch({ ratio = 0.46, children }) {
  const W = 480, H = Math.round(Math.max(200, Math.min(340, (W - 20) * ratio + 20))); const sx = (W - 20) / 2, sy = (H - 20) / 2;
  const X = (x) => 10 + (Math.max(-1, Math.min(1, x)) + 1) * sx, Y = (y) => 10 + (Math.max(-1, Math.min(1, y)) + 1) * sy;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sc-heat" role="img" aria-label="Campo">
      <rect width={W} height={H} rx="10" fill="#1d2a22" />
      <rect x="10" y="10" width={W - 20} height={H - 20} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" />
      <line x1={W / 2} y1="10" x2={W / 2} y2={H - 10} stroke="rgba(255,255,255,.35)" strokeWidth="1.5" /><circle cx={W / 2} cy={H / 2} r={Math.min(sy, 0.16 * (W - 20))} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" />
      {children(X, Y)}
      <text x="14" y={H - 14} fill="rgba(255,255,255,.55)" fontSize="10">Su portería</text><text x={W - 14} y={H - 14} fill="rgba(255,255,255,.55)" fontSize="10" textAnchor="end">Ataca →</text>
    </svg>
  );
}

// Partidos del alcance con tu equipo identificado
function mine(model, scope) { return scope.map((m) => ({ m, side: ownSideOf(model, m) })).filter((x) => x.side); }

function PassMapCard({ model, scope }) {
  const list = useMemo(() => mine(model, scope), [model, scope]); const [nick, setNick] = useState('');
  const names = useMemo(() => { const s = new Set(); list.forEach(({ m, side }) => partOf(m).players.forEach((p) => { if (p.team === side) s.add(p.nick); })); return Array.from(s).sort(); }, [list]);
  const agg = useMemo(() => { const lines = []; let rs = 0, nr = 0; list.forEach(({ m, side }) => { const r = passLines(partOf(m), side, nick); rs += r.hy / r.half; nr++; r.lines.forEach((l) => lines.push(Object.assign({}, l, { x1: l.x1 / r.half, x2: l.x2 / r.half, y1: l.y1 / r.hy, y2: l.y2 / r.hy }))); }); return { lines, ratio: nr ? rs / nr : 0.46 }; }, [list, nick]);
  const col = (n) => PALETTE[Math.max(0, names.indexOf(n)) % PALETTE.length];
  return (
    <Card title="Mapa de pases en el campo" right={<span className="sc-sub">{agg.lines.length} pases · {list.length} {list.length === 1 ? 'partido' : 'partidos'}</span>}>
      {!list.length ? <Empty small>Elige un equipo en la barra «Analizando» y asigna el bando en cada partido para ver sus pases.</Empty> : <>
        <Select label="Jugador que pasa" value={nick} onChange={setNick} placeholder="Todos los jugadores" options={names.map((n) => [n, n])} />
        <Pitch ratio={agg.ratio}>{(X, Y) => agg.lines.slice(0, 600).map((l, i) => (<g key={i}><line x1={X(l.x1)} y1={Y(l.y1)} x2={X(l.x2)} y2={Y(l.y2)} stroke={nick ? '#C89A3D' : col(l.a)} strokeOpacity=".4" strokeWidth="1.4" /><circle cx={X(l.x2)} cy={Y(l.y2)} r="2" fill={nick ? '#C89A3D' : col(l.a)} fillOpacity=".7" /></g>))}</Pitch>
        {!nick && <div className="sc-chips" style={{ marginTop: 8 }}>{names.slice(0, 8).map((n) => <span key={n} className="sc-chip on" style={{ borderColor: col(n) }}>{n}</span>)}</div>}
        <Hint>Cada línea va desde donde un jugador tocó el balón hasta donde lo tocó el compañero que lo recibió (pase completado). El punto marca dónde llegó. Todos los equipos se dibujan atacando a la derecha.</Hint>
      </>}
    </Card>
  );
}

function TeamHeatCard({ model, scope }) {
  const list = useMemo(() => mine(model, scope).filter(({ m }) => partOf(m).pos), [model, scope]); const [nick, setNick] = useState('');
  const names = useMemo(() => { const s = new Set(); list.forEach(({ m, side }) => partOf(m).players.forEach((p) => { if (p.team === side) s.add(p.nick); })); return Array.from(s).sort(); }, [list]);
  const heat = useMemo(() => {
    let g = null, n = 0, used = 0;
    list.forEach(({ m, side }) => partOf(m).players.forEach((p) => {
      if (p.team !== side || (nick && p.nick !== nick)) return; const h = heatOfPlayer(m, new Set([normNick(p.nick)])); if (!h) return;
      if (!g) g = new Array(h.g.length).fill(0); h.g.forEach((v, i) => { g[i] += v; }); n += h.n; used++;
    }));
    return g ? { g, n, used } : null;
  }, [list, nick]);
  return (
    <Card title="Mapa de calor del equipo" right={<span className="sc-sub">{list.length} {list.length === 1 ? 'partido' : 'partidos'}</span>}>
      {!list.length ? <Empty small>Aún no hay partidos de tu equipo con posiciones. Se guardan al analizar una repetición con esta versión.</Empty> : <>
        <Select label="Mostrar" value={nick} onChange={setNick} placeholder="Todo el equipo" options={names.map((n) => [n, n])} />
        {heat ? <HeatMap heat={heat} /> : <Empty small>Sin datos para esta selección.</Empty>}
        <Hint>Dónde estuvo {nick || 'tu equipo'} (1 posición por segundo). Siempre atacando hacia la derecha; más rojo = más tiempo en esa zona.</Hint>
      </>}
    </Card>
  );
}

function ReactionCard({ model, scope }) {
  const [cat, setCat] = useState('rival');
  const rows = useMemo(() => {
    const acc = new Map();
    mine(model, scope).forEach(({ m, side }) => m.an.players.forEach((p) => {
      if (p.team !== side || !p.react || !p.react[cat === 'rival' ? 'rival' : 'mate']) return; const r = p.react[cat === 'rival' ? 'rival' : 'mate'];
      const e = acc.get(p.nick) || { nick: p.nick, n: 0, sumMs: 0, nNone: 0, mov: 0, total: 0, partidos: 0 };
      e.partidos++; e.n += r.n; e.sumMs += (r.avgMs || 0) * Math.max(0, r.n - r.n * (r.noneRate || 0)); e.nNone += r.n * (r.noneRate || 0); e.mov += r.total * (r.movingRate || 0); e.total += r.total; acc.set(p.nick, e);
    }));
    return Array.from(acc.values()).map((e) => { const react = e.n - e.nNone; return { nick: e.nick, partidos: e.partidos, ms: react > 0 ? Math.round(e.sumMs / react) : null, none: e.n ? e.nNone / e.n : null, moving: e.total ? e.mov / e.total : null, n: e.n }; })
      .filter((r) => r.n >= 5).sort((a, b) => (a.ms == null) - (b.ms == null) || a.ms - b.ms);
  }, [model, scope, cat]);
  const best = rows.length ? Math.max.apply(null, rows.map((r) => r.ms || 0)) : 1;
  return (
    <Card title="Tiempo de reacción al balón" right={<span className="sc-sub">menos = más rápido</span>}>
      <Seg value={cat} onChange={setCat} options={[['rival', 'Patea un rival'], ['mate', 'Patea un compañero']]} />
      {!rows.length ? <Empty small>Aún no hay reacciones guardadas. Se registran al analizar una repetición con esta versión (hacen falta al menos 5 balones pateados con el jugador quieto).</Empty> :
        <table className="sc-table react"><thead><tr><th>Jugador</th><th>Reacción</th><th>No reaccionó</th><th>Ya en movimiento</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.nick}><td className="nm">{r.nick}</td><td><b>{r.ms != null ? r.ms + ' ms' : '—'}</b><i style={{ display: 'block', height: 4, borderRadius: 3, marginTop: 4, width: (r.ms ? Math.max(8, 100 * r.ms / best) : 0) + '%', background: 'var(--sc-acc, #C89A3D)' }} /></td><td>{fmtPct(r.none)}</td><td>{fmtPct(r.moving)}</td></tr>)}</tbody></table>}
      <Hint>Se mide desde el instante en que se patea el balón hasta que el jugador, que estaba quieto, empieza a moverse (aplica teclas); se ve por cómo cambia su velocidad. «No reaccionó» = no se movió en 1 segundo. «Ya en movimiento» = estaba moviéndose al patear, así que no cuenta para el tiempo. Es una estimación a partir de la física del juego; solo con repeticiones analizadas con esta versión.</Hint>
    </Card>
  );
}

export default function Movement({ model, scope }) {
  if (!ownTeamId(model)) return <Card title="Movimiento del equipo"><Empty small>Elige un equipo en la barra «Analizando» para ver el mapa de pases, el mapa de calor y el tiempo de reacción.</Empty></Card>;
  return <><PassMapCard model={model} scope={scope} /><TeamHeatCard model={model} scope={scope} /><ReactionCard model={model} scope={scope} /></>;
}
void fmtNum;
