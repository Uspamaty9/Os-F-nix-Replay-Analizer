import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as db from './db';
import './scouting.scss';
import { useModel, useLocal, Select, Seg } from './ui';
import { applyFilters, EMPTY_FILTERS, teamName } from './model';
import Dashboard from './Dashboard';
import Players from './Players';
import Scouting from './Scouting';
import Matches from './Matches';
import Network from './Network';
import Teams, { CompsTab } from './Teams';
import Reports from './Reports';
import Explore from './Explore';
import Standings from './Standings';
import More, { Trash, Pending, Backup, Cloud, SearchSheet, NewPlayersSheet } from './More';

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidUpdate(prev) { if (prev.k !== this.props.k && this.state.err) this.setState({ err: null }); }
  render() { return this.state.err ? <div className="sc-card"><div className="sc-empty">Algo falló al mostrar esta sección. Tus datos están a salvo. <small>{String(this.state.err.message || this.state.err)}</small></div></div> : this.props.children; }
}

const TABS = [['dash', 'Panel', 'M4 20V10M10 20V4M16 20v-7M22 20H2'], ['players', 'Jugadores', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0'], ['scouting', 'Scouting', 'M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6L12 16.8 6.6 19.6l1.2-6L3.3 9.4l6.1-.8z'], ['matches', 'Equipo', 'M12 4.6a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4zM6.2 20v-1.4a5.8 5.8 0 0111.6 0V20zM5.2 8.4a2.4 2.4 0 100 4.8M2 18.6v-.6a3.6 3.6 0 013.4-3.6M18.8 8.4a2.4 2.4 0 110 4.8M22 18.6v-.6a3.6 3.6 0 00-3.4-3.6'], ['network', 'Red', 'M12 3a2.4 2.4 0 100 4.8A2.4 2.4 0 0012 3zM5.5 15.2a2.4 2.4 0 100 4.8 2.4 2.4 0 000-4.8zM18.5 15.2a2.4 2.4 0 100 4.8 2.4 2.4 0 000-4.8zM10.9 7.5L6.6 13.2M13.1 7.5l4.3 5.7M8.1 17.6h7.8'], ['standings', 'Torneos', 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3'], ['more', 'Más', 'M5 12h.01M12 12h.01M19 12h.01']];
// Apartado propio «Torneos»: crear y llevar torneos, y la clasificación oficial pegada como texto.
function TorneosTab({ model, nav, Standings }) {
  const [st, setSt] = useLocal('sc.torneosTab', { v: 't' }); const v = st.v === 'c' ? 'c' : 't'; const setV = (x) => setSt({ v: x });
  return <div className="sc-view"><Seg value={v} onChange={setV} options={[['t', 'Mis torneos'], ['c', 'Clasificación oficial']]} />{v === 't' ? <CompsTab model={model} nav={nav} /> : <Standings model={model} nav={nav} />}</div>;
}
const MORE = ['more', 'reports', 'trash', 'pending', 'backup', 'explore', 'cloud']; // pantallas dentro de «Más»

