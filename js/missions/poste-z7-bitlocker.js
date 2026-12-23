// Île Poste de travail · Zone 7 · BitLocker et inventaire : pourquoi chiffrer, activer BitLocker, où est la clé,
// l'écran de récupération, l'inventaire et la garantie, et le boss « le portable perdu ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { blRecovery } from '../sim/winsetup.js';
import { SAM } from './support-common.js';
import { h, flow, exObj, de2, blKey, blId, ptVariant, ptModel, ptDesk, newPC, entraModel, openNj, openEn, njCoach, enCoach, openApp, winCoach, PATH_BL, PATH_EN, PATH_NJ, W_TECH } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const tk = (v, subject, message, short, solved, from) => ({ from: from || SAM, service: from ? v.u.service : 'Équipe technique', host: v.u.host, category: 'Poste › Sécurité', subject, message, short, solved });
const tech = (v) => newPC(v, { host: 'PC-TECH-01' });
const joined = (v, host, mail) => ({ joined: true, user: mail || v.u.mail, deviceId: '7d1e2f3a-4b5c-4d6e-8f9a-0b1c2d3e4f5a', host });
const PATH_ST = { goal: 'Voir l’état de BitLocker', clic: ['⊞ Démarrer', 'Système Windows', 'Panneau de configuration', 'Système et sécurité', 'Chiffrement de lecteur BitLocker'], raccourci: ['⊞ Windows + R', 'cmd', 'manage-bde -status'] };
const PATH_KEY = { goal: 'Trouver une clé de récupération', clic: ['Entra', '🔑 Clés de récupération BitLocker', 'l’ID de clé', 'Afficher la clé de récupération'], raccourci: ['Entra', 'Appareils', 'recherche : le nom du PC', 'Afficher la clé de récupération'] };
// Quand BitLocker s'active sur le PC, la clé part dans Entra (si le PC est joint).
const wireKey = (S, pc) => { pc.onBitlocker = (B) => { const en = S.st.pt?.en; const d = en?.model.devices.find((x) => x.name === pc.host); if (d && B.backup?.includes('entra')) { d.bl = { keyId: B.keyId, key: B.key, date: 'aujourd’hui' }; en.refresh(); } }; };
const stObj = { text: (v) => (v.route === 'clic' ? 'Regarde l’état de BitLocker dans le Panneau de configuration.' : 'Regarde l’état de BitLocker : manage-bde -status.'), solution: (v) => PATH_ST[v.route].join(' › '), hints: [(v) => (v.route === 'clic' ? 'Panneau de configuration › Système et sécurité.' : 'Dans l’invite de commandes : manage-bde -status')], done: (e, v) => (v.route === 'clic' ? e.type === 'app-open' && e.id === 'bitlocker' : e.type === 'bde' && e.cmd === 'status') };

