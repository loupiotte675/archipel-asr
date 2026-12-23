// Île Hacking éthique · Zone 4 · Les failles : lire une fiche CVE, le score CVSS, trier l'urgent, du scan à la fiche,
// corriger et vérifier, et le boss « trois fuites dans la coque ». Les numéros de failles sont inventés (CVE-2026-X…).
import { pirate, lab, hkSim, goKali, cmd, fix, toWeb, back, exObj, act, openWeb, choose, sort, order, ask, Q, nm, used, pick, rint, shuffle } from './hk-common.js';
import { failles, CVEDB } from '../sim/hksites.js';
import { P } from './hk-z3-scan.js';

const F = (id, soft, short, what, bad, good, score, access, used) => ({ id: `CVE-2026-X${id}`, soft, short, what, bad, good, score, access, used });
const WEB = F(1042, 'nginx', 'exécution de code', 'Une page spécialement fabriquée permet de lancer des commandes sur le serveur.', 'avant 1.24.0', '1.24.0', 9.8, 'aucun, depuis le réseau', true);
const FTP = F(1107, 'vsftpd', 'connexion sans mot de passe', 'Un visiteur peut lire les fichiers sans compte.', 'toutes jusqu’à 3.0.3', 'pas encore de correctif', 7.5, 'aucun, depuis le réseau', false);
const SQL = F(1220, 'MariaDB', 'ralentissement', 'Un utilisateur connecté peut ralentir la base.', 'avant 10.11.8', '10.11.8', 4.3, 'un compte sur la base', false);
const PDF = F(1311, 'PDFator', 'plantage', 'Un PDF abîmé ferme le logiciel.', 'avant 3.2', '3.2', 2.6, 'ouvrir un fichier', false);
const ALL = [WEB, FTP, SQL, PDF];
const SITE = [['Base des failles', CVEDB]];
const goDb = openWeb('cve', 'Base des failles', CVEDB);
const seen = (f) => act(`Ouvre la fiche ${f.id} (${f.soft}).`, `Cherche ${f.soft}, puis touche ${f.id}.`, 'hk-cve', (e) => e.id === f.id);

const lire = pirate({
  z: 4, n: 1, id: 'cve', title: 'La fiche de la faille', min: 10, words: ['cve', 'vulnerabilite'],
  v: () => ({ f: pick([0, 2]) }),
  tk: [(v) => `C’est quoi ${ALL[v.f].id} ?`, (v) => `On parle partout de ${ALL[v.f].id}. Lis sa fiche et dis-moi : quel logiciel, et dans quelle version c’est corrigé ?`, 'Lire une CVE.', 'La fiche est comprise.'],
  intro: 'Chaque faille connue reçoit un numéro unique : CVE-année-numéro. Comme une plaque d’immatriculation, tout le monde parle de la même. La fiche dit : le LOGICIEL, les VERSIONS touchées, la version CORRIGÉE, l’ACCÈS nécessaire, et si des pirates l’utilisent déjà. (Ici, les numéros avec un X sont inventés.)',
  flow: [['🔢', 'CVE-2026-X…', 'le numéro'], ['📦', 'Versions touchées', ''], ['🩹', 'Corrigée dans', '']],
  kid: 'C’est la fiche de rappel d’un jouet : « Le modèle 2 vendu avant mai a une vis dangereuse. Échangez-le contre le modèle 3. »',
  cmp: [['🔢', 'CVE', 'Le numéro du rappel.'], ['📦', 'Versions touchées', 'Les modèles dangereux.'], ['🩹', 'Version corrigée', 'Le nouveau modèle.']],
  sites: SITE, notes: ['Les vraies bases : cve.org, nvd.nist.gov, et en français les bulletins du CERT-FR (cert.ssi.gouv.fr).'],
  sim: (v, S) => { const f = ALL[v.f]; return hkSim(S, lab(v), [ask('q', '📄 La fiche', ['Quel logiciel est touché ?', f.soft, 'Ligne « Logiciel ».', 'un nom'], ['Corrigée dans quelle version ?', f.good, 'Ligne « Corrigée dans ».', 'x.y.z']), choose('d', '🧠 On vérifie', Q(`Ton serveur a ${f.soft} ${f.good}. Es-tu touché ?`, 'Non, c’est la version corrigée', [['Oui', 'Relis : « avant » cette version.']]))], [failles(S, ALL)]); },
  obj: [goDb, { ...act((v) => `Ouvre la fiche ${ALL[v.f].id}.`, (v) => `Touche ${ALL[v.f].id}.`, 'hk-cve', (e, v) => e.id === ALL[v.f].id), hints: ['Tape le numéro ou le logiciel dans la recherche.', 'Touche la ligne qui porte le bon numéro.'] }, exObj('q', 'Remplis.', (v) => `${ALL[v.f].soft} · ${ALL[v.f].good}`), exObj('d', 'Es-tu touché ?', 'Non : version corrigée.')],
  lesson: ['CVE = le numéro unique d’une faille.', 'Versions touchées et version corrigée.', 'CERT-FR publie les alertes en français.'], fl: 'La fiche de rappel d’un jouet.',
});

