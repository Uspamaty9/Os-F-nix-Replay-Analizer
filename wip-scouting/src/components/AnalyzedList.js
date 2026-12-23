// Partidos analizados: los partidos que unes en el Centro de análisis aparecen aquí (donde antes estaban los Favoritos).
import React, { useCallback, useEffect, useState } from 'react';
import * as db from '../scouting/db';

const fmt = (t) => { try { const d = new Date(t); return d.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return ''; } };

export default function AnalyzedList({ onOpen }) {
  const [items, setItems] = useState(null); const [ed, setEd] = useState(null); const [sure, setSure] = useState(false);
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
        <li key={it.id} className={ed && ed.id === it.id ? 'editing' : ''}><button type="button" className="more" aria-label="Editar o borrar" onClick={() => { setEd(ed && ed.id === it.id ? null : { id: it.id, name: it.name }); setSure(false); }}>⋮</button><button type="button" onClick={() => onOpen(it.id)}>
          <span className="sc"><i className="r" />{it.sr}<em>–</em>{it.sb}<i className="b" /></span>
          <span className="mid"><b>{it.r} vs {it.b}</b><small>{it.comp ? it.comp : 'Sin liga'} · {fmt(it.date)}</small><small className="nm">{it.name} · {it.n} repeticiones unidas</small></span>
          <span className="chev">›</span>
        </button>
        {ed && ed.id === it.id && <div className="fh-an-edit"><input value={ed.name} maxLength={60} onChange={(e) => setEd({ ...ed, name: e.target.value })} aria-label="Nombre del partido" />
          <div className="fh-an-btns">
          <button type="button" aria-label="Guardar nombre" title="Guardar nombre" onClick={async () => { const rec = (await db.all('matches')).find((m) => m.id === it.id); if (rec && ed.name.trim()) await db.put('matches', { ...rec, name: ed.name.trim() }); setEd(null); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></button>
          <button type="button" className={'danger' + (sure ? ' sure' : '')} aria-label={sure ? 'Confirmar: borrar partido (va a la papelera)' : 'Borrar partido'} title={sure ? 'Toca otra vez para borrar (va a la papelera)' : 'Borrar partido'} onClick={async () => { if (!sure) { setSure(true); return; } const rec = (await db.all('matches')).find((m) => m.id === it.id); if (rec) { const rts = (await db.all('ratings')).filter((r) => r.matchId === it.id); await db.toTrash('match', rec, { ratings: rts }); await db.delMany('ratings', rts.map((r) => r.id)); await db.del('matches', it.id); } setEd(null); setSure(false); }}>{sure ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>}</button></div></div>}
        </li>
      ))}
    </ul>
  );
}
