// Les îles de l'archipel, et les mots du carnet.

export const ISLANDS = [
  { id: 'port', label: '⚓ Le Port', nick: 'ton camp', x: 0, z: 0.4, r: 1.7, labelY: 2.4 },
  {
    id: 'reseau', label: 'Réseau', nick: "l'île des câbles", order: 1, x: -4.7, z: -4.6, r: 1.9,
    blurb: "La base de tout : chaque appareil a besoin d'une adresse pour parler aux autres.",
    zones: ['IP, masque et passerelle', 'Tester une connexion : ping, tracert', "DHCP et DNS : « pas d'internet »", 'Switch et VLAN'],
  },
  {
    id: 'windows', label: 'Windows & GPO', nick: "l'île du château", order: 2, x: 4.7, z: -4.6, r: 1.9, labelY: 2.6,
    blurb: 'Les utilisateurs, les groupes et les règles qui s’appliquent à tous les PC de l’entreprise.',
    zones: ['Active Directory : les utilisateurs', 'OU et groupes : bien ranger', 'GPO : des règles pour tous les PC', 'Dossiers partagés et droits NTFS'],
  },
  {
    id: 'telephonie', label: 'Téléphonie', nick: "l'île des antennes", order: 4, x: -4.7, z: 4.9, r: 1.9, labelY: 2.9,
    blurb: 'Les téléphones de bureau passent par le réseau : serveur Wazo, postes Yealink, numéros et renvois.',
    zones: ["Le chemin d'un appel", 'Wazo : créer un utilisateur et son poste', 'Yealink : configurer le téléphone', "Groupes d'appel, renvois, messagerie, menu vocal"],
  },
  {
    id: 'imprimantes', label: 'Imprimantes', nick: "l'île de l'atelier", order: 3, x: 4.7, z: 4.9, r: 1.9,
    blurb: "Trouver une imprimante sur le réseau, l'installer pour tout un service, et la dépanner.",
    zones: ["La page web de l'imprimante", "Le serveur d'impression", 'Déployer une imprimante par GPO', 'Dépannage : file bloquée, spouleur, pilote'],
  },
];

// Îles dans la brume : pour plus tard.
export const MIST = [
  { name: 'Linux', x: -7.4, z: -12 },
  { name: 'Virtualisation', x: -2.5, z: -14 },
  { name: 'Sauvegarde', x: 2.5, z: -14 },
  { name: 'Sécurité', x: 7.4, z: -12 },
];

