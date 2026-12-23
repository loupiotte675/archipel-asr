// Île Windows Server · Zone 0 · Les bases : Serveur local, rôle ou fonctionnalité, renommer, le contrôleur de domaine,
// la promotion d'un deuxième DC, et le boss « le nouveau serveur ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, act, look, tk, paths, R, DOM } from './ws-common.js';

const CAT = 'Les bases';
const winName = () => `WIN-${Array.from({ length: 7 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[rint(0, 31)]).join('')}`;
const EDS = ['Standard', 'Datacenter'];
const OSV = ['2019', '2022', '2025'];

// ========== 1. Serveur local ==========
const local = wmission({
  id: 'ws-z0-local', zone: 0, n: 1, minutes: 9,
  title: 'La carte d’identité du serveur',
  words: ['gestserveur', 'hostname'],
  variant: () => ({ ip: `192.168.10.${pick([10, 11, 20])}`, ed: pick(EDS), osv: pick(OSV) }),
  ticket: (v) => tk(v, CAT, 'Fiche du serveur', 'Je remplis l’inventaire. Pour SRV-DC01, donne-moi : son adresse IP, sa version de Windows Server (2019, 2022 ou 2025) et son édition (Standard ou Datacenter).', 'Lire la fiche Serveur local.', 'L’inventaire est à jour.'),
  intro: () => '🧭 Sur un Windows Server, le Gestionnaire de serveur s’ouvre tout seul. À gauche, « Serveur local » montre l’essentiel : nom, domaine, adresse IP, version, mises à jour. En PowerShell : Get-ComputerInfo (version, édition) et Get-NetIPConfiguration (adresse IP).',
  schema: () => flow([['🖥️', 'Gestionnaire de serveur', 's’ouvre seul'], ['🪪', 'Serveur local', 'la fiche'], ['📝', 'IP, version, édition', '']], -1),
  kid: () => 'Windows Server est la version de Windows faite pour les serveurs. Le Gestionnaire de serveur s’ouvre au démarrage. Sa page « Serveur local » résume tout : nom, domaine, adresse IP, version, mises à jour. On la lit avant d’intervenir, pour être sûr d’être sur la bonne machine.',
  compare: () => [
    ['📋', 'Serveur local', 'Le résumé du serveur. Chaque valeur bleue est cliquable.'],
    ['🧰', 'Outils', 'En haut à droite : toutes les consoles d’administration.'],
  ],
  paths: () => paths('local', ['Serveur local', 'Lire les propriétés'], ['Get-ComputerInfo', 'Get-NetIPConfiguration']),
  notes: () => ['Standard = 2 machines virtuelles autorisées ; Datacenter = illimité. On choisit selon la virtualisation.'],
  sim(v, S) { const { E, W } = wsWorld(v, { w: { ip: v.ip, edition: v.ed, os: `Microsoft Windows Server ${v.osv}` } }); return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '🪪 La fiche', questions: [{ q: 'Adresse IP :', a: [v.ip], ph: '192.168…', why: v.ip }, { q: 'Version (2019, 2022 ou 2025) :', a: [v.osv], ph: 'année', why: v.osv }, { q: 'Édition :', a: [v.ed], ph: 'Standard ou Datacenter', why: v.ed }] }]); },
  objectives: [openTool('local'), look('Lis la version et l’édition.', ['Serveur local › Système d’exploitation.', 'Get-ComputerInfo'], 'srv-local', 'get-computerinfo'), look('Lis l’adresse IP.', ['Serveur local › Ethernet0.', 'Get-NetIPConfiguration'], 'srv-local', ['get-netipconfiguration', 'get-netipaddress']), exObj('q', 'Remplis la fiche.', (v) => `${v.ip} · ${v.osv} · ${v.ed}`)],
  lesson: () => ['Le Gestionnaire de serveur s’ouvre seul.', 'Serveur local = la carte d’identité.', 'Get-ComputerInfo, Get-NetIPConfiguration.'],
  flemme: () => 'Gestionnaire de serveur › Serveur local.',
});

