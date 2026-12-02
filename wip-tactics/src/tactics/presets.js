// Presets de la pizarra: conjuntos de fichas y figuras guardados en el dispositivo para aplicarlos rápido en cualquier pizarra.
const KEY = 'tactics.presets.v1';
export function loadPresets() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* sin almacenamiento */ } return list; }
export function addPreset(data, name) { const l = loadPresets(); l.push({ id: 'pr' + Date.now().toString(36), name: name || 'Preset ' + (l.length + 1), data }); return save(l); }
export function renamePreset(id, name) { return save(loadPresets().map((p) => (p.id === id ? { ...p, name } : p))); }
export function removePreset(id) { return save(loadPresets().filter((p) => p.id !== id)); }
