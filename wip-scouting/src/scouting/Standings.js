// Apartado «Clasificación»: tabla de la liga elegida, bonita y sin scroll lateral; se actualiza pegando el texto de nuevo.
import React, { useState } from 'react';
import * as db from './db';
import { Card, Empty, toast, useConfirm } from './ui';
import { ownTeamId, teamName } from './model';
import StandingsImport from './StandingsImport';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sgn = (n) => (n > 0 ? '+' + n : String(n));

export default function Standings({ model, nav }) {
  const withTable = model.competitions.filter((c) => c.imported && c.imported.rows && c.imported.rows.length);
  const [sel, setSel] = useState(''); const [imp, setImp] = useState(null); const [confirm, confirmEl] = useConfirm();
  if (!model.competitions.length) return <div className="sc-view"><Card title="Clasificación"><Empty>Primero crea una liga en Equipo → Competiciones. Luego pega aquí su clasificación como texto.</Empty><button className="sc-btn" onClick={() => nav('teams', {})}>Ir a Equipo</button></Card></div>;
  const comp = model.competitions.find((c) => c.id === sel) || withTable[0] || model.competitions[0];
  const t = comp.imported && comp.imported.rows && comp.imported.rows.length ? comp.imported : null;
  const me = norm(teamName(model, ownTeamId(model), ''));
  const isMe = (n) => { const x = norm(n); return !!me && (x === me || x.includes(me) || me.includes(x)); };
  const has = (k) => t && t.cols.includes(k);
  async function remove() { if (!(await confirm('¿Quitar la clasificación de «' + comp.name + '»?'))) return; const { imported, ...rest } = comp; await db.put('competitions', { ...rest, updatedAt: Date.now() }); toast('Clasificación quitada'); }
  return (
    <div className="sc-view">
      {model.competitions.length > 1 && <div className="sc-chips all">{model.competitions.map((c) => <button key={c.id} className={'sc-chip' + (c.id === comp.id ? ' on' : '')} onClick={() => setSel(c.id)}>{c.name}</button>)}</div>}
      <section className="st-hero">
        <div><small>Clasificación</small><h2>{comp.name}</h2>{t && t.at ? <small className="st-up">Actualizada el {new Date(t.at).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}</small> : null}</div>
        <button className="sc-btn" onClick={() => setImp(comp)}>{t ? 'Actualizar' : 'Pegar clasificación'}</button>
      </section>
      {!t ? <Card><Empty>Esta liga aún no tiene clasificación. Pega el texto de la tabla (una línea por equipo) y la app la ordena sola.</Empty></Card> : <>
        <ol className="st-list">
          {t.rows.map((r, i) => { const v = r.v; const tot = (v.g || 0) + (v.e || 0) + (v.p || 0);
            return (
              <li key={i} className={'st-row' + (isMe(r.name) ? ' me' : '') + (i < 3 ? ' top' + (i + 1) : '')}>
                <span className="st-pos">{i + 1}</span>
                <div className="st-mid">
                  <b>{r.name}</b>
                  <span className="st-stats">{has('pj') && <span>PJ <u>{v.pj != null ? v.pj : '·'}</u></span>}{has('g') && <span className="w">G <u>{v.g != null ? v.g : '·'}</u></span>}{has('e') && <span className="d">E <u>{v.e != null ? v.e : '·'}</u></span>}{has('p') && <span className="l">P <u>{v.p != null ? v.p : '·'}</u></span>}{has('gf') && <span>GF <u>{v.gf != null ? v.gf : '·'}</u></span>}{has('gc') && <span>GC <u>{v.gc != null ? v.gc : '·'}</u></span>}{has('dg') && <span>DG <u>{v.dg != null ? sgn(v.dg) : '·'}</u></span>}</span>
                  {tot > 0 && <i className="st-bar"><u className="w" style={{ width: (v.g || 0) / tot * 100 + '%' }} /><u className="d" style={{ width: (v.e || 0) / tot * 100 + '%' }} /><u className="l" style={{ width: (v.p || 0) / tot * 100 + '%' }} /></i>}
                </div>
                {has('pts') && <span className="st-pts"><b>{v.pts != null ? v.pts : '·'}</b><small>pts</small></span>}
              </li>); })}
        </ol>
        <div className="sc-row wrap"><button className="sc-btn small ghost danger" onClick={remove}>Quitar clasificación</button></div>
      </>}
      {imp && <StandingsImport comp={imp} onClose={() => setImp(null)} />}
      {confirmEl}
    </div>
  );
}
