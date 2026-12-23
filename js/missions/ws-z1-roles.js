// Île Windows Server · Zone 1 · Rôles et fonctionnalités : installer le DHCP, une fonctionnalité, faire l'inventaire,
// réinstaller les outils oubliés, installer avec redémarrage automatique, et le boss « le serveur d'agence ».
import { pick, shuffle, flow, exObj, wmission, wsWorld, wsSim, openTool, act, look, tk, paths } from './ws-common.js';

const CAT = 'Rôles et fonctionnalités';
const roleAdd = (text, sol, role, more = () => true, hint) => act(text, sol, 'role-add', (e, v, st) => e.role === role && more(e, v, st), hint);
const LABEL = { 'ad-ds': 'Services AD DS', dhcp: 'Serveur DHCP', dns: 'Serveur DNS', fs: 'Serveur de fichiers', print: 'Services d’impression', iis: 'Serveur Web (IIS)', wsus: 'Services WSUS', hyperv: 'Hyper-V' };

// ========== 1. Installer le DHCP ==========
const dhcp = wmission({
  id: 'ws-z1-dhcp', zone: 1, n: 1, minutes: 10,
  title: 'Le distributeur d’adresses',
  words: ['role', 'dhcp'],
  ticket: (v) => tk(v, CAT, 'Installer le DHCP', 'On retire le DHCP de la box : c’est SRV-DC01 qui va distribuer les adresses. Installe le rôle Serveur DHCP, AVEC ses outils de gestion.', 'Installer un rôle.', 'Le rôle DHCP est installé.'),
  intro: () => '🧭 Pour ajouter un rôle : Gestionnaire de serveur › Gérer › Ajouter des rôles et des fonctionnalités › Suivant jusqu’à « Rôles de serveurs », cocher, puis Installer. Garde « Inclure les outils de gestion » coché : sinon la console n’apparaît pas dans Outils. En PowerShell : Install-WindowsFeature DHCP -IncludeManagementTools.',
  schema: () => flow([['🧰', 'Gérer', 'Ajouter des rôles'], ['☑️', 'Serveur DHCP', '+ outils'], ['✅', 'Installer', '']], -1),
  kid: () => 'Le DHCP est le service qui donne automatiquement une adresse IP aux appareils. Sur Windows Server, c’est un rôle à ajouter, avec ses outils de gestion. Une fois installé, il ne distribue encore rien : il faut l’autoriser, puis créer une plage d’adresses.',
  compare: () => [
    ['📦', 'Le rôle', 'Serveur DHCP.'],
    ['🧰', 'Outils de gestion', 'La console DHCP et ses commandes PowerShell.'],
  ],
  paths: () => paths('roles', ['Suivant › … › Rôles de serveurs', '☑ Serveur DHCP', 'Installer'], ['Install-WindowsFeature DHCP -IncludeManagementTools']),
  notes: () => ['Après l’installation, le Gestionnaire de serveur demande souvent une « configuration post-déploiement » (créer les groupes de sécurité DHCP).'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, ['dhcp']); },
  objectives: [openTool('roles'), roleAdd('Installe le rôle Serveur DHCP avec les outils.', ['Rôles de serveurs › ☑ Serveur DHCP › outils cochés › Installer.', 'Install-WindowsFeature DHCP -IncludeManagementTools'], 'dhcp', (e) => e.tools, 'Les outils de gestion doivent être inclus.')],
  lesson: () => ['Gérer › Ajouter des rôles.', 'Toujours les outils de gestion.', 'Install-WindowsFeature … -IncludeManagementTools.'],
  flemme: () => 'Install-WindowsFeature DHCP -IncludeManagementTools',
});

