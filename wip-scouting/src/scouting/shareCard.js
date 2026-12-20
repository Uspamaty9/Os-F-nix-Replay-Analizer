// Tarjeta del partido como imagen (1080×1350, lista para WhatsApp/redes). Solo usa datos del análisis: nada se inventa.
import { loadCrestImage } from './brand';
import { saveFile, toast, slug, stamp } from './ui';
import { teamName, fmtDate, fmtDur, fmtNum, fmtPct } from './model';

const G = '#C89A3D', RED = '#7A0E1A', IV = '#F7F3E8', RB = '#D9434F', BB = '#4A8AD4';
const OSW = "'Oswald','Arial Narrow',sans-serif", POP = "'Poppins','Helvetica Neue',Arial,sans-serif";

// Si hubo goles pero el motor no detectó NINGÚN tiro (p. ej. mapa personalizado), los tiros a puerta no son 0: no están disponibles.
export function shotsUnavailable(an) { const R = an.teams.R, B = an.teams.B; return (R.shotsOT || 0) + (B.shotsOT || 0) === 0 && (R.goals || 0) + (B.goals || 0) > 0; }

function clip(g, t, w) { t = String(t); while (t.length > 2 && g.measureText(t).width > w) t = t.slice(0, -2) + '…'; return t; }

