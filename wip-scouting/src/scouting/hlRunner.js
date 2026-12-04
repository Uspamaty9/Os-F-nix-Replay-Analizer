/* global VideoEncoder */
// RENDER de highlights: abre la repetición REAL en el motor, salta al inicio exacto de cada clip y graba el propio canvas del juego.
// Usa window.__fenixRep (parche game2-posicion): t (ms), len (ms), seek(t), me (motor). El grabador se PAUSA mientras el motor salta entre clips,
// así el archivo solo contiene las jugadas, en orden cronológico. Cada clip deja su informe (pedido/real) en window.__fenixHLReport.
import { saveFile, toast } from './ui';
import * as db from './db';
import { analyzePart } from './analysis';
import { detectEvents } from './hl/events';
import { selectClips, optionsFor } from './hl/select';
import { ownTeamId } from './model';
import { openSession, FAST_FPS } from './hlfast';

export const QUALITY = { sd: { w: 854, h: 480, bps: 4e6, name: 'SD 480p' }, hd: { w: 1280, h: 720, bps: 8e6, name: 'HD 720p' }, fhd: { w: 1920, h: 1080, bps: 14e6, name: 'Full HD 1080p' } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let busy = false, timer = null;
const stamp = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
const emit = (st) => { try { window.__fenixHLState = st; window.dispatchEvent(new CustomEvent('fenix-hl-state', { detail: st })); } catch (e) { /* sin eventos */ } };

// Qué puede grabar este dispositivo (para avisar antes de empezar)
export function recorderSupport() {
  const ok = (m) => { try { return typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m); } catch (e) { return false; } };
  return { can: typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream, mp4: ok('video/mp4;codecs=avc1') || ok('video/mp4') || typeof VideoEncoder !== 'undefined', webm: ok('video/webm;codecs=vp9') || ok('video/webm;codecs=vp8') || ok('video/webm') };
}
function pickMime(container) {
  const ok = (m) => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } };
  const mp4 = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'].find(ok); const webm = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(ok);
  if (container === 'mp4') return { mime: mp4 || webm || '', fallback: !mp4 };
  return { mime: webm || mp4 || '', fallback: false };
}

// Ventana de avance/errores sobre la repetición (HTML propio: la app de scouting no está montada mientras se graba)
function overlay() {
  const el = document.createElement('div'); el.setAttribute('data-hl', 'bar');
  el.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;width:min(92vw,420px);padding:10px 12px;border-radius:12px;background:rgba(17,17,17,.94);border:1px solid #C89A3D;color:#fff;font:600 13px Poppins,sans-serif';
  const txt = document.createElement('div'); const bar = document.createElement('div'); bar.style.cssText = 'height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin:8px 0;overflow:hidden'; const fill = document.createElement('div'); fill.style.cssText = 'height:100%;width:0;background:#C89A3D;transition:width .3s'; bar.appendChild(fill);
  const b = document.createElement('button'); b.textContent = 'Cancelar'; b.style.cssText = 'border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:8px;padding:6px 10px;font:inherit';
  el.appendChild(txt); el.appendChild(bar); el.appendChild(b); document.body.appendChild(el);
  return { set: (s, p) => { txt.textContent = s; if (p != null) fill.style.width = Math.round(p * 100) + '%'; }, onCancel: (f) => { b.onclick = f; }, remove: () => el.remove() };
}
// Resultado: vista previa del video completo con Guardar / Descartar, o el motivo del fallo
function resultModal({ url, info, error }) {
  return new Promise((res) => {
    const el = document.createElement('div'); el.setAttribute('data-hl', 'result'); el.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;color:#fff;font:600 14px Poppins,sans-serif;text-align:center';
    const t = document.createElement('div'); t.textContent = error ? 'No se pudo generar el video' : 'Tu video de highlights está listo'; t.style.cssText = 'font-size:18px;font-weight:800'; el.appendChild(t);
    const d = document.createElement('div'); d.textContent = error || info; d.style.cssText = 'max-width:440px;font-weight:500;color:#ddd;line-height:1.4'; el.appendChild(d);
    if (url) { const v = document.createElement('video'); v.src = url; v.controls = true; v.playsInline = true; v.style.cssText = 'max-width:96vw;max-height:56vh;border-radius:10px;background:#000'; el.appendChild(v); }
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px';
    const mkb = (label, val, gold) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'border-radius:10px;padding:10px 16px;font:700 14px Poppins,sans-serif;border:1px solid ' + (gold ? '#C89A3D' : 'rgba(255,255,255,.35)') + ';background:' + (gold ? '#C89A3D' : 'transparent') + ';color:' + (gold ? '#111' : '#fff'); b.onclick = () => { el.remove(); res(val); }; row.appendChild(b); };
    if (error) mkb('Cerrar', false, true); else { mkb('Descartar', false, false); mkb('Guardar video', true, true); }
    el.appendChild(row); document.body.appendChild(el);
  });
}

