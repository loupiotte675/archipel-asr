// Fabrique de missions « panne du quotidien ». Le modèle : le client décrit le symptôme avec ses mots, plusieurs causes
// possibles (tirées au hasard), les bases d'abord, la solution la plus courte, un test avec la personne, une leçon courte.
// panne({ id, island, zone, n, boss, title, minutes, words, scene, qui(v), cat, sujet, mot(v), court, fini, intro, kid, compare, notes,
//   questions: [{ id, q, a(v), note?, utile? }], causes: { cle: { nom, pourquoi } }, parts(v, st): [{ id, ico, nom, voir, actes: [{ id, t, regle?: cle, dit }] }],
//   test: { t, ok(v), ko(v) }, ou, quiz, lesson, flemme, onglets })
import { mission } from '../engine.js';
import { scene } from '../scenes.js';
import { atelier } from '../sim/atelier.js';
import { phoneCall } from '../sim/call.js';
import { exercises } from '../sim/exercises.js';
import { machines } from './telephonie-common.js';
import { expertOn } from '../expert.js';
import { people } from './common.js';
import { h, pick, shuffle } from '../ui.js';

// En Expert, la personne décrit mal son problème, comme au téléphone : à toi de lui faire préciser.
const FLOU = ['Allô ? Ça ne marche plus, là. Il faut venir tout de suite.', 'Bonjour… mon truc fait n’importe quoi depuis ce matin.', 'Bonjour, c’est encore cassé. Vous savez, comme la dernière fois.', 'Oui bonjour, tout est en panne chez moi !', 'Bonjour, j’ai un petit souci… enfin, un gros. Je n’y connais rien, moi.'];
const force = () => new URLSearchParams(location.search).get('cause');
const val = (x, ...a) => (typeof x === 'function' ? x(...a) : x);