export default function ScoutingApp({ onClose, openReplay, initial }) {
  const { model, error } = useModel();
  const [rv, setRv] = useState(0); useEffect(() => { const h = () => setRv((x) => x + 1); window.addEventListener('sc-rmode', h); return () => window.removeEventListener('sc-rmode', h); }, []);
  const [tab, setTab] = useState((initial && initial.tab) || 'dash'); const [params, setParams] = useState((initial && initial.params) || {});
  const [filters, setFilters] = useLocal('sc-filters', EMPTY_FILTERS); const [fopen, setFopen] = useState(false); const [search, setSearch] = useState(false); const [newIds, setNewIds] = useState(null); const askedNew = useRef(false);
  // al abrir el Centro: ¿hay jugadores nuevos pendientes de decidir?
  useEffect(() => { if (!model || askedNew.current) return; askedNew.current = true; db.getKv('pendingNewPlayers', []).then((ids) => { const live = ids.filter((i) => model.allPlayers.some((p) => p.id === i && !p.hidden)); if (live.length) setNewIds(live); }); }, [model]);
  // limpieza única pedida por el usuario: el equipo rival «Boca de cali» desaparece de equipos, jornadas y competiciones (queda en la Clasificación importada y en la Papelera). Las repeticiones y partidos NO se borran.
  useEffect(() => { if (!model) return; let off = false; (async () => {
    try {
      if (await db.getKv('mig.boca1', false)) return;
      const ts = (await db.all('teams')).filter((t) => !t.own && (t.name || '').trim().toLowerCase() === 'boca de cali');
      if (!ts.length) { if (!off) await db.setKv('mig.boca1', true); return; }
      const ids = new Set(ts.map((t) => t.id)); const fxs = (await db.all('fixtures')).filter((f) => ids.has(f.homeId) || ids.has(f.awayId)); const fids = new Set(fxs.map((f) => f.id));
      for (const m of await db.all('matches')) { const p = {}; if (ids.has(m.redTeamId)) p.redTeamId = null; if (ids.has(m.blueTeamId)) p.blueTeamId = null; if (m.fixtureId && fids.has(m.fixtureId)) p.fixtureId = null; if (Object.keys(p).length) await db.put('matches', { ...m, ...p, teamAuto: false, updatedAt: Date.now() }); }
      for (const c of await db.all('competitions')) if ((c.teamIds || []).some((i) => ids.has(i))) await db.put('competitions', { ...c, teamIds: c.teamIds.filter((i) => !ids.has(i)), updatedAt: Date.now() });
      for (const p of await db.all('players')) if (ids.has(p.teamId)) await db.put('players', { ...p, teamId: '', updatedAt: Date.now() });
      for (const t of ts) { await db.toTrash('team', t, { fixtures: fxs }); await db.del('teams', t.id); }
      for (const f of fxs) await db.del('fixtures', f.id);
      await db.setKv('mig.boca1', true);
    } catch (e) { /* se reintenta en la próxima apertura */ }
  })(); return () => { off = true; }; }, [model]);
  const nav = useCallback((t, p) => { setTab(t); setParams(p || {}); const el = document.querySelector('.sc-main'); if (el) el.scrollTop = 0; }, []);
  const open = useCallback((id, chain) => { onClose(); openReplay(id, chain); }, [onClose, openReplay]);
  let f = filters;
  if (model) { // limpia filtros que apuntan a elementos eliminados
    const ok = (list, id) => !id || list.some((x) => x.id === id);
    f = { seasonId: ok(model.seasons, filters.seasonId) ? filters.seasonId : '', competitionId: ok(model.competitions, filters.competitionId) ? filters.competitionId : '', teamId: ok(model.teams, filters.teamId) ? filters.teamId : '', playerId: ok(model.players, filters.playerId) ? filters.playerId : '' };
  }
  const view = model ? applyFilters(model, f) : null;
  const active = Object.values(f).filter(Boolean).length;
  const set = (k) => (v) => setFilters({ ...f, [k]: v });
  const showFilters = !['teams', 'reports', 'more', 'trash', 'pending', 'backup', 'explore', 'standings'].includes(tab);
  return (
    <div className="sc-root sc-overlay-full" role="dialog" aria-label="Centro de análisis">
      <header className="sc-top">
        <button className="sc-x" onClick={onClose} aria-label="Volver">‹</button>
        <h1>Centro de análisis</h1>
        {model && <button className="sc-iconbtn" onClick={() => setSearch(true)} aria-label="Buscar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg></button>}
        {showFilters && <button className={'sc-filterbtn' + (active ? ' on' : '')} onClick={() => setFopen(!fopen)} aria-expanded={fopen}>Filtros{active ? ' · ' + active : ''}</button>}
      </header>
      {showFilters && fopen && model && (
        <div className="sc-filterbar">
          <Select label="Temporada" value={f.seasonId} onChange={set('seasonId')} placeholder="Todas" options={model.seasons.map((s) => [s.id, s.name])} />
          <Select label="Competición" value={f.competitionId} onChange={set('competitionId')} placeholder="Todas" options={model.competitions.map((c) => [c.id, c.name])} />
          <Select label="Equipo" value={f.teamId} onChange={set('teamId')} placeholder="Todos" options={model.teams.map((t) => [t.id, t.name])} />
          <Select label="Jugador" value={f.playerId} onChange={set('playerId')} placeholder="Todos" options={model.players.map((p) => [p.id, p.nick])} />
          {active > 0 && <button className="sc-link" onClick={() => setFilters(EMPTY_FILTERS)}>Limpiar filtros</button>}
        </div>
      )}
      <main className="sc-main">
        {!model ? <div className="sc-empty">Cargando…</div> : error ? <div className="sc-card"><div className="sc-empty">No se pudo abrir el almacenamiento local ({error}). Las estadísticas no se podrán guardar en este navegador.</div></div> : (
          <Boundary k={tab + JSON.stringify(params) + rv}>
            {tab === 'dash' && <Dashboard model={model} view={view} nav={nav} openReplay={open} />}
            {tab === 'players' && <Players model={model} view={view} filters={f} nav={nav} params={params} />}
            {tab === 'scouting' && <Scouting model={model} view={view} nav={nav} params={params} />}
            {tab === 'matches' && <Teams key="m" initial="matches" model={model} view={view} nav={nav} params={params} openReplay={open} />}
            {MORE.includes(tab) && tab !== 'more' && <button className="sc-link back" onClick={() => nav('more', {})}>‹ Más</button>}
            {tab === 'more' && <More model={model} nav={nav} />}
            {tab === 'trash' && <Trash model={model} />}
            {tab === 'cloud' && <Cloud />}
            {tab === 'explore' && <Explore model={model} />}
            {tab === 'pending' && <Pending model={model} openReplay={open} />}
            {tab === 'standings' && <TorneosTab model={model} nav={nav} Standings={Standings} />}
            {tab === 'backup' && <Backup />}
            {tab === 'network' && <Network model={model} view={view} filters={f} nav={nav} params={params} />}
            {tab === 'teams' && <Teams key="t" initial="roster" model={model} view={view} nav={nav} params={params} openReplay={open} />}
            {tab === 'reports' && <Reports model={model} view={view} filters={f} />}
          </Boundary>
        )}
      </main>
      <nav className="sc-tabs" aria-label="Secciones">
        {TABS.map(([id, label, d, solid]) => <button key={id} className={(tab === id || (id === 'matches' && tab === 'teams') || (id === 'more' && MORE.includes(tab))) ? 'on' : ''} onClick={() => nav(id, {})} aria-current={(tab === id || (id === 'matches' && tab === 'teams') || (id === 'more' && MORE.includes(tab))) ? 'page' : undefined}><svg width="20" height="20" viewBox="0 0 24 24" fill={solid ? 'currentColor' : 'none'} stroke={solid ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg><span>{label}</span></button>)}
      </nav>
      {newIds && model && <NewPlayersSheet model={model} ids={newIds} onClose={() => setNewIds(null)} />}
      {search && model && <SearchSheet model={model} nav={nav} onClose={() => setSearch(false)} />}
    </div>
  );
}
