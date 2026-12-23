// Île Microsoft 365 · Zone 5 · Le mail n'arrive pas : suivre un message, lire un NDR, la quarantaine, les enregistrements
// DNS de la messagerie, le SPF qui casse, et le boss « les mails du nouveau logiciel partent en spam ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { STATUS } from '../sim/m365mail.js';
import { h, flow, exObj, pick, rint, m3Variant, m3Tenant, m3Desk, goObj, m3Coach, tk, W_TECH, pathOf, urlOf } from './m365-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => exercises(S, list).el;
const CAT = 'Messagerie';
let mid = 0;
const mk = (from, to, subject, status = 'ok', o = {}) => ({ id: ++mid, date: o.date || `${rint(19, 21)}/12 ${String(rint(8, 17)).padStart(2, '0')}:${String(rint(0, 59)).padStart(2, '0')}`, from, to, subject, status, ...o });
const noise = (v) => [mk(v.u3.upn, 'compta@fournisseur-un.example', 'Règlement facture 2291'), mk('newsletter@infolettre.example', v.u.upn, 'Les nouveautés'), mk(v.u2.upn, v.u.upn, 'Réunion jeudi'), mk('sam.durand@entreprise.fr', v.u3.upn, 'Planning')];
const SPF_OK = (val, inc) => /^v=spf1\s/.test(val) && val.includes('include:spf.protection.outlook.com') && val.includes(`include:${inc}`) && /[-~]all$/.test(val.trim());
const viaPs = (e, v) => (v.route === 'clic' ? e.via === 'eac' : e.via === 'ps');
// Suivi des messages : clic = centre Exchange › Suivi des messages ; raccourci = PowerShell Get-MessageTraceV2.
const traceTool = () => {
  const g = goObj('exo', 'trace', 'Suivi des messages');
  return { text: (v) => (v.route === 'clic' ? g.text(v) : 'Ouvre PowerShell (⊞ Windows + R › powershell) et connecte-toi : Connect-ExchangeOnline'), solution: (v) => (v.route === 'clic' ? g.solution(v) : '⊞ Windows + R › powershell, puis Connect-ExchangeOnline'),
    hints: [(v) => (v.route === 'clic' ? 'Edge, favori « ★ Exchange », puis « Suivi des messages ».' : '⊞ Windows + R › powershell.')], done: (e, v, st) => (v.route === 'clic' ? g.done(e, v, st) : e.type === 'ps-exo') };
};
const traceSearch = (who, label) => ({
  text: (v) => (v.route === 'clic' ? `Cherche les messages envoyés par ${label(v)}.` : `Cherche ses messages : Get-MessageTraceV2 -SenderAddress ${who(v)}`),
  solution: (v) => (v.route === 'clic' ? `Expéditeur : ${who(v)} › Rechercher.` : `Get-MessageTraceV2 -SenderAddress ${who(v)}`),
  hints: [(v) => `L’adresse de l’expéditeur : ${who(v)}`],
  done: (e, v) => e.type === 'x-trace' && e.n > 0 && e.from && who(v).includes(e.from) && viaPs(e, v),
});
const coach5 = (e, v, st, S, site, hello) => {
  if (v.route === 'raccourci' && site === 'exo') {
    if (e.type === 'app-open' && e.id === 'edge') { S.coach('Aujourd’hui, on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
    if (e.type === 'ps-exo') { S.coach('Connecté ✓ Maintenant Get-MessageTraceV2 -SenderAddress …'); return true; }
    return false;
  }
  return m3Coach(e, v, st, S, site, hello);
};

// ========== 1. Suivre un message ==========
const suivi = mission({
  id: 'm365-z5-suivi', island: 'm365', zone: 5, n: 1, minutes: 11,
  title: 'Le devis jamais reçu',
  words: ['exchange'],
  variant: () => ({ ...m3Variant(), st5: pick(['ok', 'spam']) }),
  ticket: (v) => tk(v, CAT, 'Mon client n’a pas reçu mon devis', `J’ai envoyé un devis hier à contact@client-alpha.example, et le client dit qu’il n’a rien reçu. Il est parti ou pas ?`, 'Suivre le message, lire son état, répondre.', 'On sait où est le devis.', v.u),
  intro: () => '🧭 Le SUIVI DES MESSAGES (centre Exchange, ou Get-MessageTraceV2) montre ce que chaque mail est devenu : REMIS (bien arrivé chez le serveur du destinataire), REMIS DANS COURRIER INDÉSIRABLE, ÉCHEC (refusé, avec un code), EN QUARANTAINE (retenu chez nous). On ne devine pas : on regarde.',
  schema: () => flow([['🔎', 'Chercher', ''], ['📄', 'L’état', ''], ['💬', 'Répondre', '']], -1),
  kid: () => 'Le suivi des messages montre ce qu’est devenu un mail : remis, refusé, en quarantaine ou classé indésirable. On demande l’expéditeur, le destinataire et l’heure. Avant de dire « le mail est perdu », on regarde ici.',
  compare: () => [
    ['🔎', 'Le suivi des messages', 'Centre Exchange › Flux de messagerie › Suivi des messages.'],
    ['✅', 'Remis', 'Le serveur du destinataire a accepté le mail. S’il ne le voit pas, il cherche dans ses indésirables.'],
  ],
  paths: (v) => [pathOf('exo', 'trace', ['Suivi des messages']), { goal: 'Avec PowerShell', clic: ['(le centre Exchange)'], raccourci: ['⊞ Windows + R', 'powershell', 'Connect-ExchangeOnline', `Get-MessageTraceV2 -SenderAddress ${v.u.upn}`] }],
  notes: () => ['« Remis » veut dire : le serveur du client l’a accepté. Ensuite, c’est chez lui (dossier spam, règle…).', 'Le suivi remonte à 10 jours.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.mails = [...noise(v), mk(v.u.upn, 'contact@client-alpha.example', 'Devis n° D-' + rint(1000, 9999), v.st5, { date: '21/12 16:05', why: v.st5 === 'spam' ? 'Le serveur du client l’a classé comme courrier indésirable.' : '' })]; });
    return wrap(m3Desk({ S, v, T, sites: ['exo'] }).el, ex(S, [
      { id: 'ask', kind: 'ask', title: '📄 L’état du devis', questions: [{ q: 'L’état du message vers contact@client-alpha.example :', a: v.st5 === 'ok' ? ['Remis', 'Delivered'] : ['Remis dans Courrier indésirable', 'Courrier indésirable', 'FilteredAsSpam', 'spam'], ph: 'état', why: 'La colonne État (ou Status en PowerShell).' }] },
      { id: 'say', kind: 'choose', title: '💬 Que réponds-tu ?', questions: [{ q: 'Ta réponse à l’utilisateur :', options: v.st5 === 'ok' ? [{ t: 'Il est bien arrivé chez le client : qu’il regarde ses indésirables et ses filtres', ok: true, f: 'Oui : remis = accepté par son serveur.' }, { t: 'Il faut le renvoyer', f: 'Non : il est arrivé.' }] : [{ t: 'Il est arrivé dans ses courriers indésirables : qu’il regarde ce dossier', ok: true, f: 'Oui.' }, { t: 'Il n’est jamais parti', f: 'Non : il est parti et arrivé.' }] }] }]));
  },
  react(e, v, st, S) { if (coach5(e, v, st, S, 'exo', 'Menu de gauche : Suivi des messages.')) return; if (e.type === 'x-trace' && !e.n) S.coach('Aucun résultat : vérifie l’adresse de l’expéditeur.'); },
  objectives: [traceTool(), traceSearch((v) => v.u.upn, (v) => v.u.full), exObj('ask', 'Note l’état du devis.', 'Colonne État.'), exObj('say', 'Choisis ta réponse.', 'Selon l’état.')],
  lesson: () => ['Suivi des messages : Remis, Indésirable, Échec, Quarantaine.', 'On regarde avant de répondre.'],
  flemme: () => 'Suivi des messages › l’état exact.',
});

// ========== 2. Lire un NDR ==========
const ndr = mission({
  id: 'm365-z5-ndr', island: 'm365', zone: 5, n: 2, minutes: 12,
  title: 'Le message d’erreur',
  words: ['ndr'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Message « Remise impossible »', `J’ai reçu un message « Impossible de remettre le message » quand j’ai écrit à notre client Beta. Je ne comprends pas ce qu’il veut dire.`, 'Lire le code du NDR, trouver la cause.', 'La cause est trouvée : une faute de frappe.', v.u2),
  intro: () => '🧭 Un NDR (rapport de non-remise) revient quand un mail est refusé. Le CODE dit pourquoi : 5.1.1 l’adresse n’existe pas (faute de frappe), 5.2.2 la boîte du destinataire est pleine, 5.7.1 refusé (pas le droit d’écrire à cette adresse), 4.4.7 le serveur ne répond pas. Un code qui commence par 5 = échec définitif ; par 4 = temporaire.',
  schema: () => flow([['📨', 'Le NDR', ''], ['🔢', 'Le code', ''], ['🧠', 'La cause', '']], -1),
  kid: () => 'Un NDR (rapport de non-remise) est le mail d’erreur reçu quand un message n’a pas pu être livré. Il contient un code. Ce code dit si l’adresse est fausse, la boîte pleine ou l’envoi refusé. On demande à la personne de transférer ce message.',
  compare: () => [
    ['↩️', 'Le NDR', '« Votre message n’a pas pu être remis à… »'],
    ['🔢', 'Le code', '5.1.1 ou 5.1.10 : l’adresse n’existe pas. 5.2.2 : boîte pleine. 5.7.x : refus de sécurité.'],
  ],
  paths: (v) => [pathOf('exo', 'trace', ['Suivi des messages', 'la ligne Échec']), { goal: 'Avec PowerShell', clic: ['(le centre Exchange)'], raccourci: ['Connect-ExchangeOnline', `Get-MessageTraceV2 -SenderAddress ${v.u2.upn}`] }],
  notes: () => ['Le NDR que reçoit l’utilisateur contient le même code.', '5.x.x = définitif, 4.x.x = Exchange réessaie.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.mails = [...noise(v), mk(v.u2.upn, 'achats@client-beta.example', 'Commande de janvier', 'ok', { date: '20/12 10:12' }), mk(v.u2.upn, 'achats@clinet-beta.example', 'Commande de janvier (relance)', 'fail', { date: '21/12 15:40', code: '5.1.1' })]; });
    return wrap(m3Desk({ S, v, T, sites: ['exo'] }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '🔢 Quel code ?', cats: [{ id: 'a', label: '5.1.1 Adresse inconnue' }, { id: 'b', label: '5.2.2 Boîte pleine' }, { id: 'c', label: '5.7.1 Refusé' }], items: [
        { t: 'Une lettre de trop dans l’adresse : jean.duponnt@…', cat: 'a', why: 'L’adresse n’existe pas.' }, { t: 'Le collègue est parti, son compte est supprimé', cat: 'a', why: 'Adresse qui n’existe plus.' },
        { t: 'Le client a 50 Go de mails et n’a jamais rien supprimé', cat: 'b', why: 'Boîte pleine.' }, { t: 'La boîte d’un salarié en arrêt depuis longtemps déborde', cat: 'b', why: 'Boîte pleine.' },
        { t: 'Un externe écrit à la liste « Direction » réservée aux internes', cat: 'c', why: 'Refusé : pas autorisé.' }, { t: 'Le serveur du client refuse notre domaine', cat: 'c', why: 'Refusé.' }] },
      { id: 'ask', kind: 'ask', title: '🧠 La cause', questions: [{ q: 'Le code d’erreur :', a: ['5.1.1'], ph: 'x.x.x', why: 'Le détail du message en échec.' }, { q: 'L’adresse mal tapée :', a: ['achats@clinet-beta.example'], ph: 'adresse', why: '« clinet » au lieu de « client ».' }] }]));
  },
  react(e, v, st, S) { if (coach5(e, v, st, S, 'exo', 'Suivi des messages : cherche ses envois.')) return; if (e.type === 'x-trace-open' && e.code) S.coach(`Code ${e.code} : regarde bien l’adresse du destinataire, lettre par lettre.`); },
  objectives: [exObj('sort', 'Range chaque situation sous le bon code.', '5.1.1 adresse ; 5.2.2 pleine ; 5.7.1 refusé.'), traceTool(), traceSearch((v) => v.u2.upn, (v) => v.u2.full), exObj('ask', 'Note le code et l’adresse mal tapée.', '5.1.1 ; achats@clinet-beta.example.')],
  lesson: () => ['NDR = code + raison.', '5.1.1 adresse, 5.2.2 pleine, 5.7.1 refusé.'],
  flemme: () => 'Lire le code du NDR.',
});

// ========== 3. La quarantaine ==========
const quar = mission({
  id: 'm365-z5-quarantaine', island: 'm365', zone: 5, n: 3, minutes: 12,
  title: 'Le mail retenu',
  words: ['quarantaine'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Commande client introuvable', `Notre client Gamma dit qu’il m’a envoyé une commande ce matin (commandes@client-gamma.example), je n’ai rien reçu, même pas dans les indésirables.`, 'Trouver le mail en quarantaine, le libérer, ne pas libérer le dangereux.', 'La commande est arrivée, le virus est supprimé.', v.u3),
  intro: () => '🧭 La QUARANTAINE (portail Microsoft Defender) garde les mails jugés dangereux ou indésirables AVANT qu’ils n’arrivent. On vérifie : un vrai client → LIBÉRER (et signaler le faux positif). Un programme malveillant (facture.pdf.exe…) → JAMAIS libérer : supprimer.',
  schema: (v, st) => flow([['🧪', 'Quarantaine', ''], ['✔', 'Libérer le vrai', st.r ? '✓' : ''], ['🗑', 'Supprimer le faux', st.d ? '✓' : '']], [st.r, st.d].filter(Boolean).length),
  kid: () => 'La quarantaine retient les mails jugés dangereux ou suspects avant qu’ils arrivent. Parfois, un vrai mail y est bloqué. On vérifie l’expéditeur, les liens et les pièces jointes avant de le libérer. En cas de doute, on ne libère pas.',
  compare: () => [
    ['🛡️', 'La quarantaine', 'Portail Defender (security.microsoft.com) › Quarantaine.'],
    ['✔', 'Libérer', 'Le mail est livré : seulement s’il est sûr.'],
    ['🗑', 'Supprimer', 'Pour un vrai mail piégé.'],
  ],
  paths: () => [pathOf('def', 'quarantine', ['Quarantaine'])],
  notes: () => ['Une pièce jointe en « .pdf.exe » est un programme déguisé.', 'Signaler le faux positif aide Microsoft à mieux trier.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.mails = [...noise(v), mk('commandes@client-gamma.example', v.u3.upn, 'Commande n° ' + rint(400, 999), 'quar', { date: '22/12 08:31', why: 'Courrier indésirable (faible confiance)', kind: 'spam', att: 'commande.pdf' }), mk('factures@paiement-rapide.example', v.u3.upn, 'Facture impayée URGENT', 'quar', { date: '22/12 07:55', why: 'Programme malveillant', kind: 'malware', att: 'facture.pdf.exe' })]; });
    return m3Desk({ S, v, T, sites: ['def'], def: { pages: ['quarantine'] } }).el;
  },
  react(e, v, st, S) {
    if (m3Coach(e, v, st, S, 'def', 'Deux messages retenus : lequel est le vrai client ?')) return;
    if (e.type === 'd-release') { if (e.kind === 'malware') S.coach('⚠ Tu viens de libérer un programme malveillant ! Dans la vraie vie : prévenir tout de suite, ne pas ouvrir la pièce jointe.'); else { st.r = true; S.coach(e.report ? 'Libéré et signalé ✓' : 'Libéré ✓ (pense à signaler le faux positif)'); } }
    if (e.type === 'd-delete') { st.d = true; }
  },
  objectives: [goObj('def', 'quarantine', 'Quarantaine'),
    { text: 'Libère la commande du client (et signale le faux positif).', solution: 'La ligne « Commande n° … » › ✔ Libérer › cocher « Signaler » › Libérer le message.', hints: ['L’expéditeur : commandes@client-gamma.example.'], done: (e) => e.type === 'd-release' && e.kind === 'spam' && e.report },
    { text: 'Supprime le message dangereux.', solution: '« Facture impayée URGENT » › 🗑 Supprimer.', hints: ['La pièce jointe facture.pdf.exe est un programme.'], done: (e, v, st) => e.type === 'd-delete' && !st.T.mails.some((m) => m.kind === 'malware') }],
  lesson: () => ['Quarantaine : vérifier avant de libérer.', 'Vrai client : libérer + signaler.', 'Programme malveillant : supprimer.'],
  flemme: () => 'Vérifier, libérer le bon, supprimer le piégé.',
});

// ========== 4. Les enregistrements DNS ==========
const DNS_PATH = { goal: 'Voir la zone DNS', clic: ['⊞ Démarrer', 'Microsoft Edge', 'favori ★ DomaineFacile'], raccourci: ['⊞ Windows + R', 'cmd', 'nslookup -type=mx entreprise.fr', 'nslookup -type=txt entreprise.fr'] };
const dns = mission({
  id: 'm365-z5-dns', island: 'm365', zone: 5, n: 4, minutes: 12,
  title: 'L’annuaire de la messagerie',
  words: ['mx', 'spf', 'dkim', 'dmarc'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Documenter le DNS de la messagerie', 'Pour la Documentation : relève l’enregistrement MX et le SPF du domaine entreprise.fr, et explique à quoi servent MX, SPF, DKIM et DMARC.', 'Comprendre les 4 enregistrements, les lire.', 'Le DNS de la messagerie est documenté.'),
  intro: () => '🧭 Quatre enregistrements DNS pour les mails. MX : quel serveur REÇOIT les mails du domaine. SPF (un TXT « v=spf1 … ») : la liste des serveurs qui ont le droit d’ENVOYER pour le domaine. DKIM (2 CNAME) : une signature ajoutée à chaque mail. DMARC (TXT « _dmarc ») : la consigne quand SPF/DKIM échouent.',
  schema: () => flow([['📮', 'MX', 'recevoir'], ['📋', 'SPF', 'qui envoie'], ['🔏', 'DKIM', 'tampon'], ['📜', 'DMARC', 'consigne']], -1),
  kid: () => 'La messagerie d’un domaine dépend d’enregistrements DNS, publiés chez l’hébergeur du nom de domaine. MX sert à recevoir. SPF, DKIM et DMARC prouvent que les mails envoyés viennent bien de l’entreprise. S’ils manquent, les mails finissent en indésirables.',
  compare: () => [
    ['📥', 'MX', 'Le serveur qui reçoit les mails du domaine.'],
    ['📋', 'SPF', 'La liste des serveurs autorisés à envoyer pour le domaine.'],
    ['🔏', 'DKIM', 'Une signature ajoutée à chaque mail : elle prouve qu’il n’a pas été modifié.'],
    ['📜', 'DMARC', 'La consigne si SPF et DKIM échouent : ne rien faire, quarantaine ou rejet.'],
  ],
  paths: () => [DNS_PATH],
  notes: () => ['Un seul SPF par domaine ! Pour ajouter un expéditeur, on modifie le SPF existant.', 'Avec Microsoft 365, le MX finit par mail.protection.outlook.com.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    return wrap(m3Desk({ S, v, T: m3Tenant(v), sites: ['dns'] }).el, ex(S, [
      { id: 'sort', kind: 'sort', title: '🧩 Quel enregistrement ?', cats: [{ id: 'mx', label: '📮 MX' }, { id: 'spf', label: '📋 SPF' }, { id: 'dkim', label: '🔏 DKIM' }, { id: 'dmarc', label: '📜 DMARC' }], items: [
        { t: 'Où les mails de entreprise.fr doivent arriver', cat: 'mx', why: 'MX = réception.' }, { t: 'Microsoft 365 a le droit d’envoyer pour entreprise.fr', cat: 'spf', why: 'SPF = qui envoie.' },
        { t: 'Le logiciel de facturation envoie aussi nos mails', cat: 'spf', why: 'On l’ajoute au SPF.' }, { t: 'Une signature prouve que le mail n’a pas été modifié', cat: 'dkim', why: 'DKIM.' },
        { t: 'Que faire d’un mail qui échoue SPF et DKIM : rien, spam ou refus', cat: 'dmarc', why: 'DMARC : p=none, quarantine, reject.' }, { t: 'Recevoir des rapports sur les mails usurpés', cat: 'dmarc', why: 'DMARC (rua=).' }] },
      { id: 'ask', kind: 'ask', title: '📋 La Documentation', questions: [{ q: 'Le serveur du MX :', a: ['entreprise-fr.mail.protection.outlook.com', '0 entreprise-fr.mail.protection.outlook.com'], ph: '….outlook.com', why: 'L’enregistrement MX.' }, { q: 'Le « include » du SPF :', a: ['include:spf.protection.outlook.com', 'spf.protection.outlook.com'], ph: 'include:…', why: 'Le TXT qui commence par v=spf1.' }] }]));
  },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'dns', 'Voici la zone DNS : repère le MX et le TXT « v=spf1 ».')) return;
    if (v.route === 'raccourci' && e.type === 'app-open' && e.id === 'edge') S.coach('Aujourd’hui, on interroge le DNS en ligne de commande : ⊞ Windows + R › cmd › nslookup -type=mx entreprise.fr');
    if (e.type === 'dns-q') S.coach('Réponse reçue : note la valeur.');
  },
  objectives: [exObj('sort', 'Range chaque rôle sous le bon enregistrement.', 'Réception : MX ; qui envoie : SPF ; signature : DKIM ; consigne : DMARC.'),
    { text: (v) => (v.route === 'clic' ? 'Ouvre la zone DNS (Edge › favori ★ DomaineFacile).' : 'Demande le MX : ⊞ Windows + R › cmd › nslookup -type=mx entreprise.fr'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Microsoft Edge › favori ★ DomaineFacile.' : 'nslookup -type=mx entreprise.fr'), hints: [(v) => (v.route === 'clic' ? 'Les favoris d’Edge.' : 'nslookup pose une question au DNS.')], done: (e, v) => (v.route === 'clic' ? e.type === 'web-go' && e.ok && e.site === 'dns' && e.via === 'fav' : e.type === 'dns-q' && e.name === 'entreprise.fr' && e.rtype === 'MX') },
    { text: (v) => (v.route === 'clic' ? 'Repère le MX et le SPF dans la liste.' : 'Demande aussi le SPF : nslookup -type=txt entreprise.fr'), solution: (v) => (v.route === 'clic' ? 'Lignes MX et TXT (v=spf1).' : 'nslookup -type=txt entreprise.fr'), hints: ['Le SPF est un enregistrement TXT.'], done: (e, v) => (v.route === 'clic' ? e.type === 'web-go' && e.site === 'dns' : e.type === 'dns-q' && e.rtype === 'TXT') },
    exObj('ask', 'Note le MX et le include du SPF.', 'entreprise-fr.mail.protection.outlook.com ; include:spf.protection.outlook.com.')],
  lesson: () => ['MX recevoir, SPF qui envoie, DKIM signature, DMARC consigne.', 'Un seul SPF par domaine.'],
  flemme: () => 'MX reçoit · SPF autorise · DKIM signe · DMARC décide.',
});

