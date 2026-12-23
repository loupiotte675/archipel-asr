// Île Poste de travail · Zone 2 · Joindre à Microsoft Entra : joindre le PC, vérifier (dsregcmd /status),
// le PC hybride, « votre organisation a désactivé cet appareil », retirer un PC, et le boss « trois PC, trois états ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM } from './support-common.js';
import { h, flow, exObj, de2, ptVariant, ptDesk, newPC, entraModel, openEn, enCoach, setObj, wayOk, PATH_WORK, PATH_EN, PATH_DSREG } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const W_PC = (v) => `Sur le PC de ${v.u.first} (${v.u.host})`;
const userPC = (v, o = {}) => newPC(v, { host: v.u.host, user: 'technicien', ...o });
// Vérifier la jonction sur le PC : Paramètres (clic) ou dsregcmd /status (raccourci).
const checkObj = (txt = 'Vérifie la jonction') => ({
  text: (v) => (v.route === 'clic' ? `${txt} : Paramètres › Comptes › Accès professionnel ou scolaire.` : `${txt} : dsregcmd /status dans l’invite de commandes.`),
  solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Comptes › Accès professionnel ou scolaire.' : '⊞ Windows + R › cmd › dsregcmd /status'),
  hints: [(v) => (v.route === 'clic' ? 'Paramètres › Comptes.' : '⊞ Windows + R › cmd.'), (v) => (v.route === 'clic' ? '« Accès professionnel ou scolaire ».' : 'dsregcmd /status')],
  done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'work' && wayOk(e.via, 'clic') : e.type === 'dsreg'),
});
const joinObj = {
  text: (v) => `Joins le PC à Microsoft Entra avec le compte de ${v.u.first}.`,
  solution: (v) => `Joindre cet appareil à Microsoft Entra ID › ${v.u.mail} › ${v.u.pass} › Suivant › Joindre › Terminé.`,
  hints: ['Le bouton « Joindre cet appareil à Microsoft Entra ID » (pas « Connecter »).', (v) => `Le compte : ${v.u.mail}, le mot de passe est dans le ticket.`],
  done: (e, v) => e.type === 'en-join' && e.ok && e.email === v.u.mail,
};
function joinCoach(e, v, st, S) {
  if (e.type === 'set-page' && e.page === 'work') { S.coach('Touche « Joindre cet appareil à Microsoft Entra ID ».'); return true; }
  if (e.type === 'en-join' && !e.ok) { S.coach(e.err === 'compte' ? `L’adresse doit être celle de Microsoft 365 : ${v.u.mail}.` : 'Mot de passe incorrect : relis le ticket.'); return true; }
  if (e.type === 'en-join' && e.ok) { S.coach('Joint ✓ Le PC apparaît maintenant dans le portail Entra, et l’utilisateur se connectera avec son compte Microsoft 365.'); return true; }
  return false;
}
const enDevObj = (name, txt) => ({ text: txt || ((v) => `Dans le portail Entra, ouvre l’appareil ${name(v)}.`), solution: (v) => `Appareils › Rechercher « ${name(v)} » › la ligne.`, hints: ['Le menu « Appareils » à gauche.', (v) => `Cherche « ${name(v)} ».`], done: (e, v) => e.type === 'en-dev' && e.name === name(v) });

