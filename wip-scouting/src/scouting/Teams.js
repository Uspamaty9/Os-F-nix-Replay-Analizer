import React, { useEffect, useMemo, useState } from 'react';
import * as db from './db';
import { Card, Empty, Seg, Select, Input, Sheet, Avatar, Kpi, useConfirm, useLocal, toast } from './ui';
import { PlayerEditor, Verified, atOf } from './Players';
import StandingsImport, { ImportedTable } from './StandingsImport';
import { LeagueMatches, LeagueScorers } from './LeagueExtras';
import Matches from './Matches';
import { tabla, estadisticas, goleadores, todosContraTodos, ptsCfg, pow2, fxOfPhase, tablaDe, ganadorDe, faseCompleta, generarFase, clasificadosDe, KINDS, plantilla, isTorneo, letter } from './torneo';
import { toInputDate, standings, ownTeamId, teamName, fmtDate, fmtNum, ratingAverage } from './model';

const TYPES = [['liga', 'Liga'], ['torneo', 'Torneo'], ['copa', 'Eliminación directa']];
const TYPE_LABEL = { liga: 'Liga', torneo: 'Torneo', copa: 'Eliminación directa', amistoso: 'Amistoso' };

export default function Teams({ model, nav, view, params, openReplay, initial = 'roster' }) {
  // «Partidos» y «Equipos» comparten apartado: una sola pestaña con sub-secciones. Si se abre el detalle de un partido, se muestra solo.
  const [tab, setTab] = useState(initial);
  // al pedir un partido desde otra sección (jornadas, vincular…) hay que saltar a «Partidos», que es donde está su información
  const wantM = params && params.matchId; useEffect(() => { if (wantM) setTab('matches'); }, [wantM]);
  if (tab === 'matches' && params && params.matchId) return <Matches model={model} view={view} nav={nav} params={params} openReplay={openReplay} />;
  return (
    <div className="sc-view">
      <div className="sc-scrollx"><Seg value={tab} onChange={setTab} options={[['matches', 'Partidos'], ['roster', 'Integrantes'], ['seasons', 'Temporadas'], ['fix', 'Jornadas'], ['h2h', 'Amistosos']]} /></div>
      {tab === 'matches' && <Matches model={model} view={view} nav={nav} params={params} openReplay={openReplay} />}
      {tab === 'roster' && <RosterTab model={model} nav={nav} />}
      {tab === 'teams' && <TeamsTab model={model} nav={nav} />}
      {tab === 'seasons' && <SeasonsTab model={model} />}
      {tab === 'fix' && <FixturesTab model={model} nav={nav} />}
      {tab === 'h2h' && <H2H model={model} />}
    </div>
  );
}

// Integrantes de tu equipo (solo Os Fênix: los rivales no se listan ni se analizan aquí)
function RosterTab({ model, nav }) {
  const own = ownTeamId(model); const team = own ? model.teams.find((t) => t.id === own) : null; const [name, setName] = useState('Os Fênix'); const [pe, setPe] = useState(false);
  const list = useMemo(() => {
    if (!own) return []; const by = new Map(); model.rows.forEach((r) => { if (!r.playerId) return; if (!by.has(r.playerId)) by.set(r.playerId, new Set()); by.get(r.playerId).add(r.matchId); });
    return model.players.filter((p) => p.teamId === own).map((p) => { const ids = by.get(p.id) || new Set(); return { p, pj: ids.size, ra: ids.size ? ratingAverage(model, p.id, ids) : null }; }).sort((a, b) => b.pj - a.pj || a.p.nick.localeCompare(b.p.nick));
  }, [model, own]);
  async function create() {
    const n = name.trim(); if (!n) { toast('Escribe el nombre de tu equipo'); return; }
    const ex = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); const t = ex ? { ...ex, own: true, updatedAt: Date.now() } : { id: db.uid('t'), name: n, color: '#C89A3D', own: true, createdAt: Date.now(), updatedAt: Date.now() };
    await db.put('teams', t); toast('«' + n + '» es ahora tu equipo');
  }
  if (!team) return (
    <Card title="Mi equipo"><p className="sc-note">Escribe el nombre de tu equipo. Aquí verás a tus integrantes; los rivales no se listan.</p>
      <Input label="Nombre de tu equipo" value={name} onChange={setName} maxLength={30} /><button className="sc-btn" onClick={create}>Crear mi equipo</button></Card>);
  return <>
    <Card title={'Integrantes de ' + team.name} right={<button className="sc-btn small" onClick={() => setPe(true)}>+ Añadir</button>}>
      {!list.length ? <Empty small>Aún no hay integrantes. Se añaden solos al analizar tus repeticiones, o puedes añadirlos a mano.</Empty> :
        <ul className="sc-roster">{list.map(({ p, pj, ra }, i) => { const n = ra ? ra.avg : null; return <li key={p.id} onClick={() => nav('players', { playerId: p.id })}><Avatar player={p} size={46} /><div className="mid"><b>{p.nick}<Verified p={p} /></b>{atOf(p) && <small className="sc-at">{atOf(p)}</small>}<small>{pj} {pj === 1 ? 'partido' : 'partidos'}{p.position ? ' · ' + p.position : ''}</small></div><div className={'nt' + (n == null ? ' none' : n >= 9 ? ' hi' : n < 5 ? ' lo' : '')}><b>{n == null ? '—' : fmtNum(n, 1)}</b><small>nota</small></div></li>; })}</ul>}
      <p className="sc-note">{list.length} {list.length === 1 ? 'integrante' : 'integrantes'}. Toca uno para ver su perfil, criterios y mapas.</p>
    </Card>
    {pe && <PlayerEditor model={model} player={null} onClose={() => setPe(false)} onSaved={async (p) => { if (p) await db.put('players', { ...p, teamId: own, updatedAt: Date.now() }); }} />}
  </>;
}

