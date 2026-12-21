import React, { useMemo, useState } from 'react';
import * as db from './db';
import { Card, Empty, Seg, Select, Input, Prov, Fold, Sheet, useConfirm, toast, saveFile, askExport, slug, stamp, SortTable } from './ui';
import { NetworkGraph, StackBar } from './charts';
import { toInputDate, passNetwork, getRating, ownTeamId, teamName, fmtPct, fmtNum, fmtDate, fmtDur, isRival } from './model';
import { suggestTeams, mergeMatches, undoMerge, ANA_VER } from './ingest';
import { matchXg, mmss } from './insights';
import MergeSheet from './Merge';
import { buildMatchReport } from './report';
import { loadCrest } from './brand';
import { shareMatchCard, shotsUnavailable } from './shareCard';
import HighlightsPanel from './HighlightsPanel';

export default function Matches({ model, view, nav, params, openReplay }) {
  const sel = params && params.matchId && model.matchById.get(params.matchId);
  const [q, setQ] = useState(''); const [showEx, setShowEx] = useState(false); const [confirm, confirmEl] = useConfirm();
  const [menu, setMenu] = useState(false); const [merging, setMerging] = useState(null); const [selMode, setSelMode] = useState(false); const [chk, setChk] = useState(() => new Set());
  if (sel) return <Detail model={model} m={sel} nav={nav} openReplay={openReplay} />;
  // Borrar: van a la papelera (con sus calificaciones) y se pueden restaurar con «Deshacer» o desde Más > Papelera.
  const trashMatches = async (ms) => {
    if (!ms.length) return;
    if (!(await confirm(ms.length === 1 ? 'Se borrarán las estadísticas guardadas de «' + ms[0].rec.name + '» (calificaciones incluidas). La repetición seguirá en el historial. Podrás restaurarlo desde la papelera.' : '¿Borrar las estadísticas de ' + ms.length + ' partidos? La repetición seguirá en el historial y podrás restaurarlos desde la papelera.', 'Borrar'))) return;
    const entries = [];
    for (const m of ms) { const rts = model.ratings.filter((r) => r.matchId === m.id); entries.push(await db.toTrash('match', m.rec, { ratings: rts })); await db.delMany('ratings', rts.map((r) => r.id)); await db.del('matches', m.id); }
    setChk(new Set());
    toast(ms.length === 1 ? 'Partido borrado' : ms.length + ' partidos borrados', { label: 'Deshacer', fn: async () => { for (const e of entries) await db.restoreTrash(e); toast('Restaurado'); } });
  };
  const setEx = async (ms, ex) => {
    if (!ms.length) return; const prev = ms.map((m) => m.rec);
    await db.putMany('matches', ms.map((m) => ({ ...m.rec, excluded: ex }))); setChk(new Set());
    toast(ex ? ms.length + ' excluido(s): ya no cuentan' : ms.length + ' incluido(s) de nuevo', { label: 'Deshacer', fn: () => db.putMany('matches', prev) });
  };
  const list = (showEx ? view.matches.concat(model.excluded).sort((a, b) => b.date - a.date) : view.matches).filter((m) => !q || (m.rec.name + ' ' + teamName(model, m.redTeamId, '') + ' ' + teamName(model, m.blueTeamId, '')).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="sc-view"><Card title="Partidos analizados" right={<span className="sc-sub">{view.matches.length} cuentan{model.excluded.length ? ' · ' + model.excluded.length + ' excluidos' : ''}</span>}>
      <div className="sc-searchrow"><input className="sc-search" placeholder="Buscar partido o equipo…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="sc-menuwrap"><button className="sc-dots" aria-label="Más opciones" onClick={() => setMenu(!menu)}>⋮</button>
          {menu && <><div className="sc-menuback" onClick={() => setMenu(false)} /><div className="sc-menu"><button onClick={() => { setMenu(false); setSelMode(true); setChk(new Set()); }}>Seleccionar partidos</button>{model.excluded.length > 0 && <button onClick={() => { setMenu(false); setShowEx(!showEx); }}>{showEx ? 'Ocultar excluidos' : 'Mostrar excluidos (' + model.excluded.length + ')'}</button>}</div></>}</div></div>
      {selMode && <div className="sc-selbar">
        <button className="sc-btn small" onClick={() => { setSelMode(false); setChk(new Set()); }}>Listo</button>
        <><button className="sc-btn small ghost" onClick={() => setChk(new Set(list.map((m) => m.id)))}>Todos</button><button className="sc-btn small ghost" onClick={() => setChk(new Set())}>Ninguno</button>
          <button className="sc-btn small" disabled={!chk.size} onClick={() => { const ids = new Set(); list.filter((m) => chk.has(m.id)).forEach((m) => (m.rec.mergedFrom && m.rec.mergedFrom.length ? m.rec.mergedFrom : [m.rec.replayId]).forEach((i) => ids.add(i))); try { window.dispatchEvent(new CustomEvent('fenix-reanalyze', { detail: { ids: Array.from(ids) } })); } catch (e) { /* nada */ } }}>Actualizar análisis</button>
          {(() => { const picked = list.filter((m) => chk.has(m.id)); const allEx = picked.length > 0 && picked.every((m) => m.excluded); return <><button className="sc-btn small ghost" disabled={!picked.length} onClick={() => setEx(picked, !allEx)}>{allEx ? 'Incluir' : 'Excluir'} ({picked.length})</button><button className="sc-btn small" disabled={picked.length < 2 || picked.some((m) => m.excluded)} onClick={() => setMerging(picked)}>Unir ({picked.length})</button><button className="sc-btn small danger" disabled={!picked.length} onClick={() => trashMatches(picked)}>Borrar ({picked.length})</button></>; })()}</>
      </div>}
      {model.matches.length > 0 && (() => { const ok = model.matches.filter((m) => (m.rec.anaVer || 0) >= ANA_VER).length; return <p className="sc-note" style={{ margin: '4px 2px' }}>{ok === model.matches.length ? '✓ Análisis al día en todos los partidos (' + ok + ')' : 'Análisis al día: ' + ok + ' de ' + model.matches.length + ' partidos. Los demás se actualizan al abrir la app.'}</p>; })()}
      {!list.length ? <Empty>{model.matches.length ? 'Ningún partido coincide con los filtros.' : 'Aún no hay partidos. Abre una repetición desde el historial y, cuando termine de analizarse, aparecerá aquí con todas sus estadísticas.'}</Empty> : (
        <ul className="sc-list">{list.map((m) => <li key={m.id} className={m.excluded ? 'off' : ''} style={m.excluded ? { opacity: 0.55 } : undefined} onClick={() => (selMode ? setChk((c) => { const n = new Set(c); n.has(m.id) ? n.delete(m.id) : n.add(m.id); return n; }) : nav('matches', { matchId: m.id }))}>
          {selMode && <span className={'sc-check' + (chk.has(m.id) ? ' on' : '')}>{chk.has(m.id) ? '✓' : ''}</span>}
          <div className="sc-score"><i className="r" />{m.score[0]}<em>–</em>{m.score[1]}<i className="b" /></div>
          <div className="mid"><b>{teamName(model, m.redTeamId, 'Rojo')} vs {teamName(model, m.blueTeamId, 'Azul')}</b><small>{m.rec.name} · {fmtDate(m.date)} · {fmtDur(m.ticks)}{m.rec.parts.length > 1 ? ' · ' + m.rec.parts.length + ' tramos' : ''}{m.excluded ? ' · EXCLUIDO' : ''}{(m.rec.anaVer || 0) >= ANA_VER ? <span style={{ color: '#3ecf6e' }}> · ✓ análisis al día</span> : <span style={{ color: '#f5a524' }}> · por actualizar</span>}</small></div>
          {!selMode && <span className="chev" style={{ color: 'var(--sc-mute)', fontSize: 20 }}>›</span>}</li>)}</ul>)}
      {confirmEl}
      {merging && <MergeSheet items={merging} onClose={() => setMerging(null)} onDone={async (recs, swaps, name) => {
        setMerging(null); const originals = recs.slice(); const rec = await mergeMatches(recs, swaps, name); setChk(new Set()); setSelMode(false);
        if (rec) toast('Partidos unidos', { label: 'Deshacer', fn: async () => { await undoMerge(rec, originals); toast('Unión deshecha'); } });
      }} />}
    </Card></div>
  );
}

