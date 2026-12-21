// Île Imprimantes · Zone 2 · « Ajouter l'imprimante sur le serveur d'impression »
// On lit le modèle et l'adresse sur l'imprimante, on ouvre « Gestion de l'impression » sur SRV-PRINT01
// (Gestionnaire de serveur › Outils, ou ⊞ + R printmanagement.msc), on ajoute l'imprimante par son adresse IP
// avec le pilote du bon modèle, on la nomme selon la règle de l'entreprise, on la partage, puis page de test.
import { mission } from '../engine.js';
import { printSchema } from '../schema.js';
import { printerPanel, printServer } from '../sim/printing.js';
import { PRINTERS, serial } from './imprimantes-ip.js';
import { people, lanNet, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SVCS = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Commercial', 'COM'], ['Logistique', 'LOG'], ['Accueil', 'ACCUEIL']];
const FLOORS = [['RDC', 'au rez-de-chaussée'], ['1', 'au 1er étage'], ['2', 'au 2e étage'], ['3', 'au 3e étage']];
export const RUN = 'En cours d’exécution';
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Le serveur d'impression : imprimantes déjà installées (elles montrent la règle de nommage) + services Windows.
export function printModel(v, { printers = [], spooler = RUN } = {}) {
  const sp = { name: 'Spouleur d’impression', desc: 'Met les travaux d’impression en file d’attente et les envoie aux imprimantes.', state: spooler, start: 'Automatique' };
  const services = [
    { name: 'Client DHCP', desc: 'Obtient une adresse IP pour cet ordinateur.', state: RUN, start: 'Automatique' },
    { name: 'Client DNS', desc: 'Retrouve les adresses à partir des noms.', state: RUN, start: 'Automatique' },
    { name: 'Journal d’événements Windows', desc: 'Enregistre ce qui se passe sur le serveur.', state: RUN, start: 'Automatique' },
    { name: 'Pare-feu Windows Defender', desc: 'Protège le serveur des connexions non autorisées.', state: RUN, start: 'Automatique' },
    { name: 'Serveur', desc: 'Permet de partager des fichiers et des imprimantes sur le réseau.', state: RUN, start: 'Automatique' },
    sp,
    { name: 'Windows Update', desc: 'Installe les mises à jour de Windows.', state: '', start: 'Manuel' },
  ];
  const all = [...v.others, ...printers];
  return {
    server: 'SRV-PRINT01',
    printers: all,
    drivers: [...new Set([...v.others.map((p) => p.driver), 'Microsoft Print To PDF'])],
    spooler: sp, services,
    reach: (ip) => (ip === v.pip ? { model: v.p.model } : all.find((p) => p.ip === ip) ? { model: '?' } : null),
  };
}
// Variante commune aux zones 2 et 4 : l'imprimante du service + deux imprimantes déjà installées.
export function printVariant() {
  const [boss, u] = people(2), n = lanNet();
  const [svcName, code] = pick(SVCS), [floor, floorTxt] = pick(FLOORS);
  const p = pick(PRINTERS);
  const otherSvcs = shuffle(SVCS.filter((s) => s[1] !== code)).slice(0, 2);
  const otherP = PRINTERS.filter((x) => x !== p);
  const [a, b] = shuffle([20, 21, 22, 23, 24, 25, 26, 27, 28, 29]);
  const others = otherSvcs.map(([sn, sc], i) => {
    const name = `IMP-${sc}-${pick(FLOORS)[0]}`;
    return { name, share: name, shared: true, driver: otherP[i].driver, port: `${n.net}.${[a, b][i]}`, ip: `${n.net}.${[a, b][i]}`, location: sn, queue: [] };
  });
  let pipLast; do pipLast = rint(20, 29); while (pipLast === a || pipLast === b);
  return { boss, u, ...n, svcName, code, floor, floorTxt, p, serial: serial(), pip: `${n.net}.${pipLast}`, others, name: `IMP-${code}-${floor}`, ticket: rint(1200, 4800) };
}
export const printerOf = (v) => ({ brand: v.p.brand, model: v.p.model, serial: v.serial, ip: v.pip, mask: v.mask, gw: v.gw, dns: v.dc, mode: 'manual', host: `${v.p.host}${v.serial.slice(-6)}`, pages: rint(3000, 40000) });

export default mission({
  id: 'imprimantes-z2-serveur',
  island: 'imprimantes', zone: 4, n: 1, minutes: 10,
  title: 'L’imprimante sur le serveur',
  words: ['serveurimp', 'printmgmt', 'pilote', 'partage'],

  variant: () => printVariant(),
  ticket: (v) => ({
    from: v.boss.full, service: v.svcName, category: 'Impression › Nouvelle imprimante',
    subject: 'Nouvelle imprimante à installer',
    message: [`Bonjour, on vient de recevoir une nouvelle imprimante ${v.p.brand} pour le service ${v.svcName}, ${v.floorTxt}. Elle est branchée et a déjà son adresse fixe. Tu peux l’installer sur le serveur d’impression comme les autres ? Merci !`, fiche(v)],
    short: 'Ajoute l’imprimante sur SRV-PRINT01, avec le bon pilote et le nom selon la règle, partagée.',
    solved: 'L’imprimante est installée et partagée sur le serveur : les PC vont pouvoir s’y connecter.',
  }),
  intro: () => '🧭 Deux choses à regarder : l’imprimante (son petit écran) et le serveur SRV-PRINT01. Sur le serveur, tu pars du bureau.',
  schema: (v, st) => printSchema({
    pcs: [{ name: `PC ${v.code}`, l1: st.good ? 'pourra imprimer' : 'attend…', l2: '', state: st.good ? 'ok' : 'neutral' }],
    server: { name: 'SRV-PRINT01', l1: st.good ? st.good.name : 'imprimante ?', l2: st.good ? 'partagée ✓' : 'pas encore ajoutée', state: st.good ? 'ok' : 'bad' },
    printer: { name: `${v.p.brand} ${v.p.model}`, l1: st.seenIp ? v.pip : '? (lis son écran)', l2: 'adresse fixe', state: 'ok', lcd: 'Prêt' },
    cables: { pc: st.good ? 'ok' : 'off', srv: st.good ? 'ok' : 'off' }, flow: !!st.tested,
  }),
  kid: () => 'Au lieu d’installer l’imprimante sur chaque PC, on l’installe UNE fois sur un serveur. Les PC envoient leurs documents au serveur, qui les passe à l’imprimante.',
  compare: () => [
    ['🏤', 'Le serveur d’impression', 'Le bureau de poste du quartier : tout le monde y dépose ses lettres, et c’est lui qui les apporte au bon endroit.'],
    ['🗣️', 'Le pilote', 'Le traducteur : il transforme ton document dans la langue exacte que parle CE modèle d’imprimante. Mauvais traducteur = charabia sur la feuille.'],
    ['🏷️', 'Le nom de l’imprimante', 'Le nom sur la boîte aux lettres : avec une règle commune (IMP-service-étage), tout le monde sait de quelle imprimante on parle.'],
    ['🤝', 'Partager l’imprimante', 'Ouvrir la porte du bureau de poste au public : sans partage, personne d’autre que le serveur ne peut l’utiliser.'],
    ['📄', 'La page de test', 'Sonner une fois pour vérifier que la sonnette marche avant de dire « c’est réparé ».'],
  ],
  paths: () => [
    { goal: 'Lire le modèle et l’adresse de l’imprimante', clic: ['son panneau', '☰ Menu', 'Infos réseau / Infos imprimante', 'OK'], raccourci: 'pas de raccourci : on lit son écran' },
    PATHS.pm,
  ],
  notes: () => [
    'Le serveur d’impression s’appelle SRV-PRINT01. Les autres imprimantes de l’entreprise y sont déjà : regarde comment elles sont nommées, c’est la règle.',
    'Le pilote doit correspondre EXACTEMENT au modèle de l’imprimante (lis-le sur son écran). S’il n’est pas encore sur le serveur, on l’installe.',
    'Une imprimante sur un serveur ne sert à rien si elle n’est pas partagée.',
  ],
  start: () => 'Aller voir l’imprimante →',
  where: (v) => `Service ${v.svcName} · l’imprimante, puis le serveur SRV-PRINT01`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const printer = printerOf(v);
    const panel = printerPanel({ S, printer });
    const model = printModel(v);
    st.model = model;
    const srv = printServer({ S, model });
    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, panel.el, srv.el);
    function showMachine(m) {
      panel.el.hidden = m !== 'prn'; srv.el.hidden = m !== 'srv';
      tabsBar.replaceChildren(
        h('button', { class: m === 'prn' ? 'on' : '', onclick: () => showMachine('prn') }, '🖨️ L’imprimante'),
        h('button', { class: m === 'srv' ? 'on' : '', onclick: () => showMachine('srv') }, '🖥️ Serveur SRV-PRINT01'));
      S.emit('machine', { m });
    }
    showMachine('prn');
    return wrap;
  },
  react(e, v, st, S) {
    if (e.type === 'pp-see' && e.key === 'ip' && !st.seenIp) { st.seenIp = true; S.coach(st.seenModel ? 'Tu as le modèle et l’adresse ✓ Passe sur « 🖥️ Serveur SRV-PRINT01 » (en haut).' : 'Voilà son adresse ✓ Il te faut aussi son modèle exact : ☰ Menu › Infos imprimante.'); }
    if (e.type === 'pp-see' && e.key === 'model' && !st.seenModel) { st.seenModel = true; S.coach(st.seenIp ? 'Tu as le modèle et l’adresse ✓ Passe sur « 🖥️ Serveur SRV-PRINT01 » (en haut).' : 'Voilà son modèle exact ✓ Il te faut aussi son adresse : ☰ Menu › Infos réseau.'); }
    if (e.type === 'machine' && e.m === 'srv' && !(st.seenIp && st.seenModel)) S.coach('Avant d’aller sur le serveur, note le modèle et l’adresse de l’imprimante (sur son petit écran).');
    if (deskCoach(e, v, st, S, { pm: '« Gestion de l’impression »' })) return;
    if (e.type === 'app-open' && e.id === 'pm' && viaOk(e.via, v.route) && !st.added) S.coach('Voici la console. Regarde d’abord les imprimantes déjà installées : leur nom te donne la règle. Puis touche encore « Imprimantes » (à gauche) › Ajouter une imprimante…');
    if (e.type === 'pm-wizard') {
      const t = {
        0: 'On ajoute une imprimante réseau par son adresse : choisis le 2ᵉ choix (adresse IP ou nom d’hôte).',
        1: 'Tape l’adresse IP que tu as lue sur l’écran de l’imprimante.',
        2: 'Le pilote : il doit être celui du modèle EXACT de l’imprimante. Est-il déjà dans la liste « existant » ? Sinon : « Installer un nouveau pilote » › fabricant › modèle.',
        3: 'Le nom : suis la même règle que les imprimantes déjà installées. Le nom du partage : le même. Coche bien « Partager ».',
      }[e.page];
      if (t && !st.good) S.coach(t);
    }
    if (e.type === 'pm-search-fail') S.coach('La recherche automatique échoue souvent en entreprise. Passe par l’adresse IP (2ᵉ choix).');
    if (e.type === 'pm-ip-bad') S.coach(`Personne ne répond à ${e.ip}. Relis l’adresse sur l’écran de l’imprimante (☰ Menu › Infos réseau).`);
    if (['pm-printer-added', 'pm-renamed', 'pm-share-saved', 'pm-deleted'].includes(e.type)) {
      const mine = st.model.printers.filter((p) => p.ip === v.pip);
      st.added = mine.find((p) => p.driver === v.p.driver) || null;
      st.good = mine.find((p) => p.driver === v.p.driver && same(p.name, v.name) && p.shared && same(p.share, v.name)) || null;
      if (e.type === 'pm-deleted') S.coach('Imprimante supprimée. Tu peux la rajouter proprement : touche encore « Imprimantes » › Ajouter une imprimante…');
      else if (e.printer.ip !== v.pip) { const o = v.others.find((p) => p.ip === e.printer.ip); S.coach(`Attention : ${e.printer.ip}, c’est l’adresse de ${o ? o.name : 'une autre imprimante'}, déjà installée ! Supprime celle-ci (son menu › Supprimer) et utilise l’adresse lue sur la nouvelle imprimante.`); }
      else if (e.printer.driver !== v.p.driver) S.coach(e.printer.driver === 'Generic / Text Only'
        ? 'Le pilote « Generic / Text Only » n’imprime que du texte brut : ni images, ni mise en page. Supprime-la (son menu › Supprimer) et refais-la avec le pilote de son modèle.'
        : `Ce pilote est fait pour un autre modèle : l’imprimante sortirait du charabia. Le modèle lu sur l’écran, c’est ${v.p.model}. Supprime-la (son menu › Supprimer) et recommence avec le bon pilote.`);
      else if (!same(e.printer.name, v.name)) S.coach('Le nom ne suit pas la règle de l’entreprise. Regarde le nom des autres imprimantes : IMP-…-… Touche ton imprimante, puis encore : « Renommer ».');
      else if (!e.printer.shared) S.coach('Elle n’est pas partagée : les PC ne pourront pas s’en servir. Son menu › « Gérer le partage… ».');
      else if (!same(e.printer.share, v.name)) S.coach('Le nom du partage doit être le même que le nom de l’imprimante (c’est plus simple pour tout le monde). Son menu › « Gérer le partage… ».');
      else if (e.type !== 'pm-deleted') S.coach('Tout est bon ✓ Il reste à vérifier qu’elle imprime : son menu › « Imprimer une page de test ».');
    }
    if (e.type === 'pm-test' && e.printer !== st.good) S.coach(st.good ? 'Ce n’est pas la nouvelle imprimante.' : 'Avant la page de test, termine l’installation (bon pilote, bon nom, partagée).');
    if (e.type === 'q-printed' && e.doc.test && e.printer === st.good) { st.tested = true; S.coach('📄 La page de test est sortie de l’imprimante ✓ Elle est prête pour tout le service.'); }
  },
  objectives: [
    {
      text: 'Lis le modèle exact et l’adresse de l’imprimante sur son écran.',
      solution: '🖨️ ☰ Menu › Infos réseau › OK (adresse), puis ↩ › ▼ › Infos imprimante › OK (modèle).',
      hints: ['L’imprimante a un petit écran : touche « ☰ Menu ».', 'Deux menus à lire : « Infos réseau » (l’adresse) et « Infos imprimante » (le modèle).'],
      done: (e, v, st) => e.type === 'pp-see' && st.seenIp && st.seenModel,
    },
    { ...openObj('pm', '« Gestion de l’impression »', PATHS.pm), text: (v) => (v.route === 'clic' ? 'Sur le serveur : ouvre « Gestion de l’impression » en cliquant (Gestionnaire de serveur › Outils).' : 'Sur le serveur : ouvre « Gestion de l’impression » avec ⊞ Windows + R.') },
    {
      text: 'Ajoute l’imprimante par son adresse IP, avec le pilote de son modèle.',
      solution: (v) => `Imprimantes › menu › Ajouter une imprimante… › adresse IP : ${v.pip} › Installer un nouveau pilote › ${v.p.brand} › ${v.p.driver}.`,
      hints: ['Dans l’arbre : SRV-PRINT01 › Imprimantes. Touche « Imprimantes » deux fois : « Ajouter une imprimante… ».', (v) => `Le pilote doit porter le nom du modèle ${v.p.model}. Il n’est pas encore sur le serveur : « Installer un nouveau pilote ».`],
      done: (e, v, st) => e.type.startsWith('pm-') && !!st.added,
    },
    {
      text: 'Nomme-la selon la règle de l’entreprise, et partage-la (même nom).',
      solution: (v) => `Nom : ${v.name} · Partager · nom du partage : ${v.name}.`,
      hints: ['Regarde le nom des imprimantes déjà installées : IMP-<code du service>-<étage>.', (v) => `Le code du service ${v.svcName} est sur la fiche (${v.code}). L’étage : ${v.floorTxt} (RDC pour le rez-de-chaussée).`],
      done: (e, v, st) => e.type.startsWith('pm-') && !!st.good,
    },
    {
      text: 'Imprime une page de test.',
      solution: 'Touche l’imprimante, puis encore › « Imprimer une page de test ».',
      hints: ['Le menu de l’imprimante s’ouvre quand tu la touches une 2ᵉ fois.', '« Imprimer une page de test ».'],
      done: (e, v, st) => e.type === 'q-printed' && st.tested,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi choisir le pilote du modèle EXACT ?',
      options: () => [
        { t: 'Parce que chaque modèle parle sa propre « langue » : un mauvais pilote donne du charabia ou des options manquantes', ok: true, f: 'Oui ! Le pilote traduit le document pour CE modèle : recto-verso, bacs, couleurs…' },
        { t: 'Parce que le pilote donne l’adresse IP à l’imprimante', f: 'Non : l’adresse, c’est le réseau. Le pilote, c’est le « traducteur ».' },
        { t: 'Ça ne change rien, tous les pilotes marchent', f: 'Malheureusement non : avec le mauvais pilote, on imprime des pages de symboles bizarres.' },
      ],
    },
    {
      after: 3,
      q: () => 'Pourquoi installer l’imprimante sur un serveur plutôt que sur chaque PC ?',
      options: () => [
        { t: 'On l’installe une seule fois, et on gère tout au même endroit (pilote, file d’attente, droits)', ok: true, f: 'Exactement. Et on pourra la donner à tout un service d’un coup avec une GPO (zone suivante !).' },
        { t: 'Parce que ça imprime plus vite', f: 'Pas vraiment : l’intérêt, c’est de tout gérer au même endroit.' },
        { t: 'Parce que les PC ne savent pas imprimer', f: 'Ils savent, mais installer et mettre à jour chaque PC un par un, c’est long.' },
      ],
    },
  ],
  lesson: (v) => [
    'Le modèle et l’adresse se lisent sur l’écran de l’imprimante.',
    'Gestion de l’impression : Gestionnaire de serveur › Outils, ou ⊞ Windows + R › printmanagement.msc.',
    `Imprimantes › Ajouter une imprimante… › adresse IP › pilote du modèle exact › nom selon la règle (${v.name}) › partager.`,
    'Toujours finir par une page de test.',
  ],
  flemme: (v) => `Écran de l’imprimante › printmanagement.msc › Ajouter une imprimante (${v.pip}, pilote ${v.p.model}) › ${v.name} partagée › page de test.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Service', v.svcName], ['Code du service', v.code], ['Emplacement', v.floorTxt], ['Serveur d’impression', 'SRV-PRINT01']].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Adresse et modèle'), h('code', {}, '? (sur son écran)')),
    h('div', { class: 'q' }, h('span', {}, 'Pilote'), h('code', {}, '? (celui du modèle)')),
    h('div', { class: 'q' }, h('span', {}, 'Nom'), h('code', {}, '? (même règle que les autres)')));
}