function TeamsTab({ model, nav }) {
  const [edit, setEdit] = useState(null); const [open, setOpen] = useState(null); const [pe, setPe] = useState(null);
  const [selMode, setSelMode] = useState(false); const [chk, setChk] = useState(() => new Set()); const [merge, setMerge] = useState(false); const [keepId, setKeepId] = useState('');
  const [confirm, confirmEl] = useConfirm();
  const stats = (id) => { let w = 0, d = 0, l = 0; model.matches.forEach((m) => { const r = m.redTeamId === id, b = m.blueTeamId === id; if (!r && !b) return; const gf = m.score[r ? 0 : 1], ga = m.score[r ? 1 : 0]; if (gf > ga) w++; else if (gf < ga) l++; else d++; }); return { pj: w + d + l, w, d, l }; };
  const inUse = (t) => model.matches.some((m) => m.redTeamId === t.id || m.blueTeamId === t.id) || model.fixtures.some((f) => f.homeId === t.id || f.awayId === t.id);
  // Borrado de varios equipos: solo los que no tienen partidos ni jornadas (para esos, usa «Fusionar»). Van a la papelera.
  async function bulkDelete() {
    const picked = model.teams.filter((t) => chk.has(t.id)); const ok = picked.filter((t) => !inUse(t)); const skipped = picked.length - ok.length;
    if (!ok.length) { toast('Los equipos elegidos tienen partidos o jornadas: usa «Fusionar» para unirlos con otro'); return; }
    if (!(await confirm('¿Eliminar ' + ok.length + (ok.length === 1 ? ' equipo' : ' equipos') + '? Sus jugadores quedarán sin equipo.' + (skipped ? ' (' + skipped + ' con partidos o jornadas se conservan.)' : ''), 'Eliminar'))) return;
    const entries = [];
    for (const t of ok) { const pl = model.allPlayers.filter((p) => p.teamId === t.id).map((p) => ({ ...p })); entries.push(await db.toTrash('team', t, { players: pl })); await db.putMany('players', pl.map((p) => ({ ...p, teamId: null, updatedAt: Date.now() }))); await db.del('teams', t.id); }
    setChk(new Set());
    toast(ok.length + (ok.length === 1 ? ' equipo eliminado' : ' equipos eliminados'), { label: 'Deshacer', fn: async () => { for (const e of entries) await db.restoreTrash(e); toast('Restaurado'); } });
  }
  // Fusionar: el equipo elegido absorbe jugadores, partidos, jornadas y competiciones de los demás, que desaparecen.
  async function doMerge() {
    const ids = [...chk].filter((i) => i !== keepId); if (!keepId || !ids.length) return; const set = new Set(ids); const fix = (x) => (set.has(x) ? keepId : x);
    await db.putMany('players', model.allPlayers.filter((p) => set.has(p.teamId)).map((p) => ({ ...p, teamId: keepId, updatedAt: Date.now() })));
    await db.putMany('matches', model.matches.concat(model.excluded).filter((m) => set.has(m.rec.redTeamId) || set.has(m.rec.blueTeamId)).map((m) => ({ ...m.rec, redTeamId: fix(m.rec.redTeamId), blueTeamId: fix(m.rec.blueTeamId) })));
    await db.putMany('fixtures', model.fixtures.filter((f) => set.has(f.homeId) || set.has(f.awayId)).map((f) => ({ ...f, homeId: fix(f.homeId), awayId: fix(f.awayId) })));
    await db.putMany('competitions', model.competitions.filter((c) => (c.teamIds || []).some((t) => set.has(t))).map((c) => ({ ...c, teamIds: [...new Set((c.teamIds || []).map(fix))] })));
    await db.delMany('teams', ids); setMerge(false); setChk(new Set()); setSelMode(false); toast('Equipos fusionados en «' + teamName(model, keepId) + '»');
  }
  async function remove(t) {
    const used = model.matches.some((m) => m.redTeamId === t.id || m.blueTeamId === t.id) || model.fixtures.some((f) => f.homeId === t.id || f.awayId === t.id);
    if (used) { toast('El equipo tiene partidos o jornadas: no se puede eliminar'); return; }
    if (!(await confirm('¿Eliminar el equipo «' + t.name + '»? Sus jugadores quedarán sin equipo.', 'Eliminar'))) return;
    const pl = model.allPlayers.filter((p) => p.teamId === t.id).map((p) => ({ ...p })); const e = await db.toTrash('team', t, { players: pl });
    await db.putMany('players', pl.map((p) => ({ ...p, teamId: null, updatedAt: Date.now() }))); await db.del('teams', t.id);
    toast('Equipo eliminado', { label: 'Deshacer', fn: async () => { await db.restoreTrash(e); toast('Restaurado'); } });
  }
  async function setOwn(t) { await db.putMany('teams', model.teams.map((x) => ({ ...x, own: x.id === t.id ? !x.own : false }))); }
  return (
    <>
      <Card title="Equipos" right={<div className="sc-row"><button className={'sc-btn small' + (selMode ? '' : ' ghost')} onClick={() => { setSelMode(!selMode); setChk(new Set()); }}>{selMode ? 'Listo' : 'Seleccionar'}</button><button className="sc-btn small" onClick={() => setEdit({})}>+ Nuevo</button></div>}>
        {selMode && <div className="sc-selbar"><button className="sc-btn small ghost" onClick={() => setChk(new Set(model.teams.map((t) => t.id)))}>Todos</button><button className="sc-btn small ghost" onClick={() => setChk(new Set())}>Ninguno</button><button className="sc-btn small ghost" disabled={chk.size < 2} onClick={() => { setKeepId([...chk][0]); setMerge(true); }}>Fusionar ({chk.size})</button><button className="sc-btn small danger" disabled={!chk.size} onClick={bulkDelete}>Borrar ({chk.size})</button></div>}
        {!model.teams.length ? <Empty>Crea tus equipos y asígnales jugadores para obtener victorias, derrotas y plantillas. Elige el equipo analizado en la barra «Analizando» para ver sus resultados en el panel.</Empty> : (
          <ul className="sc-list">{model.teams.map((t) => { const roster = model.players.filter((p) => p.teamId === t.id); return (
            <li key={t.id} className="col"><div className="row" onClick={() => (selMode ? setChk((c) => { const n = new Set(c); n.has(t.id) ? n.delete(t.id) : n.add(t.id); return n; }) : setOpen(open === t.id ? null : t.id))}>{selMode && <span className={'sc-check' + (chk.has(t.id) ? ' on' : '')}>{chk.has(t.id) ? '✓' : ''}</span>}<span className="sc-swatch" style={{ background: t.color || 'var(--sc-acc)' }} /><div className="mid"><b>{t.name}{t.own ? ' ★' : ''}</b><small>{(() => { const st = stats(t.id); return roster.length + ' jug.' + (st.pj ? ' · ' + st.pj + ' PJ · ' + st.w + 'V ' + st.d + 'E ' + st.l + 'D' : '') + (t.own ? ' · Principal' : ''); })()}</small></div>{!selMode && <span className="chev">{open === t.id ? '⌄' : '›'}</span>}</div>
              {open === t.id && !selMode && <div className="sc-roster">
                <div className="sc-row wrap"><button className="sc-btn small" onClick={() => setEdit(t)}>Editar</button><button className="sc-btn small ghost" onClick={() => setOwn(t)}>{t.own ? 'Quitar como principal' : 'Hacer principal'}</button><button className="sc-btn small ghost danger" onClick={() => remove(t)}>Eliminar</button></div>
                <h4>Plantilla</h4>{roster.length ? <ul className="sc-list">{roster.map((p) => <li key={p.id} onClick={() => nav('players', { playerId: p.id })}><Avatar player={p} size={30} /><div className="mid"><b>{p.nick}<Verified p={p} /></b>{atOf(p) && <small className="sc-at">{atOf(p)}</small>}<small>{p.position || 'Posición sin definir'}</small></div></li>)}</ul> : <Empty small>Sin jugadores.</Empty>}
                <Select label="Añadir jugador a la plantilla" value="" onChange={async (v) => { const p = model.playerById.get(v); if (p) await db.put('players', { ...p, teamId: t.id, updatedAt: Date.now() }); }} placeholder="Elegir jugador…" options={model.players.filter((p) => p.teamId !== t.id).map((p) => [p.id, p.nick + (p.teamId ? ' (' + teamName(model, p.teamId) + ')' : '')])} />
                <button className="sc-btn small ghost" onClick={() => setPe({})}>+ Crear jugador nuevo</button>
              </div>}
            </li>); })}</ul>)}
      </Card>
      {edit && <TeamEditor team={edit.id ? edit : null} onClose={() => setEdit(null)} />}
      {pe && <PlayerEditor model={model} player={null} onClose={() => setPe(null)} onSaved={async (p) => { if (p && open) await db.put('players', { ...p, teamId: open }); }} />}
      {merge && <Sheet title="Fusionar equipos" onClose={() => setMerge(false)} foot={<><button className="sc-btn ghost" onClick={() => setMerge(false)}>Cancelar</button><button className="sc-btn" onClick={doMerge}>Fusionar</button></>}><div className="sc-form"><p className="sc-note">Se unen {chk.size} equipos en uno: sus jugadores, partidos, jornadas y competiciones pasan al equipo que elijas y los demás desaparecen.</p><Select label="Conservar el equipo" value={keepId} onChange={setKeepId} options={model.teams.filter((t) => chk.has(t.id)).map((t) => [t.id, t.name])} /></div></Sheet>}
      {confirmEl}
    </>
  );
}
function TeamEditor({ team, onClose }) {
  const [f, setF] = useState(team || { name: '', color: '#C89A3D', own: false });
  async function save() { if (!f.name.trim()) { toast('Escribe un nombre'); return; } await db.put('teams', { ...(team || { id: db.uid('t'), createdAt: Date.now() }), name: f.name.trim(), tag: (f.tag || '').trim().toUpperCase().slice(0, 4), color: f.color, own: !!f.own, updatedAt: Date.now() }); onClose(); }
  return <Sheet title={team ? 'Editar equipo' : 'Nuevo equipo'} onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={save}>Guardar</button></>}><div className="sc-form"><Input label="Nombre" value={f.name} onChange={(v) => setF({ ...f, name: v })} maxLength={30} /><Input label="Nombre corto (hasta 4 letras, ej. AEF)" value={f.tag || ''} onChange={(v) => setF({ ...f, tag: v })} maxLength={4} /><label className="sc-field"><span>Color</span><input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} /></label><label className="sc-check2"><input type="checkbox" checked={!!f.own} onChange={(e) => setF({ ...f, own: e.target.checked })} /> Equipo principal (el que se analiza por defecto)</label></div></Sheet>;
}

function SeasonsTab({ model }) {
  const [edit, setEdit] = useState(null);
  return <><Card title="Temporadas" right={<button className="sc-btn small" onClick={() => setEdit({})}>+ Nueva</button>}>{!model.seasons.length ? <Empty>Crea una temporada para agrupar competiciones y filtrar estadísticas.</Empty> : <ul className="sc-list">{model.seasons.map((s) => <li key={s.id} onClick={() => setEdit(s)}><div className="mid"><b>{s.name}</b><small>{s.start ? fmtDate(s.start) : '—'} → {s.end ? fmtDate(s.end) : '—'} · {model.matches.filter((m) => m.seasonId === s.id).length} partidos</small></div><span className="chev">›</span></li>)}</ul>}</Card>
    {edit && <SimpleEditor title="Temporada" item={edit.id ? edit : null} onClose={() => setEdit(null)} store="seasons" prefix="s" fields={[['name', 'Nombre', 'text'], ['start', 'Inicio', 'date'], ['end', 'Fin', 'date']]} usedBy={(id) => model.matches.some((m) => m.seasonId === id) || model.competitions.some((c) => c.seasonId === id)} />}</>;
}

