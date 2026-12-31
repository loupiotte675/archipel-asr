// Réglage de la 3D des îles : 'auto' (s'allège toute seule si ça rame), 'belle', 'legere' ou 'coupee'.
// Rangé à part de la progression : cette clé peut disparaître sans rien changer aux sauvegardes.
const CLE = 'archipel-3d';
const lire = () => { try { return { mode: 'auto', niveau: 0, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { mode: 'auto', niveau: 0 }; } };
const ecrire = (x) => { try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* rien */ } };
export const MODES = [['auto', 'Automatique', 'S’allège toute seule si le téléphone rame.'], ['belle', 'Belle', 'Toujours au maximum.'], ['legere', 'Légère', 'Moins d’effets : plus fluide, consomme moins de batterie.'], ['coupee', 'Coupée', 'La liste des missions s’ouvre directement, sans l’île.']];
export const mode3d = () => lire().mode;
export const poserMode3d = (mode) => ecrire({ mode, niveau: 0 });
// Niveau d'allègement de départ : 0 = tout, 3 = le plus léger. En automatique, l'appareil garde celui qu'il a trouvé la dernière fois.
export const niveau3d = () => { const x = lire(); return x.mode === 'legere' ? 3 : x.mode === 'auto' ? x.niveau : 0; };
export const retenirNiveau = (niveau) => { const x = lire(); if (x.mode === 'auto' && niveau > x.niveau) ecrire({ ...x, niveau }); };
