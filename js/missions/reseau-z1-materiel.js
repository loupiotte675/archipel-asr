// Île Réseau · Zone 1 · Câbles, prises et matériel. On passe de l'écran du PC à la vraie vie :
// sous le bureau (cordon, prise murale), la baie (panneau de brassage, switch), le testeur de câble.
import { mission } from '../engine.js';
import { lan, cablingSchema } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { deskView, rackView, places, linkOf, deskOnSwitch } from '../sim/hardware.js';
import { exercises } from '../sim/exercises.js';
import { unifi } from '../sim/unifi.js';
import { edge, cleanUrl } from '../sim/browser.js';
import { people, lanNet, officeWorld, office, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const pad = (n) => String(n).padStart(2, '0');
const NETP = PATHS.net;

// Un bureau : une rangée de prises murales (lettre + numéro = port du panneau), des cordons dans la baie.
function office1(nDesks = 1) {
  const o = office(), n = lanNet(), L = pick(['A', 'B', 'C']);
  const ps = people(nDesks + 2);
  const panels = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const swFree = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const desks = ps.slice(0, nDesks).map((p, i) => ({ id: 'd' + i, who: p.first, user: p, host: `PC-${o.code}-${pad(rint(1, 30))}`, panel: panels[i], wall: `${L}${pad(panels[i])}`, pcPlug: true, wallPlug: true, cord: 'ok', wallLink: 'ok' }));
  // Les autres prises déjà brassées (bureaux des collègues), pour que la baie ne soit pas vide.
  const others = panels.slice(nDesks, nDesks + 5).map((p, i) => ({ p, s: swFree[i] }));
  const deskSw = swFree.slice(5, 5 + nDesks);
  return { ...o, ...n, L, ps, desks, others, deskSw, ip: n.free(100, 199), spare: panels[nDesks + 6], labels: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, `${L}${pad(i + 1)}`])) };
}