// ========== 2. Rôle ou fonctionnalité ==========
const roles = wmission({
  id: 'ws-z0-roles', zone: 0, n: 2, minutes: 9,
  title: 'Rôle ou fonctionnalité ?',
  words: ['role', 'fonctionnalite'],
  variant: () => ({ has: pick([true, false]) }),
  ticket: (v) => tk(v, CAT, 'Le DHCP est-il là ?', 'Avant de monter le nouvel étage, dis-moi si le rôle Serveur DHCP est déjà installé sur SRV-DC01.', 'Regarder les rôles installés.', 'On sait ce qui est installé.'),
  intro: () => '🧭 Un RÔLE = le métier du serveur pour les autres (DHCP donne des adresses aux PC, DNS traduit les noms, AD DS garde les comptes). Une FONCTIONNALITÉ = un outil pour le serveur lui-même (Sauvegarde Windows Server, BitLocker). Les deux s’ajoutent par Gérer › Ajouter des rôles et des fonctionnalités, ou en PowerShell : Get-WindowsFeature (la liste, [X] = installé).',
  schema: () => flow([['🧑‍🍳', 'Rôle', 'servir les autres'], ['🔧', 'Fonctionnalité', 'aider le serveur'], ['📋', 'Get-WindowsFeature', '[X] = installé']], -1),
  kid: () => 'Un rôle est un service rendu aux autres : donner des adresses, partager des fichiers, gérer des comptes. Une fonctionnalité aide le serveur lui-même, comme son outil de sauvegarde. On installe seulement ce qui sert : chaque ajout est à mettre à jour et à surveiller.',
  compare: () => [
    ['📦', 'Rôle', 'DHCP, DNS, AD DS, serveur d’impression.'],
    ['🔧', 'Fonctionnalité', 'Sauvegarde Windows Server, client Telnet, outils.'],
  ],
  paths: () => paths('roles', ['Suivant ›', 'Rôles de serveurs : lire « (Installé) »'], ['Get-WindowsFeature']),
  notes: () => ['Get-WindowsFeature *DHCP* filtre la liste.'],
  sim(v, S) { const { E, W } = wsWorld(v, { roles: v.has ? ['ad-ds', 'dns', 'fs', 'dhcp'] : ['ad-ds', 'dns', 'fs'] }); W.dhcp.installed = v.has; return wsSim(S, E, W, [], [
    { id: 'sort', kind: 'sort', title: '🧑‍🍳 ou 🔪 ?', cats: [{ id: 'r', label: '🧑‍🍳 Rôle' }, { id: 'f', label: '🔪 Fonctionnalité' }], items: [{ t: 'Serveur DHCP', cat: 'r', why: 'Donne des adresses aux PC.' }, { t: 'Serveur DNS', cat: 'r', why: 'Traduit les noms pour les PC.' }, { t: 'Services AD DS', cat: 'r', why: 'Garde les comptes du domaine.' }, { t: 'Sauvegarde Windows Server', cat: 'f', why: 'Sauvegarde le serveur lui-même.' }, { t: 'Chiffrement BitLocker', cat: 'f', why: 'Protège les disques du serveur.' }] },
    { id: 'q', kind: 'choose', title: '📋 Le DHCP', questions: [{ q: 'Le rôle Serveur DHCP est-il installé ?', options: [{ t: 'Oui, il est installé', ok: v.has, f: 'Regarde bien : [ ] vide = pas installé.' }, { t: 'Non, pas encore', ok: !v.has, f: 'Regarde bien : [X] ou « (Installé) » = installé.' }] }] }]); },
  objectives: [exObj('sort', 'Range rôles et fonctionnalités.', 'Rôle = pour les autres.'), openTool('roles'), look('Regarde la liste des rôles.', ['Suivant › Suivant › Suivant › Rôles de serveurs.', 'Get-WindowsFeature'], 'smgr-manage', 'get-windowsfeature'), exObj('q', 'Réponds.', (v) => (v.has ? 'Oui' : 'Non'))],
  lesson: () => ['Rôle = pour les autres.', 'Fonctionnalité = pour le serveur.', 'Get-WindowsFeature : [X] = installé.'],
  flemme: () => 'Rôle = pour les autres. Fonctionnalité = pour le serveur.',
});

