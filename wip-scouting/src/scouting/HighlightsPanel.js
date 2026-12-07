// Panel de HIGHLIGHTS: estado del análisis, eventos detectados, selección de clips, opciones de video y generación.
import React, { useMemo, useState } from 'react';
import { Card, Seg, Fold, toast, askExport, slug } from './ui';
import { detectEvents, TYPES, NOT_DETECTABLE } from './hl/events';
import { pauseRanges } from './analysis';
import { selectClips, optionsFor, MODES, LENGTHS, totalCost, budgetFor } from './hl/select';
import { startHighlights, previewClip, recorderSupport, QUALITY } from './hlRunner';

const TYPE_KEYS = ['goal', 'save', 'chance', 'counter', 'attack', 'combo', 'dribble', 'block', 'shot'];
const fmtS = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function Stepper({ label, value, onChange, min, max, step, unit }) {
  return <div className="sc-field"><span>{label}</span><div className="sc-row"><button className="sc-btn small ghost" aria-label="menos" onClick={() => onChange(Math.max(min, +(value - step).toFixed(1)))}>−</button><b style={{ minWidth: 64, textAlign: 'center' }}>{value}{unit}</b><button className="sc-btn small ghost" aria-label="más" onClick={() => onChange(Math.min(max, +(value + step).toFixed(1)))}>+</button></div></div>;
}