function paint(g, W, H, canvas, cur, job, L, fade) {
  const u = W / 1280, vert = L.vert; const labelOf = (c) => c.label;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const sw = canvas.width || 1, sh = canvas.height || 1; const k = Math.min(W / sw, L.gh / sh); const dw = sw * k, dh = sh * k;
  try { g.imageSmoothingQuality = 'high'; g.drawImage(canvas, (W - dw) / 2, L.gy + (L.gh - dh) / 2, dw, dh); } catch (e) { /* sin copia posible */ }
  if (cur) {
    const m = cur.main || {}; const col = (m.type === 'goal' && '#C89A3D') || (m.type === 'save' && '#4CAF7A') || (m.type === 'block' && '#5B8DEF') || (m.type === 'chance' && '#E0803A') || (m.type === 'counter' && '#B06BD6') || (m.type === 'attack' && '#F29E4C') || (m.type === 'combo' && '#26A69A') || '#9aa0a6';
    const bw = (vert ? W - 40 * u : 380 * u), bx = vert ? 20 * u : 24 * u, by = vert ? 40 * u : 22 * u, bh = 84 * u;
    g.fillStyle = 'rgba(10,10,10,.8)'; g.fillRect(bx, by, bw, bh); g.fillStyle = col; g.fillRect(bx, by, 8 * u, bh);
    g.fillStyle = '#fff'; g.font = '800 ' + 30 * u + 'px Poppins, Arial, sans-serif'; g.fillText(labelOf(cur), bx + 22 * u, by + 36 * u); g.font = '600 ' + 20 * u + 'px Poppins, Arial, sans-serif'; g.fillStyle = '#ddd'; g.fillText(((m.clock || '') + (m.who ? ' · ' + m.who : '')).slice(0, 34), bx + 22 * u, by + 64 * u);
    if (m.sc && job.names) { const t = (job.names.R || 'Rojo') + '  ' + m.sc[0] + ' – ' + m.sc[1] + '  ' + (job.names.B || 'Azul'); g.font = '800 ' + 26 * u + 'px Poppins, Arial, sans-serif'; const w = Math.min(W - 20, g.measureText(t).width + 40 * u); g.fillStyle = 'rgba(10,10,10,.8)'; g.fillRect((W - w) / 2, H - 70 * u - (vert ? 40 * u : 0), w, 46 * u); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, W / 2, H - 38 * u - (vert ? 40 * u : 0)); g.textAlign = 'left'; }
  }
  if (fade < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - fade) + ')'; g.fillRect(0, 0, W, H); }
}

function layout(job, W, H) {
  const vert = job.opts.fmt === 'v';
  return vert ? { vert, gy: Math.round(H * 0.18), gh: Math.round(H * 0.64) } : { vert, gy: 0, gh: H };
}