// Cuadro de eliminación directa: una columna por ronda (las rondas se ordenan por nombre/número); gana quien más goles marca.
function fxGoals(model, f) {
  const m = model.matches.find((x) => x.fixtureId === f.id);
  if (m) return m.redTeamId === f.homeId ? [m.score[0], m.score[1]] : [m.score[1], m.score[0]];
  const h = parseInt(f.homeGoals, 10), a = parseInt(f.awayGoals, 10); return isNaN(h) || isNaN(a) ? null : [h, a];
}
// Crea los cruces de una ronda emparejando los equipos en orden (un equipo sobrante pasa directo a la ronda siguiente)
async function makeRound(pairs, compId, round, phaseId) {
  await db.putMany('fixtures', pairs.map((p) => ({ id: db.uid('f'), competitionId: compId, round: String(round), ...(phaseId ? { phase: phaseId } : {}), homeId: p[0], awayId: p[1], date: null, homeGoals: '', awayGoals: '', createdAt: Date.now(), updatedAt: Date.now() })));
}
const pairUp = (ids) => { const out = []; for (let i = 0; i + 1 < ids.length; i += 2) out.push([ids[i], ids[i + 1]]); return out; };
function Bracket({ model, compId, phase }) {
  const fx = model.fixtures.filter((f) => f.competitionId === compId && (phase ? f.phase === phase.id : f.phase !== 'grupos')); const rounds = {}; const comp = model.competitions.find((c) => c.id === compId) || {};
  fx.forEach((f) => { const r = String(f.round || '—'); (rounds[r] = rounds[r] || []).push(f); });
  const keys = Object.keys(rounds).sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || a.localeCompare(b));
  if (!keys.length && phase) return <Empty small>Esta fase aún no tiene cruces.</Empty>;
  if (!keys.length) { const ids = (comp.teamIds || []).filter((i) => model.teamById.get(i)); return <><Empty small>Programa cruces en «Jornadas» (ronda 1, 2, 3…) o genera la primera ronda con los equipos de la competición.</Empty>{ids.length >= 2 && <button className="sc-btn small" onClick={async () => { await makeRound(pairUp(ids), compId, 1); toast('Ronda 1 creada'); }}>Generar ronda 1 ({Math.floor(ids.length / 2)} cruces)</button>}</>; }
  const lastKey = keys[keys.length - 1]; const lastFx = rounds[lastKey];
  const gof = (f) => fxGoals(model, f); const winners = lastFx.map((f) => ganadorDe(f, gof));
  const pb = phase ? phase.byes : comp.byes; const byes = keys.length === 1 && pb && pb.length ? pb : []; const nxt = byes.concat(winners); const canNext = winners.every(Boolean) && nxt.length >= 2 && nxt.length % 2 === 0;
  const nextRound = (parseFloat(lastKey) || keys.length) + 1;
  const last = keys[keys.length - 1]; let champ = null; if (rounds[last].length === 1 && !byes.length) champ = ganadorDe(rounds[last][0], gof);
  return (
    <div className="sc-bracket sc-scrollx">
      {keys.map((k, i) => <div className="col" key={k}><h5>{i === keys.length - 1 && keys.length > 1 ? 'Final' : i === keys.length - 2 && keys.length > 2 ? 'Semifinales' : 'Ronda ' + k}</h5>
        {rounds[k].map((f) => { const g = fxGoals(model, f); const hw = g && g[0] > g[1], aw = g && g[1] > g[0]; return <div className="tie" key={f.id}><div className={hw ? 'win' : ''}><span>{teamName(model, f.homeId)}</span><b>{g ? g[0] : '–'}</b></div><div className={aw ? 'win' : ''}><span>{teamName(model, f.awayId)}</span><b>{g ? g[1] : '–'}</b></div></div>; })}
      </div>)}
      {champ && <div className="col"><h5>Campeón</h5><div className="tie champ"><div className="win"><span>🏆 {teamName(model, champ)}</span></div></div></div>}
      {canNext && <div className="col"><h5>Siguiente</h5><button className="sc-btn small" onClick={async () => { await makeRound(pairUp(nxt), compId, nextRound, phase && phase.id); toast('Ronda ' + nextRound + ' creada con los ganadores'); }}>Avanzar ganadores</button></div>}
    </div>
  );
}

