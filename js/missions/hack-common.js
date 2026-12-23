// Ingrédients communs de l'île Hack (l'île des pirates). Le déroulé est toujours le même :
// voir l'attaque → la rejouer → la bloquer dans les consoles → vérifier que c'est bouché.
// Tout est inventé et simulé (voir js/sim/hacklab.js). Aucun code d'attaque réel, aucune vraie machine.
// Les deux chemins :
//   site web : clic = Edge › favori ★ · raccourci = ⊞ + R › l'adresse
//   console  : clic = ⊞ Démarrer › la console · raccourci = ⊞ + R › gpmc.msc, dsa.msc…
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { shell } from '../sim/shell.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { labo, consoleDef, LABO } from '../sim/hacklab.js';
import { flow } from './support-common.js';
import { exObj } from './telephonie-common.js';
import { somePeople, sha1 } from './sec-common.js';

export { pick, rint, shuffle, somePeople, sha1 };

// ---------- Les briques d'une mission ----------
export const A = (id, nom, but, voir, cibles, gagne, bloque) => ({ id, nom, but, voir, cibles, gagne, bloque });
// Une page de console, un champ (liste de choix, ou case à cocher si pas de choix), une console.
export const C = (id, nom, opts, aide) => ({ id, nom, aide, opts: opts?.map((x) => [x, x]) });
export const P = (id, nom, champs = [], o = {}) => ({ id, nom, champs, ...o });
export const T = (id, titre, ico, acces, pages) => ({ id, titre, ico, ...(/\.msc$|\.exe$/.test(acces) ? { run: acces } : { url: acces }), pages });
// Une correction : le texte de l'objectif, les réglages à obtenir, ce que l'attaquant voit encore si elle manque, l'attaque concernée.
export const F = (texte, tool, page, set, reste, a) => ({ texte, tool, page, set, reste, a });
// Q('question', 'bonne réponse', [['mauvaise', 'pourquoi'], …], 'explication de la bonne')
export const Q = (q, good, bad, why) => ({ q, options: [{ t: good, ok: true, f: why || 'Exact.' }, ...bad.map(([t, f]) => ({ t, f }))] });
export const choose = (title, ...questions) => ({ kind: 'choose', title, questions });
export const sort = (title, cats, items) => ({ kind: 'sort', title, cats: Object.entries(cats).map(([id, label]) => ({ id, label })), items: items.map(([t, cat, why]) => ({ t, cat, why })) });
export const order = (title, items) => ({ kind: 'order', title, items });
export const ask = (title, ...questions) => ({ kind: 'ask', title, questions: questions.map(([q, a, why, ph]) => ({ q, a: [].concat(a).map(String), why, ph: ph || 'ta réponse' })) });

const CO = [['Cabinet Arcène', 'arcene'], ['Transports Valmy', 'valmy'], ['Clinique des Tilleuls', 'tilleuls'], ['Imprimerie Sorel', 'sorel'], ['Garage Montclar', 'montclar']];
export const societe = () => { const [co, d] = pick(CO); return { co, d, dom: `${d}.example`, n: rint(20, 60), p: somePeople(4) }; };
export const ip = (v, k) => `192.168.${v.n}.${k}`;

const ZONES = ['Les règles du jeu', 'Le repérage', 'Scanner un réseau', 'Les mots de passe', 'Failles et mises à jour', 'Active Directory', 'Wi-Fi et sites web', 'L’audit final'];
const R = (v, a, b) => (v.route === 'clic' ? a : b);
const same = (cfg, set) => Object.entries(set).every(([k, x]) => cfg[k] === x);
const H2 = 'Encore un appui sur 💡 : la solution complète s’affiche.';

function ouvrir(nom, acces) { // acces(v) → { run } ou { url }, id : l'application ou le site
  return {
    text: (v) => { const a = acces(v); return R(v, a.url ? `Ouvre « ${nom(v)} » en cliquant : Edge, puis le favori ★.` : `Ouvre « ${nom(v)} » par le menu Démarrer.`, `Ouvre « ${nom(v)} » avec ⊞ Windows + R › ${a.url ? 'https://' + a.url : a.run}`); },
    solution: (v) => { const a = acces(v); return R(v, a.url ? `⊞ Démarrer › Microsoft Edge › favori ★ ${nom(v)}.` : `⊞ Démarrer › ${nom(v)}.`, `⊞ Windows + R › ${a.url ? 'https://' + a.url : a.run} › OK.`); },
    hints: [(v) => R(v, 'Le bouton ⊞ est en bas à gauche du bureau.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape l’adresse ou le nom complet.'), H2],
    done: (e, v) => { const a = acces(v), via = v.route === 'clic' ? e.via !== 'run' : e.via === 'run'; return via && (a.url ? e.type === 'web-go' && e.ok && e.site === a.id && e.via !== 'bar' : e.type === 'app-open' && e.id === a.id); },
  };
}