// ========== 1. Joindre le PC à Entra ==========
const joindre = mission({
  id: 'poste-z2-joindre', island: 'poste', zone: 2, n: 1, minutes: 11,
  title: 'Joindre le PC à Entra',
  words: ['entra'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u.host, category: 'Poste › Préparation', subject: `Joindre le PC de ${v.u.full}`, message: `Le PC ${v.u.host} est prêt. Joins-le à Microsoft Entra avec le compte de ${v.u.first} : ${v.u.mail}, mot de passe provisoire ${v.u.pass} (il le changera à sa première connexion).`, short: 'Joindre le PC à Entra avec le compte de l’utilisateur.', solved: `${v.u.first} pourra se connecter avec son compte Microsoft 365.` }),
  intro: () => '🧭 JOINDRE un PC à Microsoft Entra : le PC devient « de l’entreprise ». L’utilisateur s’y connecte avec son compte Microsoft 365 (prenom.nom@entreprise.fr), et l’entreprise peut gérer le PC. Attention : « Connecter » ajoute juste un compte ; « Joindre cet appareil » joint le PC.',
  schema: (v, st) => flow([['💻', v.u.host, ''], ['🔐', v.u.mail, ''], ['☁️', 'Entra', st.ok ? 'joint ✓' : '']], st.ok ? 2 : 1),
  kid: () => 'Joindre un PC à Entra ID l’inscrit dans l’annuaire en ligne de l’entreprise. La personne ouvre alors sa session avec son adresse professionnelle. Attention au bouton « Connecter » seul : il ajoute un compte au PC, mais ne le joint pas.',
  compare: () => [
    ['☁️', 'Joindre le PC', 'Paramètres › Comptes › Accès professionnel ou scolaire › « Joindre cet appareil à Microsoft Entra ID ».'],
    ['📧', 'prenom.nom@entreprise.fr', 'Le compte professionnel utilisé pour joindre le PC, puis pour ouvrir la session.'],
    ['⚠️', '« Connecter » seul', 'Le PC est seulement « inscrit » : la session Windows ne change pas.'],
  ],
  paths: () => [PATH_WORK],
  notes: () => ['Le compte : celui de Microsoft 365, jamais un compte personnel.', 'Pour joindre, il faut le mot de passe de l’utilisateur ou un compte autorisé.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) { return ptDesk({ S, v, pc: userPC(v) }).el; },
  react(e, v, st, S) {
    if (e.type === 'set-page' && e.page === 'work' && !wayOk(e.via, v.route) && e.via) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Aujourd’hui on clique : Paramètres › Comptes › Accès professionnel ou scolaire.' : 'Ça marche aussi ! Aujourd’hui le raccourci : ⊞ Windows + R › ms-settings:workplace.'); return; }
    if (joinCoach(e, v, st, S)) { if (e.type === 'en-join' && e.ok) st.ok = true; }
  },
  objectives: [setObj('work', '« Accès professionnel ou scolaire »', PATH_WORK), joinObj],
  lesson: () => ['Paramètres › Comptes › Accès professionnel ou scolaire.', '« Joindre cet appareil à Microsoft Entra ID » (pas « Connecter »).', 'Raccourci : ms-settings:workplace.'],
  flemme: () => 'ms-settings:workplace › Joindre.',
});

