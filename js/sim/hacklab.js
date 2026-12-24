// Île Hack : le « Labo d'audit » (site inventé, ouvert dans Edge) et les consoles de défense.
// AUCUN code d'attaque ici : chaque attaque est une suite de phrases, et son résultat dépend seulement des réglages (cfg).
//   labo(S, spec, cfg)      → site : autorisation, voir l'attaque, rejouer, journal
//   consoleDef(S, tool, cfg) → fenêtre (MMC) ou page web avec des pages de réglages et un bouton Appliquer
// Évènements : lab-page { page }, lab-vu { id }, lab-run { id, hit, broken }, lab-out { cible }, lab-reset, df-page { tool, page }, df-set { tool, page, ids }
import { h } from '../ui.js';
import { winFrame } from './win.js';

export const LABO = 'labo.example';
const emo = (e) => `<span style="font-size:15px;line-height:1">${e}</span>`;

/* spec = { lettre: [lignes], attaques: [{ id, nom, but, voir: [[camp, texte]], cibles: [[nom, 'ok'|'out'|'no', pourquoi]], gagne: [lignes], bloque: [lignes], hit(cfg), reste(cfg) → [lignes] }], casse(cfg) → texte | null } */
export function labo(S, spec, cfg, reset) {
  let page = 'lettre', cur = spec.attaques[0], step = {}, out = null, target = {};
  const log = [];
  const main = h('div', { class: 'hl-main' });
  const PAGES = [['lettre', '📄 Autorisation'], ['voir', '👁️ Voir'], ['rejouer', '▶️ Rejouer'], ['journal', '📋 Journal']];
  const tabs = h('nav', { class: 'hl-tabs' });
  const go = (p) => { page = p; out = null; draw(); S.emit('lab-page', { page: p }); };
  const choix = () => spec.attaques.length > 1 ? h('div', { class: 'hl-choix' }, spec.attaques.map((a) => h('button', { type: 'button', class: 'btn' + (a === cur ? ' primary' : ''), 'data-a': a.id, 'aria-pressed': String(a === cur), onclick: () => { cur = a; out = null; draw(); } }, a.nom))) : h('h3', {}, cur.nom);
  const chemin = (hit) => h('div', { class: 'hl-path ' + (hit == null ? '' : hit ? 'hit' : 'stop'), 'aria-hidden': 'true' }, h('span', {}, '🕵️'), h('i', {}, h('b', {}, hit == null ? '' : hit ? '✗' : '🛡️')), h('span', {}, '🏢'));

  const VIEW = {
    lettre: () => [h('h3', {}, 'Autorisation de test signée'), h('ul', { class: 'hl-lettre' }, spec.lettre.map(([a, b]) => h('li', {}, h('b', {}, a + ' : '), b))), h('p', { class: 'hl-note' }, 'Labo fermé : entreprise, adresses et résultats inventés. Rien ne sort de cette page.'), h('button', { type: 'button', class: 'btn primary', onclick: () => go('voir') }, 'Voir l’attaque →')],
    voir: () => {
      const n = step[cur.id] ??= 1, L = cur.voir, fini = n >= L.length;
      return [choix(), h('p', { class: 'hl-note' }, cur.but), h('ol', { class: 'hl-film' }, L.slice(0, n).map(([c, t]) => h('li', { class: c === '🕵️' ? 'att' : c === '⚠️' ? 'bad' : 'def' }, h('span', {}, c), h('p', {}, t)))),
        fini ? h('button', { type: 'button', class: 'btn primary', onclick: () => go('rejouer') }, 'Rejouer l’attaque →') : h('button', { type: 'button', class: 'btn primary hl-suite', onclick: () => { step[cur.id] = n + 1; draw(); if (n + 1 >= L.length) S.emit('lab-vu', { id: cur.id }); } }, `Étape suivante (${n}/${L.length})`)];
    },
    rejouer: () => [choix(), h('p', { class: 'hl-note' }, 'Choisis la cible, puis lance la simulation.'),
      h('div', { class: 'hl-cibles', role: 'group', 'aria-label': 'Cible' }, cur.cibles.map(([nom]) => h('button', { type: 'button', class: 'hl-cible' + (target[cur.id] === nom ? ' on' : ''), 'aria-pressed': String(target[cur.id] === nom), onclick: () => { target[cur.id] = nom; out = null; draw(); } }, nom))),
      h('button', { type: 'button', class: 'btn primary hl-go', onclick: lancer }, '▶ Lancer la simulation'),
      out ? h('div', { class: 'hl-out', 'aria-live': 'polite' }, chemin(out.hit), h('b', { class: out.hit || out.bad ? 'ko' : 'ok' }, out.titre), h('ul', {}, out.lignes.map((l) => h('li', {}, l)))) : null],
    journal: () => [h('h3', {}, 'Journal des essais'), log.length ? h('ol', { class: 'hl-log' }, log.map((l) => h('li', {}, l))) : h('p', {}, 'Aucun essai pour l’instant.'), h('p', { class: 'hl-note' }, 'Un vrai auditeur note chaque essai : l’heure, la cible, le résultat.'), h('button', { type: 'button', class: 'btn', onclick: () => { reset(); out = null; log.push('Labo remis à l’état de départ.'); draw(); S.emit('lab-reset'); S.coach('Le labo est revenu à son état de départ : l’attaque marche à nouveau.'); } }, '↺ Remettre l’état de départ')],
  };
  function lancer() {
    const c = cur.cibles.find(([n]) => n === target[cur.id]);
    if (!c) { S.coach('Choisis d’abord une cible.'); return; }
    if (c[1] === 'out') { out = { bad: true, titre: '⛔ Refusé : hors de l’autorisation', lignes: [c[2]] }; log.push(`${cur.nom} → ${c[0]} : refusé, hors périmètre`); draw(); S.emit('lab-out', { cible: c[0] }); return; }
    if (c[1] === 'no') { out = { bad: true, titre: 'Rien à voir sur cette cible', lignes: [c[2]] }; log.push(`${cur.nom} → ${c[0]} : sans intérêt`); draw(); S.emit('lab-vide', { cible: c[0] }); return; }
    const hit = cur.hit(cfg), broken = hit ? null : spec.casse?.(cfg) || null;
    out = hit ? { hit, titre: '🔴 L’attaque réussit', lignes: [...cur.gagne, ...cur.reste(cfg)] } : broken ? { hit, bad: true, titre: '🟠 Attaque bloquée, mais le travail aussi', lignes: [broken] } : { hit, titre: '🟢 L’attaque est bloquée', lignes: [...cur.bloque, 'Le travail normal fonctionne toujours.'] };
    log.push(`${cur.nom} → ${c[0]} : ${hit ? 'réussie' : broken ? 'bloquée, mais un service est cassé' : 'bloquée'}`);
    draw(); S.emit('lab-run', { id: cur.id, hit, broken: !!broken });
  }
  function draw() {
    tabs.replaceChildren(...PAGES.map(([id, t]) => h('button', { type: 'button', class: id === page ? 'on' : '', 'data-p': id, onclick: () => go(id) }, t)));
    main.replaceChildren(...VIEW[page]().filter(Boolean));
  }
  draw();
  return { id: 'labo', title: 'Labo d’audit', url: `https://${LABO}`, match: (u) => u === LABO, el: h('div', { class: 'hl' }, h('div', { class: 'hl-top' }, h('b', {}, '🧪 Labo d’audit'), h('small', {}, 'simulation fermée')), tabs, main) };
}

