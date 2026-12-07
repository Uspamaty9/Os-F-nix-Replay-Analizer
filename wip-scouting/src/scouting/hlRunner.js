/* global VideoEncoder */
// RENDER de highlights: abre la repetición REAL en el motor, salta al inicio exacto de cada clip y graba el propio canvas del juego.
// Usa window.__fenixRep (parche game2-posicion): t (ms), len (ms), seek(t), me (motor). El grabador se PAUSA mientras el motor salta entre clips,
// así el archivo solo contiene las jugadas, en orden cronológico. Cada clip deja su informe (pedido/real) en window.__fenixHLReport.
import { saveFile, toast } from './ui';
import * as db from './db';
import { analyzePart, pauseRanges } from './analysis';
import { detectEvents, clockOf } from './hl/events';
import { selectClips, optionsFor } from './hl/select';
import { ownTeamId } from './model';
import { openSession } from './hlfast';
import { installEventBar } from './eventBar';
import { mixAudio } from './hl/sound';

export const QUALITY = { sd: { w: 854, h: 480, bps: 4e6, name: 'SD 480p' }, hd: { w: 1280, h: 720, bps: 8e6, name: 'HD 720p' }, fhd: { w: 1920, h: 1080, bps: 14e6, name: 'Full HD 1080p' } };
const pausedNow = () => { try { return window.__fenixPaused ? !!window.__fenixPaused() : false; } catch (e) { return false; } }; // el juego está en pausa (o en la cuenta atrás de reanudar): lo da el propio motor
const END_GUARD = 120; // ms que se dejan al final de la repetición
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
function overlay(full) {
  const el = document.createElement('div'); el.setAttribute('data-hl', full ? 'cover' : 'bar');
  el.style.cssText = full ? 'position:fixed;inset:0;z-index:99999;background:#0e0e0e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;font:600 14px Poppins,sans-serif' : 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;width:min(92vw,420px);padding:10px 12px;border-radius:12px;background:rgba(17,17,17,.94);border:1px solid #C89A3D;color:#fff;font:600 13px Poppins,sans-serif';
  const ttl = document.createElement('div'); if (full) { ttl.textContent = 'Generando tu video de highlights'; ttl.style.cssText = 'font:800 20px Poppins,sans-serif;color:#C89A3D'; el.appendChild(ttl); }
  const txt = document.createElement('div'); const bar = document.createElement('div'); bar.style.cssText = 'height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin:8px 0;overflow:hidden' + (full ? ';width:min(80vw,360px)' : ''); const fill = document.createElement('div'); fill.style.cssText = 'height:100%;width:0;background:#C89A3D;transition:width .3s'; bar.appendChild(fill);
  const b = document.createElement('button'); b.textContent = 'Cancelar'; b.style.cssText = 'border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:8px;padding:6px 10px;font:inherit';
  el.appendChild(txt); el.appendChild(bar); el.appendChild(b); document.body.appendChild(el);
  return { set: (t, p) => { el.style.visibility = ''; txt.textContent = t; if (p != null) fill.style.width = Math.round(p * 100) + '%'; }, onCancel: (f) => { b.onclick = f; }, remove: () => el.remove(), hide: () => { el.style.visibility = 'hidden'; } };
}
// Sale de la repetición y vuelve a donde estaba el usuario (el video se genera «por detrás»: la repetición nunca se le muestra)
function leaveReplay(job) { if (!job || !job.leave) return; try { window.__fenixLeaveOk = true; const lb = document.getElementById('button_leave'); if (lb) lb.click(); } catch (e) { /* nada */ } }
function closeCover() { const u = window.__fenixHLUi; window.__fenixHLUi = null; if (u) setTimeout(() => u.remove(), 500); }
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

