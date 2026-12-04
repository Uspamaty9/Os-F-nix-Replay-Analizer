/* global VideoEncoder */
// Highlights REALES: abre la repetición verdadera en el motor, salta a cada jugada elegida y graba el propio canvas del juego.
// Usa window.__fenixRep (parche game2-posicion): t (ms), len (ms), seek(t), me (motor: Fd = destino de salto, pl = velocidad).
// El video se graba de corrido: entre jugadas el grabador se PAUSA mientras el motor salta, así el archivo solo trae las jugadas.
import { saveFile, toast } from './ui';
import * as db from './db';
import { analyzePart } from './analysis';
import { pickClips } from './highlights';
import { openSession, FAST_SIZE } from './hlfast';
import { ownTeamId } from './model';

const MIMES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let busy = false, timer = null;
const stamp = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };

function overlay() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;display:flex;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:rgba(17,17,17,.92);border:1px solid #C89A3D;color:#fff;font:600 13px Poppins,sans-serif;max-width:92vw';
  const txt = document.createElement('span'); const b = document.createElement('button'); b.textContent = 'Cancelar'; b.style.cssText = 'border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:8px;padding:6px 10px;font:inherit';
  el.appendChild(txt); el.appendChild(b); document.body.appendChild(el);
  return { set: (s) => { txt.textContent = s; }, onCancel: (f) => { b.onclick = f; }, remove: () => el.remove() };
}

function paint(g, W, H, canvas, cur, job) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const sw = canvas.width || 1, sh = canvas.height || 1; const k = Math.min(W / sw, H / sh); const dw = sw * k, dh = sh * k;
    try { g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (W - dw) / 2, (H - dh) / 2, dw, dh); } catch (e) { /* sin copia posible */ }
    if (cur) {
      const col = cur.type === 'goal' ? '#C89A3D' : cur.type === 'save' ? '#4CAF7A' : cur.type === 'block' ? '#5B8DEF' : cur.type === 'chance' ? '#E56B6F' : cur.type === 'attack' ? '#F29E4C' : '#9aa0a6';
      g.fillStyle = 'rgba(10,10,10,.78)'; g.fillRect(24, 22, 340, 84); g.fillStyle = col; g.fillRect(24, 22, 8, 84);
      g.fillStyle = '#fff'; g.font = '800 30px Poppins, Arial, sans-serif'; g.fillText(cur.label, 46, 58); g.font = '600 20px Poppins, Arial, sans-serif'; g.fillStyle = '#ddd'; g.fillText((cur.clock || '') + (cur.who ? ' · ' + cur.who : ''), 46, 86);
      if (cur.sc && job.names) { const t = (job.names.R || 'Rojo') + '  ' + cur.sc[0] + ' – ' + cur.sc[1] + '  ' + (job.names.B || 'Azul'); g.font = '800 26px Poppins, Arial, sans-serif'; const w = g.measureText(t).width + 40; g.fillStyle = 'rgba(10,10,10,.78)'; g.fillRect((W - w) / 2, H - 70, w, 46); g.fillStyle = '#fff'; g.fillText(t, (W - w) / 2 + 20, H - 37); }
    }
}

// Camino rápido: se avanza la repetición real cuadro a cuadro (sin esperar al tiempo real) y cada cuadro se codifica con el codificador del dispositivo.
async function runFast(job, item, ui) {
  const rep = window.__fenixRep; const frame = window.__fenixFrame; const host = document.querySelector('.fenix-fit'); const canvas = host && host.parentElement && host.parentElement.querySelector('canvas');
  if (!rep || !frame || !canvas) return 'nofast';
  const { W, H, FPS } = FAST_SIZE; const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
  const ses = await openSession(out); if (!ses) return 'nofast';
  const me = rep.me; const speed0 = me.pl; me.pl = 0; let cancelled = false; ui.onCancel(() => { cancelled = true; });
  const dt = 1000 / FPS; const tick = () => new Promise((r) => setTimeout(r, 0));
  try {
    for (let i = 0; i < item.clips.length && !cancelled; i++) {
      const c = item.clips[i]; const t0 = Math.max(0, c.t0), t1 = Math.min(rep.len - 800, c.t1); if (t1 <= t0) continue;
      ui.set('Jugada ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · buscando el momento…');
      rep.seek(t0); let guard = 0;
      while (!cancelled && guard < 1200 && (me.Fd >= 0 || Math.abs(rep.t - t0) > 200)) { await wait(60); guard++; if (me.Fd < 0 && rep.t < t0 - 200) rep.seek(t0); }
      if (cancelled) break;
      ui.set('Jugada ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · procesando');
      const n = Math.max(1, Math.round((t1 - t0) / dt));
      for (let f = 0; f < n && !cancelled; f++) {
        frame(dt); paint(g, W, H, canvas, c, job); await ses.frame();
        if (f % 12 === 0) await tick();
        if (rep.t >= rep.len - 50) break;
      }
      for (let k = 0; k < 6; k++) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); await ses.frame(); }
    }
  } catch (e) { ses.abort(); me.pl = speed0; throw e; }
  me.pl = speed0;
  if (cancelled) { ses.abort(); return false; }
  const res = await ses.finish(); if (!res || res.bytes.length < 20000) throw new Error('El video salió vacío. Inténtalo de nuevo.');
  await saveFile('Highlights-' + job.name + (job.queue.length > 1 ? '-parte' + (item.part + 1) : '') + '-' + stamp() + '.' + res.ext, res.mime, res.bytes);
  return true;
}

