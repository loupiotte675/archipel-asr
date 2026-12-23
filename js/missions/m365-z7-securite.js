// Île Microsoft 365 · Zone 7 · Sécurité : l'hameçonnage signalé, le transfert externe bloqué (5.7.520), la règle
// cachée, l'accès conditionnel, le score de sécurité, et le boss « le compte piraté ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, flow, exObj, pick, rint, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, addRule } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Sécurité';
const at = (u) => `Le PC de ${u.first} (${u.host})`;
let mid = 500, sid = 900;
const mk = (from, to, subject, status = 'ok', o = {}) => ({ id: ++mid, date: o.date || `22/12 ${String(rint(8, 11)).padStart(2, '0')}:${String(rint(0, 59)).padStart(2, '0')}`, from, to, subject, status, ...o });
const sg = (upn, o = {}) => ({ id: ++sid, date: `${o.d || '22/12'} ${o.at || `0${rint(7, 9)}:${rint(10, 59)}`}`, upn, app: o.app || 'Office 365', ip: o.ip || `86.${rint(200, 250)}.${rint(1, 254)}.${rint(1, 254)}`, city: o.city || pick(['Nantes', 'Rennes', 'Angers']), country: o.country || 'France', code: o.code || 0, mfa: o.mfa || 'Réussie (Authenticator)' });
const EXT = ['boite.perso.example', 'mail-gratuit.example', 'webmail-libre.example'];
const PHISH = ['Votre boîte est pleine : validez votre compte', 'Document partagé avec vous : Facture_2026.pdf', 'Action requise : mot de passe expiré'];
// Une connexion PowerShell Exchange (pour les règles cachées) : les deux chemins passent par là.
const exoPs = (pre = '') => ({ text: `${pre}Ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-ExchangeOnline`, solution: '⊞ Windows + R › powershell › Connect-ExchangeOnline', hints: ['Les règles cachées ne se voient pas dans les portails : PowerShell.'], done: (e) => e.type === 'ps-exo' });
const ruleObjs = (who) => [
  { text: (v) => `Liste les règles de la boîte de ${who(v).first}.`, solution: (v) => `Get-InboxRule -Mailbox ${who(v).upn}`, hints: ['Get-InboxRule -Mailbox adresse'], done: (e, v) => e.type === 'x-rules' && e.upn === who(v).upn },
  { text: 'Supprime la règle qui transfère les mails vers l’extérieur.', solution: (v) => `Remove-InboxRule -Mailbox ${who(v).upn} -Identity "${v.rname}"`, hints: ['Le nom de la règle est dans la colonne Name : mets-le entre guillemets.', '-Identity "nom de la règle"'], done: (e, v) => e.type === 'o-rule-del' && e.fwd === v.fwd },
];