const score = pirate({
  z: 4, n: 2, id: 'cvss', title: 'La note sur dix', min: 10, words: ['cvss', 'cve'],
  tk: ['Que veut dire « CVSS 9.8 » ?', 'Le directeur demande si 9.8, c’est grave. Apprends à lire la note et classe nos quatre failles.', 'Le score CVSS.', 'Les notes sont claires.'],
  intro: 'Le score CVSS note une faille de 0 à 10. 0,1 à 3,9 = faible, 4 à 6,9 = moyenne, 7 à 8,9 = élevée, 9 à 10 = CRITIQUE. La note monte quand : on peut attaquer à distance, sans compte, sans que personne ne clique, et que les dégâts sont gros. Va voir les fiches pour trouver les notes.',
  flow: [['🟢', '0 – 3,9', 'faible'], ['🟡', '4 – 6,9', 'moyenne'], ['🟠', '7 – 8,9', 'élevée'], ['🔴', '9 – 10', 'critique']],
  kid: 'Comme la météo : vert, jaune, orange, rouge. En rouge, on rentre les chaises du jardin tout de suite.',
  cmp: [['🌧️', '4.3', 'Une averse.'], ['⛈️', '7.5', 'Un orage.'], ['🌪️', '9.8', 'La tempête : on agit maintenant.']],
  sites: SITE, notes: ['La note parle de la faille seule. Elle ne sait pas si TON serveur est important : c’est la mission suivante.'],
  sim: (v, S) => hkSim(S, lab(v), [sort('tri', '🌦️ Quelle couleur ?', { c: '🔴 Critique', h: '🟠 Élevée', m: '🟡 Moyenne', l: '🟢 Faible' }, [[`${WEB.id} (nginx)`, 'c', '9.8 : critique.'], [`${FTP.id} (vsftpd)`, 'h', '7.5 : élevée.'], [`${SQL.id} (MariaDB)`, 'm', '4.3 : moyenne.'], [`${PDF.id} (PDFator)`, 'l', '2.6 : faible.']]), choose('q', '📈 Ce qui fait monter la note', Q('Quelle faille a la note la plus haute ?', 'Attaquable à distance, sans compte', [['Il faut être assis devant le PC', 'Beaucoup plus difficile pour un pirate : la note baisse.'], ['Il faut déjà un compte admin', 'Il est déjà maître des lieux : la note baisse.']]))], [failles(S, ALL)]),
  obj: [goDb, seen(WEB), seen(FTP), exObj('tri', 'Classe les quatre failles.', 'nginx critique, vsftpd élevée, MariaDB moyenne, PDFator faible.'), exObj('q', 'Réponds.', 'À distance, sans compte.')],
  lesson: ['CVSS de 0 à 10.', '9 et plus = critique.', 'À distance et sans compte = le pire.'], fl: 'La météo : vert, jaune, orange, rouge.',
});

