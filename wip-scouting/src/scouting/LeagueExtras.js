// Dentro de cada liga: partidos grabados vinculados (no tocan la clasificación, que es de texto) y tabla de goleadores solo de esos partidos.
import React, { useMemo, useState } from 'react';
import * as db from './db';
import { Sheet, Empty, SortTable, toast } from './ui';
import { fmtDate, ownTeamId, teamName } from './model';

const label = (model, m) => teamName(model, m.redTeamId) + ' ' + (m.score ? m.score[0] + ' - ' + m.score[1] : '') + ' ' + teamName(model, m.blueTeamId);

export function LeagueMatches({ model, comp }) {
  const [add, setAdd] = useState(false); const [sel, setSel] = useState(new Set());
  const mine = model.matches.filter((m) => m.competitionId === comp.id); const free = model.matches.filter((m) => m.competitionId !== comp.id);
  const put = async (list, compId) => { await db.putMany('matches', list.map((m) => ({ ...m.rec, competitionId: compId, ...(compId ? {} : { fixtureId: null, round: '' }) }))); };
  return (
    <div><h4>Partidos de la liga <small className="sc-sub">· no cambian la clasificación</small></h4>
      {mine.length ? <ul className="sc-list">{mine.map((m) => <li key={m.id} className="col"><div className="row"><div className="mid"><b>{label(model, m)}</b><small>{fmtDate(m.date)}</small></div><button className="sc-btn small ghost danger" onClick={() => put([m], null)}>Quitar</button></div></li>)}</ul> : <Empty small>Aún no hay partidos grabados en esta liga.</Empty>}
      <div className="sc-row wrap" style={{ marginTop: 8 }}><button className="sc-btn small" onClick={() => { setSel(new Set()); setAdd(true); }}>+ Añadir partidos grabados</button></div>
      {add && <Sheet title={'Añadir a «' + comp.name + '»'} onClose={() => setAdd(false)} foot={<><button className="sc-btn ghost" onClick={() => setAdd(false)}>Cancelar</button><button className="sc-btn" disabled={!sel.size} onClick={async () => { await put(free.filter((m) => sel.has(m.id)), comp.id); toast(sel.size + ' partido(s) añadidos'); setAdd(false); }}>Añadir {sel.size || ''}</button></>}>
        {free.length ? <ul className="sc-list">{free.map((m) => <li key={m.id} className="col"><label className="row" style={{ gap: 10, alignItems: 'center' }}><input type="checkbox" checked={sel.has(m.id)} onChange={() => setSel((s) => { const n = new Set(s); n.has(m.id) ? n.delete(m.id) : n.add(m.id); return n; })} /><div className="mid"><b>{label(model, m)}</b><small>{fmtDate(m.date)}{m.competitionId ? ' · ya está en otra competición' : ''}</small></div></label></li>)}</ul> : <Empty small>No hay más partidos grabados.</Empty>}
      </Sheet>}
    </div>
  );
}

export function LeagueScorers({ model, comp }) {
  const rows = useMemo(() => {
    const ownT = ownTeamId(model); const by = new Map();
    model.rows.filter((r) => r.competitionId === comp.id && (!ownT || r.teamId === ownT)).forEach((r) => {
      const k = r.playerId || 'n:' + r.nick; const x = by.get(k) || { k, nick: r.nick, g: 0, a: 0, og: 0, pj: 0 };
      x.g += r.goals || 0; x.a += r.assists || 0; x.og += r.ownGoals || 0; x.pj++; by.set(k, x);
    });
    return Array.from(by.values()).filter((x) => x.g || x.a).sort((a, b) => b.g - a.g || b.a - a.a || a.pj - b.pj);
  }, [model, comp.id]);
  return (
    <div><h4>Goleadores <small className="sc-sub">· solo partidos de esta liga</small></h4>
      {rows.length ? <div className="sc-scrollx"><SortTable def={2} rowKey={(x) => x.k} cols={[
        { label: '#', get: () => 0, cell: (x) => rows.indexOf(x) + 1 },
        { label: 'Jugador', text: true, get: (x) => x.nick },
        { label: 'G', get: (x) => x.g, cell: (x) => <b>{x.g}</b> },
        { label: 'A', get: (x) => x.a },
        { label: 'PJ', get: (x) => x.pj },
        { label: 'G/PJ', get: (x) => (x.pj ? x.g / x.pj : null), cell: (x) => (x.pj ? (x.g / x.pj).toFixed(2) : '·') },
        { label: 'EC', get: (x) => x.og },
      ]} rows={rows} /></div> : <Empty small>Sin goles todavía: añade partidos grabados a la liga.</Empty>}
    </div>
  );
}