// ========== 1. L'hameçonnage signalé ==========
const phish = mission({
  id: 'm365-z7-phish', island: 'm365', zone: 7, n: 1, minutes: 12,
  title: 'Le faux mail chez tout le monde',
  words: ['hameconnage', 'defender'],
  variant: () => { const v = m3Variant(); v.ph = pick(PHISH); v.n = rint(8, 14); return v; },
  ticket: (v) => tk(v, CAT, 'Mail bizarre', `J’ai reçu un mail « ${v.ph} » avec un lien. Je n’ai pas cliqué, je l’ai signalé avec le bouton « Signaler ». Mes collègues l’ont reçu aussi !`, 'Retrouver le signalement, supprimer le mail de toutes les boîtes.', 'Le faux mail a disparu de toutes les boîtes.', v.u),
  intro: () => '🧭 L’HAMEÇONNAGE (phishing) : un faux mail qui imite un service connu pour voler un mot de passe. Quand un utilisateur le SIGNALE (bouton « Signaler » d’Outlook), il arrive dans Defender › Soumissions. Là, « Supprimer partout » l’efface de TOUTES les boîtes qui l’ont reçu, d’un coup.',
  schema: () => flow([['📣', 'Signalé', ''], ['🛡', 'Defender', ''], ['🗑', 'Supprimé partout', '']], -1),
  kid: () => 'Le phishing est un faux mail qui cherche à voler un mot de passe. Quand une personne le signale, d’autres l’ont sûrement reçu. L’administrateur le retrouve dans toutes les boîtes et le supprime partout, puis cherche qui a cliqué.',
  compare: () => [
    ['📣', 'Signaler', 'Le bouton « Signaler » d’Outlook prévient l’équipe.'],
    ['🧹', 'Supprimer partout', 'Portail Defender : une seule action pour toutes les boîtes.'],
  ],
  paths: () => [pathOf('def', 'submissions', ['Soumissions'])],
  notes: () => ['Si quelqu’un a cliqué ET tapé son mot de passe : on le change tout de suite (et on coupe ses sessions).', 'On ne supprime que le vrai faux mail : un mail légitime signalé par erreur reste.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'signs', kind: 'sort', title: '🎣 Vrai ou faux mail ?', cats: [{ id: 'bad', label: '🚩 Signe d’hameçonnage' }, { id: 'ok', label: '✅ Normal' }], items: [
      { t: 'L’expéditeur est « support@micros0ft-securite.example »', cat: 'bad', why: 'Faux nom de domaine (un zéro à la place du o).' },
      { t: '« Votre compte sera supprimé dans 1 heure ! »', cat: 'bad', why: 'L’urgence pour faire paniquer.' },
      { t: 'Un lien « Se connecter » qui demande ton mot de passe', cat: 'bad', why: 'Le but : voler le mot de passe.' },
      { t: 'Le planning de l’équipe envoyé par ta responsable, sans lien', cat: 'ok', why: 'Expéditeur connu, rien à saisir.' }] }]),
      m3Desk({ S, v, T: m3Tenant(v, (t) => { t.mails = [mk('alerte@securite-compte.example', v.u.upn, v.ph, 'ok', { reported: true, copies: v.n }), mk('rh@entreprise.fr', v.u2.upn, 'Planning des congés de février', 'ok', { reported: true, copies: 1 })]; }), sites: ['def'], def: { pages: ['submissions', 'quarantine'] } }).el);
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'def', 'Menu de gauche : Soumissions.')) return; if (e.type === 'd-purge' && e.id === st.T.mails[1].id) S.coach('Oups : le planning des congés était un vrai mail (signalé par erreur).'); },
  objectives: [exObj('signs', 'Trie les signes d’hameçonnage.', 'Faux domaine, urgence, lien qui demande le mot de passe = hameçonnage.'), goObj('def', 'submissions', 'Soumissions'),
    { text: (v) => `Supprime partout le mail « ${v.ph} » (pas le mail légitime).`, solution: (v) => `Ligne « ${v.ph} » › Supprimer partout.`, hints: ['Regarde l’expéditeur : lequel est extérieur et suspect ?'], done: (e, v, st) => e.type === 'd-purge' && e.id === st.T.mails[0].id }],
  lesson: () => ['Signalé → Defender › Soumissions.', 'Supprimer partout = toutes les boîtes.'],
  flemme: () => 'Retrouver, supprimer partout, vérifier qui a cliqué.',
});

