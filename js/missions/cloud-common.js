// Île Cloud Azure : le portail (portal.azure.com, simulé) et la commande az.
import { ile, C, P, T, K } from './atl-common.js';
import { azCli } from '../sim/azcli.js';
export * from './atl-common.js';
export const Z = ['Les bases', 'Les machines virtuelles', 'Le réseau Azure', 'Stockage et sauvegarde', 'Identités et règles', 'Coûts et surveillance'];
export const D = ile({ island: 'cloud', prefix: 'cl', cat: 'Cloud', zones: Z });
export const portail = (...pages) => ({ ...T('portail', 'Portail Azure', '☁️', 'portal.azure.com', pages), skin: 'azure', sous: 'Entreprise - Production', toast: '✓ Déploiement réussi.' });
export const FR = 'France Centre', NL = 'Europe Ouest (Pays-Bas)', US = 'USA Est';
export const az = (o) => (X) => { azCli(X, o); };
export const LOGIN = K('Connecte la commande az à Azure (avec un code à taper dans un navigateur).', 'az login --use-device-code', (X) => X.az.log, 'az login --use-device-code : le serveur n’a pas d’écran, donc on valide la connexion dans un navigateur, sur un autre appareil.');
export { C, P };