// ========== 5. Le SPF qui casse ==========
const spfObj = (inc) => ({
  text: `Ajoute include:${inc} au SPF existant (un seul SPF !).`,
  solution: `Zone DNS › TXT « @ » v=spf1 › Modifier › v=spf1 include:spf.protection.outlook.com include:${inc} -all › Enregistrer.`,
  hints: ['On MODIFIE le TXT qui commence par v=spf1, on n’en crée pas un deuxième.', 'Le « -all » reste à la fin.'],
  done: (e, v, st) => ['dns-edit', 'dns-add', 'dns-del'].includes(e.type) && (() => { const spf = st.dns.records.filter((r) => r.type === 'TXT' && r.name === '@' && r.value.startsWith('v=spf1')); return spf.length === 1 && SPF_OK(spf[0].value, inc); })(),
});
const spfCoach = (e, v, st, S, inc) => {
  if (!['dns-edit', 'dns-add'].includes(e.type) || e.rtype !== 'TXT') return false;
  const spf = st.dns.records.filter((r) => r.type === 'TXT' && r.name === '@' && r.value.startsWith('v=spf1'));
  if (spf.length > 1) S.coach('⚠ Il y a maintenant DEUX SPF : c’est une erreur (les deux deviennent invalides). Supprime le nouveau et modifie l’ancien.');
  else if (spf.length === 1 && !spf[0].value.includes('include:spf.protection.outlook.com')) S.coach('⚠ Tu as retiré Microsoft 365 du SPF : plus aucun mail ne passerait ! Remets include:spf.protection.outlook.com.');
  else if (spf.length === 1 && !spf[0].value.includes(`include:${inc}`)) S.coach(`Il manque include:${inc}.`);
  else if (spf.length === 1 && !/[-~]all$/.test(spf[0].value.trim())) S.coach('Le SPF doit finir par -all.');
  else if (spf.length === 1) S.coach('SPF corrigé ✓');
  return true;
};
const SPF_PATH = { goal: 'Modifier le SPF', clic: ['Edge', 'favori ★ DomaineFacile', 'TXT v=spf1', 'Modifier'], raccourci: ['⊞ Windows + R', urlOf('dns', 'zone'), 'TXT v=spf1', 'Modifier', 'vérifier : nslookup -type=txt entreprise.fr'] };
const dnsOpen = (pre = '') => ({ text: (v) => (v.route === 'clic' ? `${pre}Ouvre la zone DNS (Edge › favori ★ DomaineFacile).` : `${pre}Ouvre la zone DNS : ⊞ Windows + R › ${urlOf('dns', 'zone')}`), solution: (v) => (v.route === 'clic' ? 'Edge › favori ★ DomaineFacile.' : `⊞ Windows + R › ${urlOf('dns', 'zone')}`), hints: ['La page du registraire du domaine.'], done: (e, v) => e.type === 'web-go' && e.ok && e.site === 'dns' && (v.route === 'clic' ? e.via === 'fav' : e.via === 'run') });
const spf = mission({
  id: 'm365-z5-spf', island: 'm365', zone: 5, n: 5, minutes: 13,
  title: 'Le facteur oublié',
  words: ['spf'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'Les factures partent en spam', `Depuis qu’on utilise Facturo (le logiciel de facturation en ligne), nos clients reçoivent nos factures (factures@entreprise.fr) dans leurs indésirables. La notice de Facturo dit : « Ajoutez include:spf.facturo.example à l’enregistrement SPF de votre domaine. »`, 'Lire le suivi (SPF en échec), corriger le SPF.', 'Les factures de Facturo passent le SPF.'),
  intro: () => '🧭 Quand un logiciel envoie des mails « de » notre domaine, il doit être dans le SPF, sinon les serveurs des clients le prennent pour un usurpateur → spam. On MODIFIE le SPF existant (un seul par domaine !) en ajoutant son « include: », sans retirer Microsoft 365, et le « -all » reste à la fin.',
  schema: () => flow([['📋', 'SPF actuel', 'Microsoft 365'], ['➕', 'include:spf.facturo.example', ''], ['✅', 'Un seul SPF', '']], -1),
  kid: () => 'Le SPF liste les serveurs autorisés à envoyer des mails pour l’entreprise. Si un nouvel outil envoie des factures sans être dans la liste, ses mails partent en indésirables. On ajoute l’outil à l’enregistrement existant : il ne doit y avoir qu’un seul SPF par domaine.',
  compare: () => [
    ['📋', 'Le SPF', 'Un enregistrement DNS de type TXT, qui commence par v=spf1.'],
    ['➕', 'L’include', 'include:nom-du-service : autorise les serveurs de ce service.'],
  ],
  paths: () => [SPF_PATH],
  notes: () => ['v=spf1 include:spf.protection.outlook.com include:spf.facturo.example -all', 'La modification met de quelques minutes à quelques heures à se propager.'],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.mails = [...noise(v), ...['client-alpha', 'client-beta', 'client-gamma'].map((c) => mk('factures@entreprise.fr', `compta@${c}.example`, 'Votre facture', 'spam', { spf: 'Échec : le serveur de Facturo n’est pas autorisé par le SPF de entreprise.fr', why: 'Classé comme courrier indésirable par le serveur du client.' }))]; });
    const d = m3Desk({ S, v, T, sites: ['dns'] }); S.st.dns = d.Z;
    return wrap(ex(S, [{ id: 'why', kind: 'choose', title: '🧠 Pourquoi en spam ?', questions: [{ q: 'Le suivi des messages dit « SPF : échec ». Pourquoi ?', options: [{ t: 'Facturo envoie pour entreprise.fr mais n’est pas dans le SPF', ok: true, f: 'Oui : il n’est pas dans la liste des serveurs autorisés.' }, { t: 'La boîte factures@ est pleine', f: 'Non : ce serait un NDR 5.2.2.' }, { t: 'Le MX est faux', f: 'Non : le MX sert à recevoir.' }] }] }]), d.el);
  },
  react(e, v, st, S) { if (v.route === 'clic' && m3Coach(e, v, st, S, 'dns', 'Repère le TXT qui commence par v=spf1, puis « Modifier ».')) return; spfCoach(e, v, st, S, 'spf.facturo.example'); },
  objectives: [exObj('why', 'Comprends la cause.', 'Facturo n’est pas dans le SPF.'), dnsOpen(), spfObj('spf.facturo.example'),
    { text: 'Vérifie le SPF publié : nslookup -type=txt entreprise.fr (cmd) ou Resolve-DnsName entreprise.fr -Type TXT (PowerShell).', solution: '⊞ Windows + R › cmd › nslookup -type=txt entreprise.fr', hints: ['Une vérification après chaque changement DNS.'], done: (e, v, st) => e.type === 'dns-q' && e.rtype === 'TXT' && st.dns.records.some((r) => r.type === 'TXT' && r.value.includes('spf.facturo.example')) }],
  lesson: () => ['Un logiciel qui envoie pour nous : dans le SPF.', 'Modifier le SPF existant, jamais un deuxième.', 'Vérifier avec nslookup.'],
  flemme: () => 'Un seul SPF, avec l’include du nouvel outil.',
});