const traceObj = (who) => ({ text: (v) => (v.route === 'clic' ? `Centre Exchange › Suivi des messages : cherche les envois de ${who(v).first}.` : `PowerShell : Connect-ExchangeOnline puis Get-MessageTraceV2 -SenderAddress ${who(v).upn}`), solution: (v) => (v.route === 'clic' ? `Edge › ★ Exchange › Suivi des messages › Expéditeur : ${who(v).upn} › Rechercher.` : `Connect-ExchangeOnline puis Get-MessageTraceV2 -SenderAddress ${who(v).upn}`), hints: [(v) => (v.route === 'clic' ? 'Le favori Exchange, menu Suivi des messages.' : 'Get-MessageTraceV2 -SenderAddress …')], done: (e, v) => e.type === 'x-trace' && (e.from || '').includes(who(v).upn) && (v.route === 'clic') === (e.via !== 'ps') });
// ========== 2. Le transfert bloqué (5.7.520) ==========
const transfert = mission({
  id: 'm365-z7-transfert', island: 'm365', zone: 7, n: 2, minutes: 13,
  title: 'Le transfert refusé',
  words: ['ndr', 'defender'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Les factures n’arrivent plus chez le comptable', `La direction a validé : les mails reçus par ${v.u.full} doivent être transférés automatiquement à notre cabinet comptable (cabinet@compta-plus.example). Le transfert est réglé sur la boîte, mais le cabinet ne reçoit rien et ${v.u.first} reçoit des messages d’erreur.`, 'Trouver le code d’erreur, autoriser le transfert pour CETTE boîte seulement.', 'Le cabinet reçoit les factures, et seulement pour cette boîte.', v.u2),
  intro: () => '🧭 Par défaut, Microsoft 365 BLOQUE le transfert automatique vers l’extérieur (code 5.7.520) : c’est le premier truc d’un pirate qui vole une boîte. Quand c’est voulu et validé, on crée une STRATÉGIE ANTI-SPAM SORTANTE pour CETTE boîte seulement, avec le transfert « Activé ». On ne touche jamais à la stratégie par défaut (elle protège tout le monde).',
  schema: (v, st) => flow([['🔎', 'Suivi', st.code ? '5.7.520' : ''], ['🚦', 'Stratégie pour 1 boîte', st.pol ? '✓' : '']], st.pol ? 1 : st.code ? 0 : -1),
  kid: () => 'Microsoft bloque par défaut le transfert automatique des mails vers l’extérieur. C’est une protection : un pirate s’en sert pour copier les messages. Si une seule boîte en a vraiment besoin, on crée une exception pour elle. On ne change pas la règle de tous.',
  compare: () => [
    ['📜', 'Stratégie par défaut', 'S’applique à tout le monde : on la laisse bloquée.'],
    ['✉️', 'Stratégie pour une boîte', 'Autorise le transfert pour cette adresse seulement.'],
  ],
  paths: (v) => [{ goal: 'Le suivi', clic: ['Edge', 'favori ★ Exchange', 'Suivi des messages'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-ExchangeOnline', `Get-MessageTraceV2 -SenderAddress ${v.u.upn}`] }, pathOf('def', 'outbound', ['Stratégies anti-spam', '＋ Créer une stratégie (sortant)'])],
  notes: () => ['Le transfert doit être validé par écrit : on envoie des mails de l’entreprise dehors.', 'Une boîte qui transfère vers l’extérieur sans raison = boîte peut-être piratée (voir la règle cachée).'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) { return wrap(ex(S, [{ id: 'code', kind: 'ask', title: '🔢 Le code', questions: [{ q: 'Quel code d’erreur le suivi des messages donne-t-il pour le transfert ?', a: ['5.7.520'], ph: '5.x.x', why: '5.7.520 = transfert externe bloqué par la stratégie sortante.' }] }]),
    m3Desk({ S, v, T: m3Tenant(v, (t) => { t.mails = [mk('factures@fournisseur-delta.example', v.u.upn, 'Facture F-' + rint(1000, 9999), 'ok', { date: '22/12 09:02' }), mk(v.u.upn, 'cabinet@compta-plus.example', 'TR: Facture F-' + rint(1000, 9999), 'fail', { date: '22/12 09:02', code: '5.7.520' }), mk(v.u.upn, 'cabinet@compta-plus.example', 'TR: Relance de paiement', 'fail', { date: '21/12 16:20', code: '5.7.520' })]; }), sites: ['exo', 'def'], def: { pages: ['outbound', 'quarantine'] } }).el); },
  react(e, v, st, S) { if (v.route === 'clic' && m3Coach(e, v, st, S, 'exo', 'Commence par le Suivi des messages.')) return; if (e.type === 'ex-done' && e.id === 'code') { st.code = true; S.coach('5.7.520 : la stratégie sortante bloque. Direction Defender › Stratégies anti-spam.'); } if (e.type === 'd-policy') { if (e.users !== v.u.upn) S.coach(`La stratégie doit s’appliquer à la boîte de ${v.u.first} seulement.`); else if (e.fwd !== 'on') S.coach('Il faut le transfert « Activé » dans cette stratégie.'); else st.pol = true; } },
  objectives: [traceObj((v) => v.u), exObj('code', 'Note le code d’erreur.', '5.7.520.'), goObj('def', 'outbound', 'Stratégies anti-spam'),
    { text: (v) => `Crée une stratégie sortante pour la boîte de ${v.u.first} seulement, transfert « Activé ».`, solution: (v) => `＋ Créer une stratégie (sortant) › nom « Transfert ${v.u.last} » › Utilisateurs : ${v.u.full} › Activé › Créer.`, hints: ['Le bouton « ＋ Créer une stratégie (sortant) ».', 'Règles de transfert automatique : « Activé ».'], done: (e, v) => e.type === 'd-policy' && e.users === v.u.upn && e.fwd === 'on' }],
  lesson: () => ['5.7.520 = transfert externe bloqué.', 'Exception = une stratégie pour une boîte.', 'Ne jamais ouvrir la stratégie par défaut.'],
  flemme: () => 'Une stratégie pour cette boîte, pas pour tous.',
});

// ========== 3. La règle cachée ==========
const regle = mission({
  id: 'm365-z7-regle', island: 'm365', zone: 7, n: 3, minutes: 12,
  title: 'La règle cachée',
  words: ['hameconnage', 'exchange'],
  variant: () => { const v = m3Variant(); v.fwd = `${pick(['r.martin', 'contact77', 'service.dossiers'])}@${pick(EXT)}`; v.rname = pick(['.', '..', 'Archive']); return v; },
  ticket: (v) => tk(v, CAT, 'Mails qui disparaissent', `Depuis lundi, certains mails que je devrais recevoir n’arrivent jamais dans ma boîte de réception, et ils ne sont pas non plus dans les éléments supprimés. La semaine dernière j’avais cliqué sur un lien « document partagé » un peu bizarre…`, 'Trouver et supprimer la règle qui détourne les mails.', 'Plus aucun mail ne part en douce.', v.u2),
  intro: () => '🧭 Un pirate qui a volé un mot de passe crée souvent une RÈGLE DE BOÎTE DE RÉCEPTION discrète : « tous les messages → transférer vers mon adresse, puis supprimer ». Son nom est souvent vide ou « . » pour passer inaperçu. On la voit dans Outlook (Fichier › Gérer les règles et alertes) ou en PowerShell : Get-InboxRule, puis Remove-InboxRule.',
  schema: (v, st) => flow([['🔎', 'Lister les règles', st.seen ? '✓' : ''], ['🗑', 'Supprimer la règle', st.del ? '✓' : ''], ['🔑', 'Changer le mot de passe', '']], st.del ? 1 : st.seen ? 0 : -1),
  kid: () => 'Après avoir volé un compte, un pirate crée souvent une règle de messagerie. Elle transfère les mails vers lui ou cache les réponses dans un dossier peu visible. Changer le mot de passe ne supprime pas cette règle : il faut la chercher.',
  compare: () => [
    ['🕵️', 'La règle cachée', 'Nom vide ou bizarre, transfert vers une adresse inconnue.'],
    ['🧹', 'Supprimer la règle', 'Puis changer le mot de passe et révoquer les sessions.'],
  ],
  paths: (v) => [{ goal: 'Dans Outlook (au PC de l’utilisateur)', clic: ['⊞ Démarrer', 'Outlook', 'Fichier', 'Gérer les règles et alertes', '🗑 Supprimer la règle'], raccourci: ['(PowerShell sur ton PC)'] }, { goal: 'En PowerShell (ton PC)', clic: ['(Outlook)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-ExchangeOnline', `Get-InboxRule -Mailbox ${v.u2.upn}`, 'Remove-InboxRule -Mailbox … -Identity "…"'] }],
  notes: () => ['Après : changer le mot de passe et couper les sessions (le pirate a peut-être encore l’accès).', 'Une règle qui transfère vers l’extérieur, c’est presque toujours un piratage.'],
  start: () => 'Aller au PC →',
  where: (v) => (v.route === 'clic' ? at(v.u2) : W_TECH),
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { const u = t.find(v.u2.upn); addRule(u, { name: 'Newsletter', from: 'news@infolettre.example', folder: 'Boîte de réception' }); addRule(u, { name: v.rname, fwd: v.fwd, del: true }); });
    return wrap(ex(S, [{ id: 'after', kind: 'choose', title: '🧠 Et ensuite ?', questions: [{ q: 'La règle est supprimée. Que faut-il faire aussi ?', options: [{ t: 'Changer son mot de passe et couper ses sessions', ok: true, f: 'Oui : le pirate a sûrement encore le mot de passe.' }, { t: 'Rien, c’est réglé', f: 'Non : le pirate pourrait recréer la règle.' }] }] }]),
      v.route === 'clic' ? m3Desk({ S, v, T, sites: [], host: v.u2.host, outlook: { me: v.u2.upn, msgs: [] } }).el : m3Desk({ S, v, T, sites: [] }).el);
  },
  react(e, v, st, S) {
    if (v.route === 'raccourci') { if (e.type === 'app-open' && e.id === 'ps' && !st.ps) { st.ps = true; S.coach('Connect-ExchangeOnline, puis Get-InboxRule -Mailbox …'); } if (e.type === 'x-rules') { st.seen = true; S.coach(`Regarde la colonne Description : une règle transfère vers ${v.fwd.split('@')[1]}…`); } }
    else if (e.type === 'o-fpage' && e.page === 'rules') { st.seen = true; S.coach('Une des règles transfère tout vers une adresse extérieure…'); }
    if (e.type === 'o-rule-del') { if (e.fwd === v.fwd) st.del = true; else S.coach('Celle-là était une vraie règle de rangement : remets-la plus tard. La règle dangereuse est celle qui TRANSFÈRE.'); }
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Au PC de l’utilisateur : ouvre Outlook (⊞ Démarrer › Outlook).' : 'Sur ton PC : ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-ExchangeOnline'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Outlook.' : '⊞ Windows + R › powershell › Connect-ExchangeOnline'), hints: [(v) => (v.route === 'clic' ? 'Outlook est dans le menu Démarrer, à la lettre O.' : 'Les règles cachées se voient en PowerShell.')], done: (e, v) => (v.route === 'clic' ? e.type === 'app-open' && e.id === 'outlook' : e.type === 'ps-exo') },
    { text: (v) => (v.route === 'clic' ? 'Ouvre Fichier › Gérer les règles et alertes.' : `Liste les règles de la boîte de ${v.u2.first}.`), solution: (v) => (v.route === 'clic' ? 'Fichier › Gérer les règles et alertes.' : `Get-InboxRule -Mailbox ${v.u2.upn}`), hints: [(v) => (v.route === 'clic' ? 'Le bouton « Fichier », puis la carte « Règles et alertes ».' : 'Get-InboxRule -Mailbox adresse')], done: (e, v) => (v.route === 'clic' ? e.type === 'o-fpage' && e.page === 'rules' : e.type === 'x-rules' && e.upn === v.u2.upn) },
    { text: 'Supprime la règle qui transfère les mails vers l’extérieur (pas la règle de rangement).', solution: (v) => (v.route === 'clic' ? 'La règle « Tous les messages → transférer à … » › 🗑 Supprimer la règle.' : `Remove-InboxRule -Mailbox ${v.u2.upn} -Identity "${v.rname}"`), hints: [(v) => (v.route === 'clic' ? 'Celle qui TRANSFÈRE vers une adresse extérieure.' : 'Le nom est dans la colonne Name : mets-le entre guillemets dans -Identity.')], done: (e, v) => e.type === 'o-rule-del' && e.fwd === v.fwd },
    exObj('after', 'Réponds : et ensuite ?', 'Changer le mot de passe et couper les sessions.'),
  ],
  lesson: () => ['Règle qui transfère dehors = piratage.', 'Outlook › Règles, ou Get-InboxRule.', 'Puis mot de passe + sessions.'],
  flemme: () => 'Chercher et supprimer la règle.',
});

