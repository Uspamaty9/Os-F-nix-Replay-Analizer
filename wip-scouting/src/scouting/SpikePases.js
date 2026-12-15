// Apartado de pases «como Spike»: lista por jugador (completados/intentos, barra, %, pases clave) y Química del equipo (0–100).
import React, { useMemo } from 'react';
import { Card, Empty, Hint } from './ui';

const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = (v) => (v == null ? '·' : Math.round(v * 100) + '%');

export function SpikePassList({ net }) {
  const rows = useMemo(() => net.nodes.map((n) => ({ id: n.id, nick: n.nick, ok: n.out, all: n.out + n.failed, key: n.key || 0 })).filter((r) => r.all > 0).sort((a, b) => b.ok - a.ok), [net]);
  if (!rows.length) return null;
  const ok = rows.reduce((s, r) => s + r.ok, 0), all = rows.reduce((s, r) => s + r.all, 0);
  const row = (r, head) => { const p = r.all ? r.ok / r.all : 0; return (
    <li key={r.id || 'all'} className={'sp-row' + (head ? ' head' : '')}>
      <span className="nm">{r.nick}</span>
      <span className="ct"><b>{r.ok}</b><i>/{r.all}</i></span>
      <span className="bar"><u style={{ width: Math.round(p * 100) + '%' }} /></span>
      <span className="pc">{pct(p)}</span>
      {!head && r.key > 0 ? <span className="tag">{r.key} {r.key === 1 ? 'pase clave' : 'pases clave'}</span> : <span className="tag none" />}
    </li>); };
  return (
    <Card title="Pases por jugador" right={<span className="sc-sub">{ok} / {all} · precisión {pct(all ? ok / all : null)}</span>}>
      <ul className="sp-list">{row({ nick: 'Todo el equipo', ok, all, key: 0 }, true)}{rows.map((r) => row(r))}</ul>
      <Hint>Completados / intentados. «Pases clave» = pases que acabaron en tiro o gol; el número es cuántos.</Hint>
    </Card>
  );
}

// Química (aproximación de la de Spike): precisión 40 + combinación 25 + reparto 20 + goles con asistencia 15.
export function chemistry(net, links) {
  const nodes = net.nodes.filter((n) => n.out + n.failed > 0); if (nodes.length < 2) return null;
  const ok = nodes.reduce((s, n) => s + n.out, 0), all = ok + nodes.reduce((s, n) => s + n.failed, 0); const acc = all ? ok / all : 0;
  const n = nodes.length; const pairs = new Map(); net.edges.forEach((e) => { const k = e.a < e.b ? e.a + '|' + e.b : e.b + '|' + e.a; pairs.set(k, (pairs.get(k) || 0) + e.n); });
  const linked = Array.from(pairs.values()).filter((v) => v >= 3).length, possible = (n * (n - 1)) / 2; const combo = possible ? linked / possible : 0;
  const share = Math.max.apply(null, nodes.map((x) => x.out)) / Math.max(1, ok); const even = 1 - cl((share - 1 / n) / 0.35, 0, 1);
  const goals = nodes.reduce((s, x) => s + x.goals, 0), assisted = (links || []).reduce((s, l) => s + l.n, 0); const gw = goals ? Math.min(1, assisted / goals) : 0;
  const parts = { acc: 40 * cl((acc - 0.25) / 0.55, 0, 1), combo: 25 * cl(combo / 0.6, 0, 1), even: 20 * even, assist: 15 * gw };
  const score = Math.round(parts.acc + parts.combo + parts.even + parts.assist);
  const best = Array.from(pairs.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => { const [a, b] = k.split('|'); return { a: (nodes.find((x) => x.id === a) || {}).nick, b: (nodes.find((x) => x.id === b) || {}).nick, n: v }; });
  const hub = nodes.slice().sort((a, b) => b.partners - a.partners || b.conn - a.conn)[0];
  return { score, acc, accTxt: ok + '/' + all, combo, linked, possible, share, even, goals, assisted, best, hub, label: score >= 70 ? 'Química excelente' : score >= 45 ? 'Buena química' : score >= 25 ? 'Química justa' : 'Poca química' };
}

export function Chemistry({ net, links, teamName }) {
  const c = useMemo(() => chemistry(net, links), [net, links]);
  if (!c) return <Card title="Química"><Empty small>Hacen falta al menos 2 jugadores con pases.</Empty></Card>;
  return (
    <Card title="Química" right={<span className="sc-sub">cómo juega el equipo en conjunto</span>}>
      <div className="sp-chem"><div className="top"><b>{teamName || 'Equipo'}</b><span className="sc"><em>{c.score}</em>/100</span></div>
        <i className="bar"><u style={{ width: c.score + '%' }} /></i><small className="lb">{c.label}</small>
        <div className="grid">
          <div><small>PRECISIÓN</small><b>{pct(c.acc)}</b><i>{c.accTxt}</i></div>
          <div><small>COMBINACIÓN</small><b>{c.linked}</b><i>de {c.possible} parejas con 3+ pases</i></div>
          <div><small>REPARTO</small><b>{c.even > 0.6 ? 'Parejo' : c.even > 0.3 ? 'Medio' : 'Concentrado'}</b><i>{pct(c.share)} el que más pasa</i></div>
          <div><small>GOLES CON ASISTENCIA</small><b>{c.assisted}/{c.goals}</b></div>
        </div>
        {c.best.length > 0 && <><small className="h">MEJORES PAREJAS</small><ul className="pairs">{c.best.map((p, i) => <li key={i}><span>{p.a} ↔ {p.b}</span><b>{p.n}</b></li>)}</ul></>}
        {c.hub && c.hub.partners > 0 && <small className="hub">{c.hub.nick} es el que más conecta: combinó con {c.hub.partners} compañeros.</small>}
      </div>
    </Card>
  );
}
