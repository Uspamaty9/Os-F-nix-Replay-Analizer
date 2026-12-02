// Marcas propias durante la repetición: guardas el instante (con nota) y saltas a él luego. Se guardan en el dispositivo por repetición.
// Usa window.__fenixRep (parche game2-posicion): t = posición en ms, len = duración total, seek(t) = ir a ese instante.
import { iconSvg } from './icons';

const KEY = 'fenix.marks.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function mountMarks(host) {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'rb-btn rb-mark'; btn.setAttribute('aria-label', 'Marcas de la repetición'); btn.innerHTML = iconSvg('flag', 22);
  const pop = document.createElement('div'); pop.className = 'rb-marks'; pop.hidden = true;
  const stop = (e) => e.stopPropagation();
  [btn, pop].forEach((el) => { el.addEventListener('pointerdown', stop); el.addEventListener('touchstart', stop, { passive: true }); el.addEventListener('click', stop); });
  const key = () => { const r = window.__fenixRep; return r && r.len ? String(Math.round(r.len)) : ''; };
  const list = () => { const k = key(); return k ? (read()[k] || []) : []; };
  const save = (l) => { const k = key(); if (!k) return; const o = read(); o[k] = l; write(o); };
  function render() {
    const l = list().sort((a, b) => a.t - b.t); const r = window.__fenixRep;
    pop.innerHTML = '<div class="mk-h"><b>Marcas</b><button type="button" data-a="close" aria-label="Cerrar">✕</button></div>' +
      '<button type="button" class="mk-add" data-a="add">+ Marcar aquí' + (r ? ' (' + mmss(r.t) + ')' : '') + '</button>' +
      (l.length ? '<ul>' + l.map((m) => '<li data-id="' + m.id + '"><button type="button" class="mk-go" data-a="go">' + mmss(m.t) + '</button><input value="' + esc(m.label || '') + '" maxlength="40" placeholder="Nota (gol, error, jugada…)" aria-label="Nota de la marca"><button type="button" class="mk-x" data-a="del" aria-label="Borrar marca">✕</button></li>').join('') + '</ul>' : '<p>Toca «Marcar aquí» durante la repetición para guardar el instante y volver a él después.</p>') +
      '<small>Volver atrás en la repetición puede tardar: el motor la reproduce de nuevo hasta ese punto.</small>';
  }
  btn.addEventListener('click', () => { pop.hidden = !pop.hidden; if (!pop.hidden) render(); });
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const a = b.dataset.a; const li = b.closest('li'); const id = li && li.dataset.id; const r = window.__fenixRep;
    if (a === 'close') pop.hidden = true;
    else if (a === 'add' && r) { const l = list(); l.push({ id: 'm' + Date.now().toString(36), t: Math.round(r.t), label: '' }); save(l); render(); }
    else if (a === 'go' && r) { const m = list().find((x) => x.id === id); if (m) { r.seek(m.t); pop.hidden = true; } }
    else if (a === 'del') { save(list().filter((x) => x.id !== id)); render(); }
  });
  pop.addEventListener('change', (e) => { const li = e.target.closest('li'); if (!li) return; save(list().map((m) => (m.id === li.dataset.id ? { ...m, label: e.target.value.trim() } : m))); });
  host.appendChild(btn); host.appendChild(pop);
  return { destroy() { btn.remove(); pop.remove(); } };
}
