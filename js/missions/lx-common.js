// Ingrédients communs de l'île Linux : le PC du technicien, PuTTY / ssh, et les serveurs Debian simulés.
// Les deux chemins (pour se connecter) :
//   clic      = PuTTY (icône sur le bureau) › Host Name › Open › login as
//   raccourci = ⊞ Windows + R › cmd › ssh admin@srv-lnx01
// Une fois connecté, les commandes Linux sont les mêmes. Tout est inventé : Entreprise, entreprise.local, 192.168.x.x.
import { h, pick, rint, shuffle } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { lxEnv, addD, addF, svc, human } from '../sim/linux.js';
import { lxDesk } from '../sim/lxdesk.js';
import { flow } from './support-common.js';
import { exObj } from './telephonie-common.js';

export { h, pick, rint, shuffle, flow, exObj, addD, addF, svc, human };
export const W_LX = 'Ton poste (PC-TECH-01), pour aller sur les serveurs Linux';
export const SAM = 'Sam Durand';
export const SRV = 'srv-lnx01';
export const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: 'PC-TECH-01', category: `Linux › ${cat}`, subject, message, short, solved });
export const R = (v, clic, sh) => (v.route === 'clic' ? clic : sh);
export const PEOPLE = [['Sophie', 'Martin'], ['Léa', 'Bernard'], ['Hugo', 'Petit'], ['Nina', 'Robert'], ['Tom', 'Richard'], ['Inès', 'Moreau'], ['Yanis', 'Simon'], ['Chloé', 'Laurent'], ['Adam', 'Michel'], ['Zoé', 'Garcia']];
export const login = ([f, l]) => (f[0] + l).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const somePeople = (n) => shuffle([...PEOPLE]).slice(0, n).map((p) => ({ first: p[0], last: p[1], full: `${p[0]} ${p[1]}`, login: login(p) }));

// ---------- Se connecter ----------
export const connect = (host = SRV, user = 'admin') => ({
  text: (v) => R(v, `Connecte-toi à ${host} avec PuTTY (utilisateur ${user}).`, `Connecte-toi à ${host} en ssh : ⊞ Windows + R › cmd › ssh ${user}@${host}.`),
  solution: (v) => R(v, `PuTTY (bureau) › Host Name : ${host} › Open › Accept › login as : ${user} › mot de passe.`, `⊞ Windows + R › cmd › ssh ${user}@${host} › yes › mot de passe.`),
  hints: [(v) => R(v, 'PuTTY est l’icône sur le bureau. Écris le nom du serveur dans « Host Name », laisse le port 22, puis « Open ».', 'Sous le bureau : « ⊞ Windows » puis « R ». Tape cmd. Dans la fenêtre noire : ssh nom@serveur.'), () => 'Le mot de passe ne s’affiche pas quand tu le tapes (même pas des étoiles) : c’est normal sous Linux. Tape n’importe quel mot de passe d’entraînement puis Entrée.'],
  done: (e, v) => e.type === 'lx-connect' && e.ok && e.host === host && e.user === user && e.via === (v.route === 'clic' ? 'putty' : 'cmd'),
});
// Une commande Linux réussie qui vérifie test(e, v, st). sol = texte (même pour les deux chemins).
export const H2 = 'Dernier indice : relis l’intro de la fiche, la commande y est.';
export const run = (text, sol, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [hint || 'Relis le ticket : les noms et les valeurs y sont, ou bien tu dois les trouver sur le serveur.', H2], done: (e, v, st) => e.type === 'lx-run' && test(e, v, st) });
// Un évènement métier (lx-user, lx-pkg, lx-svc…) qui vérifie test.
export const act = (text, sol, type, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [hint || 'Relis le ticket : les valeurs y sont, ou bien tu dois les trouver sur le serveur.', H2], done: (e, v, st) => [].concat(type).includes(e.type) && test(e, v, st) });
// Une commande lancée (sans erreur) : used(e, 'ls') ; dans une ligne qui contient aussi `has`.
export const used = (e, ...cs) => e.type === 'lx-run' && !e.err && cs.every((c) => e.cmds?.includes(c));
export const ranCmd = (text, sol, cmds, extra, hint) => run(text, sol, (e, v, st) => used(e, ...[].concat(cmds)) && (!extra || extra(e, v, st)), hint);
// Un état du serveur à la fin d'une commande (n'importe laquelle).
export const state = (text, sol, test, hint) => ({ text, solution: sol, type: 'cmd', hints: [hint || 'Relis le ticket.', H2], done: (e, v, st) => ['lx-run', 'lx-edit', 'lx-cron'].includes(e.type) && !!st.X && test(st.X, v, st, e) });