function Detail({ model, m, nav, openReplay }) {
  const { rec, an } = m; const [ren, setRen] = useState(null); const [side, setSide] = useState('both'); const [pid, setPid] = useState(''); const [confirm, confirmEl] = useConfirm();
  const rn = teamName(model, m.redTeamId, 'Rojo'), bn = teamName(model, m.blueTeamId, 'Azul');
  const upd = async (patch) => { await db.put('matches', { ...rec, ...patch }); };
  const comps = model.competitions.filter((c) => !rec.seasonId || !c.seasonId || c.seasonId === rec.seasonId);
  const fixtures = model.fixtures.filter((f) => (!rec.competitionId || f.competitionId === rec.competitionId));
  const R = an.teams.R, B = an.teams.B;
  const xg = useMemo(() => matchXg(m), [m]);
  const rows = an.players.filter((p) => (p.team === 'R' || p.team === 'B') && (side === 'both' || p.team === side) && (!pid || (model.idx.get(p.nick.trim().toLowerCase()) || {}).id === pid));
  const net = useMemo(() => passNetwork(model, [m], side === 'both' ? '' : side === 'R' ? m.redTeamId || '__none' : m.blueTeamId || '__none'), [model, m, side]);
  const cmpRows = [...(xg ? [['xG estimado', +xg.R.toFixed(2), +xg.B.toFixed(2), 'calc']] : []), ['Posesión', R.possession, B.possession, 'auto', fmtPct], ['Goles', R.goals, B.goals, 'auto'], ['Tiros a puerta', shotsUnavailable(an) ? null : R.shotsOT, shotsUnavailable(an) ? null : B.shotsOT, 'auto'], ['Conversión', R.conversion, B.conversion, 'calc', fmtPct], ['Toques', R.kicks, B.kicks, 'auto'], ['Pases completados', R.passesCompleted, B.passesCompleted, 'calc'], ['Pases fallidos', R.passesFailed, B.passesFailed, 'calc'], ['Precisión de pases', R.passAccuracy, B.passAccuracy, 'calc', fmtPct], ['Pérdidas', R.turnovers, B.turnovers, 'calc'], ['Recuperaciones', R.recoveries, B.recoveries, 'calc'], ['Intercepciones', R.interceptions, B.interceptions, 'calc'], ['Bloqueos', R.blocks, B.blocks, 'calc'], ['Pases clave', R.keyPasses, B.keyPasses, 'calc'], ['Tiros a puerta evitados', R.savesImplied, B.savesImplied, 'calc'], ['Tercios (def·med·ata)', R.thirds.join(' · '), B.thirds.join(' · '), 'auto']];
  const dateStr = rec.date ? toInputDate(rec.date) : '';
  async function pdf() { if (!(await askExport('¿Sacar el informe en PDF de este partido? Se descargará en tu dispositivo.', 'Sí, sacar PDF'))) return; try { await loadCrest(); const b = buildMatchReport(model, m.id); await saveFile('Partido-' + slug(rn + '-' + bn) + '-' + stamp() + '.pdf', 'application/pdf', b); } catch (e) { toast('No se pudo crear el informe'); } }
  async function remove() { if (await confirm('Se borrarán las estadísticas guardadas de este partido (calificaciones incluidas). La repetición seguirá en el historial. Podrás restaurarlo desde Más > Papelera.', 'Borrar estadísticas')) { const rts = model.ratings.filter((r) => r.matchId === m.id); const e = await db.toTrash('match', rec, { ratings: rts }); await db.delMany('ratings', rts.map((r) => r.id)); await db.del('matches', m.id); nav('matches', {}); toast('Partido borrado', { label: 'Deshacer', fn: async () => { await db.restoreTrash(e); toast('Restaurado'); } }); } }
  async function saveNames(r, b) {
    const get = async (name, cur) => {
      const n = name.trim(); if (!n) return cur || null;
      if (cur && teamName(model, cur, '').toLowerCase() === n.toLowerCase()) return cur;
      const dup = model.teams.find((t) => t.name.trim().toLowerCase() === n.toLowerCase()); if (dup) return dup.id;
      const t = { id: db.uid('t'), name: n, color: '#3A78B5', own: false, createdAt: Date.now(), updatedAt: Date.now() }; await db.put('teams', t); return t.id;
    };
    const red = await get(r, rec.redTeamId), blue = await get(b, rec.blueTeamId);
    if (red && red === blue) { toast('Los dos equipos deben ser distintos'); return false; }
    await upd({ redTeamId: red, blueTeamId: blue, teamAuto: false }); toast('Equipos actualizados'); return true;
  }
  function suggest() { const s = suggestTeams(rec.parts[rec.partIdx], model.players); if (!s.R && !s.B) { toast('No hay suficientes jugadores con equipo para sugerir'); return; } upd({ redTeamId: s.R, blueTeamId: s.B, teamAuto: true }); toast('Equipos asignados según las plantillas'); }
  return (
    <div className="sc-view">
      <button className="sc-link back" onClick={() => nav('matches', {})}>‹ Partidos</button>
      <Card className="sc-mhead"><button className="sc-pencil" aria-label="Cambiar nombre de los equipos" onClick={() => setRen([rn, bn])}>✎</button>{ren && <RenameTeams model={model} names={ren} onClose={() => setRen(null)} onSave={saveNames} />}<div className="sc-bigscore"><div className="t r">{rn}</div><div className="s">{m.score[0]} <em>–</em> {m.score[1]}</div><div className="t b">{bn}</div></div>
        <small>{rec.name} · {fmtDate(m.date)} · {fmtDur(m.ticks)}{an.stadium ? ' · ' + an.stadium : ''}</small>
        {m.mvp && <p className="sc-note"><b>★ MVP del partido:</b> {m.mvp.nick} ({fmtNum(m.mvp.rating, 1)})</p>}
        {rec.mergedFrom && <p className="sc-note">Partido unido de {rec.mergedFrom.length} repeticiones, vistas seguidas. <button className="sc-link" onClick={async () => { await undoMerge(rec, model.matches.concat(model.excluded).map((x) => x.rec)); nav('matches', {}); toast('Unión deshecha'); }}>Separarlas</button></p>}
        {rec.excluded && rec.mergedInto && <p className="sc-note">Forma parte de un partido unido; por eso no cuenta por separado.</p>}
        {rec.excluded && !rec.mergedInto && <p className="sc-note warn">Este partido está EXCLUIDO: no cuenta en el panel, jugadores, red de pases ni informes.</p>}
        <div className="sc-row wrap"><button className="sc-btn small" onClick={() => openReplay(rec.replayId, rec.replayIds)}>▶ Ver {rec.replayIds && rec.replayIds.length > 1 ? 'las ' + rec.replayIds.length + ' repeticiones seguidas' : 'repetición'}</button><button className="sc-btn small ghost" onClick={pdf}>Informe PDF</button><button className="sc-btn small ghost" onClick={() => shareMatchCard(model, m.id)}>Compartir imagen</button><button className="sc-btn small ghost" onClick={() => nav('scouting', { matchId: m.id })}>Evaluar jugadores</button></div>
        {shotsUnavailable(an) && <p className="sc-note">Tiros a puerta: no se pudieron detectar en este partido (suele pasar con mapas personalizados). No significa que haya habido cero tiros.</p>}
        {(an.consistency.scoreMatchesGoals === false || an.consistency.passesMatch === false || an.consistency.kicksMatch === false) && <p className="sc-note warn">Aviso de coherencia: {an.consistency.scoreMatchesGoals === false ? 'el marcador no coincide con la lista de goles. ' : ''}{an.consistency.passesMatch === false ? 'pases reconstruidos ' + an.consistency.passesDerived + ' vs motor ' + an.consistency.passesEngine + '. ' : ''}{an.consistency.kicksMatch === false ? 'toques no coinciden con el contador del motor.' : ''}</p>}
        {(an.teams.R.formation || an.teams.B.formation) && <p className="sc-note"><b>Formaciones</b> (deducidas de dónde tocó el balón cada jugador): {rn}: {an.teams.R.formation ? an.teams.R.formation.text : '—'} · {bn}: {an.teams.B.formation ? an.teams.B.formation.text : '—'}</p>}
        {an.spaceMode && <p className="sc-note">Partida en modo especial: los pases se reconstruyen de la secuencia de toques.</p>}
      </Card>
      <MatchRanking model={model} m={m} nav={nav} />
      <Fold title="Editar datos del partido">
      <Card title="Datos del partido" right={<span className="sc-sub">manual <Prov k="manual" /></span>}>
        <div className="sc-grid2">
          <Input label="Nombre" value={rec.name} onChange={(v) => upd({ name: v })} />
          <Input label="Fecha" type="date" value={dateStr} onChange={(v) => v && upd({ date: new Date(v + 'T12:00:00').getTime() })} />
          <Select label="Equipo rojo" value={rec.redTeamId || ''} onChange={(v) => upd({ redTeamId: v || null, teamAuto: false })} placeholder="Sin asignar" options={model.teams.map((t) => [t.id, t.name])} />
          <Select label="Equipo azul" value={rec.blueTeamId || ''} onChange={(v) => upd({ blueTeamId: v || null, teamAuto: false })} placeholder="Sin asignar" options={model.teams.map((t) => [t.id, t.name])} />
          {(() => { const r = [rec.redTeamId, rec.blueTeamId].map((id) => model.teamById.get(id)).filter((t) => t && isRival(t)); return r.length ? <p className="sc-note" style={{ gridColumn: '1 / -1', margin: 0 }}>Rival: <b>{r.map((t) => t.name).join(' y ')}</b>. Solo es un recordatorio de contra quién jugaron; no se analiza.</p> : null; })()}
          <Select label="Temporada" value={rec.seasonId || ''} onChange={(v) => upd({ seasonId: v || null })} placeholder="Sin temporada" options={model.seasons.map((s) => [s.id, s.name])} />
          <Select label="Competición" value={rec.competitionId || ''} onChange={(v) => upd({ competitionId: v || null })} placeholder="Sin competición" options={comps.map((c) => [c.id, c.name])} />
          <Input label="Jornada / ronda" value={rec.round || ''} onChange={(v) => upd({ round: v })} placeholder="Ej. 3" />
          <Select label="Vincular a jornada programada" value={rec.fixtureId || ''} onChange={(v) => { const f = model.fixtures.find((x) => x.id === v); upd(f ? { fixtureId: f.id, competitionId: f.competitionId, round: String(f.round || ''), redTeamId: f.homeId, blueTeamId: f.awayId, seasonId: (model.competitions.find((c) => c.id === f.competitionId) || {}).seasonId || rec.seasonId, teamAuto: false } : { fixtureId: null }); }} placeholder="Ninguna" options={fixtures.map((f) => [f.id, (f.round ? 'J' + f.round + ' · ' : '') + teamName(model, f.homeId) + ' vs ' + teamName(model, f.awayId)])} />
        </div>
        {rec.teamAuto && <p className="sc-note">Equipos sugeridos automáticamente según las plantillas. Cámbialos si no son correctos.</p>}
        <div className="sc-row wrap"><button className="sc-btn small ghost" onClick={suggest}>Sugerir equipos por plantilla</button>{rec.fixtureId && <small className="sc-sub">Vinculado a la jornada: el resultado sale de la repetición.</small>}</div>
        {rec.parts.length > 1 && <><hr /><p className="sc-note">La repetición contiene {rec.parts.length} tramos. Se usa uno para las estadísticas del partido:</p><Seg value={String(rec.partIdx)} onChange={(v) => upd({ partIdx: +v })} options={rec.parts.map((p, i) => [String(i), 'Tramo ' + (i + 1) + ' · ' + p.scoreRed + '–' + p.scoreBlue + ' · ' + fmtDur(p.ticks)])} /></>}
      </Card>
      </Fold>
      <HighlightsPanel model={model} m={m} rn={rn} bn={bn} openReplay={openReplay} />
      <Card title="Comparativa de equipos"><div className="sc-vs">{cmpRows.map(([l, a, b, pv, fm]) => { const f = fm || ((v) => v); const na = typeof a === 'number' ? a : null, nb = typeof b === 'number' ? b : null; return <div key={l} className="row"><b className={na != null && nb != null && na > nb ? 'win' : ''}>{a == null ? '—' : f(a)}</b><span>{l}<Prov k={pv} /></span><b className={na != null && nb != null && nb > na ? 'win' : ''}>{b == null ? '—' : f(b)}</b></div>; })}</div>
        <div className="sc-legend"><span><i style={{ background: '#B23A48' }} />{rn}</span><span><i style={{ background: '#3A78B5' }} />{bn}</span></div>
        {R.possession != null && <StackBar parts={[{ label: rn, value: Math.round(R.possession * 100), color: '#B23A48' }, { label: bn, value: Math.round(B.possession * 100), color: '#3A78B5' }]} />}</Card>
      <Card title="Jugadores"><div className="sc-filters2"><Seg value={side} onChange={setSide} options={[['both', 'Ambos'], ['R', 'Rojo'], ['B', 'Azul']]} /><Select value={pid} onChange={setPid} placeholder="Todos los jugadores" options={model.rows.filter((r) => r.matchId === m.id && r.playerId).map((r) => [r.playerId, r.nick])} /></div>
        <div className="sc-scrollx"><SortTable className="players" rowKey={(p) => p.pi} rowProps={(p) => { const pl = model.idx.get(p.nick.trim().toLowerCase()); return { className: p.team === 'R' ? 'rr' : 'bb', onClick: () => pl && nav('players', { playerId: pl.id }) }; }} cols={[{ label: 'Jugador', text: true, get: (p) => p.nick, cell: (p) => <span className="nm">{p.nick}</span> }, { label: 'G', get: (p) => p.goals }, { label: 'A', get: (p) => p.assists }, { label: 'Toq', get: (p) => p.kicks }, { label: 'T.pta', get: (p) => p.shotsOT }, { label: 'Pases', get: (p) => p.passesCompleted }, { label: 'Fall', get: (p) => p.passesFailed }, { label: 'Rec', get: (p) => p.recoveries }, { label: 'Int', get: (p) => p.interceptions }, { label: 'Blq', get: (p) => p.blocks }, { label: 'Pérd', get: (p) => p.turnovers }, { label: 'P.cl', get: (p) => p.keyPasses }, { label: 'Of%', get: (p) => p.offParticipation, cell: (p) => fmtPct(p.offParticipation) }, { label: 'Df%', get: (p) => p.defParticipation, cell: (p) => fmtPct(p.defParticipation) }]} rows={rows} /></div>
        <p className="sc-note">G, A, Toq y T.pta (tiros a puerta) <Prov k="auto" /> · el resto <Prov k="calc" /> (ver «Cómo se calcula» en Informes).</p></Card>
      {an.goalsList.length > 0 && <Card title="Goles" right={<span className="sc-sub">con minuto</span>}><ul className="sc-list">{an.goalsList.map((g, i) => { const k = rec.parts[rec.partIdx].kicks[g.ki]; return <li key={i}><span className={'sc-dot ' + (g.f === 'R' ? 'r' : 'b')} /><div className="mid"><b>{an.names[g.s]}{g.own ? ' (en propia)' : ''}</b><small>{k && k[3] != null ? fmtDur(k[3]) + ' · ' : ''}{g.a >= 0 ? 'Asistencia: ' + an.names[g.a] : 'Sin asistencia'}{xg && xg.shots.find((x) => x.ki === g.ki) ? ' · xG ' + fmtNum(xg.shots.find((x) => x.ki === g.ki).xg, 2) : ''}</small></div><span className="big">{g.sc ? g.sc[0] + '–' + g.sc[1] : ''}</span></li>; })}</ul></Card>}
      {net.edges.length > 0 && <Card title="Red de pases" right={<button className="sc-link" onClick={() => nav('network', { matchId: m.id })}>Abrir análisis</button>}><NetworkGraph nodes={net.nodes} edges={net.edges} /></Card>}
      <div className="sc-row end"><button className="sc-btn small ghost" onClick={() => upd({ excluded: !rec.excluded })}>{rec.excluded ? 'Incluir en las estadísticas' : 'Excluir (no cuenta)'}</button><button className="sc-btn small ghost danger" onClick={remove}>Borrar estadísticas de este partido</button></div>
      {confirmEl}
    </div>
  );
}

