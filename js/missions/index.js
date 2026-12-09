// Liste de toutes les missions. Pour en ajouter une : créer son fichier, puis l'ajouter ici.
import reseauIpFixe from './reseau-ip-fixe.js';
import reseauPanne from './reseau-panne.js';
import reseauIpconfig from './reseau-ipconfig.js';
import reseauDns from './reseau-dns.js';
import reseauVlan from './reseau-vlan.js';
import windowsNouveau from './windows-nouveau.js';
import windowsVerrouille from './windows-verrouille.js';
import windowsOuGroupes from './windows-ou-groupes.js';
import windowsGpoLecteur from './windows-gpo-lecteur.js';
import windowsPartage from './windows-partage.js';
import imprimantesIp from './imprimantes-ip.js';
import imprimantesServeur from './imprimantes-serveur.js';
import imprimantesGpo from './imprimantes-gpo.js';
import imprimantesPanne from './imprimantes-panne.js';
import telephonieAppel from './telephonie-appel.js';
import telephonieWazo from './telephonie-wazo.js';
import telephonieYealink from './telephonie-yealink.js';
import telephonieGroupe from './telephonie-groupe.js';

export const MISSIONS = [reseauIpFixe, reseauPanne, reseauIpconfig, reseauDns, reseauVlan, windowsNouveau, windowsVerrouille, windowsOuGroupes, windowsGpoLecteur, windowsPartage, imprimantesIp, imprimantesServeur, imprimantesGpo, imprimantesPanne, telephonieAppel, telephonieWazo, telephonieYealink, telephonieGroupe];
