// Île Réseau · Zone 0 · Les bases : les mots et les idées, avec des comparaisons, puis des exercices
// où c'est le joueur qui trouve. La mission 5 se fait sur un vrai PC (en partant du bureau).
import { mission } from '../engine.js';
import { lan, cablingSchema, osiSchema } from '../schema.js';
import { exercises, exObjectives, norm } from '../sim/exercises.js';
import { netPC } from '../sim/netpc.js';
import { people, lanNet, officeWorld, office, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const lessonTicket = (subject, message, short, solved) => () => ({ from: SAM, service: 'Support informatique', category: 'Formation › Réseau', subject, message, short, solved });
const take = (a, n) => shuffle(a).slice(0, n);
const lessonMission = (def) => mission({
  island: 'reseau', zone: 0,
  intro: () => '🧭 Pas de panne aujourd’hui : Sam t’apprend les bases. D’abord on comprend les notions, ensuite c’est toi qui trouves les réponses.',
  start: () => 'Aux exercices →',
  where: () => 'Exercices · c’est toi qui trouves',
  ...def,
});
const exSim = (list) => (v, S) => exercises(S, list(v)).el;

// ========== 1. À quoi sert un réseau ? ==========
const ROLES = [
  { id: 'relie', label: '🔀 Relie les appareils du bureau entre eux' },
  { id: 'sort', label: '🚪 Fait sortir vers Internet' },
  { id: 'wifi', label: '📶 Donne le Wi-Fi' },
  { id: 'util', label: '🧑‍💻 Utilise le réseau' },
  { id: 'srv', label: '🗄️ Rend un service à tout le monde' },
];
const DEVICES = [
  { t: 'Switch', cat: 'relie', why: 'Le switch relie les appareils du réseau : tous les câbles du bureau y arrivent.' },
  { t: 'Box / routeur', cat: 'sort', why: 'La box relie le bureau à l’extérieur (Internet).' },
  { t: 'Borne Wi-Fi au plafond', cat: 'wifi', why: 'Une borne (point d’accès) transforme le câble en Wi-Fi.' },
  { t: 'Serveur de fichiers', cat: 'srv', why: 'Un serveur rend un service à tous : ici, il garde les dossiers partagés.' },
  { t: 'Contrôleur de domaine', cat: 'srv', why: 'C’est un serveur : il vérifie les comptes et mots de passe de tout le monde.' },
  { t: 'PC portable', cat: 'util', why: 'Le PC utilise le réseau : il demande des choses aux autres.' },
  { t: 'PC fixe', cat: 'util', why: 'Le PC utilise le réseau : il demande des choses aux autres.' },
  { t: 'Imprimante', cat: 'util', why: 'L’imprimante est un appareil branché au réseau, comme un PC.' },
  { t: 'Téléphone de bureau', cat: 'util', why: 'Le téléphone de bureau (VoIP) est branché au réseau, comme un PC.' },
];
const SCOPES = [
  { id: 'lan', label: '🏢 LAN : le réseau du bâtiment' },
  { id: 'wan', label: '🛣️ WAN : relie des sites éloignés' },
  { id: 'net', label: '🌍 Internet : le réseau du monde entier' },
];
const PLACES = [
  { t: 'Les PC et l’imprimante du 2e étage', cat: 'lan', why: 'Même bâtiment, mêmes switchs : c’est le LAN.' },
  { t: 'Le Wi-Fi de la salle de réunion', cat: 'lan', why: 'Le Wi-Fi du bâtiment fait partie du réseau local (LAN).' },
  { t: 'Le lien entre le siège de Paris et l’agence de Lyon', cat: 'wan', why: 'Deux sites éloignés de l’entreprise reliés entre eux : c’est un WAN.' },
  { t: 'Le réseau privé de l’opérateur entre deux agences', cat: 'wan', why: 'Relier des agences, c’est le rôle d’un WAN.' },
  { t: 'Le site google.fr', cat: 'net', why: 'google.fr n’est pas chez nous : il est sur Internet.' },
  { t: 'Ta messagerie Gmail perso', cat: 'net', why: 'Un service public, ailleurs dans le monde : Internet.' },
];
const reseauSert = lessonMission({
  id: 'reseau-z0-reseau', n: 1, minutes: 8,
  title: 'À quoi sert un réseau ?',
  words: ['lan', 'wan', 'switch', 'routeur', 'borne'],
  variant: () => ({ ticket: rint(1000, 1999), dev: take(DEVICES.filter((d) => d.cat === 'util'), 2).concat(DEVICES.filter((d) => d.cat !== 'util' && d.t !== 'Contrôleur de domaine'), pick([[], [DEVICES[4]]])), places: PLACES }),
  ticket: lessonTicket('Bienvenue ! Les appareils du réseau',
    'Salut ! Avant ta première panne, faisons le tour du bureau. Je veux que tu saches reconnaître chaque appareil du réseau et à quoi il sert. Ensuite, on verra la différence entre LAN, WAN et Internet.',
    'Reconnaître les appareils du réseau, et LAN / WAN / Internet.', 'Tu sais maintenant à quoi sert chaque appareil du réseau.'),
  schema: () => lan({ gw: '', routerSub: 'la porte vers Internet', a: { name: 'Un PC', l1: '', l2: 'utilise le réseau', state: 'neutral' }, b: { kind: 'server', name: 'Un serveur', l1: '', l2: 'rend un service', state: 'neutral' } }),
  kid: () => 'Un réseau relie des appareils pour qu’ils échangent des données : ouvrir un dossier partagé, imprimer, aller sur Internet. Chaque équipement a un rôle précis. Connaître ce rôle permet de deviner d’où vient une panne : si tout un bureau est coupé, on regarde le switch ; si seul Internet manque, on regarde la box.',
  compare: () => [
    ['🔀', 'Le switch', 'Boîtier avec beaucoup de prises, dans une baie. Il relie les appareils du bâtiment. Panne : s’il s’éteint, tout ce qui y est branché est coupé.'],
    ['🚪', 'La box / le routeur', 'Relie le réseau du bâtiment à Internet. Panne : les PC se voient entre eux, mais plus de sites web.'],
    ['📶', 'La borne Wi-Fi', 'Boîtier au plafond ou au mur, relié au switch par un câble. Panne : le Wi-Fi disparaît, le filaire marche encore.'],
    ['🗄️', 'Le serveur', 'Ordinateur qui rend un service à tous : dossiers partagés, comptes, impressions.'],
    ['🏢', 'LAN / WAN / Internet', 'LAN = le réseau d’un bâtiment. WAN = le lien entre des sites éloignés. Internet = le réseau mondial.'],
  ],
  notes: () => ['Chaque appareil a un rôle. Quand quelque chose ne marche pas, savoir qui fait quoi aide à trouver la panne.'],
  sim: exSim((v) => [
    { id: 'roles', kind: 'sort', title: 'Qui fait quoi ?', intro: 'Range chaque appareil du bureau selon son rôle.', cats: ROLES, items: v.dev },
    { id: 'scopes', kind: 'sort', title: 'LAN, WAN ou Internet ?', intro: 'LAN = dans le bâtiment. WAN = entre des sites de l’entreprise. Internet = le monde entier.', cats: SCOPES, items: v.places },
    {
      id: 'paths', kind: 'choose', title: 'Le trajet d’un message',
      intro: 'Par quels équipements passe le message, dans quel ordre ?',
      questions: [
        { q: 'Julie imprime sur l’imprimante de son étage. Par où passe le document ?', options: [
          { t: 'PC → switch → imprimante', ok: true, f: 'Oui : tout reste dans le bâtiment, la box n’est pas utilisée.' },
          { t: 'PC → switch → box → Internet → imprimante', f: 'Non : l’imprimante est dans le bâtiment, pas besoin de sortir sur Internet.' },
          { t: 'PC → imprimante, sans rien entre', f: 'Au bureau, chaque appareil est branché au switch : le message passe par lui.' }] },
        { q: 'Julie va sur google.fr. Par où passe sa demande ?', options: [
          { t: 'PC → switch → box → Internet', ok: true, f: 'Oui : pour sortir du bâtiment, on passe par la box.' },
          { t: 'PC → serveur de fichiers → Internet', f: 'Non : le serveur de fichiers garde les dossiers, il ne donne pas accès à Internet.' },
          { t: 'PC → borne Wi-Fi → Internet', f: 'Même en Wi-Fi, la borne est reliée au switch puis à la box : c’est la box qui sort.' }] },
        { q: 'Le switch tombe en panne. Que se passe-t-il ?', options: [
          { t: 'Plus aucun PC branché dessus ne communique, même entre eux', ok: true, f: 'Oui : tous leurs câbles arrivent au switch. S’il est arrêté, plus rien ne passe.' },
          { t: 'Seul Internet est coupé, le reste marche', f: 'Non : le switch relie TOUS les appareils du bureau, pas seulement la sortie.' },
          { t: 'Rien, le Wi-Fi prend le relais pour les PC fixes', f: 'Les PC fixes sont branchés par câble au switch : sans lui, ils sont coupés.' }] },
      ],
    },
  ]),
  objectives: exObjectives([
    { id: 'roles', goal: 'Range les appareils selon leur rôle.', solution: 'Switch = relie · Box = sort vers Internet · Borne = Wi-Fi · PC, imprimante, téléphone = utilisent · Serveurs = rendent un service.' },
    { id: 'scopes', goal: 'Classe : LAN, WAN ou Internet.', solution: 'Le bâtiment = LAN · entre deux sites de l’entreprise = WAN · un site public = Internet.' },
    { id: 'paths', goal: 'Trouve le trajet de chaque message.', solution: 'Dans le bâtiment : PC → switch → appareil. Vers Internet : PC → switch → box → Internet.' },
  ]),
  lesson: () => ['Le switch relie les appareils du bureau ; la box (routeur) fait sortir vers Internet ; la borne donne le Wi-Fi.', 'Les PC, imprimantes et téléphones utilisent le réseau ; les serveurs rendent un service à tous.', 'LAN = le bâtiment · WAN = entre les sites · Internet = le monde.'],
  flemme: () => 'Switch = relie les appareils du bâtiment · box = sortie vers Internet · LAN, WAN, Internet.',
});

// ========== 2. Les câbles et les prises ==========
const CABLES = [
  { t: 'Câble RJ45 Cat6 (8 fils, clip)', cat: 'net', why: 'La prise RJ45 est LA prise du réseau.' },
  { t: 'Fibre optique', cat: 'net', why: 'La fibre transporte des données avec de la lumière : c’est un câble réseau.' },
  { t: 'Cordon de brassage (court, RJ45)', cat: 'net', why: 'C’est un petit câble RJ45 qui relie le panneau de brassage au switch.' },
  { t: 'Câble HDMI', cat: 'other', why: 'Le HDMI relie un écran, il ne transporte pas le réseau.' },
  { t: 'Câble USB', cat: 'other', why: 'L’USB relie une souris, une clé… pas le réseau du bureau.' },
  { t: 'Prise RJ11 (petite, ancien téléphone)', cat: 'other', why: 'Le RJ11 est plus petit (4 fils) : c’était pour l’ancienne ligne téléphonique.' },
  { t: 'Câble d’alimentation', cat: 'other', why: 'Il apporte l’électricité, pas les données.' },
];
const reseauCables = lessonMission({
  id: 'reseau-z0-cables', n: 2, minutes: 10,
  title: 'Les câbles et les prises',
  words: ['rj45', 'brassage', 'fibre'],
  variant() {
    const ps = people(4), rows = ps.map((p, i) => ({ who: p.first, wall: `${pick(['A', 'B', 'C'])}${String(rint(1, 24)).padStart(2, '0')}`, panel: 0, sw: 0 }));
    const used = new Set();
    rows.forEach((r) => { do r.panel = rint(1, 12); while (used.has('p' + r.panel)); used.add('p' + r.panel); do r.sw = rint(1, 12); while (used.has('s' + r.sw)); used.add('s' + r.sw); });
    return { ticket: rint(1000, 1999), rows, target: pick(rows) };
  },
  ticket: lessonTicket('Les câbles : du PC jusqu’à la baie',
    'On va suivre un câble ! Tu verras qu’entre le PC et le switch, il y a plusieurs morceaux. Quand un PC n’a plus de réseau, il faut savoir où chercher. À la fin, je te donne le cahier de brassage et tu me trouves un port.',
    'Reconnaître les câbles réseau et suivre un câble jusqu’au switch.', 'Tu sais suivre un câble du PC jusqu’au switch.'),
  schema: (v) => cablingSchema({ wall: v.target.wall, panel: v.target.panel, swPort: v.target.sw }),
  kid: () => 'Entre un PC et le switch, il y a plusieurs morceaux de câble : le cordon du bureau, la prise murale, le câble dans le mur, le panneau de brassage, puis un petit cordon. Si un seul morceau est coupé ou débranché, le PC n’a plus de réseau. Le dépannage consiste à trouver lequel.',
  compare: () => [
    ['🔌', 'Le cordon (PC → prise)', 'Le câble visible du bureau. C’est le plus souvent lui le coupable : écrasé, tordu ou débranché.'],
    ['🧱', 'Le câble dans le mur', 'Relie la prise murale au local technique. On ne le change presque jamais.'],
    ['🗄️', 'Le panneau de brassage', 'Rangée de prises numérotées dans la baie. Chaque numéro correspond à une prise murale.'],
    ['🔀', 'Le cordon de brassage', 'Court câble entre le panneau et le switch. S’il manque, la prise murale est morte.'],
    ['📏', 'RJ45, Cat6, fibre', 'RJ45 = la forme de la prise. Cat5e et Cat6 = la qualité du câble, donc sa vitesse. Fibre = transport par la lumière, pour les longues distances.'],
  ],
  notes: (v) => [`Sur le schéma : la prise murale ${v.target.wall} arrive au port ${v.target.panel} du panneau, puis un cordon va au port ${v.target.sw} du switch.`, 'Un câble en cuivre (RJ45) ne doit pas dépasser 100 mètres. Plus loin : la fibre.'],
  sim: exSim((v) => [
    { id: 'which', kind: 'sort', title: 'Câble réseau ou pas ?', intro: 'Range chaque câble.', cats: [{ id: 'net', label: '🌐 Câble réseau (données)' }, { id: 'other', label: '🔌 Autre câble' }], items: take(CABLES, 6) },
    {
      id: 'facts', kind: 'choose', title: 'Ce qu’il faut savoir sur les câbles',
      questions: [
        { q: 'Combien de fils y a-t-il dans une prise RJ45 ?', options: [{ t: '8 fils (4 paires)', ok: true, f: 'Oui : 8 petits fils, rangés en 4 paires torsadées.' }, { t: '4 fils', f: 'Ça, c’est le RJ11 du vieux téléphone. Le RJ45 en a 8.' }, { t: '2 fils', f: 'Non, beaucoup plus : 8 fils.' }] },
        { q: 'Quelle longueur maximum pour un câble réseau en cuivre (RJ45) ?', options: [{ t: '100 mètres', ok: true, f: 'Oui : au-delà, le signal s’affaiblit. On passe alors à la fibre.' }, { t: '10 mètres', f: 'Non, bien plus : jusqu’à 100 mètres.' }, { t: '10 kilomètres', f: 'Ça, c’est la fibre ! Le cuivre s’arrête à 100 mètres.' }] },
        { q: 'Pour relier deux bâtiments à 400 mètres l’un de l’autre, on utilise…', options: [{ t: 'De la fibre optique', ok: true, f: 'Oui : la lumière va très loin, sans perdre de force.' }, { t: 'Un câble Cat6 très long', f: 'Non : le cuivre s’arrête à 100 mètres.' }, { t: 'Un câble USB', f: 'L’USB ne sert pas au réseau, et il fait quelques mètres seulement.' }] },
        { q: 'Un câble « Cat5e » va jusqu’à quelle vitesse ?', options: [{ t: '1 Gb/s (1 000 Mb/s)', ok: true, f: 'Oui. Le Cat6 va aussi à 1 Gb/s, et jusqu’à 10 Gb/s sur de courtes distances.' }, { t: '10 Mb/s', f: 'Non, c’est beaucoup plus : 1 Gb/s.' }, { t: '100 Gb/s', f: 'Non : 1 Gb/s. 100 Gb/s, c’est pour de la fibre dans les gros centres de données.' }] },
      ],
    },
    { id: 'chain', kind: 'order', title: 'Suis le câble', intro: 'Du PC jusqu’à Internet : dans quel ordre passe le message ?', labels: { top: 'Touche les étapes dans l’ordre, en partant du PC.' }, items: ['Le PC', 'Le cordon du bureau', 'La prise murale', 'Le câble dans le mur', 'Le panneau de brassage', 'Le cordon de brassage', 'Le switch', 'La box'] },
    {
      id: 'book', kind: 'ask', title: 'Le cahier de brassage',
      intro: 'Dans la baie, un cahier dit où va chaque prise murale. Retrouve la bonne ligne.',
      extra: () => h('table', { class: 'ex-table' }, h('tr', {}, ['Bureau de', 'Prise murale', 'Panneau', 'Switch'].map((t) => h('th', {}, t))), v.rows.map((r) => h('tr', {}, [r.who, r.wall, `port ${r.panel}`, `port ${r.sw}`].map((t) => h('td', {}, t))))),
      questions: [
        { q: `${v.target.who} n’a plus de réseau. Sur quel port du switch arrive sa prise (${v.target.wall}) ?`, a: (t) => +t.replace(/\D/g, '') === v.target.sw, sol: String(v.target.sw), ph: 'un numéro', why: (t) => (+t.replace(/\D/g, '') === v.target.panel ? 'Ça, c’est le port du panneau de brassage. La question demande le port du SWITCH (dernière colonne).' : `Cherche la ligne ${de(v.target.who)} dans le cahier, puis la colonne « Switch ».`), ok: 'C’est là qu’il faudra regarder la petite lumière du port.' },
        { q: `Et sur quel port du panneau de brassage arrive la prise ${v.target.wall} ?`, a: (t) => +t.replace(/\D/g, '') === v.target.panel, sol: String(v.target.panel), ph: 'un numéro', why: 'Même ligne, colonne « Panneau ».', ok: 'Tu sais suivre un câble de bout en bout.' },
      ],
    },
  ]),
  objectives: exObjectives([
    { id: 'which', goal: 'Reconnais les câbles réseau.', solution: 'Réseau : RJ45, fibre, cordon de brassage. Pas réseau : HDMI, USB, RJ11, alimentation.' },
    { id: 'facts', goal: 'Réponds aux 4 questions sur les câbles.', solution: 'RJ45 = 8 fils · cuivre = 100 m max · loin = fibre · Cat5e = 1 Gb/s.' },
    { id: 'chain', goal: 'Remets le trajet du câble dans l’ordre.', solution: 'PC → cordon → prise murale → câble dans le mur → panneau de brassage → cordon de brassage → switch → box.' },
    { id: 'book', goal: 'Trouve les ports dans le cahier de brassage.', solution: (v) => `Ligne ${v.target.who} : panneau ${v.target.panel}, switch ${v.target.sw}.` },
  ]),
  lesson: () => ['Câbles réseau : RJ45 (8 fils, 100 m maximum), cordon de brassage, fibre pour les longues distances.', 'Le chemin : PC → prise murale → mur → panneau de brassage → cordon → switch → box.', 'Le cahier de brassage dit où arrive chaque prise.'],
  flemme: () => 'PC → prise murale → panneau de brassage → switch → box. RJ45 = 8 fils, 100 m max.',
});

// ========== 3. Le modèle OSI et TCP/IP ==========
const LAYER_ITEMS = [
  { t: 'Le câble RJ45', cat: '1', why: 'Le câble, c’est le matériel : couche 1, Physique.' },
  { t: 'Les ondes du Wi-Fi', cat: '1', why: 'Les ondes transportent les signaux : couche 1, Physique.' },
  { t: 'L’adresse MAC', cat: '2', why: 'L’adresse MAC sert dans le réseau local : couche 2, Liaison.' },
  { t: 'Le switch', cat: '2', why: 'Le switch envoie les messages grâce aux adresses MAC : couche 2.' },
  { t: 'L’adresse IP', cat: '3', why: 'L’adresse IP permet d’aller d’un réseau à l’autre : couche 3, Réseau.' },
  { t: 'Le routeur', cat: '3', why: 'Le routeur choisit le chemin grâce aux adresses IP : couche 3.' },
  { t: 'Le port 443', cat: '4', why: 'Les ports (la porte d’entrée d’un service) sont dans la couche 4, Transport.' },
  { t: 'TCP et UDP', cat: '4', why: 'TCP et UDP transportent les données : couche 4, Transport.' },
  { t: 'Le site web (HTTP)', cat: '7', why: 'Ce que l’utilisateur utilise directement : couche 7, Application.' },
  { t: 'Le DNS (l’annuaire)', cat: '7', why: 'Le DNS est un service utilisé par les applications : couche 7.' },
];
const reseauOsi = lessonMission({
  id: 'reseau-z0-osi', n: 3, minutes: 12,
  title: 'Le modèle OSI et TCP/IP',
  words: ['osi', 'tcpip'],
  variant: () => ({ ticket: rint(1000, 1999), items: take(LAYER_ITEMS, 8) }),
  ticket: lessonTicket('Ranger les problèmes par étage',
    'Les techniciens rangent tout ce qui se passe sur le réseau en 7 couches : c’est le modèle OSI. Ça paraît scolaire, mais c’est super utile : quand ça ne marche pas, on vérifie couche par couche, en partant du bas.',
    'Les 7 couches OSI, les 4 couches TCP/IP, et à quoi ça sert pour dépanner.', 'Tu sais ranger un problème dans la bonne couche.'),
  schema: () => osiSchema(),
  kid: () => 'Pour qu’un message passe d’un PC à un autre, le travail est découpé en 7 couches. Chacune a son rôle, et ses pannes à elle.',
  compare: () => [
    ['1️⃣', 'Couche 1 · Physique', 'Câble, prise, Wi-Fi. Panne : câble débranché, voyant du switch éteint.'],
    ['2️⃣', 'Couche 2 · Liaison', 'Adresse MAC, switch, VLAN. Panne : port dans le mauvais VLAN.'],
    ['3️⃣', 'Couche 3 · Réseau', 'Adresse IP, routeur. Panne : le PC a une adresse en 169.254.'],
    ['4️⃣', 'Couche 4 · Transport', 'TCP/UDP et ports. Panne : le pare-feu bloque le port 443.'],
    ['🖥️', 'Couches 5-6-7', 'Le logiciel. Panne : le ping passe, mais Outlook ne se connecte pas.'],
    ['🧠', 'Pour s’en souvenir', 'De bas en haut : « Pour Le Réseau, Tout Se Passe Automatiquement ».'],
  ],
  notes: () => ['TCP/IP, c’est la même idée en 4 couches : Accès réseau (1+2), Internet (3), Transport (4), Application (5+6+7).', 'Pour dépanner, on part du bas : le câble, puis l’adresse, puis l’application.'],
  sim: exSim((v) => [
    { id: 'stack', kind: 'order', title: 'Les 7 couches, de bas en haut', intro: 'Astuce : « Pour Le Réseau, Tout Se Passe Automatiquement ».', labels: { top: 'Commence par la couche 1 (tout en bas).' }, items: ['Physique', 'Liaison', 'Réseau', 'Transport', 'Session', 'Présentation', 'Application'] },
    { id: 'where', kind: 'sort', title: 'Chaque chose à sa couche', cats: [{ id: '1', label: '1 · Physique' }, { id: '2', label: '2 · Liaison' }, { id: '3', label: '3 · Réseau' }, { id: '4', label: '4 · Transport' }, { id: '7', label: '7 · Application' }], items: v.items },
    {
      id: 'fix', kind: 'choose', title: 'Dépanner couche par couche',
      questions: [
        { q: 'Le câble du PC est débranché. Quelle couche est en panne ?', options: [{ t: 'Couche 1 · Physique', ok: true, f: 'Oui : le matériel, le câble.' }, { t: 'Couche 3 · Réseau', f: 'Non : sans câble, on n’arrive même pas jusqu’aux adresses. C’est tout en bas.' }, { t: 'Couche 7 · Application', f: 'Non : le problème est bien plus bas, dans le matériel.' }] },
        { q: 'Le PC a une mauvaise adresse IP. Quelle couche ?', options: [{ t: 'Couche 3 · Réseau', ok: true, f: 'Oui : l’adresse IP, c’est la couche 3.' }, { t: 'Couche 2 · Liaison', f: 'La couche 2, c’est l’adresse MAC. L’IP est à la couche 3.' }, { t: 'Couche 1 · Physique', f: 'Le câble marche ; c’est l’adresse qui est fausse : couche 3.' }] },
        { q: 'Tout marche, sauf un site web qui affiche « page introuvable ». Quelle couche ?', options: [{ t: 'Couche 7 · Application', ok: true, f: 'Oui : le réseau fonctionne, c’est l’application (le site) qui a un souci.' }, { t: 'Couche 1 · Physique', f: 'Si le câble était en panne, rien ne marcherait.' }, { t: 'Couche 4 · Transport', f: 'Le site répond : la connexion marche. Le souci est dans l’application.' }] },
        { q: 'Dans TCP/IP, la couche « Internet » correspond à quelle couche OSI ?', options: [{ t: 'La couche 3 · Réseau (l’adresse IP)', ok: true, f: 'Oui : « Internet » dans TCP/IP = la couche 3, celle de l’adresse IP.' }, { t: 'La couche 7 · Application', f: 'Piège ! « Internet » ici veut dire la couche des adresses IP, la 3.' }, { t: 'La couche 1 · Physique', f: 'Non : la couche 1 est dans « Accès réseau ».' }] },
        { q: 'Un utilisateur dit « Internet ne marche pas ». Que vérifies-tu en premier ?', options: [{ t: 'Le bas : le câble et l’icône réseau', ok: true, f: 'Oui : on part de la couche 1 et on remonte. C’est la méthode des techniciens.' }, { t: 'Le navigateur web', f: 'C’est tout en haut. On commence par le bas : le câble.' }, { t: 'On réinstalle Windows', f: 'Surtout pas ! On vérifie d’abord le plus simple : le câble.' }] },
      ],
    },
  ]),
  objectives: exObjectives([
    { id: 'stack', goal: 'Remets les 7 couches dans l’ordre.', solution: '1 Physique · 2 Liaison · 3 Réseau · 4 Transport · 5 Session · 6 Présentation · 7 Application.' },
    { id: 'where', goal: 'Range chaque élément dans sa couche.', solution: 'Câble, Wi-Fi = 1 · MAC, switch = 2 · IP, routeur = 3 · ports, TCP/UDP = 4 · site web, DNS = 7.' },
    { id: 'fix', goal: 'Trouve la couche de chaque panne.', solution: 'Câble = 1 · IP = 3 · site web = 7 · « Internet » de TCP/IP = 3 · on commence par le bas.' },
  ]),
  lesson: () => ['OSI : 7 couches. Physique, Liaison, Réseau, Transport, Session, Présentation, Application.', 'TCP/IP : 4 couches. Accès réseau (1-2), Internet (3), Transport (4), Application (5-7).', 'Pour dépanner : on part du bas (le câble) et on remonte.'],
  flemme: () => '« Pour Le Réseau, Tout Se Passe Automatiquement » : les 7 couches, et on dépanne de bas en haut.',
});

// ========== 4. Compter en binaire ==========
const bitsSvg = (n) => `<svg viewBox="0 0 360 120" role="img" aria-label="8 lampes : chaque lampe allumée vaut un nombre">${[128, 64, 32, 16, 8, 4, 2, 1].map((w, i) => {
  const on = !!(n & w), x = 22 + i * 43;
  return `<circle cx="${x}" cy="40" r="15" fill="${on ? '#ffd54a' : '#3b4550'}" stroke="${on ? '#e0a800' : '#29313a'}" stroke-width="2"/><text x="${x}" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="${on ? '#4a3800' : '#cfd6dc'}">${on ? 1 : 0}</text><text x="${x}" y="76" text-anchor="middle" font-size="12" fill="#5b6b78">${w}</text>`;
}).join('')}<text x="180" y="108" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2d3a">Lampes allumées : ${[128, 64, 32, 16, 8, 4, 2, 1].filter((w) => n & w).join(' + ')} = ${n}</text></svg>`;
const reseauBinaire = lessonMission({
  id: 'reseau-z0-binaire', n: 4, minutes: 12,
  title: 'Compter en binaire',
  words: ['binaire', 'octet'],
  variant: () => ({ ticket: rint(1000, 1999), ex: pick([10, 12, 160, 168]), easy: [rint(3, 15), rint(17, 60)], hard: [192, 168, pick([100, 172, 200, 224, 240, 254])] }),
  ticket: lessonTicket('Pourquoi 255 ?',
    'Tu as remarqué que dans une adresse IP, les nombres ne dépassent jamais 255 ? Et que le masque s’écrit 255.255.255.0 ou « /24 » ? Pour comprendre, il faut savoir compter comme un ordinateur : en binaire. Promis, c’est facile avec des lampes.',
    'Compter en binaire avec 8 lampes, et comprendre 255 et /24.', 'Tu sais lire et écrire un octet en binaire.'),
  schema: (v) => bitsSvg(v.ex),
  kid: () => 'Un ordinateur ne manipule que des 0 et des 1, comme une rangée de lampes éteintes ou allumées. Une adresse IP est en réalité écrite avec 32 de ces chiffres. Savoir les lire explique pourquoi un nombre d’IP ne dépasse jamais 255, et ce que veut dire « /24 ».',
  compare: () => [
    ['💡', 'Un bit', 'Un seul chiffre : 0 (éteint) ou 1 (allumé).'],
    ['🔢', 'Un octet', '8 bits. Chacun vaut le double du suivant : 128, 64, 32, 16, 8, 4, 2, 1.'],
    ['➕', 'Lire un octet', 'On additionne les valeurs des bits à 1. Tous à 1 : 128+64+32+16+8+4+2+1 = 255.'],
    ['🌐', 'Une adresse IP', '4 octets séparés par des points : 192.168.1.10, soit 32 bits.'],
  ],
  notes: (v) => [`Sur le dessin : ${v.ex} s’écrit avec les lampes ${[128, 64, 32, 16, 8, 4, 2, 1].filter((w) => v.ex & w).join(' et ')}.`, 'Pour écrire un nombre : on allume la plus grosse lampe qui « rentre », on enlève, et on recommence avec le reste.'],
  sim: exSim((v) => [
    { id: 'read', kind: 'binary', mode: 'num', title: 'Lire les lampes', intro: 'Additionne les nombres sous les lampes allumées.', values: v.easy },
    { id: 'write', kind: 'binary', mode: 'bits', title: 'Écrire un nombre', intro: 'Touche les lampes pour les allumer. Commence par la plus grosse qui rentre dans le nombre.', values: v.hard },
    {
      id: 'mask', kind: 'ask', title: 'Le lien avec les adresses IP',
      questions: [
        { q: 'Combien de lampes (bits) dans un octet ?', a: ['8'], ph: 'un nombre', why: 'Compte les lampes de la rangée.', ok: '8 bits = 1 octet.' },
        { q: 'Quel est le plus grand nombre qu’on peut écrire avec un octet ?', a: ['255'], ph: 'un nombre', why: 'Allume TOUTES les lampes et additionne : 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1.', ok: 'Voilà pourquoi une adresse IP ne dépasse jamais 255 !' },
        { q: 'Une adresse IP contient 4 octets. Combien de bits en tout ?', a: ['32'], ph: 'un nombre', why: '4 rangées de 8 lampes…', ok: '4 × 8 = 32 bits.' },
        { q: 'Le masque 255.255.255.0 : combien de lampes allumées en tout ?', a: ['24'], ph: 'un nombre', why: '255 = 8 lampes allumées. Il y a trois 255, et le 0 n’en allume aucune.', ok: 'C’est pour ça qu’on écrit aussi ce masque « /24 » !' },
      ],
    },
  ]),
  objectives: exObjectives([
    { id: 'read', goal: 'Lis les nombres écrits avec les lampes.', solution: 'Additionne les nombres écrits sous les lampes 💡.' },
    { id: 'write', goal: 'Écris 192, 168 et un autre nombre en lampes.', solution: '192 = 128 + 64 · 168 = 128 + 32 + 8 · (pour les autres : la plus grosse lampe qui rentre, puis le reste).' },
    { id: 'mask', goal: 'Fais le lien avec les adresses IP.', solution: '8 bits par octet · 255 maximum · 32 bits dans une IP · 255.255.255.0 = 24 bits à 1 = /24.' },
  ]),
  lesson: () => ['Un octet = 8 bits = 8 lampes qui valent 128, 64, 32, 16, 8, 4, 2, 1.', 'Le plus grand octet : 255 (tout allumé). Une adresse IP = 4 octets = 32 bits.', '255.255.255.0 = 24 bits à 1 : on l’écrit aussi /24.'],
  flemme: () => '128 64 32 16 8 4 2 1 : on additionne les bits à 1. 255 = tout à 1. 255.255.255.0 = /24.',
});

// ========== 5. Les trois adresses d'un PC (sur un vrai PC, depuis le bureau) ==========
const macOk = (want) => (t) => norm(t).replace(/[^0-9a-f]/g, '') === want.toLowerCase().replace(/[^0-9a-f]/g, '');
const reseauAdresses = mission({
  id: 'reseau-z0-adresses', island: 'reseau', zone: 0, n: 5, minutes: 10,
  title: 'Les trois adresses d’un PC',
  words: ['mac', 'ip', 'hostname', 'getmac', 'ipconfigall'],
  variant() {
    const o = office(), n = lanNet();
    return { ...o, ...n, ip: n.free(100, 199), user: people(1)[0] };
  },
  ticket: (v) => ({
    from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'La carte d’identité d’un PC',
    message: `Chaque PC a trois « adresses » : un nom, une adresse IP et une adresse MAC. Va sur le PC ${de(v.user.first)} (service ${v.service}) et trouve-moi les trois. Je ne te les donne pas : c’est toi qui les lis sur le PC !`,
    short: 'Trouver le nom, l’adresse IP et l’adresse MAC du PC.', solved: 'Tu sais lire la carte d’identité réseau d’un PC.',
  }),
  intro: () => '🧭 Tu pars du bureau du PC. Comprenons d’abord les trois adresses.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: st.found ? v.host : 'Ce PC', l1: st.found ? v.ip : 'IP ?', l2: st.found ? v.mac : 'MAC ?', state: st.found ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: '', state: 'neutral' } }),
  kid: () => 'Un PC est identifié de trois façons sur le réseau : un nom, une adresse IP et une adresse MAC. Selon l’outil, on te demandera l’un ou l’autre : le nom pour se connecter à distance, l’IP pour un ping, la MAC pour une réservation d’adresse.',
  compare: () => [
    ['🏷️', 'Le nom (hostname)', 'Facile à retenir : PC-COMPTA-04. On le lit avec la commande hostname.'],
    ['🌐', 'L’adresse IP', 'Dit où se trouve le PC sur le réseau. Elle change si on le branche sur un autre réseau. Commande : ipconfig.'],
    ['🔢', 'L’adresse MAC', 'Numéro donné en usine à la carte réseau : 6 paires de caractères (80-5E-C0-1A-2B-3C). Commande : getmac.'],
  ],
  paths: () => [PATHS.cmd, { goal: 'Lire la carte d’identité', clic: 'taper ipconfig /all (tout est dedans)', raccourci: 'taper hostname, puis getmac, puis ipconfig : une commande par adresse' }],
  notes: () => ['Dans ipconfig /all : « Nom de l’hôte » = le nom · « Adresse IPv4 » = l’IP · « Adresse physique » = la MAC.', 'Les commandes courtes : hostname (le nom), getmac (la MAC), ipconfig (l’IP).'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const pc = { host: v.host, user: v.user.login.split('.')[0], mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    const p = netPC({ S, pc, world: officeWorld(v), desk: {}, show: ['cmd'] });
    const ex = exercises(S, [{
      id: 'ids', kind: 'ask', title: '🪪 La fiche du PC', intro: 'Recopie ici ce que tu as trouvé sur le PC.',
      questions: [
        { q: 'Le nom de ce PC (hostname) :', a: [v.host], ph: 'PC-…', why: 'Dans ipconfig /all : la ligne « Nom de l’hôte ». Ou tape simplement hostname.', ok: 'C’est son prénom.' },
        { q: 'Son adresse IP :', a: [v.ip], ph: '…', why: (t) => (t.trim() === v.gw ? 'Ça, c’est la passerelle (la box). Cherche « Adresse IPv4 ».' : 'Dans ipconfig : la ligne « Adresse IPv4 » (sans « (préféré) »).'), ok: 'C’est son adresse postale.' },
        { q: 'Son adresse MAC :', a: macOk(v.mac), sol: v.mac, ph: 'XX-XX-XX-XX-XX-XX', why: 'Dans ipconfig /all : « Adresse physique » de la carte Ethernet. Ou tape getmac (la première ligne).', ok: 'C’est son numéro de carte d’identité.' },
      ],
    }]);
    return h('div', {}, p.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach(v.route === 'clic' ? 'Tape ipconfig /all : tout est dedans.' : 'Essaie les commandes courtes : hostname, puis getmac, puis ipconfig.');
    if (e.type === 'ipconfig' && e.all) S.coach('Cherche trois lignes : « Nom de l’hôte », « Adresse physique » (sous Carte Ethernet) et « Adresse IPv4 ». Puis remplis la fiche sous le PC.');
    if (e.type === 'getmac') S.coach('Deux lignes : la carte Ethernet (branchée) et la carte Wi-Fi (désactivée). Prends celle de la carte branchée : la première.');
    if (e.type === 'ex-wrong') S.coach('Relis la ligne dans l’invite de commandes : tu peux faire défiler la fenêtre.');
    if (e.type === 'ex-done') st.found = true;
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    { type: 'cmd', text: (v) => (v.route === 'clic' ? 'Affiche toute la carte d’identité réseau du PC.' : 'Affiche le nom, puis la MAC du PC (commandes courtes).'), solution: (v) => (v.route === 'clic' ? 'ipconfig /all' : 'getmac'), hints: ['ipconfig montre la configuration réseau.', (v) => (v.route === 'clic' ? 'Ajoute /all pour tout voir, même la MAC.' : 'hostname donne le nom ; getmac donne la MAC.')], done: (e, v) => (v.route === 'clic' ? e.type === 'ipconfig' && e.all : e.type === 'getmac' || (e.type === 'ipconfig' && e.all)) },
    { text: 'Remplis la fiche : nom, IP et MAC.', solution: (v) => `${v.host} · ${v.ip} · ${v.mac}`, hints: ['Le nom : « Nom de l’hôte ». L’IP : « Adresse IPv4 ».', 'La MAC : « Adresse physique », 6 paires de caractères.'], done: (e) => e.type === 'ex-done' && e.id === 'ids' },
  ],
  quizzes: [{
    after: 2,
    q: () => 'On remplace la carte réseau de ce PC par une neuve. Qu’est-ce qui change ?',
    options: () => [
      { t: 'L’adresse MAC', ok: true, f: 'Oui : la MAC est gravée dans la carte. Nouvelle carte = nouvelle MAC. Le nom ne change pas.' },
      { t: 'Le nom du PC', f: 'Non : le nom est réglé dans Windows. C’est la MAC, gravée dans la carte, qui change.' },
      { t: 'Rien du tout', f: 'La MAC est gravée dans la carte réseau : nouvelle carte, nouvelle MAC.' },
    ],
  }],
  lesson: (v) => ['hostname = le nom du PC · ipconfig = l’adresse IP · getmac = l’adresse MAC.', 'ipconfig /all donne les trois d’un coup : Nom de l’hôte, Adresse IPv4, Adresse physique.', `Ce PC : ${v.host} · ${v.ip} · ${v.mac}.`],
  flemme: () => 'Nom = hostname · IP = ipconfig · MAC = getmac. Tout d’un coup : ipconfig /all.',
});

// ========== 6. 👑 Boss : le premier jour du technicien ==========
const CASES = [
  { s: 'Karim : croix rouge sur l’icône réseau', q: 'Karim : « Mon PC portable a une croix rouge sur l’icône réseau depuis que j’ai déménagé de bureau. »', layer: '1', dev: 'Le câble / la prise', f: 'Une croix rouge = pas de lien physique. Couche 1 : le câble ou la prise.' },
  { s: 'Sophie : un seul site en erreur 500', q: 'Sophie : « Le site de la banque affiche « erreur 500 », mais tous les autres sites marchent. »', layer: '7', dev: 'Le site web lui-même', f: 'Le réseau marche (les autres sites aussi) : c’est l’application, couche 7.' },
  { s: 'Thomas : adresse 169.254…', q: 'Thomas : « Mon PC a l’adresse 169.254.12.4 et je n’ai pas Internet. »', layer: '3', dev: 'L’adresse IP (le DHCP)', f: '169.254 = le PC n’a pas reçu d’adresse IP. Couche 3.' },
  { s: 'Inès : tout l’étage coupé, un boîtier éteint', q: 'Inès : « Tout l’étage n’a plus de réseau. Dans la baie, un boîtier a toutes ses lumières éteintes. »', layer: '2', dev: 'Le switch', f: 'Tout un étage coupé, un boîtier éteint dans la baie : le switch (couche 2).' },
  { s: 'Lucas : mauvaise passerelle', q: 'Lucas : « J’ai mis une adresse fixe à mon PC, mais je me suis trompé de passerelle. Je ne sors plus sur Internet. »', layer: '3', dev: 'L’adresse IP / la passerelle', f: 'Adresse et passerelle = couche 3, Réseau.' },
  { s: 'Nadia : pas de Wi-Fi au fond', q: 'Nadia : « Le Wi-Fi ne capte pas du tout dans la salle du fond. »', layer: '1', dev: 'La borne Wi-Fi (les ondes)', f: 'Pas de signal = les ondes, couche 1, Physique.' },
  { s: 'Hugo : Outlook ne s’ouvre plus', q: 'Hugo : « Je n’arrive plus à ouvrir ma messagerie Outlook, mais Internet marche très bien. »', layer: '7', dev: 'L’application (Outlook)', f: 'Internet marche : le réseau va bien. C’est l’application, couche 7.' },
];
const reseauBoss0 = lessonMission({
  id: 'reseau-z0-boss', n: 9, boss: true, minutes: 12,
  title: 'Le premier jour du technicien',
  words: ['osi'],
  variant: () => ({ ticket: rint(1000, 1999), cases: take(CASES, 5), n1: pick([224, 240, 248, 252]), n2: rint(33, 127) }),
  intro: () => '👑 Le boss de la zone : tout ce que tu viens d’apprendre, mélangé. Moins d’aide : tu es prêt !',
  ticket: (v) => ({
    from: SAM, service: 'Support informatique', category: 'Formation › Réseau',
    subject: 'Ton premier vrai jour !',
    message: `Ce matin, ${v.cases.length} collègues ont appelé. Avant d’y aller, dis-moi pour chacun quelle couche est en cause et quel appareil tu vas regarder. Puis petit test de binaire, pour voir si tu as bien retenu.`,
    short: 'Pour 5 appels : la couche et l’appareil en cause. Puis du binaire.', solved: 'Tu ranges chaque problème dans la bonne couche.',
  }),
  schema: () => osiSchema(),
  kid: () => 'Classer une panne dans la bonne couche dit par où commencer à chercher. On remonte de bas en haut : d’abord le câble, puis le switch, puis l’adresse IP, puis le logiciel. Vérifier Outlook ne sert à rien si le câble est débranché.',
  compare: () => [
    ['1️⃣', 'Couche 1', 'Câble, prise, Wi-Fi. Signe : croix rouge, voyant éteint.'],
    ['2️⃣', 'Couche 2', 'Switch, adresse MAC, VLAN. Signe : câble bon, mais mauvais réseau.'],
    ['3️⃣', 'Couche 3', 'Adresse IP, passerelle, routeur. Signe : adresse en 169.254.'],
    ['7️⃣', 'Couche 7', 'Le logiciel : site web, messagerie. Signe : tout le reste marche.'],
  ],
  notes: () => ['Indice : si les autres choses marchent, le problème est haut (application). Si rien ne marche, il est bas (câble).'],
  start: () => 'Affronter le boss →',
  sim: exSim((v) => [
    { id: 'layers', kind: 'sort', title: 'Quelle couche ?', intro: 'Range chaque appel dans sa couche.', cats: [{ id: '1', label: '1 · Physique' }, { id: '2', label: '2 · Liaison' }, { id: '3', label: '3 · Réseau' }, { id: '7', label: '7 · Application' }], items: v.cases.map((c) => ({ t: c.s, cat: c.layer, why: c.f })) },
    { id: 'devs', kind: 'choose', title: 'Quel appareil regarder ?', questions: v.cases.map((c) => ({ q: c.q, options: shuffle([{ t: c.dev, ok: true, f: c.f }, ...take(CASES.filter((x) => x.layer !== c.layer), 2).map((x) => ({ t: x.dev, f: `Pas ici. ${c.f}` }))]) })) },
    { id: 'bin', kind: 'binary', mode: 'bits', title: 'Binaire express', values: [v.n1, v.n2] },
  ]),
  objectives: exObjectives([
    { id: 'layers', goal: 'Range les 5 appels par couche.', solution: (v) => v.cases.map((c) => `${c.s} → ${c.layer}`).join(' · ') },
    { id: 'devs', goal: 'Pour chaque appel, choisis l’appareil à regarder.', solution: (v) => v.cases.map((c) => `${c.s.split(' : ')[0]} → ${c.dev}`).join(' · ') },
    { id: 'bin', goal: 'Écris deux nombres en binaire.', solution: (v) => `${v.n1} = ${[128, 64, 32, 16, 8, 4, 2, 1].filter((w) => v.n1 & w).join(' + ')}.` },
  ]),
  lesson: () => ['Croix rouge, pas de Wi-Fi = couche 1 · switch éteint = couche 2.', 'Adresse 169.254, mauvaise passerelle = couche 3 · un seul site ou logiciel en panne = couche 7.', 'On commence toujours par le bas.'],
  flemme: () => 'Rien ne marche = en bas (câble). Une seule appli en panne = en haut (couche 7).',
});

export const RESEAU_Z0 = [reseauSert, reseauCables, reseauOsi, reseauBinaire, reseauAdresses, reseauBoss0];
