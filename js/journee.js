// La journée de support : cinq tickets arrivent ensemble. On les classe par urgence, puis on les traite.
// Rangée à part (clé archipel-journee) : elle peut disparaître sans rien changer à la progression.
import { h, pick, shuffle } from './ui.js';
import { avecGraine } from './engine.js';

const CLE = 'archipel-journee';
export const lireJournee = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { return null; } };
const ecrire = (x) => { try { if (x) localStorage.setItem(CLE, JSON.stringify(x)); else localStorage.removeItem(CLE); } catch { /* rien */ } };

// [urgence, pourquoi] · 1 critique, 2 haute, 3 moyenne, 4 basse
const NIV = { 1: ['🔴', 'Critique'], 2: ['🟠', 'Haute'], 3: ['🟡', 'Moyenne'], 4: ['🟢', 'Basse'] };
export const POOL = {
  'telephonie-z9-sbc': [1, 'Tout un site n’a plus de téléphone.'], 'poste-z10-boss': [1, 'Dix personnes ne peuvent plus travailler.'],
  'm365-z9-boss': [1, 'Toute l’entreprise ne reçoit plus de mail.'], 'metier-z2-boss': [1, 'Plus personne ne travaille.'],
  'telephonie-z9-boss': [2, 'Des clients n’arrivent plus à joindre un site.'], 'poste-z9-visio': [2, 'Plusieurs personnes attendent, dans 5 minutes.'], 'metier-z1-signature': [2, 'Il y a une heure limite : midi.'],
  'imprimantes-z9-disparues': [3, 'Une personne gênée, sans heure limite.'], 'telephonie-z9-teletravail': [3, 'Une seule personne, joignable autrement.'], 'telephonie-z9-dect': [3, 'Un seul téléphone.'],
  'imprimantes-z10-erreur': [3, 'Un seul bouton, celui des collègues marche.'], 'imprimantes-z10-sharp': [4, 'Ça imprime : il demande plus de confort.'],
  'poste-z10-vpn': [3, 'Une seule personne bloquée.'], 'poste-z10-ouvre': [3, 'Une seule personne bloquée.'], 'poste-z10-lecteurs': [3, 'Une seule personne bloquée.'],
  'telephonie-z9-ferme': [4, 'C’est une demande, pour plus tard.'], 'poste-z9-ecran': [4, 'Il peut travailler sur un écran.'], 'imprimantes-z9-bacs': [4, 'Ça imprime : c’est une gêne.'],
  'imprimantes-z9-boss': [4, 'Ça imprime : c’est une gêne.'], 'm365-z9-complement': [4, 'Outlook marche, il manque un bouton.'], 'poste-z9-dock': [4, 'Le Wi-Fi marche en attendant.'],
};

export function nouvelleJournee(enCours) {
  const de = (n) => shuffle(Object.keys(POOL).filter((id) => POOL[id][0] === n && !enCours(id)));
  const ids = [de(1)[0], de(2)[0], ...de(3).slice(0, 2), de(4)[0]].filter(Boolean);
  const j = { t: Date.now(), liste: shuffle(ids).map((id) => ({ id, g: Math.floor(Math.random() * 4294967296) })), ordre: [], valide: false, essais: 0, fait: {} };
  ecrire(j); return j;
}
export function ticketFait(id, aides) { const j = lireJournee(); if (j && j.valide && j.liste.some((x) => x.id === id) && !(id in j.fait)) { j.fait[id] = aides ?? -1; ecrire(j); } }
/** Le même ticket que dans la mission : même graine, mêmes noms. */
export const ticketDe = (m, g) => m.ticket({ ...avecGraine(g, () => m.variant()), clair: true });