// ========== 2. Une fonctionnalité ==========
const feature = wmission({
  id: 'ws-z1-feature', zone: 1, n: 2, minutes: 9,
  title: 'L’outil du serveur',
  words: ['fonctionnalite'],
  ticket: (v) => tk(v, CAT, 'Préparer la sauvegarde', 'On va sauvegarder SRV-DC01 avec l’outil de Windows. Ajoute la fonctionnalité « Sauvegarde Windows Server ».', 'Installer une fonctionnalité.', 'La fonctionnalité est installée.'),
  intro: () => '🧭 Même assistant que pour les rôles : une fonctionnalité aide le serveur lui-même. Ici : Sauvegarde Windows Server. En PowerShell, son nom est Windows-Server-Backup : Install-WindowsFeature Windows-Server-Backup. Get-WindowsFeature *Backup* retrouve le nom exact.',
  schema: () => flow([['🧰', 'Assistant', 'rôles et fonctionnalités'], ['💾', 'Sauvegarde Windows Server', ''], ['✅', 'Installer', '']], -1),
  kid: () => 'Une fonctionnalité s’installe comme un rôle, avec le même assistant, à l’étape suivante. Exemple : Sauvegarde Windows Server. Si on la cherche dans la liste des rôles, on ne la trouve pas. La plupart ne demandent pas de redémarrage.',
  compare: () => [
    ['🔧', 'Fonctionnalité', 'Assistant › page « Fonctionnalités », après celle des rôles.'],
  ],
  paths: () => paths('roles', ['Suivant › … ', '☑ Sauvegarde Windows Server', 'Installer'], ['Get-WindowsFeature *Backup*', 'Install-WindowsFeature Windows-Server-Backup']),
  notes: () => ['Le nom PowerShell (Windows-Server-Backup) n’est pas le nom affiché : Get-WindowsFeature montre les deux.'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, []); },
  objectives: [openTool('roles'), roleAdd('Installe la Sauvegarde Windows Server.', ['☑ Sauvegarde Windows Server › Installer.', 'Install-WindowsFeature Windows-Server-Backup'], 'wsb', () => true, 'Get-WindowsFeature *Backup* donne le nom.')],
  lesson: () => ['Fonctionnalité = même assistant.', 'Get-WindowsFeature donne le vrai nom.'],
  flemme: () => 'Install-WindowsFeature nom',
});

// ========== 3. L'inventaire ==========
const ALL = ['ad-ds', 'dhcp', 'dns', 'fs', 'print', 'iis', 'wsus'];
const list = wmission({
  id: 'ws-z1-list', zone: 1, n: 3, minutes: 9,
  title: 'L’inventaire des rôles',
  words: ['role'],
  variant: () => ({ roles: ['ad-ds', 'dns', ...shuffle(['dhcp', 'fs', 'print', 'iis', 'wsus']).slice(0, pick([1, 2, 3]))] }),
  ticket: (v) => tk(v, CAT, 'Ce que fait SRV-DC01', 'Pour la documentation : combien de rôles sont installés sur SRV-DC01 parmi AD DS, DHCP, DNS, Serveur de fichiers, Impression, IIS et WSUS ? Et le serveur Web IIS est-il installé ?', 'Lister les rôles installés.', 'La documentation est à jour.'),
  intro: () => '🧭 L’assistant (Gérer › Ajouter des rôles) affiche « (Installé) » à côté des rôles présents. Plus rapide : Get-WindowsFeature | Where-Object Installed — seulement ce qui est installé.',
  schema: () => flow([['📋', 'Get-WindowsFeature', 'tout'], ['🥅', 'Where-Object Installed', 'filtre'], ['🧮', 'Compter', '']], -1),
  kid: () => 'Avant de modifier un serveur, on regarde ce qui y est déjà installé. Get-WindowsFeature liste tous les rôles et fonctionnalités, installés ou non. Un filtre ne garde que ceux qui sont présents. On découvre parfois un rôle oublié, qui n’est plus surveillé par personne.',
  compare: () => [
    ['📋', 'Get-WindowsFeature', '[X] = installé, [ ] = disponible.'],
    ['🔎', 'Where-Object Installed', 'Ne garde que ce qui est installé.'],
  ],
  paths: () => paths('roles', ['Suivant › … › Rôles de serveurs', 'Compter les « (Installé) »'], ['Get-WindowsFeature | Where-Object Installed']),
  notes: () => ['Un serveur qui fait tout est fragile : s’il tombe, tout tombe. On répartit les rôles.'],
  sim(v, S) { const { E, W } = wsWorld(v, { roles: v.roles }); W.dhcp.installed = v.roles.includes('dhcp'); const n = v.roles.filter((r) => ALL.includes(r)).length; return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '📋 L’inventaire', questions: [{ q: 'Nombre de rôles installés (parmi les 7) :', a: [String(n)], ph: 'nombre', why: String(n) }, { q: 'IIS installé ? (oui / non)', a: [v.roles.includes('iis') ? 'oui' : 'non'], ph: 'oui ou non', why: v.roles.includes('iis') ? 'oui' : 'non' }] }]); },
  objectives: [openTool('roles'), look('Affiche les rôles installés.', ['Suivant › Suivant › Suivant › Rôles de serveurs.', 'Get-WindowsFeature | Where-Object Installed'], 'smgr-manage', 'get-windowsfeature'), exObj('q', 'Réponds.', (v) => `${v.roles.filter((r) => ALL.includes(r)).length} · IIS ${v.roles.includes('iis') ? 'oui' : 'non'}`)],
  lesson: () => ['« (Installé) » dans l’assistant.', 'Get-WindowsFeature | Where-Object Installed.'],
  flemme: () => 'Get-WindowsFeature + Where-Object Installed.',
});

