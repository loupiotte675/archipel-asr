// Île Bases de données : MariaDB sur srv-bdd01, et SQL Server dans sa console (tout est simulé, voir js/sim/sqlsim.js).
import { ile, lxEnv, K, addF } from './atl-common.js';
import { sqlOn } from '../sim/sqlsim.js';
export * from './atl-common.js';
export { sqlOn };
const HOTE = 'srv-bdd01';
const base = () => { const X = lxEnv({ host: HOTE, net: { ifname: 'ens18', ip: '192.168.10.35', prefix: 24, gw: '192.168.10.1', mac: '52:54:00:3a:7c:35' } }); const X2 = lxEnv({ host: 'srv-lnx01' }); addF(X, '/etc/hostname', HOTE + '\n'); return { [HOTE]: X, 'srv-lnx01': X2 }; };
const D0 = ile({ island: 'sql', prefix: 'sq', cat: 'Bases de données', base, zones: ['Lire une base', 'Relier et compter', 'Modifier sans casser', 'Comptes et accès', 'Sauvegarder et restaurer', 'Performances et SQL Server'] });
export const D = (o, make) => D0(o, (v) => { const m = make(v), r0 = m.react; return { host: HOTE, ...m, react: (e, v2, st, S) => { if (e.type === 'lx-suite' && !st.cs) { st.cs = true; S.coach('La requête n’est pas finie : il manque le point-virgule. Tape ; puis Entrée.'); return true; } return r0?.(e, v2, st, S); } }; });
// La base d'entraînement « parc » : petits tableaux, lisibles sur un téléphone.
export const PARC = (v = {}) => ({
  services: { cols: 'id int pk, nom varchar(20) nn', rows: [[1, 'IT'], [2, 'Paie'], [3, 'Achats'], [4, 'Direction'], [5, 'Accueil']] },
  utilisateurs: { cols: 'id int pk, nom varchar(30) nn, id_service int mul, arrivee date', rows: [[1, 'Nour Petit', 2, '2019-04-01'], [2, 'Sam Durand', 1, '2021-09-13'], [3, 'Lou Roy', 2, '2023-01-09'], [4, 'Alex Martin', 1, '2024-06-03'], [5, 'Camille Leroy', 3, '2018-11-19'], [6, 'Charlie Faure', 4, '2016-02-29'], [7, 'Dominique Blanc', 3, '2026-10-05']], fk: [{ c: 'id_service', t: 'services', rc: 'id' }] },
  postes: { cols: 'id int pk, nom varchar(20) uni, id_user int mul, os varchar(12), disque int, achat date', rows: [[1, 'PC-101', 1, 'Windows 11', v.d1 ?? 91, '2023-03-02'], [2, 'PC-102', 2, 'Windows 11', 48, '2025-05-10'], [3, 'PC-103', 3, 'Windows 10', 73, '2019-01-15'], [4, 'PC-104', 4, 'Windows 11', 35, '2026-02-20'], [5, 'PC-105', 5, 'Windows 10', v.d2 ?? 88, '2018-09-27'], [6, 'PC-106', 6, 'Windows 11', 62, '2024-11-04'], [7, 'PC-107', null, 'Windows 10', 20, '2019-06-11'], [8, 'PC-108', null, 'Windows 11', 12, '2026-09-01']], fk: [{ c: 'id_user', t: 'utilisateurs', rc: 'id' }] },
  tickets: { cols: 'id int pk, titre varchar(40) nn, id_poste int mul, priorite int, etat varchar(8), ouvert date', rows: [[501, 'Disque plein', 1, 2, 'ouvert', '2026-12-21'], [502, 'Écran noir', 3, 1, 'ouvert', '2026-12-22'], [503, 'Souris', 4, 4, 'ferme', '2026-12-02'], [504, 'VPN coupé', 6, 2, 'ferme', '2026-11-18'], [505, 'Lenteur', 5, 3, 'ouvert', '2026-12-15'], [506, 'Lenteur', 3, 3, 'ferme', '2026-10-07'], [507, 'Imprimante', 5, 3, 'ferme', '2026-09-30'], [508, 'Mise à jour', 5, 4, 'ouvert', '2026-12-01']], fk: [{ c: 'id_poste', t: 'postes', rc: 'id' }] },
});
export const bdd = (X, v, o) => sqlOn(X, { parc: PARC(v) }, o);
// RQ : une question posée en SQL. Toute requête qui rend les mêmes lignes est acceptée, quelle que soit son écriture.
const voulu = (X, sol, db) => X.db.session("'root'@'localhost'", db || 'parc').exec(sol.replace(/;\s*$/, ''));
const s = (x) => String(x ?? 'NULL').replace(/^(-?\d+)\.0+$/, '$1').toLowerCase();
export const RQ = (texte, sol, aide) => K(texte, sol, (X, e) => {
  const et = /select\s+(\w+\.)?\*/i; if (!e.sql?.cols || e.err || !/^\s*select/i.test(e.line) || (et.test(e.line) && !et.test(sol))) return false; let w; try { w = voulu(X, sol, e.db); } catch { return false; }
  if (w.rows.length !== e.sql.rows.length || e.sql.cols.length < w.cols.length) return false; const inc = (a, b) => { const l = b.map(s); return a.map(s).every((x) => { const i = l.indexOf(x); if (i < 0) return false; l.splice(i, 1); return true; }); };
  if (/order by/i.test(sol)) return w.rows.every((r, i) => inc(r, e.sql.rows[i])); const L = [...e.sql.rows]; return w.rows.every((r) => { const i = L.findIndex((q) => inc(r, q)); if (i < 0) return false; L.splice(i, 1); return true; });
}, aide);
// SQ : une autre commande SQL, jugée sur son résultat. (X, e) => vrai
export const SQ = (texte, sol, test, aide) => K(texte, sol, (X, e, v, st) => !e.err && test(X, e, v, st), aide);
export const ENT = (b = 'parc') => K(`Ouvre MariaDB en administrateur, sur la base ${b}.`, `sudo mariadb ${b}`, (X, e) => e.db === b || (/^sudo (mariadb|mysql)/.test(e.line) && new RegExp(`\\b${b}\\b`).test(e.line) && !e.err && !/ -e |</.test(e.line)), `sudo mariadb ${b} : l’invite devient MariaDB [${b}]>. Pour sortir : exit.`);
export const tb = (X, t, b = 'parc') => X.db.bases[b]?.[t];
export const own = { owner: 'admin', group: 'admin' };
