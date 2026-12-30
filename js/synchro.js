// Synchro entre appareils : la progression est aussi gardée dans une note secrète (« gist ») du compte GitHub du joueur.
// Chaque appareil lit la note, réunit les deux progressions (filet.reunir : rien n'est jamais enlevé), puis renvoie le tout s'il a du neuf.
// Rien n'est envoyé tant que le joueur n'a pas collé sa clé dans les Réglages. La clé reste dans l'appareil, à part de la progression.
import * as store from './store.js';
import * as filet from './filet.js';
const CLE = 'archipel-asr-synchro', NOTE = 'archipel-asr-synchro.json', API = 'https://api.github.com';
export const PAGE_CLE = 'https://github.com/settings/tokens/new?scopes=gist&description=Archipel%20ASR';

const lireCfg = () => { try { const c = JSON.parse(localStorage.getItem(CLE)); return c?.jeton ? c : null; } catch { return null; } };
const ecrireCfg = (c) => { try { if (c) localStorage.setItem(CLE, JSON.stringify(c)); else localStorage.removeItem(CLE); } catch { /* rien */ } };
export const reliee = () => !!lireCfg();
export const etat = () => { const c = lireCfg(); return { reliee: !!c, date: c?.date || 0, pb: c?.pb || '' }; };

const PB = {
  cle: 'GitHub refuse la clé. Elle a peut-être expiré : crées-en une nouvelle.',
  droits: 'Cette clé ne convient pas. Il faut seulement la case « gist ».',
  large: 'Cette clé ouvre trop de choses sur ton compte. Refais-en une avec seulement la case « gist ».',
  forme: 'Ce n’est pas une clé GitHub. Elle commence par « ghp_ ».',
  reseau: 'Pas de réseau. La synchro se fera plus tard, toute seule.',
  attente: 'GitHub demande d’attendre un peu. Nouvel essai plus tard.',
  note: 'La copie en ligne est illisible. Je n’y ai pas touché, et ta progression ici est intacte.',
};
const erreur = (k) => Object.assign(new Error(k), { pb: k });
export const texte = (k) => PB[k] || 'La synchro n’a pas marché. Nouvel essai plus tard.';

