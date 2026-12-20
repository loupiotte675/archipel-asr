// Outils d'administration Windows pour l'île Windows & GPO :
// - sur le PC : Paramètres › Informations (about), Propriétés système (sysdm.cpl : nom, domaine, profils),
//   Gestion de l'ordinateur › Utilisateurs et groupes locaux (lusrmgr.msc), netplwiz, et les commandes
//   (whoami, systeminfo, set, net user, net localgroup, Rename-Computer, Add-Computer, Test-ComputerSecureChannel…)
// - sur le serveur : Observateur d'événements, PowerShell avec le module Active Directory, et un bureau partagé.
import { h } from '../ui.js';
import { winFrame, btn, msgBox } from './win.js';
import { shell } from './shell.js';
import { createCmd, PS_ICON } from './cmd.js';
import { passwordOk } from './aduc.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const field = (label, el) => h('label', { class: 'ad-f' }, h('span', {}, label), el);
const check = (label, checked, o = {}) => { const box = h('input', { type: 'checkbox', checked, ...o }); return { el: h('label', { class: 'wcheck' + (o.disabled ? ' off' : '') }, box, ' ', label), box }; };
const low = (t) => String(t || '').toLowerCase();
const I = {
  sys: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="9" rx="1" fill="#555"/><rect x="2" y="3" width="12" height="7" fill="#9cd0ff"/><rect x="5" y="12" width="6" height="2" fill="#777"/></svg>',
  cm: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="9" rx="1" fill="#555"/><rect x="2" y="3" width="12" height="7" fill="#dfe8ef"/><path d="M4 9l2-3 2 2 3-4" stroke="#2d7dd2" fill="none" stroke-width="1.3"/><rect x="5" y="12" width="6" height="2" fill="#777"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#e8b84a"/><path d="M1 6h14v8H1z" fill="#f7d774"/></svg>',
  user: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/></svg>',
  userOff: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/><circle cx="12" cy="12" r="3.5" fill="#222"/><path d="M12 10v4M10.4 12.4L12 14l1.6-1.6" stroke="#fff" fill="none"/></svg>',
  group: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="5.5" cy="5" r="2.4" fill="#e6b98f"/><path d="M1 14c0-3.4 2-5 4.5-5S10 10.6 10 14z" fill="#3a9a5b"/><circle cx="10.8" cy="6" r="2.4" fill="#e6b98f"/><path d="M6.3 15c0-3.4 2-5 4.5-5s4.5 1.6 4.5 5z" fill="#2d7dd2"/></svg>',
  ev: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="1" width="12" height="14" rx="1" fill="#fff" stroke="#6d7f8f"/><path d="M4 4h8M4 7h8M4 10h5" stroke="#6d7f8f"/><circle cx="12" cy="12" r="3" fill="#e8a400"/><path d="M12 10.6v1.8M12 13.2v.3" stroke="#000"/></svg>',
  info: '<svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#2d7dd2"/><path d="M7 6v4M7 4v.5" stroke="#fff" stroke-width="1.6"/></svg>',
  ok: '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 2h6l3 3v7H3z" fill="#e6c84a" stroke="#8a6d1f"/><path d="M5 8l1.5 1.5L9.5 6" stroke="#2a8a3a" stroke-width="1.4" fill="none"/></svg>',
  ko: '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 2h6l3 3v7H3z" fill="#e6c84a" stroke="#8a6d1f"/><path d="M5.5 6.5l3 3M8.5 6.5l-3 3" stroke="#c42b1c" stroke-width="1.4"/></svg>',
  gear: '⚙️',
};