// ========== 3. Renommer ==========
const NAMES = ['SRV-FIC02', 'SRV-APP02', 'SRV-IMP02', 'SRV-RDS01'];
const rename = wmission({
  id: 'ws-z0-rename', zone: 0, n: 3, minutes: 10,
  title: 'Un nom qui veut dire quelque chose',
  words: ['hostname', 'rebootpending'],
  variant: () => ({ old: winName(), name: pick(NAMES) }),
  ticket: (v) => tk(v, CAT, 'Serveur tout neuf', `Le nouveau serveur s’appelle encore ${v.old} (le nom au hasard de l’installation). Renomme-le ${v.name}, puis redémarre-le pour que le nom soit pris.`, 'Renommer et redémarrer.', 'Le serveur porte son vrai nom.'),
  intro: () => '🧭 À l’installation, Windows choisit un nom au hasard (WIN-…). On le change TOUT DE SUITE pour un nom parlant (SRV- + son métier + un numéro), avant de l’ajouter au domaine. Serveur local › clic sur le nom › Modifier. En PowerShell : Rename-Computer -NewName SRV-… -Restart. 15 caractères au plus. Le nouveau nom ne marche qu’après le redémarrage.',
  schema: () => flow([['🎲', 'WIN-7K2Q9…', 'au hasard'], ['✏️', 'Renommer', 'SRV-…'], ['🔄', 'Redémarrer', 'nom pris']], -1),
  kid: () => 'À l’installation, Windows donne un nom au hasard, comme WIN-8F3K2. On le remplace par un nom qui dit le rôle et le numéro. On le fait avant d’installer des rôles : renommer plus tard peut casser des services. Un redémarrage est nécessaire.',
  compare: () => [
    ['🎲', 'WIN-…', 'Le nom donné par l’installation.'],
    ['🏷️', 'SRV-FIC02', 'SRV = serveur, FIC = fichiers, 02 = le deuxième.'],
  ],
  paths: () => paths('local', ['Nom de l’ordinateur', 'Nouveau nom', 'OK', 'Redémarrer maintenant'], ['Rename-Computer -NewName SRV-… -Restart']),
  notes: () => ['Une convention de noms aide tout le monde : SRV = serveur, FIC = fichiers, APP = application, IMP = impression.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: v.old, roles: ['fs'], w: { ip: '192.168.10.31', domain: '' } }); return wsSim(S, E, W, []); },
  objectives: [openTool('local'), act('Renomme le serveur.', ['Serveur local › clic sur le nom › nouveau nom › OK.', 'Rename-Computer -NewName <nom>'], 'srv-rename', (e, v) => e.name === v.name, 'Le nouveau nom est dans le ticket.'), act('Redémarre pour appliquer le nom.', ['« Redémarrer maintenant » (Serveur local).', 'Restart-Computer (ou -Restart au bout de Rename-Computer)'], 'wu-restart', (e, v, st) => st.W.host === v.name, 'Le nom ne change qu’au redémarrage.')],
  lesson: () => ['Nom parlant tout de suite.', '15 caractères max.', 'Redémarrer pour appliquer.'],
  flemme: () => 'Renommer avant d’installer les rôles.',
});

// ========== 4. Le contrôleur de domaine ==========
const dc = wmission({
  id: 'ws-z0-dc', zone: 0, n: 4, minutes: 9,
  title: 'Les gardiens de l’annuaire',
  words: ['dc', 'gc'],
  variant: () => ({ three: pick([true, false]), ip2: `192.168.10.${rint(21, 29)}` }),
  ticket: (v) => tk(v, CAT, 'Combien de contrôleurs ?', 'Pour le plan de reprise, combien avons-nous de contrôleurs de domaine, et quelle est l’adresse IP de SRV-DC02 ?', 'Lister les contrôleurs de domaine.', 'Le plan est complet.'),
  intro: () => '🧭 Un contrôleur de domaine (DC) garde l’annuaire Active Directory : comptes, mots de passe, groupes. On en met AU MOINS DEUX : si l’un tombe, l’autre répond. Ils se recopient les changements (la réplication). La console « Sites et services Active Directory » les montre ; en PowerShell : Get-ADDomainController -Filter *.',
  schema: () => flow([['🏛️', 'SRV-DC01', 'annuaire'], ['🔁', 'Réplication', 'recopie'], ['🏛️', 'SRV-DC02', 'annuaire']], -1),
  kid: () => 'Un contrôleur de domaine (DC) est un serveur qui garde Active Directory, l’annuaire des comptes, et qui vérifie les mots de passe. On en met au moins deux. Ils se copient les changements : c’est la réplication. Avec un seul DC en panne, plus personne ne se connecte normalement.',
  compare: () => [
    ['🔑', 'DC', 'Le serveur qui vérifie les connexions.'],
    ['📁', 'Annuaire', 'Comptes, groupes, ordinateurs, GPO (règles automatiques).'],
    ['🔁', 'Réplication', 'Chaque DC envoie ses changements aux autres.'],
  ],
  paths: () => paths('sites', ['Sites', 'Lire la liste des contrôleurs'], ['Get-ADDomainController -Filter *']),
  notes: () => ['Get-ADDomainController -Filter * | Select-Object Name, IPv4Address, Site'],
  sim(v, S) { const dcs = [{ name: 'SRV-DC01', ip: '192.168.10.10', site: 'Siege', gc: true, ok: true, last: 'il y a 4 min' }, { name: 'SRV-DC02', ip: v.ip2, site: 'Siege', gc: true, ok: true, last: 'il y a 6 min' }]; if (v.three) dcs.push({ name: 'SRV-DC03', ip: '192.168.30.10', site: 'Agence-Grenoble', gc: false, ok: true, last: 'il y a 11 min' });
    const { E, W } = wsWorld(v, { w: { dcs } }); return wsSim(S, E, W, ['sites'], [{ id: 'q', kind: 'ask', title: '🏛️ Les gardiens', questions: [{ q: 'Nombre de contrôleurs de domaine :', a: [v.three ? '3' : '2'], ph: 'nombre', why: v.three ? '3' : '2' }, { q: 'Adresse IP de SRV-DC02 :', a: [v.ip2], ph: '192.168…', why: v.ip2 }] }]); },
  objectives: [openTool('sites'), look('Affiche les contrôleurs de domaine.', ['Sites et services › Sites.', 'Get-ADDomainController -Filter *'], 'ad-dcs', 'get-addomaincontroller'), exObj('q', 'Réponds.', (v) => `${v.three ? 3 : 2} · ${v.ip2}`)],
  lesson: () => ['DC = garde l’annuaire.', 'Au moins deux.', 'Ils se répliquent.'],
  flemme: () => 'Au moins deux DC, qui se copient.',
});

// ========== 5. La promotion ==========
const PW = 'Restaur3-Annuaire';
const promote = wmission({
  id: 'ws-z0-promote', zone: 0, n: 5, minutes: 12,
  title: 'Un deuxième gardien',
  words: ['promotion', 'dsrm'],
  variant: () => ({ name: pick(['SRV-DC02', 'SRV-DC03']) }),
  ticket: (v) => tk(v, CAT, 'Nouveau contrôleur de domaine', `Le serveur ${v.name} a déjà le rôle AD DS installé. Promeus-le en contrôleur de domaine SUPPLÉMENTAIRE du domaine existant ${DOM}, avec le DNS. Mot de passe de restauration (DSRM) à utiliser : ${PW}`, 'Promouvoir le serveur.', 'Il y a un contrôleur de domaine de plus.'),
  intro: () => '🧭 Installer le rôle AD DS ne suffit pas : il faut ensuite PROMOUVOIR le serveur en contrôleur de domaine. Le drapeau 🚩 du Gestionnaire de serveur lance l’assistant : « Ajouter un contrôleur de domaine à un domaine existant », cocher DNS et Catalogue global, et donner le mot de passe DSRM (pour réparer le DC un jour). En PowerShell : Install-ADDSDomainController -DomainName entreprise.local -InstallDns -SafeModeAdministratorPassword (ConvertTo-SecureString \'…\' -AsPlainText -Force).',
  schema: () => flow([['📦', 'Rôle AD DS', 'installé'], ['🚩', 'Promouvoir', 'assistant'], ['🏛️', 'Contrôleur', 'du domaine']], -1),
  kid: () => 'Ajouter le rôle AD DS (les services d’annuaire) ne suffit pas à créer un contrôleur de domaine. Il faut ensuite promouvoir le serveur : il rejoint le domaine, reçoit une copie de l’annuaire et redémarre. On choisit aussi un mot de passe DSRM, à garder en lieu sûr.',
  compare: () => [
    ['📦', 'Rôle AD DS', 'Installe les fichiers.'],
    ['🚩', 'Promotion', 'Le drapeau jaune du Gestionnaire de serveur › Promouvoir.'],
    ['🔐', 'DSRM', 'Le mot de passe du mode de réparation de l’annuaire.'],
  ],
  paths: () => paths('promo', ['Domaine existant', 'DNS + Catalogue global', 'Mot de passe DSRM', 'Installer'], [`Install-ADDSDomainController -DomainName ${DOM} -InstallDns -SafeModeAdministratorPassword (ConvertTo-SecureString '…' -AsPlainText -Force)`]),
  notes: () => ['Ne promeus JAMAIS en « nouvelle forêt » dans une entreprise qui a déjà un domaine : ça crée un deuxième annuaire vide.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: v.name, roles: ['ad-ds'], w: { ip: '192.168.10.11', dnsIp: '192.168.10.10' } }); return wsSim(S, E, W, ['promo'], [{ id: 'q', kind: 'choose', title: '🚩 La bonne opération', questions: [{ q: 'L’entreprise a déjà son domaine. Quelle opération ?', options: [{ t: 'Ajouter un contrôleur de domaine à un domaine existant', ok: true }, { t: 'Ajouter une nouvelle forêt', f: 'Ça créerait un annuaire vide, sans aucun compte !' }] }] }]); },
  objectives: [exObj('q', 'Choisis l’opération.', 'Domaine existant.'), openTool('promo'), act('Promeus le serveur avec le DNS.', ['Assistant : domaine existant, DNS, mot de passe DSRM, Installer.', 'Install-ADDSDomainController -DomainName … -InstallDns -SafeModeAdministratorPassword (…)'], 'ad-promote', (e) => e.dns && e.domain === DOM, 'Le domaine et le mot de passe sont dans le ticket.')],
  lesson: () => ['Rôle AD DS puis promotion.', 'Domaine existant.', 'DSRM = le mode de réparation de l’annuaire.'],
  flemme: () => 'Rôle, promotion, redémarrage.',
});

// ========== 6. 👑 Le nouveau serveur ==========
const boss = wmission({
  id: 'ws-z0-boss', zone: 0, n: 6, boss: true, minutes: 14,
  title: 'Le nouveau serveur',
  words: ['gestserveur', 'role', 'hostname'],
  variant: () => ({ old: winName(), name: pick(NAMES), ip: `192.168.10.${rint(30, 49)}`, ed: pick(EDS), has: pick([true, false]) }),
  ticket: (v) => tk(v, CAT, 'Le serveur livré ce matin', `Le prestataire a livré un serveur (${v.old}). 1) Note son adresse IP et son édition. 2) Dis-moi si le rôle DHCP est déjà dessus. 3) Renomme-le ${v.name} et redémarre-le.`, 'Inventaire, rôles, nom.', 'Le serveur est prêt pour la suite.'),
  intro: () => '👑 Tout ce que tu as vu : la fiche Serveur local (ou Get-ComputerInfo / Get-NetIPConfiguration), la liste des rôles (Gérer › Ajouter des rôles, ou Get-WindowsFeature), et le renommage avec redémarrage (Rename-Computer -NewName … -Restart).',
  schema: () => flow([['🪪', 'Fiche', 'IP, édition'], ['📋', 'Rôles', 'DHCP ?'], ['✏️', 'Nom', 'puis 🔄']], -1),
  kid: () => 'Avant de mettre un serveur en service, on relève sa version et son adresse, on liste ses rôles, et on lui donne un nom clair. Ces informations vont dans la documentation. Sans elles, le prochain technicien devra tout redécouvrir pendant une panne.',
  compare: () => [
    ['📋', 'Fiche', 'Version, adresse IP, domaine.'],
    ['📦', 'Rôles', 'Ce que ce serveur fait pour les autres.'],
    ['🏷️', 'Nom', 'SRV + rôle + numéro.'],
  ],
  paths: () => paths('local', ['Serveur local', 'Gérer › Ajouter des rôles', 'Renommer', 'Redémarrer'], ['Get-NetIPConfiguration', 'Get-WindowsFeature', 'Rename-Computer -NewName … -Restart']),
  notes: () => ['Ordre conseillé sur un serveur neuf : nom, IP fixe, mises à jour, domaine, puis les rôles.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: v.old, roles: v.has ? ['fs', 'dhcp'] : ['fs'], w: { ip: v.ip, edition: v.ed, domain: '' } }); W.dhcp.installed = v.has; return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '🪪 L’inventaire', questions: [{ q: 'Adresse IP :', a: [v.ip], ph: '192.168…', why: v.ip }, { q: 'Édition :', a: [v.ed], ph: 'Standard ou Datacenter', why: v.ed }, { q: 'Rôle DHCP installé ? (oui / non)', a: [v.has ? 'oui' : 'non'], ph: 'oui ou non', why: v.has ? 'oui' : 'non' }] }]); },
  objectives: [openTool('local'), look('Lis l’adresse IP et l’édition.', ['Serveur local.', 'Get-NetIPConfiguration puis Get-ComputerInfo'], 'srv-local', ['get-netipconfiguration', 'get-computerinfo']), look('Regarde les rôles installés.', ['Gérer › Ajouter des rôles › Rôles de serveurs.', 'Get-WindowsFeature'], 'smgr-manage', 'get-windowsfeature'), exObj('q', 'Remplis l’inventaire.', (v) => `${v.ip} · ${v.ed} · ${v.has ? 'oui' : 'non'}`), act('Renomme le serveur.', ['Serveur local › nom › OK.', 'Rename-Computer -NewName <nom>'], 'srv-rename', (e, v) => e.name === v.name), act('Redémarre.', ['Redémarrer maintenant.', 'Restart-Computer'], 'wu-restart', (e, v, st) => st.W.host === v.name)],
  lesson: () => ['Fiche, rôles, nom.', 'Toujours redémarrer après un renommage.'],
  flemme: () => 'Fiche, rôles, nom.',
});

export const WS_Z0 = [local, roles, rename, dc, promote, boss];
