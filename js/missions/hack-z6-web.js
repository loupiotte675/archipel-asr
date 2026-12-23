// Île Hack · Zone 6 · Wi-Fi et sites web : le faux point d'accès, la clé faible, l'injection SQL, le script dans la page (XSS),
// le numéro dans l'adresse, et le boss « le portail client ». Les saisies piégées sont décrites, jamais écrites.
import { H, A, C, P, T, F, Q, choose, sort, ask, pick, rint } from './hack-common.js';

const unifi = (pages) => T('uf', 'UniFi Network', '📶', '192.168.1.1', pages);
const code = (v, pages) => T('dev', 'Réglages du site', '🧩', `dev.${v.dom}`, pages);

const jumeau = H({ z: 6, n: 1, id: 'jumeau', t: 'Le faux point d’accès', min: 11, w: ['fauxap', 'wpaentreprise'] }, (v) => ({
  tk: ['Deux Wi-Fi avec le même nom', `Un salarié de ${v.co} s’est connecté au « bon » Wi-Fi… mais dans un café, à 10 km du bureau. Explique, puis protège les portables.`, 'Empêcher un portable de rejoindre un faux Wi-Fi.', 'Les portables vérifient le réseau avant de se connecter.'],
  i: 'Un nom de Wi-Fi n’est pas une preuve : n’importe qui peut diffuser le même. Un portable qui se reconnecte tout seul à un nom connu peut donc rejoindre un pirate.',
  fl: [['📶', 'Même nom', 'copié'], ['💻', 'Connexion', 'automatique'], ['📜', 'Certificat', 'vérifié']],
  kid: 'Le SSID est le nom du Wi-Fi, diffusé en clair. Un faux point d’accès copie ce nom et fait passer le trafic par lui. En WPA2 ou WPA3 Entreprise, le serveur présente un certificat : si le portable le vérifie, il refuse le faux réseau.',
  cmp: [['📶', 'SSID', 'Le nom affiché. Il ne prouve rien.'], ['📜', 'WPA Entreprise (802.1X)', 'Chacun se connecte avec son compte ou un certificat. Le serveur prouve aussi son identité.'], ['🔁', 'Connexion automatique', 'Pratique, mais dangereuse sur un réseau ouvert, sans mot de passe.']],
  notes: ['Sur un Wi-Fi public, HTTPS et le VPN protègent le contenu des échanges.', 'Un certificat refusé doit arrêter la connexion : on n’apprend pas aux gens à cliquer « Continuer ».'],
  atk: [A('faux', 'Copier le nom du Wi-Fi', 'Le pirate s’installe au café, près du bureau.', [['🕵️', `Il diffuse un Wi-Fi ouvert nommé « ${v.d}-invites », comme celui de l’entreprise.`], ['🏢', `Le portable de ${v.p[2].first} connaît ce nom et s’y connecte seul.`], ['🕵️', 'Il affiche une fausse page « Reconnectez-vous à Microsoft 365 ».'], ['⚠️', 'Le mot de passe est tapé sur la page du pirate.']],
    [[`Portable ${v.p[2].host}`, 'ok'], ['Clients du café', 'out', 'Ces personnes n’ont rien signé.']], [`Connexion automatique à « ${v.d}-invites » : oui.`, 'Vérification du réseau : aucune.'], ['Le portable refuse le faux réseau : certificat inconnu, pas de connexion automatique.', 'Au bureau, le Wi-Fi marche.'])],
  preuve: ask('Note le nom copié', ['Quel nom de Wi-Fi le pirate a-t-il copié ?', `${v.d}-invites`, 'Il est entre guillemets.', 'le nom exact']),
  tools: [unifi([P('wifi', 'Wi-Fi des salariés', [C('sec', 'Sécurité', ['Ouvert', 'WPA2 Personnel', 'WPA3 Entreprise'])])]), T('gpmc', 'Gestion de stratégie de groupe', '📜', 'gpmc.msc', [P('wlan', 'Stratégies de réseau sans fil (IEEE 802.11)', [C('cert', 'Vérifier l’identité du serveur en validant le certificat'), C('auto', 'Se connecter automatiquement aux réseaux ouverts')])])],
  cfg: { sec: 'WPA2 Personnel', cert: false, auto: true },
  fix: [F('Passe le Wi-Fi des salariés en version Entreprise.', 'uf', 'wifi', { sec: 'WPA3 Entreprise' }, 'le réseau ne prouve pas son identité.'), F('Fais vérifier le réseau par les portables.', 'gpmc', 'wlan', { cert: true, auto: false }, 'les portables ne vérifient rien, ou se connectent seuls.')],
  casse: (c) => (c.sec === 'Ouvert' ? 'Le Wi-Fi du bureau n’a plus aucune protection.' : null),
  bilan: choose('Dans un café', Q('Une page demande ton mot de passe Microsoft dès la connexion au Wi-Fi. Que fais-tu ?', 'Je ferme, et je passe par le partage de connexion de mon téléphone', [['Je le tape, le nom du Wi-Fi est connu', 'Le nom peut être copié.'], ['Je tape un ancien mot de passe pour voir', 'Tu donnes quand même des informations au pirate.']])),
  lesson: ['Un nom de Wi-Fi se copie.', 'WPA Entreprise + certificat vérifié.', 'Pas de connexion automatique aux réseaux ouverts.'], fx: 'Le nom du Wi-Fi ne prouve rien.',
}));