const trier = pirate({
  z: 4, n: 3, id: 'trier', title: 'Par où commencer ?', min: 9, words: ['risque', 'priorite', 'cvss'],
  tk: ['200 failles, 2 techniciens', 'L’outil d’analyse a sorti 200 lignes. On ne peut pas tout corriger aujourd’hui. Dis-nous par quoi commencer.', 'Trier par risque réel.', 'La liste est triée.'],
  intro: 'La note ne suffit pas. On pose trois questions : 1) Est-ce DÉJÀ UTILISÉ par des pirates ? 2) Le serveur est-il EXPOSÉ à Internet ? 3) Que PERD-on s’il tombe ? Une faille à 7,5 utilisée en ce moment sur un serveur exposé passe avant une 9,8 sur une machine de test débranchée.',
  flow: [['🔥', 'Déjà utilisée ?', ''], ['🌍', 'Exposée ?', ''], ['💎', 'Précieux ?', '']],
  kid: 'Aux urgences, on ne passe pas dans l’ordre d’arrivée. Celui qui saigne passe avant celui qui a un bleu.',
  cmp: [['🩸', 'Utilisée + exposée', 'Il saigne : tout de suite.'], ['🤕', 'Grave mais isolée', 'Il attend un peu, sous surveillance.'], ['🩹', 'Faible', 'Un pansement, à la prochaine ronde.']],
  notes: ['L’agence américaine CISA publie une liste des failles déjà utilisées (KEV) : beaucoup d’équipes commencent par là.'],
  sim: (v, S) => hkSim(S, null, [order('ordre', '🚑 Du plus urgent au moins urgent', ['VPN exposé à Internet, faille déjà utilisée (8.8)', 'Site web exposé, faille non utilisée (8.1)', 'Serveur de fichiers interne (7.5)', 'PC de test isolé (9.8)', 'Imprimante, affichage bizarre (2.1)']), choose('q', '🧠 Les pièges', Q('Pourquoi la 9.8 passe-t-elle après ?', 'La machine est isolée : personne ne peut l’atteindre', [['Parce que la note est fausse', 'La note est juste, mais elle ne connaît pas ton réseau.']]), Q('Le correctif du VPN demande une coupure de 10 minutes. Quand ?', 'Aujourd’hui, en prévenant les utilisateurs', [['Aux prochaines vacances', 'Elle est utilisée EN CE MOMENT.']]))]),
  obj: [exObj('ordre', 'Classe les cinq failles.', 'Exposé et utilisé d’abord, puis exposé, puis interne, puis isolé, puis faible.'), exObj('q', 'Réponds.', 'Machine isolée · aujourd’hui.')],
  lesson: ['Utilisée ? Exposée ? Précieuse ?', 'La note seule ne suffit pas.', 'VPN et sites exposés d’abord.'], fl: 'Les urgences : celui qui saigne passe avant.',
});

const croiser = pirate({
  z: 4, n: 4, id: 'croiser', title: 'Du scan à la fiche', min: 12, words: ['version', 'cve', 'fauxpositif'],
  v: () => ({ old: pick([true, false]) }),
  tk: ['srv-web est-il touché ?', 'Une faille nginx critique vient de sortir. Trouve la version de nginx sur srv-web, compare avec la fiche, et conclus.', 'nmap -sV, puis la fiche.', 'On sait si on est touché.'],
  intro: 'La méthode : 1) nmap -sV srv-web donne la version. 2) la fiche donne les versions touchées. 3) on COMPARE, numéro par numéro, de gauche à droite : 1.22 est avant 1.24 ; 1.9 est avant 1.10 (9 < 10). Annoncer une faille qui n’existe pas = un « faux positif » : ça fait perdre du temps à tout le monde.',
  flow: [['🏷️', 'Version vue', 'nmap -sV'], ['📄', 'Versions touchées', 'la fiche'], ['⚖️', 'Comparer', '']],
  kid: 'Le rappel dit « jouets vendus avant mai ». Tu regardes la date sur TON jouet avant de le jeter.',
  cmp: [['🏷️', 'nmap -sV', 'La date sur ton jouet.'], ['📄', 'La fiche', 'La date du rappel.'], ['🙃', 'Faux positif', 'Jeter un jouet qui allait bien.']],
  work: ['nmap -sV srv-web'], sites: SITE, notes: ['Attention à 1.9 et 1.10 : ce ne sont pas des nombres à virgule. 1.10 est plus récent.'],
  sim: (v, S) => { const w = lab(v); const ver = v.old ? '1.22.1' : '1.26.2'; w.W.pkgs.installed.set('nginx', ver); return hkSim(S, w, [ask('ver', '🏷️ La version', ['Version de nginx sur srv-web :', ver, 'nmap -sV srv-web', 'x.y.z']), choose('q', '⚖️ La conclusion', { q: 'srv-web est-il touché par ' + WEB.id + ' ?', options: [{ t: 'Oui, sa version est avant 1.24.0', ok: v.old, f: v.old ? 'Bien comparé.' : `Compare encore : ${ver} est après 1.24.0.` }, { t: 'Non, sa version est corrigée', ok: !v.old, f: v.old ? `Compare encore : ${ver} est avant 1.24.0.` : 'Bien comparé.' }] }, Q('Laquelle est la plus récente ?', '1.10.0', [['1.9.8', 'On compare 9 et 10 : 10 est plus grand.']]))], [failles(S, ALL)]); },
  obj: [goKali, cmd('Trouve la version de nginx.', 'nmap -sV srv-web', (e) => nm(e, /VERSION/, /nginx/)), exObj('ver', 'Note-la.', (v) => (v.old ? '1.22.1' : '1.26.2')), goDb, seen(WEB), exObj('q', 'Conclus.', (v) => (v.old ? 'Touché (1.22.1 < 1.24.0) · 1.10.0' : 'Pas touché (1.26.2 > 1.24.0) · 1.10.0'))],
  lesson: ['Version vue contre versions touchées.', '1.10 est après 1.9.', 'Faux positif = fausse alerte.'], fl: 'Regarder la date sur ton jouet avant de le jeter.',
});