export function CompsTab({ model, nav }) {
  const [edit, setEdit] = useState(null); const [openId, setOpenId] = useState(null); const [wiz, setWiz] = useState(false);
  const comp = openId && model.competitions.find((c) => c.id === openId);
  if (wiz) return <NuevoTorneo model={model} onClose={() => setWiz(false)} onCreated={(id) => { setWiz(false); setOpenId(id); }} />;
  if (comp) return <><TorneoView model={model} comp={comp} nav={nav} onBack={() => setOpenId(null)} onEdit={() => setEdit(comp)} />{edit && <CompEditor model={model} comp={edit.id ? edit : null} onClose={() => { setEdit(null); if (!model.competitions.some((c) => c.id === openId)) setOpenId(null); }} />}</>;
  return <><Card title="Ligas y torneos" right={<button className="sc-btn small" onClick={() => setWiz(true)}>+ Crear torneo</button>}>{!model.competitions.some(isTorneo) ? <Empty>Crea un torneo, escribe los equipos y genera el calendario. La tabla, los goleadores y las estadísticas se llenan solos con tus partidos.</Empty> : <ul className="sc-list sc-comps">{model.competitions.filter(isTorneo).map((c) => { const t = tabla(model, c).filter((r) => r.pj > 0)[0]; return (
    <li key={c.id} onClick={() => setOpenId(c.id)}><span className="sc-compico">🏆</span><div className="mid"><b>{c.name}</b><small>{(TYPES.find((x) => x[0] === c.type) || [0, TYPE_LABEL[c.type] || 'Competición'])[1]}{c.seasonId ? ' · ' + ((model.seasons.find((s) => s.id === c.seasonId) || {}).name || '') : ''}{t ? ' · Líder: ' + teamName(model, t.teamId) + ' (' + t.pts + ' pts)' : ''}</small></div><span className="chev">›</span></li>); })}</ul>}</Card>{edit && <CompEditor model={model} comp={edit.id ? edit : null} onClose={() => setEdit(null)} />}</>;
}
// Borra el torneo y sus jornadas. Los partidos y las repeticiones NO se borran: solo quedan sin torneo.
async function deleteComp(model, comp) {
  const fids = new Set(model.fixtures.filter((f) => f.competitionId === comp.id).map((f) => f.id));
  for (const m of model.matches.concat(model.excluded)) {
    const r = m.rec || m; if (r.competitionId === comp.id || (r.fixtureId && fids.has(r.fixtureId))) await db.put('matches', { ...r, competitionId: r.competitionId === comp.id ? null : r.competitionId, fixtureId: r.fixtureId && fids.has(r.fixtureId) ? null : r.fixtureId, updatedAt: Date.now() });
  }
  for (const id of fids) await db.del('fixtures', id);
  await db.del('competitions', comp.id);
}
// Pantalla de un torneo: tabla de puntos, goleadores, partidos/jornadas (con calendario automático), datos y ajustes.
function TorneoView({ model, comp, nav, onBack, onEdit }) {
  const [tab, setTab] = useState(comp.phases ? 'fases' : comp.format === 'copa' || comp.type === 'copa' ? 'cuadro' : 'tabla'); const isCup = comp.format === 'copa' || comp.type === 'copa'; const groups = comp.groups && comp.groups.length ? comp.groups : null; const [gen, setGen] = useState(false); const [imp, setImp] = useState(null);
  const own = ownTeamId(model); const tb = tabla(model, comp); const gl = goleadores(model, comp); const es = estadisticas(model, comp);
  const phased = !!comp.phases; const tabs = phased ? [['fases', 'Fases'], ['gol', 'Goleadores'], ['fix', 'Partidos'], ['info', 'Datos']] : (isCup || groups ? [['cuadro', groups ? 'Eliminatoria' : 'Cuadro']] : []).concat([['tabla', 'Tabla'], ['gol', 'Goleadores'], ['fix', 'Partidos'], ['info', 'Datos']]);
  const [confirmT, confirmTEl] = useConfirm();
  async function removeComp() { const nf = model.fixtures.filter((f) => f.competitionId === comp.id).length; if (await confirmT('¿Eliminar «' + comp.name + '»' + (nf ? ' y sus ' + nf + ' jornadas' : '') + '? Los partidos y repeticiones no se borran.', 'Eliminar')) { await deleteComp(model, comp); toast('Torneo eliminado'); } }
  async function genKO() {
    const q = comp.qualify || 2; const top = groups.map((g) => tabla(model, comp).filter((r) => g.teamIds.includes(r.teamId)).map((r) => r.teamId));
    const pairs = q === 1 ? pairUp(top.map((t) => t[0]).filter(Boolean)) : top.map((t, i) => [t[0], (top[(i + 1) % top.length] || [])[1]]).filter((p) => p[0] && p[1]);
    if (!pairs.length) { toast('Faltan equipos clasificados'); return; }
    await db.putMany('fixtures', pairs.map((p) => ({ id: db.uid('f'), competitionId: comp.id, round: '1', phase: 'ko', homeId: p[0], awayId: p[1], date: null, homeGoals: '', awayGoals: '', createdAt: Date.now(), updatedAt: Date.now() }))); toast('Eliminatoria creada');
  }
  const TablaPts = ({ rows }) => <div className="sc-scrollx"><table className="sc-tabla"><thead><tr><th>#</th><th className="l">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>DG</th><th>Pts</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r.teamId} className={r.teamId === own ? 'me' : ''}><td>{i + 1}</td><td className="l">{teamName(model, r.teamId)}</td><td>{r.pj}</td><td>{r.g}</td><td>{r.e}</td><td>{r.p}</td><td>{r.gf}</td><td>{r.gc}</td><td>{r.gf - r.gc > 0 ? '+' : ''}{r.gf - r.gc}</td><td className="pts">{r.pts}</td></tr>)}</tbody></table></div>;
  return <>
    <Card className="sc-torhead"><button className="sc-link" onClick={onBack}>‹ Torneos</button><div className="sc-torttl"><h3>{comp.name}</h3><small>{(TYPES.find((x) => x[0] === comp.type) || [0, 'Competición'])[1]}{comp.seasonId ? ' · ' + ((model.seasons.find((s) => s.id === comp.seasonId) || {}).name || '') : ''}</small></div><button className="sc-btn small ghost" onClick={onEdit}>Editar</button></Card>
    <div className="sc-scrollx"><Seg value={tab} onChange={setTab} options={tabs} /></div>
    {tab === 'fases' && <FasesView model={model} comp={comp} />}
    {tab === 'cuadro' && <Card title={groups ? 'Fase final' : 'Cuadro'}>{groups && !model.fixtures.some((f) => f.competitionId === comp.id && f.phase !== 'grupos') && <><Empty small>Cuando termine la fase de grupos, genera los cruces con los mejores de cada grupo.</Empty><button className="sc-btn small" onClick={() => genKO()}>Generar eliminatoria con los clasificados</button></>}<Bracket model={model} compId={comp.id} /></Card>}
    {tab === 'tabla' && <Card title="Tabla de puntos" right={<span className="sc-sub">3 pts victoria · 1 empate</span>}>
      {!tb.length ? <Empty>Añade equipos al torneo (botón «Editar») y registra partidos para ver la tabla.</Empty> : groups ? groups.map((g) => <div key={g.name}><h4 className="sc-grph">Grupo {g.name}</h4><TablaPts rows={tb.filter((r) => g.teamIds.includes(r.teamId))} /></div>) : <TablaPts rows={tb} />}
      <p className="sc-note">Se calcula con los partidos grabados y los resultados escritos a mano de las jornadas de este torneo.</p></Card>}
    {tab === 'gol' && <Card title="Goleadores" right={<span className="sc-sub">partidos con repetición</span>}>{!gl.length ? <Empty>Aún no hay goles: vincula repeticiones a las jornadas del torneo.</Empty> : <ul className="sc-roster">{gl.slice(0, 15).map((x, i) => <li key={x.k}><span className="sc-rk">{i + 1}</span><div className="mid"><b>{x.nick}</b><small>{teamName(model, x.teamId, '')}{x.teamId ? ' · ' : ''}{x.a} {x.a === 1 ? 'asistencia' : 'asistencias'} · {x.pj} {x.pj === 1 ? 'partido' : 'partidos'}</small></div><div className="nt"><b>{x.g}</b><small>{x.g === 1 ? 'gol' : 'goles'}</small></div></li>)}</ul>}</Card>}
    {tab === 'fix' && <>{!phased && !isCup && !groups && (comp.teamIds || []).length >= 2 && <button className="sc-btn ghost sc-wide" onClick={() => setGen(true)}>📅 Generar calendario automático</button>}<FixturesTab model={model} nav={nav} fixedComp={comp.id} /></>}
    {tab === 'info' && <>
      <Card title="Estadísticas del torneo">{!es.partidos ? <Empty small>Todavía no hay partidos jugados.</Empty> : <div className="sc-kpis small"><Kpi label="Partidos" value={es.partidos} /><Kpi label="Goles" value={es.goles} /><Kpi label="Goles por partido" value={fmtNum(es.promedio, 1)} /><Kpi label="Empates" value={es.empates} /></div>}
        {es.partidos > 0 && <ul className="sc-facts">{es.ataque && <li><span>Mejor ataque</span><b>{teamName(model, es.ataque.teamId)} · {es.ataque.gf} goles</b></li>}{es.defensa && <li><span>Mejor defensa</span><b>{teamName(model, es.defensa.teamId)} · {es.defensa.gc} en contra</b></li>}{es.goleada && <li><span>Mayor goleada</span><b>{teamName(model, es.goleada.teamId)} {es.goleada.gf} – {es.goleada.ga} {teamName(model, es.goleada.oppId)}</b></li>}</ul>}</Card>
      <Card title="Ajustes del torneo"><div className="sc-row wrap"><button className="sc-btn small" onClick={onEdit}>Editar torneo y equipos</button><button className="sc-btn small ghost" onClick={() => setImp(comp)}>Pegar clasificación oficial</button></div>
        <div className="sc-dangerzone"><button className="sc-btn small danger" onClick={removeComp}>Eliminar torneo</button><small>Borra el torneo y sus jornadas. Los partidos y repeticiones se conservan.</small></div>
        <ImportedTable comp={comp} onChange={async (a) => { if (a === 'edit') setImp(comp); else { const { imported, ...rest } = comp; await db.put('competitions', { ...rest, updatedAt: Date.now() }); } }} />
        <LeagueMatches model={model} comp={comp} /></Card></>}
    {confirmTEl}{gen && <GenSheet model={model} comp={comp} onClose={() => setGen(false)} />}{imp && <StandingsImport comp={imp} onClose={() => setImp(null)} />}
  </>;
}
// Asistente «Crear torneo»: nombre → formato → equipos → resumen, y genera calendario o cruces automáticamente.
const PLANTILLAS = [['liga', 'Liga'], ['copa', 'Copa'], ['grupos', 'Grupos + final'], ['ligafinal', 'Liga + playoffs'], ['vacio', 'Desde cero']];
const rondaNombre = (n) => (n === 2 ? 'Final' : n === 4 ? 'Semifinales' : n === 8 ? 'Cuartos de final' : n === 16 ? 'Octavos de final' : 'Ronda de ' + n);
// Simula el torneo entero con las opciones elegidas: fase 1 con equipos reales, las siguientes con etiquetas («1.º Grupo A»…).
function simular(f) {
  const stages = []; let seeds = f.teamIds.slice(); const nm = (id) => id;
  for (let i = 0; i < f.phases.length; i++) {
    const p = f.phases[i]; const n = seeds.length; const st = { p, i, n, seeds, err: '', gen: null };
    if (n < 2) { st.err = i === 0 ? 'Elige al menos 2 equipos' : 'Con estas opciones no llegan equipos a esta fase: sube cuántos pasan de la anterior (se puede crear igual)'; stages.push(st); break; }
    let manual = null;
    if (i === 0 && p.kind === 'grupos') { const g = Math.max(1, +p.ngroups || 2); const names = Array.from({ length: g }, (_, k) => ((p.groupNames || [])[k] || '').trim() || letter(k)); if (p.reparto === 'manual') manual = names.map((name, k) => ({ name, teamIds: seeds.filter((t, idx) => ((p.assign || {})[t] != null ? +(p.assign || {})[t] : idx % g) === k) })); }
    const gm = i > 0 && stages[i - 1].gen && stages[i - 1].gen.groups && stages[i - 1].p.kind === 'grupos'; st.gen = generarFase(p, seeds, manual, gm ? (id) => { const m = /Grupo (.+)$/.exec(id); return m ? m[1] : null; } : null); stages.push(st);
    // equipos que pasan a la siguiente fase
    if (i === f.phases.length - 1) break;
    if (p.kind === 'liga') { const k = Math.min(Math.max(2, +p.top || n), n); seeds = Array.from({ length: k }, (_, x) => (x + 1) + '.º de ' + p.name); }
    else if (p.kind === 'grupos') {
      const per = Math.max(1, +p.perGroup || 1); const gs = st.gen.groups; const main = []; for (let pos = 0; pos < per; pos++) gs.forEach((g) => { if (g.teamIds.length > pos) main.push((pos + 1) + '.º Grupo ' + g.name); });
      const rest = gs.reduce((s2, g) => s2 + Math.max(0, g.teamIds.length - per), 0); const ex = Math.min(Math.max(0, +p.extra || 0), rest); seeds = main.concat(Array.from({ length: ex }, (_, x) => 'Mejor restante ' + (x + 1)));
    } else if (p.kind === 'eliminatoria') { let c = st.gen.fixtures.length + st.gen.byes.length; seeds = c > 1 ? [] : ['Campeón']; }
    else seeds = seeds.slice();
  }
  return stages;
}
// Cuántos equipos quedan en cada ronda de una eliminación que empieza con n equipos
const rondasKo = (n) => { const r = []; const p = pow2(n); let c = n; if (p !== n) { r.push('Ronda previa'); c = p / 2; } while (c >= 2) { r.push(rondaNombre(c)); c /= 2; } return r; };
function Preview({ model, f, stages }) {
  const name = (id) => model.teamById.get(id) ? teamName(model, id) : id;
  return <div className="sc-prev">{stages.map((st) => <div key={st.p.id} className="sc-prevph">
    <h4><span className="n">{st.i + 1}</span>{st.p.name || 'Fase ' + (st.i + 1)} <small>{kindName(st.p.kind)} · {st.n} {st.n === 1 ? 'equipo' : 'equipos'}</small></h4>
    {st.err && <p className="sc-note" style={{ color: 'var(--sc-acc)' }}>{st.err}</p>}
    {st.gen && st.p.kind === 'liga' && <><p className="sc-note">{st.gen.fixtures.length} partidos en {new Set(st.gen.fixtures.map((x) => x.round)).size} jornadas{st.n % 2 ? ' · uno descansa en cada jornada' : ''}.</p>
      <ul className="sc-facts">{st.gen.fixtures.filter((x) => x.round === '1').map((x, k) => <li key={k}><b>{name(x.homeId)}</b><span>vs</span><b>{name(x.awayId)}</b></li>)}</ul><small className="sc-sub">Ejemplo: jornada 1</small></>}
    {st.gen && st.p.kind === 'grupos' && <><p className="sc-note">{st.gen.groups.length} grupos ({st.gen.groups.map((g) => g.teamIds.length).join(' · ')} equipos) · {st.gen.fixtures.length} partidos</p>
      <div className="sc-grps">{st.gen.groups.map((g) => <div key={g.name} className="sc-grp"><b>Grupo {g.name}</b>{g.teamIds.map((id) => <span key={id}>{name(id)}</span>)}{!g.teamIds.length && <span className="empty">vacío</span>}{g.teamIds.length === 1 && <small>sin partidos (1 equipo)</small>}</div>)}</div></>}
    {st.gen && st.p.kind === 'eliminatoria' && <><p className="sc-note">{rondasKo(st.n).join(' → ')}{st.gen.byes.length ? ' · ' + st.gen.byes.length + ' pasa(n) directo a la 2.ª ronda' : ''}</p>
      <ul className="sc-facts">{st.gen.fixtures.map((x, k) => <li key={k}><b>{name(x.homeId)}</b><span>vs</span><b>{name(x.awayId)}</b></li>)}{st.gen.byes.map((id) => <li key={id}><b>{name(id)}</b><span>pasa directo</span></li>)}</ul></>}
    {st.gen && st.p.kind === 'manual' && <p className="sc-note">Sin calendario automático: tú programas cada partido. Equipos: {st.seeds.map(name).join(', ')}.</p>}
  </div>)}</div>;
}
export function NuevoTorneo({ model, onClose, onCreated }) {
  const [nt, setNt] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', seasonId: '', phases: plantilla('liga'), pts: { w: 3, d: 1, l: 0 }, teamIds: [] });
  const set = (p) => setF((x) => ({ ...x, ...p }));
  const stages = useMemo(() => simular(f), [f]); const s0 = stages[0]; const ok = f.teamIds.length >= 2 && s0 && !s0.err && s0.gen;
  const name = (id) => teamName(model, id);
  const setPh = (i, p) => set({ phases: f.phases.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const addPh = () => set({ phases: f.phases.concat([{ id: 'p' + (Date.now() % 1000000), name: 'Fase ' + (f.phases.length + 1), kind: 'eliminatoria', vueltas: 1, ngroups: 2, perGroup: 2, extra: 0, top: 4, pair: 'seed' }]) });
  const delPh = (i) => set({ phases: f.phases.filter((_, k) => k !== i) });
  const movePh = (i, d) => { const a = f.phases.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ phases: a }); };
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, parseInt(v, 10) || lo));
  async function addTeam() {
    const parts = nt.split(/[,\n]/).map((x) => x.trim()).filter(Boolean); if (!parts.length) return; const add = [];
    for (const n of parts) { const dup = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); const t = dup || { id: db.uid('t'), name: n, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; if (!dup) await db.put('teams', t); add.push(t.id); }
    setF((x) => ({ ...x, teamIds: x.teamIds.concat(add.filter((i, k) => !x.teamIds.includes(i) && add.indexOf(i) === k)) })); setNt('');
  }
  const toggle = (id) => set({ teamIds: f.teamIds.includes(id) ? f.teamIds.filter((i) => i !== id) : f.teamIds.concat([id]) });
  const sort = () => { const a = f.teamIds.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } set({ teamIds: a }); };
  const move = (i, d) => { const a = f.teamIds.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ teamIds: a }); };
  async function create() {
    if (busy) return; if (!f.name.trim()) { toast('Ponle nombre al torneo'); return; } if (!ok) { toast('Añade al menos 2 equipos'); return; }
    setBusy(true); const now = Date.now(); const id = db.uid('c'); const g = s0.gen;
    const phases = f.phases.map((p, i) => (i === 0 ? { ...p, generated: true, teamIds: f.teamIds, groups: g.groups, byes: g.byes } : { ...p, generated: false }));
    const one = f.phases.length === 1 ? f.phases[0].kind : null;
    await db.put('competitions', { id, name: f.name.trim(), type: one === 'liga' ? 'liga' : one === 'eliminatoria' ? 'copa' : 'torneo', format: 'custom', phases, pts: { w: +f.pts.w, d: +f.pts.d, l: +f.pts.l }, seasonId: f.seasonId || null, teamIds: f.teamIds, createdAt: now, updatedAt: now });
    await db.putMany('fixtures', g.fixtures.map((x) => ({ id: db.uid('f'), competitionId: id, date: null, homeGoals: '', awayGoals: '', createdAt: now, updatedAt: now, ...x })));
    toast('Torneo creado'); onCreated(id);
  }
  const last = f.phases.length - 1; const saved = model.teams.filter((t) => !f.teamIds.includes(t.id));
  return <div className="sc-view sc-builder">
    <Card className="sc-torhead"><button className="sc-link" onClick={onClose}>‹ Torneos</button><div className="sc-torttl"><h3>Crear torneo</h3><small>Todo en esta página: elige y abajo ves cómo quedaría</small></div></Card>
    <Card title="1 · Datos"><div className="sc-form"><Input label="Nombre del torneo" value={f.name} onChange={(v) => set({ name: v })} placeholder="Ej. Copa Fénix" maxLength={40} /><Select label="Temporada (opcional)" value={f.seasonId} onChange={(v) => set({ seasonId: v })} placeholder="Sin temporada" options={model.seasons.map((x) => [x.id, x.name])} /></div></Card>
    <Card title={'2 · Equipos (' + f.teamIds.length + ')'} right={f.teamIds.length > 1 ? <button type="button" className="sc-btn small ghost" onClick={sort}>🎲 Sortear orden</button> : null}><div className="sc-form">
      <div className="sc-field"><span>Escribe los equipos (uno por línea o separados por comas). Cualquier cantidad.</span><textarea className="sc-ta" rows={3} placeholder={'Ej.\\nLos Titanes\\nFénix B, Rayo'} value={nt} onChange={(e) => setNt(e.target.value)} /><button type="button" className="sc-btn small" onClick={addTeam}>+ Añadir equipos</button></div>
      {saved.length > 0 && <div className="sc-field"><span>O toca uno que ya tienes guardado</span><div className="sc-chips">{saved.map((t) => <button type="button" key={t.id} className="sc-chip" onClick={() => toggle(t.id)}>+ {t.name}</button>)}</div></div>}
      {f.teamIds.length > 0 && <ol className="sc-order">{f.teamIds.map((id, i) => <li key={id}><span>{i + 1}</span><b>{name(id)}</b><button type="button" aria-label="Subir" onClick={() => move(i, -1)}>▲</button><button type="button" aria-label="Bajar" onClick={() => move(i, 1)}>▼</button><button type="button" aria-label="Quitar" onClick={() => toggle(id)}>×</button></li>)}</ol>}
      <p className="sc-note">El orden son las semillas: el 1.º es el mejor sembrado.</p></div></Card>
    <Card title="3 · Fases del torneo"><div className="sc-form">
      <div className="sc-field"><span>Empieza con una plantilla y cámbiala como quieras</span><div className="sc-chips">{PLANTILLAS.map(([k, t]) => <button type="button" key={k} className="sc-chip" onClick={() => set({ phases: plantilla(k) })}>{t}</button>)}</div></div>
      {f.phases.map((p, i) => <div className="sc-phase" key={p.id}>
        <div className="sc-phasehead"><span className="n">{i + 1}</span><input value={p.name} maxLength={30} onChange={(e) => setPh(i, { name: e.target.value })} aria-label="Nombre de la fase" /><button type="button" aria-label="Subir" onClick={() => movePh(i, -1)}>▲</button><button type="button" aria-label="Bajar" onClick={() => movePh(i, 1)}>▼</button><button type="button" aria-label="Quitar fase" onClick={() => delPh(i)}>×</button></div>
        <Select label="Tipo de fase" value={p.kind} onChange={(v) => setPh(i, { kind: v })} options={KINDS} />
        {(p.kind === 'liga' || p.kind === 'grupos') && <Input label="Vueltas (cuántas veces se enfrentan entre sí)" type="number" min="1" max="6" value={p.vueltas || 1} onChange={(v) => setPh(i, { vueltas: num(v, 1, 6) })} />}
        {p.kind === 'grupos' && <>
          <div className="sc-grid2"><Input label="Cantidad de grupos" type="number" min="1" max="26" value={p.ngroups} onChange={(v) => setPh(i, { ngroups: num(v, 1, 26) })} />{i < last && <Input label="Pasan por grupo" type="number" min="1" max="26" value={p.perGroup} onChange={(v) => setPh(i, { perGroup: num(v, 1, 26) })} />}</div>
          {i < last && <Input label="Mejores restantes que también pasan (opcional)" type="number" min="0" max="26" value={p.extra} onChange={(v) => setPh(i, { extra: Math.max(0, parseInt(v, 10) || 0) })} />}
          <div className="sc-field"><span>Nombres de los grupos (opcional)</span><div className="sc-gnames">{Array.from({ length: Math.max(1, +p.ngroups || 1) }, (_, k) => <input key={k} placeholder={letter(k)} value={(p.groupNames || [])[k] || ''} maxLength={14} onChange={(e) => { const gn = (p.groupNames || []).slice(); gn[k] = e.target.value; setPh(i, { groupNames: gn }); }} />)}</div></div>
          {i === 0 && <div className="sc-field"><span>Cómo se reparten los equipos</span><Seg value={p.reparto || 'auto'} onChange={(v) => setPh(i, { reparto: v })} options={[['auto', 'Automático'], ['manual', 'Yo los pongo']]} /></div>}
          {i === 0 && p.reparto === 'manual' && <div className="sc-assign">{f.teamIds.map((id, idx) => { const g = Math.max(1, +p.ngroups || 1); const cur = (p.assign || {})[id] != null ? +(p.assign || {})[id] : idx % g; return <label key={id}><b>{name(id)}</b><select value={cur} onChange={(e) => setPh(i, { assign: { ...(p.assign || {}), [id]: +e.target.value } })}>{Array.from({ length: g }, (_, k) => <option key={k} value={k}>Grupo {((p.groupNames || [])[k] || '').trim() || letter(k)}</option>)}</select></label>; })}{!f.teamIds.length && <small>Añade equipos arriba.</small>}</div>}</>}
        {p.kind === 'liga' && i < last && <Input label="Equipos que pasan a la siguiente fase" type="number" min="2" max="64" value={p.top} onChange={(v) => setPh(i, { top: num(v, 2, 64) })} />}
        {p.kind === 'eliminatoria' && <div className="sc-field"><span>Cruces de la primera ronda</span><Seg value={p.pair || 'seed'} onChange={(v) => setPh(i, { pair: v })} options={[['seed', '1.º vs último'], ['orden', 'Como la lista']]} /></div>}
        {p.kind === 'manual' && <p className="sc-note">Sin calendario automático: tú creas cada partido en «Partidos».</p>}
      </div>)}
      <button type="button" className="sc-btn ghost sc-wide" onClick={addPh}>+ Añadir fase</button></div></Card>
    <Card title="4 · Puntos por resultado"><div className="sc-grid3"><Input label="Victoria" type="number" min="0" max="99" value={f.pts.w} onChange={(v) => set({ pts: { ...f.pts, w: num(v, 0, 99) } })} /><Input label="Empate" type="number" min="0" max="99" value={f.pts.d} onChange={(v) => set({ pts: { ...f.pts, d: num(v, 0, 99) } })} /><Input label="Derrota" type="number" min="0" max="99" value={f.pts.l} onChange={(v) => set({ pts: { ...f.pts, l: num(v, 0, 99) } })} /></div></Card>
    <Card title="Así quedaría tu torneo" right={<span className="sc-sub">se actualiza solo</span>}>{!f.teamIds.length ? <Empty small>Añade equipos para ver el ejemplo.</Empty> : <Preview model={model} f={f} stages={stages} />}<p className="sc-note">Las fases siguientes se generan con un botón cuando termine la anterior, usando los clasificados reales. Lo que ves de ellas son etiquetas de ejemplo.</p></Card>
    <div className="sc-stickybar"><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" disabled={busy} onClick={create}>Crear torneo</button></div>
  </div>;
}
function TablaPts({ model, rows }) {
  const own = ownTeamId(model);
  return <div className="sc-scrollx"><table className="sc-tabla"><thead><tr><th>#</th><th className="l">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>DG</th><th>Pts</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r.teamId} className={r.teamId === own ? 'me' : ''}><td>{i + 1}</td><td className="l">{teamName(model, r.teamId)}</td><td>{r.pj}</td><td>{r.g}</td><td>{r.e}</td><td>{r.p}</td><td>{r.gf}</td><td>{r.gc}</td><td>{r.gf - r.gc > 0 ? '+' : ''}{r.gf - r.gc}</td><td className="pts">{r.pts}</td></tr>)}</tbody></table></div>;
}
const kindName = (k) => (KINDS.find((x) => x[0] === k) || [0, k])[1];
function advanceText(ph, next) {
  if (!next) return '';
  if (ph.kind === 'grupos') return 'Pasan ' + (ph.perGroup || 1) + ' por grupo' + (+ph.extra ? ' + los ' + ph.extra + ' mejores restantes' : '') + ' a «' + next.name + '»';
  if (ph.kind === 'eliminatoria') return 'Los ganadores pasan a «' + next.name + '»';
  return 'Pasan los ' + (ph.top || 'mejores') + ' primeros a «' + next.name + '»';
}
// Fases de un torneo con formato libre: cada fase tiene su tabla o cuadro, y las siguientes se generan con los clasificados.
function FasesView({ model, comp }) {
  const phases = comp.phases; const [pi, setPi] = useState(0); const [confirm, confirmEl] = useConfirm();
  const idx = Math.min(pi, phases.length - 1); const ph = phases[idx]; const prev = phases[idx - 1]; const next = phases[idx + 1];
  const goalsOf = (f) => fxGoals(model, f); const pts = ptsCfg(comp); const nameOf = (id) => teamName(model, id);
  const fxs = fxOfPhase(comp, ph, model.fixtures); const played = fxs.filter(goalsOf).length;
  async function gen() {
    const pfx = fxOfPhase(comp, prev, model.fixtures);
    if (!prev.generated) { toast('Primero genera «' + prev.name + '»'); return; }
    const seeds = clasificadosDe(prev, pfx, goalsOf, pts, nameOf);
    if (seeds.length < 2) { toast('Aún no hay equipos clasificados de «' + prev.name + '»: registra sus resultados'); return; }
    if (!faseCompleta(pfx, goalsOf) && !(await confirm('«' + prev.name + '» no ha terminado. ¿Generar «' + ph.name + '» con la clasificación de ahora?', 'Generar'))) return;
    const pgs = prev.kind === 'grupos' && prev.groups ? prev.groups : null; const g = generarFase(ph, seeds, null, pgs ? (id) => { const x = pgs.find((gr) => gr.teamIds.includes(id)); return x ? x.name : null; } : null); const now = Date.now();
    await db.putMany('fixtures', g.fixtures.map((x) => ({ id: db.uid('f'), competitionId: comp.id, date: null, homeGoals: '', awayGoals: '', createdAt: now, updatedAt: now, ...x })));
    await db.put('competitions', { ...comp, phases: phases.map((p) => (p.id === ph.id ? { ...p, generated: true, teamIds: seeds, groups: g.groups, byes: g.byes } : p)), updatedAt: now });
    toast('«' + ph.name + '» generada con ' + seeds.length + ' equipos');
  }
  return <>
    <div className="sc-scrollx"><Seg value={String(idx)} onChange={(v) => setPi(+v)} options={phases.map((p, i) => [String(i), (p.generated ? '' : '🔒 ') + p.name])} /></div>
    <Card title={ph.name} right={<span className="sc-sub">{kindName(ph.kind)}</span>}>
      {!ph.generated ? <><Empty small>{idx === 0 ? 'Esta fase no tiene partidos.' : 'Esta fase se genera con los clasificados de «' + prev.name + '».'}</Empty>{idx > 0 && <button className="sc-btn sc-wide" onClick={gen}>Generar «{ph.name}»</button>}{idx > 0 && <p className="sc-note">{advanceText(prev, ph)}</p>}</> : <>
        <p className="sc-note">{played} de {fxs.length} partidos jugados{ph.kind === 'eliminatoria' && ph.byes && ph.byes.length ? ' · pasan directo: ' + ph.byes.map(nameOf).join(', ') : ''}</p>
        {ph.kind === 'eliminatoria' ? <Bracket model={model} compId={comp.id} phase={ph} /> : ph.kind === 'grupos' && ph.groups ? ph.groups.map((g) => <div key={g.name}><h4 className="sc-grph">Grupo {g.name}</h4><TablaPts model={model} rows={tablaDe(fxs.filter((f) => f.group === g.name), g.teamIds, goalsOf, pts, nameOf)} /></div>) : <TablaPts model={model} rows={tablaDe(fxs, ph.teamIds && ph.teamIds.length ? ph.teamIds : comp.teamIds || [], goalsOf, pts, nameOf)} />}
        {ph.kind === 'manual' && <p className="sc-note">En «Partidos» toca «+ Programar» para crear los partidos de esta fase.</p>}
        {next && <p className="sc-note" style={{ color: 'var(--sc-acc)' }}>{advanceText(ph, next)}. Se genera en la pestaña de esa fase.</p>}</>}
      <p className="sc-note">Puntos: victoria {pts.w} · empate {pts.d} · derrota {pts.l}</p></Card>{confirmEl}</>;
}