export default function HighlightsPanel({ model, m, rn, bn, openReplay }) {
  const { rec, an } = m; const part = rec.parts[rec.partIdx];
  const [mode, setMode] = useState('best'); const [length, setLength] = useState('normal'); const [custom, setCustom] = useState({ types: ['goal', 'save', 'chance'], maxClips: 10, maxSeconds: 120, pre: 5, post: 3, team: 'both' });
  const [fmt, setFmt] = useState('h'); const [quality, setQuality] = useState('hd'); const fastOk = typeof VideoEncoder !== 'undefined'; const [container, setContainer] = useState('mp4');
  const [nick, setNick] = useState(''); const [camera, setCamera] = useState('follow'); const [sound, setSound] = useState(true); const [off, setOff] = useState({}); const [adj, setAdj] = useState({}); const [fps, setFps] = useState(30); const [frame, setFrame] = useState('mid'); const [slow, setSlow] = useState(true); const [order, setOrder] = useState('chrono'); const [err, setErr] = useState(''); const [starting, setStarting] = useState(false);
  const det = useMemo(() => { try { return detectEvents(part, an); } catch (e) { return { events: [], counts: {}, exact: false, notes: [], error: String((e && e.message) || e) }; } }, [part, an]);
  const matchSec = (part.ticks || (part.kicks && part.kicks.length ? part.kicks[part.kicks.length - 1][3] : 0)) / 60;
  const opts = useMemo(() => Object.assign(optionsFor(mode, mode === 'player' ? { nick } : custom), { loose: !det.exact, length, matchSec, slow, pauses: pauseRanges(part) }), [mode, custom, nick, det, length, matchSec, slow]);
  const repLens = null; const base = useMemo(() => selectClips(det.events, opts, repLens), [det, opts]);
  // ajustes por clip: segundos extra al inicio (a) y al final (b)
  const clips = useMemo(() => base.map((c) => { const a = adj[c.id]; if (!a) return c; const t0 = Math.max(0, c.t0 - (a.a || 0) * 1000), t1 = c.t1 + (a.b || 0) * 1000; return Object.assign({}, c, { t0, t1, seconds: (t1 - t0) / 1000 }); }), [base, adj]);
  const sel = clips.filter((c) => !off[c.id]); const secs = totalCost(sel); const sizeMB = Math.max(1, Math.round((secs * (QUALITY[quality].bps * (fps === 60 ? 1.5 : 1))) / 8 / 1e6)); const target = mode === 'best' ? budgetFor(length, matchSec) : 0;
  const bump = (id, k, d) => setAdj((o) => { const c = o[id] || { a: 0, b: 0 }; return { ...o, [id]: { ...c, [k]: Math.max(0, Math.min(10, (c[k] || 0) + d)) } }; });
  const sup = useMemo(() => recorderSupport(), []);
  const players = useMemo(() => { const c = {}; det.events.forEach((e) => (e.players || []).forEach((n) => { c[n] = (c[n] || 0) + 1; })); return Object.keys(c).map((n) => ({ n, c: c[n] })).sort((a, b) => b.c - a.c); }, [det]);
  const nReplays = rec.replayIds && rec.replayIds.length > 1 ? rec.replayIds.length : 1;
  const setC = (p) => setCustom((c) => Object.assign({}, c, p));
  async function go() {
    setErr(''); if (starting) return;
    if (!sel.length) { setErr('No hay clips seleccionados. Elige al menos una jugada.'); return; }
    if (!sup.can) { setErr('Este dispositivo no permite grabar video desde la app.'); return; }
    if (!(await askExport('Se generará el video con ' + sel.length + ' clips (~' + fmtS(secs) + ', ' + QUALITY[quality].name + (fmt === 'v' ? ' vertical' : ' horizontal') + ', ' + fps + ' fps, ~' + sizeMB + ' MB). ' + (container === 'mp4' && fastOk ? 'Se procesa de inmediato; deja la app abierta hasta que termine.' : 'Se graba en tiempo real: deja la app abierta y en pantalla hasta que termine.') + ' Al final podrás verlo antes de guardarlo.', 'Sí, generar'))) return;
    setStarting(true);
    const r = startHighlights({ clips: sel.map((c) => Object.assign({}, c, { selected: true })), rec, name: slug(rn + '-' + bn), openReplay, names: { R: rn, B: bn }, opts: { fmt, quality, container, slow, order, frame, fps, camera, sound }, goals: det.events });
    if (r && r.error) { setErr(r.error); toast(r.error); }
    setStarting(false);
  }
  const typeCounts = TYPE_KEYS.filter((k) => det.counts[k]).map((k) => det.counts[k] + ' ' + TYPES[k].short.toLowerCase()).join(' · ');
  if (!part || !part.kicks || !part.kicks.length) return <Card title="Highlights"><p className="sc-note">Esta repetición no tiene jugadas guardadas. Ábrela de nuevo para analizarla otra vez.</p></Card>;
  return (
    <Card title="Highlights" right={<span className="sc-sub">{sel.length}/{clips.length} clips · ~{fmtS(secs)}{target ? ' de ' + fmtS(target) : ''}</span>}>
      <p className="sc-note"><b>Análisis:</b> {det.error ? 'falló (' + det.error + ')' : typeCounts ? typeCounts : 'sin jugadas detectables'}. {det.exact ? 'Sincronía exacta con la repetición.' : <span className="warn">Esta repetición se analizó con una versión anterior: los tiempos son aproximados, por eso los clips se alargan solos (+1,5 s antes y +3 s después). Ábrela de nuevo para volver a analizarla y sincronizar los clips con exactitud.</span>}</p>
      <Seg value={mode} onChange={setMode} options={MODES} />
      {mode === 'best' && <><p className="sc-note">Duración del resumen (partido de {fmtS(matchSec)}): se llena con los goles y lo mejor del resto, contando cámara lenta y fundidos.</p><Seg value={length} onChange={setLength} options={LENGTHS.map(([k, n]) => [k, n + ' · ' + fmtS(budgetFor(k, matchSec))])} /></>}
      {mode === 'spike' && <p className="sc-note">Como Spike: todos los goles + hasta 14 jugadas extra (paradas, luego bloqueos, luego tiros; primero los más fuertes), con 6 s antes y 2,5 s después en goles. Jugadas a menos de 0,5 s se unen.</p>}
      {mode === 'player' && <><p className="sc-note">Elige al jugador: entran sus goles, asistencias, tiros, paradas y bloqueos.</p><div className="sc-row wrap">{players.map((p) => <button key={p.n} className={'sc-btn small' + (nick === p.n ? '' : ' ghost')} onClick={() => setNick(p.n)}>{p.n} ({p.c})</button>)}</div>{!nick && <p className="sc-note warn">Elige un jugador para ver sus jugadas.</p>}</>}
      {mode === 'full' && secs > 300 && <p className="sc-note warn">El modo Completo incluye todas las jugadas y dura ~{fmtS(secs)} ({Math.round((secs / Math.max(1, matchSec)) * 100)} % del partido). Usa «Resumen» para uno corto.</p>}
      {mode === 'custom' && <div className="sc-hl-custom">
        <p className="sc-note">Tipos de jugada</p>
        <div className="sc-row wrap">{TYPE_KEYS.map((k) => { const on = custom.types.includes(k); return <button key={k} className={'sc-btn small' + (on ? '' : ' ghost')} onClick={() => setC({ types: on ? custom.types.filter((x) => x !== k) : custom.types.concat(k) })}>{TYPES[k].short}{det.counts[k] ? ' (' + det.counts[k] + ')' : ''}</button>; })}</div>
        <div className="sc-grid2">
          <Stepper label="Número de clips" value={custom.maxClips} onChange={(v) => setC({ maxClips: v })} min={1} max={60} step={1} unit="" />
          <Stepper label="Duración total máx." value={custom.maxSeconds} onChange={(v) => setC({ maxSeconds: v })} min={0} max={900} step={15} unit=" s" />
          <Stepper label="Segundos antes" value={custom.pre} onChange={(v) => setC({ pre: v })} min={1} max={12} step={0.5} unit=" s" />
          <Stepper label="Segundos después" value={custom.post} onChange={(v) => setC({ post: v })} min={1} max={10} step={0.5} unit=" s" />
        </div>
        <Seg value={custom.team} onChange={(v) => setC({ team: v })} options={[['both', 'Ambos'], ['R', rn], ['B', bn]]} />
        <p className="sc-note">Duración total 0 = sin límite. Los goles siempre se mantienen.</p>
      </div>}
      {clips.length === 0 ? <p className="sc-note">No hay jugadas para esta selección.</p> : <ul className="sc-list sc-hl-list">{clips.map((c) => {
        const mm = c.main; const off1 = !!off[c.id]; const T = TYPES[c.type];
        return <li key={c.id} className={off1 ? 'off' : ''}>
          <span className={'sc-chk' + (off1 ? '' : ' on')} role="checkbox" aria-checked={!off1} aria-label={'Incluir ' + c.label} tabIndex={0} onClick={() => setOff((o) => ({ ...o, [c.id]: !o[c.id] }))}>{off1 ? '' : '✓'}</span>
          <div style={{ flex: 1, minWidth: 0 }} onClick={() => setOff((o) => ({ ...o, [c.id]: !o[c.id] }))}>
            <b style={{ color: T.color }}>{c.label}</b> <small>{mm.clock}{mm.sc ? ' · ' + mm.sc[0] + '–' + mm.sc[1] : ''}</small>
            <div className="sc-sub">{mm.detail || mm.who}{mm.tag ? ' · ' + mm.tag : ''} · {Math.round(c.seconds)} s · {mm.team === 'R' ? rn : bn}{mm.confidence < 0.8 ? ' · estimada' : ''}</div>
          </div>
          <div className="sc-row" style={{ flexDirection: 'column', gap: 4 }}>
            <button className="sc-btn small ghost" onClick={() => previewClip({ clip: c, rec, openReplay })}>Ver</button>
            <span className="sc-row" style={{ gap: 2 }}><button className="sc-btn small ghost" aria-label="2 s más al inicio" title="+2 s al inicio" onClick={() => bump(c.id, 'a', 2)}>◀+2</button><button className="sc-btn small ghost" aria-label="2 s más al final" title="+2 s al final" onClick={() => bump(c.id, 'b', 2)}>+2▶</button></span>
          </div>
        </li>;
      })}</ul>}
      <Fold title="Opciones de video">
        <p className="sc-note">Orientación</p><Seg value={fmt} onChange={setFmt} options={[['h', 'Horizontal 16:9'], ['v', 'Vertical 9:16']]} />
        <p className="sc-note">Calidad (≈ {sizeMB} MB con lo seleccionado)</p><Seg value={quality} onChange={setQuality} options={Object.keys(QUALITY).map((k) => [k, QUALITY[k].name])} />
        <p className="sc-note">Fluidez</p><Seg value={fps} onChange={setFps} options={[[30, '30 fps'], [60, '60 fps (si el dispositivo puede)']]} />
        <p className="sc-note">Encuadre (cuánto campo se ve)</p><Seg value={frame} onChange={setFrame} options={[['near', 'Cerca (llena)'], ['mid', 'Cancha entera (arriba y abajo)'], ['far', 'Imagen completa']]} />
        <p className="sc-note">Cámara</p><Seg value={camera} onChange={setCamera} options={[['follow', 'Sigue el balón (se mueve)'], ['fixed', 'Como lo tengas en pantalla'], ['director', 'Director (prueba)']]} />
        <p className="sc-note">Sonido del juego (patadas, gol, público)</p><Seg value={sound ? 'on' : 'off'} onChange={(v) => setSound(v === 'on')} options={[['on', 'Sí'], ['off', 'No']]} />
        <p className="sc-note">Cámara lenta en los goles</p><Seg value={slow ? 'on' : 'off'} onChange={(v) => setSlow(v === 'on')} options={[['on', 'Sí (repite cada gol a 0,5×)'], ['off', 'No']]} />
        <p className="sc-note">Orden de los clips</p><Seg value={order} onChange={setOrder} options={[['chrono', 'Cronológico'], ['tv', 'Estilo TV (goles al final)']]} />
        <p className="sc-note">Archivo</p><Seg value={container} onChange={setContainer} options={[['mp4', fastOk ? 'MP4 · inmediato' : 'MP4'], ['webm', 'WebM · en tiempo real']]} />
        <p className="sc-note">{container === 'mp4' && fastOk ? 'Se genera de inmediato: la repetición se procesa cuadro a cuadro, sin esperar a que se reproduzca (cuesta una fracción de lo que dura el video).' : ''}{container === 'mp4' && fastOk ? '' : sup.can ? (container === 'mp4' && !sup.mp4 ? 'Este dispositivo no graba MP4: se guardará en WebM.' : 'Grabación disponible en ' + [sup.mp4 && 'MP4', sup.webm && 'WebM'].filter(Boolean).join(' y ') + '.') : 'Este dispositivo no permite grabar video desde la app.'} El sonido y la cámara de director solo van en MP4 inmediato (en WebM en tiempo real no hay sonido).</p>
      </Fold>
      <p className="sc-note">{NOT_DETECTABLE}{nReplays > 1 ? ' Es un partido unido: se graba un video por repetición.' : ''}</p>
      {err && <p className="sc-note warn" role="alert">{err}</p>}
      <button className="sc-btn" disabled={!sel.length || starting || !sup.can} onClick={go}>{starting ? 'Abriendo la repetición…' : 'Generar video de highlights'}</button>
    </Card>
  );
}