const patcher = pirate({
  z: 4, n: 5, id: 'corriger', title: 'Boucher le trou', min: 14, words: ['correctif', 'upgrade', 'remediation'],
  tk: ['Corrige la faille nginx de srv-web', `${WEB.id} (critique) touche srv-web. Le correctif 1.24.0 est dans les dépôts. Applique-le et prouve que c’est réglé.`, 'Mettre à jour, vérifier.', 'La faille est corrigée.'],
  intro: 'Trouver → réparer → vérifier. 1) nmap -sV srv-web : on note l’ancienne version. 2) sur srv-web : sudo apt update puis sudo apt upgrade -y, puis sudo systemctl restart nginx (sinon l’ancien programme tourne encore en mémoire !). 3) exit, et nmap -sV srv-web : la version a changé.',
  flow: [['🔦', '1.22.1', 'touchée'], ['📦', 'apt upgrade', ''], ['🔁', 'restart', ''], ['✅', '1.24.0', '']],
  kid: 'Tu changes la vis du jouet, mais tu dois le remonter pour que ça serve. Puis tu tires dessus pour vérifier.',
  cmp: [['📦', 'upgrade', 'Changer la vis.'], ['🔁', 'restart', 'Remonter le jouet.'], ['✅', 'Rescanner', 'Tirer dessus pour vérifier.']],
  work: ['nmap -sV srv-web', 'ssh admin@srv-web', 'sudo apt update', 'sudo apt upgrade -y', 'sudo systemctl restart nginx', 'exit', 'nmap -sV srv-web'], notes: ['En production : une sauvegarde ou un point de contrôle AVANT, et un test du site APRÈS.'],
  sim: (v, S) => { const w = lab(v, { web: (X) => { X.pkgs.repo.nginx.newver = '1.24.0'; } }); w.W.svcs.nginx.apply = (x) => { x.live = x.pkgs.installed.get('nginx'); }; w.W.live = '1.22.1'; w.net.hosts.find((h) => h.name === 'srv-web').ports = ((f) => () => f().map((p) => (p.port === 80 ? { ...p, ver: `nginx ${w.W.live}` } : p)))(w.net.hosts.find((h) => h.name === 'srv-web').ports); return hkSim(S, w); },
  obj: [goKali, cmd('Trouve : note la version touchée.', 'nmap -sV srv-web', (e) => nm(e, /nginx 1\.22/)), toWeb, cmd('Relis le catalogue.', 'sudo apt update', (e) => used(e, 'apt') && /update/.test(e.line)), fix('Installe le correctif.', 'sudo apt upgrade -y', (st) => st.W.pkgs.installed.get('nginx') === '1.24.0'), fix('Redémarre nginx pour charger la nouvelle version.', 'sudo systemctl restart nginx', (st) => st.W.live === '1.24.0'), back, cmd('Vérifie depuis Kali.', 'nmap -sV srv-web', (e) => nm(e, /nginx 1\.24\.0/))],
  lesson: ['apt update, apt upgrade, restart.', 'Sans redémarrage, l’ancienne version tourne encore.', 'On rescanne pour prouver.'], fl: 'Changer la vis, remonter, tirer dessus.',
});