const cle = H({ z: 6, n: 2, id: 'cle', t: 'La clé Wi-Fi faible', min: 11, w: ['clewifi', 'forcebrute'], v: () => ({ tel: '04' + rint(10000000, 99999999) }) }, (v) => ({
  tk: ['Le Wi-Fi de l’atelier utilise le numéro de téléphone', `La clé du Wi-Fi de ${v.co} est son numéro de téléphone. Et tout le monde la connaît, même les anciens. Montre le risque et change-la.`, 'Mettre une clé Wi-Fi solide.', 'L’ancienne clé est inutile, la nouvelle résiste.'],
  i: 'En WPA2 Personnel, tout le monde partage la même clé. Un pirate dans la rue peut enregistrer une connexion, repartir et essayer des clés chez lui, sans limite et sans être vu.',
  fl: [['📡', 'Écoute', 'une connexion'], ['💻', 'Hors ligne', 'essais sans limite'], ['🔑', 'Clé longue', 'au hasard']],
  kid: 'Quand un appareil se connecte, il échange avec la borne une preuve qu’il connaît la clé. En WPA2, cette preuve permet d’essayer des clés hors ligne. WPA3 corrige ce défaut : chaque essai doit passer par la borne. Dans les deux cas, une clé longue et au hasard protège.',
  cmp: [['🔑', 'Clé partagée', 'La même pour tous. Au départ d’un salarié, il la connaît encore.'], ['📡', 'WPA2 → WPA3', 'WPA3 empêche les essais hors ligne. Les vieux appareils ne le connaissent pas toujours.'], ['🔘', 'WPS', 'Le bouton ou code PIN de connexion rapide des box. Le code PIN est faible : on le coupe.']],
  notes: ['Une clé Wi-Fi se colle sur l’appareil une fois : elle peut être très longue.', 'Un QR code évite de la dicter.'],
  atk: [A('cle', 'Essayer des clés chez soi', 'Le pirate est garé devant l’entreprise.', [['🕵️', 'Il enregistre la connexion d’un téléphone au Wi-Fi.'], ['🕵️', 'Chez lui, il essaie les numéros de téléphone : cent millions par indicatif.'], ['🏢', `La clé est ${v.tel}, affichée sur le site web.`], ['⚠️', 'Clé trouvée. Il revient et se connecte depuis sa voiture.']],
    [[`Wi-Fi « ${v.d}-atelier »`, 'ok'], ['Wi-Fi « Voisin-Fibre »', 'out', 'Ce Wi-Fi est à quelqu’un d’autre.']], ['Clé trouvée en 6 minutes : 10 chiffres.', 'WPS : actif.'], ['Aucune clé trouvée. WPS coupé.', 'Les tablettes de l’atelier sont reconnectées.'])],
  preuve: ask('Note le temps', ['En combien de minutes la clé tombe-t-elle ?', '6', 'Première ligne.', 'un nombre']),
  tools: [T('box', 'Réglages de la borne', '📡', 'borne.example', [P('wifi', 'Wi-Fi atelier', [C('mode', 'Sécurité', ['WPA2', 'WPA2/WPA3 (mixte)', 'Aucune']), C('cle', 'Clé', ['Numéro de téléphone', 'Nom de l’entreprise + année', '20 caractères au hasard'])]), P('wps', 'Connexion rapide', [C('wps', 'WPS')])])],
  cfg: { mode: 'WPA2', cle: 'Numéro de téléphone', wps: true },
  fix: [F('Choisis une sécurité récente et une clé au hasard.', 'box', 'wifi', { mode: 'WPA2/WPA3 (mixte)', cle: '20 caractères au hasard' }, 'la clé reste devinable, ou la sécurité est ancienne.'), F('Coupe la connexion rapide.', 'box', 'wps', { wps: false }, 'le code WPS contourne la clé.')],
  casse: (c) => (c.mode === 'Aucune' ? 'Le Wi-Fi est ouvert à toute la rue.' : null),
  bilan: choose('Pense à la suite', Q('Un salarié quitte l’entreprise. Que faire du Wi-Fi à clé partagée ?', 'Changer la clé', [['Rien, il ne reviendra pas', 'Il la connaît encore, et son téléphone aussi.'], ['Cacher le nom du Wi-Fi', 'Un nom caché se retrouve facilement.']])),
  lesson: ['En WPA2, une clé faible se casse hors ligne.', '20 caractères au hasard, WPS coupé.', 'Clé partagée : on la change après un départ.'], fx: 'Une clé Wi-Fi ne se devine pas : elle se tire au hasard.',
}));

