// Liste de toutes les missions. Pour en ajouter une : créer son fichier, puis l'ajouter ici.
import reseauIpFixe from './reseau-ip-fixe.js';
import reseauPanne from './reseau-panne.js';
import reseauIpconfig from './reseau-ipconfig.js';
import reseauDns from './reseau-dns.js';
import reseauVlan from './reseau-vlan.js';

export const MISSIONS = [reseauIpFixe, reseauPanne, reseauIpconfig, reseauDns, reseauVlan];
