// Île Imprimantes · Zone 7 · Scanner : vers un dossier (SMB), par e-mail (SMTP), lire les codes d'erreur,
// le vieux SMBv1, le mot de passe changé, et le boss « le scan par e-mail ne marche plus ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, plVariant, plDevices, plDesk, ewsObj, plCoach, flow, exObj, pick, rint, PATH_EWS } from './imprimantes-common.js';

const W = 'Ton PC, et le copieur de l’étage';
const FS = 'SRV-FICHIERS';
const MAILHOST = 'smtp.entreprise.fr';
const pw = () => `${pick(['Scan', 'Copie', 'Papier', 'Toner'])}-${rint(1000, 9999)}!`;
const ERR = { 1101: 'Serveur introuvable (nom ou adresse)', 1102: 'Nom d’utilisateur ou mot de passe refusé', 1103: 'Pas le droit d’écrire dans le dossier', 1105: 'Protocole désactivé sur le copieur', 2101: 'Connexion refusée (port, sécurité, version SMB)' };

// Le monde du scan : le serveur de fichiers (partage Scans, compte svc-scan) et la messagerie (boîte scanner@).
function scanWorld(v, o = {}) {
  return (w) => {
    w.smb = { servers: { [FS]: { ip: v.free(5, 9), smb1: false, shares: { Scans: { write: ['svc-scan'] } } } }, accounts: { 'svc-scan': { pass: v.smbPass } } };
    w.smtp = { host: MAILHOST, port: 587, sec: 'starttls', boxes: { 'scanner@entreprise.fr': { pass: v.mailPass } } };
    o.world?.(w);
  };
}
const sim2 = (v, S, o = {}, ex) => {
  const d = plDesk({ S, v, devs: structuredClone(v.devs), panels: ['copier'], world: scanWorld(v, o) });
  S.st.dev = d.world.devices.find((x) => x.id === 'copier');
  return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el;
};
const variant = (pre, post) => () => {
  const v = plVariant(5); v.smbPass = pw(); v.mailPass = pw(); v.me = { name: v.u.full, mail: `${v.u.login}@entreprise.fr` };
  v.devs = plDevices(v, { copier: 'ta2553' }, { copier: pre ? pre(v) : {} });
  return post ? post(v) : v;
};
const navObj = (page, label) => ({ text: `Va dans « ${label} ».`, solution: `Page web › ${label}.`, hints: ['Les rubriques sont dans la barre bleue de la page web.', 'Connexion : identifiants d’usine (étiquette).'], done: (e) => e.type === 'kx-page' && e.page === page });
const sendObj = (kind, text) => ({ text, solution: 'Onglet du copieur › Envoyer › le contact › ◆ Départ.', hints: ['L’onglet « 🖨️ Le copieur ».', 'Envoyer, choisis la destination, puis Départ.'], done: (e) => e.type === 'kp-send' && e.ok && (kind === 'smb' ? !!e.contact.smb : !e.contact.smb) });
const testObj = (kind, text) => ({ text, solution: 'Le bouton « Test » doit répondre OK.', hints: ['Le bouton « Test » sous le formulaire.', 'Lis le code d’erreur : il dit où chercher.'], done: (e) => e.type === 'kx-test' && e.kind === kind && e.ok });
const errCoach = (S, r) => { if (!r.ok) S.coach(`Erreur ${r.code} = ${ERR[r.code] || r.text}`); };
const book = (v, extra = {}) => ({ name: 'Scans du service', smb: { host: FS, path: 'Scans', port: '445', user: 'svc-scan', pass: v.smbPass }, ...extra });