// Le PC du bureau 0 + sous le bureau + la baie. Le lien physique pilote la carte réseau du PC.
function build(v, S, { extraApps = [], runAny = null, deskOpts = {}, rackLabels = true, extraPlaces = [], below = null } = {}) {
  const desks = v.desks.map((d) => ({ ...d }));
  const phys = { desks, labels: v.labels, rack: { n: 12, uplink: 12, spare: 3, cords: [...v.others.map((c) => ({ ...c })), ...v.cords.map((c) => ({ ...c }))] } };
  S.st.phys = phys;
  const main = desks[0];
  const pc = { host: main.host, user: main.user.login.split('.')[0], mac: v.mac, ll: v.ll, cable: false, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
  let net = null, dv = null, rk = null;
  const update = () => {
    const L = linkOf(phys, main), was = pc.cable;
    pc.cable = L.up; pc.speed = L.speed;
    if (L.up && !was) { pc.state = 'ok'; pc.leaseAt = Date.now(); }
    net?.sync(); dv?.draw(); rk?.draw();
    S.emit('hw-link', { desk: main.id, up: L.up, speed: L.speed });
  };
  const L0 = linkOf(phys, main); pc.cable = L0.up; pc.speed = L0.speed;
  net = netPC({ S, pc, world: officeWorld(v), show: ['cmd', 'net'], desk: { runAny: runAny ? (t) => runAny(t, net) : null }, extraApps });
  dv = deskView({ S, phys, desk: main, onChange: update, opts: { ...deskOpts, spare: v.spare && deskOpts.spare ? { wall: v.labels[v.spare], panel: v.spare } : null } });
  rk = rackView({ S, phys, onChange: update, labels: rackLabels });
  const pl = places([
    { id: 'pc', label: '💻 Le PC', el: net.el, onShow: () => S.emit('place', { id: 'pc' }) },
    { id: 'desk', label: '🔌 Sous le bureau', el: dv.el, onShow: () => S.emit('place', { id: 'desk' }) },
    { id: 'rack', label: '🗄️ La baie', el: rk.el, onShow: () => S.emit('place', { id: 'rack' }) },
    ...extraPlaces,
  ], 'pc');
  return { el: below ? h('div', {}, pl.el, below) : pl.el, phys, net, pc, main };
}
const upNow = (st) => { const d = st.phys?.desks[0]; return d ? linkOf(st.phys, d).up : false; };
const checkObj = (text = 'Vérifie que le PC est reconnecté : l’icône réseau en bas à droite, ou ping de la box.') => ({
  text, solution: 'Sur le PC : l’icône réseau n’a plus de croix rouge (touche-la : « Connecté »). Ou : cmd › ping de la passerelle.',
  hints: ['Reviens sur « 💻 Le PC » et regarde en bas à droite de la barre des tâches.', 'Touche l’icône réseau : elle doit dire « Connecté ».'],
  done: (e, v, st) => (e.type === 'tray-net' && e.state === 'ok') || (e.type === 'ping' && e.gw && e.ok),
});
const wordsZ1 = ['rj45', 'brassage', 'switch'];

// ========== 1. La croix rouge ==========
const croix = mission({
  id: 'reseau-z1-croix', island: 'reseau', zone: 1, n: 1, minutes: 9,
  title: 'La croix rouge',
  words: [...wordsZ1, 'voyant'],
  variant() {
    const b = office1(1);
    const cause = new URLSearchParams(location.search).get('cause') || pick(['pc', 'wall']);
    b.desks[0][cause === 'pc' ? 'pcPlug' : 'wallPlug'] = false;
    return { ...b, cause, cords: [{ p: b.desks[0].panel, s: b.deskSw[0] }] };
  },
  ticket: (v) => ({ from: v.desks[0].user.full, service: v.service, host: v.desks[0].host, category: 'Réseau › Pas de connexion',
    subject: 'Plus de réseau depuis ce matin', message: 'Bonjour, ce matin il y a une croix rouge sur l’ordinateur, en bas à droite. Je n’ai ni internet ni mes dossiers. Le ménage est passé hier soir… Merci !',
    short: 'Croix rouge sur l’icône réseau : trouver et réparer.', solved: 'Le câble est rebranché, le PC est de nouveau connecté.' }),
  intro: () => '🧭 Commence par ce que voit l’utilisatrice ou l’utilisateur : l’écran. Ensuite seulement, on se met sous le bureau.',
  schema: (v, st) => cablingSchema({ wall: v.desks[0].wall, panel: v.desks[0].panel, swPort: v.deskSw[0], bad: st.fixed ? null : 'cord' }),
  kid: () => 'La croix rouge sur l’icône réseau veut dire que Windows ne détecte aucun signal sur le câble. Le problème est donc physique : cordon débranché, abîmé, ou prise reliée à rien. On regarde d’abord les voyants et les deux bouts du cordon, sans toucher aux réglages.',
  compare: () => [
    ['❌', 'La croix rouge', 'En bas à droite de l’écran, avec « Non connecté ». C’est la couche 1 (physique).'],
    ['🟢', 'Les voyants de la prise', 'Petites lumières à côté de la prise réseau du PC. Allumé = relié au switch. Éteint = rien au bout.'],
    ['🔌', 'Les deux bouts du cordon', 'Côté PC et côté prise murale. On vérifie les deux, on appuie jusqu’au « clic ».'],
  ],
  paths: () => [NETP],
  notes: (v) => ['D’abord l’écran (l’icône, la fenêtre « Connexions réseau »), ensuite le matériel.', `Le PC est sur la prise murale ${v.desks[0].wall}.`],
  start: () => 'Aller au bureau →',
  where: (v) => `Au bureau ${de(v.desks[0].who)} · tu pars du bureau Windows`,
  sim: (v, S) => build(v, S, { deskOpts: { canNewCord: false, canTestWall: false } }).el,
  react(e, v, st, S) {
    if (e.type === 'tray-net' && !st.trayOk) { st.trayOk = true; S.coach(e.state === 'none' ? '« Non connecté » : Windows ne sent aucun câble. Regarde maintenant la fenêtre « Connexions réseau ».' : 'Connecté !'); return; }
    if (deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'app-open' && e.id === 'net' && !st.fixed) S.coach('« Câble réseau non connecté » : la carte ne sent rien. Va voir « 🔌 Sous le bureau ».');
    if (e.type === 'place' && e.id === 'desk' && !st.fixed) S.coach('Regarde les voyants à l’arrière du PC, puis les deux bouts du cordon.');
    if (e.type === 'place' && e.id === 'rack' && !st.fixed) S.coach('Dans la baie, tout semble branché. Le problème est sans doute plus près : sous le bureau.');
    if (e.type === 'hw-plug' && !e.on) S.coach('Tu viens de débrancher un bout qui était bien branché. Rebranche-le !');
    if (e.type === 'hw-link' && e.up && !st.fixed) { st.fixed = true; S.coach('Les voyants s’allument ✓ Retourne sur « 💻 Le PC » et regarde l’icône réseau.'); }
  },
  objectives: [
    { text: 'Regarde l’icône réseau en bas à droite du PC : que dit-elle ?', solution: 'Sur « 💻 Le PC », touche l’icône réseau à droite de la barre des tâches (à côté de l’heure).', hints: ['En bas à droite de l’écran, à côté de l’heure.', 'L’icône avec un petit écran et une croix rouge : touche-la.'], done: (e) => e.type === 'tray-net' },
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Sous le bureau, trouve le bout débranché et rebranche-le.', solution: (v) => (v.cause === 'pc' ? '🔌 Sous le bureau › « Brancher le cordon dans le PC ».' : '🔌 Sous le bureau › « Brancher le cordon dans la prise murale ».'), hints: ['Onglet « 🔌 Sous le bureau ». Regarde les voyants et les deux bouts du cordon.', 'Un des deux bouts n’est pas dans sa prise : le bouton dit « Brancher… ».'], done: (e, v, st) => e.type === 'hw-link' && e.up },
    checkObj(),
  ],
  quizzes: [{ after: 2, q: () => 'Les voyants à côté de la prise réseau du PC sont éteints. Ça veut dire…', options: () => [
    { t: 'Qu’il n’y a pas de lien avec le switch au bout du câble', ok: true, f: 'Oui : pas de lumière = pas de lien physique (couche 1). On cherche un câble débranché ou abîmé.' },
    { t: 'Que l’adresse IP est fausse', f: 'Non : les voyants ne connaissent pas l’adresse IP. Ils disent seulement si le câble est relié.' },
    { t: 'Qu’Internet est en panne chez l’opérateur', f: 'Non : même sans Internet, le voyant s’allume si le câble est relié au switch.' }] }],
  lesson: (v) => ['Croix rouge + « Câble réseau non connecté » = problème physique (couche 1).', `Sous le bureau : voyants éteints, ${v.cause === 'pc' ? 'cordon débranché côté PC' : 'cordon débranché côté prise murale'}.`, 'On vérifie toujours les deux bouts du cordon.'],
  flemme: () => 'Croix rouge = on regarde les voyants et les deux bouts du cordon.',
});

// ========== 2. La prise B12 ==========
const brassage = mission({
  id: 'reseau-z1-brassage', island: 'reseau', zone: 1, n: 2, minutes: 11,
  title: 'La prise à brasser',
  words: [...wordsZ1],
  variant() { const b = office1(1); return { ...b, cords: [] }; },
  ticket: (v) => ({ from: v.ps[2].full, service: 'Direction', host: v.desks[0].host, category: 'Réseau › Nouveau poste',
    subject: `Un nouveau bureau pour ${v.desks[0].who}`, message: `Bonjour, ${v.desks[0].user.full} arrive aujourd’hui dans un bureau qui n’avait jamais servi. Le PC est installé et branché au mur, mais il n’a pas de réseau. Tu peux regarder ?`,
    short: 'Prise murale jamais brassée : la relier au switch dans la baie.', solved: `Le PC ${de(v.desks[0].who)} a du réseau.` }),
  intro: () => '🧭 Une prise murale ne marche que si, dans la baie, un cordon relie son port du panneau au switch. Ça s’appelle « brasser ».',
  schema: (v, st) => cablingSchema({ wall: st.wallSeen ? v.desks[0].wall : '?', panel: st.wallSeen ? v.desks[0].panel : 1, swPort: 1, bad: st.fixed ? null : 'patch' }),
  kid: () => 'Brasser une prise, c’est la relier au switch avec un petit cordon, dans la baie. Tant que ce n’est pas fait, la prise murale n’est reliée à rien et aucun appareil n’y a de réseau. C’est le cas classique d’un bureau qui n’a jamais servi.',
  compare: () => [
    ['🏷️', 'L’étiquette de la prise', 'Le numéro de la prise (ex. B07) : c’est le même numéro sur le panneau de brassage, dans la baie.'],
    ['🔀', 'Brasser', 'Mettre un cordon entre ce port du panneau et un port LIBRE du switch.'],
    ['⛔', 'Le port qui monte vers la box', 'Un des ports du switch part vers la box (le « uplink »). Si on le débranche, tout le monde perd Internet.'],
  ],
  paths: () => [NETP, { goal: 'Voir si la carte est connectée', clic: ['clic droit sur « Ethernet »', 'Statut', 'Détails…'], raccourci: 'pareil : clic droit › Statut' }],
  notes: () => ['Ordre : lire l’étiquette de la prise sous le bureau → brasser dans la baie → vérifier sur le PC.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Bureau ${de(v.desks[0].who)}, puis la baie`,
  sim: (v, S) => build(v, S, { deskOpts: { canNewCord: false, canTestWall: false } }).el,
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'hw-see' && e.what === 'wall') { st.wallSeen = true; S.coach(`L’étiquette dit ${e.label}. Va dans « 🗄️ La baie » et cherche ${e.label} sur le panneau de brassage.`); }
    if (e.type === 'place' && e.id === 'rack' && !st.wallSeen) S.coach('Avant la baie : quel est le numéro de la prise ? Il est écrit sur l’étiquette, sous le bureau.');
    if (e.type === 'rack-see' && st.wallSeen && e.p !== v.desks[0].panel && !st.fixed) S.coach(`Ce port-là, c’est ${v.labels[e.p]}. Toi, tu cherches ${v.desks[0].wall}.`);
    if (e.type === 'rack-cord') S.coach(e.p === v.desks[0].panel ? 'C’est brassé ✓ Le voyant du switch s’allume. Vérifie sur le PC : Connexions réseau › clic droit sur Ethernet › Statut.' : `Tu as brassé ${v.labels[e.p]}, pas ${v.desks[0].wall}. Retouche ce port du panneau deux fois pour débrancher le cordon.`);
    if (e.type === 'hw-link' && e.up) st.fixed = true;
    if (e.type === 'app-open' && e.id === 'net') S.coach(st.fixed ? 'Touche la carte « Ethernet », puis « Statut ».' : 'La carte dit « Câble réseau non connecté » : la prise n’est pas encore brassée.');
    if (e.type === 'eth-status' && e.cable) S.coach('La carte est connectée à 1 Gbit/s. Touche « Détails… » : le PC a-t-il reçu une adresse IPv4 ?');
    if (e.type === 'eth-details' && st.fixed) S.coach('Le PC a une adresse, une passerelle et un DNS : tout est bon ✓');
  },
  objectives: [
    { text: 'Sous le bureau, lis l’étiquette de la prise murale.', solution: '🔌 Sous le bureau › touche l’étiquette 🏷️ de la prise murale.', hints: ['Onglet « 🔌 Sous le bureau ».', 'Sur la prise murale, il y a une étiquette jaune 🏷️ : touche-la.'], done: (e) => e.type === 'hw-see' && e.what === 'wall' },
    { text: 'Dans la baie, brasse cette prise vers un port libre du switch.', solution: (v) => `🗄️ La baie › port du panneau marqué ${v.desks[0].wall} › puis un port du switch sans cordon (pas le ${12}).`, hints: ['Dans la rangée du haut (panneau), trouve le port qui porte le même nom que la prise.', 'Touche-le, puis touche un port du switch qui n’a pas de cordon (et pas celui qui va vers la box).'], done: (e, v, st) => e.type === 'hw-link' && e.up },
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Vérifie le statut de la carte : le PC a-t-il reçu une adresse ?', solution: 'Clic droit (toucher) sur « Ethernet » › Statut › Détails…', hints: ['Touche la carte « Ethernet » : un menu s’ouvre.', 'Choisis « Statut », puis « Détails… ».'], done: (e, v, st) => e.type === 'eth-details' && upNow(st) },
  ],
  quizzes: [{ after: 1, q: () => 'Pourquoi ne pas brancher le cordon sur le port 12 du switch, celui marqué « → box » ?', options: () => [
    { t: 'Parce que c’est la sortie vers Internet de tout le bureau', ok: true, f: 'Oui : si on le débranche, plus personne n’a Internet.' },
    { t: 'Parce qu’il est trop lent', f: 'Non, il est aussi rapide. Mais c’est lui qui relie le switch à la box : on n’y touche pas.' },
    { t: 'Ça ne change rien, on peut', f: 'Si ! Ce port relie tout le bureau à la box. Le prendre couperait Internet à tout le monde.' }] }],
  lesson: (v) => [`L’étiquette de la prise murale (${v.desks[0].wall}) = le même nom sur le panneau de brassage.`, 'Brasser = un cordon du port du panneau vers un port LIBRE du switch (jamais celui de la box).', 'Vérifier : Connexions réseau › Ethernet › Statut › Détails.'],
  flemme: () => 'Prise morte = pas brassée. Étiquette → panneau → cordon vers un port libre du switch.',
});

