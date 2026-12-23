// Île Sécurité · Zone 7 · L'hameçonnage : repérer un faux mail, le lien trompeur, les en-têtes (arnaque au président),
// la pièce jointe déguisée, « il a cliqué ! », et le boss « le tri du matin ». Outils : Courrier + SentinelOne.
import { pick, flow, exObj, smission, secSim, s1Model, openSite, evt, state, tk, paths, R, somePeople } from './sec-common.js';

const CAT = 'L’hameçonnage';
const ME = 'technicien@entreprise.fr';
const okH = (from) => ({ 'Return-Path': `<${from}>`, 'Authentication-Results': 'spf=pass ; dkim=pass ; dmarc=pass', 'Received': 'from mail.entreprise.fr' });
const badH = (from, real) => ({ 'Return-Path': `<${real}>`, 'Reply-To': `<${real}>`, 'Authentication-Results': `spf=fail (${real.split('@')[1]} n’est pas autorisé à envoyer pour ${from.split('@')[1]}) ; dkim=none ; dmarc=fail`, 'Received': `from vps-77.hebergeur-low-cost.example (203.0.113.${pick([45, 77, 199])})` });
const M = {
  ms: () => ({ id: 'ms', fromName: 'Microsoft 365', from: 'securite@micros0ft-support.example', subject: '⚠ Votre mot de passe expire aujourd’hui', date: '08:02', phish: true, body: 'Bonjour,\n\nVotre mot de passe Microsoft 365 expire dans 2 heures. Sans action de votre part, votre boîte sera SUPPRIMÉE.\n\n[[Conserver mon mot de passe|https://micros0ft-support.example/login.php]]\n\nL’équipe Microsoft', headers: badH('securite@microsoft.com', 'securite@micros0ft-support.example') }),
  banque: () => ({ id: 'banque', fromName: 'Service Clients Banque', from: 'contact@banque-alerte.example', subject: 'Opération suspecte sur votre compte pro', date: '08:15', phish: true, body: 'Madame, Monsieur,\n\nUne opération de 2 480,00 € a été bloquée. Merci de confirmer votre identité sous 24 h :\n\n[[Espace client — Ma Banque|https://banque-securite.example.top/verif?id=88412]]\n\nCordialement.', headers: badH('contact@mabanque.example', 'contact@banque-alerte.example') }),
  colis: () => ({ id: 'colis', fromName: 'Livraison Express', from: 'suivi@livraison-express-fr.example', subject: 'Votre colis n’a pas pu être livré', date: '09:41', phish: true, attach: 'Avis_de_passage.pdf.exe', body: 'Bonjour,\n\nNotre livreur est passé mais vous étiez absent. Ouvrez l’avis de passage en pièce jointe pour reprogrammer la livraison (frais : 1,99 €).', headers: badH('suivi@livraison-express.example', 'suivi@livraison-express-fr.example') }),
  facture: (f) => ({ id: 'facture', fromName: f, from: 'compta@fournisseur-bureau.example', subject: 'Facture décembre', date: '10:03', phish: true, attach: 'Facture_2026-12.pdf.exe', body: 'Bonjour,\n\nVeuillez trouver ci-joint notre facture de décembre. Merci de la régler rapidement.\n\nCordialement', headers: badH('compta@fournisseur-bureau.example', 'compta@fournisseur-bureau.example') }),
  boss: (b) => ({ id: 'boss', fromName: b.full, from: `${b.login}@entreprise.fr`, subject: 'Urgent et confidentiel', date: '11:22', phish: true, body: `Bonjour,\n\nJe suis en rendez-vous et je ne peux pas téléphoner. J’ai besoin que tu fasses un virement urgent de 18 500 € pour une acquisition confidentielle. N’en parle à personne pour l’instant. Je t’envoie le RIB dès que tu me confirmes.\n\n${b.first}`, headers: badH(`${b.login}@entreprise.fr`, `${b.login}.direction@mail-rapide.example`) }),
  rh: (p) => ({ id: 'rh', fromName: p.full, from: `${p.login}@entreprise.fr`, subject: 'Planning des congés de février', date: '08:30', phish: false, body: `Bonjour à tous,\n\nLe planning des congés de février est dans le dossier partagé RH (\\\\SRV-FIC01\\RH\\Conges). Merci de le compléter avant vendredi.\n\n${p.first}`, headers: okH(`${p.login}@entreprise.fr`) }),
  it: () => ({ id: 'it', fromName: 'NinjaOne', from: 'no-reply@ninjaone.example', subject: 'Rapport hebdomadaire des correctifs', date: '07:00', phish: false, body: 'Rapport automatique : 42 postes à jour, 1 en attente de redémarrage.\n\n[[Voir le tableau de bord|https://app.ninjaone.example/#/dashboard]]', headers: okH('no-reply@ninjaone.example') }),
};
const openMail = () => ({
  text: (v) => R(v, 'Ouvre le Courrier (icône du bureau).', 'Ouvre le Courrier avec ⊞ Windows + R › outlook.'),
  solution: (v) => R(v, 'Double-clic sur l’icône Courrier du bureau.', '⊞ Windows + R › outlook › OK.'),
  hints: [(v) => R(v, 'L’icône bleue avec une enveloppe, sur le bureau.', 'Sous le bureau : « ⊞ Windows » puis « R ».')],
  done: (e, v) => e.type === 'app-open' && e.id === 'mail' && (v.route === 'clic' ? e.via !== 'run' : e.via === 'run'),
});
const reported = (id) => evt('Signale-le comme hameçonnage.', '⚑ Signaler › Hameçonnage.', 'mail-report', (e) => e.id === id && e.kind === 'phish');