export const WORDS = {
  ipconfig: { t: 'ipconfig', d: 'Commande Windows qui affiche la configuration réseau du PC : adresse IP, masque, passerelle.' },
  ip: { t: 'Adresse IP', d: "L'adresse d'un appareil sur le réseau, comme une adresse postale. Exemple : 192.168.1.42." },
  dhcp: { t: 'DHCP', d: 'Le service qui distribue automatiquement les adresses IP. Souvent dans la box, ou sur un serveur en entreprise.' },
  apipa: { t: 'APIPA (169.254.x.x)', d: "L'adresse « de secours » que Windows se donne quand le DHCP ne répond pas. Avec elle, pas d'internet." },
  passerelle: { t: 'Passerelle', d: 'La porte de sortie du réseau local vers internet. En général, la box ou le routeur.' },
  renew: { t: 'ipconfig /renew', d: 'Redemande une adresse IP au serveur DHCP.' },
  masque: { t: 'Masque de sous-réseau', d: 'Dit quelle partie de l’adresse est la « rue ». Avec 255.255.255.0, les 3 premiers nombres sont la rue.' },
  dns: { t: 'DNS', d: 'L’annuaire du réseau : il transforme un nom (intranet.entreprise.local) en adresse IP.' },
  ipfixe: { t: 'Adresse IP fixe', d: 'Une adresse écrite à la main dans l’appareil. Elle ne change jamais, contrairement à celle donnée par le DHCP.' },
  tracert: { t: 'tracert', d: 'Montre chaque étape (chaque « relais ») du chemin vers une machine. Là où ça s’arrête, c’est la panne.' },
  fai: { t: 'Fournisseur d’accès (FAI)', d: 'L’entreprise qui apporte internet jusqu’à la box : Orange, SFR, Free, Bouygues…' },
  nslookup: { t: 'nslookup', d: 'Pose directement la question au serveur DNS : « quelle est l’adresse de ce nom ? »' },
  ipconfigall: { t: 'ipconfig /all', d: 'Affiche TOUTE la configuration réseau : adresse physique (MAC), DHCP, serveurs DNS…' },
  vlan: { t: 'VLAN', d: 'Un réseau séparé qui passe par le même switch et les mêmes câbles. Chaque VLAN a un numéro (1, 20, 30…).' },
  switch: { t: 'Switch', d: 'Le boîtier où l’on branche tous les câbles réseau du bureau. Il fait passer les messages au bon appareil.' },
  poe: { t: 'PoE', d: '« Power over Ethernet » : le câble réseau apporte aussi le courant (téléphones, bornes Wi-Fi, caméras).' },
  unifi: { t: 'UniFi Network', d: 'La console web qui règle les switchs, bornes Wi-Fi et passerelles de la marque Ubiquiti (UniFi).' },
  ad: { t: 'Active Directory (AD)', d: 'L’annuaire de l’entreprise, rangé sur un serveur : tous les comptes, les groupes et les PC.' },
  ou: { t: 'Unité d’organisation (OU)', d: 'Un dossier dans Active Directory pour ranger les comptes, par exemple un par service.' },
  login: { t: 'Nom d’ouverture de session', d: 'L’identifiant qu’on tape pour se connecter au PC, souvent prénom.nom.' },
  mdpprovisoire: { t: 'Mot de passe provisoire', d: 'Un mot de passe donné juste pour la 1re connexion. La personne doit ensuite choisir le sien.' },
  verrouillage: { t: 'Compte verrouillé', d: 'Après trop d’erreurs de mot de passe, le serveur bloque le compte un moment, pour arrêter les pirates.' },
  reinitmdp: { t: 'Réinitialiser le mot de passe', d: 'Le technicien donne un mot de passe provisoire quand quelqu’un a oublié le sien.' },
  groupe: { t: 'Groupe (AD)', d: 'Un « badge » qu’on donne à plusieurs comptes. Les droits donnés au groupe s’appliquent à tous ses membres.' },
  gg: { t: 'GG_', d: 'Début du nom des « Groupes Globaux » dans beaucoup d’entreprises : GG_COMPTA, GG_RH…' },
  deplacer: { t: 'Déplacer…', d: 'Le menu d’Active Directory pour ranger un compte dans une autre OU.' },
  gpo: { t: 'GPO (stratégie de groupe)', d: 'Une règle écrite une fois sur le serveur, qui s’applique toute seule aux comptes ou PC d’une OU.' },
  lecteurmappe: { t: 'Lecteur mappé', d: 'Un dossier partagé du réseau qui apparaît comme un disque avec une lettre (S:, P:…) dans « Ce PC ».' },
  gpupdate: { t: 'gpupdate /force', d: 'Commande qui oblige le PC à relire et appliquer toutes les GPO tout de suite.' },
  unc: { t: 'Chemin UNC', d: 'L’adresse d’un dossier partagé : \\\\serveur\\partage. Par exemple \\\\SRV-FS01\\Compta.' },
  partage: { t: 'Partage (réseau)', d: 'Rendre un dossier visible depuis le réseau, avec un nom : \\\\SERVEUR\\Nom. C’est la 1re porte.' },
  ntfs: { t: 'Droits NTFS (onglet Sécurité)', d: 'La serrure du dossier lui-même : qui peut lire, modifier… C’est la 2e porte.' },
  droits: { t: 'La plus stricte gagne', d: 'Partage ET NTFS doivent laisser passer. Si l’un dit « Lecture », on ne peut que lire.' },
  ncpa: { t: 'ncpa.cpl', d: 'Le raccourci des techniciens pour ouvrir « Connexions réseau » : ⊞ Windows + R, puis ncpa.cpl.' },
  executer: { t: 'Exécuter (⊞ Windows + R)', d: 'La petite fenêtre où l’on tape le nom d’un outil pour l’ouvrir directement : cmd, ncpa.cpl, control…' },
  ping: { t: 'ping', d: 'Envoie un petit message à une machine pour voir si elle répond, et en combien de temps.' },
};
