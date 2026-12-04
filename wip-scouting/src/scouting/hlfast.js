/* global VideoEncoder, VideoFrame */
// Codificador de video rápido (WebCodecs + MP4): el que llama dibuja cada cuadro REAL del motor y lo codifica con el codificador del dispositivo (WebCodecs),
// sin esperar a que pase el tiempo real. Devuelve null si el dispositivo no permite este método (entonces se usa el grabador normal).
import { muxMp4 } from './mp4mux';

const FPS = 30;
const CODECS = ['avc1.42E01F', 'avc1.4D401F', 'avc1.64001F', 'avc1.640028', 'avc1.42E01E'];
const tick = () => new Promise((r) => setTimeout(r, 0));

export async function pickCodec(W, H, bps) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  for (const codec of CODECS) { try { const cfg = { codec, width: W, height: H, bitrate: bps || 4000000, framerate: FPS, avc: { format: 'avc' } }; const r = await VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) { /* siguiente */ } }
  return null;
}

// Sesión de codificación: el que llama dibuja en `canvas` (1280x720) y llama a frame() por cada cuadro a 30 fps; finish() devuelve el MP4.
export async function openSession(canvas, bps) {
  const W = canvas.width, H = canvas.height; const cfg = await pickCodec(W, H, bps); if (!cfg) return null;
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
export const FAST_FPS = FPS;

