// Buscar rivales y repeticiones en la web: arma la búsqueda con el nombre de un equipo, jugador, sala o mapa y la abre en el navegador.
// No hay una API pública verificada de repeticiones de HaxBall, así que la app NO descarga nada por su cuenta: solo abre la búsqueda y enlaces oficiales.
import React, { useState } from 'react';
import { Card, Seg } from './ui';

const KINDS = [['team', 'Equipo'], ['player', 'Jugador'], ['room', 'Sala / mapa'], ['admin', 'DT / admin']];
const WORD = { team: 'team OR equipo', player: 'player OR jugador', room: 'room OR sala OR map', admin: 'admin OR DT OR manager' };
const SITES = [['Comunidad oficial de HaxBall', 'https://www.haxball.com/community'], ['Visor oficial de repeticiones', 'https://www.haxball.com/replay'], ['Blog oficial', 'https://blog.haxball.com/']];

export default function Explore({ model }) {
  const [kind, setKind] = useState('team'); const [q, setQ] = useState('');
  const sugg = (kind === 'player' ? model.players.map((p) => p.nick) : kind === 'team' ? model.teams.map((t) => t.name) : []).slice(0, 12);
  const term = q.trim();
  const url = (extra) => 'https://www.google.com/search?q=' + encodeURIComponent('haxball ' + (extra || '') + ' "' + term + '" ' + WORD[kind]);
  return (
    <>
      <Card title="Buscar en la web">
        <Seg value={kind} onChange={setKind} options={KINDS} />
        <label className="sc-field"><span>Nombre</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === 'room' ? 'Nombre de la sala o del mapa' : kind === 'admin' ? 'Nick del DT o admin' : 'Nombre a buscar'} maxLength={60} /></label>
        {sugg.length > 0 && <div className="sc-chips">{sugg.map((s) => <button key={s} className="sc-chip" onClick={() => setQ(s)}>{s}</button>)}</div>}
        <div className="sc-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <a className={'sc-btn' + (term ? '' : ' disabled')} href={term ? url('') : undefined} target="_blank" rel="noopener noreferrer">Buscar en la web</a>
          <a className={'sc-btn ghost' + (term ? '' : ' disabled')} href={term ? url('replay hbr2') : undefined} target="_blank" rel="noopener noreferrer">Solo repeticiones</a>
        </div>
        <p className="sc-note">Se abre el buscador en tu navegador. Si encuentras un archivo .hbr2, impórtalo desde Inicio y la app lo analiza como cualquier otra repetición.</p>
      </Card>
      <Card title="Enlaces oficiales"><ul className="sc-list">{SITES.map(([n, u]) => <li key={u}><div className="mid"><b>{n}</b><small>{u.replace('https://', '')}</small></div><a className="sc-btn small ghost" href={u} target="_blank" rel="noopener noreferrer">Abrir</a></li>)}</ul></Card>
    </>
  );
}
