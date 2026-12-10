// Simulateur « Utilisateurs et ordinateurs Active Directory » (console MMC de Windows Server, en français).
// Arbre à gauche, contenu à droite, menu contextuel, assistants « Nouvel objet », propriétés, mot de passe, groupes.
import { h } from '../ui.js';
import { winFrame, desktop, btn, msgBox } from './win.js';
import { shell } from './shell.js';

const I = {
  root: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="10" rx="1" fill="#6d7f8f"/><rect x="2.5" y="4.5" width="11" height="7" fill="#dfe8ef"/><circle cx="5" cy="8" r="1.6" fill="#2d7dd2"/><path d="M8 7h4M8 9h3" stroke="#2d7dd2"/></svg>',
  domain: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="6" y="1" width="4" height="4" fill="#2d7dd2"/><rect x="1" y="11" width="4" height="4" fill="#2d7dd2"/><rect x="11" y="11" width="4" height="4" fill="#2d7dd2"/><path d="M8 5v3M3 11V8h10v3" stroke="#555" fill="none"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f7d774"/></svg>',
  ou: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f7d774"/><rect x="6" y="7.5" width="6" height="5" fill="#fff" stroke="#8a6d1f" stroke-width=".6"/><path d="M7 9h4M7 11h3" stroke="#8a6d1f" stroke-width=".7"/></svg>',
  user: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/></svg>',
  userOff: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/><circle cx="12" cy="12" r="3.5" fill="#222"/><path d="M12 10v4M10.4 12.4L12 14l1.6-1.6" stroke="#fff" fill="none"/></svg>',
  group: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="5.5" cy="5" r="2.4" fill="#e6b98f"/><path d="M1 14c0-3.4 2-5 4.5-5S10 10.6 10 14z" fill="#3a9a5b"/><circle cx="10.8" cy="6" r="2.4" fill="#e6b98f"/><path d="M6.3 15c0-3.4 2-5 4.5-5s4.5 1.6 4.5 5z" fill="#2d7dd2"/></svg>',
  computer: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="9" rx="1" fill="#555"/><rect x="2" y="3" width="12" height="7" fill="#9cd0ff"/><rect x="5" y="12" width="6" height="2" fill="#777"/></svg>',
  newUser: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="6" cy="5" r="2.6" fill="#e6b98f"/><path d="M1 15c0-3.6 2.3-5.4 5-5.4s5 1.8 5 5.4z" fill="#2d7dd2"/><path d="M13 1v6M10 4h6" stroke="#d4a017" stroke-width="1.6"/></svg>',
  newGroup: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4.5" cy="6" r="2" fill="#e6b98f"/><path d="M1 15c0-3 1.6-4.4 3.5-4.4S8 12 8 15z" fill="#3a9a5b"/><circle cx="8.5" cy="7" r="2" fill="#e6b98f"/><path d="M5 15.5c0-3 1.6-4.4 3.5-4.4S12 12.5 12 15.5z" fill="#2d7dd2"/><path d="M13 1v6M10 4h6" stroke="#d4a017" stroke-width="1.6"/></svg>',
  newOu: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 5h4l1.2 1.2H12V15H1z" fill="#e8b84a"/><path d="M1 8h11v7H1z" fill="#f7d774"/><path d="M13 1v6M10 4h6" stroke="#d4a017" stroke-width="1.6"/></svg>',
  addGroup: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="5.5" cy="5" r="2.4" fill="#e6b98f"/><path d="M1 14c0-3.4 2-5 4.5-5S10 10.6 10 14z" fill="#3a9a5b"/><path d="M10 9h5M12.5 6.5L15 9l-2.5 2.5" stroke="#1c5fb8" stroke-width="1.4" fill="none"/></svg>',
  props: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="1" width="12" height="14" fill="#fff" stroke="#777"/><path d="M4 4h8M4 7h8M4 10h5" stroke="#2d7dd2"/></svg>',
  refresh: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.5-3.6" stroke="#2a8a3a" stroke-width="1.6" fill="none"/><path d="M12 1v4H8" stroke="#2a8a3a" stroke-width="1.6" fill="none"/></svg>',
  filter: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 2h14l-5.5 6v6l-3-1.5V8z" fill="#4a6fa5"/></svg>',
  find: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4" stroke="#555" stroke-width="1.6" fill="#dff0ff"/><path d="M9.5 9.5L15 15" stroke="#555" stroke-width="2"/></svg>',
};

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const big = (svg, s) => svg.replace('width="16" height="16"', `width="${s}" height="${s}"`);
const TYPE = { domain: 'Domaine', container: 'Conteneur', builtin: 'builtinDomain', ou: 'Unité d’organisation', user: 'Utilisateur', group: 'Groupe de sécurité', computer: 'Ordinateur' };
const CONTAINERS = ['domain', 'container', 'builtin', 'ou'];
const TITLE = 'Services de domaine Active Directory';

// Exigences de mot de passe du domaine (par défaut) : 7 caractères, et 3 sortes de caractères sur 4.
export function passwordOk(pwd, u = {}) {
  if (!pwd || pwd.length < 7) return false;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((r) => r.test(pwd)).length;
  if (kinds < 3) return false;
  const low = pwd.toLowerCase();
  return ![u.login, u.first, u.last].some((t) => t && t.length >= 3 && low.includes(t.toLowerCase()));
}