// Camino RÁPIDO (MP4 real): se avanza la repetición real cuadro a cuadro con paso fijo (sin esperar al tiempo real) y cada cuadro se codifica con WebCodecs.
// Es determinista: cada cuadro avanza exactamente 1000/30 ms de repetición, así el clip empieza y acaba en el instante pedido.
async function runFast(job, item, ui, prog) {
  const rep = window.__fenixRep; const frame = window.__fenixFrame; const host = document.querySelector('.fenix-fit'); const canvas = host && host.parentElement && host.parentElement.querySelector('canvas');
  if (!rep || !frame || !canvas || typeof VideoEncoder === 'undefined') return null;
  const q = QUALITY[job.opts.quality] || QUALITY.hd; const vert = job.opts.fmt === 'v'; const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); const L = layout(job, W, H);
  const ses = await openSession(out, q.bps); if (!ses) return null;
  const me = rep.me; const speed0 = me.pl; me.pl = 0; let cancelled = false; ui.onCancel(() => { cancelled = true; });
  const dt = 1000 / FAST_FPS; const tick = () => new Promise((r) => setTimeout(r, 0)); const report = []; window.__fenixHLReport = report; let frames = 0;
  try {
    for (let i = 0; i < item.clips.length && !cancelled; i++) {
      const c = item.clips[i]; const t0 = Math.max(0, c.t0), t1 = Math.min(rep.len - 300, c.t1); const ent = { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: '' }; report.push(ent);
      if (t1 <= t0) { ent.note = 'fuera de la repetición'; continue; }
      ui.set('Clip ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · buscando el momento…', prog(i / item.clips.length)); emit({ phase: 'seek', i, n: item.clips.length });
      rep.seek(t0); let guard = 0; while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) { await wait(60); guard++; if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0); }
      if (cancelled) break; if (rep.t < t0 - 200 || rep.t > t0 + 1500) { ent.note = 'no se pudo llegar al inicio (en ' + Math.round(rep.t) + ' ms)'; continue; }
      const s0 = rep.t; const n = Math.max(1, Math.round((t1 - s0) / dt)); ui.set('Clip ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · procesando', prog((i + 0.5) / item.clips.length)); emit({ phase: 'rec', i, n: item.clips.length });
      for (let f = 0; f < n && !cancelled; f++) {
        frame(dt); paint(g, W, H, canvas, c, job, L, Math.min(1, 0.35 + f / 8, (n - f) / 6)); await ses.frame(); frames++;
        if (f % 12 === 0) await tick(); if (rep.t >= rep.len - 50) break;
      }
      ent.got = [Math.round(s0), Math.round(rep.t)]; ent.ok = rep.t >= t1 - 150; if (!ent.ok) ent.note = 'terminó antes de tiempo (en ' + Math.round(rep.t) + ' ms)';
    }
  } catch (e) { ses.abort(); me.pl = speed0; throw e; }
  me.pl = speed0; if (cancelled) { ses.abort(); return false; }
  const res = await ses.finish(); const okN = report.filter((r) => r.ok).length;
  if (!res || res.bytes.length < 20000 || !okN) throw new Error('El video salió vacío. ' + (report.map((r) => r.note).filter(Boolean)[0] || 'Inténtalo de nuevo.'));
  return { blob: new Blob([res.bytes], { type: 'video/mp4' }), type: 'video/mp4', ext: 'mp4', seconds: frames / FAST_FPS, ok: okN, total: report.length, fallback: false, q, vert, report, fast: true };
}

