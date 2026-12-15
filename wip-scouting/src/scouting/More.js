// Menú «Más»: secciones secundarias (Pases, Informes), papelera y copia de seguridad.
import React, { useEffect, useState } from 'react';
import * as db from './db';
import { Card, Empty, Hint, Sheet, Avatar, useConfirm, toast, saveFile, askExport, textBytes, pickFile, stamp } from './ui';
import { autoHlEnabled, setAutoHl } from './hlRunner';
import { fmtDate, teamName, ownTeamId } from './model';
import { pendingReplays } from './ingest';
import { useTeamAssign } from './PickPlayers';
import * as sync from './sync';
import { BUILD } from './update';

const ICON = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export default function More({ model, nav }) {
  const [, setHlv] = useState(0);
  const [pendN, setPendN] = useState(0);
  useEffect(() => { let alive = true; pendingReplays().then((p) => { if (alive) setPendN(p.length); }).catch(() => { }); return () => { alive = false; }; }, [model.matches.length]);
  const trashN = model.trash.length + model.allPlayers.filter((p) => p.hidden).length;
  return (
    <div className="sc-view">
      <Card>
        <div className="sc-menu">
          <button onClick={() => nav('reports')}>{ICON('M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8')}<span>Informes en PDF<small>Equipo, jugador y partido · cómo se calcula cada dato</small></span><span className="chev">›</span></button>
          <button onClick={() => { setAutoHl(!autoHlEnabled()); setHlv((v) => v + 1); }}>{ICON('M4 5h16v10H4zM8 19h8M12 15v4')}<span>Highlights automáticos: {autoHlEnabled() ? 'activados' : 'desactivados'}<small>Al terminar de analizar una repetición se graban solos sus goles y mejores jugadas (se ve el avance y puedes cancelar)</small></span><span className="chev">{autoHlEnabled() ? '✓' : ''}</span></button>
          <button onClick={() => nav('torneos')}>{ICON('M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3')}<span>Torneos<small>Crea y lleva torneos: formato, equipos, tabla, goleadores y estadísticas</small></span><span className="chev">›</span></button>
          <button onClick={() => nav('explore')}>{ICON('M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5')}<span>Buscar en la web<small>Equipos, jugadores, salas y mapas rivales</small></span><span className="chev">›</span></button>
          <button onClick={() => nav('pending')}>{ICON('M12 8v5l3 2M21 12a9 9 0 11-3-6.7M21 4v5h-5')}<span>Repeticiones no analizadas{pendN ? ' (' + pendN + ')' : ''}<small>Abre una vez cada repetición para guardar sus estadísticas</small></span><span className="chev">›</span></button>
          <button onClick={() => nav('trash')}>{ICON('M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15')}<span>Papelera{trashN ? ' (' + trashN + ')' : ''}<small>Restaura partidos, equipos y jugadores borrados</small></span><span className="chev">›</span></button>
          <button onClick={() => nav('cloud')}>{ICON('M7 18a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0117 18z')}<span>Equipo en la nube{sync.isConfigured() ? ' · conectado' : ''}<small>Comparte todo con otra persona (por ejemplo el DT) usando GitHub, sin servidor propio</small></span><span className="chev">›</span></button>
          <button onClick={() => nav('backup')}>{ICON('M12 3v12M7 10l5 5 5-5M4 21h16')}<span>Copia de seguridad<small>Guardar o restaurar todos los datos del Centro de análisis</small></span><span className="chev">›</span></button>
        </div>
        {BUILD ? <p className="sc-note" style={{ textAlign: 'center', opacity: .6 }}>Versión de la app: {BUILD}</p> : null}
      </Card>
    </div>
  );
}

