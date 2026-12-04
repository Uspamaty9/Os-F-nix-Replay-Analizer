// Barra «Analizando»: elige qué equipo mira todo el centro (o todos). Sustituye al antiguo «Mi equipo» fijo.
import React from 'react';
import { ownTeamId, getFocusTeam, setFocusTeam, myTeams } from './model';

export default function FocusBar({ model, note }) {
  const mine = myTeams(model); if (!mine.length) return null;
  const all = getFocusTeam() === 'all'; const cur = ownTeamId(model);
  return (
    <div className="sc-focus" role="group" aria-label="Equipo analizado">
      <span className="sc-sub">Analizando</span>
      <div className="sc-chips">
        <button className={'sc-chip' + (all ? ' on' : '')} onClick={() => setFocusTeam('all')}>Todos</button>
        {mine.map((t) => <button key={t.id} className={'sc-chip' + (!all && cur === t.id ? ' on' : '')} onClick={() => setFocusTeam(t.id)}><i className="dot" style={{ background: t.color }} />{t.tag || t.name}</button>)}
      </div>
      {note ? <small className="sc-note">{note}</small> : null}
    </div>
  );
}
