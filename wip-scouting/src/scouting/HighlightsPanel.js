// Panel de HIGHLIGHTS: estado del análisis, eventos detectados, selección de clips, opciones de video y generación.
import React, { useMemo, useState } from 'react';
import { Card, Seg, Fold, toast, askExport, slug } from './ui';
import { detectEvents, TYPES, NOT_DETECTABLE } from './hl/events';
import { selectClips, optionsFor, MODES, totalSeconds } from './hl/select';
import { startHighlights, previewClip, recorderSupport, QUALITY } from './hlRunner';

const TYPE_KEYS = ['goal', 'save', 'chance', 'counter', 'attack', 'combo', 'block', 'shot'];
const fmtS = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function Stepper({ label, value, onChange, min, max, step, unit }) {
  return <div className="sc-field"><span>{label}</span><div className="sc-row"><button className="sc-btn small ghost" aria-label="menos" onClick={() => onChange(Math.max(min, +(value - step).toFixed(1)))}>−</button><b style={{ minWidth: 64, textAlign: 'center' }}>{value}{unit}</b><button className="sc-btn small ghost" aria-label="más" onClick={() => onChange(Math.min(max, +(value + step).toFixed(1)))}>+</button></div></div>;
}

export default function HighlightsPanel({ model, m, rn, bn, openReplay }) {
  const { rec, an } = m; const part = rec.parts[rec.partIdx];
  const [mode, setMode] = useState('best'); const [custom, setCustom] = useState({ types: ['goal', 'save', 'chance'], maxClips: 10, maxSeconds: 120, pre: 5, post: 3, team: 'both' });
  const [fmt, setFmt] = useState('h'); const [quality, setQuality] = useState('hd'); const [container, setContainer] = useState('webm');
  const [off, setOff] = useState({}); const [err, setErr] = useState(''); const [starting, setStarting] = useState(false);
  const det = useMemo(() => { try { return detectEvents(part, an); } catch (e) { return { events: [], counts: {}, exact: false, notes: [], error: String((e && e.message) || e) }; } }, [part, an]);
  const opts = useMemo(() => optionsFor(mode, custom), [mode, custom]);
  const repLens = null; const clips = useMemo(() => selectClips(det.events, opts, repLens), [det, opts]);
  const sel = clips.filter((c) => !off[c.id]); const secs = totalSeconds(sel.map((c) => Object.assign({}, c, { selected: true })));
  const sup = useMemo(() => recorderSupport(), []);
  const nReplays = rec.replayIds && rec.replayIds.length > 1 ? rec.replayIds.length : 1;
  const setC = (p) => setCustom((c) => Object.assign({}, c, p));
  async function go() {
    setErr(''); if (starting) return;
    if (!sel.length) { setErr('No hay clips seleccionados. Elige al menos una jugada.'); return; }
    if (!sup.can) { setErr('Este dispositivo no permite grabar video desde la app.'); return; }
    if (!(await askExport('Se abrirá la repetición REAL y se grabarán ' + sel.length + ' clips (~' + fmtS(secs) + ' de video, ' + QUALITY[quality].name + (fmt === 'v' ? ' vertical' : ' horizontal') + '). Se graba en tiempo real: deja la app abierta y en pantalla hasta que termine. Al final podrás verlo antes de guardarlo.', 'Sí, grabar'))) return;
    setStarting(true);
    const r = startHighlights({ clips: sel.map((c) => Object.assign({}, c, { selected: true })), rec, name: slug(rn + '-' + bn), openReplay, names: { R: rn, B: bn }, opts: { fmt, quality, container } });
    if (r && r.error) { setErr(r.error); toast(r.error); }
    setStarting(false);
  }
  const typeCounts = TYPE_KEYS.filter((k) => det.counts[k]).map((k) => det.counts[k] + ' ' + TYPES[k].short.toLowerCase()).join(' · ');
  if (!part || !part.kicks || !part.kicks.length) return <Card title="Highlights"><p className="sc-note">Esta repetición no tiene jugadas guardadas. Ábrela de nuevo para analizarla otra vez.</p></Card>;
  return (
    <Card title="Highlights" right={<span className="sc-sub">{sel.length}/{clips.length} clips · ~{fmtS(secs)}</span>}>
      <p className="sc-note"><b>Análisis:</b> {det.error ? 'falló (' + det.error + ')' : typeCounts ? typeCounts : 'sin jugadas detectables'}. {det.exact ? 'Sincronía exacta con la repetición.' : <span className="warn">Esta repetición se analizó con una versión anterior: los tiempos son aproximados. Ábrela de nuevo para volver a analizarla y sincronizar los clips con exactitud.</span>}</p>
      <Seg value={mode} onChange={setMode} options={MODES} />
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
          <button className="sc-btn small ghost" onClick={() => previewClip({ clip: c, rec, openReplay })}>Ver</button>
        </li>;
      })}</ul>}
      <Fold title="Opciones de video">
        <p className="sc-note">Orientación</p><Seg value={fmt} onChange={setFmt} options={[['h', 'Horizontal 16:9'], ['v', 'Vertical 9:16']]} />
        <p className="sc-note">Calidad</p><Seg value={quality} onChange={setQuality} options={Object.keys(QUALITY).map((k) => [k, QUALITY[k].name])} />
        <p className="sc-note">Archivo</p><Seg value={container} onChange={setContainer} options={[['webm', 'WebM'], ['mp4', 'MP4']]} />
        <p className="sc-note">{sup.can ? (container === 'mp4' && !sup.mp4 ? 'Este dispositivo no graba MP4: se guardará en WebM.' : 'Grabación disponible en ' + [sup.mp4 && 'MP4', sup.webm && 'WebM'].filter(Boolean).join(' y ') + '.') : 'Este dispositivo no permite grabar video desde la app.'} El video no lleva audio.</p>
      </Fold>
      <p className="sc-note">{NOT_DETECTABLE}{nReplays > 1 ? ' Es un partido unido: se graba un video por repetición.' : ''}</p>
      {err && <p className="sc-note warn" role="alert">{err}</p>}
      <button className="sc-btn" disabled={!sel.length || starting || !sup.can} onClick={go}>{starting ? 'Abriendo la repetición…' : 'Generar video de highlights'}</button>
    </Card>
  );
}