// ========== 2. Vérifier la jonction ==========
const verifier = mission({
  id: 'poste-z2-dsreg', island: 'poste', zone: 2, n: 2, minutes: 11,
  title: 'Vérifier la jonction',
  words: ['dsregcmd', 'entra'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u.host, category: 'Poste › Vérification', subject: `Le PC de ${v.u.full} est-il bien joint ?`, message: `On m’a dit que le PC ${v.u.host} était joint à Entra. Vérifie sur le PC, puis vérifie qu’il apparaît bien dans le portail Entra, et dis-moi qui en est le propriétaire.`, short: 'Vérifier sur le PC, puis dans le portail Entra.', solved: 'Le PC est bien joint, des deux côtés.' }),
  intro: () => '🧭 On vérifie TOUJOURS des deux côtés : sur le PC (Paramètres, ou dsregcmd /status : AzureAdJoined YES) et dans le portail Microsoft Entra (Appareils : le PC doit y être, « Activé : Oui »).',
  schema: (v, st) => flow([['💻', 'Le PC', st.pc ? 'YES ✓' : ''], ['☁️', 'Le portail Entra', st.portal ? '✓' : '']], st.portal ? 1 : 0),
  kid: () => 'Pour vérifier la jonction, on regarde des deux côtés. Sur le PC, dsregcmd /status dit s’il est joint. Dans le portail Entra, la fiche du PC doit exister et être activée. Si l’un des deux manque, l’accès aux services peut être refusé.',
  compare: () => [
    ['⌨️', 'dsregcmd /status', 'AzureAdJoined : YES = le PC est joint à Entra.'],
    ['📋', 'Le portail Entra', 'Appareils › Tous les appareils : le PC est listé et « Activé ».'],
  ],
  paths: () => [PATH_DSREG, PATH_EN],
  notes: () => ['AzureAdJoined : YES = joint à Entra.', 'TenantName : le nom de l’organisation.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) {
    const d = ptDesk({ S, v, pc: userPC(v, { entra: { joined: true, user: v.u.mail, deviceId: '5e2c9a14-7b3d-4f8e-a1c6-0d9b8e7f6a5c' } }), entra: entraModel(v) });
    return wrap(d.el, ex(S, [{ id: 'ask', kind: 'ask', title: '☁️ La jonction', questions: [{ q: 'Le nom de l’organisation (TenantName / « Connecté à … ») :', a: ['Entreprise'], ph: 'nom', why: 'dsregcmd › TenantName, ou Paramètres › « Connecté à Entreprise ».' }, { q: 'Le propriétaire de l’appareil dans le portail :', a: [v.u.mail], ph: 'adresse', why: 'Portail Entra › Appareils › le PC › Propriétaire.' }] }]));
  },
  react(e, v, st, S) {
    if (enCoach(e, v, st, S, `Menu « Appareils », puis cherche ${v.u.host}.`)) return;
    if (e.type === 'dsreg') { st.pc = true; S.coach('AzureAdJoined : YES ✓ et TenantName : Entreprise. Maintenant, le portail Entra.'); }
    if (e.type === 'set-page' && e.page === 'work') { st.pc = true; S.coach('« Connecté à Entreprise via Microsoft Entra ID » ✓ Maintenant, le portail Entra.'); }
    if (e.type === 'en-dev' && e.name === v.u.host) { st.portal = true; S.coach('Le voilà : Activé Oui, joint à Microsoft Entra. Note le propriétaire.'); }
  },
  objectives: [checkObj('Sur le PC, vérifie la jonction'), openEn('Ensuite : '), enDevObj((v) => v.u.host), exObj('ask', 'Note l’organisation et le propriétaire.', (v) => `Entreprise ; ${v.u.mail}`)],
  lesson: () => ['Sur le PC : dsregcmd /status (AzureAdJoined YES).', 'Dans le portail Entra : Appareils › le PC.', 'On vérifie des deux côtés.'],
  flemme: () => 'dsregcmd /status, puis le portail.',
});

