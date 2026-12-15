import React, { useEffect, useMemo, useState } from 'react';
import * as db from './db';
import { Card, Empty, Seg, Select, Input, Sheet, Avatar, Kpi, useConfirm, useLocal, toast } from './ui';
import { PlayerEditor, Verified, atOf } from './Players';
import StandingsImport, { ImportedTable } from './StandingsImport';
import { LeagueMatches, LeagueScorers } from './LeagueExtras';
import Matches from './Matches';
import { tabla, estadisticas, goleadores, todosContraTodos } from './torneo';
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
      <div className="sc-scrollx"><Seg value={tab} onChange={setTab} options={[['matches', 'Partidos'], ['roster', 'Integrantes'], ['seasons', 'Temporadas'], ['comps', 'Ligas/Torneos'], ['fix', 'Jornadas'], ['h2h', 'Amistosos']]} /></div>
      {tab === 'matches' && <Matches model={model} view={view} nav={nav} params={params} openReplay={openReplay} />}
      {tab === 'roster' && <RosterTab model={model} nav={nav} />}
      {tab === 'teams' && <TeamsTab model={model} nav={nav} />}
      {tab === 'seasons' && <SeasonsTab model={model} />}
      {tab === 'comps' && <CompsTab model={model} nav={nav} />}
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
async function makeRound(pairs, compId, round) {
  await db.putMany('fixtures', pairs.map((p) => ({ id: db.uid('f'), competitionId: compId, round: String(round), homeId: p[0], awayId: p[1], date: null, homeGoals: '', awayGoals: '', createdAt: Date.now(), updatedAt: Date.now() })));
}
const pairUp = (ids) => { const out = []; for (let i = 0; i + 1 < ids.length; i += 2) out.push([ids[i], ids[i + 1]]); return out; };
function Bracket({ model, compId }) {
  const fx = model.fixtures.filter((f) => f.competitionId === compId && f.phase !== 'grupos'); const rounds = {}; const comp = model.competitions.find((c) => c.id === compId) || {};
  fx.forEach((f) => { const r = String(f.round || '—'); (rounds[r] = rounds[r] || []).push(f); });
  const keys = Object.keys(rounds).sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || a.localeCompare(b));
  if (!keys.length) { const ids = (comp.teamIds || []).filter((i) => model.teamById.get(i)); return <><Empty small>Programa cruces en «Jornadas» (ronda 1, 2, 3…) o genera la primera ronda con los equipos de la competición.</Empty>{ids.length >= 2 && <button className="sc-btn small" onClick={async () => { await makeRound(pairUp(ids), compId, 1); toast('Ronda 1 creada'); }}>Generar ronda 1 ({Math.floor(ids.length / 2)} cruces)</button>}</>; }
  const lastKey = keys[keys.length - 1]; const lastFx = rounds[lastKey];
  const winners = lastFx.map((f) => { const g = fxGoals(model, f); return g && g[0] !== g[1] ? (g[0] > g[1] ? f.homeId : f.awayId) : null; });
  const byes = keys.length === 1 && comp.byes && comp.byes.length ? comp.byes : []; const nxt = byes.concat(winners); const canNext = winners.every(Boolean) && nxt.length >= 2 && nxt.length % 2 === 0;
  const nextRound = (parseFloat(lastKey) || keys.length) + 1;
  const last = keys[keys.length - 1]; let champ = null; if (rounds[last].length === 1 && !byes.length) { const g = fxGoals(model, rounds[last][0]); if (g && g[0] !== g[1]) champ = g[0] > g[1] ? rounds[last][0].homeId : rounds[last][0].awayId; }
  return (
    <div className="sc-bracket sc-scrollx">
      {keys.map((k, i) => <div className="col" key={k}><h5>{i === keys.length - 1 && keys.length > 1 ? 'Final' : i === keys.length - 2 && keys.length > 2 ? 'Semifinales' : 'Ronda ' + k}</h5>
        {rounds[k].map((f) => { const g = fxGoals(model, f); const hw = g && g[0] > g[1], aw = g && g[1] > g[0]; return <div className="tie" key={f.id}><div className={hw ? 'win' : ''}><span>{teamName(model, f.homeId)}</span><b>{g ? g[0] : '–'}</b></div><div className={aw ? 'win' : ''}><span>{teamName(model, f.awayId)}</span><b>{g ? g[1] : '–'}</b></div></div>; })}
      </div>)}
      {champ && <div className="col"><h5>Campeón</h5><div className="tie champ"><div className="win"><span>🏆 {teamName(model, champ)}</span></div></div></div>}
      {canNext && <div className="col"><h5>Siguiente</h5><button className="sc-btn small" onClick={async () => { await makeRound(pairUp(nxt), compId, nextRound); toast('Ronda ' + nextRound + ' creada con los ganadores'); }}>Avanzar ganadores</button></div>}
    </div>
  );
}

