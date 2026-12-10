// Barra «Analizando»: elige qué equipo mira todo el centro (o todos). Sustituye al antiguo «Mi equipo» fijo.
import React from 'react';
import { ownTeamId, getFocusTeam, setFocusTeam, myTeams } from './model';

export default function FocusBar({ model, note }) {
  return null; // oculta: el equipo analizado es siempre el propio (pedido del usuario)
  // eslint-disable-next-line no-unreachable
  const mine = myTeams(model); if (!mine.length) return null;
  const all = false; const cur = ownTeamId(model);
  return (
    <div className="sc-focus" role="group" aria-label="Equipo analizado">
      <span className="sc-sub">Analizando</span>
      <div className="sc-chips">
        {mine.map((t) => <button key={t.id} className={'sc-chip' + (!all && cur === t.id ? ' on' : '')} onClick={() => setFocusTeam(t.id)}><i className="dot" style={{ background: t.color }} />{t.tag || t.name}</button>)}
      </div>
      {note ? <small className="sc-note">{note}</small> : null}
    </div>
  );
}