// Marcador y reloj de la jugada en pantalla: el marcador sale de los goles detectados (job.goals) según el instante de la repetición.
function scoreAt(job, c, now) {
  const gs = job.goals || []; let r = job.base ? job.base[0] : 0, b = job.base ? job.base[1] : 0; gs.forEach((g) => { if (g.ms <= now) { if (g.team === 'R') r++; else b++; } });
  const m = c && c.main; const clock = m && m.tick != null && m.ms != null ? clockOf(Math.max(0, m.tick + ((now - m.ms) * 60) / 1000)) : (m && m.clock) || '';
  return { r, b, clock };
}
let bgc = null;
function paint(g, W, H, canvas, seg, job, L, fade, now) {
  const u = W / 1280, vert = L.vert; const cur = seg && seg.c; const slow = !!(seg && seg.slow);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const sw = canvas.width || 1, sh = canvas.height || 1; const kc = Math.max(W / sw, H / sh), kf = Math.min(W / sw, H / sh); const fr = job.opts.frame || 'mid'; const portrait = sw < sh * 0.9; /* canvas vertical (celular): la cancha ocupa todo el ancho en una franja horizontal; meter el canvas ENTERO la deja diminuta */ const k = fr === 'near' ? kc : fr === 'far' ? kf : (portrait ? kc : Math.min(kc, H / sh)); // cerca: llena el video (recorta); normal: NUNCA recorta arriba ni abajo (se ven las dos bandas/líneas laterales de la cancha); lejos: imagen entera
  const Z = k >= kc - 1e-6 ? 1 : 0; const dw = sw * k, dh = sh * k; // encuadre: «cerca» llena todo el video (recorta), «lejos» muestra todo el campo; en medio se aleja un poco
  try {
    g.imageSmoothingQuality = 'high';
    if (Z < 1 && (dw < W - 1 || dh < H - 1)) { // los bordes se rellenan con la misma imagen ampliada y difuminada (se reduce y se vuelve a ampliar)
      bgc = bgc || document.createElement('canvas'); bgc.width = 48; bgc.height = Math.max(8, Math.round(48 * H / W)); const bg = bgc.getContext('2d'); bg.drawImage(canvas, (bgc.width - sw * kc * bgc.width / W) / 2, (bgc.height - sh * kc * bgc.width / W) / 2, sw * kc * bgc.width / W, sh * kc * bgc.width / W);
      g.drawImage(bgc, 0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H);
    }
    const fvh = (window.__fenixView && window.__fenixView.h) || 0; /* la cancha está centrada sobre la barra inferior del motor: se corrige para que no quede corrida hacia arriba */ const oy = dh > H + 1 ? Math.min((dh - H) / 2, (fvh / 2) * k) : 0;
    g.drawImage(canvas, (W - dw) / 2, (H - dh) / 2 + oy, dw, dh);
  } catch (e) { /* sin copia posible */ }
  if (cur) {
    const m = cur.main || {}; const col = (m.type === 'goal' && '#C89A3D') || (m.type === 'save' && '#4CAF7A') || (m.type === 'block' && '#5B8DEF') || (m.type === 'chance' && '#E0803A') || (m.type === 'counter' && '#B06BD6') || (m.type === 'attack' && '#F29E4C') || (m.type === 'combo' && '#26A69A') || '#9aa0a6';
    const bx = vert ? 20 * u : 24 * u, by = vert ? 40 * u : 22 * u, bh = 84 * u;
    // Etiqueta de la jugada (abajo a la izquierda, como Spike): GOL / ATAJADA / BLOQUEO / REMATE + protagonista (en paradas y bloqueos, quien detuvo; debajo, el tirador)
    const NAMES = { goal: m.own ? 'AUTOGOL' : 'GOL', save: 'ATAJADA', block: 'BLOQUEO', shot: 'REMATE', chance: 'REMATE', counter: 'CONTRAATAQUE', attack: 'ATAQUE', combo: 'PARED', dribble: 'REGATE' };
    const lab = slow ? 'REPETICIÓN' : (NAMES[m.type] || 'JUGADA'); const lw = Math.min(W - 40 * u, 400 * u), lh = (m.shooter && !slow ? 96 : 74) * u, lx = 24 * u, ly = H - lh - (vert ? 150 * u : 26 * u);
    g.fillStyle = 'rgba(10,10,10,.82)'; g.fillRect(lx, ly, lw, lh); g.fillStyle = slow ? '#fff' : col; g.fillRect(lx, ly, 8 * u, lh);
    g.fillStyle = slow ? '#fff' : col; g.font = '800 ' + 26 * u + 'px Poppins, Arial, sans-serif'; g.fillText(lab, lx + 22 * u, ly + 32 * u);
    g.fillStyle = '#fff'; g.font = '700 ' + 22 * u + 'px Poppins, Arial, sans-serif'; g.fillText(String(m.who || '').slice(0, 22), lx + 22 * u, ly + 60 * u);
    if (m.shooter && !slow) { g.fillStyle = '#ccc'; g.font = '600 ' + 17 * u + 'px Poppins, Arial, sans-serif'; g.fillText(('Tiro de ' + m.shooter).slice(0, 30), lx + 22 * u, ly + 84 * u); }
    // Tarjeta de gol: aparece un instante después del gol (goleador, asistencia, resultado y minuto) y se retira antes del corte
    const gg = (job.goals || []).find((q) => now - q.ms >= 700 && now - q.ms <= 3300 && !slow && cur.t1 - now > 500);
    if (gg) {
      const sc2 = scoreAt(job, cur, gg.ms + 1); const nm2 = job.names || {}; const cw = Math.min(W - 40 * u, 440 * u), ch = 118 * u, cx = (W - cw) / 2, cy = (vert ? H * 0.2 : H * 0.72); /* abajo del cartel del motor, sin taparlo */
      g.fillStyle = 'rgba(10,10,10,.88)'; g.fillRect(cx, cy, cw, ch); g.fillStyle = '#C89A3D'; g.fillRect(cx, cy, cw, 6 * u); g.textAlign = 'center';
      g.fillStyle = '#C89A3D'; g.font = '800 ' + 24 * u + 'px Poppins, Arial, sans-serif'; g.fillText((gg.own ? 'AUTOGOL · ' : 'GOL · ') + String(gg.who || '').slice(0, 20) + (gg.clock ? "  " + gg.clock : ''), W / 2, cy + 40 * u);
      g.fillStyle = '#ddd'; g.font = '600 ' + 18 * u + 'px Poppins, Arial, sans-serif'; g.fillText(gg.assist ? 'Asistencia: ' + String(gg.assist).slice(0, 22) : 'Sin asistencia', W / 2, cy + 68 * u);
      g.fillStyle = '#fff'; g.font = '800 ' + 24 * u + 'px Poppins, Arial, sans-serif'; g.fillText(String(nm2.R || 'Rojo').slice(0, 10) + '  ' + sc2.r + ' – ' + sc2.b + '  ' + String(nm2.B || 'Azul').slice(0, 10), W / 2, cy + 100 * u); g.textAlign = 'left';
    }
    // marcador + reloj
    const sc = scoreAt(job, cur, now); const nm = job.names || {}; const sbw = 330 * u, sbh = 46 * u; const sbx = vert ? (W - sbw) / 2 : W - sbw - 24 * u, sby = vert ? by + bh + 12 * u : 22 * u;
    g.fillStyle = 'rgba(10,10,10,.8)'; g.fillRect(sbx, sby, sbw, sbh); g.fillStyle = '#E5484D'; g.fillRect(sbx, sby, 6 * u, sbh); g.fillStyle = '#3E8EF7'; g.fillRect(sbx + sbw - 6 * u, sby, 6 * u, sbh);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 ' + 22 * u + 'px Poppins, Arial, sans-serif'; g.fillText(String(nm.R || 'Rojo').slice(0, 9) + '  ' + sc.r + ' – ' + sc.b + '  ' + String(nm.B || 'Azul').slice(0, 9), sbx + sbw / 2, sby + 22 * u);
    g.font = '600 ' + 15 * u + 'px Poppins, Arial, sans-serif'; g.fillStyle = '#ccc'; g.fillText(sc.clock, sbx + sbw / 2, sby + 40 * u); g.textAlign = 'left';
  }
  g.save(); g.globalAlpha = 0.45; g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = '800 ' + 22 * u + 'px Poppins, Arial, sans-serif'; g.fillText('OS FÊNIX', W - 22 * u, H - 22 * u); g.restore();
  if (fade < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - Math.max(0, fade)) + ')'; g.fillRect(0, 0, W, H); }
}