export function Trash({ model }) {
  const [confirm, confirmEl] = useConfirm();
  const hidden = model.allPlayers.filter((p) => p.hidden);
  const items = model.trash.slice().sort((a, b) => b.at - a.at);
  const label = { match: 'Partido', team: 'Equipo' };
  async function restore(e) { await db.restoreTrash(e); toast('Restaurado'); }
  async function purge(e) { if (await confirm('¿Eliminar «' + e.name + '» para siempre? Ya no se podrá restaurar.', 'Eliminar')) await db.del('trash', e.id); }
  async function empty() { if (await confirm('¿Vaciar la papelera? Todo lo que contiene (partidos, equipos y jugadores) se eliminará para siempre.', 'Vaciar todo')) { await db.delMany('trash', items.map((e) => e.id)); await db.delMany('players', hidden.map((p) => p.id)); toast('Papelera vaciada'); } }
  // Un jugador borrado se elimina del todo. Si vuelve a salir en una repetición nueva, se creará de nuevo (como «sin elegir»).
  async function purgePlayer(p) { if (await confirm('¿Eliminar a «' + p.nick + '» para siempre? Ya no se podrá restaurar. Si aparece en una repetición nueva, volverá a crearse sin elegir.', 'Eliminar')) { await db.del('players', p.id); toast('Jugador eliminado'); } }
  return (
    <div className="sc-view">
      <Card title="Papelera" right={(items.length > 0 || hidden.length > 0) && <button className="sc-btn small ghost danger" onClick={empty}>Vaciar todo</button>}>
        {!items.length && !hidden.length ? <Empty>La papelera está vacía. Lo que borres de Partidos, Equipos o Jugadores aparece aquí para poder restaurarlo.</Empty> : (
          <ul className="sc-list">
            {items.map((e) => <li key={e.id} style={{ cursor: 'default' }}><div className="mid"><b>{e.name}</b><small>{label[e.kind] || e.kind} · borrado {fmtDate(e.at)}</small></div><button className="sc-btn small" onClick={() => restore(e)}>Restaurar</button><button className="sc-btn small ghost danger" onClick={() => purge(e)}>✕</button></li>)}
            {hidden.map((p) => <li key={p.id} style={{ cursor: 'default' }}><Avatar player={p} size={30} /><div className="mid"><b>{p.nick}</b><small>Jugador · se conserva su historial de partidos</small></div><button className="sc-btn small" onClick={async () => { await db.put('players', { ...p, hidden: false, updatedAt: Date.now() }); toast('Jugador restaurado (sin elegir: actívalo en «Elegir»)'); }}>Restaurar</button><button className="sc-btn small ghost danger" aria-label="Eliminar para siempre" onClick={() => purgePlayer(p)}>✕</button></li>)}
          </ul>)}
        <p className="sc-note">La papelera guarda los últimos 40 partidos y equipos borrados. Con ✕ eliminas uno para siempre; «Vaciar todo» elimina todo.</p>
      </Card>
      {confirmEl}
    </div>
  );
}

export function Backup() {
  async function backup() { if (!(await askExport('¿Crear la copia de seguridad? Se descargará un archivo con todos los datos del Centro de análisis.', 'Sí, crear copia'))) return; try { await saveFile('OsFenix-scouting-' + stamp() + '.fenixscout', 'application/octet-stream', textBytes(await db.exportScouting())); } catch (e) { toast('No se pudo crear la copia'); } }
  async function restore() { const f = await pickFile('.fenixscout,.json,application/json'); if (!f) return; try { const n = await db.importScouting(await f.text()); toast(n + ' registros restaurados'); } catch (e) { toast('Archivo no válido'); } }
  return (
    <div className="sc-view">
      <Card title="Copia de seguridad">
        <p className="sc-note">Los datos se guardan solos en este dispositivo.<Hint>Guarda equipos, jugadores (con fotos), partidos analizados, calificaciones, competiciones y papelera. Los datos ya se guardan solos en este dispositivo; la copia sirve para pasarlos a otro dispositivo, a la app nueva o protegerlos. Restaurar no borra nada: solo añade o actualiza.</Hint></p>
        <div className="sc-row wrap"><button className="sc-btn" onClick={backup}>Crear copia</button><button className="sc-btn ghost" onClick={restore}>Restaurar copia</button></div>
      </Card>
    </div>
  );
}

