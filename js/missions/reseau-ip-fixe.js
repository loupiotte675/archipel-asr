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
    gw: st.seen ? v.gw : '? (à trouver)', routerSub: 'passerelle (porte du quartier)',
    a: { name: 'PC de l’accueil', l1: st.fixed ? `${v.target} (fixe) ✓` : st.seen ? v.ip : '?', l2: st.fixed ? 'Adresse fixe' : 'Adresse donnée par le DHCP', state: st.fixed ? 'ok' : 'neutral', flow: st.fixed },
    b: { kind: 'server', name: 'Serveur SRV-DC01', l1: st.seen ? `${v.dc}` : '?', l2: 'DNS (l’annuaire)', state: 'neutral' },
  }),
  kid: () => 'Un réseau, c’est comme un quartier. Voici les 6 mots de la mission, et leur équivalent dans la vraie vie :',
  compare: () => [
    ['🏠', 'L’adresse IP', 'C’est l’adresse de la maison : le nom de la rue + le numéro. Dans 192.168.1.42, la rue est « 192.168.1 » et la maison porte le n° 42.'],
    ['🛣️', 'Le masque', 'C’est le panneau qui dit quelle partie de l’adresse est le nom de la rue. Avec 255.255.255.0 : les 3 premiers nombres.'],
    ['🚪', 'La passerelle', 'C’est la porte du quartier (la box). Pour aller plus loin que ta rue, par exemple sur internet, tu passes par elle.'],
    ['📒', 'Le DNS', 'C’est l’annuaire : tu donnes un nom (google.fr), il te donne l’adresse.'],
    ['📮', 'Le DHCP', 'C’est le facteur qui distribue les adresses. Il peut t’en donner une autre la semaine prochaine.'],
    ['📌', 'L’adresse fixe', 'Tu visses toi-même le numéro sur ta porte : il ne bouge plus. Mais il doit rester dans la même rue, sinon plus personne ne te trouve !'],
  ],
  notes: (v) => [
    'Aujourd’hui, le PC reçoit son adresse du DHCP (le facteur) : elle peut changer.',
    `Tu connais seulement le numéro réservé : ${v.num}. La rue, le masque, la passerelle et le DNS, tu vas les lire sur le PC avec ${'ipconfig /all'}.`,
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
      S.coach('Lis la partie « Carte Ethernet » : Adresse IPv4 (la rue = les 3 premiers nombres), Masque, Passerelle par défaut et Serveurs DNS. Garde-les en tête !');
    }
    if (e.type === 'ipconfig' && !e.all && !st.seen) S.coach('C’est bien, mais il manque le DNS. Ajoute /all : ipconfig /all.');
    if (e.type === 'eth-props') S.coach('Dans la liste, sélectionne « Protocole Internet version 4 (TCP/IPv4) », puis « Propriétés ».');
    if (e.type === 'ipv4-open' && !st.fixed) S.coach(`Choisis « Utiliser l’adresse IP suivante ». L’adresse = la même rue qu’avant + le numéro ${v.num}. Le reste : les valeurs vues dans ipconfig /all.`);
    if (e.type === 'ipv4-apply') {
      const bad = check(e.cfg, v);
      st.fixed = !bad;
      S.coach(bad || 'C’est enregistré ✓ Vérifions que le PC parle toujours à la porte du quartier : retourne dans l’invite de commandes.');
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
      hints: [(v) => `L’adresse = la rue de ton adresse actuelle (${v.net}) + le numéro ${v.num}. Le masque et la passerelle : ceux d’ipconfig /all.`, 'Le DNS : la ligne « Serveurs DNS » d’ipconfig /all. Pour valider : OK, puis encore OK dans « Propriétés de Ethernet ».'],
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
          { t: `${v.net}.${v.num}`, ok: true, f: `Oui ! Même rue que maintenant (${v.net}, lue dans « Adresse IPv4 »), et le numéro ${v.num}.` },
          { t: `${wrongStreet}.${v.num}`, f: `Ce n’est pas la rue du PC : ipconfig /all dit ${v.net}.x. Dans une autre rue, la box ne le trouverait plus.` },
          { t: `${v.num}.0.0.0`, f: 'Non : le numéro de la maison est le DERNIER nombre. Les 3 premiers, c’est la rue.' },
        ];
      },
    },
    {
      after: 3,
      q: () => 'À quoi sert la « passerelle par défaut » ?',
      options: () => [
        { t: 'C’est la porte du quartier : la sortie vers les autres réseaux et internet', ok: true, f: 'Oui ! Pour parler à une machine qui n’est pas dans sa rue, le PC passe par la passerelle (la box). Sans elle, il ne parle qu’à ses voisins.' },
        { t: 'C’est l’adresse du PC lui-même', f: 'Non : l’adresse du PC, c’est la case « Adresse IP ». La passerelle, c’est la box.' },
        { t: 'C’est l’annuaire qui traduit les noms en adresses', f: 'Ça, c’est le DNS. La passerelle, c’est la porte de sortie.' },
      ],
    },
    {
      after: 4,
      q: (v) => `Avec le masque 255.255.255.0, quelles machines sont « dans la même rue » que ${v.target} ?`,
      options: (v) => [
        { t: `Celles dont l’adresse commence par ${v.net}`, ok: true, f: `Exactement : le masque 255.255.255.0 dit que les 3 premiers nombres (${v.net}) sont la rue. Ces machines se parlent directement.` },
        { t: 'Toutes les machines du monde', f: 'Non : seulement celles de la même rue. Pour les autres, il faut passer par la passerelle.' },
        { t: `Seulement la box (${v.gw})`, f: `La box est dans la rue, mais elle n’est pas seule : toutes les adresses en ${v.net}.x le sont.` },
      ],
    },
  ],
  lesson: () => [
    [c('ipconfig /all'), ' montre la configuration actuelle : l’adresse (la rue + le numéro), le masque, la passerelle et le DNS.'],
    'Connexions réseau › Ethernet › Propriétés › IPv4 › « Utiliser l’adresse IP suivante ». On garde la même rue, on change le numéro.',
    [c('ping'), ' vers la passerelle vérifie que le PC parle toujours à la porte du quartier.'],
  ],
  flemme: () => [c('ipconfig /all'), ' pour lire la config › ', c('ncpa.cpl'), ' › Ethernet › Propriétés › IPv4 › même rue, nouveau numéro › ', c('ping'), ' la passerelle.'],
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Plan d’adressage (extrait)'),
    h('div', {}, h('span', {}, 'Numéro réservé à l’accueil'), h('code', {}, v.num)),
    h('div', {}, h('span', {}, 'La rue (début de l’adresse)'), h('span', { class: 'q' }, '? à trouver sur le PC')),
    h('div', {}, h('span', {}, 'Masque, passerelle, DNS'), h('span', { class: 'q' }, '? les mêmes qu’aujourd’hui')));
}

// Renvoie un conseil s'il y a une erreur, sinon rien. On explique la notion, sans donner la réponse.
function check(k, v) {
  if (k.mode !== 'static') return 'Le PC est encore en « automatique » (le facteur DHCP choisit). Coche « Utiliser l’adresse IP suivante ».';
  const street = k.ip.split('.').slice(0, 3).join('.'), num = k.ip.split('.').pop();
  if (street !== v.net) return `Ton adresse n’est pas dans la bonne rue. La rue du PC, ce sont les 3 premiers nombres de son « Adresse IPv4 » actuelle (ipconfig /all).`;
  if (num !== v.num) return `La rue est bonne 👍 mais le numéro de la maison doit être celui du plan : ${v.num}.`;
  if (k.mask !== v.mask) return 'Le masque n’est pas le bon. Reprends le « Masque de sous-réseau » vu dans ipconfig /all.';
  if (k.gw !== v.gw) return 'La passerelle, c’est la porte du quartier : la box. Son adresse est à la ligne « Passerelle par défaut » d’ipconfig /all.';
  if (k.dns[0] !== v.dc) return 'Le DNS, c’est l’annuaire de l’entreprise. Son adresse est à la ligne « Serveurs DNS » d’ipconfig /all.';
  return null;
}