async function runOne(job, item, ui, prog) {
  if (job.opts.container === 'mp4') { const r = await runFast(job, item, ui, prog); if (r === false) return null; if (r) return r; }
  const rep = window.__fenixRep; const host = document.querySelector('.fenix-fit'); const canvas = host && host.parentElement && host.parentElement.querySelector('canvas');
  if (!rep || !canvas) throw new Error('La repetición no está lista en pantalla.');
  const sup = recorderSupport(); if (!sup.can) throw new Error('Este dispositivo no permite grabar video desde la app (MediaRecorder no disponible).');
  const q = QUALITY[job.opts.quality] || QUALITY.hd; const vert = job.opts.fmt === 'v'; const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
  const pm = pickMime(job.opts.container); if (!pm.mime) throw new Error('El dispositivo no soporta ningún formato de grabación.');
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); const L = layout(job, W, H);
  let cur = null, raf = 0, drawing = true, fade = 1;
  const draw = () => { if (!drawing) return; paint(g, W, H, canvas, cur, job, L, fade); raf = requestAnimationFrame(draw); };
  draw();
  const rec = new MediaRecorder(out.captureStream(30), { videoBitsPerSecond: q.bps, mimeType: pm.mime });
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  const me = rep.me; const speed0 = me.pl; me.pl = 1; let cancelled = false; ui.onCancel(() => { cancelled = true; });
  let lock = null; try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; }
  const away = async () => { if (!document.hidden) return 0; const a0 = performance.now(); ui.set('Vuelve a la app para seguir grabando…'); while (document.hidden && !cancelled) await wait(300); try { if (navigator.wakeLock && !lock) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin bloqueo */ } return performance.now() - a0; };
  const report = []; window.__fenixHLReport = report; let recMs = 0;
  rec.start(); rec.pause();
  try {
    for (let i = 0; i < item.clips.length && !cancelled; i++) {
      const c = item.clips[i]; cur = c; const t0 = Math.max(0, c.t0), t1 = Math.min(rep.len - 300, c.t1); const base = i / item.clips.length;
      const ent = { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: '' }; report.push(ent);
      ui.set('Clip ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · buscando el momento…', prog(base)); emit({ phase: 'seek', i, n: item.clips.length });
      if (t1 <= t0) { ent.note = 'fuera de la repetición'; continue; }
      await away(); fade = 0; rep.seek(t0); let guard = 0;
      while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) { await wait(60); guard++; if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0); }
      if (cancelled) break;
      if (rep.t < t0 - 200 || rep.t > t0 + 1500) { ent.note = 'no se pudo llegar al inicio (en ' + Math.round(rep.t) + ' ms)'; continue; }
      const s0 = rep.t; ui.set('Clip ' + (i + 1) + ' de ' + item.clips.length + ' · ' + c.label + ' · grabando', prog(base + 0.5 / item.clips.length)); emit({ phase: 'rec', i, n: item.clips.length });
      rec.resume(); const w0 = performance.now(); let wd = w0; const maxMs = (t1 - t0) * 2 + 8000; const rt0 = performance.now(); fade = 0.35; await wait(120); fade = 0.7; await wait(120); fade = 1;
      while (!cancelled && rep.t < t1 && performance.now() - wd < maxMs) { await wait(80); if (document.hidden) { rec.pause(); wd += await away(); if (!cancelled) rec.resume(); } }
      rec.pause(); recMs += performance.now() - rt0; ent.got = [Math.round(s0), Math.round(rep.t)]; ent.ok = rep.t >= t1 - 150;
      if (!ent.ok) ent.note = 'terminó antes de tiempo (en ' + Math.round(rep.t) + ' ms)';
    }
  } finally { me.pl = speed0; drawing = false; cancelAnimationFrame(raf); try { if (lock) lock.release(); } catch (e) { /* ya liberado */ } }
  try { rec.resume(); } catch (e) { /* ya parado */ }
  rec.stop(); await stopped;
  if (cancelled) return null;
  const type = rec.mimeType || pm.mime; const blob = new Blob(chunks, { type });
  const okN = report.filter((r) => r.ok).length; if (blob.size < 20000 || !okN) throw new Error('El video salió vacío. ' + (report.map((r) => r.note).filter(Boolean)[0] || 'Inténtalo de nuevo.'));
  return { blob, type: type.split(';')[0], ext: /mp4/.test(type) ? 'mp4' : 'webm', seconds: recMs / 1000, ok: okN, total: report.length, fallback: pm.fallback, q, vert, report };
}

