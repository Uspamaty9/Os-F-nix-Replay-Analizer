// Aviso de versión nueva: NO bloquea nada, solo avisa y deja seguir usando la app.
// CI escribe version.json {build, apk} en la rama «apks» (repositorio público) y compila cada APK con REACT_APP_BUILD = número de ejecución.
export const BUILD = (typeof window !== 'undefined' && window.__fenixBuild != null ? Number(window.__fenixBuild) : Number(process.env.REACT_APP_BUILD)) || 0;
const BASE = 'https://raw.githubusercontent.com/Uspamaty9/os-f-nix-replay-analizer/apks/';

export async function checkUpdate(fetchImpl) {
  if (!BUILD) return null; // compilación local sin número: no se compara
  try {
    const r = await (fetchImpl || fetch)(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null;
    const j = await r.json(); if (!j || !(Number(j.build) > BUILD)) return null;
    return { build: Number(j.build), url: BASE + encodeURIComponent(j.apk || 'Os-Fenix-Replay-Analyzer-Motor-Reproduccion-v4-Scouting.apk'), date: j.date || '' };
  } catch (e) { return null; }
}

let shown = false;
export function showUpdateBanner(u) {
  if (shown || typeof document === 'undefined') return; shown = true;
  const el = document.createElement('div'); el.setAttribute('data-fenix-update', '1');
  el.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147483000;background:#1b1f2a;color:#fff;border:1.5px solid #C89A3D;border-radius:14px;padding:10px 12px;font:600 13px/1.35 system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.45)';
  el.innerHTML = '<span style="flex:1">Hay una versión más reciente de la app. Puedes seguir usándola; actualiza cuando quieras.</span>';
  const mk = (t, primary, fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'border:0;border-radius:10px;padding:8px 12px;font:700 13px system-ui;' + (primary ? 'background:#C89A3D;color:#111' : 'background:rgba(255,255,255,.12);color:#fff'); b.onclick = fn; return b; };
  const msg = el.querySelector('span'); let btn = null;
  const native = typeof window !== 'undefined' && window.FenixNative && typeof window.FenixNative.installApk === 'function';
  const fallback = () => { try { window.open(u.url, '_blank'); } catch (e) { window.location.href = u.url; } };
  window.__fenixUpd = (st, pct) => {
    if (st === 'progreso') msg.textContent = 'Descargando la actualización… ' + pct + '%';
    else if (st === 'listo') { msg.textContent = 'Listo. Toca «Instalar» en la pantalla que se abre.'; if (btn) { btn.disabled = false; btn.textContent = 'Actualizar'; } }
    else if (st === 'permiso') { msg.textContent = 'Activa «Permitir de esta fuente» para Tactical Analyzer, vuelve y toca Actualizar.'; if (btn) { btn.disabled = false; btn.textContent = 'Actualizar'; } }
    else { msg.textContent = 'No se pudo descargar aquí. Toca Actualizar para intentarlo de nuevo.'; if (btn) { btn.disabled = false; btn.textContent = 'Reintentar'; } }
  };
  btn = mk('Actualizar', true, () => {
    if (!native) return fallback();
    btn.disabled = true; btn.textContent = '…'; msg.textContent = 'Descargando la actualización…';
    try { window.FenixNative.installApk(u.url); } catch (e) { fallback(); }
  });
  el.appendChild(btn);
  el.appendChild(mk('Después', false, () => el.remove()));
  document.body.appendChild(el);
}

let started = false;
export function startUpdateCheck() {
  if (started || typeof window === 'undefined') return; started = true;
  const go = async () => { if (navigator.onLine === false) return; const u = await checkUpdate(); if (u) showUpdateBanner(u); };
  setTimeout(go, 6000); setInterval(go, 6 * 3600 * 1000);
}