const sql = H({ z: 6, n: 3, id: 'injection', t: 'L’injection SQL', min: 12, w: ['injectionsql', 'requeteprep'] }, (v) => ({
  tk: ['On entre sans mot de passe', `Sur la page de connexion de ${v.co}, une saisie bizarre ouvre le compte administrateur. Comprends pourquoi et demande la bonne correction au développeur.`, 'Séparer la saisie de la commande.', 'La saisie piégée est traitée comme du simple texte.'],
  i: 'Un site parle à sa base de données avec des commandes SQL. S’il colle la saisie du visiteur directement dans la commande, le visiteur peut écrire un bout de commande à la place de son nom.',
  fl: [['⌨️', 'Saisie', 'du visiteur'], ['🧾', 'Commande SQL', 'collée dedans'], ['🧱', 'Requête préparée', 'séparée']],
  kid: 'SQL est le langage des bases de données. Dans une injection SQL, le site confond ce que la personne tape avec ses propres ordres. La requête préparée règle le problème : la commande est fixée d’abord, puis la saisie arrive à part, toujours comme du texte.',
  cmp: [['🧾', 'Commande collée', 'Le site fabrique sa commande avec le texte reçu. C’est la faille.'], ['🧱', 'Requête préparée', 'Un emplacement réservé pour la saisie. Elle ne peut plus devenir un ordre.'], ['👤', 'Compte limité', 'Le compte du site ne peut lire que ses tables. Il limite les dégâts.']],
  notes: ['Un pare-feu applicatif (WAF) bloque des essais connus, mais ne corrige pas le code.', 'Ton rôle : décrire la faille, vérifier la correction. Le code est changé par le développeur.'],
  atk: [A('sql', 'Une saisie qui devient un ordre', 'Le pirate remplit le champ « Nom ».', [['🏢', 'La commande du site : « cherche le compte dont le nom est [saisie] et le mot de passe est [saisie] ».'], ['🕵️', 'Il tape un nom suivi d’un bout de commande qui veut dire « ou toujours vrai ».'], ['🏢', 'La base lit : « cherche le compte… ou toujours vrai ». Tous les comptes conviennent.'], ['⚠️', 'Le site ouvre le premier compte de la liste : l’administrateur.']],
    [[`Copie de test du site ${v.dom}`, 'ok'], ['Site en production', 'out', 'L’accord prévoit une copie de test. On ne touche pas à la vraie base.']], ['Connecté : administrateur, sans mot de passe.', 'Le compte du site peut lire 14 tables, dont « salaires ».'], ['Réponse : « Nom ou mot de passe incorrect ». La saisie est restée du texte.', 'Les vrais comptes se connectent.'])],
  preuve: ask('Mesure l’étendue', ['Combien de tables le compte du site peut-il lire ?', '14', 'Deuxième ligne du résultat.', 'un nombre']),
  tools: [code(v, [P('form', 'Page de connexion', [C('req', 'Commande vers la base', ['Texte collé', 'Texte collé, mots interdits filtrés', 'Requête préparée'])]), P('bdd', 'Compte de la base', [C('droit', 'Droits du compte du site', ['Toutes les tables', 'Ses tables seulement', 'Aucun droit'])])])],
  cfg: { req: 'Texte collé', droit: 'Toutes les tables' },
  fix: [F('Fais séparer la saisie de la commande.', 'dev', 'form', { req: 'Requête préparée' }, 'la saisie peut encore devenir un ordre (un filtre de mots se contourne).'), F('Réduis ce que le site peut lire.', 'dev', 'bdd', { droit: 'Ses tables seulement' }, 'le site peut encore lire des tables qui ne le concernent pas.')],
  casse: (c) => (c.droit === 'Aucun droit' ? 'Le site ne lit plus sa base : page blanche.' : null),
  bilan: choose('Choisis la vraie correction', Q('Le développeur propose d’interdire l’apostrophe dans les champs. Que réponds-tu ?', 'Ça ne suffit pas : il faut des requêtes préparées', [['Parfait', 'D’autres saisies passent, et M. O’Connor ne peut plus écrire son nom.'], ['Il faut fermer la page de connexion', 'La correction existe et elle est simple.']])),
  lesson: ['La saisie ne doit jamais devenir un ordre.', 'Requête préparée, partout.', 'Un compte de base limité.'], fx: 'Requête préparée : la saisie reste du texte.',
}));