function layout(job, W, H) {
  const vert = job.opts.fmt === 'v';
  return { vert, gy: 0, gh: H };
}

// Tramos a grabar: cada clip (opcionalmente reordenado «estilo TV»: de menos a más importante, goles al final) y, si se pide, la repetición de cada gol a cámara lenta.
const SLOW = 0.5, SLOW_PRE = 3200, SLOW_POST = 1300;
export function segsOf(item, job) {
  let clips = item.clips.slice();
  if (job.opts.order === 'tv') { const isG = (c) => c.type === 'goal'; clips = clips.filter((c) => !isG(c)).sort((a, b) => (a.score || 0) - (b.score || 0)).concat(clips.filter(isG)); }
  const out = [];
  clips.forEach((c) => {
    out.push({ c, t0: c.t0, t1: c.t1, slow: false });
    if (job.opts.slow && c.type === 'goal') (c.slowGoals || c.goals || []).slice(0, 3).forEach((ms) => out.push({ c, t0: Math.max(0, ms - SLOW_PRE), t1: ms + SLOW_POST, slow: true }));
  });
  return out;
}

// Cámara de DIRECTOR (modo «Cine» del motor): sigue al balón en plano abierto y se acerca en las jugadas. Devuelve la función que la deja como estaba.
function directorOn(job) {
  const mode = job.opts && job.opts.camera; const fv = window.__fenixView; const sf = window.__fenixDirector;
  if ((mode !== 'director' && mode !== 'follow') || typeof sf !== 'function') return () => {};
  const prev = window.__fenixFollow ? window.__fenixFollow.id : 0; const z0 = fv ? fv.zoom : 1;
  try {
    if (mode === 'director') sf('cine');
    else { sf('ball'); window.__fenixSmooth = true; window.__fenixSmoothReset = true; if (fv) fv.zoom = 1.45; } // sigue al balón: se ve la jugada y buena parte de la cancha
  } catch (e) { return () => {}; }
  return () => { try { window.__fenixSmooth = false; window.__fenixCropAspect = 0; if (fv) fv.zoom = z0; sf(prev === 'cine' ? 0 : prev); } catch (e) { /* ya restaurada */ } };
}

