// L'atelier : le moteur commun des îles 16 à 22 (Cloud, Cisco, Docker, Automatisation, SQL, IA, Projet).
// Une mission = une fiche + une liste d'étapes. Les étapes savent se résoudre seules (tools/atl-sol.js).
//   K  une commande dans un terminal          ED  un fichier à corriger avec nano
//   F  un réglage dans une console            B   un essai sur le « Banc d'essai » (doit échouer / réussir)
//   X  un exercice (Q/choose, sort, order, ask)
// L'ouverture des outils (terminal, console, banc d'essai) est ajoutée toute seule, sur les deux chemins :
//   terminal : clic = PuTTY · raccourci = ⊞ + R › cmd › ssh      console : clic = Edge › favori ★ ou menu Démarrer · raccourci = ⊞ + R › adresse ou commande
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { shell } from '../sim/shell.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { consoleDef } from '../sim/hacklab.js';
import { lxDesk } from '../sim/lxdesk.js';
import { lxEnv, lxShell, addD, addF, svc } from '../sim/linux.js';
import { flow } from './support-common.js';
import { exObj } from './telephonie-common.js';
import { somePeople } from './sec-common.js';
import { connect, lxCoach, lxWorld } from './lx-common.js';
import { C, P, T, Q, choose, sort, order, ask } from './hack-common.js';

export { lxEnv, h, pick, rint, shuffle, somePeople, addD, addF, svc, C, P, T, Q, choose, sort, order, ask };
export const TX = (id, nom, aide, ph) => ({ id, nom, aide, ph, txt: true });

const H2 = 'Encore un appui sur 💡 : la solution complète s’affiche.';
const arr = (x) => [].concat(x);
const res = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
// ---------- Les étapes ----------
// K(texte, 'commande' | ['cmd1', 'cmd2'], test, indice) — test : RegExp sur la ligne tapée, ou (X, e, v) => vrai. Par défaut : la commande donnée.
export const K = (texte, sol, test, aide) => ({ k: 'cmd', texte, sol: arr(sol), test, aide });
// ED(texte, chemin, (contenu) => contenu corrigé, (contenu, X) => vrai si bon, explication de la solution, { sudo })
export const ED = (texte, path, fn, test, dit, o = {}) => ({ k: 'edit', texte, path, fn, test, dit, ...o });
export const F = (texte, tool, page, set, aide) => ({ k: 'set', texte, tool, page, set, aide });
export const B = (texte, id, ok = true) => ({ k: 'bench', texte, id, ok });
// ACT : un geste dans une fenêtre sur mesure (SIEM, GLPI, assistant IA). fini(e, v, st) => vrai ; jeu = [[sélecteur, valeur?]] pour le joueur automatique ; refaire(st, v) si la mission est reprise.
export const ACT = (texte, tool, solution, fini, jeu, o = {}) => ({ k: 'act', texte, tool, solution, fini, jeu, ...o });
export const X = (ex, solution, aide) => ({ k: 'ex', ex, solution, aide });
// Un essai du banc : BT(id, nom, (cfg, X, v) => [réussi, [lignes du résultat]])
export const BT = (id, nom, run) => ({ id, nom, run });

export const BANC = 'essais.example';
function banc(S, tests, ctx) {
  let cur = tests[0], out = null; const box = h('div', { class: 'hl-main' });
  const go = () => { const [ok, lignes] = cur.run(...ctx()); out = { ok, lignes: arr(lignes) }; draw(); S.emit('bt-run', { id: cur.id, ok: !!ok }); };
  function draw() {
    box.replaceChildren(...[h('p', { class: 'hl-note' }, 'Choisis un essai, puis lance-le. Il montre ce que voit vraiment l’utilisateur ou le serveur.'),
      h('div', { class: 'bt-list', role: 'group', 'aria-label': 'Essai' }, tests.map((t) => h('button', { type: 'button', class: 'hl-cible bt-t' + (t === cur ? ' on' : ''), 'data-bt': t.id, 'aria-pressed': String(t === cur), onclick: () => { cur = t; out = null; draw(); } }, t.nom))),
      h('button', { type: 'button', class: 'btn primary bt-go', onclick: go }, '▶ Lancer l’essai'),
      out ? h('div', { class: 'hl-out', 'aria-live': 'polite' }, h('b', { class: out.ok ? 'ok' : 'ko' }, out.ok ? '🟢 Ça marche' : '🔴 Ça ne marche pas'), h('ul', {}, out.lignes.map((l) => h('li', {}, l)))) : null].filter(Boolean));
  }
  draw();
  return { id: 'banc', title: 'Banc d’essai', url: `https://${BANC}`, match: (u) => u === BANC, el: h('div', { class: 'hl' }, h('div', { class: 'hl-top def' }, h('b', {}, '🧪 Banc d’essai'), h('small', {}, 'vérifier, pas deviner')), box) };
}