const xss = H({ z: 6, n: 4, id: 'script', t: 'Le script caché dans un commentaire', min: 12, w: ['xss', 'echappement'] }, (v) => ({
  tk: ['Le livre d’or affiche une fenêtre bizarre', `Un commentaire sur le site de ${v.co} fait apparaître une fausse page de connexion chez tous les visiteurs. Explique et corrige.`, 'Afficher les commentaires comme du texte.', 'Un commentaire reste un commentaire.'],
  i: 'Un navigateur exécute les scripts qu’il trouve dans une page. Si le site affiche un commentaire sans le transformer, un visiteur peut y glisser un script. Il s’exécute alors chez tous les autres visiteurs.',
  fl: [['💬', 'Commentaire', 'avec un script'], ['🌐', 'La page', 'l’affiche tel quel'], ['🔤', 'Échappement', 'du texte seulement']],
  kid: 'Cette faille s’appelle XSS, pour « cross-site scripting ». Le script s’exécute dans le navigateur de la victime, avec sa session ouverte. L’échappement transforme les signes spéciaux en simple texte : le navigateur les affiche, sans les exécuter.',
  cmp: [['🔤', 'Échappement', 'Le code reçu devient du texte affiché. La correction principale.'], ['🚧', 'CSP', '« Content Security Policy » : la page dit au navigateur quels scripts sont permis.'], ['🍪', 'Cookie HttpOnly', 'Le cookie de session n’est plus lisible par un script.']],
  notes: ['Même risque dans un nom d’utilisateur, un titre de fichier ou un message d’erreur.', 'Pour prouver la faille, un auditeur affiche un simple message, il ne vole rien.'],
  atk: [A('xss', 'Le commentaire qui agit', 'Le pirate écrit dans le livre d’or.', [['🕵️', 'Il poste un commentaire qui contient un petit script.'], ['🏢', 'Le site enregistre le commentaire et l’affiche tel quel.'], ['🏢', `${v.p[1].first} ouvre la page. Son navigateur exécute le script.`], ['⚠️', 'Le script envoie le cookie de session au pirate : il est connecté à sa place.']],
    [['Livre d’or (copie de test)', 'ok'], ['Navigateur des vrais clients', 'out', 'On ne teste jamais sur de vrais visiteurs.']], ['Script exécuté chez 260 visiteurs dans la journée.', 'Cookie de session lisible : oui.'], ['Le script s’affiche comme du texte, il ne fait rien.', 'Les vrais commentaires s’affichent.'])],
  preuve: ask('Mesure la portée', ['Combien de visiteurs ont exécuté le script ?', '260', 'Première ligne.', 'un nombre']),
  tools: [code(v, [P('com', 'Livre d’or', [C('aff', 'Affichage des commentaires', ['Tel quel', 'Échappé (texte)', 'Commentaires supprimés'])]), P('prot', 'Protections du navigateur', [C('csp', 'Politique CSP', ['Aucune', 'Scripts du site seulement']), C('httponly', 'Cookie de session en HttpOnly')])])],
  cfg: { aff: 'Tel quel', csp: 'Aucune', httponly: false },
  fix: [F('Affiche les commentaires comme du texte.', 'dev', 'com', { aff: 'Échappé (texte)' }, 'les scripts reçus s’exécutent encore.'), F('Ajoute les deux protections du navigateur.', 'dev', 'prot', { csp: 'Scripts du site seulement', httponly: true }, 'si une autre page a la même faille, le cookie reste volable.')],
  casse: (c) => (c.aff === 'Commentaires supprimés' ? 'Le livre d’or est vide : les clients se plaignent.' : null),
  bilan: sort('Injection SQL ou XSS ?', { s: '🗄️ Injection SQL', x: '🌐 XSS' }, [['La base de données obéit à une saisie', 's', 'La victime est le serveur.'], ['Un script s’exécute chez un visiteur', 'x', 'La victime est le navigateur.'], ['Corrigé par des requêtes préparées', 's', 'La commande et la saisie sont séparées.'], ['Corrigé par l’échappement à l’affichage', 'x', 'Le script devient du texte.']]),
  lesson: ['XSS : un script s’exécute chez le visiteur.', 'On échappe tout ce qu’on affiche.', 'CSP et HttpOnly en plus.'], fx: 'Ce qui vient d’un visiteur s’affiche comme du texte.',
}));