/*
 model = {
   domain: 'entreprise.local', nb: 'ENTREPRISE', dc: 'SRV-DC01',
   nodes: [{ id, kind, name, parent, desc,
             // utilisateur : first, last, login, locked, disabled, mustChange, memberOf: [id de groupe], office, mail
             // groupe : scope ('Globale' | 'Domaine local' | 'Universelle'), gtype ('Sécurité' | 'Distribution') }]
 }
*/
export function aduc({ S, model, open = [], select, desk: deskOpts = null }) {
  const N = (id) => model.nodes.find((n) => n.id === id);
  const kids = (id) => model.nodes.filter((n) => n.parent === id);
  const dom = model.nodes.find((n) => n.kind === 'domain');
  const path = (id) => { const p = []; for (let n = N(id); n; n = N(n.parent)) p.unshift(n.kind === 'domain' ? model.domain : n.name); return p.join('/'); };
  const icon = (n) => (n.kind === 'user' ? (n.disabled ? I.userOff : I.user) : n.kind === 'ou' ? I.ou : n.kind === 'domain' ? I.domain : n.kind === 'group' ? I.group : n.kind === 'computer' ? I.computer : I.folder);
  const typeOf = (n) => (n.kind === 'group' ? `${n.gtype === 'Distribution' ? 'Groupe de distribution' : 'Groupe de sécurité'} - ${n.scope || 'Globale'}` : TYPE[n.kind]);
  const isCont = (n) => CONTAINERS.includes(n.kind);
  let uid = 0;
  const newId = (p) => `${p}${Date.now().toString(36)}${uid++}`;

  let cur = select || dom.id, sel = null, focus = 'tree';
  const expanded = new Set([dom.id, ...open]);

  // ---------- Arbre ----------
  const tree = h('div', { class: 'ad-tree' });
  function drawTree() {
    const row = (n, depth) => {
      const subs = kids(n.id).filter(isCont).sort(byName);
      const isOpen = expanded.has(n.id);
      const line = h('div', {
        class: 'ad-node' + (n.id === cur ? (focus === 'tree' ? ' sel' : ' sel dim') : ''), style: `padding-left:${2 + depth * 9}px`,
        oncontextmenu: (e) => { e.preventDefault(); pickTree(n, e.currentTarget, true); },
      },
      h('span', { class: 'tw', onclick: (e) => { e.stopPropagation(); if (!subs.length) return; isOpen ? expanded.delete(n.id) : expanded.add(n.id); drawTree(); } }, subs.length ? (isOpen ? '⌄' : '›') : ''),
      h('span', { class: 'ad-lbl', onclick: (e) => pickTree(n, e.currentTarget.parentNode) }, h('span', { html: icon(n) }), h('span', {}, n.kind === 'domain' ? model.domain : n.name)));
      return [line, isOpen ? subs.map((c) => row(c, depth + 1)) : null];
    };
    put(tree, 
      h('div', { class: 'ad-node root', style: 'padding-left:4px' }, h('span', { class: 'tw' }, '⌄'), h('span', { class: 'ad-lbl' }, h('span', { html: I.root }), h('span', {}, `Utilisateurs et ordinateurs Active Directory [${model.dc}.${model.domain}]`))),
      h('div', { class: 'ad-node', style: 'padding-left:16px' }, h('span', { class: 'tw' }, '›'), h('span', { class: 'ad-lbl', onclick: () => S.coach('« Requêtes enregistrées » sert à garder des recherches. Pas besoin ici.') }, h('span', { html: I.folder }), h('span', {}, 'Requêtes enregistrées'))),
      row(dom, 1));
  }
  function pickTree(n, anchor, forceMenu) {
    const again = cur === n.id && focus === 'tree';
    cur = n.id; focus = 'tree'; sel = null;
    expanded.add(n.id);
    for (let p = N(n.parent); p; p = N(p.parent)) expanded.add(p.id);
    render();
    S.emit('ad-select', { id: n.id, kind: n.kind, pane: 'tree' });
    if (again || forceMenu) menu(n, tree.querySelector('.ad-node.sel .ad-lbl') || anchor);
  }

  // ---------- Liste ----------
  const list = h('div', { class: 'ad-list' });
  const status = h('div', { class: 'ad-status' });
  const byName = (a, b) => a.name.localeCompare(b.name, 'fr');
  function drawList() {
    const items = kids(cur).sort(byName);
    put(list, 
      h('div', { class: 'ad-row head' }, h('span', {}, 'Nom'), h('span', {}, 'Type'), h('span', { class: 'ad-desc' }, 'Description')),
      ...items.map((n) => h('div', {
        class: 'ad-row' + (n.id === sel ? (focus === 'list' ? ' sel' : ' sel dim') : ''),
        onclick: (e) => pickList(n, e.currentTarget),
        ondblclick: () => openItem(n),
        oncontextmenu: (e) => { e.preventDefault(); pickList(n, e.currentTarget, true); },
      }, h('span', { class: 'ad-name' }, h('span', { html: icon(n) }), h('span', {}, n.name)), h('span', {}, typeOf(n)), h('span', { class: 'ad-desc' }, n.desc || ''))),
      items.length ? null : h('div', { class: 'ad-empty' }, 'Il n’y a aucun élément à afficher dans cet affichage.'));
    status.textContent = `${items.length} objet(s)`;
  }
  function pickList(n, anchor, forceMenu) {
    const again = sel === n.id && focus === 'list';
    sel = n.id; focus = 'list';
    render();
    S.emit('ad-select', { id: n.id, kind: n.kind, pane: 'list' });
    if (again || forceMenu) menu(n, list.querySelector('.ad-row.sel') || anchor);
  }
  function openItem(n) {
    if (isCont(n)) { cur = n.id; sel = null; focus = 'tree'; expanded.add(n.id); render(); S.emit('ad-select', { id: n.id, kind: n.kind, pane: 'tree' }); return; }
    props(n);
  }

  // ---------- Menu contextuel (clic droit) ----------
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const panes = h('div', { class: 'ad-panes', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.ad-row.sel') && !e.target.closest('.ad-node.sel')) ctx.hidden = true; } }, tree, list, ctx);
  function place(anchor) {
    const pr = panes.getBoundingClientRect(), ar = anchor ? anchor.getBoundingClientRect() : { left: pr.left + 10, bottom: pr.top + 4 };
    ctx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top - 2, pr.height - ctx.offsetHeight - 2))}px`;
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 214))}px`;
  }
  function showMenu(items, anchor) {
    put(ctx, ...items.map((it) => (it === '-' ? h('hr') : h('button', {
      class: it.bold ? 'bold' : '', disabled: it.off,
      onclick: (e) => { e.stopPropagation(); if (it.sub) return showMenu([{ label: `◂ ${it.label}`, run: () => showMenu(items, anchor) }, '-', ...it.sub], anchor); ctx.hidden = true; it.run?.(); },
    }, it.label + (it.sub ? '  ▸' : '')))));
    ctx.hidden = false;
    place(anchor);
  }
  const unused = (label) => () => { S.emit('ad-unused', { label }); S.coach(`« ${label.replace('…', '')} » ne sert pas pour cette mission.`); };
  function menu(n, anchor) {
    S.emit('ad-menu', { id: n.id, kind: n.kind });
    const it = (label, run, o = {}) => ({ label, run: run || unused(label), ...o });
    const canOu = n.kind === 'domain' || n.kind === 'ou';
    const newSub = [it('Ordinateur'), it('Contact'), it('Groupe', () => newGroup(n)), it('InetOrgPerson'), it('msImaging-PSPs'), it('Alias de file d’attente MSMQ'),
      canOu ? it('Unité d’organisation', () => newOu(n)) : null, it('Imprimante'), it('Utilisateur', () => newUser(n)), it('Dossier partagé')].filter(Boolean);
    let items;
    if (isCont(n)) {
      items = [it('Délégation de contrôle…', n.kind === 'ou' ? () => delegate(n) : null), it('Rechercher…', () => find(n)), n.kind === 'builtin' ? null : { label: 'Nouveau', sub: newSub }, { label: 'Toutes les tâches', sub: [it('Rechercher…', () => find(n))] }, '-',
        it('Afficher', null, { off: true }), it('Actualiser', () => render()), it('Exporter la liste…'), '-',
        n.kind === 'ou' ? it('Couper') : null, n.kind === 'ou' ? it('Supprimer', () => del(n)) : null, n.kind === 'ou' ? it('Renommer') : null,
        it('Propriétés', () => S.coach('Les propriétés d’un dossier ne servent pas ici.'), { bold: false }), '-', it('Aide')].filter(Boolean);
    } else if (n.kind === 'user') {
      items = [it('Copier…', () => newUser(null, n)), it('Ajouter à un groupe…', () => pickGroups(n)), it(n.disabled ? 'Activer le compte' : 'Désactiver le compte', () => toggle(n)),
        it('Réinitialiser le mot de passe…', () => resetPwd(n)), it('Déplacer…', () => move(n)), it('Ouvrir la page d’accueil', null, { off: true }), it('Envoyer un message'), '-',
        { label: 'Toutes les tâches', sub: [it('Déplacer…', () => move(n))] }, '-', it('Couper'), it('Supprimer', () => del(n)), it('Renommer'), '-', it('Propriétés', () => props(n), { bold: true }), '-', it('Aide')];
    } else {
      items = [it('Ajouter à un groupe…', () => pickGroups(n)), it('Déplacer…', () => move(n)), it('Envoyer un message'), '-',
        it('Couper'), it('Supprimer', () => del(n)), it('Renommer'), '-', it('Propriétés', () => props(n), { bold: true }), '-', it('Aide')];
    }
    showMenu(items, anchor);
  }
  const target = () => (focus === 'list' && sel ? N(sel) : N(cur));

  // ---------- Assistant « Nouvel objet - Utilisateur » ----------
  const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
  const field = (label, el) => h('label', { class: 'ad-f' }, h('span', {}, label), el);
  const check = (label, checked, o = {}) => { const box = h('input', { type: 'checkbox', checked, ...o }); return { el: h('label', { class: 'wcheck' }, box, ' ', label), box }; };
  const wizHead = (iconSvg, where) => h('div', { class: 'ad-wizhead' }, h('span', { html: big(iconSvg, 28) }), h('span', {}, 'Créer dans : ', where));

  function canCreateIn(n) { return n && isCont(n) && n.kind !== 'builtin'; }
  function newUser(parentNode, tpl = null) {
    const p = tpl ? N(tpl.parent) : parentNode && canCreateIn(parentNode) ? parentNode : null;
    if (!p) return S.coach('On ne peut créer un utilisateur que dans un dossier ou une unité d’organisation (le dossier jaune).');
    S.emit(tpl ? 'ad-copy-open' : 'ad-new-user-open', { parent: p.id, tpl });
    const first = input(), init = input('', { maxlength: 6, class: 'win-in short' }), last = input(), full = input(), login = input(), pre = input();
    let fullTouched = false, preTouched = false;
    const autoFull = () => { if (!fullTouched) full.value = [first.value.trim(), init.value.trim() ? init.value.trim() + '.' : '', last.value.trim()].filter(Boolean).join(' '); upd(); };
    first.addEventListener('input', autoFull); init.addEventListener('input', autoFull); last.addEventListener('input', autoFull);
    full.addEventListener('input', () => { fullTouched = true; upd(); });
    login.addEventListener('input', () => { if (!preTouched) pre.value = login.value.trim().slice(0, 20); upd(); });
    pre.addEventListener('input', () => { preTouched = true; upd(); });
    const pw1 = input('', { type: 'password' }), pw2 = input('', { type: 'password' });
    const must = check('L’utilisateur doit changer le mot de passe à la prochaine ouverture de session', tpl ? !!tpl.mustChange : true);
    const cant = check('L’utilisateur ne peut pas changer de mot de passe', !!tpl?.cantChange);
    const never = check('Le mot de passe n’expire jamais', !!tpl?.neverExpires);
    const off = check('Le compte est désactivé', !!tpl?.disabled);
    let page = 0;
    const next = btn('Suivant >', () => go(page + 1), { primary: true });
    const prev = btn('< Précédent', () => go(page - 1));
    const body = h('div');
    function upd() { if (page === 0) next.disabled = !full.value.trim() || !login.value.trim(); }
    const pages = [
      () => [
        h('div', { class: 'ad-grid2' }, field('Prénom :', first), field('Initiales :', init)),
        field('Nom :', last), field('Nom complet :', full),
        field('Nom d’ouverture de session de l’utilisateur :', h('div', { class: 'ad-inline' }, login, h('select', { class: 'win-in' }, h('option', {}, '@' + model.domain)))),
        field('Nom d’ouverture de session de l’utilisateur (antérieur à Windows 2000) :', h('div', { class: 'ad-inline' }, h('span', { class: 'win-in ro' }, model.nb + '\\'), pre)),
      ],
      () => [field('Mot de passe :', pw1), field('Confirmer le mot de passe :', pw2), must.el, cant.el, never.el, off.el],
      () => [h('p', {}, 'Lorsque vous cliquerez sur Terminer, l’objet suivant sera créé :'),
        h('div', { class: 'ad-summary' }, [`Nom complet : ${full.value.trim()}`, '', `Nom d’ouverture de session de l’utilisateur : ${login.value.trim()}@${model.domain}`, '',
          must.box.checked ? 'L’utilisateur doit changer le mot de passe à la prochaine ouverture de session.' : null,
          never.box.checked ? 'Le mot de passe n’expire jamais.' : null, off.box.checked ? 'Le compte est désactivé.' : null].filter((x) => x != null).map((l) => h('div', {}, l || ' ')))],
    ];
    async function go(to) {
      if (to > page && page === 0) {
        const lg = login.value.trim().toLowerCase();
        if (/[\s"/\\[\]:;|=,+*?<>]/.test(lg)) return msgBox(desk, { title: TITLE, icon: 'err', text: 'Le nom d’ouverture de session contient des caractères non valides. Évitez les espaces et les signes comme / \\ [ ] : ; | = , + * ? < > "' });
        if (model.nodes.some((n) => n.kind === 'user' && n.login.toLowerCase() === lg)) {
          S.emit('ad-login-taken', { login: lg });
          return msgBox(desk, { title: TITLE, icon: 'err', text: `Le nom d’ouverture de session « ${login.value.trim()} » que vous avez choisi est déjà utilisé dans cette entreprise. Choisissez un autre nom d’ouverture de session, puis réessayez.` });
        }
      }
      if (to > page && page === 1) {
        if (pw1.value !== pw2.value) return msgBox(desk, { title: TITLE, icon: 'err', text: 'Les mots de passe que vous avez tapés ne correspondent pas. Tapez le mot de passe dans les deux zones de texte.' });
        if (must.box.checked && cant.box.checked) return msgBox(desk, { title: TITLE, icon: 'warn', text: 'Vous avez sélectionné « L’utilisateur doit changer le mot de passe à la prochaine ouverture de session ». Notez que l’utilisateur ne pourra pas le faire si vous sélectionnez aussi « L’utilisateur ne peut pas changer de mot de passe ».' });
      }
      if (to === 3) return finish();
      page = to;
      put(body, ...pages[page]());
      prev.disabled = page === 0;
      next.textContent = page === 2 ? 'Terminer' : 'Suivant >';
      next.disabled = false; upd();
      S.emit('ad-wizard-page', { page });
    }
    async function finish() {
      const u = { first: first.value.trim(), last: last.value.trim(), login: login.value.trim() };
      if (!passwordOk(pw1.value, u)) {
        S.emit('ad-pwd-weak', { where: 'new' });
        await msgBox(desk, { title: TITLE, icon: 'err', text: `Impossible de définir le mot de passe de ${full.value.trim()}, car : le mot de passe ne respecte pas les exigences de longueur, de complexité ou d’historique du domaine.` });
        return go(1);
      }
      const n = { id: newId('u'), kind: 'user', parent: p.id, name: full.value.trim(), first: u.first, last: u.last, initials: init.value.trim(), login: u.login, pre: pre.value.trim(),
        desc: '', mustChange: must.box.checked, cantChange: cant.box.checked, neverExpires: never.box.checked, disabled: off.box.checked, locked: false, memberOf: [], password: pw1.value };
      model.nodes.push(n);
      close();
      cur = p.id; sel = n.id; focus = 'list'; render();
      if (tpl) Object.assign(n, { memberOf: [...(tpl.memberOf || [])], dept: tpl.dept, company: tpl.company, manager: tpl.manager, office: tpl.office });
      S.emit('ad-user-created', { user: n, from: tpl });
    }
    const close = desk.openDialog(winFrame({
      title: tpl ? 'Copier l’objet - Utilisateur' : 'Nouvel objet - Utilisateur', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body ad-wiz' }, wizHead(I.newUser, path(p.id)), h('hr'), body, h('hr'),
        h('div', { class: 'brow end' }, prev, next, btn('Annuler', () => close()))),
    }));
    go(0);
  }

  // ---------- Nouvelle unité d'organisation / nouveau groupe ----------
  function newOu(p) {
    S.emit('ad-new-ou-open', { parent: p.id });
    const name = input(), prot = check('Protéger le conteneur contre une suppression accidentelle', true);
    const close = desk.openDialog(winFrame({
      title: 'Nouvel objet - Unité d’organisation', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body ad-wiz' }, wizHead(I.newOu, path(p.id)), h('hr'), field('Nom :', name), prot.el, h('hr'),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const nm = name.value.trim();
          if (!nm) return;
          if (kids(p.id).some((x) => x.name.toLowerCase() === nm.toLowerCase())) return msgBox(desk, { title: TITLE, icon: 'err', text: `Impossible de créer l’objet « ${nm} », car : un objet portant ce nom existe déjà.` });
          const n = { id: newId('ou'), kind: 'ou', parent: p.id, name: nm, desc: '', protected: prot.box.checked };
          model.nodes.push(n); close();
          expanded.add(p.id); cur = n.id; sel = null; focus = 'tree'; render();
          S.emit('ad-ou-created', { ou: n });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
    name.focus();
  }
  function newGroup(p) {
    if (!canCreateIn(p)) return;
    S.emit('ad-new-group-open', { parent: p.id });
    const name = input(), pre = input();
    let preTouched = false;
    name.addEventListener('input', () => { if (!preTouched) pre.value = name.value; });
    pre.addEventListener('input', () => { preTouched = true; });
    const radios = (nm, opts, def) => h('fieldset', {}, h('legend', {}, nm), opts.map((o) => h('label', { class: 'wradio' }, h('input', { type: 'radio', name: nm + uid, value: o, checked: o === def }), ' ', o)));
    const scope = radios('Étendue du groupe', ['Domaine local', 'Globale', 'Universelle'], 'Globale');
    const type = radios('Type de groupe', ['Sécurité', 'Distribution'], 'Sécurité');
    const close = desk.openDialog(winFrame({
      title: 'Nouvel objet - Groupe', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body ad-wiz' }, wizHead(I.newGroup, path(p.id)), h('hr'), field('Nom du groupe :', name), field('Nom de groupe (antérieur à Windows 2000) :', pre),
        h('div', { class: 'ad-grid2' }, scope, type), h('hr'),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const nm = name.value.trim();
          if (!nm) return;
          if (model.nodes.some((x) => x.kind === 'group' && x.name.toLowerCase() === nm.toLowerCase())) return msgBox(desk, { title: TITLE, icon: 'err', text: `Impossible de créer l’objet « ${nm} », car : le nom est déjà utilisé.` });
          const n = { id: newId('g'), kind: 'group', parent: p.id, name: nm, desc: '', scope: scope.querySelector('input:checked').value, gtype: type.querySelector('input:checked').value };
          model.nodes.push(n); close();
          cur = p.id; sel = n.id; focus = 'list'; render();
          S.emit('ad-group-created', { group: n });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }

  // ---------- Choisir des groupes (« Sélectionnez des groupes ») ----------
  function selectDialog({ kind, onOk }) {
    const what = kind === 'group' ? 'groupes' : 'utilisateurs';
    const ta = h('textarea', { class: 'win-in ad-names', rows: 3, autocapitalize: 'off', spellcheck: 'false' });
    let resolved = [];
    const preview = h('div', { class: 'ad-resolved' });
    async function check() {
      const parts = ta.value.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
      const out = [];
      for (const part of parts) {
        const low = part.toLowerCase().replace(/^.*\\/, '');
        const pool = model.nodes.filter((n) => (kind === 'member' ? n.kind === 'user' || n.kind === 'group' : n.kind === kind));
        const exact = pool.find((n) => n.name.toLowerCase() === low || (n.login || '').toLowerCase() === low);
        const found = exact ? [exact] : pool.filter((n) => n.name.toLowerCase().startsWith(low) || (n.login || '').toLowerCase().startsWith(low));
        if (found.length === 1) { out.push(found[0]); continue; }
        if (!found.length) {
          S.emit('ad-name-notfound', { text: part });
          await msgBox(desk, { title: 'Nom introuvable', icon: 'err', text: `Impossible de trouver un objet nommé « ${part} ». Vérifiez le nom de l’objet sélectionné et réessayez.` });
          return null;
        }
        const choice = await choose(part, found);
        if (!choice) return null;
        out.push(choice);
      }
      resolved = out;
      ta.value = out.map((n) => n.name).join('; ');
      put(preview, ...out.map((n) => h('u', {}, n.name)));
      S.emit('ad-names-checked', { names: out.map((n) => n.name) });
      return out;
    }
    function choose(text, found) {
      return new Promise((resolve) => {
        let pickN = found[0];
        const rows = h('div', { class: 'wlist' }, found.map((n, i) => h('div', { class: 'wrow' + (i ? '' : ' sel'), onclick: (e) => { pickN = n; rows.querySelectorAll('.wrow').forEach((r) => r.classList.remove('sel')); e.currentTarget.classList.add('sel'); } }, h('span', { html: icon(n) }), n.name)));
        const close = desk.openDialog(winFrame({
          title: 'Plusieurs noms trouvés', dialog: true, onClose: () => { close(); resolve(null); },
          body: h('div', { class: 'win-body dlg-body' }, h('p', {}, `Plusieurs objets correspondent au nom « ${text} ». Sélectionnez-en un :`), rows,
            h('div', { class: 'brow end' }, btn('OK', () => { close(); resolve(pickN); }, { primary: true }), btn('Annuler', () => { close(); resolve(null); }))),
        }));
      });
    }
    ta.addEventListener('input', () => { resolved = []; put(preview, ); });
    const close = desk.openDialog(winFrame({
      title: kind === 'group' ? 'Sélectionnez des groupes' : 'Sélectionnez des utilisateurs, des contacts, des ordinateurs…', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        field('Sélectionnez ce type d’objet :', h('div', { class: 'ad-inline' }, h('span', { class: 'win-in ro' }, kind === 'group' ? 'Groupes ou Principaux de sécurité intégrés' : 'Utilisateurs, Groupes ou Principaux de sécurité intégrés'), btn('Types d’objets…', unused('Types d’objets…')))),
        field('À partir de cet emplacement :', h('div', { class: 'ad-inline' }, h('span', { class: 'win-in ro' }, model.domain), btn('Emplacements…', unused('Emplacements…')))),
        field(`Entrez les noms des objets à sélectionner (exemples) :`, ta), preview,
        h('div', { class: 'brow' }, btn('Vérifier les noms', () => check()), btn('Avancé…', unused('Avancé…'))),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          if (!ta.value.trim()) { close(); return; }
          const r = resolved.length ? resolved : await check();
          if (!r) return;
          close(); onOk(r);
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
    S.emit('ad-select-open', { kind: what });
    ta.focus();
  }
  // Imbrication de groupes (règles de Windows : un groupe global ne contient que des comptes et des groupes globaux).
  function nestErr(m, g) {
    if (m.id === g.id) return 'Un groupe ne peut pas être membre de lui-même.';
    if (m.kind !== 'group') return null;
    const sc = g.scope || 'Globale', ms = m.scope || 'Globale';
    if (sc === 'Globale' && ms !== 'Globale') return `Impossible d’ajouter « ${m.name} » à « ${g.name} » : un groupe à étendue Globale ne peut contenir que des comptes et d’autres groupes globaux. (« ${m.name} » est un groupe ${ms === 'Domaine local' ? 'de domaine local' : 'universel'}.)`;
    if (sc === 'Universelle' && ms === 'Domaine local') return `Impossible d’ajouter « ${m.name} » à « ${g.name} » : un groupe universel ne peut pas contenir de groupe de domaine local.`;
    return null;
  }
  // ---------- Assistant Délégation de contrôle ----------
  const DELEG = ['Créer, supprimer et gérer les comptes d’utilisateurs', 'Réinitialiser les mots de passe utilisateur et forcer le changement de mot de passe à la prochaine ouverture de session', 'Lire toutes les informations sur l’utilisateur',
    'Créer, supprimer et gérer des groupes', 'Modifier l’appartenance d’un groupe', 'Gérer les liens de stratégie de groupe', 'Générer un Jeu de stratégie résultant (planification)', 'Générer un Jeu de stratégie résultant (journalisation)',
    'Créer, supprimer et gérer les comptes inetOrgPerson', 'Réinitialiser les mots de passe inetOrgPerson et forcer le changement de mot de passe à la prochaine ouverture de session', 'Lire toutes les informations inetOrgPerson'];
  function delegate(ou) {
    S.emit('ad-deleg-open', { ou });
    let step = 0;
    const who = [], tasks = new Set();
    const body = h('div', { class: 'win-body dlg-body ad-wiz' });
    function draw() {
      const nav = h('div', { class: 'brow end' },
        btn('< Précédent', () => { step--; draw(); }, { disabled: step === 0 }),
        step < 3 ? btn('Suivant >', () => {
          if (step === 1 && !who.length) return msgBox(desk, { title: 'Assistant Délégation de contrôle', icon: 'warn', text: 'Sélectionnez au moins un utilisateur ou un groupe.' });
          if (step === 2 && !tasks.size) return msgBox(desk, { title: 'Assistant Délégation de contrôle', icon: 'warn', text: 'Sélectionnez au moins une tâche à déléguer.' });
          step++; draw(); if (step === 2) S.emit('ad-deleg-who', { ou, who: [...who] });
        }, { primary: true }) : btn('Terminer', () => {
          (ou.delegations ||= []).push({ who: who.map((x) => x.id), tasks: [...tasks] });
          close(); render();
          S.emit('ad-delegated', { ou, who: [...who], tasks: [...tasks] });
        }, { primary: true }),
        btn('Annuler', () => close()));
      let content;
      if (step === 0) content = [h('h3', {}, 'Bienvenue dans l’Assistant Délégation de contrôle'), h('p', {}, 'Cet Assistant vous aide à déléguer le contrôle d’objets Active Directory. Vous pouvez accorder à des utilisateurs l’autorisation de gérer des utilisateurs, des groupes, des ordinateurs, des unités d’organisation et d’autres objets.'), h('p', {}, `Dossier : ${path(ou.id)}`)];
      else if (step === 1) content = [h('b', {}, 'Utilisateurs ou groupes'), h('p', { class: 'small' }, 'Sélectionnez un ou plusieurs utilisateurs ou groupes auxquels vous voulez déléguer le contrôle.'),
        h('div', { class: 'wlist ad-mlist' }, who.length ? who.map((x) => h('div', { class: 'wrow' }, h('span', { html: icon(x) }), ' ', x.name)) : h('div', { class: 'ad-empty' }, 'Utilisateurs et groupes sélectionnés : aucun')),
        h('div', { class: 'brow' }, btn('Ajouter…', () => selectDialog({ kind: 'member', onOk: (xs) => { xs.forEach((x) => { if (!who.includes(x)) who.push(x); }); draw(); } })), btn('Supprimer', () => { who.pop(); draw(); }, { disabled: !who.length }))];
      else if (step === 2) content = [h('b', {}, 'Tâches à déléguer'), h('p', { class: 'small' }, 'Vous pouvez sélectionner les tâches courantes ou personnaliser les vôtres.'),
        h('label', { class: 'wradio' }, h('input', { type: 'radio', checked: true }), ' Déléguer les tâches courantes suivantes :'),
        h('div', { class: 'wlist ad-deleg' }, DELEG.map((t) => h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: tasks.has(t), onchange: (e) => { e.target.checked ? tasks.add(t) : tasks.delete(t); } }), ' ', t))),
        h('label', { class: 'wradio' }, h('input', { type: 'radio', disabled: true }), ' Créer une tâche personnalisée à déléguer')];
      else content = [h('h3', {}, 'Fin de l’Assistant Délégation de contrôle'), h('p', {}, 'Vous avez terminé l’Assistant Délégation de contrôle. Vous avez choisi de donner le contrôle des objets dans :'), h('p', {}, h('b', {}, path(ou.id))),
        h('p', {}, 'Les groupes, utilisateurs ou ordinateurs auxquels vous avez donné le contrôle sont :'), h('ul', {}, who.map((x) => h('li', {}, x.name))),
        h('p', {}, 'Ils ont les autorisations suivantes :'), h('ul', {}, [...tasks].map((t) => h('li', {}, t)))];
      put(body, ...content, h('hr'), nav);
    }
    draw();
    const close = desk.openDialog(winFrame({ title: 'Assistant Délégation de contrôle', dialog: true, onClose: () => close(), body }));
  }
  function addMember(user, group) {
    if (user.memberOf.includes(group.id)) return false;
    user.memberOf.push(group.id);
    S.emit('ad-member-add', { user, group });
    return true;
  }
  function pickGroups(n) {
    selectDialog({ kind: 'group', onOk: async (groups) => {
      groups.forEach((g) => { if (n.memberOf) addMember(n, g); });
      render();
      await msgBox(desk, { title: TITLE, text: 'L’opération Ajouter à un groupe s’est terminée correctement.' });
    } });
  }

  // ---------- Déplacer, supprimer, activer/désactiver ----------
  // ---------- Rechercher… (utilisateurs, contacts et groupes) ----------
  function find(from) {
    S.emit('ad-find-open', { from: from?.id });
    const q = input(''), desc = input('');
    const res = h('div', { class: 'wlist ad-mlist' });
    let sel2 = null, list = [];
    const draw2 = () => put(res, h('div', { class: 'wrow head' }, h('span', {}, 'Nom'), h('span', {}, 'Type'), h('span', { class: 'ad-desc' }, 'Description')),
      list.length ? list.map((x) => h('div', { class: 'wrow' + (sel2 === x ? ' sel' : ''), onclick: () => { if (sel2 === x) return open(x); sel2 = x; draw2(); S.emit('ad-find-select', { obj: x }); }, ondblclick: () => open(x) },
        h('span', {}, h('span', { html: icon(x) }), ' ', x.name), h('span', {}, typeOf(x)), h('span', { class: 'ad-desc' }, x.desc || ''))) : h('div', { class: 'ad-empty' }, 'Aucun résultat.'));
    function open(x) { S.emit('ad-find-open-obj', { obj: x }); props(x); }
    function go() {
      const t = q.value.trim().toLowerCase().replace(/\*/g, ''), d = desc.value.trim().toLowerCase().replace(/\*/g, '');
      list = model.nodes.filter((x) => (x.kind === 'user' || x.kind === 'group') && (!t || [x.name, x.login, x.first, x.last].some((s) => (s || '').toLowerCase().includes(t))) && (!d || (x.desc || '').toLowerCase().includes(d))).sort(byName);
      sel2 = null; draw2();
      S.emit('ad-find', { q: t, desc: d, count: list.length, names: list.map((x) => x.name) });
    }
    draw2();
    const close = desk.openDialog(winFrame({
      title: 'Rechercher Utilisateurs, Contacts et Groupes', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, field('Rechercher :', h('span', { class: 'win-in ro' }, 'Utilisateurs, contacts et groupes')), field('Dans :', h('span', { class: 'win-in ro' }, from && from.kind !== 'domain' ? from.name : model.domain)),
        field('Nom :', q), field('Description :', desc), h('div', { class: 'brow end' }, btn('Rechercher maintenant', go, { primary: true }), btn('Effacer tout', () => { q.value = ''; desc.value = ''; list = []; draw2(); })),
        h('p', {}, 'Résultats de la recherche :'), res, h('div', { class: 'brow end' }, btn('Fermer', () => close()))),
    }));
    q.focus();
  }
  function move(n) {
    let to = null;
    const box = h('div', { class: 'wlist ad-movetree' });
    const draw = () => {
      const row = (c, d) => [h('div', { class: 'wrow' + (to === c.id ? ' sel' : ''), style: `padding-left:${6 + d * 14}px`, onclick: () => { to = c.id; draw(); } }, h('span', { html: icon(c) }), c.kind === 'domain' ? model.domain : c.name),
        kids(c.id).filter((k) => isCont(k) && k.kind !== 'builtin').sort(byName).map((k) => row(k, d + 1))];
      put(box, ...row(dom, 0).flat(Infinity));
    };
    draw();
    S.emit('ad-move-open', { id: n.id });
    const close = desk.openDialog(winFrame({
      title: 'Déplacer', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('p', {}, 'Déplacer l’objet dans le conteneur :'), box,
        h('div', { class: 'brow end' }, btn('OK', () => {
          if (!to) return;
          const from = n.parent; n.parent = to; close();
          cur = to; sel = n.id; focus = 'list'; expanded.add(to); render();
          S.emit('ad-moved', { obj: n, from, to: N(to) });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  async function del(n) {
    if (n.kind === 'ou' && n.protected !== false) return msgBox(desk, { title: TITLE, icon: 'err', text: 'Vous ne disposez pas de privilèges suffisants pour supprimer cet objet, ou cet objet est protégé contre une suppression accidentelle.' });
    const r = await msgBox(desk, { title: TITLE, icon: 'warn', text: `Voulez-vous vraiment supprimer l’objet ${typeOf(n)} nommé « ${n.name} » ?`, buttons: ['Oui', 'Non'] });
    if (r !== 'Oui') return;
    if (kids(n.id).length) return msgBox(desk, { title: TITLE, icon: 'err', text: 'Ce conteneur n’est pas vide. Videz-le d’abord.' });
    model.nodes = model.nodes.filter((x) => x !== n);
    model.nodes.forEach((x) => { if (x.memberOf) x.memberOf = x.memberOf.filter((g) => g !== n.id); });
    sel = null; if (cur === n.id) cur = n.parent; render();
    S.emit('ad-deleted', { obj: n });
  }
  async function toggle(n) {
    n.disabled = !n.disabled; render();
    S.emit(n.disabled ? 'ad-disabled' : 'ad-enabled', { user: n });
    await msgBox(desk, { title: TITLE, text: `L’objet ${n.name} a été ${n.disabled ? 'désactivé' : 'activé'}.` });
  }

  // ---------- Réinitialiser le mot de passe ----------
  function resetPwd(n) {
    S.emit('ad-reset-open', { user: n });
    const pw1 = input('', { type: 'password' }), pw2 = input('', { type: 'password' });
    const must = check('L’utilisateur doit changer le mot de passe à la prochaine ouverture de session', true);
    const unlock = check('Déverrouiller le compte de l’utilisateur', false, { disabled: !n.locked });
    const close = desk.openDialog(winFrame({
      title: 'Réinitialiser le mot de passe', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        field('Nouveau mot de passe :', pw1), field('Confirmer le mot de passe :', pw2), must.el,
        h('p', { class: 'small' }, 'L’utilisateur doit fermer puis rouvrir sa session pour que la modification soit prise en compte.'),
        h('p', {}, 'État du verrouillage du compte sur ce contrôleur de domaine : ', h('b', {}, n.locked ? 'Verrouillé' : 'Déverrouillé')), unlock.el,
        h('div', { class: 'brow end' }, btn('OK', async () => {
          if (pw1.value !== pw2.value) return msgBox(desk, { title: TITLE, icon: 'err', text: 'Les mots de passe que vous avez tapés ne correspondent pas. Tapez le mot de passe dans les deux zones de texte.' });
          if (!passwordOk(pw1.value, n)) { S.emit('ad-pwd-weak', { where: 'reset' }); return msgBox(desk, { title: TITLE, icon: 'err', text: `Windows ne peut pas terminer la réinitialisation du mot de passe pour ${n.name} car : le mot de passe ne respecte pas les exigences de longueur, de complexité ou d’historique du domaine.` }); }
          n.password = pw1.value; n.mustChange = must.box.checked;
          const didUnlock = unlock.box.checked && n.locked;
          if (didUnlock) n.locked = false;
          close();
          S.emit('ad-pwd-reset', { user: n, mustChange: n.mustChange, unlocked: didUnlock });
          await msgBox(desk, { title: TITLE, text: `Le mot de passe de ${n.name} a été modifié.` });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }

  // ---------- Propriétés (utilisateur ou groupe) ----------
  function props(n) {
    if (n.kind !== 'user' && n.kind !== 'group') return S.coach('Les propriétés de cet objet ne servent pas ici.');
    S.emit('ad-props', { id: n.id, kind: n.kind });
    const draft = n.kind === 'user' ? { first: n.first, last: n.last, initials: n.initials || '', name: n.name, desc: n.desc || '', office: n.office || '', phone: n.phone || '', mail: n.mail || '',
      mustChange: n.mustChange, cantChange: !!n.cantChange, neverExpires: !!n.neverExpires, disabled: n.disabled, unlock: false, memberOf: [...n.memberOf],
      title: n.title || '', dept: n.dept || '', company: n.company || '', manager: n.manager || null, profilePath: n.profilePath || '', script: n.script || '', homeDrive: n.homeDrive || 'Z:', homeDir: n.homeDir || '' }
      : { desc: n.desc || '', members: model.nodes.filter((u) => u.memberOf?.includes(n.id)).map((u) => u.id), memberOf: [...(n.memberOf || [])] };
    const TABS = n.kind === 'user'
      ? ['Général', 'Adresse', 'Compte', 'Profil', 'Téléphones', 'Organisation', 'Membre de', 'Appel entrant', 'Environnement', 'Sessions', 'Contrôle à distance', 'COM+']
      : ['Général', 'Membres', 'Membre de', 'Géré par'];
    let tab = 'Général';
    const tabsEl = h('div', { class: 'tabs wrap' });
    const pane = h('div', { class: 'ad-tabpane' });
    const txt = (key, label, o = {}) => field(label, input(draft[key], { oninput: (e) => { draft[key] = e.target.value; dirty(); }, ...o }));
    const chk = (key, label) => { const c = check(label, draft[key], { onchange: (e) => { draft[key] = e.target.checked; dirty(); if (key === 'unlock') S.emit('ad-unlock-check', { user: n, on: e.target.checked }); } }); return c.el; };
    const apply = btn('Appliquer', () => save(), { disabled: true });
    function dirty() { apply.disabled = false; }
    function memberList(ids, empty) {
      return h('div', { class: 'wlist ad-mlist' }, h('div', { class: 'wrow head' }, h('span', {}, 'Nom'), h('span', {}, 'Dossier Services de domaine Active Directory')),
        ids.length ? ids.map((id) => { const g = N(id); return h('div', { class: 'wrow' + (msel === id ? ' sel' : ''), onclick: () => { msel = id; draw(); } }, h('span', {}, h('span', { html: icon(g) }), ' ', g.name), h('span', {}, path(g.parent))); }) : h('div', { class: 'ad-empty' }, empty));
    }
    let msel = null;
    function draw() {
      put(tabsEl, ...TABS.map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; msel = null; draw(); S.emit('ad-tab', { tab: t, id: n.id }); } }, t)));
      let content;
      if (n.kind === 'user') {
        if (tab === 'Général') content = [h('div', { class: 'ad-hd' }, h('span', { html: big(I.user, 30) }), h('b', {}, n.name)), h('hr'),
          h('div', { class: 'ad-grid2' }, txt('first', 'Prénom :'), txt('initials', 'Initiales :')), txt('last', 'Nom :'), txt('name', 'Nom complet :'), txt('desc', 'Description :'), txt('office', 'Bureau :'), h('hr'), txt('phone', 'Numéro de téléphone :'), txt('mail', 'Adresse de messagerie :')];
        else if (tab === 'Compte') content = [
          field('Nom d’ouverture de session de l’utilisateur :', h('div', { class: 'ad-inline' }, input(n.login, { disabled: true }), h('span', { class: 'win-in ro' }, '@' + model.domain))),
          field('Nom d’ouverture de session de l’utilisateur (antérieur à Windows 2000) :', h('div', { class: 'ad-inline' }, h('span', { class: 'win-in ro' }, model.nb + '\\'), input(n.pre || n.login, { disabled: true }))),
          h('div', { class: 'brow' }, btn('Horaires d’accès…', unused('Horaires d’accès…')), btn('Se connecter à…', unused('Se connecter à…'))),
          h('label', { class: 'wcheck' + (n.locked ? '' : ' off') }, h('input', { type: 'checkbox', checked: draft.unlock, disabled: !n.locked, onchange: (e) => { draft.unlock = e.target.checked; dirty(); S.emit('ad-unlock-check', { user: n, on: e.target.checked }); } }),
            ' ', n.locked ? 'Déverrouiller le compte. Ce compte est actuellement verrouillé sur ce contrôleur de domaine Active Directory.' : 'Déverrouiller le compte'),
          h('p', {}, 'Options de compte :'),
          h('div', { class: 'wlist ad-opts' }, chk('mustChange', 'L’utilisateur doit changer le mot de passe à la prochaine ouverture de session'), chk('cantChange', 'L’utilisateur ne peut pas changer de mot de passe'),
            chk('neverExpires', 'Le mot de passe n’expire jamais'), h('label', { class: 'wcheck off' }, h('input', { type: 'checkbox', disabled: true }), ' Enregistrer le mot de passe en utilisant un chiffrement réversible'), chk('disabled', 'Le compte est désactivé')),
          h('fieldset', {}, h('legend', {}, 'Date d’expiration du compte'), h('label', { class: 'wradio' }, h('input', { type: 'radio', checked: true }), ' Jamais'), h('label', { class: 'wradio' }, h('input', { type: 'radio', disabled: true }), ' Fin de : '))];
        else if (tab === 'Membre de') content = [h('p', {}, 'Membre de :'), memberList(draft.memberOf, 'Aucun groupe (à part le groupe principal).'),
          h('div', { class: 'brow' }, btn('Ajouter…', () => selectDialog({ kind: 'group', onOk: (gs) => { gs.forEach((g) => { if (!draft.memberOf.includes(g.id)) draft.memberOf.push(g.id); }); dirty(); draw(); } })),
            btn('Supprimer', () => { if (!msel) return; draft.memberOf = draft.memberOf.filter((x) => x !== msel); msel = null; dirty(); draw(); }, { disabled: !msel })),
          h('hr'), h('p', {}, 'Groupe principal : Utilisateurs du domaine'), h('div', { class: 'brow' }, btn('Définir le groupe principal', null, { disabled: true }))];
        else if (tab === 'Organisation') {
          const mg = draft.manager && N(draft.manager);
          content = [txt('title', 'Fonction :'), txt('dept', 'Service :'), txt('company', 'Société :'), h('fieldset', {}, h('legend', {}, 'Gestionnaire'), field('Nom :', h('span', { class: 'win-in ro' }, mg ? mg.name : '')),
            h('div', { class: 'brow' }, btn('Modifier…', () => selectDialog({ kind: 'user', onOk: (us) => { if (us[0]) { draft.manager = us[0].id; dirty(); draw(); } } })), btn('Propriétés', () => mg && props(mg), { disabled: !mg }), btn('Effacer', () => { draft.manager = null; dirty(); draw(); }, { disabled: !mg }))),
            h('p', {}, 'Subordonnés directs :'), h('div', { class: 'wlist' }, model.nodes.filter((x) => x.kind === 'user' && x.manager === n.id).map((x) => h('div', { class: 'wrow' }, x.name)))];
        } else if (tab === 'Profil') {
          const loc = h('input', { type: 'radio', name: 'hd' + n.id, checked: !draft.homeDir, onchange: () => { draft.homeDir = ''; dirty(); draw(); } }), con = h('input', { type: 'radio', name: 'hd' + n.id, checked: !!draft.homeDir || draft.homeOn, onchange: () => { draft.homeOn = true; dirty(); draw(); } });
          const on = !!draft.homeDir || draft.homeOn;
          content = [h('fieldset', {}, h('legend', {}, 'Profil utilisateur'), txt('profilePath', 'Chemin du profil :'), txt('script', 'Script d’ouverture de session :')),
            h('fieldset', {}, h('legend', {}, 'Dossier de base'), h('label', { class: 'wradio' }, loc, ' Chemin d’accès local'), h('label', { class: 'wradio' }, con, ' Connecter : '),
              h('div', { class: 'ad-inline' }, h('select', { class: 'win-in short', disabled: !on, onchange: (e) => { draft.homeDrive = e.target.value; dirty(); } }, ['H:', 'P:', 'U:', 'Z:'].map((l) => h('option', { selected: l === draft.homeDrive }, l))),
                input(draft.homeDir, { disabled: !on, placeholder: '\\\\serveur\\partage\\%username%', oninput: (e) => { draft.homeDir = e.target.value; dirty(); } })))];
        } else content = [h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.')];
      } else {
        if (tab === 'Général') content = [h('div', { class: 'ad-hd' }, h('span', { html: big(I.group, 30) }), h('b', {}, n.name)), h('hr'), txt('desc', 'Description :'),
          h('div', { class: 'ad-grid2' }, h('fieldset', {}, h('legend', {}, 'Étendue du groupe'), ['Domaine local', 'Globale', 'Universelle'].map((s) => h('label', { class: 'wradio' }, h('input', { type: 'radio', checked: (n.scope || 'Globale') === s, disabled: true }), ' ', s))),
            h('fieldset', {}, h('legend', {}, 'Type de groupe'), ['Sécurité', 'Distribution'].map((s) => h('label', { class: 'wradio' }, h('input', { type: 'radio', checked: (n.gtype || 'Sécurité') === s, disabled: true }), ' ', s))))];
        else if (tab === 'Membres') content = [h('p', {}, 'Membres :'), memberList(draft.members, 'Ce groupe n’a pas encore de membre.'),
          h('div', { class: 'brow' }, btn('Ajouter…', () => selectDialog({ kind: 'member', onOk: async (us) => { for (const u of us) { const why = nestErr(u, n); if (why) { S.emit('ad-nest-refused', { member: u, group: n }); await msgBox(desk, { title: TITLE, icon: 'err', text: why }); continue; } if (!draft.members.includes(u.id)) draft.members.push(u.id); } dirty(); draw(); } })),
            btn('Supprimer', () => { if (!msel) return; draft.members = draft.members.filter((x) => x !== msel); msel = null; dirty(); draw(); }, { disabled: !msel }))];
        else if (tab === 'Membre de') content = [h('p', {}, 'Membre de :'), memberList(draft.memberOf, 'Ce groupe n’est membre d’aucun autre groupe.')];
        else content = [h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.')];
      }
      put(pane, ...content.flat());
    }
    function save() {
      if (n.kind === 'user') {
        const was = { locked: n.locked, disabled: n.disabled, memberOf: [...n.memberOf], homeDir: n.homeDir || '' };
        Object.assign(n, { first: draft.first, last: draft.last, initials: draft.initials, name: draft.name.trim() || n.name, desc: draft.desc, office: draft.office, phone: draft.phone, mail: draft.mail,
          mustChange: draft.mustChange, cantChange: draft.cantChange, neverExpires: draft.neverExpires, disabled: draft.disabled,
          title: draft.title, dept: draft.dept, company: draft.company, manager: draft.manager, profilePath: draft.profilePath, script: draft.script, homeDrive: draft.homeDrive, homeDir: draft.homeDir.replace(/%username%/i, n.login) });
        if (n.homeDir && !was.homeDir) S.emit('ad-home-set', { user: n, path: n.homeDir, drive: n.homeDrive });
        if (draft.unlock && n.locked) n.locked = false;
        const added = draft.memberOf.filter((g) => !was.memberOf.includes(g)), removed = was.memberOf.filter((g) => !draft.memberOf.includes(g));
        n.memberOf = [...draft.memberOf];
        added.forEach((g) => S.emit('ad-member-add', { user: n, group: N(g) }));
        removed.forEach((g) => S.emit('ad-member-remove', { user: n, group: N(g) }));
        S.emit('ad-user-saved', { user: n, unlocked: was.locked && !n.locked, disabledChanged: was.disabled !== n.disabled });
      } else {
        n.desc = draft.desc;
        const before = model.nodes.filter((u) => u.memberOf?.includes(n.id)).map((u) => u.id);
        draft.members.filter((id) => !before.includes(id)).forEach((id) => { (N(id).memberOf ||= []).push(n.id); S.emit('ad-member-add', { user: N(id), group: n }); });
        before.filter((id) => !draft.members.includes(id)).forEach((id) => { N(id).memberOf = N(id).memberOf.filter((g) => g !== n.id); S.emit('ad-member-remove', { user: N(id), group: n }); });
        S.emit('ad-group-saved', { group: n });
      }
      apply.disabled = true;
      render();
    }
    draw();
    const close = desk.openDialog(winFrame({
      title: `Propriétés de : ${n.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, tabsEl, pane,
        h('div', { class: 'brow end' }, btn('OK', () => { if (!apply.disabled) save(); close(); }, { primary: true }), btn('Annuler', () => close()), apply)),
    }));
  }

  // ---------- La fenêtre ----------
  const tb = (svg, title, run, off) => h('button', { class: 'ad-tb', title, disabled: off, html: svg, onclick: () => { ctx.hidden = true; run(); } });
  const toolbar = h('div', { class: 'ad-toolbar' });
  function drawToolbar() {
    const t = target();
    put(toolbar, 
      h('button', { class: 'ad-tb', disabled: true }, '←'), h('button', { class: 'ad-tb', disabled: true }, '→'), h('span', { class: 'sep' }),
      tb(I.props, 'Propriétés', () => props(t), !(t && (t.kind === 'user' || t.kind === 'group'))), tb(I.refresh, 'Actualiser', () => render()), h('span', { class: 'sep' }),
      tb(I.newUser, 'Créer un utilisateur dans le conteneur actuel', () => newUser(N(cur)), !canCreateIn(N(cur))),
      tb(I.newGroup, 'Créer un groupe dans le conteneur actuel', () => newGroup(N(cur)), !canCreateIn(N(cur))),
      tb(I.newOu, 'Créer une unité d’organisation dans le conteneur actuel', () => newOu(N(cur)), !(N(cur).kind === 'ou' || N(cur).kind === 'domain')),
      tb(I.filter, 'Filtrer', unused('Filtrer')), tb(I.find, 'Rechercher', unused('Rechercher')),
      tb(I.addGroup, 'Ajouter au groupe sélectionné', () => t?.kind === 'user' && pickGroups(t), t?.kind !== 'user'));
  }
  const menubar = h('div', { class: 'ad-menubar' },
    h('span', { onclick: unused('Fichier') }, 'Fichier'),
    h('span', { onclick: (e) => { e.stopPropagation(); const t = target(); if (t) menu(t, null); } }, 'Action'),
    h('span', { onclick: unused('Affichage') }, 'Affichage'), h('span', { onclick: unused('?') }, '?'));

  function render() { drawTree(); drawList(); drawToolbar(); ctx.hidden = true; }

  const win = winFrame({
    title: 'Utilisateurs et ordinateurs Active Directory', icon: I.root, cls: 'ad-win',
    body: h('div', { class: 'win-body' }, menubar, toolbar,
      h('p', { class: 'ad-tip' }, 'Sur un vrai serveur, on fait un clic droit. Ici : touche un élément pour le choisir, puis touche-le encore pour ouvrir son menu.'),
      panes, status),
  });
  render();
  const app = { id: 'aduc', title: 'Utilisateurs et ordinateurs Active Directory', short: 'Utilisateurs et ordinateurs AD', icon: I.root, el: win, menu: 'Outils d’administration Windows', search: ['utilisateurs', 'ordinateurs', 'active', 'directory', 'dsa', 'annuaire'] };
  const run = { 'dsa.msc': 'aduc' };
  const desk = deskOpts?.host || (deskOpts ? shell({ S, apps: [app], server: true, start: 'srvmgr', ...deskOpts, run: { ...run, ...(deskOpts.run || {}) } }) : desktop([app]));
  return { app, run, el: desk.el, desk, model, N, render, select(id) { const n = N(id); if (isCont(n)) { cur = id; sel = null; } else { cur = n.parent; sel = id; focus = 'list'; } render(); } };
}

// Un annuaire de départ : les dossiers par défaut + l'OU de l'entreprise.
export function baseDirectory({ domain = 'entreprise.local', nb = 'ENTREPRISE', dc = 'SRV-DC01', company = 'Entreprise', services = [], users = [], groups = [] } = {}) {
  const nodes = [
    { id: 'dom', kind: 'domain', name: domain, parent: null },
    { id: 'builtin', kind: 'builtin', name: 'Builtin', parent: 'dom' },
    { id: 'computers', kind: 'container', name: 'Computers', parent: 'dom', desc: 'Default container for upgraded computer accounts' },
    { id: 'dcs', kind: 'ou', name: 'Domain Controllers', parent: 'dom', desc: 'Default container for domain controllers', protected: true },
    { id: 'fsp', kind: 'container', name: 'ForeignSecurityPrincipals', parent: 'dom', desc: 'Default container for security identifiers (SIDs)…' },
    { id: 'msa', kind: 'container', name: 'Managed Service Accounts', parent: 'dom', desc: 'Default container for managed service accounts' },
    { id: 'users', kind: 'container', name: 'Users', parent: 'dom', desc: 'Default container for upgraded user accounts' },
    { id: 'adm', kind: 'user', name: 'Administrateur', parent: 'users', login: 'Administrateur', first: '', last: '', desc: 'Compte d’utilisateur d’administration', memberOf: [] },
    { id: 'guest', kind: 'user', name: 'Invité', parent: 'users', login: 'Invité', first: '', last: '', desc: 'Compte d’utilisateur invité', disabled: true, memberOf: [] },
    { id: 'gda', kind: 'group', name: 'Admins du domaine', parent: 'users', desc: 'Administrateurs désignés du domaine', scope: 'Globale' },
    { id: 'gdu', kind: 'group', name: 'Utilisateurs du domaine', parent: 'users', desc: 'Tous les utilisateurs du domaine', scope: 'Globale' },
    { id: 'dcpc', kind: 'computer', name: dc, parent: 'dcs' },
    { id: 'co', kind: 'ou', name: company, parent: 'dom', protected: true },
    { id: 'co-users', kind: 'ou', name: 'Utilisateurs', parent: 'co', protected: true },
    { id: 'co-groups', kind: 'ou', name: 'Groupes', parent: 'co', protected: true },
    { id: 'co-pcs', kind: 'ou', name: 'Ordinateurs', parent: 'co', protected: true },
  ];
  for (const s of services) nodes.push({ id: `ou-${s.code}`, kind: 'ou', name: s.name, parent: 'co-users', protected: true });
  for (const g of groups) nodes.push({ kind: 'group', parent: 'co-groups', scope: 'Globale', gtype: 'Sécurité', desc: '', ...g });
  for (const u of users) nodes.push({ kind: 'user', desc: '', memberOf: [], locked: false, disabled: false, mustChange: false, ...u, name: u.name || `${u.first} ${u.last}` });
  return { domain, nb, dc, nodes };
}