// Camino RÁPIDO (MP4 real): se avanza la repetición real cuadro a cuadro con paso fijo (sin esperar al tiempo real) y cada cuadro se codifica con WebCodecs.
// Es determinista y no depende de la velocidad del celular: cada tramo acaba cuando la repetición llega de verdad a su instante final (no hay tope de tiempo).
async function runFast(job, item, ui, prog) {
  const rep = window.__fenixRep; const frame = window.__fenixFrame; const host = document.querySelector('.fenix-fit'); const canvas = host && host.parentElement && host.parentElement.querySelector('canvas');
  const DBG = window.__fenixHLDbg || null; // diagnóstico (solo CI): sin codificar, guarda hojas de fotogramas de cada gol y comprueba que el balón entra en lo grabado
  if (!rep || !frame || !canvas || (typeof VideoEncoder === 'undefined' && !(DBG && DBG.dry))) return null;
  const q = QUALITY[job.opts.quality] || QUALITY.hd; const vert = job.opts.fmt === 'v'; const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
  window.__fenixCropAspect = H / W; const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); const L = layout(job, W, H);
  const want = job.opts.fps === 60 ? 60 : 30; const ses = DBG && DBG.dry ? { fps: want, frame: async () => {}, addAudio: async () => null, finish: async () => ({ bytes: new Uint8Array(30000) }), abort() {} } : await openSession(out, q.bps * (want === 60 ? 1.5 : 1), want); if (!ses) return null; const fps = ses.fps;
  const me = rep.me; const speed0 = me.pl; me.pl = 0; let cancelled = false; ui.onCancel(() => { cancelled = true; });
  const tick = () => new Promise((r) => setTimeout(r, 0)); const report = []; window.__fenixHLReport = report; let frames = 0;
  const segs = segsOf(item, job); job.goals = item.goals; job.base = item.base; const tl = []; let prevSnap = null; const camOff = directorOn(job);
  try {
    for (let i = 0; i < segs.length && !cancelled; i++) {
      const sg = segs[i], c = sg.c; const tseg = { f0: frames, f1: frames - 1, t: [] }; const t0 = Math.max(0, sg.t0), t1 = Math.min(rep.len - END_GUARD, sg.t1); const ent = sg.slow ? { note: '' } : { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: '' }; if (!sg.slow) report.push(ent);
      if (t1 <= t0) { ent.note = 'fuera de la repetición'; continue; }
      const lab = sg.slow ? 'repetición lenta' : c.label;
      ui.set('Clip ' + (i + 1) + ' de ' + segs.length + ' · ' + lab + ' · buscando el momento…', prog(i / segs.length)); emit({ phase: 'seek', i, n: segs.length });
      rep.seek(t0); let guard = 0; while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) { await wait(60); guard++; if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0); }
      if (cancelled) break; if (rep.t < t0 - 200 || rep.t > t0 + 1500) { ent.note = 'no se pudo llegar al inicio (en ' + Math.round(rep.t) + ' ms)'; continue; }
      window.__fenixBannerReset = true; window.__fenixSmoothReset = true; /* se vacía el cartel de gol del motor (si no, sale el del clip anterior) */ const s0 = rep.t; const step = (1000 / fps) * (sg.slow ? SLOW : 1); const nMax = Math.ceil((t1 - s0) / step) * 2 + 60; let stall = 0, last = rep.t;
      ui.set('Clip ' + (i + 1) + ' de ' + segs.length + ' · ' + lab + ' · procesando', prog((i + 0.5) / segs.length)); emit({ phase: 'rec', i, n: segs.length });
            for (let f = 0; f < nMax && !cancelled && rep.t < t1 - 2; f++) {
        frame(step, 1000 / fps); stall = rep.t - last < step * 0.25 ? stall + 1 : 0; last = rep.t; if (stall > 45) break; // la repetición no avanza: se da por terminada
        if (pausedNow()) { // PAUSA del partido: se avanza sin pintar ni codificar hasta que el juego se reanude
          let n = 0; const pt0 = rep.t; while (rep.t < t1 - 2 && n < 40000 && !cancelled && pausedNow()) { frame(50); n++; if (n % 30 === 0) await tick(); }
          if (DBG) (DBG.skips = DBG.skips || []).push({ clip: c.id, slow: sg.slow, from: Math.round(pt0), to: Math.round(rep.t) });
          last = rep.t; stall = 0; continue;
        }
        { const first = i === 0, lastSeg = i === segs.length - 1; // Spike: fundido desde negro de 0,5 s al empezar y al acabar el video; entre tramos, fundido cruzado de 0,35 s con zoom leve del tramo que sale
          const fv = Math.min(first ? Math.min(1, f / (fps * 0.5)) : 1, lastSeg ? Math.max(0, Math.min(1, (t1 - rep.t) / 500)) : 1);
          paint(g, W, H, canvas, sg, job, L, fv, rep.t);
          if (prevSnap && f < fps * 0.35) { const p = f / (fps * 0.35), z = 1 + 0.05 * p; g.save(); g.globalAlpha = 1 - p; g.translate(W / 2, H / 2); g.scale(z, z); g.drawImage(prevSnap, -W / 2, -H / 2, W, H); g.restore(); } }
        if (DBG && !sg.slow) { try { const bl = window.__fenixBallAt && window.__fenixBallAt(); const D = (DBG.clips = DBG.clips || {}), cd = D[c.id] || (D[c.id] = { type: c.type, t0, t1, goals: c.goals, painted: 0, beyond: 0, shots: [] }); cd.painted++; const ln = DBG.line; if (bl && ln && Math.abs(bl[0]) >= ln) { cd.beyond++; if (cd.first == null) cd.first = Math.round(rep.t); cd.last = Math.round(rep.t); } if (c.type === 'goal' && f % Math.round(fps / 3) === 0 && cd.shots.length < 16 && Math.abs(rep.t - ((c.goals && c.goals[0]) || 0)) < 2800) { const th = document.createElement('canvas'); th.width = 384; th.height = 216; const tg = th.getContext('2d'); tg.drawImage(out, 0, 0, 384, 216); tg.fillStyle = 'rgba(0,0,0,.7)'; tg.fillRect(0, 0, 384, 16); tg.fillStyle = '#ff0'; tg.font = '12px monospace'; tg.fillText((rep.t / 1000).toFixed(2) + 's F' + (window.__fenixF | 0) + ' bx=' + (bl ? Math.round(bl[0]) : '?'), 3, 12); cd.shots.push(th); } } catch (e) { /* diagnóstico */ } }
        await ses.frame(); tseg.t.push(rep.t); frames++;
        if (f % (fps / 2.5) < 1) await tick(); if (rep.t >= rep.len - 50) break;
      }
      ent.got = [Math.round(s0), Math.round(rep.t)]; ent.ok = rep.t >= t1 - 150; if (!ent.ok) ent.note = 'terminó antes de tiempo (en ' + Math.round(rep.t) + ' ms)';
      if (tseg.t.length) { tseg.f1 = tseg.f0 + tseg.t.length - 1; tl.push(tseg); prevSnap = prevSnap || document.createElement('canvas'); prevSnap.width = W; prevSnap.height = H; prevSnap.getContext('2d').drawImage(out, 0, 0); }
    }
  } catch (e) { ses.abort(); me.pl = speed0; camOff(); throw e; }
  me.pl = speed0; camOff(); if (cancelled) { ses.abort(); return false; }
  let soundInfo = 'sin sonido'; if (job.opts.sound !== false) { try { ui.set('Mezclando el sonido…', 0.97); const mix = await mixAudio(tl, fps, item.sounds || {}); if (mix) { const codec = await ses.addAudio(mix.pcm, mix.sampleRate); if (codec) soundInfo = 'con sonido (' + codec.toUpperCase() + ')'; } } catch (e) { soundInfo = 'sin sonido (' + String((e && e.message) || e).slice(0, 60) + ')'; } }
  const res = await ses.finish(); const okN = report.filter((r) => r.ok).length;
  if (!res || res.bytes.length < 20000 || !okN) throw new Error('El video salió vacío. ' + (report.map((r) => r.note).filter(Boolean)[0] || 'Inténtalo de nuevo.'));
  return { blob: new Blob([res.bytes], { type: 'video/mp4' }), type: 'video/mp4', ext: 'mp4', seconds: frames / fps, ok: okN, total: report.length, fallback: false, q, vert, report, fast: true, soundInfo };
}

