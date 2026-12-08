// Simulateur « Gestion de stratégie de groupe » (GPMC) + « Éditeur de gestion des stratégies de groupe » (Windows Server, en français).
// On crée une GPO, on la lie à une OU, on la modifie (préférences : lecteurs mappés, imprimantes…).
import { h } from '../ui.js';
import { winFrame, desktop, btn, msgBox } from './win.js';
import { shell } from './shell.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const I = {
  gpmc: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="1" width="11" height="14" rx="1" fill="#f3f0e2" stroke="#8a7f55"/><path d="M4 4h7M4 6.5h7M4 9h5" stroke="#8a7f55"/><circle cx="12" cy="12" r="3.4" fill="#2d7dd2"/><path d="M12 10.2v3.6M10.2 12h3.6" stroke="#fff"/></svg>',
  forest: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 1l3.5 6h-2l3 5h-9l3-5h-2z" fill="#3a9a5b"/><path d="M11 3l3.5 6h-2l2.5 4h-8l2.5-4h-2z" fill="#2f7d4a"/></svg>',
  domain: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="6" y="1" width="4" height="4" fill="#2d7dd2"/><rect x="1" y="11" width="4" height="4" fill="#2d7dd2"/><rect x="11" y="11" width="4" height="4" fill="#2d7dd2"/><path d="M8 5v3M3 11V8h10v3" stroke="#555" fill="none"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f7d774"/></svg>',
  ou: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f7d774"/><rect x="6" y="7.5" width="6" height="5" fill="#fff" stroke="#8a6d1f" stroke-width=".6"/><path d="M7 9h4M7 11h3" stroke="#8a6d1f" stroke-width=".7"/></svg>',
  gpo: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1" width="10" height="14" rx="1" fill="#f3f0e2" stroke="#8a7f55"/><path d="M5 4h6M5 6.5h6M5 9h4" stroke="#8a7f55"/></svg>',
  link: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1" width="10" height="14" rx="1" fill="#f3f0e2" stroke="#8a7f55"/><path d="M5 4h6M5 6.5h6" stroke="#8a7f55"/><path d="M2 14l4-4M2 10.5V14h3.5" stroke="#1c5fb8" stroke-width="1.6" fill="none"/></svg>',
  linkOff: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1" width="10" height="14" rx="1" fill="#eceae2" stroke="#aaa"/><path d="M5 4h6M5 6.5h6" stroke="#aaa"/><path d="M2 14l4-4M2 10.5V14h3.5" stroke="#999" stroke-width="1.6" fill="none"/></svg>',
  pol: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="12" rx="1" fill="#dfe8ef" stroke="#6d7f8f"/><path d="M3 5h10M3 8h10M3 11h6" stroke="#6d7f8f"/></svg>',
  pcCfg: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="9" rx="1" fill="#555"/><rect x="2" y="3" width="12" height="7" fill="#9cd0ff"/><rect x="5" y="12" width="6" height="2" fill="#777"/></svg>',
  userCfg: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/></svg>',
  drive: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="7" rx="1" fill="#c9d1d8" stroke="#7d8790"/><path d="M8 10v2.5M4 14h8" stroke="#2d7dd2" stroke-width="1.6"/></svg>',
  printer: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="4" y="1" width="8" height="5" fill="#fff" stroke="#7d8790"/><rect x="1" y="5" width="14" height="7" rx="1" fill="#5b6770"/><rect x="4" y="10" width="8" height="5" fill="#fff" stroke="#7d8790"/></svg>',
};
const TITLE = 'Gestion de stratégie de groupe';

