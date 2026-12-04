/* global VideoEncoder, VideoFrame */
// Video de highlights RÁPIDO: dibuja cada cuadro desde los datos guardados y lo codifica con el codificador del dispositivo (WebCodecs),
// sin esperar a que pase el tiempo real. Devuelve null si el dispositivo no permite este método (entonces se usa el grabador normal).
import { drawFrame } from './highlights';
import { muxMp4 } from './mp4mux';

const W = 1280, H = 720, FPS = 30;
const CODECS = ['avc1.42E01F', 'avc1.4D401F', 'avc1.64001F', 'avc1.640028', 'avc1.42E01E'];
const tick = () => new Promise((r) => setTimeout(r, 0));

export async function pickCodec() {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  for (const codec of CODECS) { try { const cfg = { codec, width: W, height: H, bitrate: 4000000, framerate: FPS, avc: { format: 'avc' } }; const r = await VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) { /* siguiente */ } }
  return null;
}

// Sesión de codificación: el que llama dibuja en `canvas` (1280x720) y llama a frame() por cada cuadro a 30 fps; finish() devuelve el MP4.
export async function openSession(canvas) {
  const cfg = await pickCodec(); if (!cfg) return null;
  const samples = []; let avcC = null, failed = null, fi = 0;
  const enc = new VideoEncoder({
    output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (!avcC && meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description); samples.push({ data: d, key: chunk.type === 'key' }); },
    error: (e) => { failed = e; },
  });
  enc.configure(cfg);
  return {
    async frame() {
      if (failed) throw failed; while (enc.encodeQueueSize > 6) await tick();
      const vf = new VideoFrame(canvas, { timestamp: Math.round(fi * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(vf, { keyFrame: fi % 60 === 0 }); vf.close(); fi++;
    },
    async finish() {
      await enc.flush(); enc.close(); if (failed) throw failed; if (!avcC || !samples.length) return null;
      return { bytes: muxMp4({ width: W, height: H, fps: FPS, samples, avcC }), mime: 'video/mp4', ext: 'mp4', seconds: samples.length / FPS };
    },
    abort() { try { enc.close(); } catch (e) { /* ya cerrado */ } },
  };
}
export const FAST_SIZE = { W, H, FPS };

// Video con cancha dibujada (sin la repetición real). env = { part, geo, names:{R,B} }. Devuelve { bytes, mime, ext, seconds } o null.
export async function exportFast(clips, env, onProgress, shouldCancel, canvasFactory) {
  const canvas = canvasFactory ? canvasFactory(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); const ctx = canvas.getContext('2d');
  const ses = await openSession(canvas); if (!ses) return null;
  const nicks = (env.part.players || []).map((p) => p.nick); const e2 = { part: env.part, geo: env.geo, names: env.names, nicks };
  try {
    for (let ci = 0; ci < clips.length; ci++) {
      if (shouldCancel && shouldCancel()) { ses.abort(); return null; }
      const c = clips[ci]; onProgress && onProgress(ci, clips.length); const n = Math.round(c.seconds * FPS);
      for (let f = 0; f < n; f++) {
        const t = c.t0 + (f / FPS) * 60; const a = Math.min(1, f / 10, (n - f) / 10);
        drawFrame(ctx, W, H, e2, c, t, a); await ses.frame();
        if (f % 20 === 0) await tick(); // deja respirar a la pantalla
      }
      for (let k = 0; k < 8; k++) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); await ses.frame(); }
    }
    return await ses.finish();
  } catch (e) { ses.abort(); throw e; }
}