async function finish(job, item, res, ui) {
  const name = 'Highlights-' + job.name + (job.queue.length > 1 || job.parts > 1 ? '-parte' + (item.part + 1) : '') + '-' + stamp() + '.' + res.ext;
  const info = res.ok + ' de ' + res.total + ' clips · ' + Math.round(res.seconds) + ' s · ' + res.q.name + (res.vert ? ' vertical' : ' horizontal') + ' · ' + res.ext.toUpperCase() + ' · ' + Math.round(res.blob.size / 1024 / 1024 * 10) / 10 + ' MB · sin audio' + (res.fallback ? '. Este dispositivo no graba MP4: se guardó en WebM.' : '') + (res.ok < res.total ? '. ' + (res.total - res.ok) + ' clip(s) no se pudieron grabar.' : '');
  let save = true;
  if (!job.auto) { const url = URL.createObjectURL(res.blob); ui.remove(); save = await resultModal({ url, info }); try { URL.revokeObjectURL(url); } catch (e) { /* nada */ } }
  if (save) await saveFile(name, res.type, new Uint8Array(await res.blob.arrayBuffer()));
  return save;
}

// Se llama una vez desde el inicio de la app: vigila si hay un trabajo pendiente y cuando la repetición está lista lo ejecuta.
export function installHlRunner() {
  if (timer) return;
  timer = setInterval(async () => {
    const pv = window.__fenixHLPreview; const rep0 = window.__fenixRep;
    if (pv && !busy && window.__fenixCurrentId === pv.replayId && rep0 && rep0.len && rep0.me.Qb > 200) { window.__fenixHLPreview = null; rep0.seek(Math.max(0, pv.t0)); toast('Mostrando la jugada en la repetición'); return; }
    const job = window.__fenixHL; if (!job || busy) return;
    const item = job.queue[0]; if (!item) { window.__fenixHL = null; emit(null); return; }
    const rep = window.__fenixRep; const host = document.querySelector('.fenix-fit');
    if (window.__fenixCurrentId !== item.replayId || !rep || !host || !rep.len || rep.t == null) { if (job.since && Date.now() - job.since > 90000) { window.__fenixHL = null; emit(null); toast('No se pudo abrir la repetición para grabar. Inténtalo de nuevo.'); } return; }
    if (!(rep.me.Qb > 200)) return;
    busy = true; const ui = overlay(); const nP = job.queue.length; const prog = (p) => (job.done + p) / (job.done + nP);
    ui.set(job.auto ? 'Highlights automáticos: preparando…' : 'Preparando highlights…', 0);
    try {
      const res = await runOne(job, item, ui, prog);
      job.queue.shift(); job.done++;
      if (!res) { window.__fenixHL = null; emit({ phase: 'cancel' }); toast('Grabación cancelada'); }
      else {
        const saved = await finish(job, item, res, ui);
        if (job.queue.length && window.__fenixOpenReplay) { ui.set('Abriendo la siguiente repetición…'); await wait(600); window.__fenixOpenReplay(job.queue[0].replayId); }
        else { window.__fenixHL = null; emit({ phase: 'done', saved }); toast(saved ? (job.auto ? 'Highlights automáticos guardados' : 'Video de highlights guardado') : 'Video descartado'); }
      }
    } catch (e) { window.__fenixHL = null; const msg = e && e.message ? e.message : 'error desconocido'; emit({ phase: 'error', msg }); ui.remove(); if (!job.auto) await resultModal({ error: msg }); else toast('No se pudo grabar: ' + msg); }
    ui.remove(); busy = false;
  }, 600);
}

export const hlBusy = () => !!window.__fenixHL;