async function runOne(job, item, ui) {
  if (typeof window !== 'undefined' && window.__fenixFrame && typeof VideoEncoder !== 'undefined') { const r = await runFast(job, item, ui); if (r !== 'nofast') return r; }
  const rep = window.__fenixRep; const canvas = (document.querySelector('.fenix-fit') || {}).parentElement && document.querySelector('.fenix-fit').parentElement.querySelector('canvas');
  if (!rep || !canvas || !canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('Este dispositivo no permite grabar video desde la app.');
  const mime = MIMES.find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
  // Se compone en un lienzo HD 1280x720 (con la cancha real centrada y un rótulo de la jugada) y es ese lienzo el que se graba.
  const W = 1280, H = 720; const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); let cur = null, raf = 0, drawing = true;
  const draw = () => {
    if (!drawing) return; paint(g, W, H, canvas, cur, job);
    raf = requestAnimationFrame(draw);
  };
  draw();
  const rec = new MediaRecorder(out.captureStream(30), Object.assign({ videoBitsPerSecond: 10000000 }, mime ? { mimeType: mime } : {}));
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  const me = rep.me; const speed0 = me.pl; me.pl = 1; let cancelled = false; ui.onCancel(() => { cancelled = true; });
  let lock = null; try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } // la pantalla no se apaga mientras graba
  const away = async () => { if (!document.hidden) return 0; const a0 = performance.now(); ui.set('Vuelve a la app para seguir grabando…'); while (document.hidden && !cancelled) await wait(300); try { if (navigator.wakeLock && !lock) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin bloqueo */ } return performance.now() - a0; };
  rec.start(); rec.pause();
  try {
    for (let i = 0; i < item.clips.length && !cancelled; i++) {
      const c = item.clips[i]; cur = c; const t0 = Math.max(0, c.t0), t1 = Math.min(rep.len - 800, c.t1);
      ui.set('Jugada ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · buscando el momento…');
      if (t1 <= t0) continue;
      await away(); rep.seek(t0); let guard = 0;
      while (!cancelled && guard < 1200 && (me.Fd >= 0 || Math.abs(rep.t - t0) > 1500)) { await wait(100); guard++; if (me.Fd < 0 && rep.t < t0 - 1500) { rep.seek(t0); } }
      if (cancelled) break;
      ui.set('Jugada ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · grabando');
      rec.resume(); let w0 = performance.now(); const maxMs = (t1 - t0) * 2 + 8000;
      while (!cancelled && rep.t < t1 && performance.now() - w0 < maxMs) { await wait(100); if (document.hidden) { rec.pause(); w0 += await away(); if (!cancelled) rec.resume(); } }
      rec.pause();
    }
  } finally { me.pl = speed0; drawing = false; cancelAnimationFrame(raf); try { if (lock) lock.release(); } catch (e) { /* ya liberado */ } }
  try { rec.resume(); } catch (e) { /* ya parado */ }
  rec.stop(); await stopped;
  if (cancelled) return false;
  const type = rec.mimeType || mime || 'video/webm'; const blob = new Blob(chunks, { type });
  if (blob.size < 20000) throw new Error('El video salió vacío. Inténtalo de nuevo.');
  const ext = /mp4/.test(type) ? 'mp4' : 'webm';
  await saveFile('Highlights-' + job.name + (job.queue.length > 1 ? '-parte' + (item.part + 1) : '') + '-' + stamp() + '.' + ext, type.split(';')[0], new Uint8Array(await blob.arrayBuffer()));
  return true;
}