// ========== 3. Le câble abîmé ==========
const abime = mission({
  id: 'reseau-z1-abime', island: 'reseau', zone: 1, n: 3, minutes: 12,
  title: 'Le câble abîmé',
  words: [...wordsZ1, 'testeur'],
  variant() {
    const b = office1(1);
    const cause = new URLSearchParams(location.search).get('cause') || pick(['cord', 'wall']);
    if (cause === 'cord') b.desks[0].cord = 'broken'; else b.desks[0].wallLink = 'broken';
    return { ...b, cause, cords: [{ p: b.desks[0].panel, s: b.deskSw[0] }] };
  },
  ticket: (v) => ({ from: v.desks[0].user.full, service: v.service, host: v.desks[0].host, category: 'Réseau › Pas de connexion',
    subject: 'Réseau coupé après le déménagement des meubles', message: 'On a déplacé les bureaux hier. Depuis, croix rouge sur mon PC. J’ai rebranché le câble des deux côtés, rien à faire !',
    short: 'Tout est branché mais pas de lien : trouver le câble abîmé.', solved: 'Le câble abîmé est contourné, le PC est connecté.' }),
  intro: () => '🧭 Tout est branché, mais rien ne passe : un câble est sans doute abîmé. Le testeur va nous dire lequel.',
  schema: (v, st) => cablingSchema({ wall: v.desks[0].wall, panel: v.desks[0].panel, swPort: v.deskSw[0], bad: st.found ? (v.cause === 'cord' ? 'cord' : 'wall') : null }),
  kid: () => 'Un câble réseau contient 8 fils de cuivre. S’il est écrasé par un pied de bureau ou une porte, un fil peut se couper. Le réseau devient alors lent, instable, ou ne marche plus du tout. Le testeur de câble dit quel morceau est en cause.',
  compare: () => [
    ['🧪', 'Le testeur de câble', 'Petit appareil en deux parties, une à chaque bout. Il teste les 8 fils un par un : un fil coupé reste rouge.'],
    ['🔌', 'Le cordon', 'Le câble qu’on voit : on le remplace soi-même par un cordon neuf.'],
    ['🧱', 'Le câble du mur', 'On ne le répare pas soi-même. On passe sur une autre prise, et on appelle le câbleur.'],
  ],
  paths: () => [NETP],
  notes: () => ['On teste les deux morceaux : le cordon du bureau, puis le câble du mur (prise → baie).', 'Le morceau coupable décide de la réparation.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Bureau ${de(v.desks[0].who)}`,
  sim: (v, S) => build(v, S, { deskOpts: { spare: v.cause === 'wall' } }).el,
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'app-open' && e.id === 'net' && !st.fixed) S.coach('« Câble réseau non connecté », alors que tout est branché… Va tester les câbles sous le bureau.');
    if (e.type === 'hw-test') {
      const guilty = (v.cause === 'cord' ? 'cord' : 'wall') === e.part;
      if (guilty) { st.found = true; S.coach(e.part === 'cord' ? 'Le cordon a des fils coupés ✗ Prends un cordon neuf dans le carton (📦).' : `Le câble du mur a des fils coupés ✗ On ne le répare pas soi-même : passe sur la prise libre d’à côté (${v.labels[v.spare]}), puis brasse-la dans la baie.`); }
      else S.coach(e.part === 'cord' ? 'Le cordon est bon ✓ Teste maintenant le câble du mur.' : 'Le câble du mur est bon ✓ Teste maintenant le cordon.');
    }
    if (e.type === 'hw-cord-new' && e.kind === 'cat5') S.coach('Ça marchera, mais lentement : un vieux cordon CAT5 limite à 100 Mb/s. Prends plutôt le CAT6.');
    if (e.type === 'hw-cord-new' && e.ok && v.cause === 'wall') S.coach('Cordon neuf… mais le problème est dans le mur. Utilise la prise libre d’à côté.');
    if (e.type === 'hw-move-wall') S.coach(`Le PC est maintenant sur la prise ${e.wall}. Elle n’est pas encore brassée : va dans « 🗄️ La baie ».`);
    if (e.type === 'hw-link' && e.up && !st.fixed) { st.fixed = true; S.coach('Les voyants s’allument ✓ Vérifie sur le PC.'); }
  },
  objectives: [
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Avec le testeur, trouve le morceau de câble abîmé.', solution: (v) => (v.cause === 'cord' ? '🔌 Sous le bureau › 🧪 Tester le cordon : fils coupés.' : '🔌 Sous le bureau › 🧪 Tester le câble du mur : fils coupés.'), hints: ['Onglet « 🔌 Sous le bureau » : il y a deux boutons 🧪.', 'Teste les deux morceaux : celui qui a des voyants rouges est coupable.'], done: (e, v) => e.type === 'hw-test' && !e.ok },
    { text: 'Répare : remplace ce qui peut l’être, ou contourne le problème.', solution: (v) => (v.cause === 'cord' ? '📦 Prendre un cordon neuf › CAT6.' : `🔁 Passer sur la prise libre (${v.labels[v.spare]}), puis 🗄️ La baie › brasser ${v.labels[v.spare]} vers un port libre du switch.`), hints: [(v) => (v.cause === 'cord' ? 'Un cordon, ça se remplace : regarde dans le carton 📦.' : 'Le câble dans le mur ne se change pas en 5 minutes. Il y a une prise libre juste à côté.'), (v) => (v.cause === 'cord' ? 'Prends le cordon RJ45 CAT6 neuf.' : 'Après avoir changé de prise, il faut la brasser dans la baie (port du panneau → port libre du switch).')], done: (e) => e.type === 'hw-link' && e.up },
    checkObj(),
  ],
  quizzes: [{ after: 1, q: (v) => (v.cause === 'wall' ? 'Le câble dans le mur est coupé. Que fait le technicien ?' : 'Le cordon a deux fils coupés. Que fait le technicien ?'), options: (v) => (v.cause === 'wall' ? [
    { t: 'Il passe sur une autre prise et signale la prise abîmée au câbleur', ok: true, f: 'Oui : le câble du mur se répare avec des outils et du temps. On contourne, et on prévient.' },
    { t: 'Il casse le mur pour changer le câble', f: 'Non ! On contourne avec une autre prise, et on appelle un câbleur.' },
    { t: 'Il met du scotch sur la prise', f: 'Le scotch ne répare pas un fil coupé dans le mur.' }] : [
    { t: 'Il le remplace par un cordon neuf et jette l’ancien', ok: true, f: 'Oui : un cordon coûte quelques euros. On le jette pour qu’il ne resserve pas.' },
    { t: 'Il le remet dans le carton pour plus tard', f: 'Surtout pas : quelqu’un le reprendrait et aurait la même panne.' },
    { t: 'Il redémarre le PC', f: 'Le redémarrage ne répare pas un fil coupé.' }]) }],
  lesson: (v) => ['Tout est branché mais « non connecté » : on teste les câbles.', v.cause === 'cord' ? 'Le cordon avait des fils coupés : remplacé par un CAT6 neuf.' : 'Le câble du mur était coupé : on passe sur la prise d’à côté, on la brasse, et on prévient le câbleur.', 'Puis on vérifie sur le PC.'],
  flemme: () => 'Testeur : 8 fils, un rouge = coupé. Cordon → on le change. Mur → autre prise + câbleur.',
});

