// Île Imprimantes · Zone 1 · L'imprimante sur le réseau : trouver son adresse, sa page web, (n°3 : l'adresse fixe,
// mission existante), la réservation DHCP dans UniFi, la porte 9100, et le boss « l'imprimante fantôme ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { unifi } from '../sim/unifi.js';
import { PATHS } from './common.js';
import { ufBase } from './reseau-z2-mac.js';
import { h, plVariant, plDevices, plDesk, pcPrinter, openPrinters, openPs, openCmd, ewsObj, loginObj, plCoach, testOk, dname, flow, exObj, PATH_EWS } from './imprimantes-common.js';

const W = 'Ton PC de technicien, et l’appareil';
const sim2 = (v, S, o, ex) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), ...o }); S.st.desk = d; return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const UF_P = { goal: 'Ouvrir la console UniFi', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori « ★ UniFi Network »'], raccourci: ['⊞ Windows + R', 'taper https:// + l’adresse de la passerelle', 'OK'] };

// ========== 1. Où est son adresse ? ==========
const adresse = mission({
  id: 'imprimantes-z1-adresse', island: 'imprimantes', zone: 1, n: 1, minutes: 9,
  title: 'Où habite l’imprimante ?',
  words: ['ip', 'ping'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'm2540' }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Question', subject: 'Adresse de l’imprimante ?', message: `Le prestataire demande l’adresse IP de notre imprimante ${dname(v.devs.office)}. Tu peux la trouver ?`, short: 'Lire l’adresse sur l’appareil (page d’état), puis ping depuis le PC.', solved: 'L’adresse est trouvée et vérifiée.' }),
  intro: () => '🧭 Une imprimante réseau a sa propre ADRESSE IP. Pour la trouver : l’écran de l’appareil (État), ou la PAGE D’ÉTAT qu’il imprime. Puis on vérifie depuis un PC : ping + l’adresse.',
  schema: (v, st) => flow([['🖨️', 'L’appareil', 'son écran'], ['📄', 'Page d’état', 'l’adresse IP'], ['💻', 'ping', st.ping ? 'répond ✓' : '?']], st.ping ? 2 : st.page ? 1 : 0),
  kid: () => 'Pour dépanner une imprimante réseau, il faut son adresse IP. On la lit sur son écran ou sur la page d’état qu’elle imprime. Un ping dit ensuite si elle est joignable depuis le PC.',
  compare: () => [
    ['🔢', 'Adresse IP', 'L’adresse de l’imprimante sur le réseau, comme 192.168.1.20.'],
    ['📣', 'ping', 'Pas de réponse : imprimante éteinte, câble débranché ou mauvaise adresse.'],
  ],
  paths: () => [PATHS.cmd],
  notes: () => ['Écran de l’appareil › État / Annul. tâche › Imprimer la page d’état.', 'Puis : ping + l’adresse.'],
  start: () => 'Aller à l’imprimante →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { panels: ['office'] }, [{ id: 'ask', kind: 'ask', title: '🏠 L’adresse', questions: [{ q: 'L’adresse IP de l’imprimante :', a: [v.devs.office.ip], ph: 'x.x.x.x', why: 'Sur la page d’état (ou l’écran État).' }] }]); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'machine' && e.m === 'office' && !st.page) S.coach('Touche « État / Annul. tâche », puis « Imprimer la page d’état ».');
    if (e.type === 'kp-statuspage') { st.page = true; S.coach('La page d’état sort : l’adresse IP est dessus (et sur l’écran). Note-la, puis retourne sur ton PC.'); }
    if (e.type === 'ping') { if (e.ok && e.ip === v.devs.office.ip) { st.ping = true; S.coach('Elle répond ✓ L’adresse est la bonne.'); } else if (!e.ok) S.coach('Pas de réponse : relis l’adresse.'); }
  },
  objectives: [
    { text: 'Sur l’appareil, imprime la page d’état.', solution: 'Onglet de l’imprimante › État / Annul. tâche › Imprimer la page d’état.', hints: ['L’onglet « 🖨️ L’imprimante » en haut.', 'La tuile 📊 « État / Annul. tâche ».'], done: (e) => e.type === 'kp-statuspage' },
    exObj('ask', 'Note son adresse IP.', (v) => v.devs.office.ip), openCmd(),
    { text: 'Vérifie qu’elle répond : ping + son adresse.', solution: (v) => `ping ${v.devs.office.ip}`, hints: ['Dans l’invite de commandes.', 'ping, un espace, l’adresse.'], done: (e, v) => e.type === 'ping' && e.ok && e.ip === v.devs.office.ip },
  ],
  lesson: () => ['L’adresse est sur l’écran et sur la page d’état.', 'ping + adresse : elle répond ?'],
  flemme: () => 'Page d’état, puis ping.',
});