// ========== 1. Pourquoi chiffrer ==========
const pourquoi = mission({
  id: 'poste-z7-pourquoi', island: 'poste', zone: 7, n: 1, minutes: 10,
  title: 'Le coffre-fort du disque',
  words: ['bitlocker', 'tpm'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Le portable ${de2(v.u.first)} est-il chiffré ?`, `${v.u.first} part en déplacement chez des clients avec son portable. Règle de l’entreprise : tout portable doit être chiffré avec BitLocker. Vérifie l’état de son PC.`, 'Comprendre BitLocker, vérifier l’état du disque.', 'On sait si le portable est protégé.'),
  intro: () => '🧭 BITLOCKER chiffre tout le disque : sans la clé, les fichiers sont illisibles, même si on sort le disque du PC. La puce TPM garde la clé et déverrouille tout seul au démarrage, si personne n’a trafiqué le PC. En cas de doute, Windows demande la CLÉ DE RÉCUPÉRATION (48 chiffres).',
  schema: () => flow([['💽', 'Disque', ''], ['🔐', 'BitLocker', 'chiffré'], ['🧩', 'TPM', 'déverrouille'], ['🔑', 'Clé de récup.', 'en secours']], 1),
  kid: () => 'BitLocker chiffre tout le disque : sans la clé, son contenu est illisible, même si on le branche sur un autre PC. La puce TPM garde la clé et déverrouille le disque au démarrage. Si elle détecte un changement, Windows demande la clé de récupération.',
  compare: () => [
    ['🔒', 'Le disque chiffré', 'Un PC volé ne donne pas accès aux fichiers.'],
    ['🔲', 'La puce TPM', 'Composant de la carte mère qui protège la clé.'],
    ['🔢', 'La clé de récupération', '48 chiffres, à garder ailleurs que sur le PC.'],
  ],
  paths: () => [PATH_ST],
  notes: () => ['Un portable volé non chiffré = toutes les données lisibles.', 'La clé de récupération : jamais sur un post-it collé au PC.'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le portable de ${v.u.first} (${v.u.host})`,
  state: () => ({}),
  sim(v, S) {
    return wrap(ptDesk({ S, v, pc: newPC(v, { host: v.u.host, entra: joined(v, v.u.host) }), apps: ['settings', 'bitlocker'] }).el,
      ex(S, [{ id: 'sort', kind: 'sort', title: '🔐 Protégé ou pas ?', cats: [{ id: 'a', label: '🔐 BitLocker protège' }, { id: 'b', label: '⚠️ BitLocker ne protège pas' }], items: [{ t: 'Un portable volé dans le train', cat: 'a', why: 'Le voleur ne peut rien lire.' }, { t: 'Le disque sorti du PC et branché ailleurs', cat: 'a', why: 'Sans la puce TPM du PC, le disque reste chiffré.' }, { t: 'Un virus reçu par e-mail', cat: 'b', why: 'Le PC est déverrouillé quand on travaille : c’est le rôle de l’antivirus.' }, { t: 'Un mot de passe Windows trop simple, deviné', cat: 'b', why: 'Une fois connecté, tout est lisible.' }, { t: 'Un PC recyclé sans effacer le disque', cat: 'a', why: 'Sans la clé, le disque est illisible (on l’efface quand même).' }] }, { id: 'ask', kind: 'ask', title: '💽 L’état', questions: [{ q: `Le disque C: du portable ${de2(v.u.first)} est-il chiffré ? (oui / non)`, a: ['non'], ph: 'oui / non', why: '« BitLocker désactivé » / « Déchiffrement intégral ».' }] }]));
  },
  react(e, v, st, S) {
    if (e.type === 'bde' && e.cmd === 'status') S.coach('« Déchiffrement intégral » = pas chiffré.');
    if (e.type === 'app-open' && e.id === 'bitlocker') S.coach('« BitLocker désactivé » : le disque n’est pas protégé.');
  },
  objectives: [exObj('sort', 'Range : ce que BitLocker protège, ou pas.', 'Volé, disque sorti, PC jeté : protégé. Virus, mot de passe deviné : non.'), stObj, exObj('ask', 'Dis si le disque est chiffré.', 'non')],
  lesson: () => ['BitLocker : le disque illisible sans la clé.', 'TPM : déverrouille tout seul.', 'Clé de récupération : le secours.'],
  flemme: () => 'manage-bde -status',
});

// ========== 2. Activer BitLocker ==========
const activer = mission({
  id: 'poste-z7-activer', island: 'poste', zone: 7, n: 2, minutes: 12,
  title: 'Activer BitLocker',
  words: ['bitlocker', 'clerecup', 'managebde'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Chiffrer le portable ${de2(v.u.first)}`, `Le portable ${de2(v.u.first)} n’est pas chiffré. Active BitLocker sur C:, avec la clé de récupération sauvegardée dans Entra (la règle de l’entreprise).`, 'Activer BitLocker, clé dans Entra.', 'Le portable est chiffré ; sa clé est dans Entra.'),
  intro: () => '🧭 Activer BitLocker : Panneau de configuration › Chiffrement de lecteur BitLocker › Activer, puis on SAUVEGARDE LA CLÉ dans Entra (jamais une clé USB rangée avec le PC, ni un papier). En commande : manage-bde -on C: (la stratégie de l’entreprise envoie la clé dans Entra).',
  schema: (v, st) => flow([['🔐', 'Activer', st.on ? '✓' : ''], ['☁️', 'Clé dans Entra', st.on ? '✓' : ''], ['✅', 'Vérifier', '']], st.on ? 2 : 0),
  kid: () => 'On active BitLocker avant de livrer un portable. La clé de récupération est enregistrée dans Entra, sur la fiche du PC. Si elle reste sur une clé USB dans la même sacoche, elle est volée ou perdue avec le PC.',
  compare: () => [
    ['🔒', 'Activer', 'Panneau de configuration › BitLocker, ou manage-bde -on C:.'],
    ['☁️', 'Clé dans Entra', 'Retrouvable par le support à tout moment.'],
    ['⚠️', 'Clé USB dans la sacoche', 'Perdue ou volée en même temps que le PC.'],
  ],
  paths: () => [PATH_BL],
  notes: () => ['Le PC doit être joint à Entra pour y sauver la clé.', 'Le chiffrement continue en arrière-plan : on peut travailler.'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le portable de ${v.u.first} (${v.u.host})`,
  state: () => ({}),
  sim(v, S) { const pc = newPC(v, { host: v.u.host, entra: joined(v, v.u.host) }); const m = entraModel(v); m.devices.find((d) => d.name === v.u.host).bl = null; const d = ptDesk({ S, v, pc, entra: m, apps: ['settings', 'bitlocker'] }); wireKey(S, pc); return d.el; },
  react(e, v, st, S) {
    if (winCoach(e, v, st, S, v.route === 'clic' ? 'bitlocker' : 'cmd', { clic: PATH_BL.clic, raccourci: ['⊞ Windows + R', 'cmd', 'OK'] }, 'Ouvre le dossier « Système Windows ».')) return;
    if (e.type === 'bl-on') { if (v.route === 'clic' ? e.backup === 'entra' : true) { st.on = true; S.coach(`Chiffrement lancé ✓ ID de clé : ${e.keyId}. Vérifie : ${v.route === 'clic' ? 'la page BitLocker dit « activé »' : 'manage-bde -status'}.`); } }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Active BitLocker par le Panneau de configuration, clé enregistrée dans Entra.' : 'Active BitLocker en commande : manage-bde -on C:'), solution: (v) => (v.route === 'clic' ? 'Panneau de configuration › Système et sécurité › Chiffrement de lecteur BitLocker › Activer BitLocker › Enregistrer sur votre compte Microsoft Entra › Suivant › Suivant › Démarrer le chiffrement.' : '⊞ Windows + R › cmd › manage-bde -on C:'), hints: [(v) => (v.route === 'clic' ? 'Système et sécurité › Chiffrement de lecteur BitLocker.' : 'manage-bde, puis -on et la lettre du disque.'), 'La clé : dans Entra, jamais sur une clé USB.'], done: (e) => e.type === 'bl-on' && e.backup === 'entra' },
    { text: (v) => (v.route === 'clic' ? 'Vérifie : rouvre la page BitLocker.' : 'Vérifie : manage-bde -status.'), solution: (v) => (v.route === 'clic' ? 'Panneau de configuration › Chiffrement de lecteur BitLocker : « BitLocker activé ».' : 'manage-bde -status : « Chiffrement intégral ».'), hints: ['Après l’activation.'], done: (e, v, st) => st.on && (v.route === 'clic' ? e.type === 'app-open' && e.id === 'bitlocker' : e.type === 'bde' && e.cmd === 'status' && e.on) },
  ],
  lesson: () => ['Activer : Panneau de configuration ou manage-bde -on C:.', 'La clé : dans Entra.', 'Vérifier : manage-bde -status.'],
  flemme: () => 'manage-bde -on C:',
});

// ========== 3. Où est la clé ==========
const cle = mission({
  id: 'poste-z7-cle', island: 'poste', zone: 7, n: 3, minutes: 11,
  title: 'Où est la clé ?',
  words: ['clerecup', 'entra'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, `Clé BitLocker du PC ${de2(v.u2.first)}`, `Le PC ${de2(v.u2.first)} (${v.u2.host}) va changer de carte mère : BitLocker va demander la clé de récupération au redémarrage. Prépare-la : trouve-la dans Entra.`, 'Trouver la clé de récupération dans Entra.', 'La clé est prête avant l’intervention.'),
  intro: () => '🧭 La clé de récupération est rangée dans ENTRA, sur la fiche de l’appareil : Appareils › le PC › « Afficher la clé de récupération ». La page « Clés de récupération BitLocker » liste toutes les clés avec leur ID. Changer une carte mère ou le BIOS déclenche souvent l’écran de récupération.',
  schema: (v, st) => flow([['☁️', 'Entra', ''], ['💻', v.u2.host, ''], ['🔑', 'La clé', st.key ? '✓' : '']], st.key ? 2 : 0),
  kid: () => 'Changer la carte mère ou mettre à jour le BIOS peut faire apparaître l’écran de récupération BitLocker. On cherche donc la clé avant l’intervention. Sans elle, le contenu du disque est perdu. On la trouve dans Entra, sur la fiche du PC.',
  compare: () => [
    ['☁️', 'Entra', 'Appareils › le PC › Afficher la clé de récupération.'],
    ['🔢', 'L’ID de clé', 'Un PC peut avoir plusieurs clés : l’ID dit laquelle est la bonne.'],
  ],
  paths: () => [PATH_EN, PATH_KEY],
  notes: () => ['Consulter une clé est journalisé dans Entra.', 'On ne l’envoie jamais par e-mail.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const m = entraModel(v); const d = m.devices.find((x) => x.name === v.u2.host);
    return wrap(ptDesk({ S, v, pc: tech(v), entra: m }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '🔑 La clé', questions: [{ q: 'Les 6 premiers chiffres de la clé :', a: [d.bl.key.slice(0, 6)], ph: '000000', why: 'Fiche de l’appareil › Afficher la clé de récupération.' }, { q: 'Son ID de clé :', a: [d.bl.keyId], ph: '8 caractères', why: 'Écrit au-dessus de la clé.' }] }]));
  },
  react(e, v, st, S) {
    if (enCoach(e, v, st, S, v.route === 'clic' ? 'Menu « 🔑 Clés de récupération BitLocker ».' : `Menu « Appareils », cherche « ${v.u2.host} ».`)) return;
    if (e.type === 'en-dev' && e.name !== v.u2.host) S.coach(`Ce n’est pas ${v.u2.host}.`);
    if (e.type === 'en-key') { if (e.name === v.u2.host) { st.key = true; S.coach('La voilà ✓ Note les 6 premiers chiffres et l’ID.'); } else S.coach('Mauvais PC : on ne consulte que la clé dont on a besoin.'); }
  },
  objectives: [openEn('Sur ton PC : '), { text: (v) => `Affiche la clé de récupération de ${v.u2.host}.`, solution: (v) => `${PATH_KEY[v.route].join(' › ')}.`, hints: [(v) => (v.route === 'clic' ? 'Menu « 🔑 Clés de récupération BitLocker », puis le PC.' : 'Appareils › recherche du nom du PC.'), 'Bouton « Afficher la clé de récupération ».'], done: (e, v) => e.type === 'en-key' && e.name === v.u2.host }, exObj('ask', 'Note la clé et son ID.', 'Sur la fiche de l’appareil.')],
  lesson: () => ['La clé : Entra › Appareils › le PC.', 'L’ID de clé l’identifie.', 'Jamais par e-mail.'],
  flemme: () => 'Entra › le PC › Afficher la clé.',
});