// ========== 4. Seulement 100 Mb/s ==========
const lent = mission({
  id: 'reseau-z1-lent', island: 'reseau', zone: 1, n: 4, minutes: 11,
  title: 'Seulement 100 Mb/s',
  words: ['testeur', 'gigabit'],
  variant() { const b = office1(1); b.desks[0].cord = 'cat5'; return { ...b, cords: [{ p: b.desks[0].panel, s: b.deskSw[0] }], size: pick([4, 6, 8]) }; },
  ticket: (v) => ({ from: v.desks[0].user.full, service: v.service, host: v.desks[0].host, category: 'Réseau › Lenteur',
    subject: 'Copies de fichiers très lentes', message: `Bonjour, copier un dossier de ${v.size} Go depuis le serveur prend une éternité sur mon PC, alors que mes collègues vont 10 fois plus vite. Le réseau marche, mais lentement.`,
    short: 'Réseau lent sur un seul PC : regarder la vitesse de la carte.', solved: 'Le PC est revenu à 1 Gbit/s.' }),
  intro: () => '🧭 Un seul PC est lent, les autres non : le problème est sans doute chez lui. Commence par regarder la vitesse de sa carte réseau.',
  schema: (v, st) => cablingSchema({ wall: v.desks[0].wall, panel: v.desks[0].panel, swPort: v.deskSw[0], bad: st.fixed ? null : 'cord' }),
  kid: () => 'Un câble réseau contient 4 paires de fils. Pour atteindre 1 Gbit/s, les 4 paires doivent marcher. S’il n’y en a que 2 de bonnes, la carte descend à 100 Mbit/s : le PC a du réseau, mais il est 10 fois plus lent.',
  compare: () => [
    ['🚀', '1 Gbit/s (gigabit)', 'Les 4 paires de fils servent : c’est la vitesse normale au bureau.'],
    ['🐢', '100 Mbit/s', 'Seulement 2 paires servent : fils abîmés, vieux câble, ou appareil limité à 100 Mbit/s.'],
    ['🪟', 'La fenêtre « Statut »', 'Ouvre ncpa.cpl, puis double-clic sur la carte : la ligne « Vitesse » donne le chiffre.'],
  ],
  paths: () => [NETP, { goal: 'Lire la vitesse', clic: ['clic droit sur « Ethernet »', 'Statut', 'ligne « Vitesse »'], raccourci: 'pareil' }],
  notes: () => ['1 Gbit/s = 1 000 Mbit/s. 100 Mbit/s, c’est 10 fois moins.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Bureau ${de(v.desks[0].who)}`,
  sim(v, S) {
    const b = build(v, S, { deskOpts: { canTestWall: true } });
    const ex = exercises(S, [{ id: 'speed', kind: 'ask', title: '📝 Ta mesure', intro: 'Note ce que tu as lu dans la fenêtre « Statut ».', questions: [{ q: 'Quelle vitesse affiche Windows pour la carte Ethernet (en Mbit/s) ?', a: (t) => parseInt(t, 10) === 100, sol: '100', ph: 'un nombre', unit: 'Mbit/s', why: 'Ouvre la fenêtre Statut de la carte et lis la ligne « Vitesse ». 1,0 Gbit/s = 1000 Mbit/s.', ok: '100 Mbit/s : 10 fois moins que la normale.' }] }]);
    return h('div', {}, b.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { net: '« Connexions réseau »' })) return;
    if (e.type === 'app-open' && e.id === 'net' && !st.read) S.coach('La carte est connectée. Pour voir sa vitesse : touche « Ethernet » › Statut.');
    if (e.type === 'eth-status' && e.speed === 100 && !st.read) { st.read = true; S.coach('Vitesse : 100,0 Mbit/s 🐢 Note-la dans « Ta mesure » sous le PC, puis va tester le cordon sous le bureau.'); }
    if (e.type === 'hw-test' && e.part === 'cord' && !e.ok) S.coach('Les fils 7 et 8 ne passent pas : un vieux cordon « CAT5 ». Prends un cordon CAT6 neuf dans le carton 📦.');
    if (e.type === 'hw-test' && e.part === 'wall') S.coach(e.ok ? 'Le câble du mur est bon : ses 8 fils passent.' : 'Le câble du mur a un souci.');
    if (e.type === 'hw-cord-new') S.coach(e.ok ? 'Cordon CAT6 en place ✓ Rouvre le Statut de la carte : la vitesse a-t-elle changé ?' : e.kind === 'cat5' ? 'C’est encore un vieux CAT5 : même problème.' : '');
    if (e.type === 'eth-status' && e.speed === 1000 && st.read) { st.fixed = true; S.coach('1,0 Gbit/s ✓ Le PC va 10 fois plus vite.'); }
  },
  objectives: [
    openObj('net', '« Connexions réseau »', NETP),
    { text: 'Lis la vitesse de la carte et note-la dans « Ta mesure ».', solution: 'Touche « Ethernet » › Statut › ligne Vitesse : 100,0 Mbit/s. Écris 100.', hints: ['Touche la carte « Ethernet » : choisis « Statut ».', 'La ligne « Vitesse » : écris le nombre dans la case sous le PC.'], done: (e) => e.type === 'ex-done' && e.id === 'speed' },
    { text: 'Teste le cordon du bureau.', solution: '🔌 Sous le bureau › 🧪 Tester le cordon.', hints: ['Onglet « 🔌 Sous le bureau ».', 'Bouton « 🧪 Tester le cordon ».'], done: (e) => e.type === 'hw-test' && e.part === 'cord' },
    { text: 'Remplace le cordon par le bon.', solution: '📦 Prendre un cordon neuf › CAT6.', hints: ['Dans le carton, il y a plusieurs cordons.', 'Le CAT6 neuf fait 1 Gbit/s ; le CAT5 et le RJ11, non.'], done: (e) => e.type === 'hw-cord-new' && e.ok },
    { text: 'Vérifie : la carte affiche 1,0 Gbit/s.', solution: 'Connexions réseau › Ethernet › Statut : Vitesse 1,0 Gbit/s.', hints: ['Retourne sur le PC, dans « Connexions réseau ».', 'Ethernet › Statut.'], done: (e) => e.type === 'eth-status' && e.speed === 1000 },
  ],
  quizzes: [{ after: 2, q: () => 'Pourquoi le vieux cordon donne 100 Mb/s et pas « rien du tout » ?', options: () => [
    { t: 'À 100 Mb/s, seules 2 paires de fils servent ; le gigabit a besoin des 4', ok: true, f: 'Oui : il reste assez de fils pour 100 Mb/s, mais pas pour 1 Gb/s.' },
    { t: 'Parce que Windows limite la vitesse le matin', f: 'Non : c’est le câble qui limite, pas Windows.' },
    { t: 'Parce que le switch est en panne', f: 'Les autres PC vont vite sur le même switch : c’est ce câble-là.' }] }],
  lesson: () => ['Un seul PC lent : on lit la vitesse de sa carte (Connexions réseau › Ethernet › Statut).', '100 Mbit/s au lieu de 1 Gbit/s : vieux cordon CAT5 ou paires abîmées (testeur).', 'Cordon CAT6 neuf → 1,0 Gbit/s.'],
  flemme: () => 'Lent ? Statut de la carte : 100 Mbit/s = mauvais cordon. CAT6 neuf = 1 Gbit/s.',
});