const idor = H({ z: 6, n: 5, id: 'numero', t: 'Le numéro dans l’adresse', min: 10, w: ['controleacces'], v: () => ({ f: rint(3100, 3900) }) }, (v) => ({
  tk: ['Je vois la facture d’un autre client', `Un client de ${v.co} a changé un chiffre dans l’adresse de sa facture et a vu celle de quelqu’un d’autre. Vérifie et corrige.`, 'Vérifier à qui appartient chaque facture.', 'Chaque client ne voit que ses factures.'],
  i: 'Le site vérifie que tu es connecté, mais pas que la facture est à toi. Il suffit de changer le numéro dans l’adresse. Aucun outil, aucune technique : juste un oubli.',
  fl: [['🔗', 'facture=…', 'dans l’adresse'], ['✏️', 'Autre numéro', 'autre client'], ['🛂', 'Contrôle', 'à chaque demande']],
  kid: 'Le contrôle d’accès répond à deux questions différentes : qui es-tu, et as-tu le droit de voir ceci ? Ici, la deuxième manque. Le contrôle se fait sur le serveur, à chaque demande, car tout ce qui est dans le navigateur peut être modifié.',
  cmp: [['🪪', 'Authentification', 'Qui es-tu ? Le mot de passe et la MFA.'], ['🛂', 'Autorisation', 'As-tu le droit de voir cette facture ? C’est ce contrôle qui manque.'], ['🔀', 'Numéro au hasard', 'Plus difficile à deviner, mais ne remplace pas le contrôle.']],
  notes: ['Cette famille de failles, « contrôle d’accès défaillant », est en tête de la liste OWASP des risques web.', 'Pendant un audit, deux comptes de test suffisent : on n’ouvre pas les factures de vrais clients.'],
  atk: [A('idor', 'Changer un chiffre', 'Deux comptes de test sont créés pour l’audit.', [['🕵️', `Connecté en client A, il ouvre …/facture=${v.f}.`], ['🕵️', `Il remplace ${v.f} par ${v.f + 1}.`], ['🏢', 'Le site vérifie la connexion, pas le propriétaire.'], ['⚠️', 'La facture du client B s’affiche, avec son adresse.']],
    [['Portail, comptes de test A et B', 'ok'], ['Factures de vrais clients', 'out', 'Données personnelles : on utilise des comptes de test.']], [`Facture ${v.f + 1} affichée : client B.`, 'Contrôle du propriétaire : absent.'], [`Facture ${v.f + 1} : « Accès refusé ». Une ligne est ajoutée au journal.`, `Facture ${v.f} : le client A voit la sienne.`])],
  preuve: ask('Note la preuve', ['Quel numéro de facture montre le client B ?', String(v.f + 1), 'C’est le numéro après celui du client A.', 'un nombre']),
  tools: [code(v, [P('fact', 'Page des factures', [C('ctrl', 'Contrôle du propriétaire', ['Aucun', 'Dans la page (navigateur)', 'Sur le serveur, à chaque demande']), C('page', 'Page en service')]), P('log', 'Journal', [C('refus', 'Noter les accès refusés')])])],
  cfg: { ctrl: 'Aucun', page: true, refus: false },
  fix: [F('Fais contrôler le propriétaire au bon endroit.', 'dev', 'fact', { ctrl: 'Sur le serveur, à chaque demande' }, 'un contrôle dans le navigateur se contourne.'), F('Garde une trace des refus.', 'dev', 'log', { refus: true }, 'personne ne verra les prochains essais.')],
  casse: (c) => (!c.page ? 'Plus aucun client ne peut voir ses factures.' : null),
  bilan: choose('Vérifie que tu as compris', Q('Le site cache le bouton « Factures » aux autres clients. Est-ce suffisant ?', 'Non, on peut toujours taper l’adresse', [['Oui, ils ne le voient plus', 'Cacher n’est pas contrôler.']]), Q('Où faut-il faire le contrôle ?', 'Sur le serveur', [['Dans le navigateur', 'Tout ce qui est dans le navigateur peut être modifié.']])),
  lesson: ['Être connecté ne donne pas tous les droits.', 'Contrôle sur le serveur, à chaque demande.', 'Deux comptes de test pour prouver.'], fx: 'Connecté ne veut pas dire autorisé.',
}));

