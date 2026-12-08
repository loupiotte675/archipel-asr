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
  ping: { t: 'ping', d: 'Envoie un petit message à une machine pour voir si elle répond, et en combien de temps.' },
};