/* H({ z, n, id, t: titre, min, w: [mots du carnet], boss, v: () => détails }, (v) => ({
     tk: [objet, message, résumé, résolu], i: intro, fl: [[emoji, titre, sous-titre]…], kid, cmp, notes,
     atk: [A…], cfg: { réglages de départ }, tools: [T…], fix: [F…], casse?(cfg), preuve: exercice, bilan: exercice, lesson: [3], fx })) */
export function H(o, make) {
  const memo = new WeakMap();
  const m = (v) => { if (!memo.has(v)) memo.set(v, make(v)); return memo.get(v); };
  const nouveau = () => ({ ...societe(), ...(o.v ? o.v() : {}) });
  const M0 = make(nouveau()); // un exemplaire, seulement pour compter les étapes
  const okF = (f, cfg) => same(cfg, f.set);
  const pour = (fx, id) => fx.filter((f) => !f.a || f.a === id);
  const solution = (v, k) => { const f = m(v).fix[k], t = m(v).tools.find((x) => x.id === f.tool), p = t.pages.find((x) => x.id === f.page);
    return `${t.titre} › ${p.nom} › ${Object.entries(f.set).map(([id, x]) => { const c = p.champs.find((y) => y.id === id); return `${c.nom} : ${x === true ? '☑ cocher' : x === false ? '☐ décocher' : x}`; }).join(' ; ')} › Appliquer.`; };
  const obj = [ouvrir(() => 'Labo d’audit', () => ({ id: 'labo', url: LABO }))];
  M0.atk.forEach((_, k) => {
    const s = M0.atk.length > 1 ? (v) => ` « ${m(v).atk[k].nom} »` : () => '';
    obj.push({ text: (v) => `Regarde l’attaque${s(v)} jusqu’à la dernière étape.`, solution: 'Onglet « Voir » › « Étape suivante » jusqu’au bout.', hints: ['Dans le labo, l’onglet « 👁️ Voir ».', H2], done: (e, v, st) => e.type === 'lab-vu' && e.id === m(v).atk[k].id });
    obj.push({ text: (v) => `Rejoue l’attaque${s(v)} sur la bonne cible.`, solution: (v) => `Onglet « Rejouer » › ${m(v).atk[k].cibles.find((c) => c[1] === 'ok')[0]} › Lancer la simulation.`, hints: ['L’onglet « 📄 Autorisation » dit ce que tu as le droit de tester.', 'La bonne cible est celle qu’on voit dans l’attaque.'], done: (e, v) => e.type === 'lab-run' && e.id === m(v).atk[k].id && e.hit });
  });
  obj.push({ ...exObj('preuve', (v) => m(v).preuve.title, 'La réponse est dans le résultat de l’attaque, ou dans la console.'), hints: ['L’exercice est au-dessus du bureau. Relis le résultat dans le labo.', 'Une erreur affiche une explication : lis-la.'] });
  let last = null;
  M0.fix.forEach((f, k) => {
    if (f.tool !== last) { last = f.tool; const T0 = (v) => m(v).tools.find((t) => t.id === f.tool); obj.push(ouvrir((v) => T0(v).titre, T0)); }
    obj.push({ text: (v) => m(v).fix[k].texte, solution: (v) => solution(v, k), hints: [(v) => { const t = m(v).tools.find((x) => x.id === f.tool); return `Dans « ${t.titre} », la page « ${t.pages.find((p) => p.id === f.page).nom} ».`; }, 'Relis « 💡 Pour comprendre » (🗺️ et la fiche) : la parade y est. N’oublie pas « Appliquer ».'], done: (e, v, st) => e.type === 'df-set' && okF(m(v).fix[k], st.cfg) });
  });
  M0.atk.forEach((_, k) => obj.push({ text: (v) => M0.atk.length > 1 ? `Vérifie dans le labo : « ${m(v).atk[k].nom} » est bloquée.` : 'Vérifie dans le labo : relance l’attaque, elle doit être bloquée.', solution: 'Retourne au labo (Edge) › Rejouer › la même cible › Lancer la simulation.', hints: ['La barre des tâches garde Edge ouvert. Le favori ★ Labo d’audit y revient.', 'Si l’attaque passe encore, le résultat dit ce qu’il reste à corriger.'], done: (e, v) => e.type === 'lab-run' && e.id === m(v).atk[k].id && !e.hit && !e.broken }));
  obj.push({ ...exObj('bilan', (v) => m(v).bilan.title, 'Relis la fiche : la réponse y est.'), hints: ['L’exercice est au-dessus du bureau.', 'Une erreur affiche une explication : lis-la.'] });

  return mission({
    island: 'hack', zone: o.z, n: o.n, id: `hack-z${o.z}-${o.id}`, title: o.t, minutes: o.min || 10, words: o.w || [], boss: o.boss,
    variant: nouveau, state: () => ({}),
    ticket: (v) => { const [subject, message, short, solved] = m(v).tk; return { from: 'Sam Durand', service: `Équipe technique, pour ${v.co}`, host: 'PC-TECH-01', category: `Audit de sécurité › ${ZONES[o.z]}`, subject, message, short, solved }; },
    intro: (v) => (o.boss ? '👑 ' : '🧭 ') + m(v).i,
    schema: (v, st) => flow(m(v).fl, st?.bloque ? m(v).fl.length - 1 : -1),
    kid: (v) => m(v).kid, compare: (v) => m(v).cmp, notes: (v) => m(v).notes,
    paths: (v) => [{ goal: 'Ouvrir le labo', clic: ['⊞ Démarrer', 'Microsoft Edge', '★ Labo d’audit'], raccourci: ['⊞ Windows + R', `https://${LABO}`, 'OK'] },
      ...m(v).tools.map((t) => ({ goal: `Ouvrir ${t.titre}`, clic: t.url ? ['⊞ Démarrer', 'Microsoft Edge', `★ ${t.titre}`] : ['⊞ Démarrer', t.titre], raccourci: ['⊞ Windows + R', t.url ? `https://${t.url}` : t.run, 'OK'] }))],
    start: () => 'Entrer dans le labo →', where: () => 'Ton PC et le labo fermé',
    sim(v, S) {
      const d = m(v), st = S.st; st.cfg = { ...d.cfg }; st.bloque = false;
      const atts = d.atk.map((a) => ({ ...a, hit: (c) => pour(d.fix, a.id).some((f) => !okF(f, c)), reste: (c) => { const F1 = pour(d.fix, a.id), L = F1.filter((f) => !okF(f, c)); return L.length < F1.length ? L.map((f) => `Il reste à corriger : ${f.reste}`) : []; } }));
      const dit = (k) => [...new Set(d.atk.flatMap((a) => a.cibles.filter((c) => (k === 'out') === (c[1] === 'out')).map((c) => c[0])))];
      const lettre = [['Client', v.co], ['Testeurs', 'Sam Durand et toi'], ['Autorisé', dit('in').join(' · ')], ['Interdit', [...dit('out'), 'couper un service'].join(' · ')], ['Contact d’urgence', `${v.p[3].full}, joignable pendant tout le test`]];
      const defs = d.tools.map((t) => consoleDef(S, t, st.cfg));
      const lab = labo(S, { lettre, attaques: atts, casse: d.casse }, st.cfg, () => { Object.assign(st.cfg, d.cfg); defs.forEach((x) => x.redraw()); });
      const sites = [lab, ...defs.filter((x) => x.site).map((x) => x.site)];
      const web = edge({ S, sites, favorites: sites.map((s) => ({ label: s.title, url: s.url })) });
      let desk = null;
      const apps = [web.app, ...defs.filter((x) => x.app).map((x) => x.app)];
      const run = Object.fromEntries(d.tools.filter((t) => t.run).flatMap((t) => [[t.run, t.id]]));
      const runAny = (t) => { if (!sites.some((s) => cleanUrl(t) === cleanUrl(s.url))) return false; desk.show('edge', 'run'); web.go(t, 'run'); return true; };
      desk = shell({ S, apps, run: { msedge: 'edge', ...run }, runAny });
      const el = h('div', {}, exercises(S, [{ id: 'preuve', ...d.preuve }, { id: 'bilan', ...d.bilan }]).el, desk.el);
      el.__hack = { d, v, S, cfg: st.cfg };
      return el;
    },
    objectives: obj,
    lesson: (v) => m(v).lesson, flemme: (v) => m(v).fx,
    react(e, v, st, S) {
      const d = m(v);
      if (e.type === 'lab-out') return S.coach('⛔ Cette cible n’est pas dans l’autorisation écrite. Un auditeur n’y touche pas, même pour « juste regarder ».');
      if (e.type === 'lab-vide') return S.coach('Cible autorisée, mais l’attaque du jour vise une autre machine. Relis les étapes dans « Voir ».');
      if (e.type === 'lab-run') { st.bloque = !e.hit && !e.broken; return S.coach(e.hit ? (d.fix.some((f) => okF(f, st.cfg)) ? 'L’attaque passe encore. Le résultat dit ce qu’il reste à corriger.' : 'L’attaque marche. Note ce qu’elle donne, puis passe à la défense.') : e.broken ? 'Attaque bloquée, mais un service utile ne marche plus. Corrige sans couper le travail.' : 'Bloquée ✓ C’est la preuve à mettre dans le rapport.'); }
      if (e.type === 'web-go' && e.ok && e.via === 'fav' && v.route === 'raccourci' && !st.c1) { st.c1 = true; return S.coach('Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.'); }
      if ((e.type === 'app-open' || e.type === 'web-go') && e.via === 'run' && v.route === 'clic' && !st.c2) { st.c2 = true; return S.coach('Ça marche aussi ! Mais aujourd’hui, on clique : le menu Démarrer et les favoris ★.'); }
      if (e.type === 'sh-run' && !e.ok) return S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe.`);
      if (e.type === 'df-set' && !d.fix.some((f) => okF(f, st.cfg) && e.ids.some((i) => i in f.set))) S.coach('Enregistré, mais ce réglage ne ferme pas la faille. Relis « 💡 Pour comprendre ».');
    },
  });
}