// ========== 3. Le PC hybride ==========
const hybride = mission({
  id: 'poste-z2-hybride', island: 'poste', zone: 2, n: 3, minutes: 11,
  title: 'Le PC à deux badges',
  words: ['hybride', 'domaine', 'dsregcmd'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u2.host, category: 'Poste › Vérification', subject: `${v.u2.host} : domaine ou Entra ?`, message: `${v.u2.full} se connecte avec ENTREPRISE\\${v.u2.login} au bureau, mais Teams le connecte tout seul. Son PC est joint à quoi ? Vérifie sur le PC, puis le type de jointure dans le portail.`, short: 'Reconnaître un PC hybride sur le PC et dans le portail.', solved: 'C’est un PC hybride : domaine ET Entra.' }),
  intro: () => '🧭 Un PC HYBRIDE est joint au domaine Active Directory (ENTREPRISE\\nom au démarrage) ET connu d’Entra (Microsoft 365 le reconnaît). dsregcmd : DomainJoined YES et AzureAdJoined YES. Portail : « Joint à Microsoft Entra hybride ». On ne le « déconnecte » pas depuis les Paramètres.',
  schema: () => flow([['🏢', 'Domaine', 'DomainJoined'], ['☁️', 'Entra', 'AzureAdJoined'], ['🏢☁️', 'Hybride', 'les deux']], 2),
  kid: () => 'Un PC hybride est joint au domaine du bureau et connu d’Entra en même temps. C’est courant dans les entreprises qui passent peu à peu au cloud. La personne garde ses lecteurs réseau et se connecte aussi à Microsoft 365 sans retaper son mot de passe.',
  compare: () => [
    ['🏢', 'DomainJoined YES', 'Joint à Active Directory.'],
    ['☁️', 'AzureAdJoined YES', 'Joint à Entra ID.'],
    ['🔗', 'Hybride', 'Les deux lignes sont à YES.'],
  ],
  paths: () => [PATH_DSREG, PATH_EN],
  notes: () => ['Un PC hybride se retire du domaine par sysdm.cpl, pas depuis « Accès professionnel ».', 'DomainName : ENTREPRISE.'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le PC de ${v.u2.first} (${v.u2.host})`,
  state: () => ({}),
  sim(v, S) {
    const m = entraModel(v); m.devices.find((d) => d.id === v.u2.id).join = 'hybrid';
    const d = ptDesk({ S, v, pc: newPC(v, { host: v.u2.host, entra: { joined: true, domain: true, user: v.u2.mail, deviceId: '9a8b7c6d-1e2f-4a3b-8c9d-0e1f2a3b4c5d' } }), entra: m });
    return wrap(d.el, ex(S, [{ id: 'ask', kind: 'ask', title: '🏢☁️ Le type', questions: [{ q: 'DomainJoined, c’est YES ou NO ?', a: ['YES', 'oui'], ph: 'YES / NO', why: 'Le PC est au domaine ENTREPRISE.' }, { q: 'Le type de jointure écrit dans le portail :', a: ['Joint à Microsoft Entra hybride', 'hybride', 'Microsoft Entra hybride'], ph: 'Joint à …', why: 'Portail › Appareils › le PC › Type de jointure.' }] }]));
  },
  react(e, v, st, S) {
    if (enCoach(e, v, st, S, `Menu « Appareils », puis ${v.u2.host}.`)) return;
    if (e.type === 'dsreg') S.coach('AzureAdJoined YES et DomainJoined YES : joint aux deux annuaires.');
    if (e.type === 'set-page' && e.page === 'work') S.coach('« Joint au domaine et à Entra (hybride) ».');
  },
  objectives: [checkObj('Sur le PC, regarde la jonction'), openEn('Ensuite : '), enDevObj((v) => v.u2.host), exObj('ask', 'Note DomainJoined et le type de jointure.', 'YES ; Joint à Microsoft Entra hybride.')],
  lesson: () => ['Hybride = domaine + Entra.', 'dsregcmd : DomainJoined YES, AzureAdJoined YES.', 'Portail : « Joint à Microsoft Entra hybride ».'],
  flemme: () => 'Les deux YES = hybride.',
});

// ========== 4. Appareil désactivé ==========
const desactive = mission({
  id: 'poste-z2-desactive', island: 'poste', zone: 2, n: 4, minutes: 12,
  title: '« Votre organisation a désactivé cet appareil »',
  words: ['entra'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Poste › Connexion', subject: 'Je ne peux plus me connecter', message: '« Votre organisation a désactivé cet appareil. Code 135011. » C’est le PC qu’on m’a rendu après la réparation de l’écran. Je ne peux plus ouvrir Teams ni Outlook.', short: 'Trouver le PC désactivé dans le portail Entra et le réactiver.', solved: 'L’appareil est réactivé : tout remarche.' }),
  intro: () => '🧭 Quand un PC part en réparation (ou est perdu), on le DÉSACTIVE dans Entra : plus personne ne peut s’y connecter avec un compte de l’entreprise. Au retour, il faut le RÉACTIVER, sinon : « Votre organisation a désactivé cet appareil » (code 135011).',
  schema: (v, st) => flow([['⛔', 'Activé : Non', ''], ['☁️', 'Portail Entra', ''], ['✅', 'Activer', st.ok ? '✓' : '']], st.ok ? 2 : 0, st.ok ? -1 : 0),
  kid: () => 'Un appareil désactivé dans Entra ne peut plus servir à se connecter aux services de l’entreprise. Message : « Votre organisation a désactivé cet appareil ». On le réactive dans le portail si le PC est bien retrouvé et sûr. Désactiver est réversible, supprimer ne l’est pas.',
  compare: () => [
    ['⛔', 'Désactiver', 'Bloque l’appareil, garde sa fiche et ses clés.'],
    ['✅', 'Activer', 'Rétablit l’accès, parfois après quelques minutes.'],
    ['🗑️', 'Supprimer', 'Efface la fiche, et la clé BitLocker avec : à ne pas faire par erreur.'],
  ],
  paths: () => [PATH_EN, PATH_DSREG],
  notes: () => ['Désactiver ≠ supprimer : désactiver se défait en un clic.', 'Le code 135011 = appareil désactivé dans Entra.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) {
    const pc = userPC(v, { entra: { joined: true, user: v.u.mail, disabled: true, deviceId: '3c4d5e6f-7a8b-4c9d-9e0f-1a2b3c4d5e6f' } });
    const m = entraModel(v); const dv = m.devices.find((d) => d.id === v.u.id); dv.enabled = false; dv.last = 'il y a 12 jours';
    dv.onEnable = (on) => { pc.entra.disabled = !on; S.st.pt?.set?.refresh(); };
    return ptDesk({ S, v, pc, entra: m }).el;
  },
  react(e, v, st, S) {
    if (enCoach(e, v, st, S, `Cherche ${v.u.host} dans « Appareils » : regarde la colonne « Activé ».`)) return;
    if (e.type === 'en-dev' && e.name === v.u.host) S.coach('« Activé : Non » : c’est lui. Touche « ✔ Activer ».');
    if (e.type === 'en-enable' && e.name === v.u.host && e.enabled) { st.ok = true; S.coach(`Réactivé ✓ Vérifie sur le PC : ${v.route === 'clic' ? 'Paramètres › Comptes › Accès professionnel' : 'dsregcmd /status (DeviceAuthStatus : SUCCESS)'}.`); }
    if (e.type === 'en-delete') S.coach('Oh non, supprimé ! Il faudrait maintenant re-joindre le PC. Désactivé se règle avec « Activer ».');
  },
  objectives: [openEn('Sur le PC : '), enDevObj((v) => v.u.host), { text: 'Réactive l’appareil.', solution: '✔ Activer.', hints: ['Un bouton en haut de la fiche.', '« ✔ Activer » (surtout pas Supprimer).'], done: (e, v) => e.type === 'en-enable' && e.name === v.u.host && e.enabled }, { ...checkObj('Vérifie sur le PC'), done: (e, v, st) => st.ok && (v.route === 'clic' ? e.type === 'set-page' && e.page === 'work' && wayOk(e.via, 'clic') : e.type === 'dsreg' && !e.disabled) }],
  lesson: () => ['135011 = appareil désactivé dans Entra.', 'Portail › Appareils › le PC › Activer.', 'Désactiver ≠ supprimer.'],
  flemme: () => 'Entra › Appareils › Activer.',
});

// ========== 5. Retirer un PC ==========
const retirer = mission({
  id: 'poste-z2-retirer', island: 'poste', zone: 2, n: 5, minutes: 12,
  title: 'Retirer un PC d’Entra',
  words: ['entra', 'effacer'],
  variant: () => ptVariant(),
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u3.host, category: 'Poste › Retrait', subject: `Ancien PC de ${v.u3.full}`, message: `${v.u3.full} a reçu un nouveau PC. L’ancien, ${v.u3.host}, va servir de PC de prêt : retire-le d’Entra sur le PC lui-même (le compte « technicien » est administrateur local), puis supprime sa fiche dans le portail.`, short: 'Déconnecter le PC d’Entra, puis supprimer la fiche dans le portail.', solved: 'Le PC est libre, et le portail est propre.' }),
  intro: () => '🧭 Retirer un PC d’Entra : sur le PC, Paramètres › Accès professionnel › le compte › Déconnecter (il faut connaître un compte administrateur LOCAL, sinon on ne peut plus ouvrir de session !). Puis, dans le portail, on SUPPRIME la fiche de l’appareil pour garder la liste propre.',
  schema: (v, st) => flow([['💻', 'Déconnecter', st.leave ? '✓' : ''], ['☁️', 'Supprimer la fiche', st.del ? '✓' : '']], st.del ? 1 : 0),
  kid: () => 'Quand un PC quitte l’entreprise, il y a deux gestes : le déconnecter dans Windows, et supprimer sa fiche dans Entra. Avant, on vérifie qu’un compte administrateur local existe. Sans lui, plus personne ne peut ouvrir de session.',
  compare: () => [
    ['💻', 'Déconnecter', 'Paramètres › Accès professionnel ou scolaire.'],
    ['📋', 'Supprimer la fiche', 'Portail Entra › Appareils. Sinon, l’annuaire se remplit de PC qui n’existent plus.'],
    ['🔑', 'L’administrateur local', 'Le compte qui permet d’ouvrir le PC après la déconnexion.'],
  ],
  paths: () => [PATH_WORK, PATH_EN],
  notes: () => ['Avant de déconnecter : un compte administrateur local connu (ici « technicien »).', 'Un PC hybride : on passe par sysdm.cpl (retirer du domaine).'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur l’ancien PC de ${v.u3.first} (${v.u3.host})`,
  state: () => ({}),
  sim(v, S) {
    const pc = newPC(v, { host: v.u3.host, entra: { joined: true, user: v.u3.mail, deviceId: '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b' } });
    const m = entraModel(v); const dv = m.devices.find((d) => d.id === v.u3.id); dv.join = 'entra';
    return ptDesk({ S, v, pc, entra: m }).el;
  },
  react(e, v, st, S) {
    if (e.type === 'set-page' && e.page === 'work') S.coach('Touche la ligne « Connecté à Entreprise… », puis « Déconnecter ».');
    if (e.type === 'en-leave') { st.leave = true; S.coach('Déconnecté ✓ Maintenant, le portail Entra : supprime la fiche.'); }
    if (enCoach(e, v, st, S, `Cherche ${v.u3.host} dans « Appareils ».`)) return;
    if (e.type === 'en-delete' && e.name === v.u3.host) { st.del = true; S.coach('Fiche supprimée ✓ Le portail est propre.'); }
    if (e.type === 'en-delete' && e.name !== v.u3.host) S.coach(`Oups ! « ${e.name} » n’était pas le bon PC. On ne supprime QUE ${v.u3.host}.`);
    if (e.type === 'en-enable' && !e.enabled) S.coach('Désactiver ne suffit pas ici : le PC ne reviendra pas, on supprime sa fiche.');
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Sur le PC, ouvre Paramètres › Comptes › Accès professionnel ou scolaire et déconnecte le compte.' : 'Sur le PC, ouvre ms-settings:workplace et déconnecte le compte.'), solution: (v) => `${v.route === 'clic' ? '⊞ Démarrer › Paramètres › Comptes › Accès professionnel ou scolaire' : '⊞ Windows + R › ms-settings:workplace'} › la ligne Entreprise › Déconnecter › Oui.`, hints: ['Touche la ligne « Connecté à Entreprise… ».', '« Déconnecter » puis « Oui ».'], done: (e) => e.type === 'en-leave' },
    openEn('Puis : '),
    { text: (v) => `Supprime la fiche de ${v.u3.host} dans le portail.`, solution: (v) => `Appareils › ${v.u3.host} › 🗑 Supprimer › Oui.`, hints: ['Le bouton « 🗑 Supprimer » dans la fiche.', 'Confirme avec « Oui ».'], done: (e, v) => e.type === 'en-delete' && e.name === v.u3.host },
  ],
  lesson: () => ['Sur le PC : Accès professionnel › Déconnecter (avec un admin local connu).', 'Dans le portail : supprimer la fiche.', 'Un PC hybride : sysdm.cpl.'],
  flemme: () => 'Déconnecter, puis supprimer la fiche.',
});