// ========== 2. Sa page web ==========
const pageweb = mission({
  id: 'imprimantes-z1-pageweb', island: 'imprimantes', zone: 1, n: 2, minutes: 10,
  title: 'La page web de l’imprimante',
  words: ['ews'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145' }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Inventaire', subject: 'Numéro de série et compteur', message: `Le loueur demande le numéro de série et le compteur noir et blanc de la ${dname(v.devs.office)} (${v.devs.office.ip}). Pas besoin de te déplacer : sa page web.`, short: 'Ouvrir la page web, se connecter, lire le numéro de série et le compteur.', solved: 'Le loueur a ses chiffres.' }),
  intro: () => '🧭 Chaque imprimante réseau a une PAGE WEB intégrée (Command Center chez Kyocera, EWS chez HP) : on tape son adresse IP dans le navigateur. On y lit l’état et les compteurs ; pour régler, on se connecte en administrateur.',
  schema: () => flow([['🌐', 'Edge', 'http://IP'], ['🔐', 'Admin', 'étiquette'], ['📊', 'Compteurs', 'n° de série']], 2),
  kid: () => 'Une imprimante réseau contient un petit site web. En tapant son adresse IP dans le navigateur, on voit son état, ses toners et ses réglages sans se déplacer. Il faut changer le mot de passe d’usine, sinon n’importe qui sur le réseau peut la dérégler.',
  compare: () => [
    ['🌐', 'Page web', 'http://adresse-IP. Toners, compteurs, réseau, scan.'],
    ['🔐', 'Mot de passe admin', 'Celui d’usine est connu de tous : on le change et on l’enregistre dans le gestionnaire de mots de passe.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Les identifiants d’usine sont sur l’étiquette : à changer dans la vraie vie !'],
  start: () => 'Aller au bureau →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, { panels: ['office'] }, [{ id: 'ask', kind: 'ask', title: '📊 Pour le loueur', questions: [
      { q: 'Numéro de série :', a: [v.devs.office.serial], ph: 'VCF…', why: 'Page web › Accueil › N° de série.' }, { q: 'Compteur noir et blanc :', a: [String(v.devs.office.counters.bw)], ph: 'nombre', why: 'Page web › Accueil › Compteurs.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'office') S.coach('La page web ✓ L’accueil montre le numéro de série et les compteurs. Touche aussi une rubrique (Réseau) : elle demande de se connecter.');
    if (e.type === 'kx-login' && e.ok) S.coach('Connecté en administrateur ✓ Dans la vraie vie, on change ce mot de passe d’usine !');
  },
  objectives: [ewsObj('office', 'la page web de l’imprimante'), loginObj(), exObj('ask', 'Note le numéro de série et le compteur.', (v) => `${v.devs.office.serial} · ${v.devs.office.counters.bw}`)],
  quizzes: [{ after: 2, q: () => 'Le mot de passe admin est encore celui d’usine (sur l’étiquette). Que fais-tu ?', options: () => [{ t: 'Je le change et je le range dans le gestionnaire de mots de passe (documentation)', ok: true, f: 'Oui : sinon n’importe qui peut changer l’adresse ou détourner les scans.' }, { t: 'Rien, c’est pratique', f: 'Dangereux : n’importe qui sur le réseau peut tout régler.' }] }],
  lesson: () => ['http://adresse-IP : la page web de l’imprimante.', 'Connexion admin pour régler ; mot de passe d’usine à changer.'],
  flemme: () => 'http://IP › Accueil.',
});