async function runOne(job, item, ui, prog) {
  if (job.opts.container === 'mp4') { const r = await runFast(job, item, ui, prog); if (r === false) return null; if (r) return r; }
  const rep = window.__fenixRep; const host = document.querySelector('.fenix-fit'); const canvas = host && host.parentElement && host.parentElement.querySelector('canvas');
  if (!rep || !canvas) throw new Error('La repetición no está lista en pantalla.');
  const sup = recorderSupport(); if (!sup.can) throw new Error('Este dispositivo no permite grabar video desde la app (MediaRecorder no disponible).');
  const q = QUALITY[job.opts.quality] || QUALITY.hd; const vert = job.opts.fmt === 'v'; const W = vert ? q.h : q.w, H = vert ? q.w : q.h;
  const pm = pickMime(job.opts.container); if (!pm.mime) throw new Error('El dispositivo no soporta ningún formato de grabación.');
  window.__fenixCropAspect = H / W; const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); const L = layout(job, W, H);
  let cur = null, raf = 0, drawing = true, fade = 1;
  const draw = () => { if (!drawing) return; const fo = cur ? Math.min(1, Math.max(0, (cur.t1 - rep.t) / (450 * (cur.slow ? 2 : 1)))) : 1; paint(g, W, H, canvas, cur, job, L, Math.min(fade, fo), rep.t); raf = requestAnimationFrame(draw); };
  draw();
  const rec = new MediaRecorder(out.captureStream(30), { videoBitsPerSecond: q.bps, mimeType: pm.mime });
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  const me = rep.me; const speed0 = me.pl; me.pl = 1; const camOff1 = directorOn(job); let cancelled = false; ui.onCancel(() => { cancelled = true; });
  let lock = null; try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; }
  const away = async () => { if (!document.hidden) return 0; const a0 = performance.now(); ui.set('Vuelve a la app para seguir grabando…'); while (document.hidden && !cancelled) await wait(300); try { if (navigator.wakeLock && !lock) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin bloqueo */ } return performance.now() - a0; };
  const report = []; window.__fenixHLReport = report; let recMs = 0;
  const segs = segsOf(item, job); job.goals = item.goals; job.base = item.base;
  rec.start(); rec.pause();
  try {
    for (let i = 0; i < segs.length && !cancelled; i++) {
      const sg = segs[i], c = sg.c; cur = sg; const t0 = Math.max(0, sg.t0), t1 = Math.min(rep.len - END_GUARD, sg.t1); const base = i / segs.length; sg.t1 = t1;
      const ent = sg.slow ? { note: '' } : { id: c.id, want: [Math.round(t0), Math.round(t1)], got: null, ok: false, note: '' }; if (!sg.slow) report.push(ent);
      const lab = sg.slow ? 'repetición lenta' : c.label;
      ui.set('Clip ' + (i + 1) + ' de ' + segs.length + ' · ' + lab + ' · buscando el momento…', prog(base)); emit({ phase: 'seek', i, n: segs.length });
      if (t1 <= t0) { ent.note = 'fuera de la repetición'; continue; }
      await away(); fade = 0; me.pl = 1; rep.seek(t0); let guard = 0;
      while (!cancelled && guard < 1500 && (me.Fd >= 0 || rep.t < t0 - 40 || rep.t > t0 + 800)) { await wait(60); guard++; if (me.Fd < 0 && (rep.t < t0 - 40 || rep.t > t0 + 800) && guard % 8 === 0) rep.seek(t0); }
      if (cancelled) break;
      if (rep.t < t0 - 200 || rep.t > t0 + 1500) { ent.note = 'no se pudo llegar al inicio (en ' + Math.round(rep.t) + ' ms)'; continue; }
      const s0 = rep.t; me.pl = sg.slow ? SLOW : 1; ui.set('Clip ' + (i + 1) + ' de ' + segs.length + ' · ' + lab + ' · grabando', prog(base + 0.5 / segs.length)); emit({ phase: 'rec', i, n: segs.length });
      // sin tope de tiempo fijo: solo se abandona si la repetición lleva 10 s sin avanzar (o 6 veces su duración, por seguridad)
      rec.resume(); let wd = performance.now(); const rt0 = wd; let lastT = rep.t, lastMove = wd; const hardMs = (t1 - t0) * (sg.slow ? 12 : 6) + 30000; fade = 0.35; await wait(120); fade = 0.7; await wait(120); fade = 1;
      while (!cancelled && rep.t < t1 && performance.now() - wd < hardMs) {
        await wait(80); const nowp = performance.now();
        if (pausedNow() && rep.t < t1) { // PAUSA del partido: se deja de grabar y se acelera la repetición hasta que el juego se reanude
          rec.pause(); me.pl = 12; let n = 0; while (!cancelled && rep.t < t1 && n < 20000 && pausedNow()) { await wait(16); n++; }
          me.pl = sg.slow ? SLOW : 1; lastT = rep.t; lastMove = performance.now(); if (!cancelled) rec.resume(); continue; } if (Math.abs(rep.t - lastT) > 1) { lastT = rep.t; lastMove = nowp; } else if (nowp - lastMove > 10000) break;
        if (document.hidden) { rec.pause(); const gone = await away(); wd += gone; lastMove += gone; if (!cancelled) rec.resume(); }
      }
      rec.pause(); recMs += performance.now() - rt0; ent.got = [Math.round(s0), Math.round(rep.t)]; ent.ok = rep.t >= t1 - 150;
      if (!ent.ok) ent.note = 'terminó antes de tiempo (en ' + Math.round(rep.t) + ' ms)';
    }
  } finally { me.pl = speed0; camOff1(); drawing = false; cancelAnimationFrame(raf); try { if (lock) lock.release(); } catch (e) { /* ya liberado */ } }
  try { rec.resume(); } catch (e) { /* ya parado */ }
  rec.stop(); await stopped;
  if (cancelled) return null;
  const type = rec.mimeType || pm.mime; const blob = new Blob(chunks, { type });
  const okN = report.filter((r) => r.ok).length; if (blob.size < 20000 || !okN) throw new Error('El video salió vacío. ' + (report.map((r) => r.note).filter(Boolean)[0] || 'Inténtalo de nuevo.'));
  return { blob, type: type.split(';')[0], ext: /mp4/.test(type) ? 'mp4' : 'webm', seconds: recMs / 1000, ok: okN, total: report.length, fallback: pm.fallback, q, vert, report };
}