const boss = H({ z: 6, n: 6, id: 'boss', t: 'Le portail client', min: 16, boss: true, w: ['injectionsql', 'controleacces', 'echappement'] }, (v) => ({
  tk: ['Le portail ouvre lundi', `${v.co} met son portail client en ligne lundi. Deux failles restent. Trouve-les sur la copie de test, fais-les corriger, et vérifie que les clients peuvent travailler.`, 'Contrôler le portail avant l’ouverture.', 'Le portail peut ouvrir.'],
  i: 'On teste un site avant de l’ouvrir, pas après. Le champ de recherche et la page de téléchargement ont deux défauts différents. Chacun demande sa propre correction.',
  fl: [['🔍', 'Recherche', 'parle à la base'], ['📎', 'Téléchargement', 'à qui est-ce ?'], ['🚀', 'Ouverture', 'après vérification']],
  kid: 'Les failles web viennent presque toujours d’une confiance mal placée : le site croit ce que le visiteur envoie. On vérifie donc tout sur le serveur : le contenu des champs et le droit d’accès. La correction se fait sur la copie de test, puis part en production.',
  cmp: [['🧪', 'Copie de test', 'Mêmes pages, fausses données. On peut casser sans risque.'], ['✅', 'Vérifier sur le serveur', 'Champs, droits, taille des fichiers : jamais seulement dans le navigateur.'], ['📋', 'OWASP Top 10', 'La liste des dix grands risques web, à relire avant une ouverture.']],
  notes: ['Le rapport donne la page, le compte de test et le résultat. Pas de données réelles.', 'Après l’ouverture, on surveille les refus dans le journal.'],
  atk: [A('recherche', 'Le champ de recherche', 'La recherche envoie sa saisie à la base.', [['🕵️', 'Il tape un bout de commande dans la recherche.'], ['🏢', 'Le site le colle dans sa commande SQL.'], ['⚠️', 'La page affiche la table des comptes au lieu des produits.']], [['Recherche (copie de test)', 'ok'], ['Portail d’un concurrent', 'out', 'Aucun accord.']], ['Lignes de la table « comptes » affichées : 950.'], ['Résultat : « Aucun produit trouvé ». La saisie est restée du texte.', 'La recherche de vrais produits marche.']),
    A('fichier', 'Le lien de téléchargement', 'Chaque contrat a un numéro dans son lien.', [['🕵️', 'Connecté en client A, il change le numéro du contrat.'], ['🏢', 'Le serveur envoie le fichier sans vérifier.'], ['⚠️', 'Il télécharge les contrats des autres, un par un.']], [['Contrats des comptes de test', 'ok'], ['Contrats réels', 'out', 'On utilise les comptes de test.']], ['Contrats téléchargés sans droit : 37.'], ['Contrat du client B : « Accès refusé ».', 'Le client A télécharge le sien.'])],
  preuve: ask('Remplis le rapport de test', ['Combien de lignes de comptes sont affichées ?', '950', 'Premier résultat.', 'un nombre'], ['Combien de contrats téléchargés sans droit ?', '37', 'Deuxième résultat.', 'un nombre']),
  tools: [code(v, [P('rech', 'Recherche', [C('req', 'Commande vers la base', ['Texte collé', 'Texte collé, mots interdits filtrés', 'Requête préparée'])]), P('dl', 'Téléchargement des contrats', [C('ctrl', 'Contrôle du propriétaire', ['Aucun', 'Dans la page (navigateur)', 'Sur le serveur, à chaque demande', 'Téléchargement coupé'])]), P('ouv', 'Mise en ligne', [C('donnees', 'Données de la copie de test', ['Vraies données clients', 'Données inventées'])])])],
  cfg: { req: 'Texte collé', ctrl: 'Aucun', donnees: 'Vraies données clients' },
  fix: [F('Corrige la recherche.', 'dev', 'rech', { req: 'Requête préparée' }, 'la saisie peut encore devenir un ordre.', 'recherche'), F('Corrige le téléchargement.', 'dev', 'dl', { ctrl: 'Sur le serveur, à chaque demande' }, 'le propriétaire du contrat n’est pas vérifié sur le serveur.', 'fichier'), F('Retire les vraies données de la copie de test.', 'dev', 'ouv', { donnees: 'Données inventées' }, 'la copie de test contient de vrais clients.')],
  casse: (c) => (c.ctrl === 'Téléchargement coupé' ? 'Les clients ne peuvent plus récupérer leur contrat.' : null),
  bilan: choose('Feu vert ?', Q('Quand donnes-tu ton accord pour l’ouverture ?', 'Quand les deux attaques échouent et que les clients de test travaillent normalement', [['Quand le développeur dit que c’est corrigé', 'On vérifie en rejouant l’attaque.'], ['Lundi, la date est fixée', 'Une faille connue ne part pas en ligne.']])),
  lesson: ['Tester avant d’ouvrir.', 'Ne jamais croire ce que le visiteur envoie.', 'Rejouer l’attaque avant le feu vert.'], fx: 'On teste avant l’ouverture, pas après.',
}));

export const HACK_Z6 = [jumeau, cle, sql, xss, idor, boss];
