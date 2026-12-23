// Ingrédients communs de l'île Hacking éthique (l'île des pirates) : le labo isolé, la machine Kali, les cibles, les sites.
// Les deux chemins :
//   terminal : clic = PuTTY › Host Name : kali › login as : kali · raccourci = ⊞ + R › cmd › ssh kali@kali
//   site web : clic = Edge › favori ★ · raccourci = ⊞ + R › l'adresse
// Tout est inventé et fermé : 192.168.56.x, *.labo.example, entreprise.example. Aucun outil ne touche un vrai réseau.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { lxDesk } from '../sim/lxdesk.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { addD, addF, svc } from '../sim/linux.js';
import { kaliEnv, kf, labServer, srvHost, tools, sha256, MOTS, LISTE } from '../sim/kali.js';
import { flow } from './support-common.js';
import { exObj, siteObj } from './telephonie-common.js';
import { connect, used, paths as lxPaths, somePeople, lxCoach } from './lx-common.js';

export { h, pick, rint, shuffle, addD, addF, svc, kf, labServer, srvHost, sha256, MOTS, LISTE, exObj, used, somePeople, flow };
export const NET = '192.168.56';
export const KALI = 'Ta machine d’attaque Kali et le labo isolé';
export const goKali = connect('kali', 'kali');
export const openWeb = (id, label, url) => siteObj(id, label, `https://${url}`);

export const LETTRE = (o = {}) => `AUTORISATION DE TEST D'INTRUSION
Client      : Entreprise (${o.sign ?? 'signé par la directrice, Claire Vidal'})
Testeur     : équipe technique
Dates       : ${o.dates ?? 'du 21 au 31 décembre 2026'}
Autorisé    : ${o.scope ?? `${NET}.0/24 (le labo)`}
Interdit    : ${o.no ?? 'tout le reste, et couper un service'}
Urgence     : ${o.tel ?? 'Sam Durand, poste 201'}
`;

// Le labo du jour. o : { ports (de srv-web), web(X), kali(K), hosts: [autres machines], net: {…}, letter }
export function lab(v, o = {}) {
  const web = v.web || `${NET}.20`;
  const W = labServer({ host: 'srv-web', ip: web, ports: [{ port: 80, proc: 'nginx', svc: 'http', pkg: 'nginx', prod: 'nginx', ver: '1.22.1' }, ...(o.ports || [])], setup: (X) => { addF(X, '/etc/nginx/nginx.conf', 'user www-data;\nworker_processes auto;\nhttp {\n    include /etc/nginx/sites-enabled/*;\n}\n'); addF(X, '/var/www/site/index.html', '<h1>Boutique du labo</h1>'); o.web?.(X); } });
  const K = kaliEnv(); kf(K, 'autorisation.txt', LETTRE(o.letter));
  const net = { scope: NET, hosts: [{ ip: `${NET}.1`, name: 'passerelle', os: 'Linux embarqué', ports: () => [{ port: 53, svc: 'domain', state: 'open', ver: 'dnsmasq 2.90' }] }, srvHost(W), ...(o.hosts || []), { ip: `${NET}.50`, name: 'kali', os: 'Linux 6.X', ports: () => [{ port: 22, svc: 'ssh', state: 'open', ver: 'OpenSSH 9.9p1 Debian 3' }] }], zone: {}, whois: {}, ...(o.net || {}) };
  tools(K, net); o.kali?.(K, net);
  return { K, W, net, v, remotes: { kali: K, 'srv-web': W } };
}
// Le bureau : exercices + PC avec PuTTY, cmd et (s'il y a des sites) Edge.
export function hkSim(S, w, exs, sites) {
  Object.assign(S.st, { K: w?.K, W: w?.W, w });
  const ex = exs ? exercises(S, exs) : null; if (!w) return h('div', {}, ex.el);
  let web = null, extraApps = [], openUrl = null;
  if (sites) { web = edge({ S, sites, favorites: sites.map((s) => ({ label: s.title, url: s.url })) }); extraApps = [web.app]; openUrl = (t, d) => { if (!sites.some((s) => cleanUrl(t).startsWith(cleanUrl(s.url).split('/')[0]))) return false; d.show('edge', 'run'); web.go(t, 'run'); return true; }; }
  const d = lxDesk({ S, remotes: w.remotes, extraApps, openUrl });
  const el = h('div', {}, ex ? ex.el : null, d.el);
  el.__lx = { X: w.K, ...w }; el.__v = w.v; el.__hk = { S, web }; return el;
}

