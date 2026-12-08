// Clasificación propia: se pega como texto (una línea por equipo), se revisa y se guarda; se puede actualizar pegando de nuevo.
import React, { useMemo, useState } from 'react';
import * as db from './db';
import { Sheet, Select, toast } from './ui';
import { parseRows, guessLayout, buildTable, LAYOUTS, COL_LABEL } from './ocr';

const LAB = { pj: 'PJ', g: 'PG', e: 'PE', p: 'PP', gf: 'GF', gc: 'GC', dg: 'DG', pts: 'Pts' };
// La tabla guardada → texto editable, para actualizarla cambiando solo lo que cambió.
const toText = (t) => (t && t.rows ? t.rows.map((r, i) => (i + 1) + '. ' + r.name + ' | ' + t.cols.filter((k) => LAB[k] && r.v[k] != null).map((k) => LAB[k] + ': ' + (k === 'dg' && r.v[k] > 0 ? '+' : '') + r.v[k]).join(' | ')).join('\n') : '');

export function ImportedTable({ comp, onChange }) {
  const t = comp.imported; if (!t || !t.rows || !t.rows.length) return null;
  const keys = t.cols;
  return (
    <div><h4>Clasificación</h4>
      <div className="sc-scrollx"><table className="sc-table"><thead><tr><th>#</th><th>Equipo</th>{keys.map((k) => <th key={k}>{COL_LABEL[k] || '·'}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.name}</td>{keys.map((k) => <td key={k}>{k === 'pts' ? <b>{r.v[k] == null ? '·' : r.v[k]}</b> : (r.v[k] == null ? '·' : r.v[k])}</td>)}</tr>)}</tbody></table></div>
      <div className="sc-row wrap" style={{ marginTop: 8 }}><button className="sc-btn small ghost" onClick={() => onChange('edit')}>Actualizar clasificación</button><button className="sc-btn small ghost danger" onClick={() => onChange('del')}>Quitar</button></div>
    </div>
  );
}

export default function StandingsImport({ comp, onClose }) {
  const [raw, setRaw] = useState(toText(comp.imported)); const [layoutId, setLayoutId] = useState('');
  const rows = useMemo(() => { const r = parseRows(raw); return r.length ? r : null; }, [raw]);
  const layout = useMemo(() => (rows ? LAYOUTS.find((l) => l.id === layoutId) || guessLayout(rows) : null), [rows, layoutId]);
  const table = useMemo(() => (rows && layout ? buildTable(rows, layout) : []), [rows, layout]);
  async function save() {
    if (!table.length) return;
    await db.put('competitions', { ...comp, imported: { cols: layout.keys, rows: table.map((r) => ({ name: r.name.trim(), v: r.v })), at: Date.now() }, updatedAt: Date.now() }); toast('Clasificación guardada'); onClose();
  }
  return (
    <Sheet title="Clasificación" onClose={onClose} foot={<><button className="sc-btn ghost" onClick={onClose}>Cancelar</button><button className="sc-btn" disabled={!table.length} onClick={save}>Guardar</button></>}>
      <div className="sc-form">
        <p className="sc-note" style={{ marginTop: 0 }}>Pega la clasificación de «{comp.name}» como texto, una línea por equipo. Para actualizarla, cambia o pega de nuevo el texto y guarda.</p>
        <textarea rows={9} placeholder={'1. Boca de Cali | PJ: 1 | PG: 1 | PE: 0 | PP: 0 | GF: 7 | GC: 0 | DG: +7 | Pts: 3\n2. Os Fênix | PJ: 1 | PG: 0 | PE: 0 | PP: 1 | GF: 0 | GC: 7 | DG: -7 | Pts: 0'} value={raw} onChange={(e) => { setRaw(e.target.value); setLayoutId(''); }} style={{ width: '100%' }} />
        {rows && <>
          <Select label="Columnas (si no son las de tu texto)" value={layout.id} onChange={setLayoutId} options={LAYOUTS.map((l) => [l.id, l.label])} />
          <div className="sc-scrollx"><table className="sc-table"><thead><tr><th>#</th><th>Equipo</th>{layout.keys.map((k) => <th key={k}>{COL_LABEL[k] || '·'}</th>)}</tr></thead>
            <tbody>{table.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.name}</td>{layout.keys.map((k) => <td key={k}>{k === 'pts' ? <b>{r.v[k] == null ? '·' : r.v[k]}</b> : (r.v[k] == null ? '·' : r.v[k])}</td>)}</tr>)}</tbody></table></div>
        </>}
      </div>
    </Sheet>
  );
}