export const paths = (work, host = SRV, user = 'admin') => [
  { goal: 'Se connecter au serveur', clic: ['PuTTY (bureau)', `Host Name : ${host}`, 'Open', `login as : ${user}`], raccourci: ['⊞ Windows + R', 'cmd', `ssh ${user}@${host}`] },
  { goal: 'Taper les commandes', clic: [].concat(work), raccourci: [].concat(work) },
];

// ---------- Les serveurs du jour ----------
// o.setup(X, X2) : préparer le serveur ; o.x / o.x2 : options de lxEnv.
export function lxWorld(v, o = {}) {
  const X = lxEnv({ host: SRV, ...(o.x || {}) });
  const X2 = lxEnv({ host: 'srv-lnx02', net: { ifname: 'ens18', ip: '192.168.10.31', prefix: 24, gw: '192.168.10.1', mac: '52:54:00:3a:7c:12' }, ...(o.x2 || {}) });
  X2.fs.get('/etc/hostname').content = 'srv-lnx02\n';
  X2.fs.get('/etc/hosts').content = '127.0.0.1\tlocalhost\n192.168.10.31\tsrv-lnx02.entreprise.local\tsrv-lnx02\n';
  if (o.setup) o.setup(X, X2);
  return { X, X2, remotes: { [SRV]: X, 'srv-lnx02': X2 } };
}
// La simulation habituelle : exercices (facultatifs) + le PC avec PuTTY et cmd.
export function lxSim(S, w, exs) {
  S.st.X = w.X; S.st.X2 = w.X2; S.st.remotes = w.remotes;
  const d = lxDesk({ S, remotes: w.remotes });
  const el = wrap(exs ? exercises(S, exs).el : null, d.el);
  el.__lx = w; el.__v = S.v; el.__desk = d;
  return el;
}

// ---------- Conseils ----------
export function lxCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c2) { st.c2 = true; S.coach('Aujourd’hui, on passe par PuTTY : l’icône sur le bureau.'); return true; }
  if (e.type === 'app-open' && e.id === 'putty' && r === 'raccourci' && !st.c3) { st.c3 = true; S.coach('Aujourd’hui, on s’entraîne sans PuTTY : ⊞ Windows + R › cmd › ssh admin@srv-lnx01 (ssh est déjà dans Windows).'); return true; }
  if (e.type === 'lx-connect' && e.ok && !st.c4) { st.c4 = true; S.coach(e.host === 'srv-outils' ? 'Tu es connecté. « PS /home/admin> » : ici, c’est PowerShell 7, installé sur un serveur Linux.' : 'Tu es sur le serveur Linux ! L’invite « admin@'+(e.host||'srv-lnx01')+':~$ » dit : qui tu es @ sur quel serveur : dans quel dossier ($ = simple utilisateur, # = root).'); return true; }
  if (e.type === 'lx-run' && /Permission non accordée|Opération non permise|accès refusé|superutilisateur/.test(e.err || '') && !e.root && !st.cSudo) { st.cSudo = true; S.coach('« Permission non accordée » : cette action demande les droits d’administrateur. Remets la même commande avec sudo devant.'); return true; }
  if (e.type === 'lx-run' && /commande introuvable/.test(e.err || '') && !st.cNf) { st.cNf = true; S.coach('« commande introuvable » : vérifie l’orthographe. Linux fait la différence entre minuscules et MAJUSCULES.'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const lmission = (o) => mission({ island: 'linux', minutes: 11, start: () => 'Aller au poste →', where: () => W_LX, state: () => ({}), react: (e, v, st, S) => lxCoach(e, v, st, S), ...o, variant: () => ({ ...(o.variant ? o.variant() : {}) }) });