async function finish(job, item, res, ui) {
  const name = 'Highlights-' + job.name + (job.queue.length > 1 || job.parts > 1 ? '-parte' + (item.part + 1) : '') + '-' + stamp() + '.' + res.ext;
  const info = res.ok + ' de ' + res.total + ' clips · ' + Math.round(res.seconds) + ' s · ' + res.q.name + (res.vert ? ' vertical' : ' horizontal') + ' · ' + res.ext.toUpperCase() + ' · ' + Math.round(res.blob.size / 1024 / 1024 * 10) / 10 + ' MB · ' + (res.soundInfo || 'sin sonido') + '' + (res.fallback ? '. Este dispositivo no graba MP4: se guardó en WebM.' : '') + (res.ok < res.total ? '. ' + (res.total - res.ok) + ' clip(s) no se pudieron grabar.' : '');
  let save = true;
  if (!job.auto) { const url = URL.createObjectURL(res.blob); ui.hide(); save = await resultModal({ url, info }); try { URL.revokeObjectURL(url); } catch (e) { /* nada */ } }
  if (save) await saveFile(name, res.type, new Uint8Array(await res.blob.arrayBuffer()));
  return save;
}

// Se llama una vez desde el inicio de la app: vigila si hay un trabajo pendiente y cuando la repetición está lista lo ejecuta.
export function installHlRunner() {
  installEventBar();
  if (timer) return;
  timer = setInterval(async () => {
    const pv = window.__fenixHLPreview; const rep0 = window.__fenixRep;
    if (pv && !busy && window.__fenixCurrentId === pv.replayId && rep0 && rep0.len && rep0.me.Qb > 200) { window.__fenixHLPreview = null; rep0.seek(Math.max(0, pv.t0)); toast('Mostrando la jugada en la repetición'); return; }
    const job = window.__fenixHL; if (!job || busy) return;
    const item = job.queue[0]; if (!item) { window.__fenixHL = null; emit(null); return; }
    const rep = window.__fenixRep; const host = document.querySelector('.fenix-fit');
    if (window.__fenixCurrentId !== item.replayId || !rep || !host || !rep.len || rep.t == null) { if (job.since && Date.now() - job.since > 90000) { window.__fenixHL = null; emit(null); toast('No se pudo abrir la repetición para grabar. Inténtalo de nuevo.'); leaveReplay(job); closeCover(); } return; }
    if (!(rep.me.Qb > 200)) return;
    busy = true; const ui = job.auto ? overlay() : (window.__fenixHLUi || (window.__fenixHLUi = overlay(true))); const nP = job.queue.length; const prog = (p) => (job.done + p) / (job.done + nP);
    ui.set(job.auto ? 'Highlights automáticos: preparando…' : 'Preparando highlights…', 0);
    try {
      const res = await runOne(job, item, ui, prog);
      job.queue.shift(); job.done++;
      if (!res) { window.__fenixHL = null; emit({ phase: 'cancel' }); toast('Grabación cancelada'); leaveReplay(job); closeCover(); }
      else {
        const saved = await finish(job, item, res, ui);
        if (job.queue.length && window.__fenixOpenReplay) { ui.set('Abriendo la siguiente repetición…'); await wait(600); window.__fenixOpenReplay(job.queue[0].replayId); }
        else { window.__fenixHL = null; emit({ phase: 'done', saved }); leaveReplay(job); closeCover(); toast(saved ? (job.auto ? 'Highlights automáticos guardados' : 'Video de highlights guardado') : 'Video descartado'); }
      }
    } catch (e) { window.__fenixHL = null; const msg = e && e.message ? e.message : 'error desconocido'; emit({ phase: 'error', msg }); ui.hide(); if (!job.auto) { await resultModal({ error: msg }); leaveReplay(job); closeCover(); } else toast('No se pudo grabar: ' + msg); }
    if (job.auto) ui.remove(); busy = false;
  }, 600);
}

