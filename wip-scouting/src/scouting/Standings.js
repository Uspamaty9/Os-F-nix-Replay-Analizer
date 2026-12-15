// Apartado «Clasificación»: tabla de la liga elegida, bonita y sin scroll lateral; se actualiza pegando el texto de nuevo.
import React, { useState } from 'react';
import * as db from './db';
import { Card, Empty, toast, useConfirm } from './ui';
import { ownTeamId, teamName } from './model';
import StandingsImport from './StandingsImport';
import { COL_LABEL } from './ocr';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sgn = (n) => (n > 0 ? '+' + n : String(n));

export default function Standings({ model, nav }) {
  const withTable = model.competitions.filter((c) => c.imported && c.imported.rows && c.imported.rows.length);
  const [sel, setSel] = useState(''); const [imp, setImp] = useState(null); const [confirm, confirmEl] = useConfirm();
  if (!model.competitions.length) return <div className="sc-view"><Card title="Clasificación"><Empty>Primero crea un torneo en la pestaña «Mis torneos». Luego pega aquí su clasificación como texto.</Empty><button className="sc-btn" onClick={() => nav('teams', {})}>Ir a Equipo</button></Card></div>;
  const comp = model.competitions.find((c) => c.id === sel) || withTable[0] || model.competitions[0];
  const t = comp.imported && comp.imported.rows && comp.imported.rows.length ? comp.imported : null;
  const me = norm(teamName(model, ownTeamId(model), ''));
  const isMe = (n) => { const x = norm(n); return !!me && (x === me || x.includes(me) || me.includes(x)); };
  async function remove() { if (!(await confirm('¿Quitar la clasificación de «' + comp.name + '»?'))) return; const { imported, ...rest } = comp; await db.put('competitions', { ...rest, updatedAt: Date.now() }); toast('Clasificación quitada'); }
  return (
    <div className="sc-view">
      {model.competitions.length > 1 && <div className="sc-chips all">{model.competitions.map((c) => <button key={c.id} className={'sc-chip' + (c.id === comp.id ? ' on' : '')} onClick={() => setSel(c.id)}>{c.name}</button>)}</div>}
      <section className="st-hero">
        <div><small>Clasificación</small><h2>{comp.name}</h2>{t && t.at ? <small className="st-up">Actualizada el {new Date(t.at).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}</small> : null}</div>
        <button className="sc-btn" onClick={() => setImp(comp)}>{t ? 'Actualizar' : 'Pegar clasificación'}</button>
      </section>
      {!t ? <Card><Empty>Esta liga aún no tiene clasificación. Pega el texto de la tabla (una línea por equipo) y la app la ordena sola.</Empty></Card> : <>
        <div className="st-wrap"><table className="st-table">
          <thead><tr><th className="pos">#</th><th className="nm">Equipo</th>{t.cols.map((k) => <th key={k} className={k === 'pts' ? 'pts' : ''}>{COL_LABEL[k] || '·'}</th>)}</tr></thead>
          <tbody>{t.rows.map((r, i) => <tr key={i} className={(isMe(r.name) ? 'me ' : '') + (i < 3 ? 'top' + (i + 1) : '')}>
            <td className="pos"><span>{i + 1}</span></td><td className="nm">{r.name}</td>
            {t.cols.map((k) => { const x = r.v[k]; return <td key={k} className={k === 'pts' ? 'pts' : k === 'g' ? 'w' : k === 'p' ? 'l' : ''}>{x == null ? '·' : k === 'dg' ? sgn(x) : x}</td>; })}
          </tr>)}</tbody>
        </table></div>
        <div className="sc-row wrap"><button className="sc-btn small ghost danger" onClick={remove}>Quitar clasificación</button></div>
      </>}
      {imp && <StandingsImport comp={imp} onClose={() => setImp(null)} />}
      {confirmEl}
    </div>
  );
}