function CompsTab({ model, nav }) {
  const [edit, setEdit] = useState(null); const [openId, setOpenId] = useState(null); const [wiz, setWiz] = useState(false);
  const comp = openId && model.competitions.find((c) => c.id === openId);
  if (comp) return <><TorneoView model={model} comp={comp} nav={nav} onBack={() => setOpenId(null)} onEdit={() => setEdit(comp)} />{edit && <CompEditor model={model} comp={edit.id ? edit : null} onClose={() => { setEdit(null); if (!model.competitions.some((c) => c.id === openId)) setOpenId(null); }} />}</>;
  return <><Card title="Ligas y torneos" right={<button className="sc-btn small" onClick={() => setWiz(true)}>+ Crear torneo</button>}>{!model.competitions.length ? <Empty>Crea un torneo, escribe los equipos y genera el calendario. La tabla, los goleadores y las estadísticas se llenan solos con tus partidos.</Empty> : <ul className="sc-list sc-comps">{model.competitions.map((c) => { const t = tabla(model, c).filter((r) => r.pj > 0)[0]; return (
    <li key={c.id} onClick={() => setOpenId(c.id)}><span className="sc-compico">🏆</span><div className="mid"><b>{c.name}</b><small>{(TYPES.find((x) => x[0] === c.type) || [0, TYPE_LABEL[c.type] || 'Competición'])[1]}{c.seasonId ? ' · ' + ((model.seasons.find((s) => s.id === c.seasonId) || {}).name || '') : ''}{t ? ' · Líder: ' + teamName(model, t.teamId) + ' (' + t.pts + ' pts)' : ''}</small></div><span className="chev">›</span></li>); })}</ul>}</Card>{edit && <CompEditor model={model} comp={edit.id ? edit : null} onClose={() => setEdit(null)} />}{wiz && <NuevoTorneo model={model} onClose={() => setWiz(false)} onCreated={(id) => { setWiz(false); setOpenId(id); }} />}</>;
}
// Pantalla de un torneo: tabla de puntos, goleadores, partidos/jornadas (con calendario automático), datos y ajustes.
function TorneoView({ model, comp, nav, onBack, onEdit }) {
  const [tab, setTab] = useState(comp.format === 'copa' || comp.type === 'copa' ? 'cuadro' : 'tabla'); const isCup = comp.format === 'copa' || comp.type === 'copa'; const groups = comp.groups && comp.groups.length ? comp.groups : null; const [gen, setGen] = useState(false); const [imp, setImp] = useState(null);
  const own = ownTeamId(model); const tb = tabla(model, comp); const gl = goleadores(model, comp); const es = estadisticas(model, comp);
  const tabs = (isCup || groups ? [['cuadro', groups ? 'Eliminatoria' : 'Cuadro']] : []).concat([['tabla', 'Tabla'], ['gol', 'Goleadores'], ['fix', 'Partidos'], ['info', 'Datos']]);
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
    {tab === 'cuadro' && <Card title={groups ? 'Fase final' : 'Cuadro'}>{groups && !model.fixtures.some((f) => f.competitionId === comp.id && f.phase !== 'grupos') && <><Empty small>Cuando termine la fase de grupos, genera los cruces con los mejores de cada grupo.</Empty><button className="sc-btn small" onClick={() => genKO()}>Generar eliminatoria con los clasificados</button></>}<Bracket model={model} compId={comp.id} /></Card>}
    {tab === 'tabla' && <Card title="Tabla de puntos" right={<span className="sc-sub">3 pts victoria · 1 empate</span>}>
      {!tb.length ? <Empty>Añade equipos al torneo (botón «Editar») y registra partidos para ver la tabla.</Empty> : groups ? groups.map((g) => <div key={g.name}><h4 className="sc-grph">Grupo {g.name}</h4><TablaPts rows={tb.filter((r) => g.teamIds.includes(r.teamId))} /></div>) : <TablaPts rows={tb} />}
      <p className="sc-note">Se calcula con los partidos grabados y los resultados escritos a mano de las jornadas de este torneo.</p></Card>}
    {tab === 'gol' && <Card title="Goleadores" right={<span className="sc-sub">partidos con repetición</span>}>{!gl.length ? <Empty>Aún no hay goles: vincula repeticiones a las jornadas del torneo.</Empty> : <ul className="sc-roster">{gl.slice(0, 15).map((x, i) => <li key={x.k}><span className="sc-rk">{i + 1}</span><div className="mid"><b>{x.nick}</b><small>{teamName(model, x.teamId, '')}{x.teamId ? ' · ' : ''}{x.a} {x.a === 1 ? 'asistencia' : 'asistencias'} · {x.pj} {x.pj === 1 ? 'partido' : 'partidos'}</small></div><div className="nt"><b>{x.g}</b><small>{x.g === 1 ? 'gol' : 'goles'}</small></div></li>)}</ul>}</Card>}
    {tab === 'fix' && <>{!isCup && !groups && (comp.teamIds || []).length >= 2 && <button className="sc-btn ghost sc-wide" onClick={() => setGen(true)}>📅 Generar calendario automático</button>}<FixturesTab model={model} nav={nav} fixedComp={comp.id} /></>}
    {tab === 'info' && <>
      <Card title="Estadísticas del torneo">{!es.partidos ? <Empty small>Todavía no hay partidos jugados.</Empty> : <div className="sc-kpis small"><Kpi label="Partidos" value={es.partidos} /><Kpi label="Goles" value={es.goles} /><Kpi label="Goles por partido" value={fmtNum(es.promedio, 1)} /><Kpi label="Empates" value={es.empates} /></div>}
        {es.partidos > 0 && <ul className="sc-facts">{es.ataque && <li><span>Mejor ataque</span><b>{teamName(model, es.ataque.teamId)} · {es.ataque.gf} goles</b></li>}{es.defensa && <li><span>Mejor defensa</span><b>{teamName(model, es.defensa.teamId)} · {es.defensa.gc} en contra</b></li>}{es.goleada && <li><span>Mayor goleada</span><b>{teamName(model, es.goleada.teamId)} {es.goleada.gf} – {es.goleada.ga} {teamName(model, es.goleada.oppId)}</b></li>}</ul>}</Card>
      <Card title="Ajustes del torneo"><div className="sc-row wrap"><button className="sc-btn small" onClick={onEdit}>Editar torneo y equipos</button><button className="sc-btn small ghost" onClick={() => setImp(comp)}>Pegar clasificación oficial</button></div>
        <ImportedTable comp={comp} onChange={async (a) => { if (a === 'edit') setImp(comp); else { const { imported, ...rest } = comp; await db.put('competitions', { ...rest, updatedAt: Date.now() }); } }} />
        <LeagueMatches model={model} comp={comp} /></Card></>}
    {gen && <GenSheet model={model} comp={comp} onClose={() => setGen(false)} />}{imp && <StandingsImport comp={imp} onClose={() => setImp(null)} />}
  </>;
}
// Asistente «Crear torneo»: nombre → formato → equipos → resumen, y genera calendario o cruces automáticamente.
const FORMATOS = [['liga', 'Liga', 'Todos contra todos. Gana quien más puntos junte.'], ['copa', 'Eliminación directa', 'Cruces por rondas hasta la final. Si pierdes, quedas fuera.'], ['grupos', 'Grupos + eliminatoria', 'Grupos todos contra todos y los mejores pasan a una fase final.']];
const pow2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };
function planTorneo(f) {
  const ids = f.teamIds; const out = { fixtures: [], groups: null, byes: [], lines: [], ok: true, err: '' };
  if (f.format === 'liga') {
    if (ids.length < 2) { out.ok = false; out.err = 'Elige al menos 2 equipos'; return out; }
    todosContraTodos(ids, f.vuelta === '1').forEach((rd, i) => rd.forEach((p) => out.fixtures.push({ round: String(i + 1), homeId: p[0], awayId: p[1] })));
    out.lines.push(ids.length + ' equipos · ' + out.fixtures.length + ' partidos en ' + (new Set(out.fixtures.map((x) => x.round))).size + ' jornadas');
  } else if (f.format === 'copa') {
    if (ids.length < 2) { out.ok = false; out.err = 'Elige al menos 2 equipos'; return out; }
    const nb = pow2(ids.length) - ids.length; out.byes = ids.slice(0, nb); const play = ids.slice(nb);
    pairUp(play).forEach((p) => out.fixtures.push({ round: '1', homeId: p[0], awayId: p[1] }));
    out.lines.push(ids.length + ' equipos · primera ronda: ' + out.fixtures.length + (out.fixtures.length === 1 ? ' cruce' : ' cruces'));
    if (nb) out.lines.push(nb + (nb === 1 ? ' equipo pasa' : ' equipos pasan') + ' directo a la segunda ronda (los primeros de tu lista)');
  } else {
    const g = +f.ngroups; if (ids.length < g * 2) { out.ok = false; out.err = 'Necesitas al menos ' + g * 2 + ' equipos para ' + g + ' grupos'; return out; }
    out.groups = Array.from({ length: g }, (_, i) => ({ name: String.fromCharCode(65 + i), teamIds: ids.filter((_, k) => k % g === i) }));
    out.groups.forEach((gr) => todosContraTodos(gr.teamIds, f.vuelta === '1').forEach((rd, i) => rd.forEach((p) => out.fixtures.push({ round: String(i + 1), group: gr.name, phase: 'grupos', homeId: p[0], awayId: p[1] }))));
    out.lines.push(g + ' grupos · ' + out.fixtures.length + ' partidos de grupo'); out.lines.push('Pasan ' + f.qualify + (f.qualify === '1' ? ' por grupo' : ' por grupo') + ' a la fase final');
  }
  return out;
}
function NuevoTorneo({ model, onClose, onCreated }) {
  const own = ownTeamId(model);
  const [step, setStep] = useState(0); const [nt, setNt] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', seasonId: '', format: 'liga', vuelta: '0', ngroups: '2', qualify: '2', teamIds: own ? [own] : [] });
  const set = (p) => setF((x) => ({ ...x, ...p }));
  const plan = useMemo(() => planTorneo(f), [f]);
  const name = (id) => teamName(model, id);
  async function addTeam() {
    const parts = nt.split(',').map((x) => x.trim()).filter(Boolean); if (!parts.length) return; const add = [];
    for (const n of parts) { const dup = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); const t = dup || { id: db.uid('t'), name: n, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; if (!dup) await db.put('teams', t); add.push(t.id); }
    setF((x) => ({ ...x, teamIds: x.teamIds.concat(add.filter((i) => !x.teamIds.includes(i))) })); setNt('');
  }
  const toggle = (id) => set({ teamIds: f.teamIds.includes(id) ? f.teamIds.filter((i) => i !== id) : f.teamIds.concat([id]) });
  const sort = () => { const a = f.teamIds.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } set({ teamIds: a }); };
  const move = (i, d) => { const a = f.teamIds.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ teamIds: a }); };
  function next() {
    if (step === 0 && !f.name.trim()) { toast('Escribe el nombre del torneo'); return; }
    if (step === 2 && !plan.ok) { toast(plan.err); return; }
    setStep(step + 1);
  }
  async function create() {
    if (busy || !plan.ok) return; setBusy(true); const now = Date.now(); const id = db.uid('c');
    await db.put('competitions', { id, name: f.name.trim(), type: f.format === 'liga' ? 'liga' : f.format === 'copa' ? 'copa' : 'torneo', format: f.format, seasonId: f.seasonId || null, teamIds: f.teamIds, groups: plan.groups, qualify: +f.qualify, byes: plan.byes, vuelta: f.vuelta === '1', createdAt: now, updatedAt: now });
    await db.putMany('fixtures', plan.fixtures.map((x) => ({ id: db.uid('f'), competitionId: id, date: null, homeGoals: '', awayGoals: '', createdAt: now, updatedAt: now, ...x })));
    toast('Torneo creado'); onCreated(id);
  }
  const titles = ['Datos del torneo', 'Formato', 'Equipos', 'Resumen'];
  return <Sheet title={'Crear torneo · ' + (step + 1) + '/4'} onClose={onClose} foot={<>{step > 0 ? <button className="sc-btn ghost" onClick={() => setStep(step - 1)}>Atrás</button> : <button className="sc-btn ghost" onClick={onClose}>Cancelar</button>}{step < 3 ? <button className="sc-btn" onClick={next}>Siguiente</button> : <button className="sc-btn" disabled={busy || !plan.ok} onClick={create}>Crear torneo</button>}</>}>
    <div className="sc-form"><div className="sc-steps">{titles.map((t, i) => <span key={t} className={i === step ? 'on' : i < step ? 'done' : ''}>{i + 1}</span>)}</div><h4 className="sc-stept">{titles[step]}</h4>
      {step === 0 && <><Input label="Nombre del torneo" value={f.name} onChange={(v) => set({ name: v })} placeholder="Ej. Copa Fénix" maxLength={40} /><Select label="Temporada (opcional)" value={f.seasonId} onChange={(v) => set({ seasonId: v })} placeholder="Sin temporada" options={model.seasons.map((x) => [x.id, x.name])} /></>}
      {step === 1 && <><div className="sc-fmt">{FORMATOS.map(([k, t, d]) => <button type="button" key={k} className={'sc-fmtopt' + (f.format === k ? ' on' : '')} onClick={() => set({ format: k })}><b>{t}</b><small>{d}</small></button>)}</div>
        {f.format !== 'copa' && <div className="sc-field"><span>Partidos entre cada pareja</span><Seg value={f.vuelta} onChange={(v) => set({ vuelta: v })} options={[['0', 'Solo ida'], ['1', 'Ida y vuelta']]} /></div>}
        {f.format === 'grupos' && <><div className="sc-field"><span>Cantidad de grupos</span><Seg value={f.ngroups} onChange={(v) => set({ ngroups: v })} options={[['2', '2'], ['3', '3'], ['4', '4']]} /></div><div className="sc-field"><span>Clasifican por grupo</span><Seg value={f.qualify} onChange={(v) => set({ qualify: v })} options={[['1', 'El primero'], ['2', 'Los 2 primeros']]} /></div></>}</>}
      {step === 2 && <><div className="sc-field"><span>Toca para elegir equipos ({f.teamIds.length})</span><div className="sc-chips">{model.teams.map((t) => <button type="button" key={t.id} className={'sc-chip' + (f.teamIds.includes(t.id) ? ' on' : '')} onClick={() => toggle(t.id)}>{t.name}</button>)}</div></div>
        <div className="sc-field"><span>Escribe equipos nuevos (separa con comas)</span><div className="sc-addteam"><input placeholder="Ej. Los Titanes, Fénix B" value={nt} maxLength={120} onChange={(e) => setNt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTeam(); }} /><button type="button" className="sc-btn small" onClick={addTeam}>+ Añadir</button></div></div>
        {f.teamIds.length > 1 && <div className="sc-field"><div className="sc-row between"><span>Orden{f.format === 'liga' ? '' : f.format === 'copa' ? ' (cruces 1.º vs 2.º, 3.º vs 4.º…)' : ' (se reparten en los grupos)'}</span><button type="button" className="sc-btn small ghost" onClick={sort}>🎲 Sortear</button></div>
          <ol className="sc-order">{f.teamIds.map((id, i) => <li key={id}><span>{i + 1}</span><b>{name(id)}</b><button type="button" aria-label="Subir" onClick={() => move(i, -1)}>▲</button><button type="button" aria-label="Bajar" onClick={() => move(i, 1)}>▼</button><button type="button" aria-label="Quitar" onClick={() => toggle(id)}>×</button></li>)}</ol></div>}</>}
      {step === 3 && <><Card title={f.name}><ul className="sc-facts"><li><span>Formato</span><b>{(FORMATOS.find((x) => x[0] === f.format) || [])[1]}{f.format !== 'copa' ? (f.vuelta === '1' ? ' · ida y vuelta' : ' · solo ida') : ''}</b></li>{plan.lines.map((l) => <li key={l}><span>{l}</span></li>)}</ul></Card>
        {plan.groups && plan.groups.map((g) => <div key={g.name} className="sc-field"><span>Grupo {g.name}</span><div className="sc-chips">{g.teamIds.map((i) => <span key={i} className="sc-chip on">{name(i)}</span>)}</div></div>)}
        {f.format === 'copa' && plan.fixtures.length > 0 && <div className="sc-field"><span>Primera ronda</span><ul className="sc-facts">{plan.fixtures.map((x, i) => <li key={i}><b>{name(x.homeId)}</b><span>vs</span><b>{name(x.awayId)}</b></li>)}</ul></div>}
        {!plan.ok && <p className="sc-note" style={{ color: 'var(--sc-acc)' }}>{plan.err}. Vuelve a «Equipos».</p>}
        <p className="sc-note">Al crearlo se genera el calendario solo. Después le pones fecha a cada partido o vinculas su repetición; la tabla, los goleadores y las estadísticas se llenan solos.</p></>}
    </div></Sheet>;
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
function CompEditor({ model, comp, onClose }) {
  const [f, setF] = useState(comp || { name: '', type: 'liga', seasonId: '', teamIds: [] });
  const [confirm, confirmEl] = useConfirm();
  const [nt, setNt] = useState('');
  async function addTeam() { const n = nt.trim(); if (!n) return; const dup = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); const t = dup || { id: db.uid('t'), name: n, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; if (!dup) await db.put('teams', t); setF((x) => ({ ...x, teamIds: x.teamIds.includes(t.id) ? x.teamIds : x.teamIds.concat([t.id]) })); setNt(''); }
  const toggle = (id) => setF((x) => ({ ...x, teamIds: x.teamIds.includes(id) ? x.teamIds.filter((t) => t !== id) : [...x.teamIds, id] }));
  async function save() { if (!f.name.trim()) { toast('Escribe un nombre'); return; } await db.put('competitions', { ...(comp || { id: db.uid('c'), createdAt: Date.now() }), name: f.name.trim(), type: f.type, seasonId: f.seasonId || null, teamIds: f.teamIds, updatedAt: Date.now() }); onClose(); }
  async function remove() { if (model.matches.some((m) => m.competitionId === comp.id) || model.fixtures.some((x) => x.competitionId === comp.id)) { toast('Tiene partidos o jornadas: no se puede eliminar'); return; } if (await confirm('¿Eliminar «' + comp.name + '»?', 'Eliminar')) { await db.del('competitions', comp.id); onClose(); } }
  return <Sheet title={comp ? 'Editar torneo' : 'Crear torneo'} onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={save}>Guardar</button></>}><div className="sc-form"><Input label="Nombre" value={f.name} onChange={(v) => setF({ ...f, name: v })} /><Select label="Tipo" value={f.type} onChange={(v) => setF({ ...f, type: v })} options={TYPES} /><Select label="Temporada" value={f.seasonId || ''} onChange={(v) => setF({ ...f, seasonId: v })} placeholder="Sin temporada" options={model.seasons.map((s) => [s.id, s.name])} />
    <div className="sc-field"><span>Equipos participantes (toca para quitar o poner)</span><div className="sc-chips">{model.teams.map((t) => <button key={t.id} className={'sc-chip' + (f.teamIds.includes(t.id) ? ' on' : '')} onClick={() => toggle(t.id)}>{t.name}</button>)}{!model.teams.length && <small>Aún no hay equipos: escribe uno abajo.</small>}</div>
      <div className="sc-addteam"><input placeholder="Añadir equipo escribiendo su nombre" value={nt} maxLength={30} onChange={(e) => setNt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTeam(); }} /><button type="button" className="sc-btn small" onClick={addTeam}>+ Añadir</button></div></div>
    {comp && <button className="sc-btn small danger" onClick={remove}>Eliminar competición</button>}</div>{confirmEl}</Sheet>;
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
  const [f, setF] = useState(fx || { competitionId: defComp || '', round: '', homeId: '', awayId: '', date: null, homeGoals: '', awayGoals: '' });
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
    await db.put('fixtures', { ...(fx || { id: db.uid('f'), createdAt: Date.now() }), competitionId: f.competitionId, round: f.round, homeId: th.id, awayId: ta.id, date: f.date, homeGoals: f.homeGoals === '' || f.homeGoals == null ? null : +f.homeGoals, awayGoals: f.awayGoals === '' || f.awayGoals == null ? null : +f.awayGoals, updatedAt: Date.now() }); onClose();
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