/*
 dir   : l'annuaire (le même modèle que aduc.js : model.nodes avec les OU)
 gpos  : [{ id, name, links: [{ ou, enabled, enforced }], status, user: { drives: [], printers: [] }, computer: {} }]
 Événements : gp-select, gp-menu, gp-new-open, gp-created {gpo, ou}, gp-linked, gp-edit {gpo}, gpe-select {id},
              gpe-new-drive, gp-drive-saved {gpo, drive}, gp-drive-deleted, gp-link-toggle, gp-unused
*/
export function gpmc({ S, dir, gpos, open = [], desk: deskOpts = null, apps: more = [] }) {
  const ON = (id) => dir.nodes.find((n) => n.id === id);
  const dom = dir.nodes.find((n) => n.kind === 'domain');
  const ous = (parent) => dir.nodes.filter((n) => n.parent === parent && n.kind === 'ou').sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const linksAt = (ou) => gpos.flatMap((g) => g.links.filter((l) => l.ou === ou).map((l) => ({ gpo: g, link: l })));
  let uid = 0;

  // Les nœuds de l'arbre : { key, label, icon, kind, ref, kids() }
  const K = {
    root: { key: 'root', label: 'Gestion de stratégie de groupe', icon: I.gpmc, kind: 'root', kids: () => ['forest'] },
    forest: { key: 'forest', label: `Forêt : ${dir.domain}`, icon: I.forest, kind: 'forest', kids: () => ['domains', 'sites', 'model', 'results'] },
    domains: { key: 'domains', label: 'Domaines', icon: I.folder, kind: 'folder', kids: () => [`ou:${dom.id}`] },
    sites: { key: 'sites', label: 'Sites', icon: I.folder, kind: 'folder', kids: () => [] },
    model: { key: 'model', label: 'Modélisation de stratégie de groupe', icon: I.folder, kind: 'folder', kids: () => [] },
    results: { key: 'results', label: 'Résultats de stratégie de groupe', icon: I.folder, kind: 'folder', kids: () => [] },
    gpos: { key: 'gpos', label: 'Objets de stratégie de groupe', icon: I.folder, kind: 'gpos', kids: () => gpos.map((g) => `gpo:${g.id}`) },
    wmi: { key: 'wmi', label: 'Filtres WMI', icon: I.folder, kind: 'folder', kids: () => [] },
    starter: { key: 'starter', label: 'Objets GPO Starter', icon: I.folder, kind: 'folder', kids: () => [] },
  };
  function node(key) {
    if (K[key]) return K[key];
    const [t, id, ou] = key.split(':');
    if (t === 'ou') {
      const n = ON(id);
      return { key, kind: n.kind === 'domain' ? 'domain' : 'ou', label: n.kind === 'domain' ? dir.domain : n.name, icon: n.kind === 'domain' ? I.domain : I.ou, ref: n,
        kids: () => [...linksAt(id).map((x) => `link:${x.gpo.id}:${id}`), ...ous(id).map((o) => `ou:${o.id}`), ...(n.kind === 'domain' ? ['gpos', 'wmi', 'starter'] : [])] };
    }
    if (t === 'link') { const g = gpos.find((x) => x.id === id); const l = g.links.find((x) => x.ou === ou); return { key, kind: 'link', label: g.name, icon: l.enabled ? I.link : I.linkOff, gpo: g, link: l, kids: () => [] }; }
    if (t === 'gpo') { const g = gpos.find((x) => x.id === id); return { key, kind: 'gpo', label: g.name, icon: I.gpo, gpo: g, kids: () => [] }; }
  }
  const expanded = new Set(['root', 'forest', 'domains', `ou:${dom.id}`, ...open.map((o) => `ou:${o}`)]);
  let cur = `ou:${dom.id}`, focus = 'tree';

  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const tree = h('div', { class: 'ad-tree' });
  const right = h('div', { class: 'ad-list gp-right' });
  const panes = h('div', { class: 'ad-panes', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.ad-node.sel')) ctx.hidden = true; } }, tree, right, ctx);

  function drawTree() {
    const row = (key, depth) => {
      const n = node(key); if (!n) return null;
      const subs = n.kids();
      const isOpen = expanded.has(key);
      return [h('div', { class: 'ad-node' + (key === cur ? ' sel' : ''), style: `padding-left:${2 + depth * 9}px`, oncontextmenu: (e) => { e.preventDefault(); pick(key, true); } },
        h('span', { class: 'tw', onclick: (e) => { e.stopPropagation(); if (!subs.length) return; isOpen ? expanded.delete(key) : expanded.add(key); drawTree(); } }, subs.length ? (isOpen ? '⌄' : '›') : ''),
        h('span', { class: 'ad-lbl', onclick: () => pick(key) }, h('span', { html: n.icon }), h('span', {}, n.label))),
      isOpen ? subs.map((k) => row(k, depth + 1)) : null];
    };
    put(tree, row('root', 0));
  }
  function pick(key, forceMenu) {
    const again = cur === key;
    cur = key; expanded.add(key);
    render();
    const n = node(key);
    S.emit('gp-select', { key, kind: n.kind, ou: n.ref?.id, gpo: n.gpo });
    if (again || forceMenu) menu(n, tree.querySelector('.ad-node.sel .ad-lbl'));
  }

  // ---------- Volet de droite ----------
  const tabs = (list, on, set) => h('div', { class: 'tabs wrap' }, list.map((t) => h('span', { class: t === on ? 'on' : '', onclick: () => set(t) }, t)));
  let rtab = {};
  function drawRight() {
    const n = node(cur);
    const head = h('div', { class: 'gp-head' }, h('span', { html: n.icon }), h('b', {}, n.label));
    if (n.kind === 'ou' || n.kind === 'domain') {
      const t = rtab.ou || 'Objets de stratégie de groupe liés';
      const ls = linksAt(n.ref.id);
      put(right, head, tabs(['Objets de stratégie de groupe liés', 'Héritage de stratégie de groupe', 'Délégation'], t, (x) => { rtab.ou = x; drawRight(); }),
        t === 'Objets de stratégie de groupe liés'
          ? h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head' }, h('span', {}, 'Ordre'), h('span', {}, 'Objet de stratégie de groupe'), h('span', {}, 'Lien activé')),
            ls.length ? ls.map((x, i) => h('div', { class: 'gp-tr' }, h('span', {}, String(i + 1)), h('span', {}, h('span', { html: x.link.enabled ? I.link : I.linkOff }), ' ', x.gpo.name), h('span', {}, x.link.enabled ? 'Oui' : 'Non')))
              : h('div', { class: 'ad-empty' }, 'Aucun objet de stratégie de groupe n’est lié ici.'))
          : h('div', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.'));
    } else if (n.kind === 'link' || n.kind === 'gpo') {
      const g = n.gpo;
      const t = rtab.gpo || 'Étendue';
      const where = g.links.map((l) => ({ l, ou: ON(l.ou) }));
      put(right, head, tabs(['Étendue', 'Détails', 'Paramètres', 'Délégation'], t, (x) => { rtab.gpo = x; drawRight(); S.emit('gp-tab', { tab: x, gpo: g }); }),
        t === 'Étendue' ? [
          h('p', { class: 'gp-sub' }, 'Liens'),
          h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head c2' }, h('span', {}, 'Emplacement'), h('span', {}, 'Lien activé')),
            where.length ? where.map(({ l, ou }) => h('div', { class: 'gp-tr c2' }, h('span', {}, ou.kind === 'domain' ? dir.domain : ou.name), h('span', {}, l.enabled ? 'Oui' : 'Non'))) : h('div', { class: 'ad-empty' }, 'Cet objet n’est lié nulle part.')),
          h('p', { class: 'gp-sub' }, 'Filtrage de sécurité'),
          h('p', { class: 'small' }, 'Les paramètres dans cet objet GPO s’appliquent uniquement aux groupes, utilisateurs et ordinateurs suivants :'),
          h('div', { class: 'wlist' }, h('div', { class: 'wrow' }, h('span', { html: I.userCfg }), ' Utilisateurs authentifiés'))]
          : t === 'Paramètres' ? settingsReport(g)
            : t === 'Détails' ? h('dl', { class: 'uf-dl gp-dl' }, h('dt', {}, 'Domaine :'), h('dd', {}, dir.domain), h('dt', {}, 'Propriétaire :'), h('dd', {}, `${dir.nb}\\Admins du domaine`), h('dt', {}, 'État GPO :'), h('dd', {}, 'Activé'))
              : h('div', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.'));
    } else if (n.kind === 'gpos') {
      put(right, head, h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head c2' }, h('span', {}, 'Nom'), h('span', {}, 'État GPO')), gpos.map((g) => h('div', { class: 'gp-tr c2' }, h('span', {}, g.name), h('span', {}, 'Activé')))));
    } else {
      put(right, head, h('div', { class: 'ad-empty' }, n.kids().length ? 'Ouvre un élément dans l’arbre de gauche.' : 'Rien à afficher ici pour cette mission.'));
    }
  }
  function settingsReport(g) {
    const items = [];
    for (const d of g.user.drives || []) items.push(`Lecteur ${d.letter} : ${d.action} → ${d.path}${d.label ? ` (« ${d.label} »)` : ''}`);
    for (const p of g.user.printers || []) items.push(`Imprimante partagée : ${p.action} → ${p.path}${p.default ? ' (par défaut)' : ''}`);
    return [h('p', { class: 'gp-sub' }, 'Configuration utilisateur (activée)'),
      items.length ? [h('p', { class: 'small' }, 'Préférences › Paramètres Windows / Panneau de configuration'), h('ul', { class: 'gp-ul' }, items.map((t) => h('li', {}, t)))] : h('p', { class: 'small' }, 'Aucun paramètre défini.'),
      h('p', { class: 'gp-sub' }, 'Configuration ordinateur (activée)'), h('p', { class: 'small' }, 'Aucun paramètre défini.')];
  }

  // ---------- Menus ----------
  function place(anchor) {
    const pr = panes.getBoundingClientRect(), ar = anchor ? anchor.getBoundingClientRect() : { left: pr.left + 10, bottom: pr.top + 4 };
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 214))}px`;
    ctx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top - 2, pr.height - ctx.offsetHeight - 2))}px`;
  }
  function showMenu(c, panesEl, items, anchor, placeFn) {
    put(c, items.map((it) => (it === '-' ? h('hr') : h('button', {
      class: it.bold ? 'bold' : '', disabled: it.off,
      onclick: (e) => { e.stopPropagation(); if (it.sub) return showMenu(c, panesEl, [{ label: `◂ ${it.label}`, run: () => showMenu(c, panesEl, items, anchor, placeFn) }, '-', ...it.sub], anchor, placeFn); c.hidden = true; it.run?.(); },
    }, (it.check != null ? (it.check ? '✓ ' : '   ') : '') + it.label + (it.sub ? '  ▸' : '')))));
    c.hidden = false;
    placeFn(anchor);
  }
  const unused = (label) => () => { S.emit('gp-unused', { label }); S.coach(`« ${label.replace('…', '')} » ne sert pas pour cette mission.`); };
  const it = (label, run, o = {}) => ({ label, run: run || unused(label), ...o });
  function menu(n, anchor) {
    S.emit('gp-menu', { key: n.key, kind: n.kind });
    let items;
    if (n.kind === 'ou' || n.kind === 'domain') items = [
      it('Créer un objet GPO dans ce domaine, et le lier ici…', () => newGpo(n.ref)), it('Lier un objet de stratégie de groupe existant…', () => linkExisting(n.ref)),
      it('Bloquer l’héritage'), it('Mise à jour de la stratégie de groupe…'), it('Assistant Modélisation de stratégie de groupe…'), '-',
      it('Nouvelle unité d’organisation'), it('Rechercher…'), it('Actualiser', () => render()), it('Propriétés'), '-', it('Aide')];
    else if (n.kind === 'link') items = [
      it('Modifier…', () => editor(n.gpo), { bold: true }), it('Appliqué', null, { check: !!n.link.enforced }), it('Lien activé', () => { n.link.enabled = !n.link.enabled; render(); S.emit('gp-link-toggle', { gpo: n.gpo, link: n.link }); }, { check: n.link.enabled }),
      it('Enregistrer le rapport…'), '-', it('Afficher', null, { off: true }), it('Nouvelle fenêtre à partir d’ici'), '-',
      it('Supprimer', () => unlink(n)), it('Renommer'), it('Actualiser', () => render()), '-', it('Aide')];
    else if (n.kind === 'gpo') items = [it('Modifier…', () => editor(n.gpo), { bold: true }), { label: 'État GPO', sub: [it('Activé', null, { check: true })] }, '-', it('Sauvegarder…'), it('Copier'), it('Supprimer'), it('Renommer'), it('Actualiser', () => render()), '-', it('Aide')];
    else if (n.kind === 'gpos') items = [it('Nouveau', () => S.coach('Crée plutôt la GPO directement sur l’OU : « Créer un objet GPO dans ce domaine, et le lier ici… ».')), it('Gérer les sauvegardes…'), it('Actualiser', () => render()), '-', it('Aide')];
    else items = [it('Actualiser', () => render()), it('Aide')];
    showMenu(ctx, panes, items, anchor, place);
  }

  // ---------- Créer / lier / supprimer le lien ----------
  const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
  function newGpo(ou) {
    S.emit('gp-new-open', { ou: ou.id });
    const name = input();
    const close = desk.openDialog(winFrame({
      title: 'Nouvel objet GPO', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('label', { class: 'ad-f' }, h('span', {}, 'Nom :'), name),
        h('label', { class: 'ad-f' }, h('span', {}, 'Objet GPO Starter source :'), h('select', { class: 'win-in', disabled: true }, h('option', {}, '(aucun)'))),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const nm = name.value.trim();
          if (!nm) return;
          if (gpos.some((g) => g.name.toLowerCase() === nm.toLowerCase())) return msgBox(desk, { title: TITLE, icon: 'err', text: `Un objet GPO nommé « ${nm} » existe déjà dans ce domaine. Choisissez un autre nom.` });
          const g = { id: `g${Date.now().toString(36)}${uid++}`, name: nm, links: [{ ou: ou.id, enabled: true }], user: { drives: [], printers: [] }, computer: {} };
          gpos.push(g); close();
          expanded.add(`ou:${ou.id}`); cur = `link:${g.id}:${ou.id}`; render();
          S.emit('gp-created', { gpo: g, ou });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
    name.focus();
  }
  function linkExisting(ou) {
    let sel = null;
    const box = h('div', { class: 'wlist' });
    const draw = () => put(box, gpos.map((g) => h('div', { class: 'wrow' + (sel === g ? ' sel' : ''), onclick: () => { sel = g; draw(); } }, h('span', { html: I.gpo }), g.name)));
    draw();
    const close = desk.openDialog(winFrame({
      title: 'Sélectionner un objet GPO', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('p', {}, `Rechercher dans ce domaine : ${dir.domain}`), h('p', {}, 'Objets de stratégie de groupe :'), box,
        h('div', { class: 'brow end' }, btn('OK', () => {
          if (!sel) return;
          if (sel.links.some((l) => l.ou === ou.id)) { close(); return msgBox(desk, { title: TITLE, icon: 'warn', text: 'Cet objet GPO est déjà lié à ce conteneur.' }); }
          sel.links.push({ ou: ou.id, enabled: true }); close(); expanded.add(`ou:${ou.id}`); render();
          S.emit('gp-linked', { gpo: sel, ou });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  async function unlink(n) {
    const r = await msgBox(desk, { title: TITLE, icon: 'ask', text: 'Voulez-vous supprimer ce lien ? Cela ne supprimera pas l’objet GPO lui-même.', buttons: ['OK', 'Annuler'] });
    if (r !== 'OK') return;
    n.gpo.links = n.gpo.links.filter((l) => l !== n.link);
    cur = `ou:${n.link.ou}`; render();
    S.emit('gp-unlinked', { gpo: n.gpo, ou: ON(n.link.ou) });
  }

  // ---------- Éditeur de gestion des stratégies de groupe ----------
  function editor(g) {
    S.emit('gp-edit', { gpo: g });
    const E = {
      top: { label: `${g.name} [${dir.dc}.${dir.domain}] Stratégie`, icon: I.pol, kids: ['pc', 'user'] },
      pc: { label: 'Configuration ordinateur', icon: I.pcCfg, kids: ['pc-pol', 'pc-pref'] },
      'pc-pol': { label: 'Stratégies', icon: I.folder, kids: ['pc-sw', 'pc-win', 'pc-adm'] },
      'pc-sw': { label: 'Paramètres du logiciel', icon: I.folder, kids: [] }, 'pc-win': { label: 'Paramètres Windows', icon: I.folder, kids: [] }, 'pc-adm': { label: 'Modèles d’administration', icon: I.folder, kids: [] },
      'pc-pref': { label: 'Préférences', icon: I.folder, kids: ['pc-pref-win', 'pc-pref-cp'] },
      'pc-pref-win': { label: 'Paramètres Windows', icon: I.folder, kids: [] }, 'pc-pref-cp': { label: 'Paramètres du Panneau de configuration', icon: I.folder, kids: [] },
      user: { label: 'Configuration utilisateur', icon: I.userCfg, kids: ['u-pol', 'u-pref'] },
      'u-pol': { label: 'Stratégies', icon: I.folder, kids: ['u-sw', 'u-win', 'u-adm'] },
      'u-sw': { label: 'Paramètres du logiciel', icon: I.folder, kids: [] }, 'u-win': { label: 'Paramètres Windows', icon: I.folder, kids: [] }, 'u-adm': { label: 'Modèles d’administration', icon: I.folder, kids: [] },
      'u-pref': { label: 'Préférences', icon: I.folder, kids: ['u-pref-win', 'u-pref-cp'] },
      'u-pref-win': { label: 'Paramètres Windows', icon: I.folder, kids: ['u-apps', 'drives', 'u-env', 'u-files', 'u-folders', 'u-ini', 'u-reg', 'u-short'] },
      'u-apps': { label: 'Applications', icon: I.folder, kids: [] }, drives: { label: 'Mappages de lecteurs', icon: I.drive, kids: [], list: 'drives' },
      'u-env': { label: 'Environnement', icon: I.folder, kids: [] }, 'u-files': { label: 'Fichiers', icon: I.folder, kids: [] }, 'u-folders': { label: 'Dossiers', icon: I.folder, kids: [] },
      'u-ini': { label: 'Fichiers Ini', icon: I.folder, kids: [] }, 'u-reg': { label: 'Registre', icon: I.folder, kids: [] }, 'u-short': { label: 'Raccourcis', icon: I.folder, kids: [] },
      'u-pref-cp': { label: 'Paramètres du Panneau de configuration', icon: I.folder, kids: ['u-ds', 'u-fo', 'u-lug', 'u-net', 'u-po', 'printers', 'u-ro', 'u-st'] },
      'u-ds': { label: 'Sources de données', icon: I.folder, kids: [] }, 'u-fo': { label: 'Options des dossiers', icon: I.folder, kids: [] }, 'u-lug': { label: 'Utilisateurs et groupes locaux', icon: I.folder, kids: [] },
      'u-net': { label: 'Options réseau', icon: I.folder, kids: [] }, 'u-po': { label: 'Options d’alimentation', icon: I.folder, kids: [] }, printers: { label: 'Imprimantes', icon: I.printer, kids: [], list: 'printers' },
      'u-ro': { label: 'Options régionales', icon: I.folder, kids: [] }, 'u-st': { label: 'Tâches planifiées', icon: I.folder, kids: [] },
    };
    const open = new Set(['top', 'pc', 'user']);
    let ecur = 'top', esel = null;
    const etree = h('div', { class: 'ad-tree' }), elist = h('div', { class: 'ad-list' });
    const ectx = h('div', { class: 'ctxmenu', hidden: true });
    const epanes = h('div', { class: 'ad-panes', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.sel')) ectx.hidden = true; } }, etree, elist, ectx);
    const eplace = (anchor) => {
      const pr = epanes.getBoundingClientRect(), ar = anchor ? anchor.getBoundingClientRect() : { left: pr.left + 10, bottom: pr.top + 4 };
      ectx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 214))}px`;
      ectx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top - 2, pr.height - ectx.offsetHeight - 2))}px`;
    };
    function edraw() {
      const row = (k, d) => {
        const n = E[k], isOpen = open.has(k);
        return [h('div', { class: 'ad-node' + (k === ecur ? ' sel' : ''), style: `padding-left:${2 + d * 9}px`, oncontextmenu: (e) => { e.preventDefault(); epick(k, true); } },
          h('span', { class: 'tw', onclick: (e) => { e.stopPropagation(); if (!n.kids.length) return; isOpen ? open.delete(k) : open.add(k); edraw(); } }, n.kids.length ? (isOpen ? '⌄' : '›') : ''),
          h('span', { class: 'ad-lbl', onclick: () => epick(k) }, h('span', { html: n.icon }), h('span', {}, n.label))),
        isOpen ? n.kids.map((c) => row(c, d + 1)) : null];
      };
      put(etree, row('top', 0));
      const n = E[ecur];
      if (n.list === 'drives') {
        put(elist, h('div', { class: 'ad-row head gp4' }, h('span', {}, 'Nom'), h('span', {}, 'Ordre'), h('span', {}, 'Action'), h('span', {}, 'Chemin')),
          g.user.drives.map((d, i) => h('div', { class: 'ad-row gp4' + (esel === d ? ' sel' : ''), onclick: (e) => { const again = esel === d; esel = d; edraw(); if (again) itemMenu(d, elist.querySelector('.ad-row.sel')); }, ondblclick: () => driveDialog(d) },
            h('span', { class: 'ad-name' }, h('span', { html: I.drive }), d.letter), h('span', {}, String(i + 1)), h('span', {}, d.action), h('span', {}, d.path))),
          g.user.drives.length ? null : h('div', { class: 'ad-empty' }, 'Aucun élément à afficher dans cet affichage.'));
      } else if (n.list === 'printers') {
        put(elist, h('div', { class: 'ad-row head gp4' }, h('span', {}, 'Nom'), h('span', {}, 'Ordre'), h('span', {}, 'Action'), h('span', {}, 'Chemin')),
          g.user.printers.map((p, i) => h('div', { class: 'ad-row gp4' + (esel === p ? ' sel' : ''), onclick: (e) => { const again = esel === p; esel = p; edraw(); if (again) itemMenu(p, elist.querySelector('.ad-row.sel')); }, ondblclick: () => printerDialog(p) },
            h('span', { class: 'ad-name' }, h('span', { html: I.printer }), p.path.split('\\').pop()), h('span', {}, String(i + 1)), h('span', {}, p.action), h('span', {}, p.path))),
          g.user.printers.length ? null : h('div', { class: 'ad-empty' }, 'Aucun élément à afficher dans cet affichage.'));
      } else {
        put(elist, h('div', { class: 'ad-row head c1' }, h('span', {}, 'Nom')),
          n.kids.map((k) => h('div', { class: 'ad-row c1', ondblclick: () => { open.add(ecur); epick(k); } }, h('span', { class: 'ad-name' }, h('span', { html: E[k].icon }), E[k].label))),
          n.kids.length ? null : h('div', { class: 'ad-empty' }, 'Rien à régler ici pour cette mission.'));
      }
    }
    function epick(k, force) {
      const again = ecur === k;
      ecur = k; esel = null; open.add(k);
      edraw();
      S.emit('gpe-select', { id: k, gpo: g });
      if (again || force) emenu(k, etree.querySelector('.ad-node.sel .ad-lbl'));
    }
    const eit = (label, run, o = {}) => ({ label, run: run || unused(label), ...o });
    function emenu(k, anchor) {
      const items = k === 'drives' ? [{ label: 'Nouveau', sub: [eit('Lecteur mappé', () => driveDialog())] }, { label: 'Toutes les tâches', sub: [eit('Imprimer')] }, '-', eit('Affichage'), eit('Actualiser', () => edraw()), eit('Exporter la liste…'), '-', eit('Aide')]
        : k === 'printers' ? [{ label: 'Nouveau', sub: [eit('Imprimante partagée', () => printerDialog()), eit('Imprimante TCP/IP'), eit('Imprimante locale')] }, { label: 'Toutes les tâches', sub: [eit('Imprimer')] }, '-', eit('Affichage'), eit('Actualiser', () => edraw()), '-', eit('Aide')]
          : [eit('Affichage'), eit('Exporter la liste…'), '-', eit('Aide')];
      showMenu(ectx, epanes, items, anchor, eplace);
    }
    function itemMenu(item, anchor) {
      const isDrive = g.user.drives.includes(item);
      showMenu(ectx, epanes, [eit('Propriétés', () => (isDrive ? driveDialog(item) : printerDialog(item)), { bold: true }), eit('Copier'), eit('Supprimer', () => {
        if (isDrive) g.user.drives = g.user.drives.filter((x) => x !== item); else g.user.printers = g.user.printers.filter((x) => x !== item);
        esel = null; edraw(); S.emit(isDrive ? 'gp-drive-deleted' : 'gp-printer-deleted', { gpo: g });
      }), eit('Renommer'), '-', eit('Aide')], anchor, eplace);
    }

    // Propriétés d'un lecteur mappé
    function driveDialog(d) {
      S.emit('gpe-new-drive', { gpo: g, edit: !!d });
      const actions = ['Créer', 'Remplacer', 'Mettre à jour', 'Supprimer'];
      const action = h('select', { class: 'win-in' }, actions.map((a) => h('option', { selected: a === (d?.action || 'Mettre à jour') }, a)));
      const path = input(d?.path || ''), label = input(d?.label || '');
      const recon = h('input', { type: 'checkbox', checked: !!d?.reconnect });
      const letters = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => `${l}:`);
      const letter = h('select', { class: 'win-in short' }, h('option', { value: '' }, ''), letters.map((l) => h('option', { selected: l === d?.letter }, l)));
      const uid2 = Math.random().toString(36).slice(2, 6);
      const useL = h('input', { type: 'radio', name: 'dl' + uid2, checked: true }), firstL = h('input', { type: 'radio', name: 'dl' + uid2 });
      let tab = 'Général';
      const body = h('div');
      const tabsEl = h('div', { class: 'tabs' });
      const general = h('div', {},
        h('div', { class: 'ad-wizhead' }, h('span', { html: I.drive.replace('width="16" height="16"', 'width="28" height="28"') }), h('label', { class: 'ad-f grow' }, h('span', {}, 'Action :'), action)),
        h('hr'),
        h('label', { class: 'ad-f' }, h('span', {}, 'Emplacement :'), h('div', { class: 'ad-inline' }, path, btn('…', () => S.coach('Le bouton « … » parcourt le réseau. Ici, tape directement le chemin.')))),
        h('label', { class: 'wcheck' }, recon, ' Reconnecter :'),
        h('label', { class: 'ad-f' }, h('span', {}, 'Nommer en tant que :'), label),
        h('fieldset', {}, h('legend', {}, 'Lettre de lecteur'), h('label', { class: 'wradio' }, useL, ' Utiliser : ', letter), h('label', { class: 'wradio' }, firstL, ' Utiliser la première disponible, à partir de :')),
        h('fieldset', {}, h('legend', {}, 'Se connecter en tant que (facultatif)'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’utilisateur :'), input('', { disabled: true })), h('label', { class: 'ad-f' }, h('span', {}, 'Mot de passe :'), input('', { disabled: true, type: 'password' }))),
        h('fieldset', {}, h('legend', {}, 'Masquer/Afficher ce lecteur'), h('label', { class: 'wradio' }, h('input', { type: 'radio', checked: true }), ' Aucune modification'), h('label', { class: 'wradio' }, h('input', { type: 'radio' }), ' Masquer ce lecteur'), h('label', { class: 'wradio' }, h('input', { type: 'radio' }), ' Afficher ce lecteur')));
      const commun = h('div', {}, h('p', {}, 'Options communes à tous les éléments'), ['Arrêter le traitement des éléments de cette extension si une erreur se produit', 'Exécuter dans le contexte de sécurité de l’utilisateur connecté', 'Supprimer l’élément lorsqu’il n’est plus appliqué', 'Appliquer une fois et ne pas réappliquer', 'Ciblage au niveau de l’élément'].map((t) => h('label', { class: 'wcheck off' }, h('input', { type: 'checkbox', disabled: true }), ' ', t)));
      function draw() { put(tabsEl, ['Général', 'Commun'].map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; draw(); } }, t))); put(body, tab === 'Général' ? general : commun); }
      draw();
      async function ok() {
        const p = path.value.trim();
        if (!p) return msgBox(desk, { title: 'Nouvelles propriétés de Lecteur', icon: 'err', text: 'Vous devez spécifier un emplacement.' });
        if (!firstL.checked && !letter.value) return msgBox(desk, { title: 'Nouvelles propriétés de Lecteur', icon: 'err', text: 'Vous devez sélectionner une lettre de lecteur.' });
        const val = { action: action.value, path: p, label: label.value.trim(), reconnect: recon.checked, letter: firstL.checked ? '(première disponible)' : letter.value };
        if (d) Object.assign(d, val); else g.user.drives.push(val);
        close(); edraw();
        S.emit('gp-drive-saved', { gpo: g, drive: d || val });
      }
      const close = desk.openDialog(winFrame({
        title: d ? `Propriétés de ${d.letter}` : 'Nouvelles propriétés de Lecteur', dialog: true, onClose: () => close(),
        body: h('div', { class: 'win-body dlg-body' }, tabsEl, body, h('div', { class: 'brow end' }, btn('OK', ok, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', null, { disabled: true }), btn('Aide', unused('Aide')))),
      }));
    }

    // Propriétés d'une imprimante partagée (préférence)
    function printerDialog(p) {
      S.emit('gpe-new-printer', { gpo: g, edit: !!p });
      const actions = ['Créer', 'Remplacer', 'Mettre à jour', 'Supprimer'];
      const action = h('select', { class: 'win-in' }, actions.map((a) => h('option', { selected: a === (p?.action || 'Mettre à jour') }, a)));
      const path = input(p?.path || ''), def = h('input', { type: 'checkbox', checked: !!p?.default });
      async function ok() {
        const v = path.value.trim();
        if (!v) return msgBox(desk, { title: 'Nouvelles propriétés de Imprimante partagée', icon: 'err', text: 'Vous devez spécifier un chemin d’accès partagé.' });
        const val = { action: action.value, path: v, default: def.checked };
        if (p) Object.assign(p, val); else g.user.printers.push(val);
        close(); edraw();
        S.emit('gp-printer-saved', { gpo: g, printer: p || val });
      }
      const close = desk.openDialog(winFrame({
        title: p ? 'Propriétés de l’imprimante' : 'Nouvelles propriétés de Imprimante partagée', dialog: true, onClose: () => close(),
        body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Général'), h('span', {}, 'Commun')),
          h('div', { class: 'ad-wizhead' }, h('span', { html: I.printer.replace('width="16" height="16"', 'width="28" height="28"') }), h('label', { class: 'ad-f grow' }, h('span', {}, 'Action :'), action)), h('hr'),
          h('label', { class: 'ad-f' }, h('span', {}, 'Chemin d’accès partagé :'), h('div', { class: 'ad-inline' }, path, btn('…', () => S.coach('Tape directement le chemin, par exemple \\\\SRV-PRINT\\NomImprimante.')))),
          h('label', { class: 'wcheck' }, def, ' Définir cette imprimante comme imprimante par défaut'),
          h('label', { class: 'wcheck off' }, h('input', { type: 'checkbox', disabled: true }), ' Définir comme imprimante par défaut uniquement si aucune imprimante locale n’est présente'),
          h('div', { class: 'brow end' }, btn('OK', ok, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', null, { disabled: true }))),
      }));
    }

    edraw();
    const close = desk.openDialog(winFrame({
      title: 'Éditeur de gestion des stratégies de groupe', icon: I.pol, cls: 'ad-win gpe', onClose: () => { close(); S.emit('gp-edit-close', { gpo: g }); render(); },
      body: h('div', { class: 'win-body' }, h('div', { class: 'ad-menubar' }, ['Fichier', 'Action', 'Affichage', '?'].map((t) => h('span', { onclick: t === 'Action' ? (e) => { e.stopPropagation(); emenu(ecur, null); } : unused(t) }, t))),
        h('p', { class: 'ad-tip' }, 'Touche un dossier pour l’ouvrir, puis touche-le encore pour son menu. Ferme avec ✕ quand tu as fini.'), epanes),
    }));
  }

  function render() { drawTree(); drawRight(); ctx.hidden = true; }

  const win = winFrame({
    title: 'Gestion de stratégie de groupe', icon: I.gpmc, cls: 'ad-win',
    body: h('div', { class: 'win-body' },
      h('div', { class: 'ad-menubar' }, h('span', { onclick: unused('Fichier') }, 'Fichier'), h('span', { onclick: (e) => { e.stopPropagation(); menu(node(cur), null); } }, 'Action'), h('span', { onclick: unused('Affichage') }, 'Affichage'), h('span', { onclick: unused('Fenêtre') }, 'Fenêtre'), h('span', { onclick: unused('?') }, '?')),
      h('p', { class: 'ad-tip' }, 'Sur un vrai serveur, on fait un clic droit. Ici : touche un élément pour le choisir, puis touche-le encore pour ouvrir son menu.'),
      panes),
  });
  render();
  const app = { id: 'gpmc', title: 'Gestion de stratégie de groupe', short: 'Gestion de stratégie de groupe', icon: I.gpmc, el: win, menu: 'Outils d’administration Windows', search: ['stratégie', 'strategie', 'groupe', 'gpo', 'gpmc'] };
  const desk = deskOpts ? shell({ S, apps: [app, ...more], run: { 'gpmc.msc': 'gpmc' }, server: true, start: 'srvmgr', ...deskOpts }) : desktop([app]);
  return { el: desk.el, desk, gpos, render };
}

// Ce qu'un utilisateur reçoit : les GPO liées (et activées) à son OU ou au-dessus, du domaine vers l'OU.
export function appliedGpos(dir, gpos, userOu) {
  const chain = [];
  for (let n = dir.nodes.find((x) => x.id === userOu); n; n = dir.nodes.find((x) => x.id === n.parent)) chain.unshift(n.id);
  return chain.flatMap((ou) => gpos.filter((g) => g.links.some((l) => l.ou === ou && l.enabled)));
}
export const GPO_DEFAULTS = (dir) => [
  { id: 'ddp', name: 'Default Domain Policy', links: [{ ou: dir.nodes.find((n) => n.kind === 'domain').id, enabled: true }], user: { drives: [], printers: [] }, computer: {} },
  { id: 'ddcp', name: 'Default Domain Controllers Policy', links: [{ ou: 'dcs', enabled: true }], user: { drives: [], printers: [] }, computer: {} },
];
