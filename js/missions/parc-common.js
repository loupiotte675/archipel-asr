// Île Parc et ITIL : GLPI (js/sim/glpi.js) et ses étapes. Tout est inventé : machines, prix, fournisseurs.
import { ile, ACT, C, TX } from './atl-common.js';
import { glpi, filtre } from '../sim/glpi.js';
export * from './atl-common.js';
export { filtre };
const D0 = ile({ island: 'parc', prefix: 'pa', cat: 'Parc et ITIL', zones: ['L’inventaire', 'La vie du matériel', 'ITIL au quotidien', 'Documenter', 'Déployer', 'Piloter le service'] });
const FAUX = 'Regarde la liste : les bons critères ne donnent pas encore le bon résultat.';
export const GL = (...types) => ({ id: 'glpi', titre: 'GLPI', ico: '🗂️', url: 'glpi.entreprise.local', types, mk: glpi });
const T = (d) => d.tools.find((t) => t.id === 'glpi').types;
// Les étapes GLPI : CH chercher · FI ouvrir une fiche · MO modifier · AJ ajouter
export const CH = (texte, type, crit, aide) => ({ ...ACT(texte, 'glpi', '', null, [], { aide }), gl: { q: 'ch', type, crit } });
export const FI = (texte, type, id, ong, aide) => ({ ...ACT(texte, 'glpi', '', null, [], { aide }), gl: { q: 'fi', type, id, ong } });
export const MO = (texte, type, id, set, aide) => ({ ...ACT(texte, 'glpi', '', null, [], { aide }), gl: { q: 'mo', type, id, set } });
export const AJ = (texte, type, set, aide) => ({ ...ACT(texte, 'glpi', '', null, [], { aide }), gl: { q: 'aj', type, set } });
const eg = (a, b) => String(a ?? '').toLowerCase().replace(/\s+/g, ' ').trim() === String(b).toLowerCase();
export const D = (o, make) => D0(o, (v) => {
  const d = make(v);
  for (const s of d.steps) {
    if (!s.gl) continue; const g = s.gl, t = T(d).find((x) => x.id === g.type), nom = (id) => t.champs.find((c) => c.id === id).nom, col = (id) => t.cols.find((c) => c[0] === id)[1], menu = [`.gl-nav [data-gt="${t.id}"]`];
    const dit = (set) => Object.entries(set).map(([k, x]) => `${nom(k)} : ${x}`).join(' ; '), mets = (set) => Object.entries(set).map(([k, x]) => [`.gl-main [data-gc="${k}"]`, x]);
    if (g.q === 'ch') {
      const n = filtre(t.items, g.crit).length; if (!n) throw new Error(`${o.id} : recherche vide ${JSON.stringify(g.crit)}`);
      s.solution = `GLPI › ${t.nom} › ${g.crit.map(([c, op, x]) => `${col(c)} ${op} ${x}`).join(' ET (+ règle) ')} › Rechercher`;
      s.fini = (e, v2, st) => e.type === 'gl-list' && e.type_ === g.type && e.n > 0 && e.ids.join() === filtre(st.gl[g.type], g.crit).map((x) => x.id).join();
      s.jeu = [menu, ...g.crit.flatMap(([c, op, x], i) => [...(i ? [['.gl-plus']] : []), [`.gl-r${i} .gl-champ`, col(c)], [`.gl-r${i} .gl-op`, op], [`.gl-r${i} .gl-val`, x]]), ['.gl-go']];
    }
    if (g.q === 'fi') { s.solution = `GLPI › ${t.nom} › ${g.id}${g.ong ? ` › onglet ${g.ong}` : ''}`; s.fini = (e) => (g.ong ? e.type === 'gl-ong' && e.ong === g.ong : e.type === 'gl-open') && e.type_ === g.type && e.id === g.id; s.jeu = [menu, [`[data-gi="${g.id}"]`], ...(g.ong ? [[`[data-go="${g.ong}"]`]] : [])]; }
    if (g.q === 'mo') { s.solution = `GLPI › ${t.nom} › ${g.id} › ${dit(g.set)} › Sauvegarder`; s.fini = (e, v2, st) => e.type === 'gl-save' && e.type_ === g.type && e.id === g.id && Object.entries(g.set).every(([k, x]) => eg(st.gl[g.type].find((y) => y.id === g.id)[k], x)); s.jeu = [menu, [`[data-gi="${g.id}"]`], ...mets(g.set), ['.gl-ok']]; s.refaire = (st) => { base(st, d); Object.assign(st.gl[g.type].find((y) => y.id === g.id) || {}, g.set); }; }
    if (g.q === 'aj') { s.solution = `GLPI › ${t.nom} › Ajouter › ${dit(g.set)} › Ajouter`; s.fini = (e, v2, st) => e.type === 'gl-save' && e.type_ === g.type && st.gl[g.type].some((y) => Object.entries(g.set).every(([k, x]) => eg(y[k], x))); s.jeu = [menu, ['.gl-neuf'], ...mets(g.set), ['.gl-ok']]; s.refaire = (st) => { base(st, d); st.gl[g.type].push({ id: g.set[t.cols[0][0]] || 'nouveau', ...g.set }); }; }
  }
  const r0 = d.react;
  return { ...d, react(e, v2, st, S) {
    if (e.type === 'gl-list') { const s = d.steps.filter((x) => x.gl?.q === 'ch' && x.gl.type === e.type_); if (s.length && !s.some((x) => filtre(st.gl[e.type_], x.gl.crit).map((y) => y.id).join() === e.ids.join())) S.coach(e.ids.length ? FAUX : 'Aucun élément. Vérifie le champ, la condition et la valeur.'); return true; }
    if (e.type === 'gl-save') { const s = d.steps.filter((x) => x.gl?.set && x.gl.type === e.type_ && (x.gl.q === 'aj' ? e.neuf : x.gl.id === e.id)); S.coach(!s.length || s.some((x) => Object.entries(x.gl.set).every(([k, y]) => eg(e.it[k], y))) ? 'Enregistré ✓' : 'Enregistré, mais une valeur ne correspond pas à ce qui est demandé. Relis l’étape et la fiche (🗺️).'); return true; }
    return r0?.(e, v2, st, S);
  } };
});
const base = (st, d) => { st.gl ??= Object.fromEntries(T(d).map((y) => [y.id, y.items.map((x) => ({ ...x }))])); };