/* tool = { id, titre, ico, run: 'gpmc.msc' | url: 'console.x.example', pages: [{ id, nom, aide?, infos?: [[…]], champs: [{ id, nom, aide?, opts?: [[valeur, texte]] }] }] }
   Un champ sans opts est une case à cocher (true / false). */
export function consoleDef(S, tool, cfg) {
  let page = tool.pages[0], draft = {}, toast = '';
  const body = h('div', { class: 'hk ' + (tool.url ? 'web' : 'mmc') });
  const val = (id) => (id in draft ? draft[id] : cfg[id]);
  function champ(c) {
    if (!c.opts && !c.txt) return h('label', { class: 'hk-f check' }, h('input', { type: 'checkbox', checked: !!val(c.id), 'data-id': c.id, onchange: (e) => { draft[c.id] = e.target.checked; draw(); } }), h('span', {}, h('b', {}, c.nom), c.aide ? h('small', {}, c.aide) : null));
    if (c.txt) return h('label', { class: 'hk-f' }, h('span', {}, h('b', {}, c.nom), c.aide ? h('small', {}, c.aide) : null), h('input', { type: 'text', class: 'hk-txt', 'data-id': c.id, value: val(c.id) ?? '', placeholder: c.ph || '', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', oninput: (e) => { draft[c.id] = e.target.value.trim(); body.querySelector('.hk-ok').disabled = draft[c.id] === cfg[c.id]; } }));
    return h('label', { class: 'hk-f' }, h('span', {}, h('b', {}, c.nom), c.aide ? h('small', {}, c.aide) : null), h('select', { 'data-id': c.id, onchange: (e) => { draft[c.id] = c.opts[e.target.selectedIndex][0]; draw(); } }, c.opts.map(([v, t]) => h('option', { selected: v === val(c.id) }, t))));
  }
  function draw() {
    const mod = page.champs?.some((c) => c.id in draft && draft[c.id] !== cfg[c.id]);
    body.replaceChildren(
      h('nav', { class: 'hk-tree' }, tool.pages.map((p) => h('button', { type: 'button', class: p === page ? 'on' : '', 'data-p': p.id, onclick: () => { page = p; draft = {}; toast = ''; draw(); S.emit('df-page', { tool: tool.id, page: p.id }); } }, p.nom))),
      h('div', { class: 'hk-main' }, ...[h('h3', {}, page.nom), page.aide ? h('p', { class: 'hl-note' }, page.aide) : null,
        page.infos ? h('div', { class: 'hk-scroll' }, h('table', {}, (typeof page.infos === 'function' ? page.infos(cfg) : page.infos).map((r, i) => h('tr', {}, r.map((x) => h(i ? 'td' : 'th', {}, x)))))) : null,
        ...(page.champs || []).map(champ),
        page.champs?.length ? h('button', { type: 'button', class: 'btn primary hk-ok', disabled: !mod, onclick: () => { const ids = Object.keys(draft).filter((k) => draft[k] !== cfg[k]); Object.assign(cfg, draft); draft = {}; toast = page.toast || tool.toast || '✓ Réglages enregistrés. Retourne au labo pour vérifier.'; draw(); S.emit('df-set', { tool: tool.id, page: page.id, ids }); } }, page.ok || 'Appliquer') : null,
        toast ? h('p', { class: 'hk-toast', role: 'status' }, toast) : null].filter(Boolean)));
  }
  draw();
  const redraw = () => { draft = {}; toast = ''; draw(); };
  if (tool.url) return { redraw, site: { id: tool.id, title: tool.titre, url: `https://${tool.url}`, match: (u) => u === tool.url, el: h('div', { class: 'hl' + (tool.skin ? ' sk-' + tool.skin : '') }, h('div', { class: 'hl-top def' }, h('b', {}, `${tool.ico} ${tool.titre}`), tool.sous ? h('small', {}, tool.sous) : null), body) } };
  const icon = emo(tool.ico);
  return { redraw, app: { id: tool.id, title: tool.titre, short: tool.titre, icon, el: winFrame({ title: tool.titre, icon, body }), search: [tool.titre.toLowerCase()], top: true } };
}