// ========== 4. Les outils oubliés ==========
const tools = wmission({
  id: 'ws-z1-tools', zone: 1, n: 4, minutes: 10,
  title: 'La console introuvable',
  words: ['role', 'gestserveur'],
  ticket: (v) => tk(v, CAT, 'Pas de console DNS', 'Un collègue a installé le rôle DNS sur SRV-DC01, mais SANS les outils de gestion : la console n’est pas utilisable. Réinstalle le rôle DNS avec ses outils.', 'Ajouter les outils de gestion.', 'La console DNS est là.'),
  intro: () => '🧭 Rôle installé sans outils = le service tourne, mais pas de console pour le gérer. On relance l’assistant (le rôle n’apparaît pas comme installé tant que les outils manquent), ou Install-WindowsFeature DNS -IncludeManagementTools : PowerShell ajoute ce qui manque.',
  schema: () => flow([['⚙️', 'Rôle DNS', 'tourne'], ['❌', 'Pas d’outils', 'pas de console'], ['🧰', '-IncludeManagementTools', 'console']], 1),
  kid: () => 'Un rôle peut marcher sans sa console. C’est le cas si on l’a installé en PowerShell sans l’option -IncludeManagementTools. Le service tourne, mais il n’y a rien dans le menu Outils. On ajoute alors seulement les outils de gestion (RSAT).',
  compare: () => [
    ['📦', 'Le rôle', 'Le service : il tourne déjà.'],
    ['🧰', 'Les outils', 'La console : à ajouter à part.'],
  ],
  paths: () => paths('roles', ['Rôles de serveurs', '☑ Serveur DNS', 'outils cochés', 'Installer'], ['Install-WindowsFeature DNS -IncludeManagementTools']),
  notes: () => ['Les mêmes outils existent pour Windows 10/11 : les RSAT (Outils d’administration de serveur distant).'],
  sim(v, S) { const { E, W } = wsWorld(v); W.noTools = new Set(['dns']); return wsSim(S, E, W, []); },
  objectives: [openTool('roles'), roleAdd('Réinstalle le rôle DNS avec les outils.', ['☑ Serveur DNS › Inclure les outils › Installer.', 'Install-WindowsFeature DNS -IncludeManagementTools'], 'dns', (e) => e.tools, 'Cette fois, avec les outils de gestion.')],
  lesson: () => ['Sans outils = pas de console.', '-IncludeManagementTools.'],
  flemme: () => 'Console absente : ajouter les outils RSAT.',
});

