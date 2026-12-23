// Île Poste de travail · Zone 4 · Déployer un logiciel : à la main, winget et le Store, le MSI silencieux,
// déployer avec NinjaOne, désinstaller, et le boss « le service Commercial change de logiciel ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM } from './support-common.js';
import { h, flow, exObj, ptVariant, ptModel, ptDesk, newPC, baseApps, CATALOG, openNj, njCoach, openApp, winCoach, wayOk, PATH_NJ, PATH_APPS } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const tk = (v, subject, message, short, solved, from) => ({ from: from || SAM, service: from ? v.u.service : 'Équipe technique', host: v.u.host, category: 'Poste › Logiciels', subject, message, short, solved });
const W_PC = (v) => `Sur le PC de ${v.u.first} (${v.u.host})`;
const userPC = (v, o = {}) => newPC(v, { host: v.u.host, ...o });
const PATH_FX = { goal: 'Ouvrir la clé USB', clic: ['⊞ Démarrer', 'Système Windows', 'Explorateur de fichiers', 'CLE-TECH (D:)', 'Logiciels'], raccourci: ['⊞ Windows + R', 'D:\\Logiciels', 'OK'] };
const PATH_STORE = { goal: 'Installer une application', clic: ['🔍 la recherche de la barre des tâches', 'taper « Store »', 'Microsoft Store', 'Obtenir'], raccourci: ['⊞ Windows + R', 'cmd', 'winget search …', 'winget install --id …'] };
const PATH_DEPLOY = { goal: 'Déployer sur plusieurs PC', clic: ['NinjaOne', 'Appareils', 'Groupe : Commercial', '☑ tout cocher', 'Actions ▾', 'Installer une application'], raccourci: ['NinjaOne', 'recherche « PC-COM- »', '☑ tout cocher', 'Actions ▾', 'Installer une application'] };
// Vérifier ce qui est installé : Paramètres › Applications (clic) ou winget list (raccourci).
const listObj = (name) => ({
  text: (v) => (v.route === 'clic' ? `Vérifie : ${name} est dans Paramètres › Applications.` : `Vérifie : ${name} est dans winget list.`),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Applications.' : '⊞ Windows + R › cmd › winget list'),
  hints: [(v) => (v.route === 'clic' ? 'Paramètres, puis « Applications » à gauche.' : 'Dans l’invite de commandes : winget list')],
  done: (e, v, st) => st.inst && (v.route === 'clic' ? e.type === 'set-page' && e.page === 'apps' && wayOk(e.via, 'clic') : e.type === 'winget' && e.cmd === 'list'),
});
// Le service Commercial dans NinjaOne : 3 PC (un éteint dans le boss), avec un groupe.
function comModel(v, o = {}) {
  return ptModel(v, (m) => {
    m.devices = m.devices.filter((d) => !d.name.startsWith('PC-COM-'));
    const who = ['Nadia Roux', 'Hugo Lefèvre', 'Yanis Morel'];
    const ids = who.map((u, i) => { const id = `c${i + 1}`; m.devices.push({ id, name: `PC-COM-0${i + 1}`, org: 'ent', location: 'Siège', role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user: u, ip: v.free(100, 199), online: !(o.offline && i === 2), lastSeen: o.offline && i === 2 ? 'hier 18:02' : null, disks: [{ letter: 'C:', size: 237, free: 120 }], software: [...baseApps(), { name: 'Mozilla Firefox', ver: '133.0', publisher: 'Mozilla' }], patches: [], services: [], activities: [], alerts: [], policy: 'Postes - Standard', fields: { Service: 'Commercial' } }); return id; });
    m.groups = [{ name: 'Commercial', ids }, { name: 'Direction', ids: m.devices.filter((d) => /DIR/.test(d.name)).map((d) => d.id) }];
    m.appCatalog = CATALOG.map((c) => ({ ...c }));
  });
}
const all3 = (e) => ['c1', 'c2', 'c3'].every((i) => e.ids.includes(i)) && e.ids.length === 3;