// ========== 1. Repérer ==========
const reperer = smission({
  id: 'sec-z7-reperer', zone: 7, n: 1, minutes: 10,
  title: 'Le faux facteur',
  words: ['hameconnage', 'signaler'],
  ticket: (v) => tk(v, CAT, 'Un mail bizarre de Microsoft', 'J’ai reçu un mail « Microsoft » qui dit que mon mot de passe expire. Je n’ai pas cliqué. C’est un vrai ? (Le mail est transféré dans ta boîte pour analyse.)', 'Lire les indices, signaler.', 'Le faux mail est signalé.', { full: 'Yanis Simon', service: 'Accueil', host: 'PC-ACC-01' }),
  intro: () => '🧭 L’hameçonnage (phishing) : un faux mail qui imite un service connu pour te faire cliquer et voler ton mot de passe. Les indices : l’adresse réelle de l’expéditeur (pas juste le nom affiché !), l’urgence et la menace (« supprimé dans 2 h »), un lien qui demande de se connecter, des fautes. Le bon réflexe : ne pas cliquer, regarder l’adresse, et signaler (⚑ Signaler › Hameçonnage).',
  schema: () => flow([['👤', 'Nom affiché', 'facile à imiter'], ['📧', 'Adresse réelle', 'le vrai indice'], ['⏰', 'Urgence', 'piège classique'], ['⚑', 'Signaler', '']], -1),
  kid: () => 'L’hameçonnage (phishing) est un faux message qui cherche à obtenir un mot de passe, de l’argent ou l’ouverture d’un fichier. Le nom affiché peut être n’importe quoi. C’est l’adresse complète qui compte, surtout ce qui suit le @. Un message qui presse d’agir doit alerter.',
  compare: () => [
    ['👤', 'Nom affiché', 'Choisi librement par l’expéditeur : il ne prouve rien.'],
    ['📧', 'Adresse réelle', 'À lire en entier, lettre par lettre.'],
    ['⏰', 'Urgence', '« Dans 24 h votre compte sera fermé » : une technique pour empêcher de réfléchir.'],
  ],
  paths: () => [{ goal: 'Ouvrir le Courrier', clic: ['Icône Courrier (bureau)'], raccourci: ['⊞ Windows + R', 'outlook', 'OK'] }, { goal: 'Faire le travail', clic: ['Le mail « Microsoft 365 »', '‹ voir l’adresse ›', '⚑ Signaler › Hameçonnage'], raccourci: ['Le mail « Microsoft 365 »', '‹ voir l’adresse ›', '⚑ Signaler › Hameçonnage'] }],
  sim(v, S) { return secSim(S, { mail: { me: ME, msgs: [M.ms(), M.it()] }, exs: [{ id: 'q', kind: 'choose', title: '🎣 Les indices', questions: [{ q: 'Quel est l’indice le plus sûr que ce n’est pas Microsoft ?', options: [{ t: 'L’adresse réelle : micros0ft-support.example (avec un zéro).', ok: true }, { t: 'Le nom affiché « Microsoft 365 ».', f: 'Le nom affiché, n’importe qui peut l’écrire.' }, { t: 'Le logo.', f: 'Un logo se copie en 2 secondes.' }] }] }] }); },
  objectives: [openMail(), evt('Ouvre le mail « Microsoft 365 ».', 'Clic sur le message.', 'mail-open', (e) => e.id === 'ms'), evt('Affiche l’adresse réelle de l’expéditeur.', '‹ voir l’adresse ›, à côté du nom.', 'mail-from', (e) => e.id === 'ms'), exObj('q', 'Quel est l’indice le plus sûr ?', 'L’adresse réelle'), reported('ms')],
  lesson: () => ['Le nom affiché ne prouve rien.', 'L’adresse réelle, l’urgence, le lien.', 'Ne pas cliquer, signaler.'],
  flemme: () => 'Lire l’adresse après le @.',
});

