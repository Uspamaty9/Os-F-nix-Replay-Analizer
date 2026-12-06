// BARRA DE EVENTOS del partido (idea de Spike): sobre la barra de tiempo de la repetición se marcan goles, atajadas, bloqueos, ocasiones y contraataques,
// y debajo va el momentum (quién empujó en cada tramo). Tocar una marca salta 3 s antes de la jugada. Todo sale del análisis guardado (mismo detector que los highlights).
import * as db from './db';
import { analyzePart } from './analysis';
import { detectEvents, clockOf } from './hl/events';
import { toast } from './ui';

const MARK = { goal: ['#C89A3D', '⚽', 1], save: ['#4CAF7A', '🧤', 0.8], block: ['#5B8DEF', '■', 0.6], chance: ['#E0803A', '●', 0.7], counter: ['#B06BD6', '»', 0.6] };
const KEY = 'fenixEv'; let timer = null, lastId = null, data = null, loading = false;
const STYLE = '.fx-ev{position:absolute;inset:0;pointer-events:none;z-index:2}.fx-ev canvas{position:absolute;left:0;right:0;bottom:0;width:100%;height:100%;opacity:.55;border-radius:6px}.fx-ev button{position:absolute;top:0;transform:translateX(-50%);pointer-events:auto;border:0;background:transparent;padding:0 3px;min-width:22px;height:100%;font:700 12px/1 Poppins,sans-serif;color:#fff;display:flex;align-items:flex-start;justify-content:center;cursor:pointer;text-shadow:0 1px 2px #000}.fx-ev button i{font-style:normal;display:block;border-radius:8px;padding:0 2px;line-height:14px}';

function momentum(events, len) { // 24 tramos: suma de la importancia de lo que generó cada equipo
  const N = 24, R = new Array(N).fill(0), B = new Array(N).fill(0);
  events.forEach((e) => { const i = Math.max(0, Math.min(N - 1, Math.floor((e.ms / Math.max(1, len)) * N))); const w = (e.importance || 2) + (e.type === 'goal' ? 3 : 0); if (e.team === 'R') R[i] += w; else B[i] += w; });
  return { R, B, max: Math.max(1, ...R, ...B) };
}
function draw(cv, mo) {
  const g = cv.getContext('2d'); const W = cv.width = Math.max(200, cv.clientWidth || 300), H = cv.height = Math.max(20, cv.clientHeight || 28); g.clearRect(0, 0, W, H); const mid = H * 0.55, bw = W / mo.R.length;
  mo.R.forEach((v, i) => { g.fillStyle = '#E5484D'; const h = (v / mo.max) * (mid - 2); g.fillRect(i * bw + 1, mid - h, bw - 2, h); });
  mo.B.forEach((v, i) => { g.fillStyle = '#3E8EF7'; const h = (v / mo.max) * (H - mid - 2); g.fillRect(i * bw + 1, mid, bw - 2, h); });
}
function mount(tb, ev, len) {
  let st = document.getElementById('fx-ev-style'); if (!st) { st = document.createElement('style'); st.id = 'fx-ev-style'; st.textContent = STYLE; document.head.appendChild(st); }
  const old = tb.querySelector('.fx-ev'); if (old) old.remove();
  if (getComputedStyle(tb).position === 'static') tb.style.position = 'relative';
  const box = document.createElement('div'); box.className = 'fx-ev'; box.setAttribute('data-id', String(lastId));
  const cv = document.createElement('canvas'); box.appendChild(cv); tb.appendChild(box);
  draw(cv, momentum(ev, len));
  ev.filter((e) => MARK[e.type]).forEach((e) => {
    const [col, ico, sz] = MARK[e.type]; const b = document.createElement('button'); b.type = 'button'; b.style.left = Math.max(1, Math.min(99, (e.ms / len) * 100)) + '%';
    const txt = (e.label || e.type) + ' · ' + (e.clock || clockOf(e.tick || 0)) + (e.who ? ' · ' + e.who : ''); b.title = txt; b.setAttribute('aria-label', txt);
    b.innerHTML = '<i style="background:' + (e.team === 'R' ? '#E5484D' : '#3E8EF7') + ';border:1.5px solid ' + col + ';font-size:' + Math.round(8 + sz * 5) + 'px">' + ico + '</i>';
    const go = (x) => { x.stopPropagation(); x.preventDefault(); const rep = window.__fenixRep; if (rep) { rep.seek(Math.max(0, e.ms - 3000)); toast(txt); } };
    b.addEventListener('pointerdown', (x) => x.stopPropagation()); b.addEventListener('mousedown', (x) => x.stopPropagation()); b.addEventListener('click', go); box.appendChild(b);
  });
}
async function tick() {
  try {
    const id = window.__fenixCurrentId; const rep = window.__fenixRep; const tb = document.querySelector('.replay-controls-view .timebar');
    if (!id || !rep || !rep.len || !tb) { if (!tb) lastId = null; return; }
    if (tb.querySelector('.fx-ev') && lastId === id && tb.querySelector('.fx-ev').getAttribute('data-id') === String(id)) return;
    if (loading) return; loading = true;
    try {
      if (!data || data.id !== id) { const rec = await db.get('matches', id); const part = rec && rec.parts && rec.parts[rec.partIdx]; data = part ? { id, events: detectEvents(part, analyzePart(part)).events } : { id, events: [] }; }
      lastId = id; if (data.events.length) mount(tb, data.events, rep.len);
    } finally { loading = false; }
  } catch (e) { loading = false; /* la barra de eventos nunca debe romper la repetición */ }
}
export function installEventBar() { if (timer) return; void KEY; timer = setInterval(tick, 900); }
try { window.__fenixEventBar = { install: installEventBar }; } catch (e) { /* sin ventana */ }
