// Importar una clasificación desde una captura: la app la lee sola (sin internet) y deja corregirla antes de guardarla.
import React, { useMemo, useState } from 'react';
import * as db from './db';
import { Sheet, Select, Empty, pickFile, toast } from './ui';
import { readText, parseRows, guessLayout, buildTable, LAYOUTS, COL_LABEL } from './ocr';


export function ImportedTable({ comp, onChange }) {
  const t = comp.imported; if (!t || !t.rows || !t.rows.length) return null;
  const keys = t.cols;
  return (
    <div><h4>Clasificación propia <small className="sc-sub">(desde imagen)</small></h4>
      <div className="sc-scrollx"><table className="sc-table"><thead><tr><th>#</th><th>Equipo</th>{keys.map((k) => <th key={k}>{COL_LABEL[k] || "·"}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.name}</td>{keys.map((k) => <td key={k}>{k === 'pts' ? <b>{r.v[k] == null ? '·' : r.v[k]}</b> : (r.v[k] == null ? '·' : r.v[k])}</td>)}</tr>)}</tbody></table></div>
      <div className="sc-row wrap" style={{ marginTop: 8 }}><button className="sc-btn small ghost" onClick={() => onChange('edit')}>Cambiar imagen</button><button className="sc-btn small ghost danger" onClick={() => onChange('del')}>Quitar</button></div>
    </div>
  );
}

export default function StandingsImport({ comp, onClose }) {
  const [busy, setBusy] = useState(false); const [prog, setProg] = useState(0); const [rows, setRows] = useState(null); const [hk, setHk] = useState(null); const [layoutId, setLayoutId] = useState(''); const [err, setErr] = useState(''); const [raw, setRaw] = useState('');
  const auto = useMemo(() => (hk && hk.length ? guessLayout(rows || [], hk) : null), [hk, rows]);
  const layout = useMemo(() => (rows ? (layoutId === 'auto' && auto ? auto : LAYOUTS.find((l) => l.id === layoutId)) || auto || guessLayout(rows) : null), [rows, layoutId, auto]);
  const table = useMemo(() => (rows && layout ? buildTable(rows, layout) : []), [rows, layout]);
  async function pick() {
    const f = await pickFile('image/*'); if (!f) return; setBusy(true); setErr(''); setProg(0);
    try { const res = await readText(f, setProg); setRaw(res.text); const tx = parseRows(res.text); const sr = res.symRows || []; const r = sr.length >= 2 && sr.length >= tx.length - 1 ? sr : tx; setHk(r === sr ? res.keys || null : null); if (!r.length) setErr('No encontré filas con nombre y números. Prueba con una captura más recta y grande, o pega el texto abajo.'); setRows(r); setLayoutId(''); }
    catch (e) { setErr(String((e && e.message) || e)); } finally { setBusy(false); }
  }
  const setName = (i, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, name: v } : r)));
  const setNum = (i, k, v) => setRows((rs) => rs.map((r, j) => { if (j !== i) return r; const keys = layout.keys; const n = r.nums.slice(-keys.length); while (n.length < keys.length) n.unshift(0); n[keys.indexOf(k)] = v === '' || v === '-' ? 0 : parseInt(v, 10) || 0; return { ...r, nums: n }; }));
  async function save() {
    if (!table.length) return;
    await db.put('competitions', { ...comp, imported: { cols: layout.keys, rows: table.map((r) => ({ name: r.name.trim(), v: r.v })), at: Date.now() }, updatedAt: Date.now() }); toast('Clasificación guardada'); onClose();
  }
  return (
    <Sheet title="Clasificación desde imagen" onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" disabled={!table.length} onClick={save}>Guardar</button></>}>
      <div className="sc-form">
        <p className="sc-note" style={{ marginTop: 0 }}>Elige una captura de la tabla de posiciones. La app la lee en el teléfono (sin internet), tú corriges lo que haga falta y se guarda como la clasificación propia de «{comp.name}».</p>
        <button className="sc-btn" disabled={busy} onClick={pick}>{busy ? 'Leyendo… ' + Math.round(prog * 100) + ' %' : rows ? 'Elegir otra imagen' : 'Elegir imagen'}</button>
        {err && <p className="sc-note" style={{ color: '#E56B6F' }}>{err}</p>}
        {rows && !!rows.length && <>
          <Select label="Columnas de la tabla" value={layout.id} onChange={setLayoutId} options={(auto ? [['auto', auto.label]] : []).concat(LAYOUTS.map((l) => [l.id, l.label]))} />
          <div className="sc-scrollx"><table className="sc-table"><thead><tr><th>#</th><th>Equipo</th>{layout.keys.map((k) => <th key={k}>{COL_LABEL[k] || "·"}</th>)}</tr></thead>
            <tbody>{table.map((r, i) => { const idx = rows.findIndex((x) => x.name === r.name); return <tr key={i} style={r.ok ? null : { outline: '1px solid #E56B6F' }}><td>{i + 1}</td><td><input className="sc-input" style={{ minWidth: 120 }} value={r.name} onChange={(e) => setName(idx, e.target.value)} /></td>{layout.keys.map((k) => <td key={k}><input className="sc-input" inputMode="numeric" style={{ width: 46, padding: '6px 4px', textAlign: 'center' }} value={r.v[k] == null ? '' : r.v[k]} onChange={(e) => setNum(idx, k, e.target.value)} /></td>)}</tr>; })}</tbody></table></div>
          <p className="sc-note">Las filas con borde rojo tienen distinta cantidad de números que las demás: revísalas. Si las columnas no coinciden, cambia «Columnas de la tabla».</p>
        </>}
        <details open><summary className="sc-sub">Pegar el texto (también con etiquetas: «1. Equipo | PJ: 1 | PG: 1 …»)</summary><textarea rows={5} placeholder={'1 Boca de cali 1 1 0 0 7 0 7 3\n2 Os Fênix 1 0 0 1 0 7 -7 0'} value={raw} onChange={(e) => { setRaw(e.target.value); const r = parseRows(e.target.value); setHk(null); setRows(r.length ? r : null); setLayoutId(''); }} style={{ width: '100%' }} /></details>
        {!rows && !busy && !err && <Empty small>Aún no hay datos.</Empty>}
      </div>
    </Sheet>
  );
}