function GenSheet({ model, comp, onClose }) {
  const [vuelta, setVuelta] = useState('0'); const has = model.fixtures.some((f) => f.competitionId === comp.id); const ids = (comp.teamIds || []).filter((i) => model.teamById.get(i));
  async function go() {
    const rounds = todosContraTodos(ids, vuelta === '1'); let n = 0; const now = Date.now(); const list = [];
    rounds.forEach((rd, i) => rd.forEach((p) => list.push({ id: db.uid('f'), competitionId: comp.id, round: String(i + 1), homeId: p[0], awayId: p[1], date: null, homeGoals: '', awayGoals: '', createdAt: now, updatedAt: now })));
    n = list.length; await db.putMany('fixtures', list); toast(n + (n === 1 ? ' partido creado' : ' partidos creados') + ' en ' + rounds.length + (rounds.length === 1 ? ' jornada' : ' jornadas')); onClose();
  }
  const cnt = ids.length * (ids.length - 1) / 2 * (vuelta === '1' ? 2 : 1);
  return <Sheet title="Calendario automático" onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={go}>Generar {cnt} partidos</button></>}><div className="sc-form">
    <p className="sc-note">Todos los equipos del torneo ({ids.length}) juegan contra todos. Después puedes ponerle fecha a cada partido o vincular su repetición.</p>
    <Seg value={vuelta} onChange={setVuelta} options={[['0', 'Solo ida'], ['1', 'Ida y vuelta']]} />
    {has && <p className="sc-note" style={{ color: 'var(--sc-acc)' }}>Ojo: este torneo ya tiene jornadas. Las nuevas se añaden a las que ya existen.</p>}</div></Sheet>;
}
export function CompEditor({ model, comp, onClose, liga }) {
  const [f, setF] = useState(comp || { name: '', type: 'liga', seasonId: '', teamIds: [] });
  const [confirm, confirmEl] = useConfirm();
  const [nt, setNt] = useState('');
  async function addTeam() { const n = nt.trim(); if (!n) return; const dup = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); const t = dup || { id: db.uid('t'), name: n, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; if (!dup) await db.put('teams', t); setF((x) => ({ ...x, teamIds: x.teamIds.includes(t.id) ? x.teamIds : x.teamIds.concat([t.id]) })); setNt(''); }
  const toggle = (id) => setF((x) => ({ ...x, teamIds: x.teamIds.includes(id) ? x.teamIds.filter((t) => t !== id) : [...x.teamIds, id] }));
  async function save() { if (!f.name.trim()) { toast('Escribe un nombre'); return; } await db.put('competitions', { ...(comp || { id: db.uid('c'), createdAt: Date.now() }), name: f.name.trim(), type: f.type, seasonId: f.seasonId || null, teamIds: f.teamIds, updatedAt: Date.now() }); onClose(); }
  async function remove() { if (await confirm('¿Eliminar «' + comp.name + '» y sus jornadas? Los partidos y repeticiones no se borran.', 'Eliminar')) { await deleteComp(model, comp); onClose(); } }
  return <Sheet title={liga ? (comp ? 'Editar liga' : 'Nueva liga') : comp ? 'Editar torneo' : 'Crear torneo'} onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={save}>Guardar</button></>}><div className="sc-form"><Input label="Nombre" value={f.name} onChange={(v) => setF({ ...f, name: v })} />{!liga && <Select label="Tipo" value={f.type} onChange={(v) => setF({ ...f, type: v })} options={TYPES} />}<Select label="Temporada" value={f.seasonId || ''} onChange={(v) => setF({ ...f, seasonId: v })} placeholder="Sin temporada" options={model.seasons.map((s) => [s.id, s.name])} />
    <div className="sc-field"><span>Equipos participantes (toca para quitar o poner)</span><div className="sc-chips">{model.teams.map((t) => <button key={t.id} className={'sc-chip' + (f.teamIds.includes(t.id) ? ' on' : '')} onClick={() => toggle(t.id)}>{t.name}</button>)}{!model.teams.length && <small>Aún no hay equipos: escribe uno abajo.</small>}</div>
      <div className="sc-addteam"><input placeholder="Añadir equipo escribiendo su nombre" value={nt} maxLength={30} onChange={(e) => setNt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTeam(); }} /><button type="button" className="sc-btn small" onClick={addTeam}>+ Añadir</button></div></div>
    {comp && <button className="sc-btn small danger" onClick={remove}>{liga ? 'Eliminar liga' : 'Eliminar torneo'}</button>}</div>{confirmEl}</Sheet>;
}

