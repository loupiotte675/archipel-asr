// Mode Expert : seulement le ticket. L'étape en cours et les indices s'ouvrent à la demande, et le bilan les compte.
// Rangé à part de la progression : cette clé peut disparaître sans rien changer aux sauvegardes.
const CLE = 'archipel-expert';
const lire = () => { try { return { on: false, faits: {}, aides: {}, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { on: false, faits: {}, aides: {} }; } };
const ecrire = (x) => { try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* rien */ } };
export const expertOn = () => lire().on;
export const setExpert = (on) => ecrire({ ...lire(), on });
export const aidesDe = (id) => lire().aides[id] || 0;
export const poserAides = (id, n) => { const x = lire(); x.aides[id] = n; ecrire(x); };
/** Mission réussie en Expert : on garde le meilleur score (le moins d'aides). */
export function finirExpert(id, n) { const x = lire(); delete x.aides[id]; x.faits[id] = Math.min(x.faits[id] ?? 99, n); ecrire(x); }
export const scoreExpert = (id) => lire().faits[id];