// ========== 5. Avec redémarrage ==========
const print = wmission({
  id: 'ws-z1-print', zone: 1, n: 5, minutes: 10,
  title: 'Le soir, sans personne',
  words: ['role', 'rebootpending'],
  ticket: (v) => tk(v, CAT, 'Serveur d’impression', 'Ce soir (personne au bureau), installe le rôle « Services d’impression » sur le serveur, avec redémarrage automatique si besoin : je ne veux pas revenir pour redémarrer.', 'Installer avec redémarrage automatique.', 'Le rôle est installé.'),
  intro: () => '🧭 Certains rôles demandent un redémarrage. Dans l’assistant, la case « Redémarrer automatiquement le serveur de destination, si nécessaire » le fait toute seule. En PowerShell : Install-WindowsFeature Print-Services -IncludeManagementTools -Restart. À faire en dehors des heures de travail !',
  schema: () => flow([['🌙', 'Le soir', 'personne'], ['📦', 'Installer', '+ redémarrage auto'], ['🔄', 'Redémarre seul', '']], -1),
  kid: () => 'Certaines installations demandent un redémarrage. Sur un serveur utilisé, on les fait le soir. L’option -Restart redémarre tout seul si c’est nécessaire. On prévient avant, et on vérifie le lendemain matin que tout est revenu.',
  compare: () => [
    ['🔄', '-Restart', 'Redémarre automatiquement, seulement si l’installation le demande.'],
  ],
  paths: () => paths('roles', ['☑ Services d’impression', '☑ Redémarrer automatiquement', 'Installer'], ['Install-WindowsFeature Print-Services -IncludeManagementTools -Restart']),
  notes: () => ['Un redémarrage de contrôleur de domaine en journée coupe les connexions : toujours prévenir, ou attendre le soir.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: 'SRV-IMP02', roles: ['fs'], w: { ip: '192.168.10.19' } }); return wsSim(S, E, W, []); },
  objectives: [openTool('roles'), roleAdd('Installe les Services d’impression avec redémarrage automatique.', ['☑ Services d’impression › ☑ Redémarrer automatiquement › Installer.', 'Install-WindowsFeature Print-Services -IncludeManagementTools -Restart'], 'print', (e) => e.restart, 'Une case (ou un paramètre) demande le redémarrage automatique.')],
  lesson: () => ['Certains rôles redémarrent.', 'Case « Redémarrer automatiquement » / -Restart.', 'Le soir.'],
  flemme: () => 'Install-WindowsFeature … -Restart, le soir.',
});

// ========== 6. 👑 Le serveur d'agence ==========
const boss = wmission({
  id: 'ws-z1-boss', zone: 1, n: 6, boss: true, minutes: 14,
  title: 'Le serveur de l’agence',
  words: ['role', 'fonctionnalite', 'dhcp', 'dns'],
  ticket: (v) => tk(v, CAT, 'Agence de Grenoble', 'Le serveur SRV-GRE01 part demain à l’agence. Il doit avoir : le rôle DHCP et le rôle DNS (avec les outils de gestion), et la fonctionnalité Sauvegarde Windows Server.', 'Trois installations.', 'Le serveur peut partir.'),
  intro: () => '👑 Trois installations : DHCP et DNS (rôles, avec outils), Sauvegarde Windows Server (fonctionnalité). À la souris, l’assistant une fois par élément. En PowerShell, une seule ligne suffit : Install-WindowsFeature DHCP, DNS, Windows-Server-Backup -IncludeManagementTools.',
  schema: () => flow([['📦', 'DHCP', 'rôle'], ['📦', 'DNS', 'rôle'], ['💾', 'Sauvegarde', 'fonctionnalité']], -1),
  kid: () => 'Préparer un serveur d’agence, c’est lire la liste demandée, séparer rôles et fonctionnalités, tout installer avec les outils, puis vérifier. Un élément oublié se remarque quand l’agence ouvre. On vérifie donc avec Get-WindowsFeature avant de partir.',
  compare: () => [
    ['🖥️', 'Le serveur', 'Celui de l’agence, encore vide.'],
    ['📦', 'Rôles', 'Les services rendus aux PC de l’agence.'],
    ['🔧', 'Fonctionnalité', 'L’outil utile au serveur lui-même.'],
  ],
  paths: () => paths('roles', ['☑ Serveur DHCP', '☑ Serveur DNS', '☑ Sauvegarde Windows Server', 'Installer'], ['Install-WindowsFeature DHCP, DNS, Windows-Server-Backup -IncludeManagementTools']),
  notes: () => ['Pour plusieurs noms en PowerShell : sépare-les par des virgules.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: 'SRV-GRE01', roles: ['fs'], w: { ip: '192.168.30.10' } }); return wsSim(S, E, W, [], [{ id: 'sort', kind: 'sort', title: '🎒 Rôle ou fonctionnalité ?', cats: [{ id: 'r', label: '📦 Rôle' }, { id: 'f', label: '🧮 Fonctionnalité' }], items: [{ t: 'Serveur DHCP', cat: 'r', why: 'Pour les PC de l’agence.' }, { t: 'Serveur DNS', cat: 'r', why: 'Pour les PC de l’agence.' }, { t: 'Sauvegarde Windows Server', cat: 'f', why: 'Pour le serveur lui-même.' }] }]); },
  objectives: [exObj('sort', 'Range les trois.', 'DHCP et DNS = rôles.'), openTool('roles'), roleAdd('Installe le DHCP (avec outils).', ['☑ Serveur DHCP › Installer.', 'Install-WindowsFeature DHCP … -IncludeManagementTools'], 'dhcp', (e) => e.tools), roleAdd('Installe le DNS (avec outils).', ['☑ Serveur DNS › Installer.', 'Install-WindowsFeature DNS … -IncludeManagementTools'], 'dns', (e) => e.tools), roleAdd('Installe la Sauvegarde Windows Server.', ['☑ Sauvegarde Windows Server › Installer.', 'Install-WindowsFeature Windows-Server-Backup'], 'wsb')],
  lesson: () => ['Plusieurs noms : virgules.', 'Toujours les outils.'],
  flemme: () => 'Installer, puis vérifier la liste.',
});

export const WS_Z1 = [dhcp, feature, list, tools, print, boss];
export { LABEL };