function FixturesTab({ model, nav, fixedComp }) {
  const [comp0, setComp] = useState(''); const comp = fixedComp || comp0; const [edit, setEdit] = useState(null); const [link, setLink] = useState(null);
  const list = model.fixtures.filter((f) => !comp || f.competitionId === comp).slice().sort((a, b) => (+a.round || 0) - (+b.round || 0) || (a.date || 0) - (b.date || 0));
  // partidos analizados de esa competición que no están enlazados a una jornada
  const loose = model.matches.filter((m) => (!comp || m.competitionId === comp) && !m.fixtureId && (m.competitionId));
  // Vincular un partido analizado a una jornada en un toque (y crear la jornada desde un partido que no la tiene).
  async function linkMatch(f, m) { await db.put('matches', { ...m.rec, fixtureId: f.id, competitionId: f.competitionId, round: String(f.round || ''), redTeamId: f.homeId, blueTeamId: f.awayId, seasonId: (model.competitions.find((c) => c.id === f.competitionId) || {}).seasonId || m.rec.seasonId || null, teamAuto: false }); setLink(null); toast('Partido vinculado a la jornada'); nav('matches', { matchId: m.id }); }
  async function makeFixture(m) { if (!m.redTeamId || !m.blueTeamId || m.redTeamId === m.blueTeamId) { nav('matches', { matchId: m.id }); toast('Asigna primero los dos equipos del partido'); return; } const f = { id: db.uid('fx'), competitionId: m.competitionId, round: m.round || '', homeId: m.redTeamId, awayId: m.blueTeamId, date: m.date || null, homeGoals: '', awayGoals: '' }; await db.put('fixtures', f); await db.put('matches', { ...m.rec, fixtureId: f.id }); toast('Jornada creada: te llevo al partido'); nav('matches', { matchId: m.id }); }
  const byRound = {}; list.forEach((f) => { const k = f.group ? f.group + ' · ' + (f.round || '—') : (f.round || '—'); (byRound[k] = byRound[k] || []).push(f); });
  return <><Card title="Jornadas y resultados" right={<button className="sc-btn small" onClick={() => setEdit({})}>+ Programar</button>}>
    {!fixedComp && <Select value={comp} onChange={setComp} placeholder="Todas las competiciones" options={model.competitions.map((c) => [c.id, c.name])} />}
    {!list.length && !loose.length ? <Empty>Programa jornadas con dos equipos. Puedes escribir el resultado a mano o tocar «Vincular partido» en cada jornada.</Empty> : <>
      {Object.keys(byRound).map((r) => <div key={r}><h4>{r.includes(' · ') ? 'Grupo ' + r.replace(' · ', ' · Jornada ') : 'Jornada ' + r}</h4><ul className="sc-list">{byRound[r].map((f) => { const lm = model.matches.find((m) => m.fixtureId === f.id); const hg = lm ? lm.score[0] : f.homeGoals, ag = lm ? lm.score[1] : f.awayGoals; const has = hg !== '' && hg != null; return <li key={f.id} onClick={() => (lm ? nav('matches', { matchId: lm.id }) : setEdit(f))}><div className="mid"><b>{teamName(model, f.homeId)} {has ? hg + ' – ' + ag : 'vs'} {teamName(model, f.awayId)}</b><small>{(model.competitions.find((c) => c.id === f.competitionId) || {}).name || ''} · {f.date ? fmtDate(f.date) : 'sin fecha'} · {lm ? 'con repetición' : has ? 'resultado manual' : 'pendiente'}</small></div>{lm ? <span className="chev">›</span> : <button className="sc-btn small" onClick={(e) => { e.stopPropagation(); setLink(f); }}>Vincular partido</button>}</li>; })}</ul></div>)}
      {loose.length > 0 && <><h4>Partidos sin jornada <small className="sc-sub">· toca el partido para verlo</small></h4><ul className="sc-list sc-loose">{loose.map((m) => <li key={m.id} onClick={() => nav('matches', { matchId: m.id })}><div className="mid"><b>{teamName(model, m.redTeamId, 'Rojo')} {m.score[0]} – {m.score[1]} {teamName(model, m.blueTeamId, 'Azul')}</b><small>{m.round ? 'Jornada ' + m.round + ' · ' : ''}{fmtDate(m.date)}</small></div><button className="sc-btn small" onClick={(e) => { e.stopPropagation(); makeFixture(m); }}>+ Jornada</button></li>)}</ul></>}</>}
  </Card>{edit && <FixtureEditor model={model} fx={edit.id ? edit : null} defComp={comp} onClose={() => setEdit(null)} />}{link && <LinkSheet model={model} fx={link} onPick={(m) => linkMatch(link, m)} onClose={() => setLink(null)} />}</>;
}
function LinkSheet({ model, fx, onPick, onClose }) {
  const same = (m) => (m.redTeamId === fx.homeId && m.blueTeamId === fx.awayId) || (m.redTeamId === fx.awayId && m.blueTeamId === fx.homeId);
  const list = model.matches.filter((m) => !m.fixtureId).slice().sort((a, b) => (same(b) ? 1 : 0) - (same(a) ? 1 : 0) || (b.date || 0) - (a.date || 0));
  return (
    <Sheet title={'Vincular a J' + (fx.round || '—') + ' · ' + teamName(model, fx.homeId) + ' vs ' + teamName(model, fx.awayId)} onClose={onClose}>
      {!list.length ? <Empty small>No hay partidos analizados sin jornada.</Empty> : <ul className="sc-list">{list.map((m) => <li key={m.id} onClick={() => onPick(m)}><div className="mid"><b>{teamName(model, m.redTeamId, 'Rojo')} {m.score[0]} – {m.score[1]} {teamName(model, m.blueTeamId, 'Azul')}</b><small>{same(m) ? 'Mismos equipos · ' : ''}{fmtDate(m.date)}{m.rec.name ? ' · ' + m.rec.name : ''}</small></div><span className="chev">›</span></li>)}</ul>}
    </Sheet>
  );
}
// Equipo escrito a mano: caja de texto + sugerencias que se pueden ocultar (×) sin borrar nada del equipo ni de las repeticiones.
function TeamPick({ label, value, onChange, teams, own }) {
  const [hidden, setHidden] = useLocal('sc.hideTeams', []);
  const key = (n) => (n || '').trim().toLowerCase();
  const sug = teams.filter((t) => !hidden.includes(key(t.name)) && key(t.name) !== key(value));
  return <div className="sc-pick">
    <Input label={label} value={value} onChange={onChange} placeholder="Escribe el nombre del equipo" maxLength={30} autoComplete="off" />
    {sug.length > 0 && <div className="sc-sugs">{sug.map((t) => <span key={t.id} className={'sc-sug' + (t.id === own ? ' own' : '')}><button type="button" onClick={() => onChange(t.name)}>{t.name}</button>{t.id !== own && <button type="button" className="x" aria-label={'Ocultar ' + t.name} onClick={() => setHidden(hidden.concat([key(t.name)]))}>×</button>}</span>)}</div>}
  </div>;
}
function FixtureEditor({ model, fx, defComp, onClose }) {
  const own = ownTeamId(model);
  const [f, setF] = useState(fx || { competitionId: defComp || '', round: '', homeId: '', awayId: '', date: null, homeGoals: '', awayGoals: '', pen: '' });
  const [hn, setHn] = useState(fx ? teamName(model, fx.homeId, '') : (own ? teamName(model, own, '') : ''));
  const [an, setAn] = useState(fx ? teamName(model, fx.awayId, '') : '');
  const [confirm, confirmEl] = useConfirm(); const c = model.competitions.find((x) => x.id === f.competitionId);
  const teams = c && c.teamIds && c.teamIds.length ? model.teams.filter((t) => c.teamIds.includes(t.id)) : model.teams;
  // busca el equipo por nombre (sin distinguir mayúsculas) o lo crea; si la competición tiene lista de equipos, lo añade
  async function resolve(name, comp) {
    const dup = model.teams.find((t) => t.name.trim().toLowerCase() === name.toLowerCase());
    const t = dup || { id: db.uid('t'), name, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() };
    if (!dup) await db.put('teams', t);
    if (comp && comp.teamIds && comp.teamIds.length && !comp.teamIds.includes(t.id)) { comp = { ...comp, teamIds: comp.teamIds.concat([t.id]), updatedAt: Date.now() }; await db.put('competitions', comp); }
    return [t, comp];
  }
  async function save() {
    const h = hn.trim(), a = an.trim();
    if (!f.competitionId || !h || !a) { toast('Elige la competición y escribe los dos equipos'); return; }
    if (h.toLowerCase() === a.toLowerCase()) { toast('Los dos equipos deben ser distintos'); return; }
    let comp = c; let th, ta; [th, comp] = await resolve(h, comp); [ta, comp] = await resolve(a, comp);
    await db.put('fixtures', { ...(fx || { id: db.uid('f'), createdAt: Date.now() }), competitionId: f.competitionId, round: f.round, homeId: th.id, awayId: ta.id, date: f.date, homeGoals: f.homeGoals === '' || f.homeGoals == null ? null : +f.homeGoals, awayGoals: f.awayGoals === '' || f.awayGoals == null ? null : +f.awayGoals, pen: f.pen || '', updatedAt: Date.now() }); onClose();
  }
  async function remove() { if (model.matches.some((m) => m.fixtureId === fx.id)) { toast('Tiene una repetición vinculada'); return; } if (await confirm('¿Eliminar esta jornada?', 'Eliminar')) { await db.del('fixtures', fx.id); onClose(); } }
  return <Sheet title={fx ? 'Editar jornada' : 'Programar jornada'} onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={save}>Guardar</button></>}><div className="sc-form sc-fixform">
    <div className="sc-grid2">
      <Select label="Competición" value={f.competitionId} onChange={(v) => setF({ ...f, competitionId: v })} placeholder="Elegir…" options={model.competitions.map((x) => [x.id, x.name])} />
      <Input label="Jornada / ronda" value={f.round} onChange={(v) => setF({ ...f, round: v })} placeholder="Ej. 3" />
    </div>
    <div className="sc-vsbox">
      <TeamPick label="Local" value={hn} onChange={setHn} teams={teams} own={own} />
      <TeamPick label="Visitante" value={an} onChange={setAn} teams={teams} own={own} />
    </div>
    <Input label="Fecha" type="date" value={f.date ? toInputDate(f.date) : ''} onChange={(v) => setF({ ...f, date: v ? new Date(v + 'T12:00:00').getTime() : null })} />
    <div className="sc-grid2"><Input label="Goles local (opcional)" type="number" min="0" value={f.homeGoals == null ? '' : f.homeGoals} onChange={(v) => setF({ ...f, homeGoals: v })} /><Input label="Goles visitante" type="number" min="0" value={f.awayGoals == null ? '' : f.awayGoals} onChange={(v) => setF({ ...f, awayGoals: v })} /></div>
    {f.homeGoals !== '' && f.homeGoals != null && String(f.homeGoals) === String(f.awayGoals) && <div className="sc-field"><span>Si es eliminatoria y empataron</span><Seg value={f.pen || ''} onChange={(v) => setF({ ...f, pen: v })} options={[['', 'Sin definir'], ['H', 'Pasa el local'], ['A', 'Pasa el visitante']]} /></div>}
    <p className="sc-note">Si más tarde vinculas una repetición a esta jornada, el resultado saldrá de la repetición y este se ignorará.</p>
    {fx && <button className="sc-btn small danger" onClick={remove}>Eliminar jornada</button>}</div>{confirmEl}</Sheet>;
}