// ========== 4. L'écran de récupération ==========
const recup = mission({
  id: 'poste-z7-recup', island: 'poste', zone: 7, n: 4, minutes: 14,
  title: 'L’écran bleu de la clé',
  words: ['clerecup', 'bitlocker'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Mon PC demande une clé !', `Après la mise à jour du BIOS, mon PC affiche un écran bleu « Récupération BitLocker » et demande une clé de 48 chiffres. Je ne peux plus travailler !`, 'Vérifier l’identité, trouver la clé par son ID, débloquer le PC.', 'Le PC redémarre normalement.', v.u.full),
  intro: () => '🧭 L’écran de récupération affiche un ID DE CLÉ. Avant de donner la clé (elle ouvre tout le disque !), on VÉRIFIE l’identité de la personne. Puis on cherche la clé par son ID dans Entra, et on la dicte (ou on la tape à distance).',
  schema: (v, st) => flow([['🪪', 'Identité', st.id ? '✓' : ''], ['🔢', 'ID de clé', ''], ['☁️', 'Entra', st.key ? '✓' : ''], ['🔓', 'Débloqué', st.ok ? '✓' : '']], st.ok ? 3 : st.key ? 2 : st.id ? 1 : 0),
  kid: () => 'L’écran bleu « Récupération BitLocker » demande une clé de 48 chiffres et affiche un ID. Avant de donner la clé, on vérifie l’identité de la personne : un voleur pourrait appeler. On cherche ensuite la clé avec cet ID.',
  compare: () => [
    ['🪪', 'Vérifier l’identité', 'Rappeler à un numéro connu ou passer par le responsable.'],
    ['🔢', 'L’ID de clé', 'Affiché sur l’écran bleu. Il doit correspondre à celui d’Entra.'],
  ],
  paths: () => [PATH_KEY],
  notes: () => ['Vérifier l’identité : rappeler au numéro de l’annuaire, poser une question connue.', 'L’ID de clé doit correspondre exactement.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const m = entraModel(v); const d = m.devices.find((x) => x.name === v.u.host);
    const userPc = { bl: { on: true, keyId: d.bl.keyId, key: d.bl.key } };
    const screen = h('div', { class: 'ex-card' }, h('h3', {}, `🖥️ L’écran du PC ${de2(v.u.first)} (prise en main à distance)`), blRecovery({ S, pc: userPc }).el);
    return wrap(ex(S, [{ id: 'choose', kind: 'choose', title: '🪪 Avant de donner la clé', questions: [{ q: `${v.u.first} appelle depuis un numéro inconnu et demande la clé. Que fais-tu d’abord ?`, options: [{ t: 'Je la rappelle au numéro de l’annuaire de l’entreprise', ok: true, f: 'Oui : un canal connu prouve que c’est bien elle.' }, { t: 'Je donne la clé : c’est urgent', f: 'Non : un escroc aussi peut dire que c’est urgent. La clé ouvre tout le disque.' }, { t: 'Je lui envoie la clé par SMS au numéro qui appelle', f: 'Non : ce numéro n’est pas vérifié.' }] }] }]), ptDesk({ S, v, pc: tech(v), entra: m }).el, screen);
  },
  react(e, v, st, S) {
    if (e.type === 'ex-done') st.id = true;
    if (enCoach(e, v, st, S, v.route === 'clic' ? 'Menu « 🔑 Clés de récupération BitLocker » : cherche l’ID affiché sur l’écran bleu.' : `Appareils › cherche « ${v.u.host} », puis compare l’ID.`)) return;
    if (e.type === 'en-key') { if (e.name === v.u.host) { st.key = true; S.coach('L’ID correspond ? Tape la clé sur l’écran bleu.'); } else S.coach('L’ID ne correspond pas : ce n’est pas la clé de ce PC.'); }
    if (e.type === 'bl-unlock') { if (e.ok) { st.ok = true; S.coach('Débloqué ✓'); } else S.coach('Clé refusée : recopie-la chiffre par chiffre (les tirets sont facultatifs).'); }
  },
  objectives: [exObj('choose', 'Vérifie d’abord l’identité.', 'La rappeler au numéro de l’annuaire.'), openEn('Sur ton PC : '), { text: 'Trouve la clé qui correspond à l’ID affiché.', solution: (v) => `${PATH_KEY[v.route].join(' › ')}.`, hints: ['L’ID est écrit en bas de l’écran bleu.', 'Entra › Clés de récupération BitLocker, ou Appareils.'], done: (e, v) => e.type === 'en-key' && e.name === v.u.host }, { text: 'Tape la clé sur l’écran bleu.', solution: 'Recopie les 48 chiffres, puis Entrée.', hints: ['Les tirets ne comptent pas.'], done: (e) => e.type === 'bl-unlock' && e.ok }],
  lesson: () => ['D’abord vérifier l’identité.', 'La clé par son ID, dans Entra.', 'La taper ou la dicter.'],
  flemme: () => 'Identité, ID, clé.',
});

// ========== 5. Inventaire et garantie ==========
const inventaire = mission({
  id: 'poste-z7-inventaire', island: 'poste', zone: 7, n: 5, minutes: 11,
  title: 'Le registre du parc',
  words: ['inventaire', 'garantie'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Préparer le budget', 'La direction prépare le budget : quels postes sont HORS GARANTIE (à remplacer en priorité) ? Regarde dans NinjaOne, colonne « Fin de garantie ».', 'Lire l’inventaire, repérer les PC hors garantie.', 'La liste des PC à remplacer est prête.'),
  intro: () => '🧭 L’INVENTAIRE : chaque PC avec son numéro de série, son modèle, sa date d’achat et sa FIN DE GARANTIE. Un PC hors garantie qui tombe en panne coûte cher : on le remplace en priorité. NinjaOne remonte tout ça automatiquement.',
  schema: () => flow([['📋', 'Inventaire', ''], ['📅', 'Fin de garantie', ''], ['🔴', 'Hors garantie', 'à remplacer']], 2),
  kid: () => 'L’inventaire dit quels PC existent, à qui ils sont et jusqu’à quand ils sont garantis. Il sert à prévoir les remplacements. Réparer un PC hors garantie coûte parfois plus cher que de le changer.',
  compare: () => [
    ['📒', 'L’inventaire', 'La liste des appareils de NinjaOne, avec modèle et âge.'],
    ['📅', 'La garantie', 'La date jusqu’à laquelle le fabricant répare gratuitement.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['En rouge : garantie finie.', 'Détails de la fiche : série, modèle, date d’achat.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const m = ptModel(v, (x) => { x.warrantyCol = true; });
    const past = m.devices.filter((d) => d.warrantyPast);
    return wrap(ptDesk({ S, v, pc: tech(v), model: m }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '🔴 Hors garantie', questions: [{ q: 'Combien de postes sont hors garantie ?', a: [String(past.length)], ph: 'un nombre', why: `Ceux en rouge : ${past.map((d) => d.name).join(', ')}.` }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Menu « Appareils » : la colonne « Fin de garantie ».')) return;
    if (e.type === 'nj-page' && e.page === 'devices') S.coach('Compte les dates en rouge.');
  },
  objectives: [openNj('Sur ton PC : '), { text: 'Ouvre la liste des appareils.', solution: 'Menu « Appareils ».', hints: ['Le menu de gauche.'], done: (e) => e.type === 'nj-page' && e.page === 'devices' }, exObj('ask', 'Compte les postes hors garantie.', 'Les dates en rouge.')],
  lesson: () => ['Inventaire : série, modèle, achat, garantie.', 'Hors garantie : à remplacer en priorité.'],
  flemme: () => 'Appareils, colonne garantie.',
});

// ========== 6. Boss : le portable perdu ==========
const boss = mission({
  id: 'poste-z7-boss', island: 'poste', zone: 7, n: 6, minutes: 16, boss: true,
  title: 'Le portable perdu',
  words: ['bitlocker', 'entra', 'inventaire'],
  variant: () => ptVariant(),
  ticket: (v) => tk(v, 'Portable oublié dans le train', `J’ai oublié mon portable (${v.u.host}) dans le train ce matin. Je suis désolé·e… Mes fichiers clients sont dessus !`, 'Vérifier qu’il est chiffré, le désactiver dans Entra, noter le numéro d’inventaire pour la déclaration.', 'Les données sont protégées, le PC est bloqué, la déclaration est prête.', v.u.full),
  intro: () => '👑 Un portable perdu : 1) il est chiffré ? (une clé BitLocker existe dans Entra = le disque est illisible) ; 2) on le DÉSACTIVE dans Entra (plus personne ne peut s’y connecter) ; 3) on note son numéro d’inventaire et de série pour la déclaration de perte. Et on rassure la personne.',
  schema: (v, st) => flow([['🔐', 'Chiffré ?', st.key ? '✓' : ''], ['⊘', 'Désactiver', st.off ? '✓' : ''], ['📋', 'Inventaire', st.inv ? '✓' : '']], st.inv ? 2 : st.off ? 1 : 0),
  kid: () => 'Un portable perdu demande trois actions rapides. Vérifier que le disque était chiffré, donc illisible. Désactiver l’appareil dans Entra pour couper ses accès. Noter le numéro d’inventaire et de série pour la déclaration.',
  compare: () => [
    ['🔐', 'La clé BitLocker existe', 'Bon signe : elle n’est enregistrée que si le chiffrement a été préparé. On confirme avec l’état du disque dans NinjaOne.'],
    ['⊘', 'Désactiver dans Entra', 'Le PC ne peut plus servir à se connecter.'],
    ['📋', 'Le numéro d’inventaire', 'Pour l’assurance et la plainte.'],
  ],
  paths: () => [PATH_EN, PATH_NJ],
  notes: () => ['Désactiver, pas supprimer : si on le retrouve, on le réactive.', 'Changer aussi le mot de passe de la personne par sécurité.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const m = ptModel(v); const d = m.devices.find((x) => x.id === v.u.id); d.online = false; d.lastSeen = 'ce matin 07:42';
    return wrap(ptDesk({ S, v, pc: tech(v), model: m, entra: entraModel(v) }).el,
      ex(S, [{ id: 'ask', kind: 'ask', title: '📋 La déclaration', questions: [{ q: `Le numéro d’inventaire du portable ${de2(v.u.first)} :`, a: [d.fields['Numéro d’inventaire']], ph: 'INV-…', why: 'NinjaOne › la fiche › Champs personnalisés.' }, { q: 'Son numéro de série :', a: [d.serial], ph: 'série', why: 'NinjaOne › la fiche › Détails (ou Vue d’ensemble).' }] }]));
  },
  react(e, v, st, S) {
    if (e.type === 'en-key' && e.name === v.u.host) { st.key = true; S.coach('Une clé existe : le disque est chiffré, les fichiers sont illisibles ✓ Maintenant, désactive l’appareil.'); }
    if (e.type === 'en-enable' && e.name === v.u.host && !e.enabled) { st.off = true; S.coach('Désactivé ✓ Plus personne ne peut s’y connecter.'); }
    if (e.type === 'en-delete') S.coach('Supprimer, c’est perdre la clé BitLocker ! Désactiver suffit.');
    if (e.type === 'ex-done') st.inv = true;
  },
  objectives: [
    { text: 'Dans Entra, vérifie qu’une clé BitLocker existe pour ce portable.', solution: (v) => `Entra › Appareils › ${v.u.host} › Afficher la clé de récupération.`, hints: ['Ouvre Entra depuis Edge.', 'La fiche de l’appareil : section BitLocker.'], done: (e, v) => e.type === 'en-key' && e.name === v.u.host },
    { text: 'Désactive l’appareil dans Entra.', solution: (v) => `Entra › Appareils › ${v.u.host} › ⊘ Désactiver.`, hints: ['Désactiver, pas supprimer.'], done: (e, v) => e.type === 'en-enable' && e.name === v.u.host && !e.enabled },
    exObj('ask', 'Note l’inventaire et la série pour la déclaration.', 'Dans NinjaOne, sur la fiche du portable.'),
  ],
  lesson: () => ['Chiffré = données protégées.', 'Désactiver dans Entra (pas supprimer).', 'Inventaire et série pour la déclaration.'],
  flemme: () => 'Clé ? Désactiver. Noter.',
});

export const POSTE_Z7 = [pourquoi, activer, cle, recup, inventaire, boss];