export const PANNES = [], DEFS = {}; // pour les tests automatiques
export function panne(d) {
  const cles = Object.keys(d.causes), utiles = d.questions.filter((q) => q.utile).map((q) => q.id);
  const T = d.test, TX = d.textes || {}, flou = () => expertOn() && !TX.net; PANNES.push({ id: d.id, causes: cles }); DEFS[d.id] = d;
  return mission({
    recherche: [d.sujet, d.court, d.intro, d.kid, d.cat, ...cles.map((k) => d.causes[k].nom)].join(' '),
    id: d.id, island: d.island, zone: d.zone, n: d.n, boss: d.boss, minutes: d.minutes || 8, title: d.title, words: d.words || [],
    variant: () => { const p = people(2), v = { p: p[0], p2: p[1], cause: cles.includes(force()) ? force() : pick(cles), flou: pick(FLOU), svc: pick(['Accueil', 'Comptabilité', 'Commercial', 'Ressources humaines']) }; return { ...v, ...(d.variant?.(v) || {}) }; },
    ticket: (v) => ({ from: `${v.p.first} ${v.p.last}`, service: v.svc, host: val(d.poste, v) || `PC-${v.svc.slice(0, 3).toUpperCase()}-07`, category: d.cat, subject: d.sujet, message: flou() && !v.clair ? v.flou : val(d.mot, v), short: d.court, solved: val(d.fini, v) }),
    intro: () => d.intro, schema: (v, st) => scene(d.scene, { ok: !!st.regle }), kid: () => d.kid, compare: () => d.compare, notes: () => d.notes || ['Pose d’abord deux questions : ça évite de chercher au mauvais endroit.', 'Une seule modification à la fois, puis on teste.'],
    start: () => 'Prendre l’appel →', where: (v) => val(d.ou, v) || `Au téléphone avec ${v.p.first}, puis sur place`,
    sim(v, S) {
      const st = S.st, bon = d.causes[v.cause];
      const call = phoneCall({ S, who: { name: `${v.p.first} ${v.p.last}`, service: v.svc, host: '' }, opening: flou() ? v.flou : val(d.mot, v), questions: [...(flou() ? [{ id: 'decrire', q: 'Décrivez-moi exactement ce que vous voyez.', a: () => val(d.mot, v), note: 'Symptôme : ' + d.sujet, kind: 'open' }] : []), ...d.questions].map((q) => ({ id: q.id, q: q.q, a: () => val(q.a, v), note: val(q.note, v), kind: q.utile || q.kind ? 'open' : 'bad' })), mood: '😕' });
      const at = atelier({ S, titre: d.lieu || 'Sur place', dessin: () => scene(d.scene, { ok: !!st.regle }),
        parts: d.parts(v, st).map((p) => ({ ...p, voir: () => val(p.voir, v, st), actes: (p.actes || []).map((a) => ({ id: a.id || a.t, t: a.t, fait: () => { const juste = a.regle && [].concat(a.regle).includes(v.cause); if (juste) st.regle = true; return juste ? val(a.oui, v, st) || val(a.dit, v, st) : val(a.dit, v, st) || 'Rien ne change.'; } })) })),
        test: { t: T.t, fait: () => ({ ok: !!st.regle, texte: st.regle ? val(T.ok, v) : val(T.ko, v) }) } });
      const ex = exercises(S, [{ id: 'cause', kind: 'choose', title: '🔎 Pour le ticket', questions: [{ q: TX.q || 'Quelle était la cause ?', options: shuffle(cles).map((k) => ({ t: d.causes[k].nom, ok: k === v.cause, f: k === v.cause ? bon.pourquoi : 'Non : relis ce que tu as changé juste avant que ça marche.' })) }] }]);
      ex.el.hidden = !S.fait(2); st.exEl = ex.el; // la question sur la cause n'arrive qu'après le test : elle donnerait la réponse
      const extra = d.onglets?.(v, S, st) || [];
      return h('div', {}, machines(S, [{ id: 'appel', label: `📞 ${v.p.first}`, el: call.el }, { id: 'lieu', label: d.lieu ? `🔧 ${d.lieu}` : '🔧 Sur place', el: at.el }, ...extra], 'appel').el, ex.el);
    },
    react(e, v, st, S) {
      st.q ||= new Set();
      if (e.type === 'call-ask') { st.q.add(e.id); const q = d.questions.find((x) => x.id === e.id); S.coach(e.id === 'decrire' ? 'Voilà le vrai symptôme. Il l’avait mal décrit : ça arrive tout le temps.' : q?.utile ? (utiles.every((u) => st.q.has(u)) ? `Tu as l’essentiel. Passe à l’onglet « 🔧 ${d.lieu || 'Sur place'} ».` : 'Bonne question : la réponse réduit la recherche.') : 'Cette question n’aide pas beaucoup. Cherche plutôt : depuis quand, qui est touché, qu’est-ce qui a changé ?'); }
      if (e.type === 'at-acte') S.coach(st.regle ? 'Teste maintenant avec la personne.' : 'Teste, ou regarde un autre élément.');
      d.react?.(e, v, st, S);
      if (e.type === 'at-test' && e.ok) { st.exEl.hidden = false; setTimeout(() => st.exEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50); }
      if (e.type === 'at-test') S.coach(e.ok ? TX.fini || 'Ça marche ✓ Dis quelle était la cause.' : 'Toujours pareil. Reviens aux bases : qu’est-ce que tu n’as pas encore regardé ?');
    },
    objectives: [
      { text: `Pose les ${utiles.length === 1 ? 'bonnes questions' : `${utiles.length} questions utiles`} à la personne.`, solution: d.questions.filter((q) => q.utile).map((q) => q.q).join(' · '), hints: ['Un seul poste ou tout le monde ? Depuis quand ?', 'Les questions qui réduisent la recherche : qui, depuis quand, ce qui a changé.'], done: (e, v, st) => e.type === 'call-ask' && utiles.every((u) => st.q?.has(u)) },
      { type: 'cmd', text: TX.agir || 'Trouve ce qui bloque et corrige-le.', solution: (v) => { const direct = d.solution?.(v); if (direct) return direct; const parts = d.parts(v, {}); for (const p of parts) for (const a of p.actes || []) if (a.regle && [].concat(a.regle).includes(v.cause)) return `${p.nom} › ${a.t}`; return ''; }, hints: ['Regarde chaque élément avant d’agir : ce que tu vois te donne la piste.', (v) => `Relis la réponse à « ${d.questions.find((q) => q.utile).q} »`], done: (e, v, st) => !!st.regle },
      { text: TX.test || 'Teste avec la personne.', solution: `Bouton « 🧪 ${T.t} »`, hints: ['Sans test, on ne ferme pas le ticket.'], done: (e) => e.type === 'at-test' && e.ok },
      { text: TX.cause || 'Note la cause dans le ticket.', solution: (v) => d.causes[v.cause].nom, hints: ['C’est ce que tu as corrigé juste avant que ça marche.'], done: (e) => e.type === 'ex-done' && e.id === 'cause' }],
    quizzes: d.quiz ? [{ after: 2, q: () => d.quiz.q, options: () => d.quiz.o }] : [],
    lesson: () => d.lesson, flemme: () => d.flemme,
  });
}
// Raccourcis d'écriture : vu({ cause: 'ce qu'on voit' }, 'quand tout va bien') ; rep({ cause: 'réponse' }, 'sinon')
export const vu = (m, ok) => (v, st) => (!st.regle && m[v.cause]) || (typeof ok === 'function' ? ok(v, st) : ok);
export const rep = (m, autre = '') => (v) => m[v.cause] || autre;
export const q = (id, texte, a, note, utile = true) => ({ id, q: texte, a, note, utile });
export const acte = (t, dit, regle, oui) => ({ id: t, t, dit, regle, oui });
export const part = (ico, nom, voir, ...actes) => ({ id: nom, ico, nom, voir, actes });
export const cause = (nom, pourquoi) => ({ nom, pourquoi });