// ========== 4. L'accès conditionnel ==========
const CA_MFA = 'Exiger la MFA pour tous les utilisateurs';
const ca = mission({
  id: 'm365-z7-ca', island: 'm365', zone: 7, n: 4, minutes: 12,
  title: 'Allumer la règle MFA',
  words: ['accesconditionnel', 'mfa', 'entra'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Activer la MFA obligatoire', `La stratégie « ${CA_MFA} » tourne en « Rapport seul » depuis 2 semaines sans problème. Avant de l’activer, vérifie quel compte en est exclu (on ne doit jamais s’enfermer dehors), puis active-la.`, 'Vérifier l’exclusion, activer la stratégie.', 'La MFA est obligatoire pour tout le monde.', v.u),
  intro: () => '🧭 L’ACCÈS CONDITIONNEL (Entra) : des règles « SI … ALORS … ». SI quelqu’un se connecte ALORS exiger la MFA ; SI ça vient d’un pays à risque ALORS bloquer. « RAPPORT SEUL » : la règle observe sans bloquer (pour tester). On EXCLUT toujours le compte de secours (urgence), pour ne jamais s’enfermer dehors si la MFA tombe en panne.',
  schema: () => flow([['❓', 'SI qui / d’où', ''], ['➡️', 'ALORS', 'MFA ou blocage'], ['🆘', 'Sauf', 'compte de secours']], -1),
  kid: () => 'L’accès conditionnel pose des conditions à la connexion, comme « MFA obligatoire pour tous ». Une erreur peut bloquer tout le monde, administrateurs compris. On garde donc un compte de secours exclu de la règle, et on la teste d’abord en mode « Rapport seul ».',
  compare: () => [
    ['🔐', 'La règle MFA', 'Entra › Accès conditionnel. MFA = deux preuves pour se connecter.'],
    ['🆘', 'Le compte de secours exclu', 'Il permet d’entrer si la règle bloque tout le monde.'],
    ['👀', 'Rapport seul', 'La règle est évaluée sans être appliquée : on voit qui serait bloqué.'],
  ],
  paths: () => [pathOf('entra', 'ca', ['Accès conditionnel'])],
  notes: () => ['Le compte de secours a un mot de passe très long, gardé hors ligne en lieu sûr, et on surveille ses connexions.', 'Toujours tester en « Rapport seul » avant d’activer.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'excl', kind: 'ask', title: '🆘 L’exclusion', questions: [{ q: 'Quel compte est exclu de la stratégie MFA ? (son adresse)', a: ['urgence@entreprise.onmicrosoft.com'], ph: '…@…', why: 'Le compte de secours, pour ne jamais être bloqué dehors.' }] }]),
      m3Desk({ S, v, T: m3Tenant(v, (t) => { t.ca = [{ name: CA_MFA, state: 'report', users: 'Tous les utilisateurs', excl: 'urgence@entreprise.onmicrosoft.com', apps: 'Toutes les ressources', grant: 'Exiger l’authentification multifacteur' }, { name: 'Bloquer les connexions hors d’Europe', state: 'on', users: 'Tous les utilisateurs', excl: 'urgence@entreprise.onmicrosoft.com', cond: 'Emplacements : hors d’Europe', grant: 'Bloquer l’accès' }]; }), sites: ['entra'] }).el);
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'entra', 'Menu de gauche : Accès conditionnel.')) return; if (e.type === 'm3-ca-open' && e.name === CA_MFA) S.coach('Regarde la ligne « Exclus ».'); if (e.type === 'm3-ca' && e.name !== CA_MFA) S.coach('Pas cette stratégie : celle de la MFA.'); },
  objectives: [goObj('entra', 'ca', 'Accès conditionnel'), exObj('excl', 'Trouve le compte exclu.', 'urgence@entreprise.onmicrosoft.com.'),
    { text: `Active la stratégie « ${CA_MFA} ».`, solution: `${CA_MFA} › Activer la stratégie : Activé › Enregistrer.`, hints: ['Ouvre la stratégie, puis le menu « Activer la stratégie ».'], done: (e) => e.type === 'm3-ca' && e.name === CA_MFA && e.state === 'on' }],
  lesson: () => ['SI … ALORS …', 'Rapport seul avant d’activer.', 'Toujours exclure le compte de secours.'],
  flemme: () => 'Exclure le compte de secours, rapport seul, puis activer.',
});

