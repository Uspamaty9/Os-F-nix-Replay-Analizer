// Marcas propias durante la repetición: guardas el instante (con nota) y saltas a él luego. Se guardan en el dispositivo por repetición.
// Usa window.__fenixRep (parche game2-posicion): t = posición en ms, len = duración total, seek(t) = ir a ese instante.
import { iconSvg } from './icons';

const KEY = 'fenix.marks.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };
export const MARK_CATS = [['', 'Sin categoría'], ['gol', 'Gol'], ['error-def', 'Error defensivo'], ['ocasion', 'Ocasión perdida'], ['buena', 'Buena jugada'], ['perdida', 'Pérdida de balón'], ['posic', 'Error de posicionamiento'], ['destacada', 'Jugada destacada']];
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
      (l.length ? '<ul>' + l.map((m) => '<li data-id="' + m.id + '"><button type="button" class="mk-go" data-a="go">' + mmss(m.t) + '</button><div class="mk-f"><input data-f="label" value="' + esc(m.label || '') + '" maxlength="40" placeholder="Nombre de la marca" aria-label="Nombre de la marca"><select data-f="cat" aria-label="Categoría">' + MARK_CATS.map((c) => '<option value="' + c[0] + '"' + ((m.cat || '') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select><input data-f="desc" value="' + esc(m.desc || '') + '" maxlength="120" placeholder="Descripción (opcional)" aria-label="Descripción"></div><button type="button" class="mk-x" data-a="del" aria-label="Borrar marca">✕</button></li>').join('') + '</ul>' : '<p>Toca «Marcar aquí» durante la repetición para guardar el instante y volver a él después.</p>') +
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
  pop.addEventListener('change', (e) => { const li = e.target.closest('li'); if (!li) return; const f = e.target.dataset.f; if (!f) return; save(list().map((m) => (m.id === li.dataset.id ? { ...m, [f]: e.target.value.trim() } : m))); });
  // Partidos unidos: anterior / siguiente repetición con la posición actual («Parte 2 de 3»)
  const nav = document.createElement('div'); nav.className = 'rb-part'; nav.hidden = true;
  nav.innerHTML = '<button type="button" data-d="-1" aria-label="Repetición anterior">‹</button><span></span><button type="button" data-d="1" aria-label="Repetición siguiente">›</button>';
  ['pointerdown', 'touchstart', 'click'].forEach((ev) => nav.addEventListener(ev, stop, ev === 'touchstart' ? { passive: true } : undefined));
  nav.addEventListener('click', (e) => { const b = e.target.closest('button[data-d]'); if (b) window.dispatchEvent(new CustomEvent('fenix-replay-step', { detail: { d: Number(b.dataset.d) } })); });
  const tick = () => { const pl = window.__fenixPlaylist; nav.hidden = !(pl && pl.ids && pl.ids.length > 1); if (nav.hidden) return; nav.querySelector('span').textContent = 'Parte ' + (pl.i + 1) + ' de ' + pl.ids.length; nav.querySelector('[data-d="-1"]').disabled = pl.busy || pl.i <= 0; nav.querySelector('[data-d="1"]').disabled = pl.busy || pl.i >= pl.ids.length - 1; };
  const iv = setInterval(tick, 400); tick();
  host.appendChild(btn); host.appendChild(pop); host.appendChild(nav);
  return { destroy() { clearInterval(iv); btn.remove(); pop.remove(); nav.remove(); } };
}