// ========== 2. Le lien ==========
const lien = smission({
  id: 'sec-z7-lien', zone: 7, n: 2, minutes: 10,
  title: 'Le lien qui ment',
  words: ['lientrompeur'],
  ticket: (v) => tk(v, CAT, 'Ma banque me demande de confirmer', 'Mail de la « banque » : une opération est bloquée et il faut confirmer. Le lien a l’air officiel. Je dois cliquer ?', 'Voir l’adresse réelle du lien, signaler.', 'L’utilisatrice sait vérifier un lien.', { full: 'Chloé Laurent', service: 'Ressources humaines', host: 'PC-RH-01' }),
  intro: () => '🧭 Le texte d’un lien peut dire n’importe quoi (« Espace client — Ma Banque ») : ce qui compte, c’est l’adresse réelle. On la voit en survolant le lien avec la souris SANS cliquer (en bas de la fenêtre). On lit le domaine : la partie juste avant le premier « / ». « banque-securite.example.top » n’est pas la banque ! Ici, toucher le lien affiche son adresse réelle sans l’ouvrir.',
  schema: () => flow([['🔗', 'Texte du lien', 'peut mentir'], ['🖱️', 'Survoler', 'sans cliquer'], ['🌐', 'Domaine', 'avant le premier /']], -1),
  kid: () => 'Le texte d’un lien et sa vraie adresse peuvent être différents. On passe la souris dessus sans cliquer : l’adresse réelle s’affiche. On lit le nom de domaine, juste avant le premier /. banque.exemple-secure.com appartient à exemple-secure.com, pas à la banque.',
  compare: () => [
    ['📝', 'Texte du lien', 'Ce que l’expéditeur a voulu écrire.'],
    ['🔗', 'Adresse réelle', 'Là où le lien mène vraiment.'],
    ['🖱️', 'Survoler', 'L’adresse s’affiche sans ouvrir la page. Sur téléphone : appui long.'],
  ],
  paths: () => [{ goal: 'Ouvrir le Courrier', clic: ['Icône Courrier (bureau)'], raccourci: ['⊞ Windows + R', 'outlook', 'OK'] }, { goal: 'Faire le travail', clic: ['Le mail de la banque', 'Survoler le lien', 'Lire le domaine', '⚑ Signaler'], raccourci: ['Le mail de la banque', 'Survoler le lien', 'Lire le domaine', '⚑ Signaler'] }],
  sim(v, S) { return secSim(S, { mail: { me: ME, msgs: [M.banque(), M.it()] }, exs: [{ id: 'q', kind: 'ask', title: '🌐 Le vrai domaine', questions: [{ q: 'Domaine réel du lien (ce qu’il y a entre https:// et le premier /) :', a: ['banque-securite.example.top'], ph: 'ex. site.example', why: 'banque-securite.example.top' }] }] }); },
  objectives: [openMail(), evt('Regarde l’adresse réelle du lien (sans l’ouvrir).', 'Touche (survole) le lien « Espace client ».', 'mail-link', (e) => e.id === 'banque'), exObj('q', 'Note le vrai domaine.', 'banque-securite.example.top'), reported('banque')],
  lesson: () => ['Le texte du lien peut mentir.', 'Survoler sans cliquer.', 'Lire le domaine.'],
  flemme: () => 'Survoler, lire le domaine, ne pas cliquer.',
});