function RenameTeams({ model, names, onClose, onSave }) {
  const [r, setR] = useState(names[0] === 'Rojo' ? '' : names[0]); const [b, setB] = useState(names[1] === 'Azul' ? '' : names[1]);
  return <Sheet title="Nombre de los equipos" onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" onClick={async () => { if (await onSave(r, b)) onClose(); }}>Guardar</button></>}>
    <div className="sc-form"><Input label="Equipo rojo" value={r} onChange={setR} placeholder="Rojo" maxLength={30} /><Input label="Equipo azul" value={b} onChange={setB} placeholder="Azul" maxLength={30} />
      <p className="sc-note">Solo cambia los equipos de este partido; no se borra nada.</p></div></Sheet>;
}

// Ranking del partido por nota (estilo Spike); solo jugadores de mi equipo, el MVP lleva ★.
function MatchRanking({ model, m, nav }) {
  const ownT = ownTeamId(model);
  const rows = useMemo(() => model.rows.filter((r) => r.matchId === m.id && (!ownT || r.teamId === ownT)).map((r) => { const g = r.playerId ? getRating(model, m.id, r.playerId) : null; const q = g && g.autoFinal.values.overall != null ? g.autoFinal.values.overall : r.quick; return { k: r.playerId || r.nick, nick: r.nick, nota: q == null ? null : q, g: r.goals || 0, a: r.assists || 0, mvp: !!r.isMvp, pid: r.playerId }; }).filter((x) => x.nota != null), [model, m.id, ownT]);
  if (!rows.length) return null;
  const sorted = rows.slice().sort((p, q) => q.nota - p.nota || (q.g + q.a) - (p.g + p.a) || p.nick.localeCompare(q.nick));
  const mx = Math.max.apply(null, sorted.map((x) => x.nota).concat([10]));
  return (
    <Card title="Ranking del partido" right={<span className="sc-sub">nota estilo Spike</span>}>
      <ol className="sc-rank">{sorted.map((x, i) => (
        <li key={x.k} className={(i < 3 ? 'top top' + (i + 1) : '') + (x.pid ? ' go' : '')} onClick={() => x.pid && nav('scouting', { matchId: m.id, playerId: x.pid })}>
          <span className="pos">{i + 1}</span>
          <div className="who"><b>{x.mvp ? '★ ' : ''}{x.nick}</b><small>{x.g} {x.g === 1 ? 'gol' : 'goles'} · {x.a} {x.a === 1 ? 'asist.' : 'asist.'}</small><i className="bar"><u style={{ width: Math.max(4, Math.round((x.nota / mx) * 100)) + '%' }} /></i></div>
          <span className={'nota' + (x.nota >= 9 ? ' hi' : x.nota < 5 ? ' lo' : '')}>{fmtNum(x.nota, 1)}</span>
        </li>))}</ol>
    </Card>
  );
}
