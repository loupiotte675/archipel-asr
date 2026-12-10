// Progression gardée sur le téléphone (pas de compte, pas d'inscription).
const KEY = 'archipel-asr-v1';
const base = () => ({ missions: {}, carnet: [], lastVisit: 0 });

let data = load();
function load() {
  try { const raw = localStorage.getItem(KEY); return raw ? { ...base(), ...JSON.parse(raw) } : base(); } catch { return base(); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* stockage indisponible : on continue sans */ } }

// Demande au navigateur de ne pas effacer la progression
try { navigator.storage?.persist?.(); } catch { /* rien */ }

export const get = () => data;

export function visit() { const prev = data.lastVisit; data.lastVisit = Date.now(); save(); return prev; }

export function markMission(id) {
  const m = data.missions[id] || { done: 0 };
  m.done++; m.last = Date.now();
  data.missions[id] = m; save();
}

export function addWords(ids) {
  const added = ids.filter((i) => !data.carnet.includes(i));
  data.carnet.push(...added); save();
  return added;
}

// Tout effacer : missions jouées, carnet, date de visite (bouton des réglages).
export function reset() { data = base(); try { localStorage.removeItem(KEY); } catch { /* rien */ } }
