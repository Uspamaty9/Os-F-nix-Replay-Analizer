// Escudo del equipo para informes y tarjetas: carga la imagen una sola vez y la deja lista para el PDF (RGB crudo sobre fondo oscuro) y para canvas.
import { Pdf } from './pdf';
let imgP = null;
// escudo-nombre.png (con el lazo «Associação Esportiva Fênix») es de 720×720 con margen: se recorta a la zona útil.
export const CREST_CROP = { sx: 100, sy: 90, sw: 520, sh: 500 };
export function loadCrestImage() {
  if (!imgP) imgP = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = (process.env.PUBLIC_URL || '') + '/brand/escudo-nombre.png'; });
  return imgP;
}
// Prepara Pdf.crest (si falla, los informes salen igual, sin escudo).
export async function loadCrest() {
  try {
    if (Pdf.crest) return true;
    const im = await loadCrestImage(); if (!im) return false;
    const S = 192, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
    g.fillStyle = '#111111'; g.fillRect(0, 0, S, S); const k = CREST_CROP; const dh = Math.round(S * k.sh / k.sw); g.drawImage(im, k.sx, k.sy, k.sw, k.sh, 0, Math.round((S - dh) / 2), S, dh);
    const d = g.getImageData(0, 0, S, S).data; let s = '';
    for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(d[i], d[i + 1], d[i + 2]);
    Pdf.crest = { w: S, h: S, data: s }; return true;
  } catch (e) { return false; }
}
