// Filet de sécurité de la progression. Ne remplace pas js/store.js : il le complète.
// 1. L'appli ouverte deux fois (icône et navigateur) : les deux progressions sont réunies, aucune n'écrase l'autre.
// 2. Une copie de secours est gardée dans une autre mémoire du téléphone (IndexedDB) et revient toute seule si la principale a été vidée.
import * as store from './store.js';
const KEY = 'archipel-asr-v1', DB = 'archipel-asr-filet', T = 'copies';
const lire = (t) => { try { const d = JSON.parse(t); return d && typeof d.missions === 'object' && d.missions ? d : null; } catch { return null; } };
const brut = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

let ouverte; const base = () => (ouverte ??= new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(T); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
const acces = async (mode, f) => { const d = await base(); return new Promise((ok, ko) => { const x = d.transaction(T, mode), r = f(x.objectStore(T)); x.oncomplete = () => ok(r.result); x.onerror = x.onabort = () => ko(x.error); }); };

// Réunit une autre progression avec celle en mémoire, sans jamais rien enlever. Rend vrai si quelque chose a été ajouté.
export function reunir(d, ici = store.get()) {
  let plus = false;
  for (const [id, m] of Object.entries(d.missions)) {
    if (!(m?.done > 0) || !Number.isFinite(m.last)) continue; const a = ici.missions[id];
    if (!a) { ici.missions[id] = { ...m }; plus = true; } else if (m.last > a.last || m.done > a.done) { Object.assign(a, m.last > a.last ? m : {}, { done: Math.max(a.done, m.done) }); plus = true; }
  }
  const mots = (Array.isArray(d.carnet) ? d.carnet : []).filter((w) => !ici.carnet.includes(w)); if (mots.length) { ici.carnet.push(...mots); plus = true; }
  if (d.derniere && (!ici.derniere || (ici.missions[d.derniere]?.last || 0) > (ici.missions[ici.derniere]?.last || 0)) && ici.derniere !== d.derniere) { ici.derniere = d.derniere; plus = true; }
  if (d.revues && (!ici.revues || d.revues.j > ici.revues.j || (d.revues.j === ici.revues.j && d.revues.n > ici.revues.n))) { ici.revues = { ...d.revues }; plus = true; }
  if ((d.sauvegarde || 0) > (ici.sauvegarde || 0)) ici.sauvegarde = d.sauvegarde;
  // Missions commencées : la version la plus récente, sauf si la mission a été réussie depuis.
  for (const [k, e] of Object.entries(d.enCours || {})) { const id = k.replace(/~flemme$/, ''), a = ici.enCours[k]; if (e?.t > (a?.t || 0) && !(ici.missions[id]?.last >= e.t)) { ici.enCours[k] = e; plus = true; } }
  return plus;
}
const ecrire = () => { try { localStorage.setItem(KEY, JSON.stringify(store.get())); } catch { /* rien */ } };

// Ajoute ici ce qui vient d'un autre appareil (js/synchro.js).
export const integrer = (d) => { const p = reunir(d); if (p) ecrire(); return p; };

let dernier = null, arret = false;
export async function copier() {
  const t = brut(), d = lire(t); if (arret || !d || t === dernier || !Object.keys(d.missions).length) return;
  try { await acces('readwrite', (s) => s.put({ t, date: Date.now() }, 'progression')); dernier = t; } catch { /* pas de copie possible : l'appli marche quand même */ }
}
// Remise à zéro voulue : la copie part aussi, sinon elle reviendrait.
export async function oublier() { arret = true; try { await acces('readwrite', (s) => s.delete('progression')); } catch { /* rien */ } }
export const etat = async () => { try { return (await acces('readonly', (s) => s.get('progression')))?.date || 0; } catch { return 0; } };

export async function demarrer(redessiner) {
  const croiser = () => { const d = lire(brut()); if (d && reunir(d)) { ecrire(); redessiner(0); } };
  addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    if (e.newValue) { const d = lire(e.newValue); if (d && reunir(d)) redessiner(0); } else if (e.key === KEY) { arret = true; location.reload(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') copier(); else croiser(); });
  addEventListener('pageshow', (e) => { if (e.persisted) croiser(); });
  addEventListener('pagehide', copier);
  try { // Au démarrage : la copie de secours rend ce qui manquerait.
    const c = await acces('readonly', (s) => s.get('progression')), d = lire(c?.t), avant = Object.keys(store.get().missions).length;
    if (d && reunir(d)) { ecrire(); redessiner(Object.keys(store.get().missions).length - avant); }
  } catch { /* rien */ }
  copier(); setInterval(copier, 10000);
}