export async function drawMatchCard(model, matchId) {
  const m = model.matchById.get(matchId); if (!m) return null; const an = m.an;
  const rn = teamName(model, m.redTeamId, 'Rojo'), bn = teamName(model, m.blueTeamId, 'Azul');
  try { if (document.fonts && document.fonts.load) await Promise.all(['700 100px Oswald', '500 30px Oswald', '600 30px Poppins', '400 30px Poppins'].map((f) => document.fonts.load(f))); } catch (e) { /* sin fuentes: se usan las del sistema */ }
  const nG = (an.goalsList || []).length, W = 1080, H = 1350 + Math.max(0, nG - 5) * 40, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, 0, 40, W / 2, 0, 1100); bg.addColorStop(0, '#6b0f1a'); bg.addColorStop(0.45, '#2a0a0f'); bg.addColorStop(0.85, '#111111'); g.fillStyle = '#111111'; g.fillRect(0, 0, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const bar = g.createLinearGradient(0, 0, W, 0); bar.addColorStop(0, G); bar.addColorStop(0.5, '#E6C277'); bar.addColorStop(1, G); g.fillStyle = bar; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
  const im = await loadCrestImage(); if (im) g.drawImage(im, 110, -26, 270, 270);
  // Nombre de la app junto al escudo, como en el inicio
  g.textAlign = 'left'; g.fillStyle = G; g.font = '500 26px ' + OSW; if ('letterSpacing' in g) g.letterSpacing = '8px'; g.fillText('● OS FÊNIX', 396, 88); if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.font = '700 84px ' + OSW; g.fillStyle = IV; g.fillText('TACTICAL', 396, 166); g.fillStyle = G; g.fillText('ANALYZER', 396, 244);
  // Marcador
  g.textAlign = 'center'; g.fillStyle = IV; g.font = '700 190px ' + OSW; g.fillText(m.score[0] + ' – ' + m.score[1], W / 2, 430);
  g.font = '600 40px ' + OSW; g.textAlign = 'left'; g.fillStyle = RB; g.beginPath(); g.arc(70, 480, 11, 0, 7); g.fill(); g.fillStyle = IV; g.fillText(clip(g, rn.toUpperCase(), 360), 94, 494);
  g.textAlign = 'right'; g.fillStyle = BB; g.beginPath(); g.arc(W - 70, 480, 11, 0, 7); g.fill(); g.fillStyle = IV; g.fillText(clip(g, bn.toUpperCase(), 360), W - 94, 494);
  g.textAlign = 'center'; g.fillStyle = 'rgba(247,243,232,.7)'; g.font = '400 26px ' + POP; g.fillText(clip(g, fmtDate(m.date) + ' · ' + fmtDur(m.ticks) + (an.stadium ? ' · ' + an.stadium : ''), W - 120), W / 2, 540);
  let y = 585; const line = (yy) => { g.fillStyle = 'rgba(200,154,61,.55)'; g.fillRect(60, yy, W - 120, 2); };
  line(y); y += 52;
  // Goles
  const kk = m.rec.parts[m.rec.partIdx].kicks; const goals = an.goalsList || [];
  if (goals.length) {
    g.textAlign = 'left'; g.fillStyle = G; g.font = '600 28px ' + OSW; if ('letterSpacing' in g) g.letterSpacing = '5px'; g.fillText('GOLES', 60, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; y += 14;
    goals.forEach((q) => {
      y += 40; const k = kk[q.ki]; const t = k && k[3] != null ? fmtDur(k[3]) : '';
      g.fillStyle = q.f === 'B' ? BB : RB; g.beginPath(); g.arc(70, y - 9, 8, 0, 7); g.fill();
      g.fillStyle = 'rgba(247,243,232,.65)'; g.font = '500 25px ' + POP; g.textAlign = 'left'; g.fillText(t, 96, y);
      g.fillStyle = IV; g.font = '600 28px ' + POP; const nm = (an.names[q.s] || '?') + (q.own ? ' (en propia)' : ''); g.fillText(clip(g, nm, 420), 190, y);
      if (q.a >= 0) { g.fillStyle = 'rgba(247,243,232,.6)'; g.font = '400 24px ' + POP; g.textAlign = 'right'; g.fillText(clip(g, 'asist. ' + an.names[q.a], 380), W - 60, y); }
    });
    y += 30; line(y); y += 52;
  }
  // Estadísticas (solo las que existen)
  const R = an.teams.R, B = an.teams.B; const rows = [];
  if (R.possession != null && B.possession != null) rows.push(['POSESIÓN', Math.round(R.possession * 100), Math.round(B.possession * 100), (v) => v + '%']);
  if (!shotsUnavailable(an)) rows.push(['TIROS A PUERTA', Math.max(R.shotsOT || 0, R.goals || 0), Math.max(B.shotsOT || 0, B.goals || 0), (v) => String(v)]);
  rows.push(['PASES COMPLETADOS', R.passesCompleted || 0, B.passesCompleted || 0, (v) => String(v)]);
  rows.forEach((r) => {
    const tot = r[1] + r[2]; g.textAlign = 'center'; g.fillStyle = 'rgba(247,243,232,.75)'; g.font = '500 24px ' + OSW; if ('letterSpacing' in g) g.letterSpacing = '4px'; g.fillText(r[0], W / 2, y); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = '700 40px ' + OSW; g.fillStyle = IV; g.textAlign = 'left'; g.fillText(r[3](r[1]), 60, y + 46); g.textAlign = 'right'; g.fillText(r[3](r[2]), W - 60, y + 46);
    const x0 = 200, w = W - 400, h = 16, yy = y + 24, wr = tot ? (r[1] / tot) * w : w / 2;
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x0, yy, w, h); g.fillStyle = RB; g.fillRect(x0, yy, wr, h); g.fillStyle = BB; g.fillRect(x0 + wr, yy, w - wr, h);
    y += 88;
  });
  if (m.mvp) { g.textAlign = 'center'; g.fillStyle = G; g.font = '600 30px ' + POP; g.fillText('★ MVP: ' + clip(g, m.mvp.nick, 420) + ' (' + fmtNum(m.mvp.rating, 1) + ')', W / 2, y + 14); }
  g.textAlign = 'center'; g.fillStyle = 'rgba(247,243,232,.55)'; g.font = '500 22px ' + OSW; if ('letterSpacing' in g) g.letterSpacing = '5px'; g.fillText('OS FÊNIX · TACTICAL ANALYZER', W / 2, H - 26); if ('letterSpacing' in g) g.letterSpacing = '0px';
  return { canvas: c, finalY: y };
}

export async function shareMatchCard(model, matchId) {
  try {
    toast('Creando imagen…'); const r = await drawMatchCard(model, matchId); if (!r) { toast('No se pudo crear la imagen'); return; }
    const m = model.matchById.get(matchId); const name = 'Partido-' + slug(teamName(model, m.redTeamId, 'Rojo') + '-' + teamName(model, m.blueTeamId, 'Azul')) + '-' + stamp() + '.png';
    const blob = await new Promise((res) => r.canvas.toBlob(res, 'image/png')); if (!blob) { toast('No se pudo crear la imagen'); return; }
    const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Resultado del partido' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    await saveFile(name, 'image/png', new Uint8Array(await blob.arrayBuffer()));
  } catch (e) { console.warn('shareCard', e); toast('No se pudo crear la imagen'); }
}