function H2H({ model }) {
  // Amistosos: siempre «mi equipo» contra un rival cuyo nombre escribes tú; la repetición que elijas se guarda aquí.
  const own = ownTeamId(model);
  const [st, setSt] = useLocal('sc.friendlies', { opp: '', side: 'R' });
  const [pick, setPick] = useState('');
  const oppName = (st.opp || '').trim();
  const oppTeam = model.teams.find((t) => t.id !== own && t.name.trim().toLowerCase() === oppName.toLowerCase());
  const mine = (m) => (m.redTeamId === own ? 0 : 1);
  const all = model.matches.filter((m) => m.rec.friendly);
  const list = all.filter((m) => !oppName || (oppTeam && (m.redTeamId === oppTeam.id || m.blueTeamId === oppTeam.id))).sort((x, y) => y.date - x.date);
  const cand = model.matches.filter((m) => !m.rec.friendly).sort((x, y) => y.date - x.date);
  const W = list.filter((m) => m.score[mine(m)] > m.score[1 - mine(m)]).length, L = list.filter((m) => m.score[mine(m)] < m.score[1 - mine(m)]).length, D = list.length - W - L;
  const gf = list.reduce((a, m) => a + m.score[mine(m)], 0), ga = list.reduce((a, m) => a + m.score[1 - mine(m)], 0);
  async function add() {
    if (!oppName) { toast('Escribe el nombre del otro equipo'); return; }
    const m = model.matchById.get(pick); if (!m) { toast('Elige una repetición'); return; }
    let opp = oppTeam;
    if (!opp) { opp = { id: db.uid('t'), name: oppName, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; await db.put('teams', opp); }
    const red = st.side === 'R';
    await db.put('matches', { ...m.rec, friendly: true, redTeamId: red ? own : opp.id, blueTeamId: red ? opp.id : own, teamAuto: false });
    setPick(''); toast('Añadida a Amistosos');
  }
  async function remove(m) { await db.put('matches', { ...m.rec, friendly: false }); toast('Quitada de Amistosos'); }
  if (!own) return <Card title="Amistosos"><Empty>Primero elige un equipo en la barra «Analizando» del Panel. Los amistosos se juegan con él.</Empty></Card>;
  return <>
    <Card title="Amistosos" right={<span className="sc-sub">{list.length} {list.length === 1 ? 'partido' : 'partidos'}</span>}>
      <div className="sc-grid2 sc-fr">
        <label className="sc-field"><span>Equipo analizado</span><input value={teamName(model, own)} readOnly /></label>
        <label className="sc-field"><span>Otro equipo</span><input list="sc-opp" value={st.opp || ''} placeholder="Nombre del rival" onChange={(e) => setSt({ ...st, opp: e.target.value })} /></label>
        <datalist id="sc-opp">{model.teams.filter((t) => t.id !== own).map((t) => <option key={t.id} value={t.name} />)}</datalist>
      </div>
      <Select className="sc-pickrec" label="Repetición que se guarda aquí" value={pick} onChange={setPick} placeholder="Elegir partido…" options={cand.map((m) => [m.id, fmtDate(m.date) + ' · ' + m.rec.name + ' · ' + m.score[0] + '-' + m.score[1]])} />
      <div className="sc-sidebox"><span className="sc-lbl">Color de {teamName(model, own)}</span><Seg value={st.side} onChange={(v) => setSt({ ...st, side: v })} options={[['R', 'Rojo'], ['B', 'Azul']]} /></div>
      <div className="sc-row end"><button className="sc-btn" disabled={!pick || !oppName} onClick={add}>Añadir a Amistosos</button></div>
    </Card>
    {list.length > 0 && <Card title={oppName ? 'Contra ' + oppName : 'Todos los amistosos'}>
      <div className="sc-kpis small"><div className="sc-kpi good"><b>{W}</b><span>Victorias</span></div><div className="sc-kpi draw"><b>{D}</b><span>Empates</span></div><div className="sc-kpi bad"><b>{L}</b><span>Derrotas</span></div><div className="sc-kpi"><b>{gf}–{ga}</b><span>Goles</span></div></div>
      <ul className="sc-list">{list.map((m) => { const o = m.score[mine(m)] - m.score[1 - mine(m)]; const oppId = mine(m) === 0 ? m.blueTeamId : m.redTeamId; return <li key={m.id}><span className={'sc-res ' + (o > 0 ? 'W' : o < 0 ? 'L' : 'D')}>{o > 0 ? 'V' : o < 0 ? 'D' : 'E'}</span><div className="mid"><b>{teamName(model, own)} {m.score[mine(m)]} – {m.score[1 - mine(m)]} {teamName(model, oppId, 'Rival')}</b><small>{fmtDate(m.date)} · {m.rec.name}</small></div><button className="sc-btn small ghost" onClick={() => remove(m)}>Quitar</button></li>; })}</ul>
    </Card>}
    {!list.length && <Card><Empty small>{all.length ? 'No hay amistosos contra ese equipo.' : 'Escribe el nombre del rival, elige una repetición y añádela.'}</Empty></Card>}
  </>;
}

function SimpleEditor({ title, item, onClose, store, prefix, fields, usedBy }) {
  const [f, setF] = useState(item ? { ...item } : {}); const [confirm, confirmEl] = useConfirm();
  const toV = (k, t) => (t === 'date' ? (f[k] ? toInputDate(f[k]) : '') : f[k] || '');
  async function save() { if (!(f.name || '').trim()) { toast('Escribe un nombre'); return; } await db.put(store, { ...(item || { id: db.uid(prefix), createdAt: Date.now() }), ...f, name: f.name.trim(), updatedAt: Date.now() }); onClose(); }
  async function remove() { if (usedBy(item.id)) { toast('Está en uso: no se puede eliminar'); return; } if (await confirm('¿Eliminar «' + item.name + '»?', 'Eliminar')) { await db.del(store, item.id); onClose(); } }
  return <Sheet title={(item ? 'Editar ' : 'Nueva ') + title.toLowerCase()} onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={save}>Guardar</button></>}><div className="sc-form">{fields.map(([k, l, t]) => <Input key={k} label={l} type={t} value={toV(k, t)} onChange={(v) => setF({ ...f, [k]: t === 'date' ? (v ? new Date(v + 'T12:00:00').getTime() : null) : v })} />)}{item && <button className="sc-btn small danger" onClick={remove}>Eliminar</button>}</div>{confirmEl}</Sheet>;
}
