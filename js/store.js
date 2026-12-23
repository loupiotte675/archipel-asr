// Progression gardée sur le téléphone (pas de compte, pas d'inscription).
const KEY = 'archipel-asr-v1';
const base = () => ({ missions: {}, carnet: [], lastVisit: 0, enCours: {}, derniere: null, revues: null, sauvegarde: 0 });

let data = load();
function load() {
  try { const raw = localStorage.getItem(KEY); return raw ? { ...base(), ...JSON.parse(raw) } : base(); } catch { return base(); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* stockage indisponible : on continue sans */ } }

// Demande au navigateur de ne pas effacer la progression
try { navigator.storage?.persist?.(); } catch { /* rien */ }

export const get = () => data;

export function visit() { const prev = data.lastVisit; data.lastVisit = Date.now(); save(); return prev; }

// ---------- Révisions programmées ----------
// Une mission réussie revient après 1 jour, puis 3, 7, 16, 35 et 80 jours : juste avant l'oubli.
const JOUR = 86400000;
export const INTERVALLES = [1, 3, 7, 16, 35, 80];
export const REVISIONS_PAR_JOUR = 3;
const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const palier = (m) => m.box ?? Math.min(Math.max(m.done, 1) - 1, INTERVALLES.length - 1);
const echeance = (m) => { const d = new Date(minuit(m.last || 0)); d.setDate(d.getDate() + INTERVALLES[palier(m)]); return d.getTime(); };
export const estDue = (id) => { const m = data.missions[id]; return !!m && echeance(m) <= Date.now(); };
const revuesDuJour = () => (data.revues?.j === minuit(Date.now()) ? data.revues.n : 0);
// Les révisions du jour, la plus en retard d'abord. Jamais plus de 3 par jour : une pause ne crée pas une montagne.
export function aRevoir() {
  const reste = Math.max(0, REVISIONS_PAR_JOUR - revuesDuJour());
  return Object.keys(data.missions).filter(estDue).sort((a, b) => echeance(data.missions[a]) - echeance(data.missions[b])).slice(0, reste);
}

// Mission réussie. dur = il a fallu la solution : elle reviendra plus vite.
export function markMission(id, { dur = false, flemme = false } = {}) {
  const old = data.missions[id];
  const m = old || { done: 0, box: 0 };
  if (old) {
    const due = estDue(id), p = palier(old);
    m.box = dur ? Math.max(0, p - 1) : due ? Math.min(p + 1, INTERVALLES.length - 1) : p;
    if (due) data.revues = { j: minuit(Date.now()), n: revuesDuJour() + 1 };
  }
  m.done++; m.last = Date.now();
  data.missions[id] = m;
  if (!flemme) data.derniere = id;
  save();
}

// ---------- Mission quittée au milieu ----------
const cleEnCours = (id, flemme) => id + (flemme ? '~flemme' : '');
export const lireEnCours = (id, flemme) => data.enCours[cleEnCours(id, flemme)] || null;
export function garderEnCours(id, flemme, etat) {
  data.enCours[cleEnCours(id, flemme)] = { ...etat, t: Date.now() };
  const k = Object.keys(data.enCours).sort((a, b) => data.enCours[b].t - data.enCours[a].t);
  k.slice(8).forEach((x) => delete data.enCours[x]);
  save();
}
export function oublierEnCours(id, flemme) { delete data.enCours[cleEnCours(id, flemme)]; save(); }
export function dernierEnCours() {
  const [k, e] = Object.entries(data.enCours).sort((a, b) => b[1].t - a[1].t)[0] || [];
  return k ? { id: k.replace(/~flemme$/, ''), flemme: k.endsWith('~flemme'), etat: e } : null;
}

// ---------- Sauvegarde dans un fichier ----------
export function exporter() {
  data.sauvegarde = Date.now(); save();
  return JSON.stringify({ appli: 'archipel-asr', version: 1, date: new Date().toISOString(), donnees: { missions: data.missions, carnet: data.carnet, derniere: data.derniere } });
}
// Récupérer une sauvegarde ne fait jamais rien perdre : on garde le meilleur du téléphone et du fichier.
export function importer(texte, { missions, mots }) {
  const f = JSON.parse(texte), d = f?.donnees;
  if (f?.appli !== 'archipel-asr' || !d || typeof d.missions !== 'object' || !d.missions || !Array.isArray(d.carnet)) throw new Error('format');
  const maintenant = Date.now(); let n = 0;
  for (const [id, x] of Object.entries(d.missions)) {
    if (!missions.has(id) || !(x?.done > 0) || !Number.isFinite(x.last)) continue;
    const box = Number.isInteger(x.box) && x.box >= 0 && x.box < INTERVALLES.length ? x.box : undefined;
    const lu = { done: Math.floor(x.done), last: Math.min(x.last, maintenant), ...(box == null ? {} : { box }) };
    const ici = data.missions[id];
    if (!ici) n++;
    const recent = !ici || lu.last > ici.last ? lu : ici;
    data.missions[id] = { ...recent, done: Math.max(lu.done, ici?.done || 0) };
  }
  data.carnet = [...new Set([...data.carnet, ...d.carnet.filter((w) => mots.has(w))])];
  if (!data.derniere && missions.has(d.derniere)) data.derniere = d.derniere;
  save();
  return n;
}

export function addWords(ids) {
  const added = ids.filter((i) => !data.carnet.includes(i));
  data.carnet.push(...added); save();
  return added;
}

// Tout effacer : missions jouées, carnet, date de visite (bouton des réglages).
export function reset() { data = base(); try { localStorage.removeItem(KEY); } catch { /* rien */ } }
