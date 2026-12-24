// GLPI (gestion de parc et assistance) : menus à gauche, listes avec critères de recherche, fiches avec onglets et historique.
//   glpi(S, t, st) : t = { id, titre, ico, url, types: [{ id, nom, groupe, un, cols: [[champ, nom]], items: [{ id, … }], champs?: [{ id, nom, opts? }], onglets?(it) → [[nom, lignes]], neuf? }] }
// Évènements : gl-list { type_, n, ids }   gl-open { type_, id }   gl-save { type_, id, neuf, it }
import { h } from '../ui.js';

const plat = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").trim();
export const OPS = {
  contient: (a, b) => plat(a).includes(plat(b)), 'ne contient pas': (a, b) => !plat(a).includes(plat(b)), est: (a, b) => plat(a) === plat(b), 'n’est pas': (a, b) => plat(a) !== plat(b),
  avant: (a, b) => plat(a) !== '' && plat(a) < plat(b), après: (a, b) => plat(a) > plat(b),
};
export const filtre = (items, crit) => items.filter((it) => crit.every(([c, op, x]) => OPS[op](it[c], x)));

export function glpi(S, t, st) {
  const D = (st.gl ??= Object.fromEntries(t.types.map((y) => [y.id, y.items.map((x) => ({ ...x }))])));
  let ty = null, it = null, onglet = 0, crit = [], res = null, draft = {}, toast = '';
  const main = h('div', { class: 'gl-main' }), nav = h('nav', { class: 'gl-nav', 'aria-label': 'Menu GLPI' });
  const champ0 = () => ty.cols[0][0];
  const ouvre = (y) => { ty = y; it = null; onglet = 0; draft = {}; toast = ''; crit = [[champ0(), 'contient', '']]; res = D[y.id]; draw(); S.emit('gl-type', { type_: y.id }); };
  const fiche = (x, neuf) => { it = x; onglet = 0; draft = {}; toast = ''; draw(); if (!neuf) S.emit('gl-open', { type_: ty.id, id: x.id }); };
  const cherche = () => { res = filtre(D[ty.id], crit); toast = ''; draw(); S.emit('gl-list', { type_: ty.id, n: crit.filter((c) => c[2].trim()).length, ids: res.map((x) => x.id) }); };
  const ligne = (c, i) => h('div', { class: 'gl-crit gl-r' + i },
    h('select', { class: 'gl-champ', 'aria-label': 'Champ', onchange: (e) => { c[0] = ty.cols[e.target.selectedIndex][0]; } }, ty.cols.map(([k, n]) => h('option', { selected: k === c[0] }, n))),
    h('select', { class: 'gl-op', 'aria-label': 'Condition', onchange: (e) => { c[1] = Object.keys(OPS)[e.target.selectedIndex]; } }, Object.keys(OPS).map((o) => h('option', { selected: o === c[1] }, o))),
    h('input', { type: 'text', class: 'gl-val', 'aria-label': 'Valeur', value: c[2], placeholder: 'valeur', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', oninput: (e) => { c[2] = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') cherche(); } }));
  const liste = () => [h('h3', {}, ty.nom), h('div', { class: 'gl-crits' }, crit.map(ligne), h('div', { class: 'gl-acts' }, h('button', { type: 'button', class: 'btn gl-plus', disabled: crit.length > 2, onclick: () => { crit.push([champ0(), 'contient', '']); draw(); } }, '+ règle'), h('button', { type: 'button', class: 'btn primary gl-go', onclick: cherche }, '🔍 Rechercher'))),
    ty.neuf ? h('button', { type: 'button', class: 'btn gl-neuf', onclick: () => fiche({ id: null }, true) }, `＋ Ajouter`) : null,
    h('p', { class: 'hl-note', 'aria-live': 'polite' }, `${res.length} élément${res.length > 1 ? 's' : ''}`),
    h('div', { class: 'hk-scroll gl-tab' }, h('table', {}, h('tr', {}, ty.cols.map(([, n]) => h('th', {}, n))), res.map((x) => h('tr', {}, ty.cols.map(([k], i) => h('td', {}, i ? String(x[k] ?? '') : h('button', { type: 'button', class: 'gl-lien', 'data-gi': x.id, onclick: () => fiche(x) }, String(x[k] ?? ''))))))))];
  const saisie = (c) => { const val = c.id in draft ? draft[c.id] : it[c.id] ?? ''; const o = c.opts && (c.opts.includes(val) ? c.opts : [val, ...c.opts]);
    return h('label', { class: 'hk-f' }, h('span', {}, h('b', {}, c.nom), c.aide ? h('small', {}, c.aide) : null), o ? h('select', { 'data-gc': c.id, onchange: (e) => { draft[c.id] = o[e.target.selectedIndex]; } }, o.map((x) => h('option', { selected: x === val }, x || '-----'))) : h('input', { type: 'text', class: 'hk-txt', 'data-gc': c.id, value: val, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', oninput: (e) => { draft[c.id] = e.target.value.trim(); } })); };
  const enregistre = () => {
    const neuf = it.id === null; const vide = (ty.champs || []).find((c) => neuf && !(draft[c.id] ?? '')); if (vide) return S.coach(`Le champ « ${vide.nom} » est vide.`);
    const ch = Object.entries(draft).filter(([k, x]) => (it[k] ?? '') !== x); if (!ch.length) return S.coach('Rien n’a changé.');
    (it._h ??= []).unshift(...ch.map(([k, x]) => [neuf ? 'Ajout' : 'Modification', ty.champs.find((c) => c.id === k).nom, neuf ? x : `${it[k] ?? ''} → ${x}`])); Object.assign(it, draft);
    if (neuf) { it.id = it[champ0()] || 'nouveau-' + D[ty.id].length; D[ty.id].push(it); } draft = {}; toast = neuf ? '✓ Élément ajouté.' : '✓ Élément modifié.'; draw(); S.emit('gl-save', { type_: ty.id, id: it.id, neuf, it: { ...it } });
  };
  const page = () => { const on = it.id === null ? [] : [...(ty.onglets?.(it, D) || []), ...(ty.champs ? [['Historique', it._h?.length ? [['Action', 'Champ', 'Valeur'], ...it._h] : [['Action', 'Champ', 'Valeur'], ['—', '—', 'Aucune modification']]]] : [])];
    return [h('button', { type: 'button', class: 'btn gl-back', onclick: () => { it = null; res = filtre(D[ty.id], crit); draw(); } }, `← ${ty.nom}`), h('h3', {}, it.id === null ? `Nouveau : ${ty.un || ty.nom}` : `${ty.un || ty.nom} · ${it[champ0()]}`),
      on.length ? h('div', { class: 'gl-ongs', role: 'group', 'aria-label': 'Onglets' }, [[ty.un || 'Fiche'], ...on].map(([n], i) => h('button', { type: 'button', class: i === onglet ? 'on' : '', 'data-go': n, onclick: () => { onglet = i; draw(); S.emit('gl-ong', { type_: ty.id, id: it.id, ong: n }); } }, n))) : null,
      ...(onglet ? [h('div', { class: 'hk-scroll gl-tab' }, h('table', {}, on[onglet - 1][1].map((r, i) => h('tr', {}, r.map((x) => h(i ? 'td' : 'th', {}, String(x)))))))]
        : [it.id === null ? null : h('div', { class: 'hk-scroll gl-tab' }, h('table', {}, ty.cols.filter(([k]) => !ty.champs?.some((c) => c.id === k)).map(([k, n]) => h('tr', {}, h('th', {}, n), h('td', {}, String(it[k] ?? '')))))), ...(ty.champs || []).map(saisie), ty.champs ? h('button', { type: 'button', class: 'btn primary gl-ok', onclick: enregistre }, it.id === null ? 'Ajouter' : 'Sauvegarder') : null]),
      toast ? h('p', { class: 'hk-toast', role: 'status' }, toast) : null]; };
  function draw() {
    const G = [...new Set(t.types.map((y) => y.groupe))];
    nav.replaceChildren(...G.flatMap((g) => [h('b', {}, g), ...t.types.filter((y) => y.groupe === g).map((y) => h('button', { type: 'button', 'data-gt': y.id, class: y === ty ? 'on' : '', onclick: () => ouvre(y) }, y.nom))]));
    main.replaceChildren(...(it ? page() : ty ? liste() : [h('h3', {}, 'Tableau de bord'), h('div', { class: 'gl-tuiles' }, t.types.map((y) => h('button', { type: 'button', onclick: () => ouvre(y) }, h('b', {}, String(D[y.id].length)), h('span', {}, y.nom)))), h('p', { class: 'hl-note' }, 'Choisis une rubrique dans le menu.')]).filter(Boolean));
  }
  draw();
  return { redraw: draw, site: { id: t.id, title: t.titre, url: `https://${t.url}`, match: (u) => u === t.url, el: h('div', { class: 'hl gl', 'data-outil': t.id }, h('div', { class: 'gl-top' }, h('b', {}, 'GLPI'), h('small', {}, 'Super-Admin · Entité racine')), h('div', { class: 'gl-corps' }, nav, main)) } };
}