// ========== 3. Les en-têtes ==========
const entetes = smission({
  id: 'sec-z7-entetes', zone: 7, n: 3, minutes: 11,
  title: 'Le tampon de la poste',
  words: ['entetes', 'spf'],
  variant: () => { const [b] = somePeople(1); return { b }; },
  ticket: (v) => tk(v, CAT, 'La direction me demande un virement', `Mail de « ${v.b.full} » (direction) : un virement urgent et confidentiel de 18 500 €. Son adresse a l’air correcte… La comptable hésite. Vérifie les en-têtes avant qu’elle ne fasse quoi que ce soit.`, 'Lire Return-Path, Reply-To, SPF/DMARC.', 'L’arnaque est démasquée.', { full: 'Sophie Martin', service: 'Comptabilité', host: 'PC-COMPTA-02' }),
  intro: () => '🧭 L’arnaque au président : un faux dirigeant demande un virement urgent et secret. L’adresse affichée peut même être la bonne ! Les en-têtes (la « carte postale » cachée du mail) disent la vérité : Return-Path (le vrai expéditeur), Reply-To (où partira la réponse), et Authentication-Results : SPF, DKIM, DMARC (pass = le domaine confirme ; fail = usurpation). Et on vérifie par un autre moyen : on appelle la personne sur son numéro habituel.',
  schema: () => flow([['📧', 'Affiché', 'direction@entreprise.fr'], ['📮', 'Return-Path', 'le vrai'], ['✉️', 'Reply-To', 'où va la réponse'], ['🛂', 'SPF / DMARC', 'fail = faux']], -1),
  kid: () => 'Les en-têtes d’un mail sont des lignes techniques cachées. Elles montrent le vrai expéditeur, l’adresse de réponse et les contrôles du domaine. Un SPF en échec est un signe fort de faux message. Pour un virement demandé par mail, on appelle toujours la personne à son numéro habituel.',
  compare: () => [
    ['📋', 'En-têtes', 'Dans Outlook : Fichier › Propriétés, ou « Afficher la source ».'],
    ['❌', 'SPF fail', 'Le serveur d’envoi n’est pas autorisé par ce domaine.'],
    ['📞', 'Rappeler', 'Sur un numéro déjà connu, jamais celui du mail.'],
  ],
  paths: () => [{ goal: 'Ouvrir le Courrier', clic: ['Icône Courrier (bureau)'], raccourci: ['⊞ Windows + R', 'outlook', 'OK'] }, { goal: 'Faire le travail', clic: ['Le mail « Urgent et confidentiel »', 'Afficher les en-têtes', 'Lire Reply-To et SPF', '⚑ Signaler'], raccourci: ['Le mail « Urgent et confidentiel »', 'Afficher les en-têtes', 'Lire Reply-To et SPF', '⚑ Signaler'] }],
  sim(v, S) { const real = `${v.b.login}.direction@mail-rapide.example`; v.real = real;
    return secSim(S, { mail: { me: ME, msgs: [M.boss(v.b), M.rh(somePeople(2).find((p) => p.login !== v.b.login))] }, exs: [{ id: 'q', kind: 'ask', title: '📮 Les en-têtes', questions: [{ q: 'Résultat SPF (pass ou fail) :', a: ['fail'], ph: 'pass / fail', why: 'spf=fail' }, { q: 'Adresse de Reply-To (où partirait la réponse) :', a: [real], ph: 'adresse', why: real }] }, { id: 'q2', kind: 'choose', title: '📞 Et maintenant ?', questions: [{ q: 'Que conseiller à la comptable ?', options: [{ t: 'Ne rien virer, appeler cette personne sur son numéro habituel, signaler le mail.', ok: true }, { t: 'Répondre au mail pour demander confirmation.', f: 'La réponse partirait chez l’escroc (Reply-To) !' }, { t: 'Faire le virement : l’adresse affichée est la bonne.', f: 'L’adresse affichée se falsifie : les en-têtes disent fail.' }] }] }] }); },
  objectives: [openMail(), evt('Ouvre le mail et affiche ses en-têtes.', 'Le mail › Afficher les en-têtes.', 'mail-headers', (e) => e.id === 'boss'), exObj('q', 'Lis SPF et Reply-To.', (v) => `fail · ${v.real}`), exObj('q2', 'Que conseiller ?', 'Appeler sur le numéro habituel, signaler'), reported('boss')],
  lesson: () => ['L’adresse affichée peut être fausse.', 'Return-Path, Reply-To, SPF/DMARC.', 'Vérifier par téléphone.'],
  flemme: () => 'Return-Path, Reply-To, SPF, puis appeler.',
});

