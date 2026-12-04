// Highlights del partido: visor instantáneo (sin grabar), detector de ataques y tapadas de los dos equipos y exportación de video rápida.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as db from './db';
import { Card, Seg, Select, askExport, toast, saveFile, slug, stamp } from './ui';
import { pickClips, clipsSeconds, drawFrame, HL_TYPES } from './highlights';
import { exportFast, pickCodec } from './hlfast';
import { startHighlights } from './hlRunner';

const VW = 640, VH = 360;
const clock = (t) => { const s = Math.floor(t / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function Viewer({ clips, env, onClose }) {
  const cv = useRef(null); const st = useRef({ i: 0, f: 0, play: true }); const [ui, setUi] = useState({ i: 0, play: true, pct: 0 });
  useEffect(() => {
    let raf = 0, last = performance.now(); const ctx = cv.current.getContext('2d'); let acc = 0;
    const loop = (now) => {
      const s = st.current; const c = clips[s.i]; if (!c) return; const n = Math.max(1, Math.round(c.seconds * 30));
      if (s.play) { acc += (now - last) / 1000 * 30; const adv = Math.floor(acc); acc -= adv; s.f += adv; if (s.f >= n) { if (s.i + 1 < clips.length) { s.i++; s.f = 0; setUi((u) => ({ ...u, i: s.i })); } else { s.f = n - 1; s.play = false; setUi((u) => ({ ...u, play: false })); } } }
      last = now; const cc = clips[s.i]; const nn = Math.max(1, Math.round(cc.seconds * 30)); const f = Math.min(s.f, nn - 1);
      try { drawFrame(ctx, VW, VH, env, cc, cc.t0 + (f / 30) * 60, Math.min(1, f / 6, (nn - f) / 6)); } catch (e) { /* cuadro sin datos */ }
      if ((f & 3) === 0) setUi((u) => (u.pct === Math.round(100 * f / nn) ? u : { ...u, pct: Math.round(100 * f / nn) }));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [clips, env]);
  const go = (i) => { st.current.i = Math.max(0, Math.min(clips.length - 1, i)); st.current.f = 0; st.current.play = true; setUi({ i: st.current.i, play: true, pct: 0 }); };
  const c = clips[ui.i] || clips[0];
  return (
    <div className="sc-hlv">
      <canvas ref={cv} width={VW} height={VH} style={{ width: '100%', borderRadius: 10, background: '#14181d' }} />
      <div className="sc-sub" style={{ margin: '6px 0' }}>Jugada {ui.i + 1} de {clips.length} · {c.label}{c.main && c.main.t != null ? ' · min ' + clock(c.main.t) : ''}</div>
      <input type="range" min="0" max="100" value={ui.pct} aria-label="Avance de la jugada" style={{ width: '100%' }} onChange={(e) => { const cc = clips[st.current.i]; st.current.f = Math.round(Number(e.target.value) / 100 * cc.seconds * 30); setUi((u) => ({ ...u, pct: Number(e.target.value) })); }} />
      <div className="sc-row wrap">
        <button className="sc-btn small ghost" onClick={() => go(ui.i - 1)} disabled={ui.i <= 0}>‹ Anterior</button>
        <button className="sc-btn small" onClick={() => { st.current.play = !st.current.play; setUi((u) => ({ ...u, play: st.current.play })); }}>{ui.play ? 'Pausa' : 'Reproducir'}</button>
        <button className="sc-btn small ghost" onClick={() => go(ui.i + 1)} disabled={ui.i >= clips.length - 1}>Siguiente ›</button>
        <button className="sc-btn small ghost" onClick={onClose}>Cerrar visor</button>
      </div>
    </div>
  );
}

export default function HighlightsCard({ model, m, rn, bn, openReplay }) {
  const { rec, an } = m; const part = rec.parts[rec.partIdx];
  const [team, setTeam] = useState('both'); const [types, setTypes] = useState(() => new Set(HL_TYPES.map((t) => t[0]))); const [nick, setNick] = useState('');
  const [view, setView] = useState(false); const [geo, setGeo] = useState(null); const [prog, setProg] = useState(null); const [fastOk, setFastOk] = useState(false); const cancel = useRef(false);
  useEffect(() => { let on = true; db.getKv('stadiums', {}).then((s) => { if (on && s && an.stadium) setGeo(s[an.stadium] || null); }).catch(() => {}); pickCodec().then((c) => on && setFastOk(!!c)).catch(() => {}); return () => { on = false; }; }, [an.stadium]);
  const nicks = an.players.filter((p) => (p.team === 'R' || p.team === 'B') && (team === 'both' || p.team === team)).map((p) => p.nick);
  const clips = useMemo(() => (part && part.hl ? pickClips(part, an, { both: team === 'both', team: team === 'both' ? null : team, types: Array.from(types), mode: nick ? 'player' : 'all', nick, extras: 24 }) : []), [part, an, team, types, nick]);
  const env = useMemo(() => ({ part, geo, names: { R: rn, B: bn }, nicks: part ? (part.players || []).map((p) => p.nick) : [] }), [part, geo, rn, bn]);
  const count = (t) => clips.filter((c) => c.type === t).length;
  if (!part || !part.hl) return <Card title="Highlights"><p className="sc-note">Esta repetición se analizó antes de que la app guardara las jugadas con detalle. Ábrela de nuevo para analizarla otra vez y podrás ver y exportar sus highlights.</p></Card>;
  const flip = (t) => setTypes((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  async function fast() {
    if (!clips.length) { toast('No hay jugadas para esa selección'); return; }
    cancel.current = false; setProg('Preparando…');
    try {
      const out = await exportFast(clips, env, (i, n) => setProg('Jugada ' + (i + 1) + ' de ' + n), () => cancel.current);
      if (!out) { toast(cancel.current ? 'Cancelado' : 'Este dispositivo no permite el video rápido. Usa «Grabar de la repetición real».'); }
      else await saveFile('Highlights-' + slug(rn + '-' + bn) + '-' + stamp() + '.' + out.ext, out.mime, out.bytes);
    } catch (e) { toast('No se pudo exportar: ' + (e && e.message ? e.message : 'error')); }
    setProg(null);
  }
  async function real() {
    if (!clips.length) { toast('No hay jugadas para esa selección'); return; }
    if (!(await askExport('Se abrirá la repetición REAL y se sacarán solo esas ' + clips.length + ' jugadas (unos ' + Math.round(clipsSeconds(clips)) + ' s de video). ' + (fastOk ? 'El teléfono avanza la repetición cuadro a cuadro, más rápido que el tiempo real: deja la app abierta hasta que termine.' : 'Se graba en tiempo real: deja la app abierta y en pantalla hasta que termine.'), 'Empezar'))) return;
    const r = startHighlights({ clips, rec, name: slug(rn + '-' + bn), openReplay, names: { R: rn, B: bn } }); if (r && r.error) toast(r.error);
  }
  return (
    <Card title="Highlights" right={<span className="sc-sub">{clips.length} jugadas · ~{Math.round(clipsSeconds(clips))} s</span>}>
      <Seg value={team} onChange={(v) => { setTeam(v); setNick(''); }} options={[['both', 'Ambos equipos'], ['R', rn], ['B', bn]]} />
      <div className="sc-chips" style={{ margin: '8px 0' }}>{HL_TYPES.map(([t, l]) => <button key={t} type="button" className={'sc-chip' + (types.has(t) ? ' on' : '')} onClick={() => flip(t)}>{l} {types.has(t) ? count(t) : ''}</button>)}</div>
      <Select label="Jugador" value={nick} onChange={setNick} placeholder="Todos los jugadores" options={nicks.map((n) => [n, n])} />
      {!clips.length ? <p className="sc-note">No hay jugadas con esa selección.</p> : <>
        {view ? <Viewer clips={clips} env={env} onClose={() => setView(false)} /> : <button className="sc-btn" onClick={() => setView(true)}>▶ Ver las jugadas ahora</button>}
        <div className="sc-row wrap" style={{ marginTop: 8 }}>
          {prog ? <><span className="sc-sub">{prog}…</span><button className="sc-btn small ghost" onClick={() => { cancel.current = true; }}>Cancelar</button></> : <>
            <button className="sc-btn small" onClick={real}>⬇ Video con la repetición real{fastOk ? ' (rápido)' : ' (en tiempo real)'}</button>
            <button className="sc-btn small ghost" onClick={fast} disabled={!fastOk} title={fastOk ? '' : 'Este dispositivo no permite el video rápido'}>Video con cancha dibujada (instantáneo)</button></>}
        </div>
      </>}
      <p className="sc-note">Se detectan, de los dos equipos: goles, ocasiones claras (xG alto), contraataques (recuperan y llegan al tiro en menos de 5 s), ataques (3 o más toques seguidos que acaban en tiro, o 4 o más que llegan al último tercio rival aunque no tiren), paredes, tapadas de los porteros, bloqueos y tiros. «Video con la repetición real» usa los gráficos del juego; «cancha dibujada» se genera al instante desde los datos guardados.</p>
    </Card>
  );
}