export const hlBusy = () => !!window.__fenixHL;

// Prepara el trabajo y abre la primera repetición. clips = salida de selectClips (con .replay y tiempos en ms de repetición).
// Instantes (ms de repetición) de los sonidos del juego: cada patada del motor, cada gol y cada remate (para bajar el público)
function soundsOf(part, events, ri) {
  const out = { kicks: [], goals: [], shots: [] }; if (!part || !part.kicks) return out; const offs = part.offs || null;
  const rIdx = (tick) => { let r = 0; if (offs) offs.forEach((o, i) => { if (o <= tick) r = i; }); return r; };
  part.kicks.forEach((k) => { if (k[4] != null && rIdx(k[3]) === ri) out.kicks.push((k[4] * 1000) / 60); });
  (events || []).forEach((e) => { if ((e.replay || 0) !== ri) return; if (e.type === 'goal') out.goals.push(e.ms); else if (e.type === 'shot' || e.type === 'save' || e.type === 'block' || e.type === 'chance') out.shots.push(e.ms); });
  return out;
}
export function startHighlights({ clips, rec, name, openReplay, names, opts, auto, goals }) {
  const ids = rec.replayIds && rec.replayIds.length ? rec.replayIds : [rec.replayId];
  const part = rec.parts[rec.partIdx];
  const gl = (goals || []).filter((e) => e.type === 'goal'); const by = ids.map((id, i) => ({ replayId: id, part: i, clips: [], goals: gl.filter((e) => (e.replay || 0) === i).map((e) => ({ ms: e.ms, team: e.team, who: e.who, assist: e.assist, own: e.own, sc: e.sc, clock: e.clock })), sounds: soundsOf(part, goals || [], i), base: [gl.filter((e) => (e.replay || 0) < i && e.team === 'R').length, gl.filter((e) => (e.replay || 0) < i && e.team === 'B').length] }));
  clips.filter((c) => c.selected !== false).forEach((c) => { const b = by[c.replay] || by[0]; b.clips.push({ id: c.id, t0: c.t0, t1: c.t1, label: c.label, type: c.type, score: c.score, goals: c.goals || [], slowGoals: c.slowGoals, main: { type: c.main.type, clock: c.main.clock, who: c.main.who, shooter: c.main.shooter, own: c.main.own, ms: c.main.ms, tick: c.main.tick, sc: c.main.type === 'goal' ? c.main.sc : null } }); });
  const queue = by.filter((b) => b.clips.length);
  if (!queue.length) return { error: 'No hay clips seleccionados.' };
  if (!recorderSupport().can) return { error: 'Este dispositivo no permite grabar video desde la app.' };
  if (window.__fenixHL) return { error: 'Ya hay un video grabándose.' };
  void part;
  window.__fenixHL = { name, queue, names, opts: Object.assign({ fmt: 'h', quality: 'hd', container: 'mp4', frame: 'mid', fps: 30, slow: false, order: 'chrono', sound: true, camera: 'follow' }, opts || {}), auto: !!auto, done: 0, parts: queue.length, since: Date.now() };
  const job = window.__fenixHL; job.leave = !auto && typeof navigator !== 'undefined' && !navigator.webdriver; // el usuario no ve la repetición: se cubre con la pantalla de progreso y al acabar se sale de ella
  if (!auto) { const ui0 = overlay(true); window.__fenixHLUi = ui0; ui0.set('Preparando la repetición…', 0); ui0.onCancel(() => { window.__fenixHL = null; emit({ phase: 'cancel' }); leaveReplay(job); closeCover(); }); }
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

// Al terminar de analizar una repetición abierta: arma los highlights (modo «Resumen», ambos equipos) y los graba solos.
export async function autoHighlights(rec) {
  try {
    if (!autoHlEnabled() || !rec || window.__fenixHL || busy || (typeof navigator !== 'undefined' && navigator.webdriver)) return; // en pruebas automáticas no graba solo
    if (window.__fenixCurrentId !== rec.replayId || (rec.replayIds && rec.replayIds.length > 1)) return;
    const part = rec.parts && rec.parts[rec.partIdx]; if (!part) return;
    const teams = await db.all('teams'); const tn = (id, d) => { const t = teams.find((x) => x.id === id); return t ? t.name : d; }; void ownTeamId;
    const ev = detectEvents(part, analyzePart(part)); if (!ev.exact) return; // con tiempos aproximados no se graba solo
    const matchSec = (part.ticks || 0) / 60; const clips = selectClips(ev.events, Object.assign(optionsFor('best'), { matchSec, slow: true, pauses: pauseRanges(part) }), null); if (!clips.length) return;
    startHighlights({ goals: ev.events, opts: { slow: true }, clips, rec: { replayId: rec.replayId, replayIds: null, parts: [part], partIdx: 0 }, name: String(rec.name || 'partido').replace(/[^\w-]+/g, '-').slice(0, 30), openReplay: () => {}, names: { R: tn(rec.redTeamId, 'Rojo'), B: tn(rec.blueTeamId, 'Azul') }, auto: true });
  } catch (e) { /* nunca debe afectar al análisis */ }
}

// Interfaz para pruebas automáticas (y diagnóstico): eventos y clips de la repetición abierta, con el mismo código que usa el panel.
async function currentInfo(mode) {
  const id = window.__fenixCurrentId; const rec = id && (await db.get('matches', id)); if (!rec || !rec.parts) return null;
  const part = rec.parts[rec.partIdx]; const det = detectEvents(part, analyzePart(part)); const clips = selectClips(det.events, optionsFor(mode || 'full'), null);
  window.__fenixHLRec = rec; window.__fenixHLEvents = det.events; return { id, exact: det.exact, counts: det.counts, events: det.events, clips, gx: part.hl && part.hl.gx, score: [rec.parts[rec.partIdx].scoreRed, rec.parts[rec.partIdx].scoreBlue], kicks: (part.kicks || []).length, withFrame: (part.kicks || []).filter((k) => k[4] != null).length, withSpeed: (part.kicks || []).filter((k) => k.length > 5).length, trk: part.trk ? part.trk.t.length : 0, trkF: part.trk && part.trk.f ? part.trk.f.length : 0, pauses: pauseRanges(part) };
}
try { window.__fenixHLApi = { current: currentInfo, start: (clips, opts) => startHighlights({ goals: window.__fenixHLEvents, clips, rec: window.__fenixHLRec, name: 'prueba', openReplay: () => {}, names: { R: 'Rojo', B: 'Azul' }, opts }) }; } catch (e) { /* sin ventana */ }