// ========== 6. Boss : trois PC, trois états ==========
const boss = mission({
  id: 'poste-z2-boss', island: 'poste', zone: 2, n: 6, minutes: 18, boss: true,
  title: 'Trois PC, trois états',
  words: ['entra', 'hybride', 'dsregcmd'],
  variant: () => { const v = ptVariant(); v.old = `PC-${v.u3.code}-20`; return v; },
  ticket: (v) => ({ from: SAM, service: 'Équipe technique', host: v.u.host, category: 'Poste › Entra', subject: 'Le grand ménage dans Entra', message: `Trois choses : 1) ${v.u2.full} voit « Votre organisation a désactivé cet appareil » sur ${v.u2.host} (revenu de réparation). 2) ${v.old}, l’ancien PC de ${v.u3.full}, a été recyclé il y a trois mois : sa fiche traîne encore. 3) Le PC neuf de ${v.u.full} (${v.u.host}, celui devant toi) n’est pas joint : mot de passe provisoire ${v.u.pass}.`, short: 'Réactiver, supprimer, joindre.', solved: 'Entra est propre et les trois PC sont dans le bon état.' }),
  intro: () => '👑 Trois PC, trois remèdes : réactiver, supprimer, joindre. Le portail Entra montre les états ; le PC devant toi se joint par les Paramètres.',
  schema: (v, st) => flow([['🔓', v.u2.host, st.a ? 'activé ✓' : ''], ['🗑️', v.old, st.b ? 'supprimé ✓' : ''], ['☁️', v.u.host, st.c ? 'joint ✓' : '']], st.c ? 2 : st.b ? 1 : 0),
  kid: () => 'Trois PC, trois situations. Un PC retrouvé se réactive, un PC parti se supprime, un PC neuf se joint. L’état affiché dans le portail Entra dit quoi faire. Agir sans le lire, c’est risquer de supprimer un PC encore utilisé.',
  compare: () => [
    ['✅', 'Activer', 'Un appareil désactivé, de nouveau utilisé.'],
    ['🗑️', 'Supprimer', 'Un appareil qui n’existe plus.'],
    ['☁️', 'Joindre', 'Un PC neuf.'],
  ],
  paths: () => [PATH_EN, PATH_WORK],
  notes: () => ['« Activé : Non » = désactivé.', 'Une activité vieille de 90 jours et plus = un PC qui ne revient pas.'],
  start: () => 'Aller au PC →',
  where: (v) => `Sur le PC neuf de ${v.u.first} (${v.u.host})`,
  state: () => ({}),
  sim(v, S) {
    const m = entraModel(v);
    m.devices = m.devices.filter((d) => d.id !== v.u.id);
    m.devices.find((d) => d.id === v.u2.id).enabled = false;
    m.devices.push({ id: 'old', name: v.old, enabled: true, join: 'entra', owner: v.u3.mail, last: 'il y a 94 jours', deviceId: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', bl: { keyId: 'A1B2C3D4', key: '111111-222222-333333-444444-555555-666666-777777-888888', date: '04/09/2022' } });
    return ptDesk({ S, v, pc: userPC(v), entra: m }).el;
  },
  react(e, v, st, S) {
    if (enCoach(e, v, st, S, 'Regarde la liste « Appareils » : la colonne « Activé » et la colonne « Activité ».')) return;
    if (joinCoach(e, v, st, S)) { if (e.type === 'en-join' && e.ok) st.c = true; return; }
    if (e.type === 'en-enable' && e.name === v.u2.host && e.enabled) { st.a = true; S.coach(`${v.u2.host} réactivé ✓`); }
    if (e.type === 'en-delete' && e.name === v.old) { st.b = true; S.coach(`${v.old} supprimé ✓`); }
    if (e.type === 'en-delete' && e.name !== v.old) S.coach(`« ${e.name} » ne devait pas être supprimé !`);
  },
  objectives: [
    { text: (v) => `Réactive ${v.u2.host} dans le portail Entra.`, solution: (v) => `Edge › Entra › Appareils › ${v.u2.host} › ✔ Activer.`, hints: ['« Activé : Non ».', '« ✔ Activer ».'], done: (e, v) => e.type === 'en-enable' && e.name === v.u2.host && e.enabled },
    { text: (v) => `Supprime la fiche de ${v.old}.`, solution: (v) => `Appareils › ${v.old} › 🗑 Supprimer › Oui.`, hints: ['Activité : il y a 94 jours.', '« 🗑 Supprimer », puis « Oui ».'], done: (e, v) => e.type === 'en-delete' && e.name === v.old },
    { ...joinObj, text: (v) => `Joins ${v.u.host} à Entra avec le compte de ${v.u.first}.` },
  ],
  lesson: () => ['Revenu de réparation : Activer.', 'Recyclé : Supprimer.', 'Neuf : Joindre (Paramètres › Accès professionnel).'],
  flemme: () => 'Activer, supprimer, joindre.',
});

export const POSTE_Z2 = [joindre, verifier, hybride, desactive, retirer, boss];
