// Île Docker et web : conteneurs, Compose, Nginx et certificats, sur srv-lnx01 (tout est simulé, voir js/sim/dockersim.js).
import { ile } from './atl-common.js';
export * from './atl-common.js';
export { dockerOn, nginxOn, webGet, CERT } from '../sim/dockersim.js';
export const D = ile({ island: 'docker', prefix: 'dk', cat: 'Docker et web', zones: ['Les bases', 'Gérer les conteneurs', 'Docker Compose', 'Le serveur web Nginx', 'HTTPS et certificats', 'Exploiter et sécuriser'] });
export const run = (S, n) => S.docker.cts.find((c) => c.name === n && c.state === 'running');
export const site = (nom, corps) => `server {\n    listen 80;\n    server_name ${nom};\n${corps.map((l) => '    ' + l).join('\n')}\n}\n`;
// Une adresse ouverte dans un navigateur (banc d'essai) : [réussi, lignes]
export const voir = (r, ok, lignes) => (r.err ? [false, [r.err.replace('curl: ', '')]] : r.code >= 400 ? [false, [`La page affiche une erreur ${r.code}.`]] : ok && !ok(r) ? [false, lignes] : [true, [`Réponse ${r.code}.`, 'La page s’affiche.']]);