// Búsqueda global: jugadores, equipos y partidos.
export function SearchSheet({ model, nav, onClose }) {
  const [q, setQ] = useState(''); const k = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const n = k(q).trim();
  const pl = n ? model.players.filter((p) => k(p.nick).includes(n)).slice(0, 8) : [];
  const tm = n ? model.teams.filter((t) => k(t.name).includes(n)).slice(0, 6) : [];
  const ms = n ? model.matches.concat(model.excluded).filter((m) => k(m.rec.name + ' ' + teamName(model, m.redTeamId, '') + ' ' + teamName(model, m.blueTeamId, '')).includes(n)).slice(0, 8) : [];
  const go = (t, p) => { onClose(); nav(t, p); };
  return (
    <Sheet title="Buscar" onClose={onClose}>
      <input className="sc-search" autoFocus placeholder="Jugador, equipo o partido…" value={q} onChange={(e) => setQ(e.target.value)} />
      {n && !pl.length && !tm.length && !ms.length && <Empty small>Sin resultados.</Empty>}
      {pl.length > 0 && <><h4>Jugadores</h4><ul className="sc-list">{pl.map((p) => <li key={p.id} onClick={() => go('players', { playerId: p.id })}><Avatar player={p} size={30} /><div className="mid"><b>{p.nick}</b><small>{teamName(model, p.teamId, 'Sin equipo')}</small></div></li>)}</ul></>}
      {tm.length > 0 && <><h4>Equipos</h4><ul className="sc-list">{tm.map((t) => <li key={t.id} onClick={() => go('teams', {})}><span className="sc-swatch" style={{ background: t.color || 'var(--sc-acc)', height: 26 }} /><div className="mid"><b>{t.name}</b></div></li>)}</ul></>}
      {ms.length > 0 && <><h4>Partidos</h4><ul className="sc-list">{ms.map((m) => <li key={m.id} onClick={() => go('matches', { matchId: m.id })}><div className="sc-score"><i className="r" />{m.score[0]}<em>–</em>{m.score[1]}<i className="b" /></div><div className="mid"><b>{teamName(model, m.redTeamId, 'Rojo')} vs {teamName(model, m.blueTeamId, 'Azul')}</b><small>{m.rec.name} · {fmtDate(m.date)}</small></div></li>)}</ul></>}
    </Sheet>
  );
}

