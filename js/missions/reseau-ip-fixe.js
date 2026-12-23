// Île Réseau · Zone 1 · « Une adresse fixe pour le PC de l'accueil »
// On part du bureau. On lit la configuration actuelle (ipconfig /all), puis on écrit l'adresse fixe
// dans les propriétés IPv4. Le joueur ne connaît que le numéro réservé : le reste, il le trouve.
// Une partie en cliquant (menu Démarrer, Panneau de configuration), la suivante au raccourci (Windows + R).
import { mission, c } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { people, lanNet, officeWorld } from './common.js';
import { h, rint } from '../ui.js';

const CLICK = ['menu', 'search', 'cp', 'desktop'];
const okVia = (via, route) => via === 'hint' || (route === 'clic' ? CLICK.includes(via) : via === 'run');
const howOther = (route, what) => (route === 'clic'
  ? `Ça marche aussi ! Mais aujourd’hui, on s’entraîne en cliquant. Ferme la fenêtre (✕ en haut à droite) et rouvre ${what} par le menu Démarrer.`
  : `Ça marche aussi ! Mais aujourd’hui, on s’entraîne au raccourci. Ferme la fenêtre (✕ en haut à droite), puis ⊞ Windows + R.`);

export default mission({
  id: 'reseau-z1-ip-fixe',
  island: 'reseau', zone: 3, n: 5, minutes: 8,
  title: 'Une adresse fixe pour l’accueil',
  words: ['ip', 'masque', 'passerelle', 'dns', 'ipfixe', 'ipconfigall', 'ncpa', 'executer'],

  variant() {
    const [boss, recep] = people(2), n = lanNet();
    const target = n.free(40, 60);
    return { boss, recep, ...n, ip: n.free(100, 199), target, num: target.split('.').pop(), host: `PC-ACCUEIL-0${rint(1, 3)}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: 'Direction', host: v.host, category: 'Réseau › Configuration',
    subject: 'Adresse fixe pour le PC de l’accueil',
    message: [`Bonjour, la nouvelle pointeuse cherche le PC de l’accueil au numéro ${v.num}. Le problème : le PC change d’adresse de temps en temps. Peux-tu lui mettre ce numéro en adresse fixe, sans rien casser d’autre ? Voici l’extrait du plan d’adressage :`,
      fiche(v)],
    short: `Mets le PC au numéro ${v.num}, en gardant le reste de sa configuration.`,
    solved: `Le PC de l’accueil a maintenant toujours l’adresse ${v.target}.`,
  }),
  intro: () => '🧭 Tu es le technicien. Tu ne connais que le numéro réservé : le reste, tu vas le trouver toi-même sur le PC. D’abord, comprenons les mots.',
  schema: (v, st) => lan({
    gw: st.seen ? v.gw : '? (à trouver)', routerSub: 'passerelle (sortie vers Internet)',
    a: { name: 'PC de l’accueil', l1: st.fixed ? `${v.target} (fixe) ✓` : st.seen ? v.ip : '?', l2: st.fixed ? 'Adresse fixe' : 'Adresse donnée par le DHCP', state: st.fixed ? 'ok' : 'neutral', flow: st.fixed },
    b: { kind: 'server', name: 'Serveur SRV-DC01', l1: st.seen ? `${v.dc}` : '?', l2: 'DNS (l’annuaire)', state: 'neutral' },
  }),
  kid: () => 'Une adresse IP ressemble à une adresse postale : une partie désigne la rue (le réseau), l’autre le numéro (l’appareil). Par défaut, le PC la reçoit automatiquement et elle peut changer. Pour un poste qu’on doit toujours retrouver au même endroit, on la fixe à la main.',
  compare: () => [
    ['🔢', 'L’adresse IP', 'Le numéro de l’appareil sur le réseau. Dans 192.168.1.42 avec le masque 255.255.255.0, la partie réseau est 192.168.1 et l’appareil porte le n° 42.'],
    ['📏', 'Le masque', 'Il dit où s’arrête la partie réseau. 255.255.255.0 : les 3 premiers nombres.'],
    ['🚪', 'La passerelle', 'L’adresse du routeur (la box). Le PC lui envoie tout ce qui sort de son réseau. Si elle est fausse, plus d’Internet.'],
    ['📒', 'Le DNS', 'Le serveur qui traduit un nom (google.fr) en adresse IP. S’il est faux, les sites sont « introuvables ».'],
    ['📮', 'Le DHCP', 'Le service qui donne automatiquement une adresse à chaque PC. Cette adresse peut changer.'],
    ['📌', 'L’adresse fixe', 'Réglée à la main sur le PC. Elle doit rester dans le même réseau et ne pas être déjà prise, sinon le PC ne communique plus.'],
  ],
  notes: (v) => [
    'Aujourd’hui, le PC reçoit son adresse du DHCP (le service qui distribue les adresses) : elle peut changer.',
    `Tu connais seulement le numéro réservé : ${v.num}. La partie réseau, le masque, la passerelle et le DNS, tu vas les lire sur le PC avec ${'ipconfig /all'}.`,
    'Puis tu écris tout ça « en dur » dans les propriétés de la carte réseau.',
  ],
  paths: () => [
    { goal: '1. Ouvrir l’invite de commandes', clic: ['⊞ Démarrer', 'Système Windows', 'Invite de commandes'], raccourci: ['⊞ Windows + R', 'taper cmd', 'OK'] },
    { goal: '2. Ouvrir « Connexions réseau »', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Réseau et Internet', 'Centre Réseau et partage', 'Modifier les paramètres de la carte'], raccourci: ['⊞ Windows + R', 'taper ncpa.cpl', 'OK'] },
    { goal: '3. Régler l’adresse de la carte', clic: ['clic droit sur « Ethernet »', 'Propriétés', 'Protocole Internet version 4 (TCP/IPv4)', 'Propriétés'], raccourci: 'pas de raccourci : on fait pareil, en cliquant' },
  ],
  start: () => 'Aller sur le PC de l’accueil →',
  where: (v) => `Sur le PC de l’accueil (${v.host}) · tu pars du bureau`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const pc = { host: v.host, user: 'accueil', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    return netPC({ S, pc, world: officeWorld(v), desk: {} }).el;
  },
  react(e, v, st, S) {
    const r = v.route;
    if (e.type === 'sh-start' && r === 'clic' && !st.cmdOk) S.coach('Le menu Démarrer est ouvert. Ouvre le dossier « Système Windows ».');
    if (e.type === 'sh-run-open' && r === 'clic' && !st.netOk) S.coach('Exécuter, c’est le chemin des raccourcis. Aujourd’hui, on clique : ferme-la et passe par le menu Démarrer.');
    if (e.type === 'sh-run-open' && r === 'raccourci') S.coach(st.cmdOk ? 'Tape ncpa.cpl puis OK. (ncpa = « network control panel applet » : la fenêtre des cartes réseau.)' : 'Tape cmd puis OK.');
    if (e.type === 'sh-run' && !e.ok) S.coach(`Windows ne connaît pas « ${e.text} ». Vérifie l’orthographe : ${st.cmdOk ? 'n-c-p-a point c-p-l' : 'c-m-d'}.`);
    if (e.type === 'app-open' && e.id === 'control' && !st.netOk) S.coach(r === 'clic' ? 'Voici le Panneau de configuration. Touche « Réseau et Internet » (le titre vert).' : 'Le Panneau de configuration marche aussi, mais aujourd’hui on s’entraîne au raccourci : ⊞ Windows + R.');
    if (e.type === 'cp-page') {
      if (e.page === 'home') S.coach('Voici le Panneau de configuration. Touche « Réseau et Internet ».');
      if (e.page === 'net') S.coach('Touche « Centre Réseau et partage ».');
      if (e.page === 'nsc') S.coach('Regarde la colonne de gauche : « Modifier les paramètres de la carte ».');
    }
    if (e.type === 'app-open' && e.id === 'cmd' && e.via !== 'taskbar') {
      if (!okVia(e.via, r) && !st.cmdOk) S.coach(howOther(r, 'l’invite de commandes'));
      else if (!st.seen) S.coach('Tape ipconfig /all puis Entrée : le PC va te montrer toute sa configuration.');
    }
    if (e.type === 'app-open' && e.id === 'net' && e.via !== 'taskbar') {
      if (!okVia(e.via, r) && !st.netOk) S.coach(howOther(r, '« Connexions réseau »'));
      else S.coach('Voici les cartes réseau du PC. Le PC est branché par câble : touche « Ethernet » (sur un vrai PC : clic droit).');
    }
    if (e.type === 'ipconfig' && e.all) {
      st.seen = true;
      S.coach('Lis la partie « Carte Ethernet » : Adresse IPv4 (la partie réseau = les 3 premiers nombres), Masque, Passerelle par défaut et Serveurs DNS. Garde-les en tête !');
    }
    if (e.type === 'ipconfig' && !e.all && !st.seen) S.coach('C’est bien, mais il manque le DNS. Ajoute /all : ipconfig /all.');
    if (e.type === 'eth-props') S.coach('Dans la liste, sélectionne « Protocole Internet version 4 (TCP/IPv4) », puis « Propriétés ».');
    if (e.type === 'ipv4-open' && !st.fixed) S.coach(`Choisis « Utiliser l’adresse IP suivante ». L’adresse = la même partie réseau qu’avant + le numéro ${v.num}. Le reste : les valeurs vues dans ipconfig /all.`);
    if (e.type === 'ipv4-apply') {
      const bad = check(e.cfg, v);
      st.fixed = !bad;
      S.coach(bad || 'C’est enregistré ✓ Vérifions que le PC joint toujours la passerelle : retourne dans l’invite de commandes.');
    }
    if (e.type === 'ping' && e.gw && e.ok && st.fixed) S.coach('La box répond : le PC communique avec sa nouvelle adresse. 🎉');
  },
  objectives: [
    {
      text: (v) => (v.route === 'clic' ? 'Ouvre l’invite de commandes en cliquant (menu Démarrer).' : 'Ouvre l’invite de commandes avec le raccourci ⊞ Windows + R.'),
      solution: (v) => (v.route === 'clic' ? 'Bouton ⊞ en bas à gauche › dossier « Système Windows » › « Invite de commandes ».' : 'Sous le bureau : touche « ⊞ Windows », puis « R ». Dans « Exécuter », tape cmd › OK.'),
      hints: [(v) => (v.route === 'clic' ? 'Tout commence par le bouton Démarrer : le logo ⊞, en bas à gauche de la barre des tâches.' : 'Un raccourci = deux touches ensemble. Sous le bureau, il y a un clavier : touche « ⊞ Windows » puis « R ».'),
        (v) => (v.route === 'clic' ? 'Dans la liste, ouvre le dossier « Système Windows » : l’invite de commandes est dedans.' : 'La fenêtre « Exécuter » s’ouvre. Le nom de l’invite de commandes, c’est cmd.')],
      done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === 'cmd' && okVia(e.via, v.route); if (ok) st.cmdOk = true; return ok; },
    },
    {
      type: 'cmd',
      text: 'Lis la configuration actuelle du PC.',
      solution: 'ipconfig /all',
      hints: ['La commande qui montre la configuration réseau commence par ipconfig.', 'Ajoute /all pour tout voir, y compris le DNS.'],
      done: (e) => e.type === 'ipconfig' && e.all,
    },
    {
      text: (v) => (v.route === 'clic' ? 'Ouvre « Connexions réseau » par le Panneau de configuration.' : 'Ouvre « Connexions réseau » avec ⊞ Windows + R.'),
      solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Système Windows › Panneau de configuration › Réseau et Internet › Centre Réseau et partage › « Modifier les paramètres de la carte » (à gauche).' : '⊞ Windows + R › tape ncpa.cpl › OK.'),
      hints: [(v) => (v.route === 'clic' ? 'Le Panneau de configuration est dans le menu Démarrer, dossier « Système Windows ».' : 'Comme pour cmd : ⊞ Windows + R. Mais cette fois, le nom à taper est ncpa.cpl.'),
        (v) => (v.route === 'clic' ? 'Réseau et Internet › Centre Réseau et partage, puis le lien à gauche « Modifier les paramètres de la carte ».' : 'n-c-p-a point c-p-l. C’est le nom de la fenêtre des cartes réseau.')],
      done: (e, v, st) => { const ok = e.type === 'app-open' && e.id === 'net' && okVia(e.via, v.route); if (ok) st.netOk = true; return ok; },
    },
    {
      text: 'Écris l’adresse fixe et les bonnes valeurs dans les propriétés IPv4, puis valide.',
      solution: (v) => `Ethernet › Propriétés › TCP/IPv4 › Propriétés › « Utiliser l’adresse IP suivante » : ${v.target}, ${v.mask}, passerelle ${v.gw}, DNS ${v.dc} › OK › OK.`,
      hints: [(v) => `L’adresse = la partie réseau de ton adresse actuelle (${v.net}) + le numéro ${v.num}. Le masque et la passerelle : ceux d’ipconfig /all.`, 'Le DNS : la ligne « Serveurs DNS » d’ipconfig /all. Pour valider : OK, puis encore OK dans « Propriétés de Ethernet ».'],
      done: (e, v) => e.type === 'ipv4-apply' && !check(e.cfg, v),
    },
    {
      type: 'cmd',
      text: 'Vérifie : la passerelle doit répondre.',
      solution: (v) => `ping ${v.gw}`,
      hints: ['Retourne dans l’invite de commandes (barre des tâches, en bas).', 'Tape ping suivi de l’adresse de la passerelle (vue dans ipconfig /all).'],
      done: (e, v, st) => e.type === 'ping' && e.gw && e.ok && st.fixed,
    },
  ],
  quizzes: [
    {
      after: 1,
      q: (v) => `Le plan réserve le numéro ${v.num} à l’accueil. D’après ipconfig /all, quelle adresse complète vas-tu écrire ?`,
      options: (v) => {
        const wrongStreet = v.net === '192.168.1' ? '192.168.0' : '192.168.1';
        return [
          { t: `${v.net}.${v.num}`, ok: true, f: `Oui ! Même réseau que maintenant (${v.net}, lue dans « Adresse IPv4 »), et le numéro ${v.num}.` },
          { t: `${wrongStreet}.${v.num}`, f: `Ce n’est pas le réseau du PC : ipconfig /all dit ${v.net}.x. Dans un autre réseau, il ne joindrait plus la box.` },
          { t: `${v.num}.0.0.0`, f: 'Non : le numéro de l’appareil est le DERNIER nombre. Les 3 premiers sont la partie réseau.' },
        ];
      },
    },
    {
      after: 3,
      q: () => 'À quoi sert la « passerelle par défaut » ?',
      options: () => [
        { t: 'C’est la sortie vers les autres réseaux et internet', ok: true, f: 'Oui ! Pour joindre une machine hors de son réseau, le PC passe par la passerelle (la box). Sans elle, il ne joint que les appareils de son réseau.' },
        { t: 'C’est l’adresse du PC lui-même', f: 'Non : l’adresse du PC, c’est la case « Adresse IP ». La passerelle, c’est la box.' },
        { t: 'C’est l’annuaire qui traduit les noms en adresses', f: 'Ça, c’est le DNS. La passerelle, c’est la porte de sortie.' },
      ],
    },
    {
      after: 4,
      q: (v) => `Avec le masque 255.255.255.0, quelles machines sont dans le même réseau que ${v.target} ?`,
      options: (v) => [
        { t: `Celles dont l’adresse commence par ${v.net}`, ok: true, f: `Exactement : le masque 255.255.255.0 dit que les 3 premiers nombres (${v.net}) sont la partie réseau. Ces machines se parlent directement.` },
        { t: 'Toutes les machines du monde', f: 'Non : seulement celles du même réseau. Pour les autres, il faut passer par la passerelle.' },
        { t: `Seulement la box (${v.gw})`, f: `La box est dans ce réseau, mais elle n’est pas seule : toutes les adresses en ${v.net}.x le sont.` },
      ],
    },
  ],
  lesson: () => [
    [c('ipconfig /all'), ' montre la configuration actuelle : l’adresse (partie réseau + numéro), le masque, la passerelle et le DNS.'],
    'Connexions réseau › Ethernet › Propriétés › IPv4 › « Utiliser l’adresse IP suivante ». On garde la même partie réseau, on change le numéro.',
    [c('ping'), ' vers la passerelle vérifie que le PC joint toujours la passerelle.'],
  ],
  flemme: () => [c('ipconfig /all'), ' pour lire la config › ', c('ncpa.cpl'), ' › Ethernet › Propriétés › IPv4 › même réseau, nouveau numéro › ', c('ping'), ' la passerelle.'],
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Plan d’adressage (extrait)'),
    h('div', {}, h('span', {}, 'Numéro réservé à l’accueil'), h('code', {}, v.num)),
    h('div', {}, h('span', {}, 'La partie réseau (début de l’adresse)'), h('span', { class: 'q' }, '? à trouver sur le PC')),
    h('div', {}, h('span', {}, 'Masque, passerelle, DNS'), h('span', { class: 'q' }, '? les mêmes qu’aujourd’hui')));
}

// Renvoie un conseil s'il y a une erreur, sinon rien. On explique la notion, sans donner la réponse.
function check(k, v) {
  if (k.mode !== 'static') return 'Le PC est encore en « automatique » (le DHCP choisit). Coche « Utiliser l’adresse IP suivante ».';
  const street = k.ip.split('.').slice(0, 3).join('.'), num = k.ip.split('.').pop();
  if (street !== v.net) return `Ton adresse n’est pas dans le bon réseau. La partie réseau, ce sont les 3 premiers nombres de son « Adresse IPv4 » actuelle (ipconfig /all).`;
  if (num !== v.num) return `La partie réseau est bonne 👍 mais le dernier nombre doit être celui du plan : ${v.num}.`;
  if (k.mask !== v.mask) return 'Le masque n’est pas le bon. Reprends le « Masque de sous-réseau » vu dans ipconfig /all.';
  if (k.gw !== v.gw) return 'La passerelle, c’est la box, la sortie vers Internet. Son adresse est à la ligne « Passerelle par défaut » d’ipconfig /all.';
  if (k.dns[0] !== v.dc) return 'Le DNS, c’est l’annuaire de l’entreprise. Son adresse est à la ligne « Serveurs DNS » d’ipconfig /all.';
  return null;
}
