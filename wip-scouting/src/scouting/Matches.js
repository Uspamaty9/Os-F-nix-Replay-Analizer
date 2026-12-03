import React, { useMemo, useRef, useState } from 'react';
import * as db from './db';
import { Card, Kpi, Empty, Avatar, Seg, Select, Input, Prov, Fold, useConfirm, toast, saveFile, askExport, slug, stamp } from './ui';
import { NetworkGraph, StackBar } from './charts';
import { ownTeamId, toInputDate, passNetwork, teamName, fmtPct, fmtNum, fmtDate, fmtDur } from './model';
import { suggestTeams, mergeMatches, undoMerge } from './ingest';
import { matchXg, mmss } from './insights';
import MergeSheet from './Merge';
import { buildMatchReport } from './report';
import { pickClips, clipsSeconds } from './highlights';
import { startHighlights } from './hlRunner';

export default function Matches({ model, view, nav, params, openReplay }) {
  const sel = params && params.matchId && model.matchById.get(params.matchId);
  const [q, setQ] = useState(''); const [showEx, setShowEx] = useState(false); const [confirm, confirmEl] = useConfirm();
  const [merging, setMerging] = useState(null); const [selMode, setSelMode] = useState(false); const [chk, setChk] = useState(() => new Set());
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
      <input className="sc-search" placeholder="Buscar partido o equipo…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="sc-selbar">
        <button className={'sc-btn small' + (selMode ? '' : ' ghost')} onClick={() => { setSelMode(!selMode); setChk(new Set()); }}>{selMode ? 'Listo' : 'Seleccionar'}</button>
        {model.excluded.length > 0 && <button className={'sc-btn small' + (showEx ? '' : ' ghost')} onClick={() => setShowEx(!showEx)}>{showEx ? 'Ocultar excluidos' : 'Mostrar excluidos (' + model.excluded.length + ')'}</button>}
        {selMode && <><button className="sc-btn small ghost" onClick={() => setChk(new Set(list.map((m) => m.id)))}>Todos</button><button className="sc-btn small ghost" onClick={() => setChk(new Set())}>Ninguno</button>
          {(() => { const picked = list.filter((m) => chk.has(m.id)); const allEx = picked.length > 0 && picked.every((m) => m.excluded); return <><button className="sc-btn small ghost" disabled={!picked.length} onClick={() => setEx(picked, !allEx)}>{allEx ? 'Incluir' : 'Excluir'} ({picked.length})</button><button className="sc-btn small" disabled={picked.length < 2 || picked.some((m) => m.excluded)} onClick={() => setMerging(picked)}>Unir ({picked.length})</button><button className="sc-btn small danger" disabled={!picked.length} onClick={() => trashMatches(picked)}>Borrar ({picked.length})</button></>; })()}</>}
      </div>
      {!list.length ? <Empty>{model.matches.length ? 'Ningún partido coincide con los filtros.' : 'Aún no hay partidos. Abre una repetición desde el historial y, cuando termine de analizarse, aparecerá aquí con todas sus estadísticas.'}</Empty> : (
        <ul className="sc-list">{list.map((m) => <li key={m.id} className={m.excluded ? 'off' : ''} style={m.excluded ? { opacity: 0.55 } : undefined} onClick={() => (selMode ? setChk((c) => { const n = new Set(c); n.has(m.id) ? n.delete(m.id) : n.add(m.id); return n; }) : nav('matches', { matchId: m.id }))}>
          {selMode && <span className={'sc-check' + (chk.has(m.id) ? ' on' : '')}>{chk.has(m.id) ? '✓' : ''}</span>}
          <div className="sc-score"><i className="r" />{m.score[0]}<em>–</em>{m.score[1]}<i className="b" /></div>
          <div className="mid"><b>{teamName(model, m.redTeamId, 'Rojo')} vs {teamName(model, m.blueTeamId, 'Azul')}</b><small>{m.rec.name} · {fmtDate(m.date)} · {fmtDur(m.ticks)}{m.rec.parts.length > 1 ? ' · ' + m.rec.parts.length + ' tramos' : ''}{m.excluded ? ' · EXCLUIDO' : ''}</small></div>
          {!selMode && <span className="chev" style={{ color: 'var(--sc-mute)', fontSize: 20 }}>›</span>}</li>)}</ul>)}
      {confirmEl}
      {merging && <MergeSheet items={merging} onClose={() => setMerging(null)} onDone={async (recs, swaps, name) => {
        setMerging(null); const originals = recs.slice(); const rec = await mergeMatches(recs, swaps, name); setChk(new Set()); setSelMode(false);
        if (rec) toast('Partidos unidos', { label: 'Deshacer', fn: async () => { await undoMerge(rec, originals); toast('Unión deshecha'); } });
      }} />}
    </Card></div>
  );
}