// ========== 5. Sur quel port est ce PC ? ==========
const UNIFI_P = { goal: 'Ouvrir la console UniFi', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ UniFi Network »'], raccourci: ['⊞ Windows + R', 'taper https:// + l’adresse de la passerelle', 'OK'] };
const consoleOk = (via, r) => (r === 'clic' ? via === 'fav' : via === 'run');
const port = mission({
  id: 'reseau-z1-port', island: 'reseau', zone: 1, n: 5, minutes: 12,
  title: 'Sur quel port est ce PC ?',
  words: ['unifi', 'switch', 'mac'],
  variant() {
    const b = office1(1);
    const twins = [1, 2, 3, 4].map((i) => ({ name: `PC-${b.code}-${pad(rint(31, 60) + i)}`, mac: `${pick(['3C', 'A4', 'D8', '00'])}-${Array.from({ length: 5 }, () => pad(rint(10, 99))).join('-')}` }));
    return { ...b, cords: [{ p: b.desks[0].panel, s: b.deskSw[0] }], twins, swName: `Switch Étage ${rint(1, 3)}` };
  },
  ticket: (v) => ({ from: v.ps[2].full, service: 'Services généraux', host: v.desks[0].host, category: 'Réseau › Déménagement',
    subject: `Le bureau ${de(v.desks[0].who)} déménage`, message: `Bonjour, ${v.desks[0].user.full} change d’étage demain. Peux-tu libérer son port sur le switch (débrancher le cordon dans la baie), pour qu’on puisse le réutiliser ? Attention à ne pas couper un collègue !`,
    short: 'Trouver sur quel port du switch est ce PC, puis libérer ce port.', solved: 'Le bon port est libéré, sans couper personne.' }),
  intro: () => '🧭 Dans la baie, rien n’est écrit sur les cordons. Mais la console UniFi sait quel appareil est sur quel port : il suffit de reconnaître le bon PC.',
  schema: (v) => lan({ gw: v.gw, routerSub: 'passerelle UniFi + console', a: { name: v.desks[0].host, l1: 'MAC ?', l2: 'port ?', state: 'neutral' }, b: { kind: 'pc', name: 'Collègues', l1: '', l2: 'à ne pas couper', state: 'neutral' } }),
  kid: () => 'Pour régler ou couper le réseau d’un PC, il faut savoir sur quel port du switch il est branché. La console UniFi le dit, à condition de trouver la bonne ligne. L’adresse MAC évite de se tromper : elle est propre à chaque carte réseau, alors que deux noms peuvent se ressembler.',
  compare: () => [
    ['📋', 'Client Devices (UniFi)', 'La liste des appareils branchés : nom, adresse IP, MAC, et « Uplink » = sur quel switch et quel port.'],
    ['🔢', 'L’adresse MAC', 'Le numéro de la carte réseau, lu avec getmac. C’est elle qui prouve que c’est le bon PC.'],
    ['🗄️', 'La baie', 'Le switch montre, pour chaque port, d’où vient le cordon (port du panneau).'],
  ],
  paths: () => [PATHS.cmd, UNIFI_P],
  notes: () => ['1) Sur le PC : son nom et sa MAC (hostname, getmac ou ipconfig /all). 2) Dans UniFi › Client Devices : la ligne avec la même MAC → son port. 3) Dans la baie : débrancher ce cordon-là.'],
  start: () => 'Aller au bureau →',
  where: (v) => `Au bureau ${de(v.desks[0].who)}`,
  sim(v, S) {
    const d0 = v.desks[0], ports = {};
    for (let p = 1; p <= 12; p++) ports[p] = { network: 'Default', poe: true };
    const clients = shuffle([{ name: d0.host, mac: v.mac, port: v.deskSw[0], sw: v.swName, kind: 'pc', ip: v.ip }, ...v.others.slice(0, 4).map((c, i) => ({ name: v.twins[i].name, mac: v.twins[i].mac, port: c.s, sw: v.swName, kind: 'pc', ip: `${v.net}.${120 + i * 7}` }))]);
    // Un piège : un collègue a un nom presque identique.
    clients.find((c) => c.name !== d0.host).name = d0.host.slice(0, -2) + pad((+d0.host.slice(-2) % 30) + 1);
    const model = { site: 'Bureau', networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }], devices: [{ id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' }, { id: 'sw', name: v.swName, model: 'USW Pro 24', ip: `${v.net}.2`, type: 'switch', ports: 12 }], ports, clients };
    const uf = unifi({ S, model, start: 'dashboard' });
    const web = edge({ S, sites: [{ id: 'unifi', title: 'UniFi Network', url: `https://${v.gw}`, el: uf.el, match: (u) => u === cleanUrl(v.gw) }], favorites: [{ label: 'UniFi Network', url: `https://${v.gw}` }, { label: 'Intranet', url: 'intranet.entreprise.local' }] });
    const runAny = (text, net) => { if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(text.trim())) return false; net.desk.show('edge', 'run'); web.go(text, 'run'); return true; };
    const ex = exercises(S, [{ id: 'swport', kind: 'ask', title: '📝 Ce que tu as trouvé', questions: [{ q: `Sur quel port de « ${v.swName} » est branché le PC ${de(d0.who)} ?`, a: (t) => parseInt(t.replace(/\D/g, ''), 10) === v.deskSw[0], sol: String(v.deskSw[0]), ph: 'un numéro', why: 'Dans UniFi › Client Devices, trouve la ligne qui a la MAC de ce PC, colonne « Uplink ». Attention aux noms qui se ressemblent !', ok: 'C’est bien ce port.' }] }]);
    const b = build(v, S, { extraApps: [web.app], runAny, deskOpts: { canNewCord: false, canTestWall: false }, below: ex.el });
    return b.el;
  },
  react(e, v, st, S) {
    const r = v.route;
    if (!st.opened?.cmd && deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.idOk) S.coach(r === 'clic' ? 'Tape ipconfig /all : note le « Nom de l’hôte » et l’« Adresse physique » (la MAC).' : 'Tape hostname, puis getmac : note le nom et la MAC.');
    if ((e.type === 'getmac' || (e.type === 'ipconfig' && e.all)) && !st.idOk) { st.idOk = true; S.coach(r === 'clic' ? 'Tu as la MAC ✓ Ouvre la console UniFi : menu Démarrer › Microsoft Edge › favori « UniFi Network ».' : 'Tu as la MAC ✓ Ouvre la console UniFi : ⊞ + R, https:// et l’adresse de la passerelle (ipconfig te la donne).'); }
    if (e.type === 'web-go' && e.ok && e.site === 'unifi' && !st.consoleOk) {
      if (consoleOk(e.via, r)) { st.consoleOk = true; S.coach('Console ouverte ✓ Va dans « Client Devices » (3ᵉ icône à gauche).'); }
      else S.coach(r === 'clic' ? 'Ça marche aussi, mais aujourd’hui on passe par le favori d’Edge.' : 'Ça marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ + R et l’adresse.');
    }
    if (e.type === 'web-go' && !e.ok) S.coach('Adresse introuvable. La console est sur la passerelle : https:// + la « Passerelle par défaut » (ipconfig).');
    if (e.type === 'uf-clients' && st.consoleOk && !st.listSeen) { st.listSeen = true; S.coach('Deux noms se ressemblent ! Compare les MAC avec celle de ton PC, puis lis la colonne « Uplink ».'); }
    if (e.type === 'ex-wrong' && e.id === 'swport') S.coach('Ce n’est pas ce port. Vérifie la MAC : celle du PC (getmac) doit être exactement la même que dans la liste.');
    if (e.type === 'ex-done' && e.id === 'swport') { st.portKnown = true; S.coach(`Port ${v.deskSw[0]} ✓ Va dans « 🗄️ La baie » : sur le switch, le port ${v.deskSw[0]} dit de quel port du panneau vient son cordon. Débranche ce cordon (touche le port du panneau, puis retouche-le).`); }
    if (e.type === 'rack-unplug') {
      const mine = e.p === v.desks[0].panel;
      if (!mine) { st.wrongCut = true; S.coach('Aïe : ce cordon-là était celui d’un collègue ! Rebranche-le sur le même port du switch, vite.'); }
      else S.coach('Le port est libéré ✓');
    }
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    { type: 'cmd', text: 'Trouve le nom et l’adresse MAC de ce PC.', solution: (v) => (v.route === 'clic' ? 'ipconfig /all' : 'getmac'), hints: ['La MAC = « Adresse physique ».', (v) => (v.route === 'clic' ? 'ipconfig /all donne tout.' : 'getmac donne la MAC ; hostname le nom.')], done: (e) => e.type === 'getmac' || (e.type === 'ipconfig' && e.all) },
    { text: (v) => (v.route === 'clic' ? 'Ouvre la console UniFi : Edge › favori.' : 'Ouvre la console UniFi : ⊞ + R et son adresse.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Microsoft Edge › ★ UniFi Network.' : `⊞ Windows + R › https://${v.gw} › OK.`), hints: [(v) => (v.route === 'clic' ? 'Edge est dans le menu Démarrer. Les favoris sont sous la barre d’adresse.' : 'La console est sur la passerelle : son adresse est la « Passerelle par défaut » d’ipconfig.'), (v) => (v.route === 'clic' ? 'Favori « ★ UniFi Network ».' : `Tape https://${v.gw}`)], done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'unifi' && consoleOk(e.via, v.route) },
    { text: 'Dans UniFi, trouve le port de ce PC et note-le.', solution: (v) => `Client Devices › ligne avec la MAC ${v.mac} › Uplink : Port ${v.deskSw[0]}.`, hints: ['Client Devices = la 3ᵉ icône à gauche.', 'Compare les MAC, pas seulement les noms.'], done: (e) => e.type === 'ex-done' && e.id === 'swport' },
    { text: 'Dans la baie, débranche le cordon de ce port (et seulement lui).', solution: (v) => `🗄️ La baie › le port ${v.deskSw[0]} du switch vient du port ${v.desks[0].panel} du panneau › touche ce port du panneau deux fois.`, hints: ['Sur le switch, sous chaque port, « ← n » dit de quel port du panneau vient le cordon.', 'Touche ce port du panneau, puis retouche-le : le cordon se débranche.'], done: (e, v, st) => e.type === 'rack-unplug' && e.p === v.desks[0].panel },
  ],
  quizzes: [{ after: 3, q: () => 'Deux PC ont presque le même nom dans la liste. Comment être sûr du bon ?', options: () => [
    { t: 'On compare l’adresse MAC avec celle lue sur le PC', ok: true, f: 'Oui : la MAC est unique, gravée dans la carte réseau.' },
    { t: 'On prend le premier de la liste', f: 'Risqué : tu pourrais couper un collègue.' },
    { t: 'On regarde lequel a la plus grande adresse IP', f: 'L’IP ne dit pas qui est qui. La MAC, si.' }] }],
  lesson: (v) => ['Sur le PC : son nom et sa MAC (hostname, getmac, ipconfig /all).', `UniFi › Client Devices : la MAC identique → Uplink ${v.swName} · port ${v.deskSw[0]}.`, 'Dans la baie : le switch dit d’où vient chaque cordon ; on débranche le bon.'],
  flemme: () => 'Trouver un port : MAC du PC → UniFi Client Devices → Uplink → la baie.',
});

// ========== 6. 👑 Boss : le nouveau bureau ==========
const boss = mission({
  id: 'reseau-z1-boss', island: 'reseau', zone: 1, n: 9, boss: true, minutes: 15,
  title: 'Le nouveau bureau',
  words: [...wordsZ1, 'testeur'],
  variant() {
    const b = office1(3);
    const probs = shuffle(['patch', 'cord', 'wall']);
    b.desks.forEach((d, i) => { d.prob = probs[i]; if (probs[i] === 'cord') d.cord = 'broken'; if (probs[i] === 'wall') d.wallLink = 'broken'; });
    const cords = b.desks.filter((d) => d.prob !== 'patch').map((d, i) => ({ p: d.panel, s: b.deskSw[i] }));
    return { ...b, cords, probs };
  },
  intro: () => '👑 Le boss de la zone : trois postes, trois pannes différentes. À toi de trouver laquelle est où. Moins d’aide !',
  ticket: (v) => ({ from: v.ps[3].full, service: 'Direction', category: 'Réseau › Installation',
    subject: 'Le nouveau bureau n’a pas de réseau', message: `Bonjour, on a installé trois postes dans le nouveau bureau : ${v.desks.map((d) => d.who).join(', ')}. Aucun des trois n’a de réseau ! Le câbleur est passé la semaine dernière. Tu peux t’en occuper ?`,
    short: 'Trois PC sans réseau, trois pannes différentes.', solved: 'Les trois postes sont connectés.' }),
  schema: () => cablingSchema({ wall: '?', panel: 1, swPort: 1 }),
  kid: () => 'Trois postes sans réseau peuvent avoir trois causes différentes. On teste chacun séparément, avec les voyants, le testeur et la baie. Appliquer la même réparation partout fait perdre du temps.',
  compare: () => [
    ['🏷️', 'Pas brassée', 'Le port du panneau n’a pas de cordon vers le switch.'],
    ['🧪', 'Cordon abîmé', 'Le testeur montre des fils coupés dans le cordon : on le change.'],
    ['🧱', 'Câble du mur abîmé', 'Le testeur montre des fils coupés dans le mur : on utilise la prise d’à côté, après l’avoir brassée.'],
  ],
  notes: () => ['Pour chaque bureau : regarde l’écran du PC, teste les câbles, lis l’étiquette, puis vérifie dans la baie.'],
  start: () => 'Affronter le boss →',
  where: () => 'Le nouveau bureau et la baie',
  sim(v, S) {
    const desks = v.desks.map((d) => ({ ...d }));
    const phys = { desks, labels: v.labels, rack: { n: 12, uplink: 12, spare: 4, cords: [...v.others.map((c) => ({ ...c })), ...v.cords.map((c) => ({ ...c }))] } };
    S.st.phys = phys;
    const views = [];
    const update = () => { views.forEach((x) => x.draw()); desks.forEach((d) => S.emit('hw-link', { desk: d.id, up: linkOf(phys, d).up })); };
    const free = shuffle([...Array(11).keys()].map((i) => i + 1).filter((p) => !phys.rack.cords.some((c) => c.p === p) && !desks.some((d) => d.panel === p)));
    desks.forEach((d) => { const sp = free.pop(); views.push(deskView({ S, phys, desk: d, onChange: update, opts: { screen: true, spare: d.prob === 'wall' ? { wall: v.labels[sp], panel: sp } : null } })); });
    const rk = rackView({ S, phys, onChange: update }); views.push(rk);
    return places([...desks.map((d, i) => ({ id: d.id, label: `🔌 ${d.who}`, el: views[i].el })), { id: 'rack', label: '🗄️ La baie', el: rk.el }], 'd0').el;
  },
  react(e, v, st, S) {
    if (e.type === 'hw-link') { (st.up ||= {})[e.desk] = e.up; }
    if (e.type === 'hw-test' && !e.ok) S.coach(e.part === 'cord' ? 'Cordon abîmé : remplace-le.' : 'Câble du mur abîmé : passe sur la prise libre, puis brasse-la.');
    if (e.type === 'rack-unplug') S.coach('Attention à ne débrancher que ce qui doit l’être !');
  },
  objectives: [0, 1, 2].map((i) => ({
    text: (v) => `Le PC ${de(v.desks[i].who)} est connecté.`,
    solution: (v) => ({ patch: `Lis l’étiquette (${v.desks[i].wall}) puis, dans la baie, brasse ce port vers un port libre du switch.`, cord: 'Teste le cordon : abîmé. 📦 Cordon neuf CAT6.', wall: 'Teste le câble du mur : abîmé. 🔁 Prise libre d’à côté, puis brasse-la dans la baie.' }[v.desks[i].prob]),
    hints: ['Sur ce bureau : teste le cordon ET le câble du mur.', 'Si les deux câbles sont bons, regarde dans la baie si la prise est brassée.'],
    done: (e, v, st) => e.type === 'hw-link' && e.desk === `d${i}` && e.up,
  })),
  quizzes: [{ after: 2, q: () => 'Le câbleur est passé, et pourtant une prise n’était pas brassée. Pourquoi ?', options: () => [
    { t: 'Le câbleur pose les câbles jusqu’au panneau ; le brassage vers le switch, c’est souvent le travail du technicien', ok: true, f: 'Oui : on brasse seulement les prises utilisées, pour ne pas occuper les ports du switch pour rien.' },
    { t: 'Parce que le câble était mauvais', f: 'Non : un câble mauvais se voit au testeur. Là, il manquait juste le cordon dans la baie.' },
    { t: 'Parce que le PC était éteint', f: 'Même éteint, le brassage ne change pas : le cordon manquait.' }] }],
  lesson: () => ['Prise pas brassée → cordon du panneau vers un port libre du switch.', 'Cordon abîmé → cordon neuf CAT6. Câble du mur abîmé → autre prise + brassage + câbleur.', 'Toujours : regarder, tester, puis réparer.'],
  flemme: () => 'Trois pannes physiques : pas brassée, cordon abîmé, câble du mur abîmé.',
});

export const RESEAU_Z1 = [croix, brassage, abime, lent, port, boss];