// ========== 5. Le score de sécurité ==========
const score = mission({
  id: 'm365-z7-score', island: 'm365', zone: 7, n: 5, minutes: 11,
  title: 'Gagner des points',
  words: ['defender', 'mfa'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Améliorer le score de sécurité', 'Le score de sécurité est bas. Planifie les 2 actions recommandées qui rapportent le PLUS de points. Les autres, on en parlera en réunion.', 'Trouver les 2 actions qui rapportent le plus, les planifier.', 'Les 2 actions les plus utiles sont prévues.', v.u),
  intro: () => '🧭 Le SCORE DE SÉCURITÉ (Defender) : une note en % et une liste d’actions recommandées, chacune avec des points. On commence par celles qui rapportent le plus (souvent : MFA pour les admins, bloquer les vieux protocoles). Toutes les actions ne sont pas bonnes pour l’entreprise : on réfléchit avant.',
  schema: () => flow([['📊', 'Le score', '%'], ['📝', 'Les actions', '+ points'], ['📅', 'Planifier', '']], -1),
  kid: () => 'Le degré de sécurisation (Secure Score) note la configuration du tenant. Il propose une liste d’actions avec les points gagnés. On commence par celles qui rapportent beaucoup et gênent peu les utilisateurs. Un bon score réduit le risque, il ne le supprime pas.',
  compare: () => [
    ['📊', 'Le score', 'Portail Defender › Degré de sécurisation.'],
    ['📝', 'Les actions', 'Chaque action explique comment faire et ce que ça change pour les utilisateurs.'],
  ],
  paths: () => [pathOf('def', 'score', ['Score de sécurité'])],
  notes: () => ['Forcer le changement de mot de passe tous les mois est déconseillé aujourd’hui : les gens choisissent alors des mots de passe faibles ou les écrivent sur un papier.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(ex(S, [{ id: 'pw', kind: 'choose', title: '🔑 Bonne idée ?', questions: [{ q: 'Forcer tout le monde à changer de mot de passe tous les 30 jours :', options: [{ t: 'Mauvaise idée : les gens choisissent des mots de passe faibles ou les notent', ok: true, f: 'Oui : mieux vaut un mot de passe long + la MFA.' }, { t: 'Très bonne idée', f: 'Non : c’est déconseillé aujourd’hui (mots de passe faibles ou notés sur papier).' }] }] }]),
      m3Desk({ S, v, T: m3Tenant(v, (t) => { t.score = [{ id: 'pwexp', name: 'Faire expirer les mots de passe tous les 30 jours', pts: 1 }, { id: 'legacy', name: 'Bloquer l’authentification héritée (anciens protocoles)', pts: 8 }, { id: 'share', name: 'Désactiver le partage avec les invités', pts: 3 }, { id: 'mfaadm', name: 'Exiger la MFA pour les rôles d’administration', pts: 10 }, { id: 'audit', name: 'Activer la stratégie de rétention des journaux', pts: 2 }]; }), sites: ['def'], def: { pages: ['score', 'quarantine'] } }).el);
  },
  react(e, v, st, S) { if (m3Coach(e, v, st, S, 'def', 'Menu de gauche : Score de sécurité.')) return; if (e.type === 'd-score' && !['legacy', 'mfaadm'].includes(e.id)) S.coach('Celle-là rapporte peu : compare la colonne Points.'); },
  objectives: [exObj('pw', 'Réponds à la question sur les mots de passe.', 'Mauvaise idée.'), goObj('def', 'score', 'Score de sécurité'),
    { text: 'Planifie les 2 actions qui rapportent le plus de points.', solution: '« Exiger la MFA pour les rôles d’administration » (+10) et « Bloquer l’authentification héritée » (+8) › Planifier.', hints: ['Compare la colonne Points.'], done: (e, v, st) => e.type === 'd-score' && ['legacy', 'mfaadm'].every((id) => st.T.score.find((a) => a.id === id).done) }],
  lesson: () => ['Score = note + actions.', 'Commencer par ce qui rapporte le plus.', 'Réfléchir avant d’appliquer.'],
  flemme: () => 'Degré de sécurisation › actions recommandées.',
});