// ========== 4. Fixe ou réservée ? (UniFi) ==========
const reserve = mission({
  id: 'imprimantes-z1-reserve', island: 'imprimantes', zone: 1, n: 4, minutes: 11,
  title: 'Une adresse réservée dans UniFi',
  words: ['reservation', 'dhcp', 'unifi'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { copier: 'ta2553' }, { copier: { mode: 'dhcp' } }); return v; },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Réseau', subject: 'Copieur en DHCP', message: `Le nouveau copieur ${dname(v.devs.copier)} est en DHCP (${v.devs.copier.ip}). Ici, on ne touche pas au copieur : on lui réserve son adresse dans la console UniFi.`, short: 'Fixe ou réservée ? Puis réserver son adresse actuelle dans UniFi.', solved: 'Le copieur garde toujours la même adresse.' }),
  intro: () => '🧭 Deux façons de garder une adresse : la taper DANS l’appareil (adresse fixe), ou la RÉSERVER dans le DHCP (la box UniFi donne toujours la même adresse à cette MAC). La réservation : tout est noté au même endroit, et pas de conflit.',
  schema: () => flow([['🏷️', 'MAC du copieur', 'son étiquette'], ['📒', 'UniFi', 'Fixed IP'], ['🔁', 'Toujours', 'la même adresse']], 2),
  kid: () => 'Il y a deux façons de garder la même adresse. Soit on la règle sur l’imprimante, soit la passerelle réserve toujours la même à son adresse MAC (le numéro de sa carte réseau). La réservation se gère depuis un seul endroit, sans toucher à l’imprimante.',
  compare: () => [
    ['📌', 'Réservation DHCP', 'Dans UniFi, fiche de l’appareil : Fixed IP. L’imprimante reste en automatique.'],
    ['✍️', 'Adresse fixe', 'Réglée dans l’imprimante. À refaire si on la remplace ou si on la remet à zéro.'],
  ],
  paths: () => [UF_P],
  notes: () => ['UniFi › Client Devices › le copieur (sa MAC) › Fixed IP Address ✓ › Apply Changes.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const d = v.devs.copier;
    const clients = [
      { name: d.host, mac: d.mac, vendor: 'Kyocera', kind: 'printer', port: 12, ip: d.ip },
      { name: 'NPI' + d.serial.slice(-4), mac: '3C-D9-2B-11-22-33', vendor: 'Hewlett Packard', kind: 'printer', port: 14, ip: v.ips[3], fixed: v.ips[3] },
      { name: v.host, mac: v.mac, vendor: 'Dell Inc.', kind: 'pc', port: 3, ip: v.free(100, 199) },
    ].map((c) => ({ sw: 'Switch Étage 1', ...c }));
    const model = ufBase(v, clients);
    const uf = unifi({ S, model, start: 'dashboard' });
    return sim2(v, S, { panels: ['copier'], sites: [{ id: 'unifi', title: 'UniFi Network', url: `https://${v.gw}`, el: uf.el, match: (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '') === v.gw }], favorites: [{ label: 'UniFi Network', url: `https://${v.gw}` }] }, [
      { id: 'ch', kind: 'choose', title: '🍽️ Fixe ou réservée ?', questions: [
        { q: 'Pourquoi réserver dans le DHCP plutôt que taper l’adresse dans le copieur ?', options: [{ t: 'Tout est noté au même endroit, et le DHCP ne la donnera jamais à un autre', ok: true, f: 'Oui.' }, { t: 'Le copieur imprime plus vite', f: 'Non : la vitesse ne change pas.' }] },
        { q: 'La réservation se fait avec…', options: [{ t: 'L’adresse MAC du copieur', ok: true, f: 'Oui : la MAC, c’est son nom unique (sur l’étiquette).' }, { t: 'Son numéro de série', f: 'Non : le DHCP ne connaît que la MAC.' }] }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'unifi') S.coach('Console UniFi ✓ Va dans « Client Devices » (Clients). Le copieur : la MAC de son étiquette (onglet du copieur).');
    if (e.type === 'uf-client-save') {
      const me = e.mac?.replace(/[:-]/g, '').toLowerCase() === v.devs.copier.mac.replace(/[:-]/g, '').toLowerCase();
      if (!me) S.coach('Ce n’est pas le copieur : compare la MAC avec son étiquette.');
      else if (!e.fixed) S.coach('« Fixed IP Address » n’est pas coché.');
      else if (e.fixed !== v.devs.copier.ip) S.coach(`Garde son adresse actuelle (${v.devs.copier.ip}) : tout le monde l’utilise déjà.`);
      else S.coach('Réservé ✓ Le copieur aura toujours cette adresse.');
    }
  },
  objectives: [exObj('ch', 'Réponds : fixe ou réservée ?', 'Réservation = tout au même endroit, par la MAC.'),
    { text: (v) => (v.route === 'clic' ? 'Ouvre la console UniFi (Edge › favori).' : 'Ouvre la console UniFi avec ⊞ Windows + R.'), solution: (v) => (v.route === 'clic' ? 'Edge › favori ★ UniFi Network.' : `⊞ Windows + R › https://${v.gw}`), hints: ['La console est à l’adresse de la passerelle.', (v) => `https://${v.gw}`], done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'unifi' && (v.route === 'clic' ? e.via === 'fav' : e.via === 'run') },
    { text: 'Réserve au copieur son adresse actuelle.', solution: (v) => `Client Devices › ${v.devs.copier.host} (MAC ${v.devs.copier.mac}) › Fixed IP Address ✓ ${v.devs.copier.ip} › Apply Changes.`, hints: ['Client Devices : la ligne avec la MAC du copieur.', 'Coche « Fixed IP Address », garde l’adresse, puis Apply Changes.'], done: (e, v) => e.type === 'uf-client-save' && e.ok && e.fixed === v.devs.copier.ip && e.mac?.replace(/[:-]/g, '').toLowerCase() === v.devs.copier.mac.replace(/[:-]/g, '').toLowerCase() }],
  lesson: () => ['Réservation DHCP : la box donne toujours la même adresse à cette MAC.', 'Tout est noté au même endroit, pas de conflit.'],
  flemme: () => 'UniFi › Client › Fixed IP.',
});

// ========== 5. La porte 9100 ==========
const ports = mission({
  id: 'imprimantes-z1-ports', island: 'imprimantes', zone: 1, n: 5, minutes: 11,
  title: 'La porte 9100',
  words: ['port', 'porttcp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145' }, { office: { proto: { raw: false, lpd: true, ipp: true, ipps: true, wsd: true, snmp: true, smb: true, smtp: true } } }); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Hors connexion', message: `La ${dname(v.devs.office)} (${v.devs.office.ip}) répond au ping, mais Windows la dit « Hors connexion » et rien ne sort. Un prestataire a « sécurisé » ses réglages hier.`, short: 'Tester la porte 9100, la rouvrir dans la page web, retester, imprimer.', solved: 'La porte 9100 est rouverte, ça imprime.' }),
  intro: () => '🧭 L’adresse IP désigne l’imprimante ; le PORT désigne le service à joindre dessus. Windows imprime par le port 9100 (RAW). Si elle est fermée, le ping marche… mais rien ne sort. Test : Test-NetConnection adresse -Port 9100.',
  schema: (v, st) => flow([['🏢', 'ping', 'l’imprimante répond'], ['🚪', 'Port 9100', st.open ? 'ouverte' : 'fermée ?'], ['🖨️', 'Impression', st.out ? '✓' : '']], st.out ? 2 : 1, st.open ? -1 : 1),
  kid: () => 'L’adresse IP désigne l’imprimante. Le port désigne le service à joindre dessus. Windows envoie en général les documents sur le port 9100. Si ce port est bloqué, le ping répond mais rien ne s’imprime.',
  compare: () => [
    ['🔢', 'Adresse IP', 'Se teste avec ping.'],
    ['🔌', 'Port 9100 (RAW)', 'Se teste avec Test-NetConnection. TcpTestSucceeded : False = fermé ou bloqué.'],
  ],
  paths: () => [PATHS.ps],
  notes: () => ['Test-NetConnection 192.168.x.x -Port 9100 → TcpTestSucceeded : True / False.', 'Page web › Protocoles › RAW (port 9100).'],
  start: () => 'Aller au bureau →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return sim2(v, S, { printers: [pcPrinter(v.devs.office, { default: true })] }); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { ps: 'Windows PowerShell' })) return;
    if (e.type === 'tnc') {
      if (e.port == 9100 && !e.ok) { st.closed = true; S.coach('TcpTestSucceeded : False → la porte 9100 est fermée. Ouvre la page web de l’imprimante, rubrique Protocoles.'); }
      if (e.port == 9100 && e.ok && st.raw) { st.open = true; S.coach('True ✓ La porte est ouverte. Imprime une page de test.'); }
    }
    if (e.type === 'kx-proto') { if (e.proto?.raw) { st.raw = true; S.coach('RAW (9100) activé ✓ Retourne dans PowerShell et refais le test.'); } else S.coach('Il faut cocher RAW (port 9100).'); }
    if (e.type === 'pl-printed' && e.kind === 'ok') st.out = true;
  },
  objectives: [openPs(),
    { text: 'Teste la porte 9100 de l’imprimante.', solution: (v) => `Test-NetConnection ${v.devs.office.ip} -Port 9100`, hints: ['Test-NetConnection, l’adresse, puis -Port 9100.', (v) => `Test-NetConnection ${v.devs.office.ip} -Port 9100`], done: (e, v) => e.type === 'tnc' && e.port == 9100 && !e.ok },
    ewsObj('office', 'la page web de l’imprimante'),
    { text: 'Rouvre la porte : active RAW (port 9100).', solution: 'Page web › connexion Admin › Protocoles › RAW ✓ › Envoyer.', hints: ['La rubrique « Protocoles ».', 'Coche RAW (port 9100), puis enregistre.'], done: (e) => e.type === 'kx-proto' && e.proto?.raw },
    { text: 'Refais le test : il doit dire True.', solution: (v) => `Test-NetConnection ${v.devs.office.ip} -Port 9100 → True`, hints: ['Retourne dans PowerShell (flèche du haut).', 'TcpTestSucceeded : True.'], done: (e, v, st) => e.type === 'tnc' && e.port == 9100 && e.ok && st.raw },
    testOk('l’imprimante')],
  lesson: () => ['IP = l’appareil ; port = le service.', 'Windows imprime par la porte 9100 (RAW).', 'Test-NetConnection IP -Port 9100.'],
  flemme: () => 'Test-NetConnection -Port 9100.',
});