// ---------- Le parc de l'entreprise ----------
export const STATUTS = ['En service', 'En stock', 'En réparation', 'Réformé'];
const M = { l5: 'Latitude 5440', o7: 'OptiPlex 7010', t1: 'ThinkPad T14', p4: 'ProBook 450' };
export const PCS = [
  ['PC-101', 'Marie Leroy', 'Paris › Compta', M.o7, 'SN7K101', '2023-03-02', '2026-03-02', 'En service', 'Windows 11', '16', '2026-12-22'],
  ['PC-102', 'Karim Benali', 'Paris › Achats', M.l5, 'SN7K102', '2024-05-10', '2027-05-10', 'En service', 'Windows 11', '16', '2026-12-22'],
  ['PC-103', 'Lucie Martin', 'Paris › Compta', M.p4, 'SN7K103', '2019-01-15', '2022-01-15', 'En service', 'Windows 10', '8', '2026-12-21'],
  ['PC-104', 'Paul Durand', 'Lyon › Commerce', M.t1, 'SN7K104', '2024-02-01', '2027-02-01', 'En service', 'Windows 11', '16', '2026-12-22'],
  ['PC-105', 'Sophie Petit', 'Paris › Direction', M.l5, 'SN7K105', '2025-06-18', '2028-06-18', 'En service', 'Windows 11', '32', '2026-12-22'],
  ['PC-106', 'Nora Haddad', 'Lyon › Achats', M.p4, 'SN7K106', '2019-01-15', '2022-01-15', 'En service', 'Windows 10', '8', '2026-12-20'],
  ['PC-107', 'Hugo Moreau', 'Lyon › Commerce', M.t1, 'SN7K107', '2024-02-01', '2027-02-01', 'En service', 'Windows 11', '16', '2026-12-22'],
  ['PC-108', 'Emma Roux', 'Paris › Accueil', M.o7, 'SN7K108', '2020-09-07', '2023-09-07', 'En service', 'Windows 11', '8', '2026-12-22'],
  ['PC-109', 'Idris Caron', 'Paris › Atelier', M.p4, 'SN7K109', '2019-01-15', '2022-01-15', 'En service', 'Windows 10', '8', '2026-12-19'],
  ['PC-110', '', 'Paris › Réserve', M.l5, 'SN7K110', '2025-06-18', '2028-06-18', 'En stock', 'Windows 11', '16', '2026-11-03'],
  ['PC-111', '', 'Paris › Réserve', M.o7, 'SN7K111', '2023-03-02', '2026-03-02', 'En réparation', 'Windows 11', '16', '2026-10-12'],
  ['PC-112', 'Alix Fabre', 'Lyon › Accueil', M.o7, 'SN7K112', '2023-03-02', '2026-03-02', 'En service', 'Windows 11', '16', '2026-08-30'],
];
const K = ['nom', 'user', 'lieu', 'modele', 'serie', 'achat', 'garantie', 'statut', 'os', 'ram', 'contact'];
export const pcs = (plus = {}) => ({
  id: 'pc', nom: 'Ordinateurs', un: 'Ordinateur', groupe: 'Parc', items: PCS.map((l) => ({ id: l[0], ...Object.fromEntries(K.map((k, i) => [k, l[i]])) })),
  cols: [['nom', 'Nom'], ['user', 'Utilisateur'], ['statut', 'Statut'], ['lieu', 'Lieu'], ['modele', 'Modèle'], ['serie', 'Numéro de série'], ['os', 'Système'], ['ram', 'Mémoire (Go)'], ['achat', 'Date d’achat'], ['garantie', 'Fin de garantie'], ['contact', 'Dernier inventaire']],
  champs: [TX('user', 'Utilisateur'), C('statut', 'Statut', STATUTS), C('lieu', 'Lieu', ['Paris › Compta', 'Paris › Achats', 'Paris › Direction', 'Paris › Accueil', 'Paris › Atelier', 'Paris › Réserve', 'Lyon › Commerce', 'Lyon › Achats', 'Lyon › Accueil'])].map(simple),
  onglets: (x) => [['Composants', [['Composant', 'Détail'], ['Mémoire', `${x.ram} Go`], ['Processeur', x.os === 'Windows 10' ? 'Core i5-7200U' : 'Core i5-1335U'], ['Disque', x.ram === '8' ? 'SSD 256 Go' : 'SSD 512 Go']]], ['Logiciels', [['Logiciel', 'Version'], ['Microsoft 365 Apps', '16.0'], ['7-Zip', '24.09'], ...(/Compta/.test(x.lieu) ? [['Logiciel de paie', '12.4']] : [])]]], ...plus,
});
export function simple(c) { return c.opts ? { ...c, opts: c.opts.map((x) => (Array.isArray(x) ? x[1] : x)) } : c; }
export const TK = (items, champs, plus = {}) => ({ id: 'tk', nom: 'Tickets', un: 'Ticket', groupe: 'Assistance', cols: [['titre', 'Titre'], ['type', 'Type'], ['etat', 'Statut'], ['cat', 'Catégorie'], ['ouvert', 'Ouverture'], ['clos', 'Résolution']], items, champs: champs?.map(simple), ...plus });