const viaOk = (e, v) => (v.route === 'clic' ? e.via !== 'run' : e.via === 'run');
function ouvrir(acces) { // acces(v) → { id, titre, url | run }
  const R = (v, a, b) => (v.route === 'clic' ? a : b);
  return { k: 'open', acces, o: {
    text: (v) => { const a = acces(v); return R(v, a.url ? `Ouvre « ${a.titre} » en cliquant : Edge, puis le favori ★.` : `Ouvre « ${a.titre} » par le menu Démarrer.`, `Ouvre « ${a.titre} » avec ⊞ Windows + R › ${a.url ? 'https://' + a.url : a.run}`); },
    solution: (v) => { const a = acces(v); return R(v, a.url ? `⊞ Démarrer › Microsoft Edge › favori ★ ${a.titre}.` : `⊞ Démarrer › ${a.titre}.`, `⊞ Windows + R › ${a.url ? 'https://' + a.url : a.run} › OK.`); },
    hints: [(v) => R(v, 'Le bouton ⊞ est en bas à gauche du bureau.', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape l’adresse ou le nom complet.'), H2],
    done: (e, v) => { const a = acces(v); return viaOk(e, v) && (a.url ? e.type === 'web-go' && e.ok && e.site === a.id && e.via !== 'bar' : e.type === 'app-open' && e.id === a.id); },
  } };
}
const okSet = (set, cfg) => Object.entries(set).every(([k, x]) => (typeof x === 'string' && typeof cfg[k] === 'string' ? cfg[k].toLowerCase().replace(/\s+/g, ' ') === x.toLowerCase().replace(/\s+/g, ' ') : cfg[k] === x));

/* ile({ island, cat, where, from }) → D(o, make)
   o    = { z, n, id, t: titre, min, w: [mots], boss, v: () => détails tirés au hasard }
   make = (v) => ({ tk: [objet, message, résumé, résolu], i, fl: [[emoji, titre, sous-titre]], kid, cmp, notes, steps: [K…],
                    cfg?, tools?: [T…], tests?: [BT…], setup?(X, X2, S), hosts?: { nom: X }, host?: 'srv-lnx01', lesson: [3], fx }) — make est pure (aucun hasard). */
export function ile({ island, prefix, cat, where = 'Ton poste (PC-TECH-01)', zones, base }) {
  return (o, make) => {
    const memo = new WeakMap();
    const m = (v) => { if (!memo.has(v)) memo.set(v, make(v)); return memo.get(v); };
    const nouveau = () => ({ p: somePeople(4), ...(o.v ? o.v() : {}) });
    const M0 = make(nouveau()); // un exemplaire, seulement pour compter les étapes
    const plan = []; let last = null, nx = 0;
    M0.steps.forEach((s, i) => {
      const S0 = (v) => m(v).steps[i];
      const lieu = s.k === 'cmd' || s.k === 'edit' ? 'lx:' + (s.host || M0.host || 'srv-lnx01') : s.k === 'set' || s.k === 'act' ? 'df:' + s.tool : s.k === 'bench' ? 'banc' : null;
      if (lieu && lieu !== last) {
        // Un outil ne s'ouvre comme étape que la première fois : ensuite, sa fenêtre est dans la barre des tâches.
        if (!plan.some((p) => p.lieu === lieu)) plan.push(lieu.startsWith('lx:') ? { k: 'connect', lieu, host: lieu.slice(3), o: connect(lieu.slice(3)) } : { lieu, ...ouvrir(lieu === 'banc' ? () => ({ id: 'banc', titre: 'Banc d’essai', url: BANC }) : (v) => m(v).tools.find((t) => t.id === s.tool)) });
        last = lieu;
      }
      const txt = (v) => S0(v).texte, i1 = (d) => (v) => S0(v).aide || d;
      if (s.k === 'cmd') plan.push({ k: 'cmd', i, o: { text: txt, type: s.sol.length === 1 ? 'cmd' : undefined, solution: (v) => S0(v).sol.join('  puis  '), hints: [i1('La commande est expliquée dans « 💡 Pour comprendre » (🗺️ rouvre la fiche).'), H2],
        done: (e, v, st) => { if (e.type !== 'lx-run') return false; const x = S0(v), t = x.test; if (typeof t === 'function') return !!t(st.X, e, v, st); return !e.err && (t ? t.test(e.line.trim()) : arr(x.sol).includes(e.line.trim().replace(/\s+/g, ' '))); } } });
      if (s.k === 'edit') plan.push({ k: 'edit', i, o: { text: txt, solution: (v) => `${S0(v).cmd || `${S0(v).sudo ? 'sudo ' : ''}nano ${S0(v).path}`} › ${S0(v).dit} › ^O puis ^X`, hints: [(v) => S0(v).aide || `Ouvre le fichier avec ${S0(v).cmd || `${S0(v).sudo ? 'sudo ' : ''}nano ${S0(v).path}`}, change seulement ce qu’il faut, puis ^O et ^X.`, H2],
        done: (e, v, st) => { if (!/^lx-(edit|run|file|cron)$/.test(e.type) || !st.X) return false; const Y = st.remotes?.[s.host || M0.host || 'srv-lnx01'] || st.X; const c = Y.fs?.get(S0(v).path)?.content; return c != null && !!S0(v).test(c, Y, v); } } });
      if (s.k === 'set') plan.push({ k: 'set', i, o: { text: txt, solution: (v) => { const x = S0(v), t = m(v).tools.find((y) => y.id === x.tool), p = t.pages.find((y) => y.id === x.page); return `${t.titre} › ${p.nom} › ${Object.entries(x.set).map(([id, val]) => `${p.champs.find((c) => c.id === id).nom} : ${val === true ? '☑ cocher' : val === false ? '☐ décocher' : val}`).join(' ; ')} › ${p.ok || 'Appliquer'}.`; },
        hints: [(v) => { const x = S0(v), t = m(v).tools.find((y) => y.id === x.tool); return x.aide || `Dans « ${t.titre} », la page « ${t.pages.find((p) => p.id === x.page).nom} ». La fiche (🗺️) explique quoi choisir.`; }, H2],
        done: (e, v, st) => e.type === 'df-set' && okSet(S0(v).set, st.cfg) } });
      if (s.k === 'act') plan.push({ k: 'act', i, o: { text: txt, solution: (v) => S0(v).solution, hints: [i1('Relis la fiche (🗺️) : la méthode y est.'), H2], done: (e, v, st) => { try { return !!S0(v).fini(e, v, st); } catch { return false; } } } });
      if (s.k === 'bench') plan.push({ k: 'bench', i, o: { text: txt, solution: (v) => `Edge › favori ★ Banc d’essai › ${m(v).tests.find((t) => t.id === S0(v).id).nom} › Lancer l’essai.`, hints: [i1(s.ok ? 'Si l’essai échoue encore, son résultat dit ce qui manque.' : 'Lance l’essai avant de changer quoi que ce soit : on constate d’abord la panne.'), H2], done: (e, v) => e.type === 'bt-run' && e.id === S0(v).id && e.ok === S0(v).ok } });
      if (s.k === 'ex') { const id = 'ex' + nx++; plan.push({ k: 'ex', i, id, o: { ...exObj(id, (v) => S0(v).ex.title, (v) => S0(v).solution || solEx(S0(v).ex)), hints: [i1('L’exercice est au-dessus du bureau. Une erreur affiche une explication : lis-la.'), H2] } }); }
    });
    // Un essai (ou une commande déjà demandée plus haut) compte seulement quand les étapes d'avant sont faites.
    plan.forEach((p, k) => { const deja = p.k === 'cmd' && plan.slice(0, k).some((q) => q.k === 'cmd' && M0.steps[q.i].sol.join() === M0.steps[p.i].sol.join()); if (p.k !== 'bench' && !deja) return; const d0 = p.o.done; p.o.done = (e, v, st) => st.S.fini(k) && d0(e, v, st); });
    const term = plan.some((p) => p.k === 'connect');
    return mission({
      island, zone: o.z, n: o.n, id: `${prefix}-z${o.z}-${o.id}`, title: o.t, minutes: o.min || 11, words: o.w || [], boss: o.boss,
      variant: nouveau, state: () => ({}),
      ticket: (v) => { const [subject, message, short, solved] = m(v).tk; return { from: m(v).de?.full || 'Sam Durand', service: m(v).de?.service || 'Équipe technique', host: 'PC-TECH-01', category: `${cat} › ${zones[o.z]}`, subject, message, short, solved }; },
      intro: (v) => (o.boss ? '👑 ' : '🧭 ') + m(v).i,
      schema: (v) => flow(m(v).fl, -1), kid: (v) => m(v).kid, compare: (v) => m(v).cmp, notes: (v) => m(v).notes || [],
      paths: (v) => { const L = []; const d = m(v);
        for (const p of plan) { if (p.k === 'connect') L.push({ goal: `Se connecter à ${p.host}`, clic: ['PuTTY (bureau)', `Host Name : ${p.host}`, 'Open', 'login as : admin'], raccourci: ['⊞ Windows + R', 'cmd', `ssh admin@${p.host}`] });
          if (p.k === 'open') { const a = p.acces(v); if (!L.some((x) => x.goal === `Ouvrir ${a.titre}`)) L.push({ goal: `Ouvrir ${a.titre}`, clic: a.url ? ['⊞ Démarrer', 'Microsoft Edge', `★ ${a.titre}`] : ['⊞ Démarrer', a.titre], raccourci: ['⊞ Windows + R', a.url ? `https://${a.url}` : a.run, 'OK'] }); } }
        return L.length ? L : [{ goal: 'Répondre', clic: ['Les exercices sont au-dessus du bureau'], raccourci: ['Les exercices sont au-dessus du bureau'] }]; },
      start: () => 'Aller au poste →', where: () => where,
      sim(v, S) {
        const d = m(v), st = S.st; st.S = S; st.cfg = { ...(d.cfg || {}) };
        // Mission reprise : le simulateur repart du début, on refait donc sans bruit les étapes déjà validées.
        const refaire = plan.filter((p, k) => S.fait(k) && p.i != null).map((p) => d.steps[p.i]);
        refaire.filter((s) => s.k === 'set').forEach((s) => Object.assign(st.cfg, s.set)); refaire.filter((s) => s.k === 'act').forEach((s) => s.refaire?.(st, v));
        const defs = (d.tools || []).map((t) => (t.mk ? t.mk(S, t, st, v) : consoleDef(S, { toast: '✓ Enregistré.', ...t }, st.cfg)));
        const sites = [...(d.tests ? [banc(S, d.tests, () => [st.cfg, st.X, v, st])] : []), ...defs.filter((x) => x.site).map((x) => x.site)];
        const apps = defs.filter((x) => x.app).map((x) => x.app); let web = null, desk = null;
        if (sites.length) { web = edge({ S, sites, favorites: sites.map((s) => ({ label: s.title, url: s.url })) }); apps.unshift(web.app); }
        const run = { ...(web ? { msedge: 'edge' } : {}), ...Object.fromEntries((d.tools || []).filter((t) => t.run).flatMap((t) => [[t.run, t.id], [t.run.replace(/\.\w+$/, ''), t.id]])) };
        const runAny = (t) => { if (!sites.some((s) => cleanUrl(t) === cleanUrl(s.url))) return false; desk.show('edge', 'run'); web.go(t, 'run'); return true; };
        let el;
        if (term) {
          const hosts = d.hosts ? d.hosts(v) : (base || ((x) => lxWorld(x).remotes))(v);
          const [a, b] = Object.values(hosts); d.setup?.(a, b, S); st.X = a; st.X2 = b; st.remotes = hosts;
          if (refaire.some((s) => s.k === 'cmd' || s.k === 'edit')) rejouer(refaire, hosts, M0.host || 'srv-lnx01', (n) => setTimeout(() => S.coach(`Tu étais sur ${n} : une fois connecté, reviens-y avec ssh admin@${n}.`), 60), (id) => { try { d.tests.find((t) => t.id === id).run(st.cfg, st.X, v, st); } catch { /* un essai ne change presque jamais rien */ } });
          const D = lxDesk({ S, remotes: hosts, extra: { apps, run, runAny } }); desk = D.desk; el = D.el;
        } else { desk = shell({ S, apps, run, runAny }); el = desk.el; }
        const exs = plan.filter((p) => p.k === 'ex').map((p) => ({ id: p.id, ...d.steps[p.i].ex }));
        const w = h('div', {}, exs.length ? exercises(S, exs).el : null, el);
        w.__atl = { d, v, S, plan, m: d }; w.__lx = st.remotes ? { X: st.X } : null; w.__v = v;
        return w;
      },
      objectives: plan.map((p) => p.o),
      lesson: (v) => m(v).lesson, flemme: (v) => m(v).fx,
      react(e, v, st, S) {
        if (m(v).react?.(e, v, st, S)) return;
        if (term && lxCoach(e, v, st, S)) return;
        if (e.type === 'web-go' && e.ok && e.via === 'fav' && v.route === 'raccourci' && !st.c1) { st.c1 = true; return S.coach('Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci : ⊞ Windows + R et l’adresse.'); }
        if ((e.type === 'web-go' || (e.type === 'app-open' && !['cmd', 'putty', 'edge'].includes(e.id))) && e.via === 'run' && v.route === 'clic' && !st.c2b) { st.c2b = true; return S.coach('Ça marche aussi ! Mais aujourd’hui, on clique : le menu Démarrer et les favoris ★.'); }
        if (e.type === 'bt-run') return S.coach(e.ok ? 'L’essai passe ✓' : 'L’essai échoue. Lis le résultat : il dit où chercher.');
        if (e.type === 'df-set' && !m(v).steps.some((s) => s.k === 'set' && okSet(s.set, st.cfg) && e.ids.some((i) => i in s.set))) S.coach('Enregistré, mais ce n’est pas le bon réglage. Relis « 💡 Pour comprendre » (🗺️).');
      },
    });
  };
}
function rejouer(steps, hosts, defaut, ailleurs, essai) {
  const muet = { print() {}, clear() {}, setPrompt() {} }, S = { emit() {}, coach() {}, st: {} };
  for (const s of steps) {
    if (s.k === 'bench') { const P = Object.values(hosts).find((x) => x.file); if (P) P.file = P.file.then(() => essai(s.id)); else essai(s.id); } if (s.k !== 'cmd' && s.k !== 'edit') continue;
    const X = hosts[s.host || defaut]; X.user = 'admin'; X.replayShell ??= (X.mkShell || lxShell)({ S, X, remotes: hosts });
    if (s.k === 'cmd') for (const l of s.sol) X.replayShell.run(l, muet, {});
    if (s.k === 'edit') { const mod = () => { const f = X.fs.get(s.path); if (f) f.content = s.fn(f.content); else addF(X, s.path, s.fn(''), { owner: 'admin', group: 'admin' }); }; if (X.file) X.file = X.file.then(mod); else mod(); }
  }
  for (const [n, X] of Object.entries(hosts)) if (X.dev && X.replayShell) { (X.lab._rep ??= {})[n] = { stack: [...X.replayShell.stack], sel: X.replayShell.sel }; delete X.replayShell; }
  for (const X of Object.values(hosts)) { const y = X.replayShell?.X; if (y && y !== X && y.host) ailleurs(y.host); if (X.replayShell) { X.cwdRepris = X.cwd; X.subRepris = X.replayShell.sub; } delete X.replayShell; }
}
// La solution écrite d'un exercice, pour le 3e indice.
function solEx(x) {
  if (x.kind === 'choose') return x.questions.map((q) => `${q.q} → ${q.options.find((o) => o.ok).t}`).join(' · ');
  if (x.kind === 'ask') return x.questions.map((q) => `${q.q} → ${arr(q.a)[0]}`).join(' · ');
  if (x.kind === 'order') return x.items.join(' → ');
  if (x.kind === 'sort') return x.cats.map((c) => `${c.label} : ${x.items.filter((i) => i.cat === c.id).map((i) => i.t).join(', ')}`).join(' · ');
  return 'Relis la fiche.';
}
// Une commande ajoutée au terminal : règles essayées dans l'ordre sur « arguments » (sans guillemets).
// regle = [RegExp, (m, ctx) => texte | { err } | null (règle suivante)]
export function cli(X, nom, regles, aide) {
  (X.ext ??= {})[nom] = (ctx) => {
    const l = ctx.a.join(' ').replace(/\x01/g, '').trim();
    for (const [re, fn] of regles) { const m = l.match(re); if (!m) continue; const r = typeof fn === 'function' ? fn(m, ctx) : fn; if (r == null) continue; return typeof r === 'string' ? ctx.O(r.endsWith('\n') || !r ? r : r + '\n') : ctx.E(r.err, r.code || 1); }
    return ctx.E(aide || `${nom} : commande non reconnue. Vérifie l’orthographe et l’ordre des mots.`);
  };
}