// ========== 6. 👑 L'imprimante fantôme ==========
const boss = mission({
  id: 'imprimantes-z1-boss', island: 'imprimantes', zone: 1, n: 6, minutes: 14, boss: true,
  title: 'L’imprimante fantôme',
  words: ['dhcp', 'ipfixe', 'porttcp'],
  variant: () => { const v = plVariant(); v.devs = plDevices(v, { office: 'm2540', hp: 'm404' }, { office: { mode: 'dhcp' } }); v.old = v.devs.office.ip; v.devs.office.ip = v.free(120, 199); return v; },
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Plus personne n’imprime', message: `Depuis la coupure de courant de ce matin, plus personne n’imprime sur la ${dname(v.devs.office)}. Windows dit « Hors connexion ». Pourtant, elle est allumée et affiche « Prête » !`, short: 'Retrouver sa nouvelle adresse, lui remettre son adresse fixe, tester.', solved: 'L’imprimante a retrouvé son adresse : tout le service imprime.' }),
  intro: () => '🧭 L’imprimante était en DHCP. Après la coupure, la box lui a donné UNE AUTRE adresse. Les PC envoient toujours à l’ancienne : personne ne répond. Réparer : trouver la nouvelle adresse, puis lui remettre l’ancienne en FIXE (Manuelle).',
  schema: (v, st) => flow([['💻', 'Les PC', `→ ${v.old}`], ['❓', 'Personne', st.fixed ? 'elle est revenue' : 'à cette adresse'], ['🖨️', 'L’imprimante', st.fixed ? v.old : '→ ailleurs']], st.fixed ? 2 : 1, st.fixed ? -1 : 1),
  kid: () => 'L’imprimante est allumée, mais son adresse a changé après une coupure. Les PC envoient toujours les documents à l’ancienne. On lit la nouvelle adresse sur son écran, puis on lui redonne l’ancienne en fixe : aucun PC à modifier.',
  compare: () => [
    ['🔢', 'L’adresse a changé', 'L’écran de l’imprimante donne l’adresse actuelle.'],
    ['📌', 'Adresse fixe', 'Page web › Réseau › Manuelle : elle ne changera plus.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Écran de l’imprimante › État : sa nouvelle adresse.', 'Page web › Réseau › Manuelle : remettre l’ancienne adresse (celle des PC).'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const p = pcPrinter(v.devs.office, { default: true, port: { name: v.old, type: 'tcp', host: v.old, proto: 'raw', num: 9100, snmp: true } });
    return sim2(v, S, { printers: [p, pcPrinter(v.devs.hp)], panels: ['office'] }, [{ id: 'ask', kind: 'ask', title: '🔎 L’enquête', questions: [
      { q: 'L’adresse où les PC envoient (Ports) :', a: [v.old], ph: 'x.x.x.x', why: 'Propriétés de l’imprimante › Ports.' }, { q: 'L’adresse actuelle de l’imprimante (son écran) :', a: [v.devs.office.ip], ph: 'x.x.x.x', why: 'Écran › État / Annul. tâche.' }] }]);
  },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S, { printers: '« Périphériques et imprimantes »' })) return;
    if (e.type === 'ex-done' && e.id === 'ask') S.coach('Les deux adresses sont différentes : elle a « déménagé ». Ouvre sa page web à sa NOUVELLE adresse.');
    if (e.type === 'web-go' && e.ok && e.site === 'office') S.coach(`Page web ✓ Connecte-toi (étiquette), Réseau : « Manuelle », et remets ${v.old} (l’adresse que tous les PC utilisent).`);
    if (e.type === 'kx-lost') { st.fixed = e.ip === v.old; S.coach(st.fixed ? `Elle est revenue à ${v.old} ✓ La page web ne répond plus à l’ancienne adresse : normal. Imprime une page de test depuis ton PC.` : `Elle est maintenant à ${e.ip}… mais les PC envoient à ${v.old}. Remets ${v.old}.`); }
  },
  objectives: [openPrinters(), exObj('ask', 'Compare : l’adresse des PC, l’adresse de l’imprimante.', (v) => `${v.old} · ${v.devs.office.ip}`), ewsObj('office', 'sa page web (nouvelle adresse)'),
    { text: 'Remets-lui son ancienne adresse, en Manuelle (fixe).', solution: (v) => `Page web › Réseau › Manuelle › ${v.old}, masque ${v.mask}, passerelle ${v.gw} › Envoyer.`, hints: ['Connexion : l’étiquette. Puis la rubrique Réseau.', (v) => `Manuelle, adresse ${v.old}, masque ${v.mask}, passerelle ${v.gw}.`], done: (e, v) => e.type === 'kx-net' && e.ok && e.cfg.mode === 'manual' && e.cfg.ip === v.old },
    testOk('l’imprimante réparée', (e) => e.printer.dev === 'office')],
  lesson: () => ['Une imprimante en DHCP peut changer d’adresse : les PC la perdent.', 'Une imprimante = une adresse fixe (ou réservée).'],
  flemme: () => 'Nouvelle adresse sur l’écran › page web › Manuelle › ancienne adresse.',
});

export const IMPR_Z1 = [adresse, pageweb, reserve, ports, boss];