// Prepara el trabajo y abre la primera repetición. clips = salida de selectClips (con .replay y tiempos en ms de repetición).
export function startHighlights({ clips, rec, name, openReplay, names, opts, auto }) {
  const ids = rec.replayIds && rec.replayIds.length ? rec.replayIds : [rec.replayId];
  const part = rec.parts[rec.partIdx];
  const by = ids.map((id, i) => ({ replayId: id, part: i, clips: [] }));
  clips.filter((c) => c.selected !== false).forEach((c) => { const b = by[c.replay] || by[0]; b.clips.push({ id: c.id, t0: c.t0, t1: c.t1, label: c.label, type: c.type, main: { type: c.main.type, clock: c.main.clock, who: c.main.who, sc: c.main.type === 'goal' ? c.main.sc : null } }); });
  const queue = by.filter((b) => b.clips.length);
  if (!queue.length) return { error: 'No hay clips seleccionados.' };
  if (!recorderSupport().can) return { error: 'Este dispositivo no permite grabar video desde la app.' };
  if (window.__fenixHL) return { error: 'Ya hay un video grabándose.' };
  void part;
  window.__fenixHL = { name, queue, names, opts: Object.assign({ fmt: 'h', quality: 'hd', container: 'webm' }, opts || {}), auto: !!auto, done: 0, parts: queue.length, since: Date.now() };
  emit({ phase: 'open' });
  openReplay(queue[0].replayId, ids.length > 1 ? ids : undefined);
  return { ok: true };
}
// Ver una jugada concreta en la repetición real (abre la repetición y salta al inicio del clip)
export function previewClip({ clip, rec, openReplay }) {
  const ids = rec.replayIds && rec.replayIds.length ? rec.replayIds : [rec.replayId]; const id = ids[clip.replay] || ids[0];
  window.__fenixHLPreview = { replayId: id, t0: clip.t0 }; openReplay(id, ids.length > 1 ? ids : undefined);
}

export const autoHlEnabled = () => { try { return localStorage.getItem('sc.autoHl') !== '0'; } catch (e) { return true; } };
export function setAutoHl(on) { try { localStorage.setItem('sc.autoHl', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } }

// Al terminar de analizar una repetición abierta: arma los highlights (modo «Mejores jugadas», ambos equipos) y los graba solos.
export async function autoHighlights(rec) {
  try {
    if (!autoHlEnabled() || !rec || window.__fenixHL || busy || (typeof navigator !== 'undefined' && navigator.webdriver)) return; // en pruebas automáticas no graba solo
    if (window.__fenixCurrentId !== rec.replayId || (rec.replayIds && rec.replayIds.length > 1)) return;
    const part = rec.parts && rec.parts[rec.partIdx]; if (!part) return;
    const teams = await db.all('teams'); const tn = (id, d) => { const t = teams.find((x) => x.id === id); return t ? t.name : d; }; void ownTeamId;
    const ev = detectEvents(part, analyzePart(part)); if (!ev.exact) return; // con tiempos aproximados no se graba solo
    const clips = selectClips(ev.events, optionsFor('best'), null); if (!clips.length) return;
    startHighlights({ clips, rec: { replayId: rec.replayId, replayIds: null, parts: [part], partIdx: 0 }, name: String(rec.name || 'partido').replace(/[^\w-]+/g, '-').slice(0, 30), openReplay: () => {}, names: { R: tn(rec.redTeamId, 'Rojo'), B: tn(rec.blueTeamId, 'Azul') }, auto: true });
  } catch (e) { /* nunca debe afectar al análisis */ }
}

// Interfaz para pruebas automáticas (y diagnóstico): eventos y clips de la repetición abierta, con el mismo código que usa el panel.
async function currentInfo(mode) {
  const id = window.__fenixCurrentId; const rec = id && (await db.get('matches', id)); if (!rec || !rec.parts) return null;
  const part = rec.parts[rec.partIdx]; const det = detectEvents(part, analyzePart(part)); const clips = selectClips(det.events, optionsFor(mode || 'full'), null);
  window.__fenixHLRec = rec; return { id, exact: det.exact, counts: det.counts, events: det.events, clips, gx: part.hl && part.hl.gx, score: [rec.parts[rec.partIdx].scoreRed, rec.parts[rec.partIdx].scoreBlue], kicks: (part.kicks || []).length, withFrame: (part.kicks || []).filter((k) => k[4] != null).length };
}
try { window.__fenixHLApi = { current: currentInfo, start: (clips, opts) => startHighlights({ clips, rec: window.__fenixHLRec, name: 'prueba', openReplay: () => {}, names: { R: 'Rojo', B: 'Azul' }, opts }) }; } catch (e) { /* sin ventana */ }