const boss = pirate({
  z: 4, n: 6, id: 'boss', boss: true, title: 'Trois fuites dans la coque', min: 20, words: ['cve', 'remediation', 'contournement'],
  tk: ['srv-web : trois services, trois failles', 'Scanne srv-web, cherche les fiches, décide de l’ordre, puis répare. Attention : l’une des failles n’a PAS encore de correctif.', 'Scanner, chercher, trier, réparer.', 'La coque est étanche.'],
  intro: 'Le vrai travail, en entier. Pour une faille SANS correctif, on utilise un CONTOURNEMENT : on ferme le service s’il ne sert pas (sudo systemctl disable --now vsftpd), ou on le cache derrière un pare-feu. Les autres se corrigent avec apt update et apt upgrade.',
  flow: [['🔦', 'Scanner', ''], ['📄', '3 fiches', ''], ['🚑', 'Trier', ''], ['🔧', 'Réparer', ''], ['✅', 'Rescanner', '']],
  kid: 'La barque a trois trous. On bouche d’abord le plus gros. Et pour celui où on n’a pas de bouchon, on ferme le compartiment.',
  cmp: [['🩹', 'Correctif', 'Le bouchon à la bonne taille.'], ['🚪', 'Contournement', 'Fermer le compartiment en attendant.'], ['✅', 'Rescan', 'Vérifier que le fond est sec.']],
  work: ['nmap -sV srv-web', 'ssh admin@srv-web', 'sudo apt update', 'sudo apt upgrade -y', 'sudo systemctl disable --now vsftpd', 'exit', 'nmap -sV srv-web'], sites: SITE, notes: ['Un contournement se note dans le rapport : il faudra y revenir quand le correctif sortira.'],
  sim: (v, S) => hkSim(S, lab(v, { ports: [P(21), P(3306, { newver: '10.11.8' })], web: (X) => { X.pkgs.repo.nginx.newver = '1.24.0'; } }), [order('ordre', '🚑 L’ordre des réparations', ['nginx (9.8, déjà utilisée)', 'vsftpd (7.5, sans correctif)', 'MariaDB (4.3, il faut un compte)']), choose('q', '🧠 Sans correctif', Q('Que faire pour vsftpd, qui ne sert plus ?', 'L’arrêter et le désactiver', [['Attendre le correctif sans rien faire', 'La porte reste ouverte pendant ce temps.'], ['Changer son port', 'Un scan complet la retrouve en 15 secondes.']]))], [failles(S, ALL)]),
  obj: [goKali, cmd('Scanne les versions.', 'nmap -sV srv-web', (e) => nm(e, /vsftpd/, /MariaDB/)), goDb, seen(WEB), seen(FTP), seen(SQL), exObj('ordre', 'Trie les réparations.', 'nginx, vsftpd, MariaDB.'), exObj('q', 'Décide pour vsftpd.', 'Arrêter et désactiver.'), toWeb, fix('Applique les correctifs (nginx et MariaDB).', 'sudo apt update && sudo apt upgrade -y', (st) => st.W.pkgs.installed.get('nginx') === '1.24.0' && st.W.pkgs.installed.get('mariadb') === '10.11.8', 'apt update d’abord, puis apt upgrade.'), fix('Ferme vsftpd pour de bon.', 'sudo systemctl disable --now vsftpd', (st) => st.W.svcs.vsftpd.active !== 'active' && !st.W.svcs.vsftpd.enabled), back, cmd('Prouve que tout est réparé.', 'nmap -sV srv-web', (e) => nm(e, /nginx 1\.24\.0/, /10\.11\.8/) && !/vsftpd/.test(e.out))],
  lesson: ['Scanner, chercher, trier, réparer, rescanner.', 'Pas de correctif ? Contournement.', 'On note ce qui reste à faire.'], fl: 'Boucher le plus gros trou d’abord.',
});
export const HK_Z4 = [lire, score, trier, croiser, patcher, boss];