// ========== 1. À la main ==========
const main = mission({
  id: 'poste-z4-main', island: 'poste', zone: 4, n: 1, minutes: 11,
  title: 'Installer à la main',
  words: ['msi'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Besoin de 7-Zip', `${v.u.first} reçoit des fichiers .7z de ses clients et ne peut pas les ouvrir. L’installateur validé est sur ta clé USB : D:\\Logiciels\\7z2409-x64.msi.`, 'Installer 7-Zip avec l’assistant, vérifier.', '7-Zip est installé.', v.u.full),
  intro: () => '🧭 Installer « à la main » : on double-clique l’installateur (.msi ou .exe), un ASSISTANT pose ses questions (Suivant, J’accepte, Installer, Terminer). Simple pour UN PC. On prend toujours l’installateur VALIDÉ par l’équipe, jamais un téléchargement au hasard.',
  schema: (v, st) => flow([['💾', 'D:\\Logiciels', ''], ['🧙', 'L’assistant', st.inst ? '✓' : ''], ['✅', 'Vérifier', '']], st.inst ? 2 : 0),
  kid: () => 'Installer à la main, c’est lancer l’installateur et suivre l’assistant. C’est adapté à un seul PC. On prend toujours le fichier validé par l’équipe. Un installateur trouvé au hasard sur Internet peut contenir un logiciel indésirable.',
  compare: () => [
    ['🖱️', 'L’assistant', 'Suivant, Suivant, Installer : on lit chaque écran, certaines cases ajoutent d’autres programmes.'],
    ['💾', 'L’installateur validé', 'Rangé dans le dossier partagé de l’équipe.'],
  ],
  paths: () => [PATH_FX, PATH_APPS],
  notes: () => ['Jamais d’installateur trouvé sur un site inconnu.', 'Paramètres › Applications liste ce qui est installé.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: userPC(v, { msi: { 'D:\\Logiciels\\7z2409-x64.msi': { name: '7-Zip', ver: '24.09', publisher: 'Igor Pavlov' } } }), apps: ['settings', 'explorer'] }).el; },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'explorer', PATH_FX, 'Ouvre le dossier « Système Windows ».')) return;
    if (e.type === 'fx-open' && /Logiciels$/.test(e.path)) S.coach('Touche deux fois « 7z2409-x64.msi ».');
    if (e.type === 'msi' && e.ok && e.name === '7-Zip') { st.inst = true; S.coach(`Installé ✓ Vérifie : ${v.route === 'clic' ? 'Paramètres › Applications' : 'winget list'}.`); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre la clé USB en cliquant : Explorateur de fichiers › CLE-TECH (D:) › Logiciels.' : 'Ouvre la clé USB avec ⊞ Windows + R › D:\\Logiciels.'), solution: (v) => PATH_FX[v.route].join(' › '), hints: [(v) => (v.route === 'clic' ? 'L’Explorateur est dans « Système Windows ».' : 'Dans « Exécuter », un chemin de dossier marche aussi.')], done: (e, v, st) => e.type === 'fx-open' && /Logiciels$/.test(e.path) && st.opened?.explorer },
    { text: 'Installe 7-Zip avec l’assistant.', solution: '7z2409-x64.msi (deux fois) › Suivant › J’accepte › Installer › Terminer.', hints: ['Touche deux fois le fichier .msi.'], done: (e) => e.type === 'msi' && e.ok && e.name === '7-Zip' },
    listObj('7-Zip'),
  ],
  lesson: () => ['Un PC : l’assistant (Suivant, J’accepte, Installer).', 'Toujours l’installateur validé.', 'Vérifier : Paramètres › Applications ou winget list.'],
  flemme: () => 'Double-clic, Suivant, Installer.',
});

// ========== 2. winget et le Store ==========
const winget = mission({
  id: 'poste-z4-winget', island: 'poste', zone: 4, n: 2, minutes: 12,
  title: 'Le magasin d’applications',
  words: ['winget'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Besoin de VLC', `${v.u.first} doit lire des vidéos de formation. Installe VLC, depuis le magasin d’applications de l’entreprise.`, 'Installer VLC par le Store ou winget.', 'VLC est installé.', v.u.full),
  intro: () => '🧭 Le MICROSOFT STORE (en cliquant) et WINGET (en ligne de commande) sont deux façons d’installer un logiciel : on cherche, on installe, sans courir après un installateur. winget search vlc › winget install --id VideoLAN.VLC › winget list.',
  schema: (v, st) => flow([['🔍', 'Chercher', st.s ? '✓' : ''], ['⬇️', 'Installer', st.inst ? '✓' : ''], ['📋', 'Vérifier', '']], st.inst ? 2 : st.s ? 1 : 0),
  kid: () => 'On peut installer un logiciel depuis le Microsoft Store, en cliquant, ou avec la commande winget. Les deux évitent de chercher un installateur sur le web. Avec winget, on donne l’identifiant exact du logiciel, car plusieurs peuvent avoir un nom proche.',
  compare: () => [
    ['🛍️', 'Microsoft Store', 'L’application Store, dans le menu Démarrer.'],
    ['⌨️', 'winget install --id', 'Installe le logiciel qui a exactement cet identifiant.'],
    ['📋', 'winget list', 'Affiche les logiciels installés.'],
  ],
  paths: () => [PATH_STORE],
  notes: () => ['L’ID exact (--id) évite d’installer un faux logiciel au nom proche.', 'winget upgrade --all met tout à jour.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: userPC(v), apps: ['settings', 'store'] }).el; },
  react(e, v, st, S) {
    if (v.route === 'clic' && e.type === 'sh-start') S.coach('Le Store se trouve avec la recherche 🔍 de la barre des tâches : tape « Store ».');
    if (v.route === 'raccourci' && e.type === 'app-open' && e.id === 'store') S.coach('Ça marche aussi ! Mais aujourd’hui on s’entraîne à winget, dans l’invite de commandes.');
    if (e.type === 'store-search' || (e.type === 'winget' && e.cmd === 'search')) { st.s = true; S.coach(e.type === 'winget' ? 'L’ID de VLC : VideoLAN.VLC. winget install --id VideoLAN.VLC' : 'Touche « Obtenir ».'); }
    if ((e.type === 'store-get' || (e.type === 'winget' && e.cmd === 'install' && e.ok)) && /VLC/.test(e.name)) { st.inst = true; S.coach(`Installé ✓${v.route === 'raccourci' ? ' Vérifie : winget list.' : ''}`); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre le Microsoft Store et cherche VLC.' : 'Dans l’invite de commandes, cherche VLC : winget search vlc.'), solution: (v) => (v.route === 'clic' ? '🔍 Recherche de la barre des tâches › « Store » › Microsoft Store › recherche « VLC ».' : '⊞ Windows + R › cmd › winget search vlc'), hints: [(v) => (v.route === 'clic' ? 'La recherche 🔍 de la barre des tâches : « Store ».' : 'winget search suivi du nom.')], done: (e, v) => (v.route === 'clic' ? e.type === 'store-search' && /vlc/i.test(e.q) : e.type === 'winget' && e.cmd === 'search' && /vlc/i.test(e.q)) },
    { text: 'Installe VLC.', solution: (v) => (v.route === 'clic' ? 'VLC media player › Obtenir.' : 'winget install --id VideoLAN.VLC'), hints: [(v) => (v.route === 'clic' ? 'Le bouton « Obtenir ».' : 'L’ID est dans la colonne « ID » du résultat.')], done: (e, v) => (v.route === 'clic' ? e.type === 'store-get' && /VLC/.test(e.name) : e.type === 'winget' && e.cmd === 'install' && e.ok && /VLC/.test(e.name)) },
    listObj('VLC'),
  ],
  lesson: () => ['Le Store en cliquant, winget en commande.', 'winget search › winget install --id › winget list.'],
  flemme: () => 'winget install --id VideoLAN.VLC',
});

// ========== 3. Le MSI silencieux ==========
const msi = mission({
  id: 'poste-z4-msi', island: 'poste', zone: 4, n: 3, minutes: 12,
  title: 'Installer sans poser de questions',
  words: ['msi', 'silencieux'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Lecteur PDF en silencieux', 'Avant de déployer le lecteur PDF sur tout le parc, teste l’installation SILENCIEUSE sur ce PC : D:\\Logiciels\\LecteurPDF-24.msi. Aucune fenêtre ne doit s’ouvrir.', 'Comprendre /i et /qn, installer en silence.', 'L’installation silencieuse marche : on peut la déployer.'),
  intro: () => '🧭 msiexec installe un .msi en ligne de commande. /i = installer, /qn = « quiet, no interface » : aucune fenêtre, aucune question. C’est la base du déploiement à distance : NinjaOne lance exactement ce genre de commande.',
  schema: (v, st) => flow([['⌨️', 'msiexec', ''], ['/i', 'installer', ''], ['🔕', '/qn', st.ok ? '✓' : '']], st.ok ? 2 : 0),
  kid: () => 'Un fichier MSI est un format d’installation de Windows. On peut l’installer sans aucune fenêtre avec l’option /qn. C’est indispensable à distance ou sur beaucoup de PC : une fenêtre qui attend un clic bloquerait tout.',
  compare: () => [
    ['🪟', 'Sans /qn', 'L’assistant s’affiche et attend un clic.'],
    ['🔕', '/qn', 'Installation sans fenêtre. Il faut une invite lancée en administrateur.'],
    ['🗑️', '/x', 'Désinstaller au lieu d’installer (/i).'],
  ],
  paths: () => [{ goal: 'Ouvrir l’invite de commandes', clic: ['⊞ Démarrer', 'Système Windows', 'Invite de commandes'], raccourci: ['⊞ Windows + R', 'cmd', 'OK'] }],
  notes: () => ['msiexec /i fichier.msi /qn', 'msiexec /x fichier.msi /qn pour désinstaller.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: userPC(v, { msi: { 'D:\\Logiciels\\LecteurPDF-24.msi': { name: 'Adobe Acrobat Reader', ver: '24.005.20320', publisher: 'Adobe' } } }) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '⌨️ Les options', questions: [{ q: 'L’option qui veut dire « installer » :', a: ['/i'], ph: '/…', why: '/i = install.' }, { q: 'L’option « sans aucune fenêtre » :', a: ['/qn', '/quiet'], ph: '/…', why: '/qn = quiet, no interface.' }, { q: 'L’option qui désinstalle :', a: ['/x'], ph: '/…', why: '/x = retirer.' }] }]));
  },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, 'cmd', { clic: ['⊞ Démarrer', 'Système Windows', 'Invite de commandes'], raccourci: ['⊞ Windows + R', 'cmd', 'OK'] }, 'Ouvre le dossier « Système Windows ».')) return;
    if (e.type === 'msi' && !e.ok && !e.wizard) S.coach('Fichier introuvable : vérifie le chemin, D:\\Logiciels\\LecteurPDF-24.msi');
    if (e.type === 'msi' && e.ok && e.quiet) { st.ok = true; S.coach('Rien ne s’est affiché, et pourtant c’est installé ✓ C’est ça, une installation silencieuse.'); }
  },
  objectives: [exObj('ask', 'Réponds : les trois options de msiexec.', '/i, /qn, /x.'), openApp('cmd', 'l’invite de commandes', { clic: ['⊞ Démarrer', 'Système Windows', 'Invite de commandes'], raccourci: ['⊞ Windows + R', 'cmd', 'OK'] }), { text: 'Installe le lecteur PDF en silence.', solution: 'msiexec /i D:\\Logiciels\\LecteurPDF-24.msi /qn', hints: ['msiexec, puis /i et le chemin, puis /qn.', 'msiexec /i D:\\Logiciels\\LecteurPDF-24.msi /qn'], done: (e) => e.type === 'msi' && e.ok && e.quiet }],
  lesson: () => ['msiexec /i … /qn : installer sans fenêtre.', '/x : désinstaller.', 'C’est ce que lancent les outils de déploiement.'],
  flemme: () => 'msiexec /i x.msi /qn',
});

// ========== 4. Déployer avec NinjaOne ==========
const deploy = mission({
  id: 'poste-z4-ninja', island: 'poste', zone: 4, n: 4, minutes: 13,
  title: 'Déployer sur tout un service',
  words: ['rmm', 'silencieux'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Zoom pour les commerciaux', 'Les trois commerciaux ont des rendez-vous clients sur Zoom dès demain. Installe Zoom Workplace sur tous les PC du service Commercial, en une seule fois, depuis NinjaOne.', 'Sélectionner les PC du service, installer l’application en une fois.', 'Zoom est sur les trois PC du Commercial.'),
  intro: () => '🧭 Avec NinjaOne, on installe sur PLUSIEURS PC d’un coup : on coche les appareils (filtre par groupe, ou recherche), puis « Actions ▾ › Installer une application ». L’agent de chaque PC lance l’installation silencieuse.',
  schema: (v, st) => flow([['☑', 'Cocher les PC', st.n ? `${st.n} cochés` : ''], ['⬇️', 'Installer', st.ok ? '✓' : ''], ['💻💻💻', '3 PC', '']], st.ok ? 2 : st.n ? 1 : 0),
  kid: () => 'Pour installer un logiciel sur tout un service, on sélectionne les PC dans NinjaOne et on lance une seule action. L’agent de chaque PC fait l’installation. Les PC éteints la recevront à leur prochaine connexion. On vérifie le résultat ensuite.',
  compare: () => [
    ['☑', 'Cocher', 'Sélectionner les PC du service.'],
    ['⬇️', 'Installer une application', 'Menu Actions.'],
    ['⚙️', 'L’agent', 'Il installe sur chaque PC, sans que la personne intervienne.'],
  ],
  paths: () => [PATH_DEPLOY],
  notes: () => ['Le filtre « Groupe » ou la recherche « PC-COM- » montrent les PC du service.', 'La case en haut de la colonne coche tout.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: newPC(v, { host: 'PC-TECH-01' }), model: comModel(v) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, v.route === 'clic' ? 'Menu « Appareils », puis le filtre « Groupe : Commercial ».' : 'Tape « PC-COM- » dans la recherche en haut (avec le tiret : sinon PC-COMPTA arrive aussi !).')) return;
    if (e.type === 'nj-check') { st.n = e.n; if (e.n === 3) S.coach('Trois cochés : « Actions ▾ › Installer une application ».'); }
    if (e.type === 'nj-app-install') { if (all3(e) && /Zoom/.test(e.name)) { st.ok = true; S.coach('Zoom installé sur les trois PC ✓'); } else S.coach(all3(e) ? `« ${e.name} » n’est pas Zoom.` : 'Il faut EXACTEMENT les trois PC du Commercial.'); }
  },
  objectives: [openNj('Sur ton PC : '), { text: 'Coche les trois PC du service Commercial.', solution: (v) => (v.route === 'clic' ? 'Appareils › Groupe : Commercial › case en haut (tout cocher).' : 'Recherche « PC-COM- » › case en haut (tout cocher).'), hints: [(v) => (v.route === 'clic' ? 'Le filtre « Groupe ».' : 'La recherche « PC-COM- ».'), 'La case en haut de la colonne coche toute la liste.'], done: (e, v, st) => e.type === 'nj-bulk-open' || (e.type === 'nj-check' && e.n === 3) }, { text: 'Installe Zoom Workplace sur les trois.', solution: 'Actions ▾ › Installer une application › Zoom Workplace › Installer.', hints: ['La barre bleue « 3 sélectionné(s) ».', 'Actions ▾ › Installer une application.'], done: (e) => e.type === 'nj-app-install' && all3(e) && /Zoom/.test(e.name) }],
  lesson: () => ['Cocher plusieurs PC (groupe ou recherche).', 'Actions ▾ › Installer une application.', 'L’agent installe en silence sur chacun.'],
  flemme: () => 'Cocher, Actions, Installer.',
});

// ========== 5. Désinstaller ==========
const desinst = mission({
  id: 'poste-z4-desinstaller', island: 'poste', zone: 4, n: 5, minutes: 11,
  title: 'Le logiciel de trop',
  words: ['winget'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Des pubs météo partout', 'Depuis que j’ai installé un « widget météo gratuit », j’ai des publicités qui s’ouvrent toutes les 10 minutes !', 'Trouver le logiciel indésirable et le désinstaller.', 'Plus de publicités.', v.u.full),
  intro: () => '🧭 Désinstaller : Paramètres › Applications › le logiciel › Désinstaller, ou winget uninstall "nom". On cherche l’intrus : un éditeur inconnu, un nom « gratuit », installé récemment.',
  schema: (v, st) => flow([['🔍', 'Trouver l’intrus', st.found ? '✓' : ''], ['🗑️', 'Désinstaller', st.ok ? '✓' : '']], st.ok ? 1 : 0),
  kid: () => 'Des publicités qui s’ouvrent toutes seules viennent souvent d’un petit logiciel gratuit installé récemment. On le repère dans la liste des applications, avec sa date et son éditeur. On le désinstalle, puis on lance une analyse antivirus.',
  compare: () => [
    ['🕵️', 'L’éditeur inconnu', 'Un nom jamais vu, installé le jour où les publicités ont commencé.'],
    ['🗑️', 'Désinstaller', 'Paramètres › Applications, ou winget uninstall.'],
  ],
  paths: () => [PATH_APPS],
  notes: () => ['winget uninstall "nom exact" (entre guillemets s’il y a des espaces).', 'Les utilisateurs standard ne peuvent pas installer ce genre de logiciel : un compte admin traînait ?'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: userPC(v, { apps: [...baseApps(), { name: 'Adobe Acrobat Reader', ver: '24.005.20320', publisher: 'Adobe' }, { name: 'MeteoPlus Widget', ver: '3.2.1', publisher: 'Éditeur inconnu' }, { name: '7-Zip', ver: '24.09', publisher: 'Igor Pavlov' }] }) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '🕵️ L’intrus', questions: [{ q: 'Le logiciel indésirable :', a: ['MeteoPlus Widget', 'MeteoPlus'], ph: 'son nom', why: 'Éditeur inconnu, et il parle de météo.' }] }]));
  },
  react(e, v, st, S) {
    if (e.type === 'ex-done') st.found = true;
    if (e.type === 'app-uninstall' || (e.type === 'winget' && e.cmd === 'uninstall' && e.ok)) { if (/Meteo/i.test(e.name)) { st.ok = true; S.coach('Désinstallé ✓ Plus de publicités.'); } else S.coach(`« ${e.name} » était utile ! On ne retire que l’intrus.`); }
    if (e.type === 'winget' && e.cmd === 'uninstall' && !e.ok) S.coach('Nom introuvable : mets le nom exact entre guillemets : winget uninstall "MeteoPlus Widget". (winget list pour le voir.)');
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Ouvre Paramètres › Applications.' : 'Liste les logiciels : winget list.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Applications.' : '⊞ Windows + R › cmd › winget list'), hints: [(v) => (v.route === 'clic' ? 'Paramètres › Applications.' : 'winget list')], done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'apps' && wayOk(e.via, 'clic') : e.type === 'winget' && e.cmd === 'list') },
    exObj('ask', 'Trouve l’intrus.', 'MeteoPlus Widget (éditeur inconnu).'),
    { text: 'Désinstalle-le.', solution: (v) => (v.route === 'clic' ? 'MeteoPlus Widget › Désinstaller.' : 'winget uninstall "MeteoPlus Widget"'), hints: [(v) => (v.route === 'clic' ? 'Touche la ligne, puis « Désinstaller ».' : 'winget uninstall "nom"')], done: (e, v) => (v.route === 'clic' ? e.type === 'app-uninstall' : e.type === 'winget' && e.cmd === 'uninstall' && e.ok) && /Meteo/i.test(e.name) },
  ],
  lesson: () => ['Paramètres › Applications › Désinstaller.', 'winget uninstall "nom exact".', 'L’intrus : éditeur inconnu, « gratuit », récent.'],
  flemme: () => 'winget uninstall "nom".',
});

// ========== 6. Boss : le Commercial change de navigateur ==========
const boss = mission({
  id: 'poste-z4-boss', island: 'poste', zone: 4, n: 6, minutes: 15, boss: true,
  title: 'Le Commercial change de navigateur',
  words: ['rmm', 'winget'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Firefox → Chrome au Commercial', 'Le nouveau logiciel de devis des commerciaux ne marche qu’avec Google Chrome. Sur tous les PC du service Commercial : installe Google Chrome, puis retire Mozilla Firefox. Un des PC est peut-être éteint : dis-moi lequel.', 'Installer Chrome et retirer Firefox sur les 3 PC, repérer le PC éteint.', 'Le Commercial est passé à Chrome (le PC éteint suivra à son retour).'),
  intro: () => '👑 D’abord installer le nouveau, ENSUITE retirer l’ancien : personne ne reste sans navigateur. Un PC hors ligne recevra l’ordre à son retour : NinjaOne le garde en attente.',
  schema: (v, st) => flow([['⬇️', 'Chrome', st.a ? '✓' : ''], ['🗑️', 'Firefox', st.b ? '✓' : ''], ['💤', 'PC éteint', st.c ? '✓' : '']], st.c ? 2 : st.b ? 1 : 0),
  kid: () => 'Pour changer de navigateur dans tout un service, on installe d’abord le nouveau, on vérifie, puis on retire l’ancien. Dans l’autre ordre, des personnes se retrouvent sans navigateur. Les PC éteints seront traités à leur retour.',
  compare: () => [
    ['⬇️', 'D’abord le nouveau', 'Installer et vérifier.'],
    ['🗑️', 'Ensuite l’ancien', 'Désinstaller seulement après.'],
    ['💤', 'Le PC éteint', 'L’action attend qu’il soit en ligne.'],
  ],
  paths: () => [PATH_DEPLOY],
  notes: () => ['Actions ▾ › Installer / Désinstaller une application.', 'Un PC hors ligne : l’action attend son retour.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return wrap(ptDesk({ S, v, pc: newPC(v, { host: 'PC-TECH-01' }), model: comModel(v, { offline: true }) }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '💤 Le PC éteint', questions: [{ q: 'Le PC du Commercial qui est hors ligne :', a: ['PC-COM-03'], ph: 'PC-COM-…', why: 'Statut « Hors ligne » dans la liste.' }] }])); },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Les PC du Commercial : filtre « Groupe » ou recherche « PC-COM- ».')) return;
    if (e.type === 'nj-app-install' && /Chrome/.test(e.name) && all3(e)) { st.a = true; S.coach(`Chrome : ${e.n} installé(s), 1 en attente (hors ligne). Maintenant, retire Firefox.`); }
    if (e.type === 'nj-app-uninstall' && /Firefox/.test(e.name)) { if (!st.a) S.coach('Attention : tu as retiré Firefox AVANT d’installer Chrome. Les commerciaux se retrouvent sans navigateur !'); if (all3(e)) { st.b = true; S.coach('Firefox retiré ✓'); } }
    if (e.type === 'ex-done') st.c = true;
  },
  objectives: [
    { text: 'Installe Google Chrome sur les trois PC du Commercial.', solution: 'Appareils › PC-COM (3 cochés) › Actions ▾ › Installer une application › Google Chrome.', hints: ['Coche les trois PC du Commercial.', 'Actions ▾ › Installer une application.'], done: (e) => e.type === 'nj-app-install' && /Chrome/.test(e.name) && all3(e) },
    { text: 'Puis désinstalle Mozilla Firefox sur les trois.', solution: 'Les 3 cochés › Actions ▾ › Désinstaller une application › Mozilla Firefox.', hints: ['Actions ▾ › Désinstaller une application.'], done: (e, v, st) => st.a && e.type === 'nj-app-uninstall' && /Firefox/.test(e.name) && all3(e) },
    exObj('ask', 'Note le PC éteint.', 'PC-COM-03'),
  ],
  lesson: () => ['D’abord installer le nouveau, ensuite retirer l’ancien.', 'Actions ▾ sur plusieurs PC cochés.', 'Hors ligne : l’ordre attend son retour.'],
  flemme: () => 'Installer, puis désinstaller.',
});

export const POSTE_Z4 = [main, winget, msi, deploy, desinst, boss];