// ========== 4. La pièce jointe ==========
const piece = smission({
  id: 'sec-z7-piece', zone: 7, n: 4, minutes: 9,
  title: 'Le déguisement de la pièce jointe',
  words: ['extension'],
  ticket: (v) => tk(v, CAT, 'Facture en pièce jointe', 'Un fournisseur m’envoie sa facture en PDF, mais l’icône est bizarre. Je l’ouvre ?', 'Lire la vraie extension, signaler.', 'Le piège est évité.', { full: 'Adam Michel', service: 'Logistique', host: 'PC-LOG-01' }),
  intro: () => '🧭 Le vrai type d’un fichier, c’est son extension : les lettres après le DERNIER point. « Facture_2026-12.pdf.exe » est un programme (.exe), déguisé en PDF : l’ouvrir, c’est lancer le virus. Windows cache souvent les extensions connues : on voit « Facture_2026-12.pdf »… Méfiance aussi avec .js, .vbs, .scr, .iso, .zip protégé par mot de passe, et les documents Office qui demandent « Activer les macros ».',
  schema: () => flow([['📄', 'Nom', 'Facture.pdf.exe'], ['🔚', 'Dernier point', '.exe'], ['⚠️', 'Programme', 'ne pas ouvrir']], -1),
  kid: () => 'Un fichier peut avoir deux extensions, comme facture.pdf.exe. Seule la dernière compte : ici, c’est un programme, pas un PDF. Windows cache souvent les extensions, ce qui aide les pirates. On les affiche dans l’Explorateur de fichiers.',
  compare: () => [
    ['📄', '.pdf au milieu', 'Juste une partie du nom.'],
    ['⚠️', '.exe à la fin', 'Un programme : il s’exécute si on l’ouvre.'],
    ['👁️', 'Extension', 'Explorateur › Affichage › Extensions de noms de fichiers.'],
  ],
  paths: () => [{ goal: 'Ouvrir le Courrier', clic: ['Icône Courrier (bureau)'], raccourci: ['⊞ Windows + R', 'outlook', 'OK'] }, { goal: 'Faire le travail', clic: ['Le mail « Facture décembre »', 'Lire le nom de la pièce jointe', '⚑ Signaler'], raccourci: ['Le mail « Facture décembre »', 'Lire le nom de la pièce jointe', '⚑ Signaler'] }],
  sim(v, S) { return secSim(S, { mail: { me: ME, msgs: [M.facture('Fournitures de Bureau'), M.it()] }, exs: [{ id: 'q', kind: 'ask', title: '🔚 La vraie extension', questions: [{ q: 'Vraie extension de la pièce jointe (sans le point) :', a: ['exe', '.exe'], ph: 'ex. pdf', why: 'exe : c’est un programme' }] }] }); },
  objectives: [openMail(), evt('Ouvre le mail et regarde la pièce jointe (sans l’exécuter).', 'Le mail « Facture décembre » › 📎.', 'mail-attach', (e) => e.id === 'facture'), exObj('q', 'Quelle est la vraie extension ?', 'exe'), reported('facture')],
  lesson: () => ['Extension = après le dernier point.', '.pdf.exe = un programme.', 'Ne jamais ouvrir, signaler.'],
  flemme: () => 'Seule la dernière extension compte.',
});