// ========== 6. Boss : le compte piraté ==========
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'admin' || e.via === 'entra' : e.via === 'ps');
const boss = mission({
  id: 'm365-z7-boss', island: 'm365', zone: 7, n: 6, minutes: 20, boss: true,
  title: 'Le compte piraté',
  words: ['hameconnage', 'sessions', 'journalconnexion'],
  variant: () => { const v = m3Variant(); v.fwd = `${pick(['dossiers.factures', 'info.compta'])}@${pick(EXT)}`; v.rname = pick(['.', '..']); v.ph = pick(PHISH); v.n = rint(20, 40); v.cty = pick([['Lagos', 'Nigeria'], ['Bucarest', 'Roumanie'], ['São Paulo', 'Brésil']]); return v; },
  ticket: (v) => tk(v, CAT, 'URGENT : des clients reçoivent des mails bizarres de ma part', `Plusieurs clients et collègues m’appellent : ils ont reçu de ma part un mail « ${v.ph} » que je n’ai jamais envoyé ! Je ne comprends pas.`, 'Confirmer le piratage, couper l’accès, nettoyer la boîte, effacer le faux mail.', `Le compte de ${v.u2.first} est sécurisé et nettoyé.`, v.u2),
  intro: () => '👑 Un compte piraté, dans l’ordre : 1) CONFIRMER (Entra › journaux de connexion : une connexion réussie depuis un pays étrange). 2) COUPER : bloquer la connexion, changer le mot de passe, révoquer les sessions. 3) NETTOYER : la règle cachée (PowerShell Exchange). 4) EFFACER le faux mail envoyé (Defender › Soumissions). Puis on débloque l’utilisateur avec son nouveau mot de passe.',
  schema: (v, st) => flow([['🔎', 'Confirmer', st.c ? '✓' : ''], ['✂️', 'Couper', st.cut ? '✓' : ''], ['🧹', 'Nettoyer', st.r ? '✓' : ''], ['🗑', 'Effacer', st.p ? '✓' : '']], [st.c, st.cut, st.r, st.p].filter(Boolean).length - 1),
  kid: () => 'Un compte piraté se traite dans un ordre précis. On confirme avec les journaux, on coupe l’accès, on nettoie ce que le pirate a laissé, puis on prévient. Si on change seulement le mot de passe, ses sessions et ses règles restent actives.',
  compare: () => [
    ['📒', 'Journaux de connexion', 'Une connexion depuis un pays inhabituel.'],
    ['🔐', 'Mot de passe + sessions', 'Les deux : sinon il reste connecté.'],
    ['🕵️', 'La règle cachée', 'Transfert ou suppression de mails créés par le pirate.'],
  ],
  paths: (v) => [pathOf('entra', 'signins', ['Journaux de connexion']), { goal: 'Couper', clic: ['Admin Microsoft 365', 'l’utilisateur', '🚫 Bloquer', '🔑 Réinitialiser', 'Se déconnecter de toutes les sessions'], raccourci: ['powershell', 'Connect-MgGraph', 'Update-MgUser -AccountEnabled:$false', 'Update-MgUser -PasswordProfile …', 'Revoke-MgUserSignInSession'] }, { goal: 'Nettoyer', clic: ['powershell', 'Connect-ExchangeOnline', `Get-InboxRule -Mailbox ${v.u2.upn}`, 'Remove-InboxRule'], raccourci: ['(pareil)'] }, pathOf('def', 'submissions', ['Soumissions', 'Supprimer partout'])],
  notes: () => ['Ne débloque qu’après avoir tout nettoyé, et donne le nouveau mot de passe de vive voix.', 'Prévenir les clients qui ont reçu le faux mail.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { const u = t.find(v.u2.upn); addRule(u, { name: v.rname, fwd: v.fwd, del: true });
      t.signins = [sg(v.u.upn), sg(v.u2.upn, { d: '20/12', at: '08:41' }), sg(v.u2.upn, { at: '03:12', city: v.cty[0], country: v.cty[1], ip: `102.${rint(64, 120)}.${rint(1, 254)}.${rint(1, 254)}`, app: 'Office 365 Exchange Online' }), sg(v.u3.upn), sg(v.u2.upn, { at: '08:55' })];
      t.mails = [mk(v.u2.upn, `${v.n} destinataires`, v.ph, 'ok', { reported: true, copies: v.n, date: '22/12 03:20' })]; });
    return m3Desk({ S, v, T, sites: ['admin', 'entra', 'def'], def: { pages: ['submissions', 'quarantine'] } }).el;
  },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'entra', 'Commence par confirmer : Entra › Journaux de connexion.')) return;
    if (e.type === 'm3-signin') { if (st.T.signins.find((x) => x.id === e.id)?.country === v.cty[1]) { st.c = true; S.coach(`Connexion réussie depuis ${v.cty[0]} à 3 h du matin : c’est bien un piratage. Coupe l’accès !`); } }
    if (e.type === 'm3-reset' && e.upn === v.u2.upn) st.reset = true; if (e.type === 'm3-signout' && e.upn === v.u2.upn) st.out = true; st.cut = !!(st.T.find(v.u2.upn)?.blocked && st.reset && st.out);
    if (e.type === 'o-rule-del' && e.fwd === v.fwd) st.r = true; if (e.type === 'd-purge') st.p = true;
  },
  objectives: [
    { text: (v) => `Confirme le piratage : trouve la connexion suspecte de ${v.u2.first} (Entra › Journaux de connexion).`, solution: (v) => `Entra › Journaux de connexion › la ligne de ${v.u2.full} à ${v.cty[0]}.`, hints: ['Une connexion réussie, la nuit, depuis l’étranger.'], done: (e, v, st) => e.type === 'm3-signin' && st.T.signins.find((x) => x.id === e.id)?.country === v.cty[1] },
    { text: (v) => `Bloque la connexion de ${v.u2.first}.`, solution: (v) => (v.route === 'clic' ? `Admin › ${v.u2.full} › 🚫 Bloquer la connexion.` : `Connect-MgGraph puis Update-MgUser -UserId ${v.u2.upn} -AccountEnabled:$false`), hints: [(v) => (v.route === 'clic' ? 'Admin Microsoft 365 › Utilisateurs actifs.' : 'PowerShell : Connect-MgGraph.')], done: (e, v) => e.type === 'm3-block' && e.upn === v.u2.upn && e.blocked && viaOk(e, v) },
    { text: 'Change son mot de passe.', solution: (v) => (v.route === 'clic' ? '🔑 Réinitialiser le mot de passe.' : `Update-MgUser -UserId ${v.u2.upn} -PasswordProfile @{Password="…"; ForceChangePasswordNextSignIn=$true}`), hints: ['Le pirate connaît l’ancien.'], done: (e, v) => e.type === 'm3-reset' && e.upn === v.u2.upn && viaOk(e, v) },
    { text: 'Coupe toutes ses sessions.', solution: (v) => (v.route === 'clic' ? 'Onglet Compte › Se déconnecter de toutes les sessions.' : `Revoke-MgUserSignInSession -UserId ${v.u2.upn}`), hints: ['Sinon le pirate reste connecté.'], done: (e, v) => e.type === 'm3-signout' && e.upn === v.u2.upn && viaOk(e, v) },
    exoPs('Nettoie : '), ...ruleObjs((v) => v.u2),
    { text: (v) => `Supprime partout le faux mail « ${v.ph} ».`, solution: 'Defender › Soumissions › Supprimer partout.', hints: ['Il a été signalé par des collègues.'], done: (e) => e.type === 'd-purge' },
  ],
  lesson: () => ['Confirmer, couper, nettoyer, effacer.', 'Règle cachée : Get-InboxRule.', 'Débloquer seulement à la fin.'],
  flemme: () => 'Journaux, couper, nettoyer, prévenir.',
});

export const M365_Z7 = [phish, transfert, regle, ca, score, boss];