/** Dessine la journée dans `zone`. jouer(mission, graine) ouvre une mission. */
export function vueJournee(zone, { parId, enCours, jouer }) {
  let j = lireJournee() || nouvelleJournee(enCours), choix = [...j.ordre], retour = [];
  const T = Object.fromEntries(j.liste.map((x) => [x.id, ticketDe(parId(x.id), x.g)]));
  const refaire = () => { nouvelleJournee(enCours); vueJournee(zone, { parId, enCours, jouer }); };
  const carte = (id, ...plus) => [h('b', {}, T[id].subject), h('small', { class: 'muted' }, `${T[id].from} · ${T[id].service}`), h('span', {}, T[id].message), ...plus];
  function classer() {
    const inverse = choix.map((id, i) => [id, choix[i + 1]]).filter(([a, b]) => b && POOL[a][0] > POOL[b][0]);
    j.essais++;
    if (inverse.length) { ecrire(j); retour = inverse.map(([a, b]) => `« ${T[b].subject} » passe avant « ${T[a].subject} ». ${POOL[b][1]}`); choix = []; return draw(); }
    j.ordre = choix; j.valide = true; ecrire(j); retour = []; draw();
  }
  function draw() {
    if (!j.valide) return zone.replaceChildren(
      h('p', { class: 'blurb' }, 'Il est 9 h 05, cinq tickets t’attendent. Lis-les, puis touche-les du plus urgent au moins urgent.'),
      ...(retour.length ? [h('div', { class: 'feedback' }, ...retour.map((t) => h('p', {}, t)), h('p', {}, 'Combien de personnes ? Est-ce bloquant ? Y a-t-il une heure limite ?'))] : []),
      h('div', { class: 'jr-liste' }, j.liste.map(({ id }) => { const n = choix.indexOf(id); return h('button', { type: 'button', class: 'jr-ticket' + (n >= 0 ? ' pris' : ''), 'aria-pressed': String(n >= 0), onclick: () => { choix = n >= 0 ? choix.filter((x) => x !== id) : [...choix, id]; draw(); } }, h('i', { class: 'jr-n' }, n >= 0 ? n + 1 : ''), h('div', {}, carte(id))); })),
      h('button', { class: 'btn primary big', disabled: choix.length < j.liste.length, onclick: classer }, choix.length < j.liste.length ? `Encore ${j.liste.length - choix.length} à classer` : 'Valider mon ordre →'));
    const suivant = j.ordre.find((id) => !(id in j.fait)), n = Object.keys(j.fait).length, exp = Object.values(j.fait).filter((x) => x >= 0);
    zone.replaceChildren(...[
      suivant ? h('p', { class: 'blurb' }, n ? `${n} ticket${n > 1 ? 's' : ''} sur ${j.liste.length}. Le suivant t’attend.` : j.essais === 1 ? 'Bien classé du premier coup. Au travail !' : 'Bon ordre. Au travail !')
        : h('div', { class: 'done-head card' }, h('div', { class: 'big-emoji' }, '🌇'), h('h2', {}, 'Journée terminée'), h('p', { class: 'muted' }, `${n} tickets résolus. Tri réussi ${j.essais === 1 ? 'du premier coup' : `en ${j.essais} essais`}.${exp.length ? ` En Expert : ${exp.length}, avec ${exp.reduce((a, b) => a + b, 0)} aide(s).` : ''}`)),
      h('div', { class: 'jr-liste' }, j.ordre.map((id) => { const [p, why] = POOL[id], fait = id in j.fait; return h('div', { class: 'jr-ticket fixe' + (fait ? ' fait' : '') }, h('i', { class: 'jr-n' }, fait ? '✓' : NIV[p][0]), h('div', {}, h('b', {}, T[id].subject), h('small', { class: 'muted' }, `${NIV[p][1]} · ${why}`)), fait ? null : h('button', { class: 'btn' + (id === suivant ? ' primary' : ''), onclick: () => jouer(parId(id), j.liste.find((x) => x.id === id).g) }, enCours(id) ? 'Reprendre' : 'Traiter')); })),
      h('button', { class: 'btn' + (suivant ? ' ghost' : ' primary big'), onclick: refaire }, suivant ? 'Abandonner et tirer une autre journée' : 'Nouvelle journée →')].filter(Boolean));
  }
  draw();
}