// ========== 5. Il a cliqué ==========
const clic = smission({
  id: 'sec-z7-clic', zone: 7, n: 5, minutes: 11,
  title: 'Il a cliqué !',
  words: ['hameconnage', 'mfa'],
  variant: () => { const people = somePeople(6); return { people, who: people[2] }; },
  ticket: (v) => tk(v, CAT, 'J’ai cliqué et tapé mon mot de passe…', `${v.who.full} appelle : il/elle a cliqué sur le faux mail « Microsoft » et a tapé son mot de passe sur la page. Range les actions dans le bon ordre, et lance tout de suite une analyse complète de son PC depuis SentinelOne.`, 'Les bons réflexes, dans l’ordre.', 'Le compte est sécurisé, le PC vérifié.', { full: v.who.full, service: v.who.service, host: v.who.host }),
  intro: () => '🧭 Si quelqu’un a cliqué et donné son mot de passe : on ne le gronde pas (sinon, la prochaine fois, il ne dira rien). On agit vite : 1) changer son mot de passe ; 2) déconnecter toutes ses sessions (le pirate est peut-être déjà connecté) ; 3) vérifier la double authentification (MFA) et les règles de boîte bizarres (transfert vers l’extérieur) ; 4) analyser son PC (au cas où un fichier aurait été téléchargé) ; 5) prévenir et noter. Dans SentinelOne : Endpoints › son PC › Actions › Initiate Scan.',
  schema: () => flow([['🔑', 'Mot de passe', 'changer'], ['🚪', 'Sessions', 'déconnecter'], ['📱', 'MFA', 'vérifier'], ['🔍', 'PC', 'analyser']], -1),
  kid: () => 'Quelqu’un a donné son mot de passe sur un faux site. On change le mot de passe tout de suite, puis on ferme toutes ses sessions : le pirate peut déjà être connecté. On vérifie la double authentification et on analyse le PC. On remercie la personne d’avoir prévenu.',
  compare: () => [
    ['🔑', 'Changer le mot de passe', 'L’ancien ne marche plus pour une nouvelle connexion.'],
    ['🚪', 'Révoquer les sessions', 'Oblige tous les appareils à se reconnecter, le pirate compris.'],
    ['🔍', 'Initiate Scan', 'Lance une analyse du PC depuis la console.'],
  ],
  paths: (v) => paths('s1', ['Endpoints', v.who.login, 'Actions › Initiate Scan']),
  sim(v, S) { return secSim(S, { s1: s1Model(v), exs: [{ id: 'q', kind: 'order', title: '⏱️ Les bons réflexes, dans l’ordre', items: ['Changer son mot de passe', 'Déconnecter toutes ses sessions', 'Vérifier la MFA et les règles de sa boîte', 'Analyser son PC', 'Noter l’incident et prévenir'] }, { id: 'q2', kind: 'choose', title: '🙂 Et avec l’utilisateur ?', questions: [{ q: 'Comment lui parler ?', options: [{ t: 'Le remercier d’avoir appelé vite : c’est ce qui limite les dégâts.', ok: true }, { t: 'Le gronder pour qu’il retienne la leçon.', f: 'La prochaine fois, il n’osera plus appeler… et on le saura trop tard.' }] }] }] }); },
  objectives: [exObj('q', 'Range les réflexes.', 'Mot de passe › Sessions › MFA › PC › Noter'), exObj('q2', 'Comment lui parler ?', 'Le remercier'), openSite('s1', 'endpoints'), evt((v) => `Lance une analyse complète du PC de ${v.who.full}.`, 'Endpoints › son PC › Actions › Initiate Scan.', 's1-agent-act', (e, v) => e.action === 'scan' && e.name === v.who.host)],
  lesson: () => ['Ne pas gronder : remercier.', 'Mot de passe, sessions, MFA.', 'Analyser le PC.'],
  flemme: () => 'Mot de passe, sessions, double authentification, analyse.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z7-boss', zone: 7, n: 6, minutes: 14, boss: true,
  title: '👑 Le tri du matin',
  words: ['hameconnage', 'entetes', 'extension'],
  variant: () => { const [b, p] = somePeople(2); return { b, p }; },
  ticket: (v) => tk(v, CAT, 'Boîte « signalements » à trier', 'La boîte des messages douteux transférés par les collègues déborde. Pour CHAQUE message : signale les vrais hameçonnages, et marque les messages légitimes « Ce n’est pas un hameçonnage » (pour que les collègues les reçoivent). Ne te trompe pas : un vrai mail signalé, c’est une info perdue.', 'Trier 5 messages.', 'Tout est trié correctement.'),
  intro: () => '🧭 Boss ! Cinq messages, tous les indices de la zone : l’adresse réelle, le lien trompeur, les en-têtes (SPF/DMARC), la pièce jointe déguisée. Les messages légitimes existent aussi : un planning RH envoyé par une collègue, un rapport automatique… À toi de trier, sans en oublier ni accuser à tort.',
  schema: () => flow([['📧', 'Adresse', 'réelle'], ['🔗', 'Lien', 'domaine'], ['📮', 'En-têtes', 'SPF'], ['📎', 'Pièce jointe', 'extension']], -1),
  kid: () => 'On trie des mails signalés : hameçonnage ou message normal. On regarde toujours la même chose : l’adresse, le lien, la pièce jointe, la demande. Classer un vrai mail comme dangereux pose aussi problème : un client peut rester sans réponse.',
  compare: () => [
    ['⚑', 'Signaler', 'Le message est retiré et l’équipe est prévenue.'],
    ['✅', 'Pas un hameçonnage', 'Le message reste dans la boîte.'],
    ['🔍', 'Les 4 indices', 'Adresse, lien, pièce jointe, urgence.'],
  ],
  paths: () => [{ goal: 'Ouvrir le Courrier', clic: ['Icône Courrier (bureau)'], raccourci: ['⊞ Windows + R', 'outlook', 'OK'] }, { goal: 'Faire le travail', clic: ['Chaque message : indices', '⚑ Signaler ou « Ce n’est pas un hameçonnage »'], raccourci: ['Chaque message : indices', '⚑ Signaler ou « Ce n’est pas un hameçonnage »'] }],
  sim(v, S) { return secSim(S, { mail: { me: ME, msgs: [M.it(), M.colis(), M.rh(v.p), M.banque(), M.boss(v.b)] } }); },
  objectives: [openMail(),
    state('Signale les trois hameçonnages (colis, banque, faux dirigeant).', '⚑ Signaler › Hameçonnage sur chacun.', (st, v, x, e) => { const r = st.__rep ||= {}; if (e.type === 'mail-report') r[e.id] = e.kind; return ['colis', 'banque', 'boss'].every((id) => r[id] === 'phish'); }),
    state('Marque les deux messages légitimes « Ce n’est pas un hameçonnage ».', '« Ce n’est pas un hameçonnage » sur le planning RH et le rapport NinjaOne.', (st, v, x, e) => { const r = st.__rep ||= {}; if (e.type === 'mail-report') r[e.id] = e.kind; return r.rh === 'ok' && r.it === 'ok'; }),
    state('Aucun message légitime signalé à tort.', 'Ne signale pas le planning RH ni le rapport NinjaOne.', (st, v, x, e) => { const r = st.__rep ||= {}; if (e.type === 'mail-report') r[e.id] = e.kind; return r.rh === 'ok' && r.it === 'ok' && ['colis', 'banque', 'boss'].every((id) => r[id] === 'phish'); })],
  lesson: () => ['Quatre indices : adresse, lien, en-têtes, extension.', 'Signaler le faux.', 'Laisser passer le vrai.'],
  flemme: () => 'Adresse, lien, pièce jointe, urgence.',
});

export const SEC_Z7 = [reperer, lien, entetes, piece, clic, boss];