// Petit menu contextuel commun (touche une ligne, puis touche-la encore).
function ctxMenu(panes) {
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  panes.append(ctx);
  panes.addEventListener('click', (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.sel')) ctx.hidden = true; });
  function show(items, anchor) {
    put(ctx, items.map((it) => (it === '-' ? h('hr') : h('button', { class: it.bold ? 'bold' : '', disabled: it.off, onclick: (e) => { e.stopPropagation(); ctx.hidden = true; it.run?.(); } }, it.label))));
    ctx.hidden = false;
    const pr = panes.getBoundingClientRect(), ar = anchor ? anchor.getBoundingClientRect() : { left: pr.left + 10, bottom: pr.top + 4 };
    ctx.style.left = `${Math.max(0, Math.min(ar.left - pr.left + 20, pr.width - 214))}px`;
    ctx.style.top = `${Math.max(0, Math.min(ar.bottom - pr.top - 2, pr.height - ctx.offsetHeight - 2))}px`;
  }
  return { show, hide: () => { ctx.hidden = true; } };
}

/* ================================================================
   Le PC : pc = { host, user, domain (ex. 'entreprise.local') | null, workgroup, dcName, local: { users, groups },
                  profiles: [{ name, size, type, current }], autoLogon, pending: {} }
   ================================================================ */
export const NB = (d) => (d ? d.split('.')[0].toUpperCase() : null);

export function aboutApp({ S, pc, host }) {
  const body = h('div', { class: 'win-body about' });
  function draw() {
    const rows = [['Nom de l’appareil', pc.host], ['Processeur', 'Intel(R) Core(TM) i5-1235U 1.30 GHz'], ['Mémoire RAM installée', '16,0 Go'], ['Type du système', 'Système d’exploitation 64 bits'],
      pc.domain ? ['Domaine', pc.domain] : ['Groupe de travail', pc.workgroup || 'WORKGROUP'], ['Édition', 'Windows 10 Professionnel']];
    put(body, h('div', { class: 'ab-side' }, h('b', {}, 'Système'), ['Écran', 'Son', 'Notifications', 'Alimentation', 'Stockage', 'Bureau à distance', 'Informations'].map((t) => h('div', { class: t === 'Informations' ? 'on' : '' }, t))),
      h('div', { class: 'ab-main' }, h('h2', {}, 'Informations'), h('p', { class: 'ab-sec' }, 'Spécifications de l’appareil'),
        h('dl', { class: 'ab-dl' }, rows.map(([k, x]) => [h('dt', {}, k), h('dd', {}, x)])),
        h('button', { class: 'wf-link', onclick: () => { S.emit('about-rename'); host.show('sysdm', 'about'); } }, 'Renommer ce PC (avancé)')));
  }
  draw();
  return { id: 'about', title: 'Paramètres', short: 'Paramètres', icon: I.gear, el: winFrame({ title: 'Paramètres', body }), search: ['paramètres', 'parametres', 'informations', 'à propos', 'nom du pc'], onOpen: () => { draw(); S.emit('about-open'); }, draw };
}

// Propriétés système (sysdm.cpl).
// opts.reachDC() → true si le DNS du PC trouve le contrôleur de domaine ; opts.admins : comptes autorisés à joindre le domaine.
export function sysdmApp({ S, pc, host, reachDC = () => true, domainName = 'entreprise.local', admins = ['administrateur', 'admin.tech'] }) {
  let tab = 'Nom de l’ordinateur';
  const body = h('div', { class: 'win-body dlg-body sysdm' });
  const TABS = ['Nom de l’ordinateur', 'Matériel', 'Paramètres système avancés', 'Protection du système', 'Utilisation à distance'];
  pc.pending ||= {};
  function draw() {
    const tabs = h('div', { class: 'tabs wrap' }, TABS.map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; draw(); S.emit('sys-tab', { tab: t }); } }, t)));
    let c;
    if (tab === 'Nom de l’ordinateur') {
      c = [h('p', {}, 'Windows utilise les informations suivantes pour identifier votre ordinateur sur le réseau.'),
        field('Description de l’ordinateur :', input('', { placeholder: 'Par exemple : « Ordinateur de la cuisine »' })),
        h('dl', { class: 'ab-dl' }, h('dt', {}, 'Nom complet de l’ordinateur :'), h('dd', {}, pc.domain ? `${pc.host}.${pc.domain}` : pc.host), pc.domain ? [h('dt', {}, 'Domaine :'), h('dd', {}, pc.domain)] : [h('dt', {}, 'Groupe de travail :'), h('dd', {}, pc.workgroup || 'WORKGROUP')]),
        pc.pending.name || pc.pending.domain !== undefined ? h('p', { class: 'sys-warn' }, '⚠️ Les modifications prendront effet après le redémarrage de cet ordinateur.') : null,
        h('p', {}, 'Pour renommer cet ordinateur ou changer son domaine ou son groupe de travail, cliquez sur Modifier.'),
        h('div', { class: 'brow end' }, btn('ID réseau…', () => S.coach('L’assistant « ID réseau » fait la même chose en plusieurs pages. Le bouton « Modifier… » est plus direct.')), btn('Modifier…', change, { primary: true }))];
    } else if (tab === 'Paramètres système avancés') {
      c = [h('p', { class: 'small' }, 'Vous devez ouvrir une session en tant qu’administrateur pour effectuer la plupart de ces modifications.'),
        h('fieldset', {}, h('legend', {}, 'Performances'), h('p', { class: 'small' }, 'Effets visuels, planification du processeur, utilisation mémoire et mémoire virtuelle'), h('div', { class: 'brow end' }, btn('Paramètres…', () => S.coach('Les performances ne servent pas ici.')))),
        h('fieldset', {}, h('legend', {}, 'Profils des utilisateurs'), h('p', { class: 'small' }, 'Paramètres du Bureau liés à votre ouverture de session'), h('div', { class: 'brow end' }, btn('Paramètres…', profiles))),
        h('fieldset', {}, h('legend', {}, 'Démarrage et récupération'), h('p', { class: 'small' }, 'Informations de démarrage du système, de défaillance du système et de débogage'), h('div', { class: 'brow end' }, btn('Paramètres…', () => S.coach('Le démarrage ne sert pas ici.')))),
        h('div', { class: 'brow end' }, btn('Variables d’environnement…', () => S.coach('Les variables d’environnement ne servent pas ici.')))];
    } else c = [h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.')];
    put(body, tabs, h('div', { class: 'ad-tabpane' }, c), h('div', { class: 'brow end' }, btn('OK', () => host.closeApp('sysdm'), { primary: true }), btn('Annuler', () => host.closeApp('sysdm'))));
  }
  const validName = (n) => /^[A-Za-z0-9-]{1,15}$/.test(n) && !/^\d+$/.test(n);
  async function rename(name, via) {
    if (!validName(name)) { S.emit('sys-rename', { name, ok: false, via }); return { ok: false, msg: name.length > 15 ? 'Le nom NetBIOS est limité à 15 caractères.' : 'Le nouveau nom d’ordinateur contient des caractères non autorisés (espace, point, ou symboles). Utilisez des lettres, des chiffres et des tirets.' }; }
    pc.pending.name = name.toUpperCase();
    S.emit('sys-rename', { name: pc.pending.name, ok: true, via });
    return { ok: true };
  }
  async function join(domain, user, via) {
    const d = low(domain).trim();
    if (d !== low(domainName) && d !== low(NB(domainName))) { S.emit('sys-join', { ok: false, reason: 'name', domain, via }); return { ok: false, msg: `Un contrôleur de domaine Active Directory (AD DC) pour le domaine « ${domain} » n’a pas pu être contacté.\n\nVérifiez que le nom du domaine est correctement orthographié.` }; }
    if (!reachDC()) { S.emit('sys-join', { ok: false, reason: 'dns', domain, via }); return { ok: false, msg: `Un contrôleur de domaine Active Directory (AD DC) pour le domaine « ${domainName} » n’a pas pu être contacté.\n\nL’erreur s’est produite lors de la requête DNS pour l’enregistrement _ldap._tcp.dc._msdcs.${domainName}.\nVérifiez que les serveurs DNS du PC sont ceux du domaine.` }; }
    if (user != null && !admins.includes(low(user).replace(/^.*\\/, '').replace(/@.*$/, ''))) { S.emit('sys-join', { ok: false, reason: 'denied', domain, via, user }); return { ok: false, msg: 'Accès refusé. Ce compte n’a pas le droit d’ajouter des ordinateurs au domaine. Utilisez un compte d’administrateur du domaine.' }; }
    pc.pending.domain = domainName;
    S.emit('sys-join', { ok: true, domain: domainName, via, user });
    return { ok: true };
  }
  function leave(wg, via) { pc.pending.domain = null; pc.pending.workgroup = wg || 'WORKGROUP'; S.emit('sys-leave', { via }); return { ok: true }; }
  function restart(via) {
    const before = { host: pc.host, domain: pc.domain };
    if (pc.pending.name) pc.host = pc.pending.name;
    if (pc.pending.domain !== undefined) { pc.domain = pc.pending.domain; if (!pc.domain) pc.workgroup = pc.pending.workgroup; else pc.trustBroken = false; }
    const changed = !!(pc.pending.name || pc.pending.domain !== undefined);
    pc.pending = {};
    S.emit('pc-restart', { via, before, host: pc.host, domain: pc.domain, changed });
    draw();
  }
  function change() {
    S.emit('sys-change-open');
    const name = input(pc.pending.name || pc.host);
    const uid = Math.random().toString(36).slice(2, 6);
    const isDom = !!(pc.pending.domain ?? pc.domain);
    const rD = h('input', { type: 'radio', name: 'm' + uid, checked: isDom }), rW = h('input', { type: 'radio', name: 'm' + uid, checked: !isDom });
    const dom = input(isDom ? (pc.pending.domain ?? pc.domain) : ''), wg = input(isDom ? '' : (pc.workgroup || 'WORKGROUP'));
    const close = host.openDialog(winFrame({
      title: 'Modification du nom ou du domaine de l’ordinateur', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('p', { class: 'small' }, 'Vous pouvez modifier le nom et l’appartenance de cet ordinateur. Ces modifications peuvent influer sur l’accès aux ressources réseau.'),
        field('Nom de l’ordinateur :', name),
        h('fieldset', {}, h('legend', {}, 'Membre d’un'), h('label', { class: 'wradio' }, rD, ' Domaine :'), dom, h('label', { class: 'wradio' }, rW, ' Groupe de travail :'), wg),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const nm = name.value.trim();
          const wantDom = rD.checked ? dom.value.trim() : null;
          const curDom = pc.pending.domain ?? pc.domain;
          if (nm.toUpperCase() !== (pc.pending.name || pc.host).toUpperCase()) {
            const r = await rename(nm, 'sysdm');
            if (!r.ok) return msgBox(host, { title: 'Modification du nom ou du domaine de l’ordinateur', icon: 'err', text: r.msg });
          }
          if (rD.checked && low(wantDom) !== low(curDom)) {
            if (!wantDom) return;
            const cred = await askCred(host, wantDom);
            if (!cred) return;
            const r = await join(wantDom, cred, 'sysdm');
            if (!r.ok) return msgBox(host, { title: 'Modification du nom ou du domaine de l’ordinateur', icon: 'err', text: r.msg });
            close(); draw();
            await msgBox(host, { title: 'Modification du nom ou du domaine de l’ordinateur', text: `Bienvenue dans le domaine ${domainName}.` });
          } else if (!rD.checked && curDom) { leave(wg.value.trim(), 'sysdm'); close(); draw(); } else { close(); draw(); }
          if (pc.pending.name || pc.pending.domain !== undefined) {
            const b = await msgBox(host, { title: 'Microsoft Windows', icon: 'info', text: 'Vous devez redémarrer votre ordinateur pour appliquer ces modifications. Avant de redémarrer, enregistrez tous les fichiers ouverts et fermez tous les programmes.', buttons: ['Redémarrer maintenant', 'Redémarrer ultérieurement'] });
            if (b === 'Redémarrer maintenant') restart('sysdm');
          }
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  function askCred(hostDesk, domain) {
    return new Promise((resolve) => {
      const u = input(''), p = input('', { type: 'password' });
      const close = hostDesk.openDialog(winFrame({
        title: 'Sécurité Windows', dialog: true, onClose: () => { close(); resolve(null); },
        body: h('div', { class: 'win-body dlg-body' }, h('b', {}, 'Modification du nom ou du domaine de l’ordinateur'),
          h('p', { class: 'small' }, `Entrez le nom et le mot de passe d’un compte autorisé à joindre le domaine ${domain}.`),
          field('Nom d’utilisateur :', u), field('Mot de passe :', p),
          h('div', { class: 'brow end' }, btn('OK', () => { if (!u.value.trim()) return; close(); resolve(u.value.trim()); }, { primary: true }), btn('Annuler', () => { close(); resolve(null); }))),
      }));
    });
  }
  function profiles() {
    S.emit('sys-profiles');
    let sel = null;
    const box = h('div', { class: 'wlist sys-prof' });
    const del = btn('Supprimer', null, { disabled: true }), cp = btn('Copier dans', () => S.coach('« Copier dans » ne sert pas ici.'), { disabled: true });
    function draw2() {
      put(box, h('div', { class: 'wrow head' }, h('span', {}, 'Nom'), h('span', {}, 'Taille'), h('span', {}, 'Type'), h('span', {}, 'État')),
        (pc.profiles || []).map((p) => h('div', { class: 'wrow' + (sel === p ? ' sel' : ''), onclick: () => { sel = p; draw2(); S.emit('sys-prof-sel', { profile: p }); } }, h('span', {}, p.name), h('span', {}, p.size || '1,2 Go'), h('span', {}, p.type || 'Local'), h('span', {}, p.state || 'Local'))));
      del.disabled = !sel || sel.current;
    }
    del.onclick = async () => {
      if (!sel || sel.current) return;
      const r = await msgBox(host, { title: 'Confirmer la suppression', icon: 'ask', text: `Voulez-vous vraiment supprimer le profil de ${sel.name} ?`, buttons: ['Oui', 'Non'] });
      if (r !== 'Oui') return;
      pc.profiles = pc.profiles.filter((x) => x !== sel);
      S.emit('sys-profile-del', { profile: sel });
      sel = null; draw2();
    };
    draw2();
    const close = host.openDialog(winFrame({
      title: 'Profils des utilisateurs', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('p', { class: 'small' }, 'Les profils utilisateur contiennent les paramètres du Bureau et d’autres informations liées à votre ouverture de session.'),
        h('p', {}, 'Profils stockés sur cet ordinateur :'), box, h('div', { class: 'brow' }, btn('Modifier le type', () => S.coach('« Modifier le type » ne sert pas ici.')), del, cp),
        h('div', { class: 'brow end' }, btn('OK', () => close(), { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  draw();
  return {
    app: { id: 'sysdm', title: 'Propriétés système', short: 'Propriétés système', icon: I.sys, el: winFrame({ title: 'Propriétés système', icon: I.sys, body }), search: ['propriétés système', 'sysdm', 'nom de l’ordinateur', 'système'], onOpen: () => { draw(); } },
    rename, join, leave, restart, draw,
  };
}

// Comptes locaux : Gestion de l'ordinateur › Utilisateurs et groupes locaux (lusrmgr.msc ouvre directement ce dossier).
// pc.local = { users: [{ name, full, desc, disabled, locked, mustChange, cantChange, neverExpires, password, builtin }], groups: [{ name, desc, members: [] }] }
export function compMgmtApp({ S, pc, host }) {
  const L = pc.local;
  const TREE = [['root', 'Gestion de l’ordinateur (local)', 0, I.cm], ['tools', 'Outils système', 1, I.folder], ['task', 'Planificateur de tâches', 2, I.folder], ['ev', 'Observateur d’événements', 2, I.folder], ['shares', 'Dossiers partagés', 2, I.folder],
    ['lug', 'Utilisateurs et groupes locaux', 2, I.group], ['users', 'Utilisateurs', 3, I.folder], ['groups', 'Groupes', 3, I.folder], ['perf', 'Performance', 2, I.folder], ['dev', 'Gestionnaire de périphériques', 2, I.folder],
    ['store', 'Stockage', 1, I.folder], ['disk', 'Gestion des disques', 2, I.folder], ['svc', 'Services et applications', 1, I.folder]];
  let cur = 'root', sel = null;
  const tree = h('div', { class: 'ad-tree' }), list = h('div', { class: 'ad-list' });
  const panes = h('div', { class: 'ad-panes' }, tree, list);
  const menu = ctxMenu(panes);
  const findU = (n) => L.users.find((u) => low(u.name) === low(n));
  const findG = (n) => L.groups.find((g) => low(g.name) === low(n));
  function draw() {
    put(tree, TREE.filter(([id, , d]) => d < 3 || cur === 'users' || cur === 'groups' || cur === 'lug').map(([id, t, d, ic]) => h('div', { class: 'ad-node' + (id === cur ? ' sel' : ''), style: `padding-left:${2 + d * 9}px` },
      h('span', { class: 'tw' }, ''), h('span', { class: 'ad-lbl', onclick: () => pick(id) }, h('span', { html: ic }), h('span', {}, t)))));
    if (cur === 'users') put(list, h('div', { class: 'ad-row head' }, h('span', {}, 'Nom'), h('span', {}, 'Nom complet'), h('span', { class: 'ad-desc' }, 'Description')),
      L.users.map((u) => h('div', { class: 'ad-row' + (sel === u ? ' sel' : ''), onclick: (e) => tapRow(u, e.currentTarget), ondblclick: () => userProps(u) }, h('span', { class: 'ad-name' }, h('span', { html: u.disabled ? I.userOff : I.user }), h('span', {}, u.name)), h('span', {}, u.full || ''), h('span', { class: 'ad-desc' }, u.desc || ''))));
    else if (cur === 'groups') put(list, h('div', { class: 'ad-row head' }, h('span', {}, 'Nom'), h('span', { class: 'ad-desc' }, 'Description')),
      L.groups.map((g) => h('div', { class: 'ad-row' + (sel === g ? ' sel' : ''), onclick: (e) => tapRow(g, e.currentTarget), ondblclick: () => groupProps(g) }, h('span', { class: 'ad-name' }, h('span', { html: I.group }), h('span', {}, g.name)), h('span', { class: 'ad-desc' }, g.desc || ''))));
    else if (cur === 'lug') put(list, h('div', { class: 'ad-row head' }, h('span', {}, 'Nom')), ['Utilisateurs', 'Groupes'].map((t) => h('div', { class: 'ad-row', ondblclick: () => pick(t === 'Utilisateurs' ? 'users' : 'groups'), onclick: () => pick(t === 'Utilisateurs' ? 'users' : 'groups') }, h('span', { class: 'ad-name' }, h('span', { html: I.folder }), h('span', {}, t)))));
    else put(list, h('div', { class: 'ad-empty' }, cur === 'root' || cur === 'tools' ? 'Ouvre un dossier dans l’arbre de gauche.' : 'Rien à faire ici pour cette mission.'));
  }
  function pick(id) {
    const again = cur === id;
    cur = id; sel = null; draw(); menu.hide();
    S.emit('lu-node', { id });
    if (again && id === 'users') menu.show([{ label: 'Nouvel utilisateur…', run: newUser }, '-', { label: 'Actualiser', run: draw }, { label: 'Aide', run: () => {} }], tree.querySelector('.ad-node.sel .ad-lbl'));
  }
  function tapRow(o, anchor) {
    const again = sel === o;
    sel = o; draw();
    S.emit('lu-select', { kind: cur === 'users' ? 'user' : 'group', name: o.name });
    if (!again) return;
    const a = list.querySelector('.ad-row.sel');
    if (cur === 'users') menu.show([{ label: 'Définir le mot de passe…', run: () => setPwd(o) }, '-', { label: 'Toutes les tâches', run: () => S.coach('Les mêmes actions sont dans ce menu.') }, '-', { label: 'Supprimer', run: () => delUser(o) }, { label: 'Renommer', run: () => S.coach('Renommer ne sert pas ici.') }, '-', { label: 'Propriétés', bold: true, run: () => userProps(o) }], a);
    else menu.show([{ label: 'Ajouter au groupe…', run: () => groupProps(o) }, '-', { label: 'Supprimer', run: () => S.coach('On ne supprime pas un groupe intégré de Windows !') }, { label: 'Renommer', run: () => S.coach('Renommer ne sert pas ici.') }, '-', { label: 'Propriétés', bold: true, run: () => groupProps(o) }], a);
  }
  function newUser() {
    S.emit('lu-new-open');
    const n = input(), full = input(), desc = input(), p1 = input('', { type: 'password' }), p2 = input('', { type: 'password' });
    const must = check('L’utilisateur doit changer le mot de passe à la prochaine ouverture de session', true), cant = check('L’utilisateur ne peut pas changer de mot de passe', false), never = check('Le mot de passe n’expire jamais', false), off = check('Le compte est désactivé', false);
    const close = host.openDialog(winFrame({
      title: 'Nouvel utilisateur', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, field('Nom d’utilisateur :', n), field('Nom complet :', full), field('Description :', desc), field('Mot de passe :', p1), field('Confirmer le mot de passe :', p2), must.el, cant.el, never.el, off.el,
        h('div', { class: 'brow end' }, btn('Créer', async () => {
          const nm = n.value.trim();
          if (!nm) return;
          if (/[\s"/\\[\]:;|=,+*?<>@]/.test(nm)) return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: 'Le nom d’utilisateur contient des caractères non valides.' });
          if (findU(nm)) return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: `Le compte ${nm} existe déjà.` });
          if (p1.value !== p2.value) return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: 'Les mots de passe ne correspondent pas.' });
          if (!passwordOk(p1.value, { login: nm })) { S.emit('lu-pwd-weak'); return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: `L’erreur suivante s’est produite lors de la création de l’utilisateur ${nm} : le mot de passe ne respecte pas les spécifications de la stratégie de mot de passe (7 caractères minimum, 3 sortes parmi majuscules, minuscules, chiffres, symboles, et pas le nom du compte).` }); }
          const u = { name: nm, full: full.value.trim(), desc: desc.value.trim(), password: p1.value, mustChange: must.box.checked, cantChange: cant.box.checked, neverExpires: never.box.checked, disabled: off.box.checked };
          L.users.push(u);
          findG('Utilisateurs')?.members.push(nm);
          S.emit('lu-user-created', { user: u });
          n.value = ''; full.value = ''; desc.value = ''; p1.value = ''; p2.value = '';
          draw();
        }, { primary: true }), btn('Fermer', () => close()))),
    }));
    n.focus();
  }
  async function setPwd(u) {
    const r = await msgBox(host, { title: `Définir le mot de passe pour ${u.name}`, icon: 'warn', text: 'Si vous réinitialisez ce mot de passe, ce compte d’utilisateur peut perdre de façon irréversible l’accès à certaines informations (fichiers chiffrés, mots de passe enregistrés). Ne le faites que si l’utilisateur l’a oublié.', buttons: ['Continuer', 'Annuler'] });
    if (r !== 'Continuer') return;
    const p1 = input('', { type: 'password' }), p2 = input('', { type: 'password' });
    const close = host.openDialog(winFrame({
      title: `Définir le mot de passe pour ${u.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, field('Nouveau mot de passe :', p1), field('Confirmer le mot de passe :', p2),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          if (p1.value !== p2.value) return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: 'Les mots de passe ne correspondent pas.' });
          if (!passwordOk(p1.value, { login: u.name })) { S.emit('lu-pwd-weak'); return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: 'Le mot de passe ne respecte pas les spécifications de la stratégie de mot de passe.' }); }
          u.password = p1.value; close();
          S.emit('lu-pwd-set', { user: u });
          await msgBox(host, { title: 'Utilisateurs et groupes locaux', text: 'Le mot de passe a été défini.' });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  async function delUser(u) {
    if (u.builtin) return msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'err', text: 'Impossible de supprimer un compte intégré. Vous pouvez le désactiver.' });
    const r = await msgBox(host, { title: 'Utilisateurs et groupes locaux', icon: 'warn', text: `Chaque utilisateur est représenté par un identificateur unique. Si vous supprimez ${u.name}, il ne pourra pas être restauré. Voulez-vous vraiment le supprimer ?`, buttons: ['Oui', 'Non'] });
    if (r !== 'Oui') return;
    L.users = L.users.filter((x) => x !== u); pc.local.users = L.users;
    L.groups.forEach((g) => { g.members = g.members.filter((m) => low(m) !== low(u.name)); });
    sel = null; draw();
    S.emit('lu-user-deleted', { user: u });
  }
  function userProps(u) {
    S.emit('lu-props', { name: u.name });
    let tab = 'Général';
    const d = { full: u.full || '', desc: u.desc || '', mustChange: !!u.mustChange, cantChange: !!u.cantChange, neverExpires: !!u.neverExpires, disabled: !!u.disabled, locked: !!u.locked, groups: L.groups.filter((g) => g.members.some((m) => low(m) === low(u.name))).map((g) => g.name) };
    const pane = h('div', { class: 'ad-tabpane' }), tabsEl = h('div', { class: 'tabs' });
    let gsel = null;
    function drawP() {
      put(tabsEl, ['Général', 'Membre de', 'Profil'].map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; drawP(); S.emit('lu-tab', { tab: t, name: u.name }); } }, t)));
      const chk = (k, label, o = {}) => check(label, d[k], { onchange: (e) => { d[k] = e.target.checked; }, ...o }).el;
      if (tab === 'Général') put(pane, h('div', { class: 'ad-hd' }, h('span', { html: I.user }), h('b', {}, u.name)), field('Nom complet :', input(d.full, { oninput: (e) => { d.full = e.target.value; } })), field('Description :', input(d.desc, { oninput: (e) => { d.desc = e.target.value; } })),
        chk('mustChange', 'L’utilisateur doit changer le mot de passe à la prochaine ouverture de session'), chk('cantChange', 'L’utilisateur ne peut pas changer de mot de passe'), chk('neverExpires', 'Le mot de passe n’expire jamais'), chk('disabled', 'Le compte est désactivé'),
        chk('locked', 'Le compte est verrouillé', { disabled: !u.locked }));
      else if (tab === 'Membre de') put(pane, h('p', {}, 'Membre de :'), h('div', { class: 'wlist' }, d.groups.map((g) => h('div', { class: 'wrow' + (gsel === g ? ' sel' : ''), onclick: () => { gsel = g; drawP(); } }, h('span', { html: I.group }), ' ', g))),
        h('div', { class: 'brow' }, btn('Ajouter…', () => pickName('group', (nm) => { const g = findG(nm); if (g && !d.groups.includes(g.name)) d.groups.push(g.name); drawP(); })), btn('Supprimer', () => { if (!gsel) return; d.groups = d.groups.filter((x) => x !== gsel); gsel = null; drawP(); }, { disabled: !gsel })));
      else put(pane, h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.'));
    }
    drawP();
    const close = host.openDialog(winFrame({
      title: `Propriétés de : ${u.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, tabsEl, pane, h('div', { class: 'brow end' }, btn('OK', () => {
        const was = { disabled: !!u.disabled, groups: L.groups.filter((g) => g.members.some((m) => low(m) === low(u.name))).map((g) => g.name) };
        Object.assign(u, { full: d.full, desc: d.desc, mustChange: d.mustChange, cantChange: d.cantChange, neverExpires: d.neverExpires, disabled: d.disabled });
        if (!d.locked) u.locked = false;
        for (const g of L.groups) {
          const inG = g.members.some((m) => low(m) === low(u.name));
          if (d.groups.includes(g.name) && !inG) g.members.push(u.name);
          if (!d.groups.includes(g.name) && inG) g.members = g.members.filter((m) => low(m) !== low(u.name));
        }
        close(); draw();
        S.emit('lu-user-saved', { user: u, was, groups: d.groups });
      }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  function groupProps(g) {
    S.emit('lu-gprops', { name: g.name });
    const members = [...g.members];
    let msel = null;
    const box = h('div', { class: 'wlist' });
    const draw2 = () => put(box, members.length ? members.map((m) => h('div', { class: 'wrow' + (msel === m ? ' sel' : ''), onclick: () => { msel = m; draw2(); } }, h('span', { html: /\\/.test(m) && /admins|utilisateurs du/i.test(m) ? I.group : I.user }), ' ', m)) : h('div', { class: 'ad-empty' }, 'Aucun membre.'));
    draw2();
    const close = host.openDialog(winFrame({
      title: `Propriétés de : ${g.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'ad-hd' }, h('span', { html: I.group }), h('b', {}, g.name)), field('Description :', input(g.desc || '', { disabled: true })), h('p', {}, 'Membres :'), box,
        h('div', { class: 'brow' }, btn('Ajouter…', () => pickName('user', (nm) => { if (!members.some((m) => low(m) === low(nm))) members.push(nm); draw2(); })), btn('Supprimer', () => { if (!msel) return; members.splice(members.indexOf(msel), 1); msel = null; draw2(); })),
        h('div', { class: 'brow end' }, btn('OK', () => {
          const removed = g.members.filter((m) => !members.includes(m)), added = members.filter((m) => !g.members.includes(m));
          g.members = members; close(); draw();
          S.emit('lu-group-saved', { group: g, added, removed });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  function pickName(kind, onOk) {
    const ta = input('');
    const close = host.openDialog(winFrame({
      title: kind === 'group' ? 'Sélectionnez des groupes' : 'Sélectionnez des utilisateurs', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, field('À partir de cet emplacement :', h('span', { class: 'win-in ro' }, kind === 'group' ? pc.host : (pc.domain ? `${pc.host} (et le domaine ${pc.domain})` : pc.host))),
        field('Entrez les noms des objets à sélectionner :', ta),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const t = ta.value.trim();
          if (!t) return close();
          if (kind === 'group') { const g = findG(t); if (!g) return msgBox(host, { title: 'Nom introuvable', icon: 'err', text: `Impossible de trouver un objet nommé « ${t} ».` }); close(); return onOk(g.name); }
          const u = findU(t.replace(/^\.\\/, '').replace(new RegExp(`^${pc.host}\\\\`, 'i'), ''));
          if (u) { close(); return onOk(u.name); }
          if (pc.domain && /\\/.test(t)) { close(); return onOk(t.replace(/^[^\\]+/, (x) => x.toUpperCase())); }
          return msgBox(host, { title: 'Nom introuvable', icon: 'err', text: `Impossible de trouver un objet nommé « ${t} ».${pc.domain ? ' Pour un compte du domaine, écris DOMAINE\\nom.' : ''}` });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
    ta.focus();
  }
  draw();
  return { id: 'compmgmt', title: 'Gestion de l’ordinateur', short: 'Gestion de l’ordinateur', icon: I.cm, menu: 'Outils d’administration Windows', search: ['gestion de l’ordinateur', 'gestion de l\'ordinateur', 'compmgmt', 'lusrmgr', 'utilisateurs locaux'],
    el: winFrame({ title: 'Gestion de l’ordinateur', icon: I.cm, cls: 'ad-win', body: h('div', { class: 'win-body' }, h('p', { class: 'ad-tip' }, 'Touche un élément pour le choisir, puis touche-le encore pour ouvrir son menu.'), panes) }),
    onOpen: (first, via) => { if (via === 'run' && pc.lusrRun) { cur = 'users'; sel = null; } pc.lusrRun = false; draw(); }, draw };
}

// netplwiz : « Comptes d'utilisateurs » (ouverture de session automatique).
export function netplwizApp({ S, pc, host }) {
  const body = h('div', { class: 'win-body dlg-body' });
  function draw() {
    const req = check('Les utilisateurs doivent entrer un nom d’utilisateur et un mot de passe pour utiliser cet ordinateur', !pc.autoLogon);
    put(body, h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Utilisateurs'), h('span', {}, 'Options avancées')),
      req.el, h('p', {}, 'Utilisateurs de cet ordinateur :'),
      h('div', { class: 'wlist' }, h('div', { class: 'wrow head' }, h('span', {}, 'Nom d’utilisateur'), h('span', {}, 'Groupe')),
        pc.local.users.filter((u) => !u.disabled).map((u) => h('div', { class: 'wrow' }, h('span', {}, u.name), h('span', {}, pc.local.groups.filter((g) => g.members.some((m) => low(m) === low(u.name))).map((g) => g.name).join('; '))))),
      h('div', { class: 'brow end' }, btn('OK', async () => {
        const want = !req.box.checked;
        if (want && !pc.autoLogon) {
          const u = input(pc.local.users.find((x) => !x.disabled && !x.builtin)?.name || ''), p = input('', { type: 'password' });
          await new Promise((res) => { const close = host.openDialog(winFrame({ title: 'Ouvrir la session automatiquement', dialog: true, onClose: () => { close(); res(); },
            body: h('div', { class: 'win-body dlg-body' }, h('p', { class: 'small' }, 'Vous pouvez configurer l’ordinateur pour que les utilisateurs n’aient pas à entrer de mot de passe. Le mot de passe est alors gardé sur le PC.'), field('Nom d’utilisateur :', u), field('Mot de passe :', p),
              h('div', { class: 'brow end' }, btn('OK', () => { pc.autoLogon = u.value.trim() || true; close(); res(); }, { primary: true }), btn('Annuler', () => { close(); res(); }))) })); });
        } else if (!want) pc.autoLogon = false;
        S.emit('netplwiz-save', { auto: !!pc.autoLogon, user: pc.autoLogon });
        host.closeApp('netplwiz');
      }, { primary: true }), btn('Annuler', () => host.closeApp('netplwiz'))));
  }
  draw();
  return { id: 'netplwiz', title: 'Comptes d’utilisateurs', short: 'Comptes d’utilisateurs', icon: I.user, el: winFrame({ title: 'Comptes d’utilisateurs', icon: I.user, body }), onOpen: () => { draw(); S.emit('netplwiz-open'); } };
}

// Les commandes du PC du domaine (à brancher sur world.cmds de netPC).
// ctx = { pc, sys (sysdmApp), whoGroups: () => [...], gp: { gpupdate(args, io), gpresult(args, io) }, refresh() }
export function pcCommands(S, ctx) {
  const { pc } = ctx;
  const L = () => pc.local;
  const findU = (n) => L()?.users.find((u) => low(u.name) === low(n));
  const findG = (n) => L()?.groups.find((g) => low(g.name) === low(n));
  const nb = () => NB(pc.domain) || pc.host;
  const env = () => ({ computername: pc.host, username: pc.user, userdomain: pc.domain ? NB(pc.domain) : pc.host, logonserver: pc.domain ? `\\\\${pc.dcName || 'SRV-DC01'}` : `\\\\${pc.host}`, userdnsdomain: pc.domain ? pc.domain.toUpperCase() : undefined, userprofile: `C:\\Users\\${pc.profileDir || pc.user}` });
  const pad = (s, n) => String(s).padEnd(n);
  return async function (line, l, io, ps) {
    let m;
    const done = (type, data = {}) => { S.emit(type, { ps, ...data }); return true; };
    // ----- Qui suis-je ? -----
    if ((m = l.match(/^whoami(?:\.exe)?\s*(.*)$/))) {
      const a = m[1].trim();
      if (!a) { io.print(`${low(nb())}\\${pc.user}\n`); return done('whoami', { opt: '' }); }
      if (a === '/upn') { if (!pc.domain) { io.print('ERREUR : impossible d’obtenir le nom d’utilisateur principal (UPN), car l’utilisateur actuel n’est pas un utilisateur de domaine.\n'); return done('whoami', { opt: 'upn', ok: false }); } io.print(`${pc.user}@${pc.domain}\n`); return done('whoami', { opt: 'upn' }); }
      if (a === '/groups' || a === '/all') {
        const gs = ctx.whoGroups ? ctx.whoGroups() : [...(pc.domain ? [`${NB(pc.domain)}\\Utilisateurs du domaine`] : []), 'BUILTIN\\Utilisateurs'];
        io.print(`\nINFORMATIONS DE GROUPE\n----------------------\n\nNom du groupe${' '.repeat(38)}Type\n${'='.repeat(50)} ================\nTout le monde${' '.repeat(38)}Groupe bien connu\n${gs.map((g) => `${pad(g, 50)} Groupe\n`).join('')}`);
        return done('whoami', { opt: 'groups', groups: gs });
      }
      io.print('Syntaxe : whoami [/upn | /groups | /all]\n'); return true;
    }
    if (/^\$env:(\w+)$/.test(l)) { const k = l.slice(5); const x = env()[k]; io.print(x ? `${x}\n` : ''); return done('env', { name: k, value: x }); }
    if ((m = l.match(/^echo\s+%(\w+)%$/))) { const x = env()[m[1]]; io.print(x ? `${x}\n` : `%${m[1].toUpperCase()}%\n`); return done('env', { name: m[1], value: x }); }
    if ((m = l.match(/^set\s*(\w*)$/))) {
      const all = Object.entries(env()).filter(([k, x]) => x && (!m[1] || k.startsWith(m[1])));
      if (!all.length) { io.print(`La variable d’environnement ${m[1]} n’est pas définie\n`); return true; }
      io.print(all.map(([k, x]) => `${k.toUpperCase()}=${x}\n`).join(''));
      return done('env', { name: m[1] || '*', value: all.map(([, x]) => x).join(' ') });
    }
    if (/^systeminfo(\.exe)?$/.test(l)) {
      io.print('\nChargement des informations du processeur…\n'); await io.wait(700);
      io.print(`\nNom de l’hôte:                              ${pc.host}\nNom du système d’exploitation:              Microsoft Windows 10 Professionnel\nVersion du système:                         10.0.19045 N/A version 19045\nConfiguration du système d’exploitation:    ${pc.domain ? 'Station de travail membre' : 'Station de travail autonome'}\nPropriétaire enregistré:                    Entreprise\nDomaine:                                    ${pc.domain || pc.workgroup || 'WORKGROUP'}\nServeur d’ouverture de session:             ${env().logonserver}\nMémoire physique totale:                    16 125 Mo\n`);
      return done('systeminfo');
    }
    // ----- Comptes locaux -----
    if ((m = line.trim().match(/^net\s+user(?:\s+(.*))?$/i)) && L()) {
      const a = (m[1] || '').trim();
      if (/\/domain\b/.test(a)) { if (ctx.netUserDomain) return ctx.netUserDomain(a.replace(/\/domain/, '').trim(), io); io.print('La demande sera traitée sur un contrôleur de domaine.\n'); return true; }
      if (!a) {
        io.print(`\ncomptes d’utilisateurs de \\\\${pc.host}\n\n-------------------------------------------------------------------------------\n${L().users.map((u) => pad(u.name, 25)).join('').replace(/(.{75})/g, '$1\n')}\nLa commande s’est terminée correctement.\n`);
        return done('net-user', { list: true });
      }
      const [nm, ...opts] = a.match(/"[^"]+"|\S+/g).map((x) => x.replace(/"/g, ''));
      const u = findU(nm);
      const o = opts.join(' ').toLowerCase();
      if (/\/add\b/.test(o)) {
        if (u) { io.print(`Le compte existe déjà.\n\nErreur système 2224.\n`); return true; }
        const pw = opts.find((x) => !x.startsWith('/'));
        if (!pw || !passwordOk(pw, { login: nm })) { io.print('Le mot de passe ne respecte pas les spécifications de la stratégie de mot de passe.\n\nErreur système 2245.\n'); S.emit('lu-pwd-weak', { ps }); return true; }
        const nu = { name: nm, full: '', desc: '', password: pw, mustChange: false };
        L().users.push(nu); findG('Utilisateurs')?.members.push(nm);
        io.print('La commande s’est terminée correctement.\n'); ctx.refresh?.(); return done('lu-user-created', { user: nu, via: 'cmd' });
      }
      if (!u) { io.print(`Le nom d’utilisateur est introuvable.\n\nVous obtiendrez une aide supplémentaire en entrant NET HELPMSG 2221.\n`); return done('net-user', { name: nm, found: false }); }
      if ((m = o.match(/\/active:(yes|no|oui|non)/))) { u.disabled = /no|non/.test(m[1]); io.print('La commande s’est terminée correctement.\n'); ctx.refresh?.(); return done('lu-user-saved', { user: u, via: 'cmd', groups: L().groups.filter((g) => g.members.some((x) => low(x) === low(u.name))).map((g) => g.name) }); }
      if ((m = o.match(/\/logonpasswordchg:(yes|no|oui|non)/))) { u.mustChange = /yes|oui/.test(m[1]); io.print('La commande s’est terminée correctement.\n'); ctx.refresh?.(); return done('lu-user-saved', { user: u, via: 'cmd', groups: L().groups.filter((g) => g.members.some((x) => low(x) === low(u.name))).map((g) => g.name) }); }
      const pw = opts.find((x) => !x.startsWith('/'));
      if (pw === '*') { io.print('Tapez un mot de passe pour l’utilisateur : (dans ce simulateur, écris le mot de passe directement : net user NOM MotDePasse)\n'); return true; }
      if (pw) {
        if (!passwordOk(pw, { login: u.name })) { io.print('Le mot de passe ne respecte pas les spécifications de la stratégie de mot de passe.\n\nErreur système 2245.\n'); S.emit('lu-pwd-weak', { ps }); return true; }
        u.password = pw; io.print('La commande s’est terminée correctement.\n'); return done('lu-pwd-set', { user: u, via: 'cmd' });
      }
      const gs = L().groups.filter((g) => g.members.some((x) => low(x) === low(u.name))).map((g) => `*${g.name}`);
      io.print(`Nom d’utilisateur                     ${u.name}\nNom complet                           ${u.full || ''}\nCommentaire                           ${u.desc || ''}\nCompte : actif                        ${u.disabled ? 'Non' : 'Oui'}\nLe compte expire                      Jamais\n\nMot de passe : dernier changmt.       ${new Date(Date.now() - 864e5 * 40).toLocaleDateString('fr-FR')}\nMot de passe exigé                    Oui\nL’utilisateur peut changer de mot de passe   ${u.cantChange ? 'Non' : 'Oui'}\n\nAppartient aux groupes locaux         ${gs.join('  ')}\nLa commande s’est terminée correctement.\n`);
      return done('net-user', { name: u.name, found: true });
    }
    if ((m = line.trim().match(/^net\s+localgroup(?:\s+(.*))?$/i)) && L()) {
      const a = (m[1] || '').trim();
      if (!a) { io.print(`\nAlias pour \\\\${pc.host}\n\n-------------------------------------------------------------------------------\n${L().groups.map((g) => `*${g.name}\n`).join('')}La commande s’est terminée correctement.\n`); return done('net-localgroup', { list: true }); }
      const parts = a.match(/"[^"]+"|\S+/g).map((x) => x.replace(/"/g, ''));
      const g = findG(parts[0]);
      if (!g) { io.print('Le groupe local spécifié n’existe pas.\n\nErreur système 1376.\n'); return true; }
      const who = parts.slice(1).filter((x) => !x.startsWith('/')).join(' ');
      if (/\/(delete|del|add)\b/i.test(a)) {
        const add = /\/add\b/i.test(a);
        if (!who) { io.print(`Syntaxe : net localgroup "${g.name}" NOM /${add ? 'add' : 'delete'}\n`); return true; }
        const has = g.members.find((x) => low(x) === low(who) || low(x.replace(/^.*\\/, '')) === low(who));
        if (add) { if (has) { io.print('1378 : Le compte spécifié est déjà membre du groupe.\n'); return true; } if (!findU(who) && !/\\/.test(who)) { io.print('1332 : Le mappage entre les noms de compte et les ID de sécurité n’a pas été effectué.\n'); return true; } g.members.push(findU(who)?.name || who); }
        else { if (!has) { io.print('1377 : Le membre spécifié n’appartient pas au groupe local.\n'); return true; } g.members = g.members.filter((x) => x !== has); }
        io.print('La commande s’est terminée correctement.\n'); ctx.refresh?.();
        return done('lu-group-saved', { group: g, added: add ? [who] : [], removed: add ? [] : [has], via: 'cmd' });
      }
      io.print(`Nom alias     ${g.name}\nCommentaire   ${g.desc || ''}\n\nMembres\n\n-------------------------------------------------------------------------------\n${g.members.map((x) => `${x}\n`).join('')}La commande s’est terminée correctement.\n`);
      return done('net-localgroup', { name: g.name, members: [...g.members] });
    }
    if (/^get-localuser\b/.test(l) && L()) { io.print(`\nName                Enabled Description\n----                ------- -----------\n${L().users.map((u) => `${pad(u.name, 19)} ${pad(u.disabled ? 'False' : 'True', 7)} ${u.desc || ''}\n`).join('')}`); return done('net-user', { list: true }); }
    if ((m = l.match(/^(enable|disable)-localuser\s+(?:-name\s+)?"?([^"]+)"?$/)) && L()) { const u = findU(m[2].trim()); if (!u) { io.print(`${m[1]}-LocalUser : L’utilisateur ${m[2]} est introuvable.\n`); return true; } u.disabled = m[1] === 'disable'; ctx.refresh?.(); return done('lu-user-saved', { user: u, via: 'ps', groups: L().groups.filter((g) => g.members.some((x) => low(x) === low(u.name))).map((g) => g.name) }); }
    if ((m = line.trim().match(/^set-localuser\s+(.*)$/i)) && L()) {
      const a = m[1], nm = a.match(/-name\s+"?([^"\s]+)"?/i), u = nm && findU(nm[1]);
      if (!u) { io.print(`Set-LocalUser : ${nm ? `L’utilisateur ${nm[1]} est introuvable.` : 'Syntaxe : Set-LocalUser -Name scan -PasswordNeverExpires $true'}\n`); return true; }
      const ne = a.match(/-passwordneverexpires\s+\$?(true|false)/i), fn = a.match(/-fullname\s+"([^"]*)"/i), de = a.match(/-description\s+"([^"]*)"/i);
      if (ne) { u.neverExpires = /true/i.test(ne[1]); if (u.neverExpires) u.mustChange = false; }
      if (fn) u.full = fn[1];
      if (de) u.desc = de[1];
      ctx.refresh?.(); return done('lu-user-saved', { user: u, via: 'ps', groups: L().groups.filter((g) => g.members.some((x) => low(x) === low(u.name))).map((g) => g.name) });
    }
    if ((m = l.match(/^get-localgroupmember\s+(?:-(?:group|name)\s+)?"?([^"]+?)"?$/)) && L()) { const g = findG(m[1].trim()); if (!g) { io.print(`Get-LocalGroupMember : Le groupe ${m[1]} est introuvable.\n`); return true; } io.print(`\nObjectClass Name${' '.repeat(36)}PrincipalSource\n----------- ----${' '.repeat(36)}---------------\n${g.members.map((x) => `${pad(/admins|utilisateurs du/i.test(x) ? 'Groupe' : 'Utilisateur', 11)} ${pad(/\\/.test(x) ? x : `${pc.host}\\${x}`, 39)} ${/\\/.test(x) ? 'ActiveDirectory' : 'Local'}\n`).join('')}`); return done('net-localgroup', { name: g.name, members: [...g.members] }); }
    if ((m = l.match(/^(add|remove)-localgroupmember\s+(.*)$/)) && L()) {
      const gm = m[2].match(/-group\s+"?([^"-]+?)"?(\s+-|$)/), mm = m[2].match(/-member\s+"?([^"]+?)"?(\s+-|$)/);
      const g = gm && findG(gm[1].trim());
      if (!g || !mm) { io.print('Syntaxe : Remove-LocalGroupMember -Group "Administrateurs" -Member "nom"\n'); return true; }
      const who = mm[1].trim(); const add = m[1] === 'add';
      const has = g.members.find((x) => low(x) === low(who) || low(x.replace(/^.*\\/, '')) === low(who));
      if (add) { if (has) { io.print(`Add-LocalGroupMember : ${who} est déjà membre du groupe ${g.name}.\n`); return true; } g.members.push(findU(who)?.name || who); }
      else { if (!has) { io.print(`Remove-LocalGroupMember : ${who} n’est pas membre du groupe ${g.name}.\n`); return true; } g.members = g.members.filter((x) => x !== has); }
      ctx.refresh?.(); return done('lu-group-saved', { group: g, added: add ? [who] : [], removed: add ? [] : [has], via: 'ps' });
    }
    // ----- Nom et domaine du PC -----
    if ((m = l.match(/^rename-computer\s+(.*)$/)) && ctx.sys) {
      const nn = m[1].match(/-newname\s+"?([^"\s]+)"?/);
      if (!nn) { io.print('Syntaxe : Rename-Computer -NewName "NOUVEAU-NOM" -Restart\n'); return true; }
      const r = await ctx.sys.rename(line.match(/-newname\s+"?([^"\s]+)"?/i)[1], 'ps');
      if (!r.ok) { io.print(`Rename-Computer : ${r.msg}\n`); return true; }
      io.print(/-restart\b/.test(m[1]) ? 'Redémarrage de l’ordinateur…\n' : `AVERTISSEMENT : les modifications seront prises en compte après le redémarrage de l’ordinateur ${pc.host}.\n`);
      if (/-restart\b/.test(m[1])) { await io.wait(900); ctx.sys.restart('ps'); }
      return true;
    }
    if ((m = l.match(/^add-computer\s+(.*)$/)) && ctx.sys) {
      const dn = m[1].match(/-domainname\s+"?([^"\s]+)"?/);
      if (!dn) { io.print('Syntaxe : Add-Computer -DomainName entreprise.local -Credential ENTREPRISE\\admin.tech -Restart\n'); return true; }
      const cm = line.match(/-credential\s+"?([^"\s]+)"?/i);
      if (!cm) { io.print('Add-Computer : il faut un compte autorisé : -Credential ENTREPRISE\\admin.tech\n'); S.emit('sys-join', { ok: false, reason: 'nocred', via: 'ps' }); return true; }
      io.print(`\nDemande d’informations d’identification pour Windows PowerShell : ${cm[1]}\n(mot de passe tapé ✓)\n`);
      const nn = line.match(/-newname\s+"?([^"\s]+)"?/i);
      if (nn) { const r0 = await ctx.sys.rename(nn[1], 'ps'); if (!r0.ok) { io.print(`Add-Computer : ${r0.msg}\n`); return true; } }
      await io.wait(900);
      const r = await ctx.sys.join(dn[1], cm[1], 'ps');
      if (!r.ok) { io.print(`Add-Computer : Impossible d’ajouter l’ordinateur « ${pc.host} » au domaine « ${dn[1]} ».\n${r.msg}\n`); return true; }
      io.print(/-restart\b/.test(m[1]) ? 'Redémarrage de l’ordinateur…\n' : `AVERTISSEMENT : les modifications seront prises en compte après le redémarrage de l’ordinateur ${pc.host}.\n`);
      if (/-restart\b/.test(m[1])) { await io.wait(900); ctx.sys.restart('ps'); }
      return true;
    }
    if ((/^restart-computer\b/.test(l) || /^shutdown(\.exe)?\s+\/r\b/.test(l)) && ctx.sys) { io.print('Redémarrage de l’ordinateur…\n'); await io.wait(900); ctx.sys.restart(ps ? 'ps' : 'cmd'); return true; }
    if (/^test-computersecurechannel\b/.test(l)) {
      if (!pc.domain) { io.print('Test-ComputerSecureChannel : cet ordinateur n’est pas membre d’un domaine.\n'); return true; }
      const rep = /-repair\b/.test(l);
      if (rep && pc.trustBroken) {
        if (!/-credential\b/.test(l)) { io.print('Test-ComputerSecureChannel : Accès refusé. Ajoute un compte du domaine qui a le droit : -Credential ENTREPRISE\\admin.tech\n'); return done('secure-channel', { repair: true, ok: false, reason: 'nocred' }); }
        await io.wait(800); pc.trustBroken = false; io.print('True\n'); return done('secure-channel', { repair: true, ok: true });
      }
      io.print(pc.trustBroken ? 'False\n' : 'True\n');
      return done('secure-channel', { repair: rep, ok: !pc.trustBroken });
    }
    if (/^nltest\b/.test(l)) {
      if (/\/dsgetdc/.test(l)) { const dn = (l.match(/\/dsgetdc:(\S+)/) || [])[1] || pc.domain || ''; if (!['entreprise.local', 'entreprise'].includes(dn) || (ctx.reachDC && !ctx.reachDC())) { io.print('Échec de la recherche d’un contrôleur de domaine : ERROR_NO_SUCH_DOMAIN\n'); return done('nltest', { ok: false }); } io.print(`           DC : \\\\${pc.dcName || 'SRV-DC01'}.entreprise.local\n      Adresse : \\\\${ctx.dcIp || '?'}\n     Nom dom. : entreprise.local\nLa commande s’est terminée correctement\n`); return done('nltest', { ok: true }); }
      if (/\/sc_verify/.test(l)) { io.print(pc.trustBroken ? 'I_NetLogonControl a échoué : Statut = 5 0x5 ERROR_ACCESS_DENIED\n' : `Flags : b0 HAS_IP  HAS_TIMESERV\nStatut de la connexion du canal approuvé = 0 0x0 NERR_Success\nLa commande s’est terminée correctement\n`); return done('secure-channel', { ok: !pc.trustBroken, nltest: true }); }
      io.print('Ce simulateur connaît : nltest /dsgetdc:entreprise.local et nltest /sc_verify:entreprise.local\n'); return true;
    }
    if (/^gpupdate\b/.test(l) && ctx.gp?.gpupdate) { await ctx.gp.gpupdate(l.replace(/^gpupdate(\.exe)?\s*/, ''), io); return true; }
    if (/^gpresult\b/.test(l) && ctx.gp?.gpresult) { await ctx.gp.gpresult(l.replace(/^gpresult(\.exe)?\s*/, ''), io); return true; }
    if (ctx.more) return ctx.more(line, l, io, ps);
    return false;
  };
}

/* ================================================================
   Le serveur
   ================================================================ */
// Observateur d'événements. logs = { Sécurité: [{ id, level, date, source, cat, text }], Système: [], Application: [] }
export function eventViewerApp({ S, logs, host }) {
  let log = null, filter = null, sel = null;
  const tree = h('div', { class: 'ad-tree' }), list = h('div', { class: 'ad-list ev-list' }), detail = h('div', { class: 'ev-detail' });
  const panes = h('div', { class: 'ad-panes' }, tree, h('div', { class: 'ev-right' }, list, detail));
  const menu = ctxMenu(panes);
  const LOGS = ['Application', 'Sécurité', 'Installation', 'Système', 'Événements transférés'];
  function draw() {
    put(tree, h('div', { class: 'ad-node' + (!log ? ' sel' : '') }, h('span', { class: 'tw' }, '⌄'), h('span', { class: 'ad-lbl', onclick: () => pick(null) }, h('span', { html: I.ev }), h('span', {}, 'Observateur d’événements (local)'))),
      h('div', { class: 'ad-node', style: 'padding-left:11px' }, h('span', { class: 'tw' }, '›'), h('span', { class: 'ad-lbl', onclick: () => S.coach('« Affichages personnalisés » sert à garder des filtres. On veut les « Journaux Windows ».') }, h('span', { html: I.folder }), h('span', {}, 'Affichages personnalisés'))),
      h('div', { class: 'ad-node', style: 'padding-left:11px' }, h('span', { class: 'tw' }, '⌄'), h('span', { class: 'ad-lbl' }, h('span', { html: I.folder }), h('span', {}, 'Journaux Windows'))),
      LOGS.map((n) => h('div', { class: 'ad-node' + (log === n ? ' sel' : ''), style: 'padding-left:20px' }, h('span', { class: 'tw' }, ''), h('span', { class: 'ad-lbl', onclick: () => pick(n) }, h('span', { html: I.ev }), h('span', {}, n)))),
      h('div', { class: 'ad-node', style: 'padding-left:11px' }, h('span', { class: 'tw' }, '›'), h('span', { class: 'ad-lbl', onclick: () => S.coach('Ici, les journaux des applications. On veut les « Journaux Windows ».') }, h('span', { html: I.folder }), h('span', {}, 'Journaux des applications et des services'))));
    if (!log) { put(list, h('div', { class: 'ad-empty' }, 'Ouvre « Journaux Windows », puis un journal (Sécurité, Système…).')); put(detail); return; }
    const all = logs[log] || [];
    const rows = filter ? all.filter((x) => filter.includes(x.id)) : all;
    put(list, h('div', { class: 'ev-bar' }, h('b', {}, log), ` · ${filter ? `Filtré : ID ${filter.join(', ')} · ${rows.length} événement(s)` : `${all.length} événement(s)`}`, h('span', { class: 'grow' }),
      btn('Filtrer le journal actuel…', filterDlg), filter ? btn('Effacer le filtre', () => { filter = null; sel = null; draw(); S.emit('ev-filter', { log, ids: null }); }) : null),
      h('div', { class: 'ad-row head ev5' }, h('span', {}, 'Niveau'), h('span', {}, 'Date et heure'), h('span', {}, 'Source'), h('span', {}, 'ID'), h('span', {}, 'Catégorie')),
      rows.map((x) => h('div', { class: 'ad-row ev5' + (sel === x ? ' sel' : ''), onclick: () => { sel = x; draw(); S.emit('ev-select', { log, ev: x }); } },
        h('span', { class: 'ad-name' }, h('span', { html: ['ko', 'err', 'warn'].includes(x.level) ? I.ko : x.level === 'ok' ? I.ok : I.info }), h('span', {}, { ko: 'Échec de l’audit', ok: 'Succès de l’audit', err: 'Erreur', warn: 'Avertissement' }[x.level] || 'Information')),
        h('span', {}, x.date), h('span', {}, x.source || 'Microsoft Windows security auditing.'), h('span', {}, String(x.id)), h('span', {}, x.cat || ''))));
    put(detail, sel ? [h('b', {}, `Événement ${sel.id}, ${sel.source || 'Microsoft Windows security auditing.'}`), h('pre', { class: 'ev-text' }, sel.text)] : h('p', { class: 'small' }, 'Touche un événement pour lire son détail.'));
  }
  function pick(n) { log = n; filter = null; sel = null; draw(); S.emit('ev-log', { log: n }); }
  function filterDlg() {
    S.emit('ev-filter-open', { log });
    const ids = input('<Tous les ID d’événements>', { onfocus: (e) => { if (/^</.test(e.target.value)) e.target.value = ''; } });
    const close = host.openDialog(winFrame({
      title: 'Filtrer le journal actuel', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Filtrer'), h('span', {}, 'XML')),
        field('Connecté :', h('select', { class: 'win-in' }, h('option', {}, 'À tout moment'))),
        h('p', {}, 'Niveau de l’événement :'), h('div', { class: 'brow' }, ['Critique', 'Avertissement', 'Commentaires', 'Erreur', 'Information'].map((t) => h('label', { class: 'wcheck' }, h('input', { type: 'checkbox' }), ' ', t))),
        field('Inclut/exclut des ID d’événements : entrez les numéros, séparés par des virgules.', ids),
        h('div', { class: 'brow end' }, btn('OK', () => {
          const got = ids.value.split(/[,\s]+/).map((x) => parseInt(x, 10)).filter((x) => x > 0);
          filter = got.length ? got : null; sel = null; close(); draw();
          S.emit('ev-filter', { log, ids: filter });
        }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  draw();
  return { id: 'eventvwr', title: 'Observateur d’événements', short: 'Observateur d’événements', icon: I.ev, menu: 'Outils d’administration Windows', search: ['observateur', 'événements', 'evenements', 'eventvwr', 'journaux'],
    el: winFrame({ title: 'Observateur d’événements', icon: I.ev, cls: 'ad-win', body: h('div', { class: 'win-body' }, panes) }), onOpen: () => draw() };
}

// PowerShell du serveur, avec le module Active Directory (sur le même annuaire que la console).
// dir = modèle de aduc.js ; onChange() rafraîchit la console. extra(line, low, io) pour des commandes en plus.
export function adPowerShell({ S, dir, onChange = () => {}, extra = null, policy = null }) {
  const N = (id) => dir.nodes.find((n) => n.id === id);
  const users = () => dir.nodes.filter((n) => n.kind === 'user');
  const dc = dir.domain.split('.').map((p) => `DC=${p}`).join(',');
  const dn = (n) => { const p = []; for (let x = n; x && x.kind !== 'domain'; x = N(x.parent)) p.push(`${x.kind === 'ou' ? 'OU' : 'CN'}=${x.name}`); return `${p.join(',')},${dc}`; };
  const findUser = (id) => { const t = low(id).replace(/^.*\\/, '').replace(/@.*$/, ''); return users().find((u) => low(u.login) === t) || users().find((u) => low(u.name) === t); };
  const findGroup = (id) => dir.nodes.find((n) => n.kind === 'group' && low(n.name) === low(id));
  const findAny = (id) => findUser(id) || findGroup(id) || dir.nodes.find((n) => n.kind === 'computer' && low(n.name) === low(id).replace(/\$$/, ''));
  const arg = (line, name) => { const m = line.match(new RegExp(`-${name}\\s+("[^"]*"|'[^']*'|\\S+)`, 'i')); return m ? m[1].replace(/^["']|["']$/g, '') : null; };
  const first = (line) => { const m = line.replace(/^\S+\s*/, '').match(/^("[^"]*"|'[^']*'|[^-\s]\S*)/); return m ? m[1].replace(/^["']|["']$/g, '') : null; };
  const ident = (line) => arg(line, 'identity') || first(line);
  const pad = (s, n) => String(s ?? '').padEnd(n);
  const memberOf = (n) => (n.memberOf || []).map(N).filter(Boolean);
  function userBlock(u, props) {
    const rows = [['DistinguishedName', dn(u)], ['Enabled', u.disabled ? 'False' : 'True'], ['GivenName', u.first], ['Name', u.name], ['ObjectClass', 'user'], ['SamAccountName', u.login], ['Surname', u.last], ['UserPrincipalName', `${u.login}@${dir.domain}`]];
    if (props) rows.push(['Department', u.dept || ''], ['Description', u.desc || ''], ['LockedOut', u.locked ? 'True' : 'False'], ['Manager', u.manager ? dn(N(u.manager) || {}) : ''], ['MemberOf', `{${memberOf(u).map((g) => dn(g)).join(', ')}}`], ['OfficePhone', u.phone || ''], ['PasswordExpired', u.expired ? 'True' : 'False'], ['PasswordNeverExpires', u.neverExpires ? 'True' : 'False'], ['Title', u.title || ''], ['HomeDirectory', u.homeDir || ''], ['HomeDrive', u.homeDrive || ''], ['ProfilePath', u.profilePath || '']);
    return `\n${rows.map(([k, x]) => `${pad(k, 21)}: ${x}\n`).join('')}`;
  }
  const out = (io, t) => io.print(t);
  async function onCommand(line, io) {
    if (!line) return;
    const l = line.toLowerCase();
    S.emit('cmd', { line: l, ps: true, srv: true });
    let m;
    if (extra) { const r = await extra(line, l, io); if (r !== false) return; }
    if (l === 'cls' || l === 'clear') return io.clear();
    if (/^import-module\s+activedirectory$/.test(l)) return;
    if (/^get-aduser\b/.test(l)) {
      const props = /-properties\b/.test(l);
      const f = line.match(/-filter\s+(?:"([^"]*)"|'([^']*)'|\{([^}]*)\}|(\*))/i);
      if (f) {
        const expr = (f[1] ?? f[2] ?? f[3] ?? f[4]).trim();
        let list = users();
        if (expr !== '*') {
          const mm = expr.match(/^(\w+)\s+-(eq|like)\s+["']?([^"']*)["']?$/i);
          if (!mm) { out(io, 'Get-ADUser : le filtre n’est pas compris. Exemple : -Filter "Surname -eq \'Martin\'" ou -Filter "Name -like \'*Mar*\'"\n'); return S.emit('ps-ad-error', { cmd: 'get-aduser' }); }
          const key = { name: 'name', surname: 'last', givenname: 'first', samaccountname: 'login', department: 'dept', title: 'title', enabled: 'enabled' }[mm[1].toLowerCase()];
          if (!key) { out(io, `Get-ADUser : la propriété « ${mm[1]} » n’est pas connue de ce simulateur (essaie Name, Surname, GivenName, Department).\n`); return; }
          const re = new RegExp(`^${mm[3].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`, 'i');
          list = list.filter((u) => (key === 'enabled' ? String(!u.disabled) : String(u[key] || '')).match(mm[2].toLowerCase() === 'eq' ? new RegExp(`^${mm[3]}$`, 'i') : re));
        }
        const sb = arg(line, 'searchbase');
        if (sb) list = list.filter((u) => low(dn(u)).endsWith(low(sb)));
        out(io, list.length ? list.map((u) => userBlock(u, props)).join('') : '');
        return S.emit('ps-aduser-filter', { expr, count: list.length, names: list.map((u) => u.name), props });
      }
      const id = ident(line);
      if (!id) { out(io, 'Get-ADUser : précise un compte (Get-ADUser prenom.nom) ou un filtre (-Filter "…").\n'); return; }
      const u = findUser(id);
      if (!u) { out(io, `Get-ADUser : Impossible de trouver un objet avec l’identité « ${id} » sous « ${dc} ».\n`); return S.emit('ps-aduser', { id, found: false }); }
      out(io, userBlock(u, props));
      return S.emit('ps-aduser', { id, found: true, user: u, props });
    }
    if (/^set-aduser\b/.test(l)) {
      const u = findUser(ident(line) || '');
      if (!u) { out(io, `Set-ADUser : Impossible de trouver un objet avec l’identité « ${ident(line)} ».\n`); return; }
      const ch = {};
      for (const [opt, key] of [['department', 'dept'], ['title', 'title'], ['officephone', 'phone'], ['description', 'desc'], ['office', 'office'], ['company', 'company']]) { const x = arg(line, opt); if (x != null) { u[key] = x; ch[key] = x; } }
      const mg = arg(line, 'manager'); if (mg != null) { const g = findUser(mg); if (!g) { out(io, `Set-ADUser : le responsable « ${mg} » est introuvable.\n`); return; } u.manager = g.id; ch.manager = g.id; }
      const cp = line.match(/-changepasswordatlogon\s+\$(true|false)/i); if (cp) { u.mustChange = cp[1].toLowerCase() === 'true'; ch.mustChange = u.mustChange; }
      const ne = line.match(/-passwordneverexpires\s+\$(true|false)/i); if (ne) { u.neverExpires = ne[1].toLowerCase() === 'true'; ch.neverExpires = u.neverExpires; }
      const hd = arg(line, 'homedirectory'), hv = arg(line, 'homedrive'), pp = arg(line, 'profilepath'), sp = arg(line, 'scriptpath');
      if (hv != null) { u.homeDrive = /:$/.test(hv) ? hv.toUpperCase() : `${hv.toUpperCase()}:`; ch.homeDrive = u.homeDrive; }
      if (pp != null) { u.profilePath = pp; ch.profilePath = pp; }
      if (sp != null) { u.script = sp; ch.script = sp; }
      if (hd != null) { const was = u.homeDir; u.homeDir = hd.replace(/%username%/i, u.login); ch.homeDir = u.homeDir; if (!was) S.emit('ad-home-set', { user: u, path: u.homeDir, drive: u.homeDrive || null, ps: true }); }
      onChange();
      return S.emit('ps-setaduser', { user: u, changes: ch });
    }
    if ((m = l.match(/^(unlock|disable|enable)-adaccount\b/))) {
      const u = findAny(ident(line) || '');
      if (!u) { out(io, `${m[1]}-ADAccount : Impossible de trouver un objet avec l’identité « ${ident(line)} ».\n`); return; }
      if (m[1] === 'unlock') u.locked = false; else u.disabled = m[1] === 'disable';
      onChange();
      return S.emit(m[1] === 'unlock' ? 'ad-unlocked' : m[1] === 'disable' ? 'ad-disabled' : 'ad-enabled', { user: u, ps: true });
    }
    if (/^search-adaccount\b/.test(l)) {
      const list = /-lockedout\b/.test(l) ? users().filter((u) => u.locked) : /-accountdisabled\b/.test(l) ? users().filter((u) => u.disabled) : /-passwordneverexpires\b/.test(l) ? users().filter((u) => u.neverExpires) : null;
      if (!list) { out(io, 'Search-ADAccount : précise -LockedOut, -AccountDisabled ou -PasswordNeverExpires.\n'); return; }
      out(io, list.length ? `\n${pad('Name', 22)}${pad('SamAccountName', 22)}LockedOut Enabled\n${pad('----', 22)}${pad('--------------', 22)}--------- -------\n${list.map((u) => `${pad(u.name, 22)}${pad(u.login, 22)}${pad(u.locked ? 'True' : 'False', 10)}${u.disabled ? 'False' : 'True'}\n`).join('')}` : '');
      return S.emit('ps-search', { what: l.match(/-(\w+)/)[1], names: list.map((u) => u.name) });
    }
    if (/^set-adaccountpassword\b/.test(l)) {
      const u = findUser(ident(line) || '');
      if (!u) { out(io, `Set-ADAccountPassword : Impossible de trouver « ${ident(line)} ».\n`); return; }
      const pw = line.match(/convertto-securestring\s+(?:-string\s+)?["']([^"']+)["']/i);
      if (!/-reset\b/.test(l) || !pw) { out(io, 'Exemple : Set-ADAccountPassword -Identity prenom.nom -Reset -NewPassword (ConvertTo-SecureString "Provisoire42!" -AsPlainText -Force)\n'); return; }
      if (!passwordOk(pw[1], u)) { out(io, 'Set-ADAccountPassword : Le mot de passe ne respecte pas les exigences de longueur, de complexité ou d’historique du domaine.\n'); return S.emit('ad-pwd-weak', { where: 'ps' }); }
      u.password = pw[1]; onChange();
      return S.emit('ad-pwd-reset', { user: u, mustChange: u.mustChange, unlocked: false, ps: true });
    }
    if (/^new-adgroup\b/.test(l)) {
      const name = arg(line, 'name') || first(line);
      const SC = { global: 'Globale', domainlocal: 'Domaine local', universal: 'Universelle', 0: 'Domaine local', 1: 'Globale', 2: 'Universelle' };
      const sc = SC[low(arg(line, 'groupscope') || '')];
      const cat = low(arg(line, 'groupcategory') || 'security');
      if (!name || !sc) { out(io, 'Exemple : New-ADGroup -Name GG_COMPTA -GroupScope Global -GroupCategory Security -Path "OU=Groupes,OU=Entreprise,DC=entreprise,DC=local"\n  -GroupScope : Global, DomainLocal ou Universal\n'); return S.emit('ps-ad-error', { cmd: 'new-adgroup' }); }
      if (findGroup(name)) { out(io, `New-ADGroup : Le nom « ${name} » est déjà utilisé.\n`); return; }
      const p = arg(line, 'path');
      const parent = p ? dir.nodes.find((n) => ['ou', 'container'].includes(n.kind) && low(dn(n)) === low(p).replace(/\s*,\s*/g, ',')) : N('users');
      if (!parent) { out(io, `New-ADGroup : Le chemin « ${p} » est introuvable. Vérifie l’orthographe (OU=…,OU=…,DC=entreprise,DC=local).\n`); return S.emit('ps-ad-error', { cmd: 'new-adgroup', path: p }); }
      const g = { id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, kind: 'group', parent: parent.id, name, desc: arg(line, 'description') || '', scope: sc, gtype: cat === 'distribution' ? 'Distribution' : 'Sécurité', memberOf: [] };
      dir.nodes.push(g); onChange();
      return S.emit('ad-group-created', { group: g, ps: true });
    }
    if (/^remove-adgroup\b/.test(l)) {
      const g = findGroup(ident(line) || '');
      if (!g) { out(io, `Remove-ADGroup : Impossible de trouver le groupe « ${ident(line)} ».\n`); return; }
      if (['gda', 'gdu'].includes(g.id)) { out(io, 'Remove-ADGroup : Accès refusé (groupe système).\n'); return; }
      dir.nodes = dir.nodes.filter((n) => n !== g);
      dir.nodes.forEach((n) => { if (n.memberOf) n.memberOf = n.memberOf.filter((x) => x !== g.id); });
      onChange();
      return S.emit('ad-deleted', { node: g, ps: true });
    }
    if (/^get-adgroup\b/.test(l)) {
      const g = findGroup(ident(line) || '');
      if (!g) { out(io, `Get-ADGroup : Impossible de trouver un objet avec l’identité « ${ident(line)} ».\n`); return; }
      const SCO = { Globale: 'Global', 'Domaine local': 'DomainLocal', Universelle: 'Universal' };
      out(io, `\nDistinguishedName : ${dn(g)}\nGroupCategory     : ${g.gtype === 'Distribution' ? 'Distribution' : 'Security'}\nGroupScope        : ${SCO[g.scope || 'Globale']}\nName              : ${g.name}\nObjectClass       : group\n`);
      return S.emit('ps-adgroup', { group: g });
    }
    if (/^get-adgroupmember\b/.test(l)) {
      const g = findGroup(ident(line) || '');
      if (!g) { out(io, `Get-ADGroupMember : Impossible de trouver le groupe « ${ident(line)} ».\n`); return; }
      const rec = /-recursive\b/.test(l);
      const direct = dir.nodes.filter((n) => n.memberOf?.includes(g.id));
      const flat = (grp, seen = new Set()) => dir.nodes.filter((n) => n.memberOf?.includes(grp.id)).flatMap((n) => (n.kind === 'group' ? (seen.has(n.id) ? [] : (seen.add(n.id), flat(n, seen))) : [n]));
      const list = rec ? [...new Set(flat(g))] : direct;
      out(io, list.length ? `\n${pad('name', 26)}${pad('objectClass', 12)}SamAccountName\n${pad('----', 26)}${pad('-----------', 12)}--------------\n${list.map((n) => `${pad(n.name, 26)}${pad(n.kind === 'group' ? 'group' : n.kind, 12)}${n.login || n.name}\n`).join('')}` : '');
      return S.emit('ps-groupmember', { group: g, names: list.map((n) => n.name), recursive: rec });
    }
    if ((m = l.match(/^(add|remove)-adgroupmember\b/))) {
      const g = findGroup(ident(line) || '');
      const ms = (arg(line, 'members') || '').split(',').map((x) => x.trim()).filter(Boolean);
      if (!g || !ms.length) { out(io, `Exemple : ${m[1] === 'add' ? 'Add' : 'Remove'}-ADGroupMember -Identity GG_COMPTA -Members prenom.nom\n`); return; }
      for (const x of ms) {
        const n = findAny(x);
        if (!n) { out(io, `${m[1]}-ADGroupMember : Impossible de trouver « ${x} ».\n`); return; }
        if (m[1] === 'add' && n.kind === 'group' && ((g.scope || 'Globale') === 'Globale' ? (n.scope || 'Globale') !== 'Globale' : g.scope === 'Universelle' && n.scope === 'Domaine local')) { out(io, `Add-ADGroupMember : Le groupe « ${n.name} » (${n.scope}) ne peut pas être membre du groupe « ${g.name} » (${g.scope || 'Globale'}). Rappel AGDLP : le groupe GLOBAL va DANS le groupe de DOMAINE LOCAL.\n`); S.emit('ad-nest-refused', { member: n, group: g, ps: true }); return; }
        n.memberOf ||= [];
        if (m[1] === 'add' && !n.memberOf.includes(g.id)) { n.memberOf.push(g.id); S.emit('ad-member-add', { user: n, group: g, ps: true }); }
        if (m[1] === 'remove' && n.memberOf.includes(g.id)) { n.memberOf = n.memberOf.filter((y) => y !== g.id); S.emit('ad-member-remove', { user: n, group: g, ps: true }); }
      }
      onChange();
      return;
    }
    if (/^get-adprincipalgroupmembership\b/.test(l)) {
      const u = findAny(ident(line) || '');
      if (!u) { out(io, `Get-ADPrincipalGroupMembership : Impossible de trouver « ${ident(line)} ».\n`); return; }
      const gs = [...(u.kind === 'user' ? [{ name: 'Utilisateurs du domaine' }] : []), ...memberOf(u)];
      out(io, `\n${gs.map((g) => `name           : ${g.name}\n`).join('\n')}`);
      return S.emit('ps-membership', { obj: u, names: gs.map((g) => g.name) });
    }
    if (/^get-adcomputer\b/.test(l)) {
      const pcs = dir.nodes.filter((n) => n.kind === 'computer');
      const id = /-filter\b/.test(l) ? null : ident(line);
      const list = id ? pcs.filter((n) => low(n.name) === low(id)) : pcs;
      if (id && !list.length) { out(io, `Get-ADComputer : Impossible de trouver un objet avec l’identité « ${id} ».\n`); return S.emit('ps-adcomputer', { id, found: false }); }
      out(io, list.map((n) => `\nDistinguishedName : ${dn(n)}\nDNSHostName       : ${n.name.toLowerCase()}.${dir.domain}\nEnabled           : ${n.disabled ? 'False' : 'True'}\nName              : ${n.name}\n`).join(''));
      return S.emit('ps-adcomputer', { id, found: true, names: list.map((n) => n.name) });
    }
    if (/^get-addefaultdomainpasswordpolicy\b/.test(l)) {
      const p = policy || dir.policy || {};
      out(io, `\nComplexityEnabled           : ${p.complex === false ? 'False' : 'True'}\nDistinguishedName           : ${dc}\nLockoutDuration             : 00:${String(p.lockDur ?? 30).padStart(2, '0')}:00\nLockoutObservationWindow    : 00:${String(p.lockWin ?? 30).padStart(2, '0')}:00\nLockoutThreshold            : ${p.lockAt ?? 0}\nMaxPasswordAge              : ${p.maxAge ?? 42}.00:00:00\nMinPasswordAge              : ${p.minAge ?? 1}.00:00:00\nMinPasswordLength           : ${p.minLen ?? 7}\nPasswordHistoryCount        : ${p.history ?? 24}\n`);
      return S.emit('ps-pwdpolicy', { policy: p });
    }
    if (/^(get-help|help)\b/.test(l)) return out(io, 'Commandes Active Directory de ce simulateur :\n  Get-ADUser, Set-ADUser, Unlock-ADAccount, Disable-ADAccount, Enable-ADAccount, Search-ADAccount,\n  Set-ADAccountPassword, Get-ADGroupMember, Add-ADGroupMember, Remove-ADGroupMember,\n  Get-ADPrincipalGroupMembership, Get-ADComputer, Get-ADDefaultDomainPasswordPolicy\n');
    out(io, `${line.split(/\s+/)[0]} : Le terme « ${line.split(/\s+/)[0]} » n’est pas reconnu comme nom d’applet de commande, fonction, fichier de script ou programme exécutable.\n`);
  }
  const con = createCmd({ user: 'Administrateur', onCommand, ps: true });
  return { app: { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: con.el, search: ['powershell', 'windows powershell'] }, con, run: { powershell: 'ps' } };
}

// Un seul bureau de serveur avec plusieurs consoles. parts = [(host) => ({ app, run })]
export function serverDesk(S, parts, opts = {}) {
  let real = null;
  const host = { openDialog: (el) => real.openDialog(el), show: (...a) => real.show(...a), closeApp: (id) => real.closeApp(id) };
  const built = parts.map((p) => p(host));
  real = shell({ S, apps: built.map((b) => b.app), run: Object.assign({}, ...built.map((b) => b.run || {}), opts.run || {}), server: true, start: 'srvmgr', ...opts, run: Object.assign({}, ...built.map((b) => b.run || {}), opts.run || {}) });
  S.setInput = (t) => { const ps = built.find((b) => b.con); if (ps) { real.show('ps', 'hint'); ps.con.setInput(t); } };
  return { el: real.el, desk: real, host, built };
}