// ========== 6. Boss : les mails du nouveau logiciel partent en spam ==========
const DKIM_V = (n) => `selector${n}-entreprise-fr._domainkey.entreprise.onmicrosoft.com`;
const boss = mission({
  id: 'm365-z5-boss', island: 'm365', zone: 5, n: 6, minutes: 18, boss: true,
  title: 'La newsletter dans les spams',
  words: ['spf', 'dkim', 'dmarc'],
  variant: () => m3Variant(),
  ticket: (v) => tk(v, CAT, 'La newsletter arrive en spam', `La communication envoie la newsletter avec MailCampagne (newsletter@entreprise.fr) : presque tout arrive en spam chez les clients. Regarde le suivi des messages. La notice de MailCampagne dit : « Ajoutez include:spf.mailcampagne.example à votre SPF. » Et Sam veut qu’on active enfin la signature DKIM de entreprise.fr.`, 'Suivi, SPF, DKIM (CNAME + activation).', 'La newsletter passe SPF et DKIM.'),
  intro: () => '👑 On lit d’abord le suivi des messages : SPF en échec et aucune signature DKIM. Puis : 1) SPF : ajouter l’include (en modifiant l’existant). 2) DKIM : publier les 2 CNAME dans le DNS (selector1._domainkey et selector2._domainkey). 3) Activer la signature DKIM dans Defender (ça échoue si les CNAME manquent).',
  schema: (v, st) => flow([['🔎', 'Suivi', st.t ? '✓' : ''], ['📋', 'SPF', st.s ? '✓' : ''], ['🔗', '2 CNAME', st.c ? '✓' : ''], ['🔏', 'DKIM activé', st.k ? '✓' : '']], [st.t, st.s, st.c, st.k].filter(Boolean).length - 1),
  kid: () => 'Une newsletter classée en spam manque souvent de deux preuves. SPF autorise l’outil d’envoi. DKIM signe les messages. Pour DKIM, on publie d’abord deux enregistrements CNAME dans le DNS, puis on active la signature. Dans l’autre ordre, l’activation échoue.',
  compare: () => [
    ['📋', 'SPF', 'L’include de l’outil d’envoi.'],
    ['🔏', 'DKIM', 'La signature, à activer dans le portail Defender.'],
    ['🔗', 'Les CNAME', 'Deux enregistrements DNS à créer avant d’activer DKIM.'],
  ],
  paths: () => [pathOf('exo', 'trace', ['Suivi des messages']), SPF_PATH, pathOf('def', 'dkim', ['Authentification e-mail (DKIM)', 'Activer'])],
  notes: () => [`CNAME selector1._domainkey → ${DKIM_V(1)}`, `CNAME selector2._domainkey → ${DKIM_V(2)}`],
  start: () => 'Aller au PC →',
  where: () => W_TECH,
  state: () => ({}),
  sim(v, S) {
    const T = m3Tenant(v, (t) => { t.mails = [...noise(v), ...['client-alpha', 'client-delta', 'client-beta'].map((c) => mk('newsletter@entreprise.fr', `info@${c}.example`, 'La lettre de décembre', 'spam', { spf: 'Échec : le serveur de MailCampagne n’est pas autorisé', dkim: 'Aucune signature', why: 'Classé comme courrier indésirable.' }))]; });
    const d = m3Desk({ S, v, T, sites: ['exo', 'dns', 'def'], def: { pages: ['dkim'] } }); S.st.dns = d.Z; return d.el;
  },
  react(e, v, st, S) {
    if (v.route === 'clic' && m3Coach(e, v, st, S, 'exo', 'Commence par le suivi des messages de newsletter@.')) return;
    if (e.type === 'x-trace' && e.n) st.t = true;
    if (spfCoach(e, v, st, S, 'spf.mailcampagne.example')) { const spf = st.dns.records.filter((r) => r.type === 'TXT' && r.name === '@' && r.value.startsWith('v=spf1')); st.s = spf.length === 1 && SPF_OK(spf[0].value, 'spf.mailcampagne.example'); }
    if (e.type === 'dns-add') { const ok = [1, 2].every((n) => st.dns.records.some((r) => r.type === 'CNAME' && r.name === `selector${n}._domainkey` && r.value === DKIM_V(n))); st.c = ok; if (/domainkey/.test(e.name || '') && !ok) S.coach('Un CNAME de plus. Il en faut deux : selector1 et selector2, avec les bonnes valeurs.'); if (ok) S.coach('Les 2 CNAME sont publiés ✓ Active DKIM dans Defender.'); }
    if (e.type === 'd-dkim' && e.on) st.k = true;
  },
  objectives: [
    { text: 'Regarde le suivi des messages de newsletter@entreprise.fr.', solution: 'Centre Exchange › Suivi des messages › Expéditeur newsletter@entreprise.fr (ou Get-MessageTraceV2 -SenderAddress newsletter@entreprise.fr).', hints: ['Ouvre un des messages : SPF et DKIM.'], done: (e) => e.type === 'x-trace' && e.n > 0 && e.from.includes('newsletter') },
    spfObj('spf.mailcampagne.example'),
    { text: 'Publie les 2 CNAME DKIM dans la zone DNS.', solution: `＋ Ajouter › CNAME › selector1._domainkey › ${DKIM_V(1)} ; puis selector2._domainkey › ${DKIM_V(2)}.`, hints: ['Type CNAME, deux fois.', 'Les valeurs sont dans les notes de la fiche (ou dans le message d’erreur de Defender).'], done: (e, v, st) => e.type === 'dns-add' && [1, 2].every((n) => st.dns.records.some((r) => r.type === 'CNAME' && r.name === `selector${n}._domainkey` && r.value === DKIM_V(n))) },
    { text: 'Active la signature DKIM dans Defender.', solution: 'Edge › favori ★ Defender › Authentification e-mail (DKIM) › Activer.', hints: ['Favori « ★ Defender ».'], done: (e) => e.type === 'd-dkim' && e.on }],
  lesson: () => ['Lire le suivi d’abord.', 'SPF : l’include en plus.', 'DKIM : 2 CNAME, puis activer.'],
  flemme: () => 'SPF, puis CNAME, puis DKIM.',
});

export const M365_Z5 = [suivi, ndr, quar, dns, spf, boss];
