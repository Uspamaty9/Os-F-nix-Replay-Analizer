// Partidos analizados: los partidos que unes en el Centro de análisis aparecen aquí (donde antes estaban los Favoritos).
import React, { useCallback, useEffect, useState } from 'react';
import * as db from '../scouting/db';

const fmt = (t) => { try { const d = new Date(t); return d.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return ''; } };

export default function AnalyzedList({ onOpen }) {
  const [items, setItems] = useState(null);
  const load = useCallback(async () => {
    try {
      const [ms, ts, cs] = await Promise.all([db.all('matches'), db.all('teams'), db.all('competitions')]); const cn = new Map(cs.map((c) => [c.id, c.name])); const tn = new Map(ts.map((t) => [t.id, t.name]));
      setItems(ms.filter((m) => m.mergedFrom && m.mergedFrom.length > 1 && !m.excluded && m.parts && m.parts[m.partIdx || 0])
        .map((m) => { const p = m.parts[m.partIdx || 0]; return { id: m.id, name: m.name, date: m.date || m.createdAt, n: m.mergedFrom.length, comp: cn.get(m.competitionId) || '', r: tn.get(m.redTeamId) || 'Rojo', b: tn.get(m.blueTeamId) || 'Azul', sr: p.scoreRed | 0, sb: p.scoreBlue | 0 }; })
        .sort((a, b) => (b.date || 0) - (a.date || 0)));
    } catch (e) { setItems([]); }
  }, []);
  useEffect(() => { load(); window.addEventListener(db.CHANGED, load); return () => window.removeEventListener(db.CHANGED, load); }, [load]);
  if (items === null) return null;
  if (!items.length) return (<div className="fh-empty"><p>Aún no has unido partidos.</p><p className="fh-empty-sub">Une varias repeticiones en <b>Centro de análisis › Partidos</b> y el partido resultante aparecerá aquí.</p></div>);
  return (
    <ul className="fh-an">
      {items.map((it) => (
        <li key={it.id}><button type="button" onClick={() => onOpen(it.id)}>
          <span className="sc"><i className="r" />{it.sr}<em>–</em>{it.sb}<i className="b" /></span>
          <span className="mid"><b>{it.r} vs {it.b}</b><small>{it.comp ? it.comp : 'Sin liga'} · {fmt(it.date)}</small><small className="nm">{it.name} · {it.n} repeticiones unidas</small></span>
          <span className="chev">›</span>
        </button></li>
      ))}
    </ul>
  );
}
