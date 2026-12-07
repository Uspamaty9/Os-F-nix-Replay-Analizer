/* global VideoEncoder, VideoFrame, AudioEncoder, AudioData */
// Codificador de video rápido (WebCodecs + MP4): el que llama dibuja cada cuadro REAL del motor y lo codifica con el codificador del dispositivo (WebCodecs),
// sin esperar a que pase el tiempo real. Devuelve null si el dispositivo no permite este método (entonces se usa el grabador normal).
import { muxMp4 } from './mp4mux';

const FPS = 30;
const CODECS = ['avc1.42E01F', 'avc1.4D401F', 'avc1.64001F', 'avc1.640028', 'avc1.42E01E'];
const tick = () => new Promise((r) => setTimeout(r, 0));

export async function pickCodec(W, H, bps, fps) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  for (const codec of CODECS) { try { const cfg = { codec, width: W, height: H, bitrate: bps || 4000000, framerate: fps || FPS, avc: { format: 'avc' } }; const r = await VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) { /* siguiente */ } }
  return null;
}

// Sesión de codificación: el que llama dibuja en `canvas` (1280x720) y llama a frame() por cada cuadro a 30 fps; finish() devuelve el MP4.
export async function openSession(canvas, bps, fps0) {
  const W = canvas.width, H = canvas.height; let fps = fps0 || FPS; let cfg = await pickCodec(W, H, bps, fps); if (!cfg && fps > FPS) { fps = FPS; cfg = await pickCodec(W, H, bps, fps); } if (!cfg) return null; // si no aguanta 60 fps, se baja a 30
  const samples = []; let avcC = null, failed = null, fi = 0, audio = null;
  const enc = new VideoEncoder({
    output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (!avcC && meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description); samples.push({ data: d, key: chunk.type === 'key' }); },
    error: (e) => { failed = e; },
  });
  enc.configure(cfg);
  return {
    async frame() {
      if (failed) throw failed; while (enc.encodeQueueSize > 6) await tick();
      const vf = new VideoFrame(canvas, { timestamp: Math.round(fi * 1e6 / fps), duration: Math.round(1e6 / fps) });
      enc.encode(vf, { keyFrame: fi % (fps * 2) === 0 }); vf.close(); fi++;
    },
    async finish() {
      await enc.flush(); enc.close(); if (failed) throw failed; if (!avcC || !samples.length) return null;
      return { bytes: muxMp4({ width: W, height: H, fps, samples, avcC, audio }), audio: !!audio, mime: 'video/mp4', ext: 'mp4', seconds: samples.length / fps, fps };
    },
    // Pista de sonido (PCM float por canal, 48 kHz): se codifica con WebCodecs (AAC si el dispositivo puede; si no, Opus). Devuelve el códec usado o null.
    async addAudio(pcm, sampleRate) {
      if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined' || !pcm || !pcm.length) return null;
      const ch = pcm.length; const base = { sampleRate, numberOfChannels: ch, bitrate: 128000 }; let codec = null;
      for (const c of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { try { const r = await AudioEncoder.isConfigSupported(Object.assign({ codec: c[0] }, base)); if (r && r.supported) { codec = c; break; } } catch (e) { /* siguiente */ } }
      if (!codec) return null;
      const out = []; let asc = null, err = null; let last = 0;
      const ae = new AudioEncoder({ output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (!asc && meta && meta.decoderConfig && meta.decoderConfig.description) asc = new Uint8Array(meta.decoderConfig.description); out.push({ data: d, ts: chunk.timestamp }); }, error: (e) => { err = e; } });
      ae.configure(Object.assign({ codec: codec[0] }, base)); const n = pcm[0].length; const BL = 4800;
      for (let i = 0; i < n; i += BL) { const len = Math.min(BL, n - i); const buf = new Float32Array(len * ch); for (let c = 0; c < ch; c++) buf.set(pcm[c].subarray(i, i + len), c * len); const ad = new AudioData({ format: 'f32-planar', sampleRate, numberOfFrames: len, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / sampleRate), data: buf }); ae.encode(ad); ad.close(); if (err) throw err; }
      await ae.flush(); ae.close(); if (err) throw err; if (!out.length) return null;
      // duración de cada paquete = diferencia de marcas de tiempo (en muestras)
      const samplesA = out.map((o, i) => { const next = i + 1 < out.length ? out[i + 1].ts : Math.round(n * 1e6 / sampleRate); return { data: o.data, dur: Math.max(1, Math.round((next - o.ts) * sampleRate / 1e6)) }; }); last = samplesA.length;
      audio = { codec: codec[1], sampleRate, channels: ch, asc, samples: samplesA }; return last ? codec[1] : null;
    },
    get fps() { return fps; },
    abort() { try { enc.close(); } catch (e) { /* ya cerrado */ } },
  };
}
export const FAST_FPS = FPS;

