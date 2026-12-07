// SONIDO de los highlights: se arma con los sonidos ORIGINALES del juego (patada, gol, público; el motor los publica en window.__fenixAudio) colocados en los
// instantes reales de la repetición. Solo suena lo que está dentro de cada tramo; el público sube en los goles y baja en los remates; mezcla nivelada con limitador.
export const SR = 48000;
// tl: [{ f0, f1, t: [ms de repetición por cuadro codificado] }] (un elemento por tramo grabado) · fps · sounds: { kicks: [ms], goals: [ms], shots: [ms] }
export async function mixAudio(tl, fps, sounds) {
  const A = typeof window !== 'undefined' ? window.__fenixAudio : null; if (!A || typeof OfflineAudioContext === 'undefined') return null;
  const kick = A.bp, goal = A.Io, crowd = A.ho; if (!kick && !goal && !crowd) return null;
  const nF = tl.reduce((n, s) => Math.max(n, s.f1 + 1), 0); const dur = nF / fps; if (!(dur > 0.5)) return null;
  const ctx = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.12;
  const master = ctx.createGain(); master.gain.value = 0; master.connect(comp); comp.connect(ctx.destination);
  const vt = (seg, ms) => { // instante de video (s) en que la repetición está en `ms` dentro del tramo (null si no cae dentro)
    const t = seg.t; if (!t.length || ms < t[0] - 40 || ms > t[t.length - 1] + 40) return null; let lo = 0, hi = t.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] < ms) lo = m + 1; else hi = m; } return (seg.f0 + lo) / fps; };
  const play = (buf, at, g) => { if (!buf || at == null) return; const s = ctx.createBufferSource(); s.buffer = buf; const gn = ctx.createGain(); gn.gain.value = g; s.connect(gn); gn.connect(master); s.start(Math.max(0, at)); };
  const cg = ctx.createGain(); cg.gain.value = 0; cg.connect(master); const cr = { next: 0 };
  if (crowd) { const s = ctx.createBufferSource(); s.buffer = crowd; s.loop = true; s.connect(cg); s.start(0); }
  const BASE = 0.32;
  tl.forEach((seg) => {
    const a = seg.f0 / fps, b = (seg.f1 + 1) / fps; // el tramo suena entero; al final se apaga en 0,3 s y al inicio entra en 0,1 s
    master.gain.setValueAtTime(0, Math.max(0, a - 0.001)); master.gain.linearRampToValueAtTime(1, a + 0.1); master.gain.setValueAtTime(1, Math.max(a + 0.1, b - 0.3)); master.gain.linearRampToValueAtTime(0, b);
    cg.gain.setValueAtTime(BASE, a);
    (sounds.kicks || []).forEach((ms) => { const at = vt(seg, ms); if (at != null) play(kick, at, 0.9); });
    (sounds.shots || []).forEach((ms) => { const at = vt(seg, ms); if (at != null) { cg.gain.setValueAtTime(BASE, Math.max(a, at - 0.4)); cg.gain.linearRampToValueAtTime(0.12, at); cg.gain.linearRampToValueAtTime(BASE, Math.min(b, at + 1.5)); } });
    (sounds.goals || []).forEach((ms) => { const at = vt(seg, ms); if (at != null) { play(goal, at, 1); cg.gain.setValueAtTime(BASE, Math.max(a, at - 0.2)); cg.gain.linearRampToValueAtTime(1, at + 0.4); cg.gain.setValueAtTime(1, at + 2.4); cg.gain.linearRampToValueAtTime(BASE, Math.min(b, at + 4)); } });
  });
  void cr; const r = await ctx.startRendering();
  return { pcm: [r.getChannelData(0), r.getChannelData(Math.min(1, r.numberOfChannels - 1))], sampleRate: SR };
}