// Se llama una vez desde el inicio de la app: vigila si hay un trabajo pendiente y cuando la repetición está lista lo ejecuta.
export function installHlRunner() {
  if (timer) return;
  timer = setInterval(async () => {
    const job = window.__fenixHL; if (!job || busy) return;
    const item = job.queue[0]; if (!item) { window.__fenixHL = null; return; }
    const rep = window.__fenixRep; const host = document.querySelector('.fenix-fit');
    if (window.__fenixCurrentId !== item.replayId || !rep || !host || !rep.len || rep.t == null) return;
    if (!(rep.me.Qb > 200)) return; // espera a que la repetición empiece a avanzar
    busy = true; const ui = overlay(); ui.set(job.auto ? 'Highlights automáticos: preparando…' : 'Preparando highlights…');
    try {
      const ok = await runOne(job, item, ui);
      job.queue.shift();
      if (!ok) { window.__fenixHL = null; toast('Cancelado'); }
      else if (job.queue.length && window.__fenixOpenReplay) { ui.set('Abriendo la siguiente repetición…'); await wait(600); window.__fenixOpenReplay(job.queue[0].replayId); }
      else { window.__fenixHL = null; toast(job.auto ? 'Highlights automáticos guardados' : 'Video de highlights listo'); }
    } catch (e) { window.__fenixHL = null; toast('No se pudo grabar: ' + (e && e.message ? e.message : 'error')); }
    ui.remove(); busy = false;
  }, 700);
}

// Prepara el trabajo (agrupa las jugadas por repetición) y abre la primera.
export function startHighlights({ clips, rec, name, openReplay, names }) {
  const ids = rec.replayIds && rec.replayIds.length ? rec.replayIds : [rec.replayId];
  const part = rec.parts[rec.partIdx]; const offs = part.offs || (ids.length === 1 ? [0] : null);
  if (!offs) return { error: 'Este partido unido se creó antes de esta versión. Deshaz la unión y vuelve a unirlo para sacar highlights reales.' };
  const by = ids.map((id, i) => ({ replayId: id, part: i, clips: [] }));
  clips.forEach((c) => {
    let i = 0; offs.forEach((o, k) => { if (o <= c.t0 + 1) i = k; }); const o = offs[i] || 0; const end = offs[i + 1] != null ? offs[i + 1] : Infinity;
    by[i].clips.push({ t0: ((c.t0 - o) * 1000) / 60, t1: (Math.min(c.t1, end) - o) * 1000 / 60, label: c.label || '', type: c.type, clock: c.main && c.main.t != null ? Math.floor(c.main.t / 3600) + ':' + String(Math.floor(c.main.t / 60) % 60).padStart(2, '0') : '', who: c.main && c.main.who, sc: c.type === 'goal' && c.main && c.main.sc ? c.main.sc : null });
  });
  const queue = by.filter((b) => b.clips.length);
  if (!queue.length) return { error: 'No hay jugadas para esa selección.' };
  window.__fenixHL = { name, queue, names };
  openReplay(queue[0].replayId, ids.length > 1 ? ids : undefined);
  return { ok: true };
}

export const autoHlEnabled = () => { try { return localStorage.getItem('sc.autoHl') !== '0'; } catch (e) { return true; } };
export function setAutoHl(on) { try { localStorage.setItem('sc.autoHl', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } }

// Al terminar de analizar una repetición abierta: arma los highlights (todos los goles + mejores jugadas del equipo analizado) y los graba solos.
export async function autoHighlights(rec) {
  try {
    if (!autoHlEnabled() || !rec || window.__fenixHL || busy || (typeof navigator !== 'undefined' && navigator.webdriver)) return; // en pruebas automáticas no graba solo
    if (window.__fenixCurrentId !== rec.replayId || (rec.replayIds && rec.replayIds.length > 1)) return;
    const part = rec.parts && rec.parts[rec.partIdx]; if (!part || !part.hl) return;
    const teams = await db.all('teams'); const own = ownTeamId({ teams }); const tn = (id, d) => { const t = teams.find((x) => x.id === id); return t ? t.name : d; };
    const ownSide = own ? (rec.redTeamId === own ? 'R' : rec.blueTeamId === own ? 'B' : null) : null;
    const clips = pickClips(part, analyzePart(part), { ownSide: null, mode: 'all' }); if (!clips.length) return;
    const r = startHighlights({ clips, rec: { replayId: rec.replayId, replayIds: null, parts: [part], partIdx: 0 }, name: String(rec.name || 'partido').replace(/[^\w-]+/g, '-').slice(0, 30), openReplay: () => {}, names: { R: tn(rec.redTeamId, 'Rojo'), B: tn(rec.blueTeamId, 'Azul') } });
    if (r && r.ok && window.__fenixHL) window.__fenixHL.auto = true;
  } catch (e) { /* nunca debe afectar al análisis */ }
}