// ========== 1. Scanner vers un dossier ==========
const dossier = mission({
  id: 'imprimantes-z7-dossier', island: 'imprimantes', zone: 7, n: 1, minutes: 13,
  title: 'Scanner vers un dossier partagé',
  words: ['smb', 'carnet'],
  variant: variant(),
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Scanner vers le dossier du service', message: `On voudrait scanner directement dans le dossier partagé \\\\${FS}\\Scans depuis le copieur (${v.devs.copier.ip}). Le compte prévu pour le copieur : svc-scan, mot de passe ${v.smbPass}.`, short: 'Contact SMB dans le carnet, Test, puis un envoi depuis l’écran.', solved: 'Les scans arrivent dans le dossier.' }),
  intro: () => '🧭 SCAN VERS DOSSIER = SMB (le partage de fichiers Windows, port 445). Le copieur se connecte au partage AVEC UN COMPTE (svc-scan), comme une personne. Il lui faut : le serveur, le partage, le port, le compte et son mot de passe.',
  schema: () => flow([['🖨️', 'Copieur', 'scanne'], ['🔑', 'svc-scan', 'se connecte'], ['📁', `\\\\${FS}\\Scans`, 'SMB 445']], 2),
  kid: () => 'Pour scanner vers un dossier, le copieur se connecte au serveur comme une personne. Il lui faut le nom du serveur, celui du partage, un compte et son mot de passe. Un seul élément faux, et le scan échoue. Le bouton Test le dit tout de suite.',
  compare: () => [
    ['📂', 'SMB', 'Le système de partage de fichiers de Windows, sur le port 445.'],
    ['🔑', 'svc-scan', 'Le compte utilisé par le copieur. Il a besoin du droit d’écrire dans le dossier.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Carnet d’adresses › ＋ Ajouter un contact › Dossier (SMB) : hôte, chemin, port 445, utilisateur, mot de passe › Test.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'book') S.coach(`＋ Ajouter un contact. Hôte : ${FS}, chemin : Scans, port : 445, utilisateur : svc-scan.`);
    if (e.type === 'kx-test') { errCoach(S, e); if (e.ok) S.coach('Test OK ✓ Enregistre, puis envoie un scan depuis l’écran du copieur.'); }
    if (e.type === 'kp-send') { errCoach(S, e); if (e.ok) S.coach('Le scan est arrivé dans le dossier ✓'); }
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('book', 'Carnet d’adresses'), testObj('smb', 'Crée le contact SMB et teste-le.'),
    { text: 'Enregistre le contact.', solution: '« Enregistrer ».', hints: ['Le bouton « Enregistrer ».', 'Sans enregistrer, l’écran ne le verra pas.'], done: (e) => e.type === 'kx-book' && e.book.some((c) => c.smb) },
    sendObj('smb', 'Envoie un scan vers le dossier depuis l’écran.')],
  lesson: () => ['Scan vers dossier = SMB, port 445, avec un compte.', 'Toujours « Test » avant de valider.'],
  flemme: () => 'Contact SMB › Test › Départ.',
});

// ========== 2. Scanner par e-mail ==========
const mail = mission({
  id: 'imprimantes-z7-mail', island: 'imprimantes', zone: 7, n: 2, minutes: 14,
  title: 'Scanner par e-mail',
  words: ['smtp'],
  variant: variant((v) => ({ book: [{ name: v.me.name, mail: v.me.mail }] })),
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Scan par e-mail', message: `Je suis dans le carnet du copieur (${v.devs.copier.ip}) mais le scan par e-mail ne part pas. Infos de la messagerie : serveur ${MAILHOST}, port 587, STARTTLS, boîte scanner@entreprise.fr, mot de passe ${v.mailPass}.`, short: 'Fonctions › E-mail (SMTP) : serveur, port, sécurité, authentification, expéditeur ; Test ; envoi.', solved: 'Le scan part par e-mail.' }),
  intro: () => '🧭 SCAN PAR E-MAIL = SMTP. Le copieur envoie le mail par le SERVEUR DE MESSAGERIE, avec une BOÎTE à lui (scanner@). Il faut : le serveur, le PORT (587), la SÉCURITÉ (STARTTLS), le compte, et l’EXPÉDITEUR = la même boîte.',
  schema: () => flow([['🖨️', 'Copieur', 'scanne'], ['📮', MAILHOST, '587 STARTTLS'], ['📧', 'Destinataire', 'reçoit']], 2),
  kid: () => 'Pour envoyer un scan par e-mail, le copieur passe par un serveur SMTP, le service qui envoie les mails. Il lui faut l’adresse du serveur, le port 587 et un compte. L’adresse d’expéditeur doit être autorisée pour ce compte, sinon le serveur refuse.',
  compare: () => [
    ['📤', 'SMTP', 'Le protocole d’envoi des mails. Port 587, avec connexion chiffrée (STARTTLS).'],
    ['✉️', 'Expéditeur', 'L’adresse affichée comme auteur. Elle doit être celle du compte utilisé.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Fonctions › E-mail (SMTP).', 'Port 587 + STARTTLS (ou 465 + SSL/TLS).'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'mail') S.coach('Remplis avec les infos du ticket, coche l’authentification. L’expéditeur = la boîte scanner@. Puis « Test ».');
    if (e.type === 'kx-test') { errCoach(S, e); if (e.ok) S.coach('Test OK ✓ Clique « Envoyer » pour enregistrer, puis scanne depuis l’écran.'); }
    if (e.type === 'kp-send') { errCoach(S, e); if (e.ok) S.coach('L’e-mail est parti ✓'); }
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('mail', 'Fonctions › E-mail (SMTP)'), testObj('smtp', 'Règle le SMTP et teste-le.'),
    { text: 'Enregistre les réglages SMTP.', solution: 'Le bouton « Envoyer » de la page.', hints: ['Sur cette page, « Envoyer » = enregistrer.', 'Le bouton bleu « Envoyer ».'], done: (e) => e.type === 'kx-smtp' && e.smtp.port == 587 && e.smtp.auth },
    sendObj('mail', (v) => `Depuis l’écran, scanne vers ${v.me.name}.`)],
  lesson: () => ['Scan par e-mail = SMTP : serveur, 587 STARTTLS, compte.', 'Expéditeur = la boîte du compte.'],
  flemme: () => 'SMTP › Test › Envoyer › Départ.',
});

// ========== 3. Lire les codes d'erreur ==========
const codes = mission({
  id: 'imprimantes-z7-codes', island: 'imprimantes', zone: 7, n: 3, minutes: 9,
  title: 'Le code d’erreur dit où chercher',
  words: ['smb', 'smtp'],
  variant: variant((v) => { v.bad = pick(['1102', '1103', '2101']); const t = { 1102: 'Échec de connexion : nom d’utilisateur / mot de passe refusé.', 1103: 'Accès refusé : pas le droit d’écrire dans ce dossier.', 2101: 'Échec de la connexion : hôte introuvable ou port fermé.' }[v.bad];
    return { log: [{ t: '09:12', dest: 'Scans du service', ok: false, code: v.bad, text: t }, { t: '08:47', dest: v.me.name, ok: true, code: '', text: `E-mail envoyé à ${v.me.mail}` }] }; }),
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Mon scan n’est pas arrivé', message: `Ce matin vers 9 h, mon scan vers le dossier du service n’est jamais arrivé. Copieur : ${v.devs.copier.ip}.`, short: 'Journal des tâches : lire le code d’erreur, puis trier les codes.', solved: 'Tu sais lire les codes d’envoi.' }),
  intro: () => '🧭 Le JOURNAL DES TÂCHES du copieur garde chaque envoi avec son CODE. Le code dit OÙ chercher : 1101 serveur introuvable, 1102 identifiants, 1103 droits du dossier, 1105 protocole coupé, 2101 connexion refusée (port, sécurité, SMB).',
  schema: () => flow([['📜', 'Journal', 'le code'], ['🔎', 'Code', 'où chercher'], ['🔧', 'Réparer', 'au bon endroit']], 1),
  kid: () => 'Quand un scan échoue, le copieur affiche un code d’erreur. Ce code dit à quelle étape ça bloque : adresse, mot de passe ou dossier. On le lit dans le journal des travaux avant de changer un réglage.',
  compare: () => [
    ['🔢', 'Code d’erreur', 'Écran ou page web › journal des travaux. On cherche sa signification dans la documentation du fabricant.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => Object.entries(ERR).map(([k, t]) => `${k} : ${t}.`),
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    return sim2(v, S, {}, [
      { id: 'ask', kind: 'ask', title: '📜 Le journal', questions: [{ q: 'Le code d’erreur du scan de 9 h :', a: [v.bad], ph: '4 chiffres', why: 'Journal des tâches, ligne de 09:12.' }] },
      { id: 'sort', kind: 'sort', title: '🔎 Le code et sa cause', cats: Object.entries(ERR).map(([k, t]) => ({ id: k, label: k })), items: [
        { t: 'Le nom du serveur est mal écrit', cat: '1101', why: '1101 : serveur introuvable.' }, { t: 'Le mot de passe du compte svc-scan a changé', cat: '1102', why: '1102 : identifiants.' },
        { t: 'svc-scan n’a que la lecture sur le partage', cat: '1103', why: '1103 : droits du dossier.' }, { t: 'La case SMB est décochée dans Protocoles', cat: '1105', why: '1105 : protocole désactivé.' },
        { t: 'Le serveur refuse le vieux SMBv1', cat: '2101', why: '2101 : connexion refusée.' }] }]);
  },
  react(e, v, st, S) { if (plCoach(e, v, st, S)) return; if (e.type === 'kx-page' && e.page === 'log') S.coach('La ligne de 09:12 : lis la colonne « Résultat ».'); },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('log', 'Journal des tâches'), exObj('ask', 'Note le code.', (v) => v.bad), exObj('sort', 'Relie chaque cause à son code.', '1101 serveur, 1102 identifiants, 1103 droits, 1105 protocole, 2101 connexion.')],
  lesson: () => ['Journal des tâches : le code de chaque envoi.', '1101 serveur · 1102 identifiants · 1103 droits · 1105 protocole · 2101 connexion.'],
  flemme: () => 'Journal › code › cause.',
});

// ========== 4. Le vieux SMBv1 ==========
const smbv1 = mission({
  id: 'imprimantes-z7-smbv1', island: 'imprimantes', zone: 7, n: 4, minutes: 11,
  title: 'Le nouveau serveur refuse le vieux SMB',
  words: ['smb'],
  variant: variant((v) => ({ smbOld: true, smbMax: 1, book: [book(v)] })),
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Plus de scan depuis le nouveau serveur', message: `Depuis que ${FS} a été remplacé ce week-end, le scan vers dossier du copieur (${v.devs.copier.ip}) échoue. Rien n’a changé sur le copieur !`, short: 'Erreur 2101 : passer le copieur en SMBv2/v3.', solved: 'Le scan vers dossier remarche.' }),
  intro: () => '🧭 SMBv1 est une vieille version du partage de fichiers, pleine de failles (le virus WannaCry l’utilisait). Les serveurs récents la REFUSENT. Un vieux réglage du copieur en « SMBv1 seulement » → erreur 2101. Solution : passer le copieur en SMBv2/v3 (on ne réactive JAMAIS SMBv1 sur le serveur).',
  schema: () => flow([['🖨️', 'Copieur', 'SMBv1 ✗'], ['🔧', 'Protocoles', 'SMBv2/v3'], ['📁', 'Serveur', 'accepte ✓']], 1),
  kid: () => 'SMB est le protocole des dossiers partagés, et il existe en plusieurs versions. La version 1 est ancienne et dangereuse : elle a servi à propager le virus WannaCry en 2017. Les serveurs récents la refusent. On active donc la version 2 ou 3 sur le copieur, jamais la 1 sur le serveur.',
  compare: () => [
    ['✅', 'SMBv2/v3', 'Versions actuelles. La v3 sait chiffrer les échanges.'],
    ['❌', 'SMBv1', 'Désactivée sur les Windows récents. Un vieux copieur peut ne connaître qu’elle : on met son logiciel à jour.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Réseau › Protocoles › Version SMB du client.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kp-send') { errCoach(S, e); if (!e.ok && e.code === '2101') S.coach('2101 : la connexion est refusée. Le serveur est neuf… regarde la version SMB dans Réseau › Protocoles.'); if (e.ok) S.coach('Le scan est arrivé ✓'); }
    if (e.type === 'kx-proto') S.coach(e.smbMax === 2 ? 'SMBv2/v3 ✓ Réessaie un scan depuis l’écran.' : 'Toujours SMBv1 : le serveur le refusera.');
  },
  objectives: [{ text: 'Essaie un scan depuis l’écran et lis le code.', solution: 'Onglet du copieur › Envoyer › Scans du service › Départ.', hints: ['L’onglet « 🖨️ Le copieur ».', 'Envoyer › le dossier › Départ.'], done: (e) => e.type === 'kp-send' && e.code === '2101' },
    ewsObj('copier', 'la page web du copieur'),
    { text: 'Passe le copieur en SMBv2/v3.', solution: 'Réseau › Protocoles › Version SMB du client : SMBv2 / SMBv3 › Envoyer.', hints: ['Réseau › Protocoles.', '« Version SMB du client ».'], done: (e) => e.type === 'kx-proto' && e.smbMax === 2 && e.proto.smb },
    sendObj('smb', 'Refais le scan.')],
  lesson: () => ['SMBv1 : vieux et dangereux, refusé par les serveurs récents.', 'On passe le copieur en SMBv2/v3.'],
  flemme: () => 'Protocoles › SMBv2/v3.',
});

// ========== 5. Le mot de passe a changé ==========
const motdepasse = mission({
  id: 'imprimantes-z7-motdepasse', island: 'imprimantes', zone: 7, n: 5, minutes: 10,
  title: 'Le mot de passe du compte a changé',
  words: ['smb', 'carnet'],
  variant: variant((v) => { v.oldPass = pw(); return { book: [book(v, { smb: { host: FS, path: 'Scans', port: '445', user: 'svc-scan', pass: v.oldPass } })] }; }),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Scan', subject: 'Scans en erreur', message: `J’ai changé le mot de passe de svc-scan hier (nouveau : ${v.smbPass}). Depuis, le service ${v.svcName} n’arrive plus à scanner vers le dossier (copieur ${v.devs.copier.ip}).`, short: 'Erreur 1102 : mettre le nouveau mot de passe dans le contact SMB.', solved: 'Le scan vers dossier remarche.' }),
  intro: () => '🧭 Le copieur garde le mot de passe de svc-scan dans son CARNET. Si on change le mot de passe dans l’annuaire, il faut AUSSI le changer dans le copieur : sinon erreur 1102.',
  schema: () => flow([['🔑', 'Annuaire', 'nouveau mot de passe'], ['📒', 'Carnet du copieur', 'ancien ✗'], ['✏️', 'Mettre à jour', '✓']], 2),
  kid: () => 'Le copieur garde le mot de passe du compte de scan dans sa mémoire. Si on change ce mot de passe dans l’annuaire, le copieur continue d’envoyer l’ancien. Tous les scans échouent, et le compte peut se verrouiller.',
  compare: () => [
    ['🔐', 'Mot de passe enregistré', 'Carnet d’adresses › contact SMB. À mettre à jour dans chaque contact, puis bouton Test.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Carnet d’adresses › le contact › Mot de passe de connexion › Test › Enregistrer.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'book') S.coach('Touche le contact « Scans du service », tape le nouveau mot de passe, puis Test.');
    if (e.type === 'kx-test') { errCoach(S, e); if (e.ok) S.coach('Test OK ✓ Enregistre.'); }
    if (e.type === 'kp-send') { errCoach(S, e); if (e.ok) S.coach('Le scan est arrivé ✓'); }
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('book', 'Carnet d’adresses'), testObj('smb', 'Mets le nouveau mot de passe et teste.'),
    { text: 'Enregistre le contact.', solution: '« Enregistrer ».', hints: ['Le bouton « Enregistrer ».', 'Sinon l’ancien mot de passe reste.'], done: (e, v) => e.type === 'kx-book' && e.book.some((c) => c.smb?.pass === v.smbPass) },
    sendObj('smb', 'Refais un scan depuis l’écran.')],
  lesson: () => ['Mot de passe changé = le changer aussi dans le copieur.', 'Erreur 1102 = identifiants.'],
  flemme: () => 'Carnet › mot de passe › Test.',
});

// ========== 6. 👑 Le scan par e-mail ne marche plus ==========
const boss = mission({
  id: 'imprimantes-z7-boss', island: 'imprimantes', zone: 7, n: 6, minutes: 16, boss: true,
  title: 'Le scan par e-mail ne marche plus',
  words: ['smtp'],
  variant: variant((v) => ({ proto: { raw: true, lpd: true, ipp: true, ipps: true, wsd: true, snmp: true, smb: true, smtp: false }, book: [{ name: v.me.name, mail: v.me.mail }],
    smtp: { host: MAILHOST, port: '25', sec: 'none', auth: true, user: 'scanner@entreprise.fr', pass: v.mailPass, from: 'copieur@entreprise.fr' } })),
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Scan par e-mail en panne', message: `Depuis le changement de messagerie, plus aucun scan par e-mail ne part du copieur (${v.devs.copier.ip}). Le prestataire a juste dit : « port 587, STARTTLS, boîte scanner@entreprise.fr ».`, short: 'Suivre les codes : 1105, 2101, 1102 ; corriger chacun ; envoyer.', solved: 'Les scans par e-mail repartent.' }),
  intro: () => '🧭 Plusieurs pannes à la suite : on corrige, on reteste, on lit le NOUVEAU code, et on recommence jusqu’au « OK ». Le code te guide à chaque étape.',
  schema: (v, st) => flow([['1105', 'Protocole', st.p ? '✓' : '?'], ['2101', 'Port / sécurité', st.c ? '✓' : '?'], ['1102', 'Expéditeur', st.f ? '✓' : '?'], ['📧', 'Envoi', st.ok ? '✓' : '']], [st.p, st.c, st.f, st.ok].filter(Boolean).length),
  kid: () => 'Plusieurs réglages du scan par e-mail sont faux en même temps. Le message d’erreur ne montre que le premier qui bloque. On corrige, on teste, on lit la nouvelle erreur, et ainsi de suite.',
  compare: () => [
    ['🔁', 'Pannes à la suite', 'Une erreur différente après une correction, c’est un progrès : l’étape d’avant est passée.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => Object.entries(ERR).map(([k, t]) => `${k} : ${t}.`),
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    const d = st.dev; if (!d) return;
    st.p = d.proto.smtp; st.c = +d.smtp.port === 587 && d.smtp.sec === 'starttls'; st.f = d.smtp.from?.toLowerCase() === d.smtp.user?.toLowerCase();
    if (e.type === 'kx-test' || e.type === 'kp-send') { errCoach(S, e); if (e.ok) { if (e.type === 'kp-send') st.ok = true; S.coach(e.type === 'kp-send' ? 'L’e-mail est parti ✓' : 'Test OK ✓ Enregistre, puis scanne depuis l’écran.'); } }
  },
  objectives: [ewsObj('copier', 'la page web du copieur'),
    { text: 'Réactive le protocole SMTP.', solution: 'Réseau › Protocoles › ☑ SMTP › Envoyer.', hints: ['Code 1105 = protocole désactivé.', 'Réseau › Protocoles.'], done: (e, v, st) => e.type === 'kx-proto' && e.proto.smtp },
    { text: 'Corrige le port et la sécurité.', solution: 'Fonctions › E-mail (SMTP) › port 587, STARTTLS › Envoyer.', hints: ['Code 2101 = connexion refusée.', 'Le prestataire a dit : 587, STARTTLS.'], done: (e, v, st) => e.type === 'kx-smtp' && st.c },
    { text: 'Corrige l’expéditeur.', solution: 'Adresse de l’expéditeur = scanner@entreprise.fr › Envoyer.', hints: ['Code 1102 « SendAsDenied ».', 'L’expéditeur doit être la boîte du compte.'], done: (e, v, st) => e.type === 'kx-smtp' && st.f && st.c },
    sendObj('mail', (v) => `Scanne vers ${v.me.name} depuis l’écran.`)],
  lesson: () => ['Corriger, retester, lire le nouveau code.', '1105 protocole · 2101 port/sécurité · 1102 compte/expéditeur.'],
  flemme: () => 'Protocole › 587 STARTTLS › expéditeur.',
});

export const IMPR_Z7 = [dossier, mail, codes, smbv1, motdepasse, boss];