async function appel(jeton, chemin, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch(API + chemin, { method, cache: 'no-store', body: body && JSON.stringify(body), signal: AbortSignal.timeout?.(20000),
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${jeton}`, ...(body ? { 'Content-Type': 'application/json' } : {}) } });
  } catch { throw erreur('reseau'); }
  if (r.status === 401) throw erreur('cle');
  if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after')))) throw erreur('attente');
  if (r.status === 403) throw erreur('droits');
  if (r.status === 404) return null;
  if (!r.ok) throw erreur('serveur');
  const droits = r.headers.get('x-oauth-scopes'), json = await r.json().catch(() => { throw erreur('reseau'); });
  return { json, droits };
}

// Ce qui part en ligne : la progression seulement, avec les 8 missions commencées les plus récentes.
function paquet(d) {
  const enCours = Object.fromEntries(Object.entries(d.enCours || {}).filter(([k, e]) => !(d.missions[k.replace(/~flemme$/, '')]?.last >= e.t)).sort((a, b) => b[1].t - a[1].t).slice(0, 8));
  return JSON.parse(JSON.stringify({ missions: d.missions, carnet: d.carnet, derniere: d.derniere, revues: d.revues, enCours }));
}
const contenu = (d) => ({ files: { [NOTE]: { content: JSON.stringify({ appli: 'archipel-asr', version: 1, donnees: d }) } } });
function ouvrir(json) {
  const f = json.files?.[NOTE]; if (!f) return null;
  if (f.truncated) throw erreur('note');
  let d; try { d = JSON.parse(f.content); } catch { throw erreur('note'); }
  if (d?.appli !== 'archipel-asr' || typeof d.donnees?.missions !== 'object' || !d.donnees.missions) throw erreur('note');
  return { missions: d.donnees.missions, carnet: Array.isArray(d.donnees.carnet) ? d.donnees.carnet : [], derniere: d.donnees.derniere || null, revues: d.donnees.revues || null, enCours: d.donnees.enCours || {} };
}

// La plus ancienne note de l'appli : ainsi, tous les appareils prennent la même.
async function chercher(jeton) {
  const vues = [];
  for (let p = 1; p <= 30; p++) {
    const r = await appel(jeton, `/gists?per_page=100&page=${p}`); if (!r) throw erreur('droits');
    vues.push(...r.json.filter((g) => g.files?.[NOTE])); if (r.json.length < 100) break;
  }
  return vues.sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0]?.id || null;
}

let prevenir = () => {}, enCours = null, encore = false, dernierEnvoi = '', dernierEssai = 0;
const garder = (jeton, plus) => { const c = lireCfg(); if (c?.jeton === jeton) ecrireCfg({ ...c, ...plus }); };

async function tour() {
  const { jeton, note } = lireCfg(); const encoreLa = () => lireCfg()?.jeton === jeton;
  let id = note, r = id ? await appel(jeton, `/gists/${id}`) : null;
  if (!r) { id = await chercher(jeton); r = id ? await appel(jeton, `/gists/${id}`) : null; }
  if (!encoreLa()) return; // déconnecté ou remis à zéro pendant ce temps
  const loin = r && ouvrir(r.json); let recu = 0;
  if (loin) { const avant = Object.keys(store.get().missions).length; const neuf = filet.integrer(loin); recu = Object.keys(store.get().missions).length - avant; if (neuf) prevenir({ recu }); }
  const ici = paquet(store.get()), trace = JSON.stringify(ici);
  if (!r) { r = await appel(jeton, '/gists', { method: 'POST', body: { description: 'Archipel ASR : ma progression (ne pas modifier)', public: false, ...contenu(ici) } }); if (!r) throw erreur('droits'); id = r.json.id; }
  else if (!loin || filet.reunir(ici, loin)) { if (!await appel(jeton, `/gists/${id}`, { method: 'PATCH', body: contenu(loin ? paquet(loin) : ici) })) throw erreur('serveur'); }
  dernierEnvoi = trace; garder(jeton, { note: id, date: Date.now(), pb: '' });
}

// Un seul tour à la fois. Une demande arrivée pendant un tour en lance un autre juste après.
export function synchroniser() {
  if (!reliee()) return Promise.resolve(false);
  if (enCours) { encore = true; return enCours; }
  dernierEssai = Date.now(); const { jeton } = lireCfg();
  enCours = tour().then(() => true, (e) => { garder(jeton, { pb: e.pb || 'serveur' }); return false; }).then((ok) => {
    enCours = null; prevenir({}); if (encore) { encore = false; if (ok) return synchroniser(); } return ok;
  });
  return enCours;
}

export async function relier(saisie) {
  const jeton = saisie.trim();
  if (!/^(ghp_|github_pat_)\w{20,}$/.test(jeton)) throw erreur('forme');
  const r = await appel(jeton, '/gists?per_page=1'); if (!r) throw erreur('droits');
  if (r.droits != null) { // la clé ne doit ouvrir que les notes, rien d'autre
    const l = r.droits.split(',').map((x) => x.trim()).filter(Boolean);
    if (!l.includes('gist')) throw erreur('droits'); if (l.length > 1) throw erreur('large');
  }
  ecrireCfg({ jeton }); const avant = Object.keys(store.get().missions).length;
  if (!await synchroniser()) { const pb = etat().pb || 'serveur'; ecrireCfg(null); throw erreur(pb); }
  return Object.keys(store.get().missions).length - avant;
}
export const deconnecter = () => ecrireCfg(null);

export function demarrer(f) {
  prevenir = f;
  const voir = (delai) => { if (reliee() && document.visibilityState === 'visible' && Date.now() - dernierEssai > delai) synchroniser(); };
  addEventListener('online', () => synchroniser());
  addEventListener('focus', () => voir(15000));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') voir(15000); else if (reliee() && JSON.stringify(paquet(store.get())) !== dernierEnvoi) synchroniser(); });
  // Toutes les 30 s : envoyer s'il y a du neuf ici. Toutes les 3 min : regarder si l'autre appareil a avancé.
  setInterval(() => { if (reliee()) voir(etat().pb || JSON.stringify(paquet(store.get())) === dernierEnvoi ? 180000 : 25000); }, 30000);
  synchroniser();
}