// Tras analizar repeticiones aparecen jugadores nuevos: se pregunta cuáles son de tu equipo (los demás quedan ignorados).
export function NewPlayersSheet({ model, ids, onClose }) {
  const list = model.allPlayers.filter((p) => ids.includes(p.id) && !p.hidden);
  const own = ownTeamId(model);
  const [on, setOn] = useState(() => new Set(list.filter((p) => !p.ignored).map((p) => p.id)));
  const toggle = (id) => setOn((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const ta = useTeamAssign(model);
  async function save() {
    const tid = (await ta.resolve()) || own || '';
    await db.putMany('players', list.map((p) => ({ ...p, ignored: !on.has(p.id), teamId: on.has(p.id) && tid && !p.teamId ? tid : p.teamId, updatedAt: Date.now() })));
    const pend = await db.getKv('pendingNewPlayers', []); await db.setKv('pendingNewPlayers', pend.filter((i) => !ids.includes(i)));
    toast(on.size + ' se analizan · ' + (list.length - on.size) + ' ignorados (se cambia en «Elegir»)'); onClose(true);
  }
  return (
    <Sheet title="Jugadores nuevos" onClose={() => onClose(false)} foot={<><button className="sc-btn ghost" onClick={() => onClose(false)}>Más tarde</button><button className="sc-btn" onClick={save}>Guardar ({on.size})</button></>}>
      <p className="sc-note" style={{ marginTop: 0 }}>Aparecieron {list.length} {list.length === 1 ? 'jugador nuevo' : 'jugadores nuevos'} en tus repeticiones. Marca los que son de tu equipo: {own ? 'se añadirán a «' + teamName(model, own) + '». ' : ''}Los demás se ignoran (no cuentan en ninguna cifra) y puedes cambiarlo cuando quieras.</p>
      {ta.el}
      <div className="sc-selbar" style={{ marginTop: 8 }}><button className="sc-btn small ghost" onClick={() => setOn(new Set(list.map((p) => p.id)))}>Todos</button><button className="sc-btn small ghost" onClick={() => setOn(new Set())}>Ninguno</button></div>
      <ul className="sc-list">{list.map((p) => <li key={p.id} onClick={() => toggle(p.id)}><span className={'sc-check' + (on.has(p.id) ? ' on' : '')}>{on.has(p.id) ? '✓' : ''}</span><Avatar player={p} size={32} /><div className="mid"><b>{p.nick}</b><small>{on.has(p.id) ? 'De mi equipo' : 'Ignorar'}</small></div></li>)}</ul>
    </Sheet>
  );
}

export function Pending({ openReplay }) {
  const [pending, setPending] = useState(null);
  useEffect(() => { let alive = true; pendingReplays().then((p) => { if (alive) setPending(p); }).catch(() => { if (alive) setPending([]); }); return () => { alive = false; }; }, []);
  return (
    <div className="sc-view">
      <Card title="Repeticiones no analizadas" right={<span className="sc-sub">{pending ? pending.length : ''}</span>}>
        <p className="sc-note">Se guardaron antes de existir este módulo. Ábrelas una vez: al terminar el análisis, sus estadísticas se guardan solas.</p>
        {pending && !pending.length ? <Empty small>No tienes repeticiones pendientes.</Empty> : <ul className="sc-list">{(pending || []).map((r) => <li key={r.id} onClick={() => openReplay(r.id)}><div className="mid"><b>{r.name}</b><small>{r.info ? r.info.red + ' - ' + r.info.blue : 'Sin analizar'} · {fmtDate(r.addedAt)}</small></div><span className="sc-btn small">Analizar</span></li>)}</ul>}
      </Card>
    </div>
  );
}

// Equipo en la nube: sincronización con un repositorio privado de GitHub (ver sync.js).
export function Cloud() {
  const [c, setC] = useState(sync.getCfg()); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [help, setHelp] = useState(!sync.isConfigured());
  const upd = (p) => setC(sync.setCfg(p));
  async function run() {
    setBusy(true); setMsg('Sincronizando…');
    try { const r = await sync.syncNow((t) => setMsg(t)); setMsg(r.msg + (r.errors.length ? '\n' + r.errors.slice(0, 3).join('\n') : '')); toast(r.msg); }
    catch (e) { setMsg('⚠ ' + e.message); } finally { setBusy(false); setC(sync.getCfg()); }
  }
  const when = c.last ? new Date(c.last).toLocaleString('es') : 'nunca';
  return (
    <div className="sc-view">
      <Card title="Equipo en la nube (GitHub)">
        <p className="sc-note">Todos los del equipo usan el mismo repositorio <b>privado</b> de GitHub: lo que uno analiza o cambia aparece en los demás teléfonos, con sus repeticiones. Sin conexión todo sigue funcionando y se sincroniza al volver.</p>
        <label className="sc-cloudlbl">Repositorio (dueño/nombre)<input className="sc-input" value={c.repo} placeholder="Uspamaty9/os-fenix-datos" autoCapitalize="none" autoCorrect="off" onChange={(e) => upd({ repo: e.target.value.trim() })} /></label>
        <label className="sc-cloudlbl">Token de GitHub<input className="sc-input" type="password" value={c.token} placeholder="github_pat_…" autoCapitalize="none" autoCorrect="off" onChange={(e) => upd({ token: e.target.value.trim() })} /></label>
        <div className="sc-row wrap">
          <label className="sc-cloudchk"><input type="checkbox" checked={c.auto} onChange={(e) => upd({ auto: e.target.checked })} /> Sincronizar solo</label>
          <label className="sc-cloudchk"><input type="checkbox" checked={c.up} onChange={(e) => upd({ up: e.target.checked })} /> Subir mis repeticiones</label>
          <label className="sc-cloudchk"><input type="checkbox" checked={c.down} onChange={(e) => upd({ down: e.target.checked })} /> Bajar las de los demás</label>
        </div>
        <div className="sc-row wrap"><button className="sc-btn" disabled={busy || !c.repo || !c.token} onClick={run}>{busy ? 'Sincronizando…' : 'Sincronizar ahora'}</button><button className="sc-btn ghost" disabled={busy} onClick={() => { sync.disconnect(); setC(sync.getCfg()); setMsg('Desconectado. Tus datos locales siguen aquí.'); }}>Desconectar</button></div>
        <p className="sc-note" style={{ whiteSpace: 'pre-line' }}>Última sincronización: {when}{c.lastMsg ? ' · ' + c.lastMsg : ''}{msg ? '\n' + msg : ''}</p>
      </Card>
      <Card title="Cómo configurarlo">
        <button className="sc-link" onClick={() => setHelp(!help)}>{help ? 'Ocultar pasos' : 'Ver pasos'}</button>
        {help && <ol className="sc-note" style={{ paddingLeft: 18 }}>
          <li><b>Quien crea el equipo</b> (una sola vez): en github.com → <i>New repository</i> → nombre <code>os-fenix-datos</code> → <b>Private</b> → marca «Add a README».</li>
          <li>En el repositorio → <i>Settings → Collaborators → Add people</i> y agrega la cuenta de GitHub de cada compañero (DT). Deben aceptar la invitación.</li>
          <li><b>Cada persona</b>, con su cuenta: GitHub → foto de perfil → <i>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</i>. Repositorio: solo <code>os-fenix-datos</code>. Permiso: <i>Contents → Read and write</i>. Caducidad: la más larga.</li>
          <li>Pega aquí el repositorio y tu token y pulsa <b>Sincronizar ahora</b>. Los demás hacen lo mismo con el mismo repositorio.</li>
        </ol>}
        <p className="sc-note">El token se guarda solo en este teléfono. Si dos personas cambian el mismo registro a la vez, queda el cambio más reciente. Borrar un partido o equipo aquí lo borra también en los demás.</p>
      </Card>
    </div>
  );
}
