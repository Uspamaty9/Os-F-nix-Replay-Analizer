// Escudo del equipo para informes y tarjetas: carga la imagen una sola vez y la deja lista para el PDF (RGB crudo sobre fondo oscuro) y para canvas.
import { Pdf } from './pdf';
let imgP = null;
export function loadCrestImage() {
  if (!imgP) imgP = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = (process.env.PUBLIC_URL || '') + '/brand/escudo.png'; });
  return imgP;
}
// Prepara Pdf.crest (si falla, los informes salen igual, sin escudo).
export async function loadCrest() {
  try {
    if (Pdf.crest) return true;
    const im = await loadCrestImage(); if (!im) return false;
    const S = 192, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
    g.fillStyle = '#111111'; g.fillRect(0, 0, S, S); g.drawImage(im, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S).data; let s = '';
    for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(d[i], d[i + 1], d[i + 2]);
    Pdf.crest = { w: S, h: S, data: s }; return true;
  } catch (e) { return false; }
}
