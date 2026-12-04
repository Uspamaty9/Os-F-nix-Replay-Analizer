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

// env = { part, geo, names:{R,B} }. Devuelve { bytes, mime, ext, seconds } o null si no es posible.
export async function exportFast(clips, env, onProgress, shouldCancel, canvasFactory) {
  const cfg = await pickCodec(); if (!cfg) return null;
  const canvas = canvasFactory ? canvasFactory(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); const ctx = canvas.getContext('2d');
  const nicks = (env.part.players || []).map((p) => p.nick); const e2 = { part: env.part, geo: env.geo, names: env.names, nicks };
  const samples = []; let avcC = null, failed = null;
  const enc = new VideoEncoder({
    output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (!avcC && meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description); samples.push({ data: d, key: chunk.type === 'key' }); },
    error: (e) => { failed = e; },
  });
  enc.configure(cfg);
  let fi = 0; const push = async (draw) => {
    if (failed) throw failed; while (enc.encodeQueueSize > 6) await tick();
    draw(); const vf = new VideoFrame(canvas, { timestamp: Math.round(fi * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(vf, { keyFrame: fi % 60 === 0 }); vf.close(); fi++;
  };
  for (let ci = 0; ci < clips.length; ci++) {
    if (shouldCancel && shouldCancel()) break;
    const c = clips[ci]; onProgress && onProgress(ci, clips.length); const n = Math.round(c.seconds * FPS);
    for (let f = 0; f < n; f++) {
      const t = c.t0 + (f / FPS) * 60; const a = Math.min(1, f / 10, (n - f) / 10);
      await push(() => drawFrame(ctx, W, H, e2, c, t, a));
      if (f % 20 === 0) await tick(); // deja respirar a la pantalla
    }
    for (let k = 0; k < 8; k++) await push(() => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); });
  }
  await enc.flush(); enc.close(); if (failed) throw failed;
  if (shouldCancel && shouldCancel()) return null;
  if (!avcC || !samples.length) return null;
  return { bytes: muxMp4({ width: W, height: H, fps: FPS, samples, avcC }), mime: 'video/mp4', ext: 'mp4', seconds: samples.length / FPS };
}