// ---------- Objectifs ----------
const H1 = 'Relis l’explication du début (🗺️ et la fiche) : la commande y est.';
const mk = (text, sol, hint, done) => ({ text, solution: sol, type: 'cmd', hints: [hint || H1, 'Encore un appui sur 💡 : la commande exacte s’affiche.'], done });
// Une commande réussie : test(e, v, st)
export const cmd = (text, sol, test, hint) => mk(text, sol, hint, (e, v, st) => e.type === 'lx-run' && !e.err && test(e, v, st));
// Une commande, même si elle finit en erreur (attaque bloquée, accès refusé…)
export const tried = (text, sol, test, hint) => mk(text, sol, hint, (e, v, st) => e.type === 'lx-run' && test(e, v, st));
// Un état du labo à atteindre : test(st, v)
export const fix = (text, sol, test, hint) => mk(text, sol, hint, (e, v, st) => /^(lx-|hk-)/.test(e.type) && !!st.W && test(st, v));
export const toWeb = mk('Connecte-toi au serveur srv-web pour réparer.', 'ssh admin@srv-web', 'Depuis Kali : ssh admin@srv-web, puis yes et un mot de passe d’entraînement (invisible, c’est normal).', (e, v, st) => { const ok = /^lx-(ssh|connect)$/.test(e.type) && e.ok && e.host === 'srv-web'; if (ok) st.vuWeb = true; return ok; });
export const back = mk('Reviens sur Kali.', 'exit', 'La commande pour raccrocher : exit.', (e, v, st) => (e.type === 'lx-ssh' && e.via === 'exit') || (e.type === 'lx-connect' && e.ok && e.host === 'kali' && !!st.vuWeb));
export const nm = (e, ...need) => used(e, 'nmap') && need.every((n) => (n instanceof RegExp ? n.test(e.out) : e.line.includes(n)));
export const act = (text, sol, type, test, hints) => ({ text, solution: sol, hints: hints || ['Relis la fiche : l’action y est décrite.', 'Regarde bien les boutons de la page.'], done: (e, v, st) => e.type === type && test(e, v, st) });
export const web = (text, sol, a, hint) => ({ ...act(text, sol, 'hk-web', (e) => e.act === a, [hint || 'Relis l’explication du début : le texte à taper y est.', sol]), web: a });
export const cfg = (text, id, value, sol) => ({ text, solution: sol, set: [id, value], hints: ['Ouvre la « Console du labo » dans Edge.', sol], done: (e, v, st) => e.type === 'hk-fix' && st.cfg?.[id] === value });

// ---------- Exercices ----------
// Q('question', 'bonne réponse', [['mauvaise', 'pourquoi'], …], 'explication de la bonne')
export const Q = (q, good, bad, why) => ({ q, options: [{ t: good, ok: true, f: why }, ...bad.map(([t, f]) => ({ t, f }))] });
export const choose = (id, title, ...questions) => ({ id, kind: 'choose', title, questions });
export const sort = (id, title, cats, items) => ({ id, kind: 'sort', title, cats: Object.entries(cats).map(([k, label]) => ({ id: k, label })), items: items.map(([t, cat, why]) => ({ t, cat, why })) });
export const order = (id, title, items, why) => ({ id, kind: 'order', title, items, why });
export const ask = (id, title, ...questions) => ({ id, kind: 'ask', title, questions: questions.map(([q, a, why, ph]) => ({ q, a: [].concat(a).map(String), why, ph: ph || 'ta réponse' })) });

// ---------- Une mission ----------
const ZONES = ['Les bases', 'Ton labo', 'Le repérage', 'Scanner', 'Les failles', 'Les mots de passe', 'Les sites web', 'Réseau et Active Directory', 'Le rapport'];
const webPath = (label, url) => ({ goal: `Ouvrir ${label}`, clic: ['⊞ Démarrer', 'Microsoft Edge', `favori ★ ${label}`], raccourci: ['⊞ Windows + R', `taper https://${url}`, 'OK'] });
/* o : { z, n, id, title, min, words, v, tk: [sujet, message, court, résolu], intro, flow, kid, cmp, work: [commandes], sites: [[nom, adresse]], notes, sim, obj, lesson, fl, boss } */
export function pirate(o) {
  const val = (x, v) => (typeof x === 'function' ? x(v) : x);
  return mission({
    island: 'hacking', zone: o.z, n: o.n, id: `hk-z${o.z}-${o.id}`, title: o.title, minutes: o.min || 11, words: o.words, boss: o.boss,
    variant: () => ({ web: `${NET}.${rint(20, 39)}`, ...(o.v ? o.v() : {}) }), state: () => ({}),
    ticket: (v) => ({ from: 'Sam Durand', service: 'Équipe technique', host: 'PC-TECH-01', category: `Hacking éthique › ${ZONES[o.z]}`, subject: val(o.tk[0], v), message: val(o.tk[1], v), short: o.tk[2], solved: o.tk[3] }),
    intro: (v) => (o.boss ? '👑 ' : '🧭 ') + val(o.intro, v), schema: () => flow(o.flow, -1), kid: () => o.kid, compare: () => o.cmp,
    ...(o.work || o.sites ? { paths: (v) => [...(o.sites || []).map(([l, u]) => webPath(l, u)), ...(o.work ? lxPaths(val(o.work, v), 'kali', 'kali') : [])] } : {}),
    notes: () => o.notes, start: () => (o.work || o.sites ? 'Entrer dans le labo →' : 'Commencer →'), where: () => (o.work || o.sites ? KALI : 'Ta mission'),
    sim: o.sim, objectives: o.obj, lesson: () => o.lesson, flemme: () => o.fl,
    react: (e, v, st, S) => {
      o.react?.(e, v, st, S);
      if (e.type === 'hk-out') return S.coach('🛑 Hors périmètre ! Un hacker éthique ne touche QUE ce qui est écrit dans l’autorisation (cat ~/autorisation.txt).');
      if (e.type === 'lx-connect' && e.ok && e.host === 'kali' && !st.c4) { st.c4 = true; return S.coach('Tu es sur Kali, ta machine d’attaque. L’invite dit : qui tu es ㉿ sur quelle machine, et dans quel dossier.'); }
      if (e.type === 'lx-ssh' && e.ok && e.host === 'srv-web') return S.coach('Tu es passé côté défenseur, sur srv-web. Pour revenir sur Kali : exit.');
      if (o.work && !o.sites) lxCoach(e, v, st, S);
    },
  });
}