// Highlights del partido (solo jugadas de tu equipo si hay equipo propio)
function Highlights({ model, m, rn, bn, openReplay }) {
  const { rec, an } = m; const part = rec.parts[rec.partIdx];
  const own = ownTeamId(model); const ownSide = own ? (m.redTeamId === own ? 'R' : m.blueTeamId === own ? 'B' : null) : null;
  const [mode, setMode] = useState('all'); const [nick, setNick] = useState(''); const [prog, setProg] = useState(null); const cancel = useRef(false);
  const nicks = an.players.filter((p) => (p.team === 'R' || p.team === 'B') && (!ownSide || p.team === ownSide)).map((p) => p.nick);
  const who = nick || nicks[0] || '';
  const allClips = useMemo(() => pickClips(part, an, { ownSide, mode, nick: who }), [part, an, ownSide, mode, who]);
  const [off, setOff] = useState({}); const clips = allClips.filter((c) => !off[c.t0]);
  const clock = (t) => { const s = Math.floor(t / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  if (!part || !part.hl) return <Card title="Highlights"><p className="sc-note">Esta repetición se analizó antes de que la app guardara las jugadas con detalle. Ábrela de nuevo para analizarla otra vez y podrás generar sus highlights.</p></Card>;
  async function go() {
    if (!clips.length) { toast('No hay jugadas para esa selección'); return; }
    if (!(await askExport('Se abrirá la repetición REAL y se grabará solo esas ' + clips.length + ' jugadas (unos ' + Math.round(clipsSeconds(clips)) + ' s de video). Se graba en tiempo real: deja la app abierta y en pantalla hasta que termine.', 'Sí, grabar'))) return;
    const r = startHighlights({ clips, rec, name: slug(rn + '-' + bn), openReplay, names: { R: rn, B: bn } });
    if (r && r.error) toast(r.error);
  }
  return (
    <Card title="Highlights" right={<span className="sc-sub">{clips.length}/{allClips.length} jugadas · ~{Math.round(clipsSeconds(clips))} s · HD</span>}>
      <Seg value={mode} onChange={setMode} options={[['all', 'Todo'], ['goals', 'Solo goles'], ['player', 'Un jugador']]} />
      {mode === 'player' && <Select label="Jugador" value={who} onChange={setNick} options={nicks.map((n) => [n, n])} />}
      {allClips.length > 0 && <ul className="sc-list sc-hl-list">{allClips.map((c) => <li key={c.t0} className={off[c.t0] ? 'off' : ''} onClick={() => setOff((o) => ({ ...o, [c.t0]: !o[c.t0] }))}><span className={'sc-chk' + (off[c.t0] ? '' : ' on')}>{off[c.t0] ? '' : '✓'}</span><div className="mid"><b>{clock(c.main.t)} · {c.label}</b><small>{c.main.who || ''}{c.main.assist ? ' · asist. ' + c.main.assist : ''}{c.main.stopper ? ' · ' + (c.type === 'save' ? 'paró ' : 'bloqueó ') + c.main.stopper : ''}{c.events.length > 1 ? ' · +' + (c.events.length - 1) + ' jugada(s) pegadas' : ''}</small></div><span className="sc-sub">{Math.round(c.seconds)} s</span></li>)}</ul>}
      <p className="sc-note">{ownSide ? 'Solo jugadas de ' + (ownSide === 'R' ? rn : bn) + ': sus goles, tiros, y las paradas o bloqueos que hizo.' : 'Goles y mejores jugadas de ambos equipos.'} Cada jugada incluye unos segundos antes y después.</p>
      {<button className="sc-btn" disabled={!clips.length} onClick={go}>Grabar highlights de la repetición</button>}
    </Card>
  );
}

function Detail({ model, m, nav, openReplay }) {
  const { rec, an } = m; const [side, setSide] = useState('both'); const [pid, setPid] = useState(''); const [confirm, confirmEl] = useConfirm();
  const rn = teamName(model, m.redTeamId, 'Rojo'), bn = teamName(model, m.blueTeamId, 'Azul');
  const upd = async (patch) => { await db.put('matches', { ...rec, ...patch }); };
  const comps = model.competitions.filter((c) => !rec.seasonId || !c.seasonId || c.seasonId === rec.seasonId);
  const fixtures = model.fixtures.filter((f) => (!rec.competitionId || f.competitionId === rec.competitionId));
  const R = an.teams.R, B = an.teams.B;
  const xg = useMemo(() => matchXg(m), [m]);
  const rows = an.players.filter((p) => (p.team === 'R' || p.team === 'B') && (side === 'both' || p.team === side) && (!pid || (model.idx.get(p.nick.trim().toLowerCase()) || {}).id === pid));
  const net = useMemo(() => passNetwork(model, [m], side === 'both' ? '' : side === 'R' ? m.redTeamId || '__none' : m.blueTeamId || '__none'), [model, m, side]);
  const cmpRows = [...(xg ? [['xG estimado', +xg.R.toFixed(2), +xg.B.toFixed(2), 'calc']] : []), ['Posesión', R.possession, B.possession, 'auto', fmtPct], ['Goles', R.goals, B.goals, 'auto'], ['Tiros a puerta', R.shotsOT, B.shotsOT, 'auto'], ['Conversión', R.conversion, B.conversion, 'calc', fmtPct], ['Toques', R.kicks, B.kicks, 'auto'], ['Pases completados', R.passesCompleted, B.passesCompleted, 'calc'], ['Pases fallidos', R.passesFailed, B.passesFailed, 'calc'], ['Precisión de pases', R.passAccuracy, B.passAccuracy, 'calc', fmtPct], ['Pérdidas', R.turnovers, B.turnovers, 'calc'], ['Recuperaciones', R.recoveries, B.recoveries, 'calc'], ['Intercepciones', R.interceptions, B.interceptions, 'calc'], ['Bloqueos', R.blocks, B.blocks, 'calc'], ['Pases clave', R.keyPasses, B.keyPasses, 'calc'], ['Tiros a puerta evitados', R.savesImplied, B.savesImplied, 'calc'], ['Tercios (def·med·ata)', R.thirds.join(' · '), B.thirds.join(' · '), 'auto']];
  const dateStr = rec.date ? toInputDate(rec.date) : '';
  async function pdf() { if (!(await askExport('¿Sacar el informe en PDF de este partido? Se descargará en tu dispositivo.', 'Sí, sacar PDF'))) return; try { const b = buildMatchReport(model, m.id); await saveFile('Partido-' + slug(rn + '-' + bn) + '-' + stamp() + '.pdf', 'application/pdf', b); } catch (e) { toast('No se pudo crear el informe'); } }
  async function remove() { if (await confirm('Se borrarán las estadísticas guardadas de este partido (calificaciones incluidas). La repetición seguirá en el historial. Podrás restaurarlo desde Más > Papelera.', 'Borrar estadísticas')) { const rts = model.ratings.filter((r) => r.matchId === m.id); const e = await db.toTrash('match', rec, { ratings: rts }); await db.delMany('ratings', rts.map((r) => r.id)); await db.del('matches', m.id); nav('matches', {}); toast('Partido borrado', { label: 'Deshacer', fn: async () => { await db.restoreTrash(e); toast('Restaurado'); } }); } }
  function suggest() { const s = suggestTeams(rec.parts[rec.partIdx], model.players); if (!s.R && !s.B) { toast('No hay suficientes jugadores con equipo para sugerir'); return; } upd({ redTeamId: s.R, blueTeamId: s.B, teamAuto: true }); toast('Equipos asignados según las plantillas'); }
  return (
    <div className="sc-view">
      <button className="sc-link back" onClick={() => nav('matches', {})}>‹ Partidos</button>
      <Card className="sc-mhead"><div className="sc-bigscore"><div className="t r">{rn}</div><div className="s">{m.score[0]} <em>–</em> {m.score[1]}</div><div className="t b">{bn}</div></div>
        <small>{rec.name} · {fmtDate(m.date)} · {fmtDur(m.ticks)}{an.stadium ? ' · ' + an.stadium : ''}</small>
        {m.mvp && <p className="sc-note"><b>★ MVP del partido:</b> {m.mvp.nick} ({fmtNum(m.mvp.rating, 1)})</p>}
        {rec.mergedFrom && <p className="sc-note">Partido unido de {rec.mergedFrom.length} repeticiones, vistas seguidas. <button className="sc-link" onClick={async () => { await undoMerge(rec, model.matches.concat(model.excluded).map((x) => x.rec)); nav('matches', {}); toast('Unión deshecha'); }}>Separarlas</button></p>}
        {rec.excluded && rec.mergedInto && <p className="sc-note">Forma parte de un partido unido; por eso no cuenta por separado.</p>}
        {rec.excluded && !rec.mergedInto && <p className="sc-note warn">Este partido está EXCLUIDO: no cuenta en el panel, jugadores, red de pases ni informes.</p>}
        <div className="sc-row wrap"><button className="sc-btn small" onClick={() => openReplay(rec.replayId, rec.replayIds)}>▶ Ver {rec.replayIds && rec.replayIds.length > 1 ? 'las ' + rec.replayIds.length + ' repeticiones seguidas' : 'repetición'}</button><button className="sc-btn small ghost" onClick={pdf}>Informe PDF</button><button className="sc-btn small ghost" onClick={() => nav('scouting', { matchId: m.id })}>Evaluar jugadores</button></div>
        {(an.consistency.scoreMatchesGoals === false || an.consistency.passesMatch === false || an.consistency.kicksMatch === false) && <p className="sc-note warn">Aviso de coherencia: {an.consistency.scoreMatchesGoals === false ? 'el marcador no coincide con la lista de goles. ' : ''}{an.consistency.passesMatch === false ? 'pases reconstruidos ' + an.consistency.passesDerived + ' vs motor ' + an.consistency.passesEngine + '. ' : ''}{an.consistency.kicksMatch === false ? 'toques no coinciden con el contador del motor.' : ''}</p>}
        {(an.teams.R.formation || an.teams.B.formation) && <p className="sc-note"><b>Formaciones</b> (deducidas de dónde tocó el balón cada jugador): {rn}: {an.teams.R.formation ? an.teams.R.formation.text : '—'} · {bn}: {an.teams.B.formation ? an.teams.B.formation.text : '—'}</p>}
        {an.spaceMode && <p className="sc-note">Partida en modo especial: los pases se reconstruyen de la secuencia de toques.</p>}
      </Card>
      <Fold title="Editar datos del partido">
      <Card title="Datos del partido" right={<span className="sc-sub">manual <Prov k="manual" /></span>}>
        <div className="sc-grid2">
          <Input label="Nombre" value={rec.name} onChange={(v) => upd({ name: v })} />
          <Input label="Fecha" type="date" value={dateStr} onChange={(v) => v && upd({ date: new Date(v + 'T12:00:00').getTime() })} />
          <Select label="Equipo rojo" value={rec.redTeamId || ''} onChange={(v) => upd({ redTeamId: v || null, teamAuto: false })} placeholder="Sin asignar" options={model.teams.map((t) => [t.id, t.name])} />
          <Select label="Equipo azul" value={rec.blueTeamId || ''} onChange={(v) => upd({ blueTeamId: v || null, teamAuto: false })} placeholder="Sin asignar" options={model.teams.map((t) => [t.id, t.name])} />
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
      <Highlights model={model} m={m} rn={rn} bn={bn} openReplay={openReplay} />
      <Card title="Comparativa de equipos"><div className="sc-vs">{cmpRows.map(([l, a, b, pv, fm]) => { const f = fm || ((v) => v); const na = typeof a === 'number' ? a : null, nb = typeof b === 'number' ? b : null; return <div key={l} className="row"><b className={na != null && nb != null && na > nb ? 'win' : ''}>{a == null ? '—' : f(a)}</b><span>{l}<Prov k={pv} /></span><b className={na != null && nb != null && nb > na ? 'win' : ''}>{b == null ? '—' : f(b)}</b></div>; })}</div>
        <div className="sc-legend"><span><i style={{ background: '#B23A48' }} />{rn}</span><span><i style={{ background: '#3A78B5' }} />{bn}</span></div>
        {R.possession != null && <StackBar parts={[{ label: rn, value: Math.round(R.possession * 100), color: '#B23A48' }, { label: bn, value: Math.round(B.possession * 100), color: '#3A78B5' }]} />}</Card>
      <Card title="Jugadores"><div className="sc-filters2"><Seg value={side} onChange={setSide} options={[['both', 'Ambos'], ['R', 'Rojo'], ['B', 'Azul']]} /><Select value={pid} onChange={setPid} placeholder="Todos los jugadores" options={model.rows.filter((r) => r.matchId === m.id && r.playerId).map((r) => [r.playerId, r.nick])} /></div>
        <div className="sc-scrollx"><table className="sc-table players"><thead><tr><th>Jugador</th><th>G</th><th>A</th><th>Toq</th><th>T.pta</th><th>Pases</th><th>Fall</th><th>Rec</th><th>Int</th><th>Blq</th><th>Pérd</th><th>P.cl</th><th>Of%</th><th>Df%</th></tr></thead>
          <tbody>{rows.map((p) => { const pl = model.idx.get(p.nick.trim().toLowerCase()); return <tr key={p.pi} className={p.team === 'R' ? 'rr' : 'bb'} onClick={() => pl && nav('players', { playerId: pl.id })}><td className="nm">{p.nick}</td><td>{p.goals}</td><td>{p.assists}</td><td>{p.kicks}</td><td>{p.shotsOT}</td><td>{p.passesCompleted}</td><td>{p.passesFailed}</td><td>{p.recoveries}</td><td>{p.interceptions}</td><td>{p.blocks}</td><td>{p.turnovers}</td><td>{p.keyPasses}</td><td>{fmtPct(p.offParticipation)}</td><td>{fmtPct(p.defParticipation)}</td></tr>; })}</tbody></table></div>
        <p className="sc-note">G, A, Toq y T.pta (tiros a puerta) <Prov k="auto" /> · el resto <Prov k="calc" /> (ver «Cómo se calcula» en Informes).</p></Card>
      {an.goalsList.length > 0 && <Card title="Goles" right={<span className="sc-sub">con minuto</span>}><ul className="sc-list">{an.goalsList.map((g, i) => { const k = rec.parts[rec.partIdx].kicks[g.ki]; return <li key={i}><span className={'sc-dot ' + (g.f === 'R' ? 'r' : 'b')} /><div className="mid"><b>{an.names[g.s]}{g.own ? ' (en propia)' : ''}</b><small>{k && k[3] != null ? fmtDur(k[3]) + ' · ' : ''}{g.a >= 0 ? 'Asistencia: ' + an.names[g.a] : 'Sin asistencia'}{xg && xg.shots.find((x) => x.ki === g.ki) ? ' · xG ' + fmtNum(xg.shots.find((x) => x.ki === g.ki).xg, 2) : ''}</small></div><span className="big">{g.sc ? g.sc[0] + '–' + g.sc[1] : ''}</span></li>; })}</ul></Card>}
      {net.edges.length > 0 && <Card title="Red de pases" right={<button className="sc-link" onClick={() => nav('network', { matchId: m.id })}>Abrir análisis</button>}><NetworkGraph nodes={net.nodes} edges={net.edges} /></Card>}
      <div className="sc-row end"><button className="sc-btn small ghost" onClick={() => upd({ excluded: !rec.excluded })}>{rec.excluded ? 'Incluir en las estadísticas' : 'Excluir (no cuenta)'}</button><button className="sc-btn small ghost danger" onClick={remove}>Borrar estadísticas de este partido</button></div>
      {confirmEl}
    </div>
  );
}
