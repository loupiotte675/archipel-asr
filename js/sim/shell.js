// Le bureau Windows 10 complet : chaque mission part d'ici.
// Menu Démarrer, recherche, Exécuter (Windows + R), menu Windows + X, Panneau de configuration.
// Les fenêtres des missions (invite de commandes, Connexions réseau…) sont fermées au départ :
// c'est le joueur qui les ouvre, en cliquant ou avec un raccourci.
import { h } from '../ui.js';
import { winFrame, btn, msgBox, ICONS } from './win.js';

const SVG = {
  run: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="10" rx="1" fill="#fff" stroke="#6b7a86"/><rect x="1" y="3" width="14" height="2.5" fill="#2d7dd2"/><path d="M4 10l2-2-2-2" stroke="#2d7dd2" stroke-width="1.4" fill="none"/></svg>',
  cp: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="11" rx="1" fill="#e6eef5" stroke="#5c7a94"/><rect x="3" y="5" width="4" height="3" fill="#2d7dd2"/><rect x="9" y="5" width="4" height="3" fill="#3a3"/><rect x="3" y="9" width="4" height="2" fill="#f2c94c"/><rect x="9" y="9" width="4" height="2" fill="#c0504d"/></svg>',
  pc: '<svg width="30" height="30" viewBox="0 0 30 30"><rect x="3" y="4" width="24" height="16" rx="1.5" fill="#2a2f35"/><rect x="5" y="6" width="20" height="12" fill="#5fb3ee"/><rect x="12" y="20" width="6" height="3" fill="#9aa1a8"/><rect x="8" y="23" width="14" height="2" rx="1" fill="#9aa1a8"/></svg>',
  bin: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M8 9h14l-1.5 17h-11z" fill="#e8eef3" stroke="#8a99a6"/><rect x="6" y="6" width="18" height="3" rx="1" fill="#c9d4dc" stroke="#8a99a6"/><path d="M12 12v11M15 12v11M18 12v11" stroke="#9fb0bd"/></svg>',
  gear: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2.2 1.6"/><circle cx="8" cy="8" r="2" fill="none" stroke="#fff" stroke-width="1.4"/></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 14 14"><circle cx="5.5" cy="5.5" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 8.5L13 13" stroke="currentColor" stroke-width="1.6"/></svg>',
  srvmgr: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="1" width="12" height="14" rx="1" fill="#5b6770"/><rect x="4" y="3" width="8" height="2" fill="#cfd6dc"/><rect x="4" y="7" width="8" height="2" fill="#cfd6dc"/><path d="M9 11l2 2 3-4" stroke="#3ddc72" stroke-width="1.6" fill="none"/></svg>',
  admin: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="11" rx="1" fill="#e6eef5" stroke="#5c7a94"/><circle cx="8" cy="7.5" r="3" fill="none" stroke="#5c7a94" stroke-width="1.6" stroke-dasharray="1.6 1.2"/></svg>',
};
export const SHELL_ICONS = SVG;
// L’icône réseau de la barre des tâches : écran + câble ; croix rouge (pas de câble) ; globe barré (pas d’internet).
const TRAY_ICO = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="1" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M6 14h4M8 11v3" stroke="#fff" stroke-width="1.3"/><circle class="x" cx="13.5" cy="13.5" r="4" fill="#c42b1c"/><path class="x" d="M11.8 11.8l3.4 3.4M15.2 11.8l-3.4 3.4" stroke="#fff" stroke-width="1.3"/><circle class="w" cx="13.5" cy="13.5" r="4" fill="#e8a400"/><path class="w" d="M13.5 11v3M13.5 15.4v.4" stroke="#000" stroke-width="1.4"/></svg>`;
const TRAY_TXT = { ok: "Connecté, accès Internet", none: "Non connecté – Aucune connexion disponible", limited: "Pas d’accès à Internet" };

const CATS = [
  { id: 'sys', title: 'Système et sécurité', color: '#2d7dd2', links: ['Vérifier l’état de votre ordinateur', 'Sauvegarder et restaurer (Windows 7)'] },
  { id: 'net', title: 'Réseau et Internet', color: '#3a8f3a', links: [['Afficher l’état et la gestion du réseau', 'nsc'], 'Choisir les options du groupe résidentiel et de partage'] },
  { id: 'hw', title: 'Matériel et audio', color: '#7a5aa8', links: [['Afficher les périphériques et imprimantes', 'printers'], 'Ajouter un périphérique'] },
  { id: 'prog', title: 'Programmes', color: '#b8483c', links: ['Désinstaller un programme'] },
  { id: 'users', title: 'Comptes d’utilisateurs', color: '#2f7f8a', links: [['Modifier le type de compte', 'netplwiz']] },
  { id: 'look', title: 'Apparence et personnalisation', color: '#c07a1a', links: [] },
  { id: 'clock', title: 'Horloge et région', color: '#5c6f80', links: ['Modifier les formats de date, d’heure ou de nombre'] },
  { id: 'ease', title: 'Options d’ergonomie', color: '#2d7dd2', links: ['Laisser Windows suggérer les paramètres', 'Optimiser l’affichage'] },
];
// Pages du Panneau de configuration : [titre, chemin, sections]
const PAGES = {
  net: { title: 'Réseau et Internet', crumbs: ['Réseau et Internet'], sections: [
    { title: ['Centre Réseau et partage', 'nsc'], links: [['Afficher l’état et la gestion du réseau', 'nsc'], 'Se connecter à un réseau', 'Afficher les ordinateurs et les périphériques réseau'] },
    { title: 'Options Internet', links: ['Modifier votre page d’accueil', 'Gérer les modules complémentaires du navigateur', 'Supprimer l’historique de navigation et les cookies'] },
  ] },
  hw: { title: 'Matériel et audio', crumbs: ['Matériel et audio'], sections: [
    { title: ['Périphériques et imprimantes', 'printers'], links: ['Ajouter un périphérique', 'Paramètres de la souris', ['Gestionnaire de périphériques', 'devmgmt']] },
    { title: 'Son', links: ['Régler le volume du système'] },
    { title: 'Options d’alimentation', links: ['Modifier les paramètres d’économie d’énergie'] },
  ] },
  sys: { title: 'Système et sécurité', crumbs: ['Système et sécurité'], sections: [
    { title: 'Sécurité et maintenance', links: ['Vérifier l’état de votre ordinateur et résoudre les problèmes'] },
    { title: ['Pare-feu Windows Defender', 'firewall'], links: ['Vérifier l’état du pare-feu'] },
    { title: ['Chiffrement de lecteur BitLocker', 'bitlocker'], links: [['Gérer BitLocker', 'bitlocker']] },
    { title: ['Système', 'sysdm'], links: ['Afficher la quantité de mémoire RAM et la vitesse du processeur', ['Afficher le nom de cet ordinateur', 'sysdm'], ['Paramètres système avancés', 'sysdm']] },
    { title: ['Outils d’administration', 'admin'], links: ['Libérer de l’espace disque', ['Afficher les journaux d’événements', 'eventvwr']] },
  ] },
};

/*
 shell({ S, apps, run, links, user, server })
   apps  : [{ id, title, short, icon, el, menu?: 'Système Windows' | 'Outils d’administration Windows' | null,
              search?: ['mots', …], tile?: true (icône sur le bureau) }]  — toutes fermées au départ
   run   : { 'ncpa.cpl': 'net', cmd: 'cmd', … } ce que comprend la fenêtre Exécuter (valeur = id d'app ou fonction(texte))
   links : { adapters: 'net', printers: 'printers', … } liens du Panneau de configuration qui ouvrent une app
 Évènements : sh-start, sh-search, sh-run-open { via }, sh-run { text, ok }, sh-winx, cp-page { page }, app-open { id, via }
   via = 'menu' (menu Démarrer), 'search', 'run' (Windows + R), 'cp' (Panneau de configuration), 'taskbar', 'desktop', 'winx'
*/
export function shell({ S, apps, run = {}, links = {}, server = false, start = null, runAny = null, tray = null }) {
  const list = [...apps];
  const byId = (id) => list.find((a) => a.id === id);
  const open = new Set();
  let current = null;

  const stage = h('div', { class: 'desk-stage sh-stage' });
  const layers = h('div', { class: 'desk-layers' });
  const icons = h('div', { class: 'sh-icons' });
  const overlay = h('div', { class: 'sh-over', hidden: true });
  const bar = h('div', { class: 'taskbar' });
  bar.addEventListener('contextmenu', (e) => { if (e.target.closest('.tb-start')) return; e.preventDefault(); tbMenu(); });
  const keys = h('div', { class: 'sh-keys' });
  const el = h('div', { class: 'desk sh' }, stage, bar, keys);

  // ---------- Fenêtres ----------
  function show(id, via = 'taskbar') {
    const a = byId(id);
    if (!a) return;
    hideOverlay();
    const first = !open.has(id);
    open.add(id); current = id;
    for (const x of list) x.el.hidden = x.id !== id;
    icons.hidden = true;
    drawBar();
    a.onOpen?.(first, via);
    S.emit('app-open', { id, via, first });
  }
  function closeApp(id) {
    open.delete(id);
    byId(id).el.hidden = true;
    if (current === id) current = null;
    icons.hidden = current != null;
    drawBar();
    S.emit('app-close', { id });
  }
  function minimize(id) { byId(id).el.hidden = true; current = null; icons.hidden = false; drawBar(); }
  function wire(a) {
    a.el.hidden = true;
    const ctl = a.el.querySelector('.win-title .ctl');
    if (!ctl) return;
    const spans = ctl.querySelectorAll('span');
    spans[spans.length - 1].addEventListener('click', (e) => { e.stopPropagation(); closeApp(a.id); });
    if (spans.length > 1) spans[0].addEventListener('click', (e) => { e.stopPropagation(); minimize(a.id); });
  }

  // ---------- Bureau ----------
  function drawIcons() {
    const tile = (svg, label, onclick) => h('button', { class: 'sh-icon', ondblclick: onclick, onclick }, h('span', { html: svg }), h('span', {}, label));
    icons.replaceChildren(
      tile(SVG.pc, 'Ce PC', () => (byId('explorer') ? show('explorer', 'desktop') : S.coach('« Ce PC » montre les disques. Pour cette mission, on a besoin d’autre chose.'))),
      tile(SVG.bin, 'Corbeille', () => S.coach('La corbeille, c’est pour les fichiers supprimés. Rien à faire ici.')),
      ...list.filter((a) => a.tile).map((a) => tile(a.icon, a.title, () => show(a.id, 'desktop'))));
  }

  // ---------- Barre des tâches ----------
  const clock = () => { const d = new Date(); return [d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), d.toLocaleDateString('fr-FR')]; };
  function drawBar() {
    const [t, d] = clock();
    bar.replaceChildren(...[
      h('button', { class: 'tb-start', title: 'Démarrer', 'aria-label': 'Démarrer', html: ICONS.windows, onclick: () => toggleStart(), oncontextmenu: (e) => { e.preventDefault(); winX(); } }),
      h('button', { class: 'tb-search', onclick: () => openSearch() }, h('span', { html: SVG.search }), h('span', { class: 'tb-lbl' }, 'Taper ici pour rechercher')),
      ...list.filter((a) => open.has(a.id)).map((a) => h('button', { class: 'tb-app' + (a.id === current ? ' on' : ''), title: a.title, onclick: () => (a.id === current ? minimize(a.id) : show(a.id, 'taskbar')) }, h('span', { html: a.icon }), h('span', { class: 'tb-lbl' }, a.short || a.title))),
      tray ? h('button', { class: 'tb-net ' + tray.net(), title: TRAY_TXT[tray.net()], 'aria-label': 'Réseau : ' + TRAY_TXT[tray.net()], html: TRAY_ICO, onclick: () => netFlyout() }) : null,
      h('span', { class: 'tb-clock' }, h('span', {}, t), h('span', {}, d))].filter(Boolean));
  }

  // ---------- Menu Démarrer ----------
  function hideOverlay() { overlay.hidden = true; overlay.replaceChildren(); }
  function toggleStart() {
    if (!overlay.hidden && overlay.dataset.kind === 'start') return hideOverlay();
    S.emit('sh-start');
    const folders = {};
    const add = (folder, item) => { (folders[folder] ||= []).push(item); };
    if (byId('explorer')) add('Système Windows', { title: 'Explorateur de fichiers', icon: ICONS.folder, go: () => show('explorer', 'menu') });
    add('Système Windows', { title: 'Ce PC', icon: SVG.pc, go: () => (byId('explorer') ? show('explorer', 'menu') : S.coach('« Ce PC » ne sert pas ici.')) });
    add('Système Windows', { title: 'Exécuter', icon: SVG.run, go: () => openRun('menu') });
    if (!byId('cmd')) add('Système Windows', { title: 'Invite de commandes', icon: ICONS.cmd, go: () => S.coach('L’invite de commandes ne sert pas dans cette mission.') });
    add('Système Windows', { title: 'Panneau de configuration', icon: SVG.cp, go: () => show('control', 'menu') });
    for (const a of list) if (a.menu) add(a.menu, { title: a.title, icon: a.icon, go: () => show(a.id, 'menu') });
    if (server && !byId('eventvwr')) add('Outils d’administration Windows', { title: 'Observateur d’événements', icon: SVG.admin, go: () => S.coach('L’Observateur d’événements montre les journaux. Pas besoin ici.') });
    const opened = new Set();
    let focus = null;
    const listEl = h('div', { class: 'sm-list' });
    function draw() {
      const rows = [];
      const letters = {};
      const top = (server ? [['Accessoires Windows', 'folder'], ['Gestionnaire de serveur', 'app'], ['Microsoft Edge', 'app'], ['Outils d’administration Windows', 'folder'], ['Paramètres', 'settings'], ['Système Windows', 'folder'], ['Windows PowerShell', 'app'], ['Windows PowerShell ISE', 'app']]
        : [['Accessoires Windows', 'folder'], ['Calculatrice', 'app'], ['Microsoft Edge', 'app'], ['Outils d’administration Windows', 'folder'], ['Outlook', 'app'], ['Paramètres', 'settings'], ['Système Windows', 'folder'], ['Windows PowerShell', 'folder'], ['Word', 'app']])
        .filter(([n, k]) => k !== 'folder' || folders[n] || n === 'Accessoires Windows');
      for (const f of Object.keys(folders)) if (!top.some(([n]) => n === f)) top.push([f, 'folder']);
      for (const a of list) if (a.top && !top.some(([n]) => n === a.title)) top.push([a.title, 'app']);
      top.sort((p, q) => p[0].localeCompare(q[0], 'fr'));
      for (const [name, kind] of top) {
        const L = name[0];
        if (!letters[L]) { letters[L] = 1; rows.push(h('div', { class: 'sm-letter' }, L)); }
        if (kind === 'app') { const real = list.find((x) => x.title === name); if (!real && name === 'Windows PowerShell ISE') continue; rows.push(h('button', { class: 'sm-item', onclick: () => (real ? show(real.id, 'menu') : S.coach(`« ${name} » ne sert pas pour cette mission.`)) }, h('span', { class: 'sm-ico', html: real ? real.icon : '' }), name)); continue; }
        if (kind === 'settings') { rows.push(h('button', { class: 'sm-item', onclick: () => (byId('settings') ? show('settings', 'menu') : byId('wifi') ? show('wifi', 'menu') : byId('about') ? show('about', 'menu') : S.coach('Les « Paramètres » existent aussi, mais les techniciens utilisent surtout le Panneau de configuration (dans « Système Windows »).')) }, h('span', { class: 'sm-ico', html: SVG.gear }), name)); continue; }
        const isOpen = opened.has(name);
        rows.push(h('button', { class: 'sm-item sm-folder', 'data-f': name, onclick: () => { if (isOpen) opened.delete(name); else { opened.add(name); focus = name; } draw(); } }, h('span', { class: 'sm-ico fold' }, '📁'), name, h('span', { class: 'sm-chev' }, isOpen ? '˄' : '˅')));
        if (isOpen) {
          const items = folders[name] || [{ title: 'Bloc-notes', icon: '', go: () => S.coach('Le Bloc-notes ne sert pas ici.') }, { title: 'Paint', icon: '', go: () => S.coach('Paint ne sert pas ici.') }];
          for (const it of items) rows.push(h('button', { class: 'sm-item sm-sub', onclick: () => it.go() }, h('span', { class: 'sm-ico', html: it.icon || '' }), it.title));
        }
      }
      listEl.replaceChildren(...rows);
      const fe = focus && [...listEl.querySelectorAll('[data-f]')].find((x) => x.dataset.f === focus);
      if (fe) listEl.scrollTop += fe.getBoundingClientRect().top - listEl.getBoundingClientRect().top - 4;
      focus = null;
    }
    draw();
    overlay.dataset.kind = 'start';
    overlay.replaceChildren(h('div', { class: 'sm' },
      h('div', { class: 'sm-strip' }, h('span', {}, '☰'), h('span', { class: 'grow' }), h('span', { title: 'Paramètres', html: SVG.gear }), h('span', { title: 'Marche/Arrêt' }, '⏻')),
      listEl));
    overlay.hidden = false;
  }

  // ---------- Recherche ----------
  function openSearch() {
    S.emit('sh-search');
    const entries = [
      { title: 'Panneau de configuration', sub: 'Application', icon: SVG.cp, words: ['panneau', 'configuration', 'control'], go: () => show('control', 'search') },
      { title: 'Exécuter', sub: 'Application', icon: SVG.run, words: ['executer', 'exécuter', 'run'], go: () => openRun('search') },
      ...list.filter((a) => a.search).map((a) => ({ title: a.title, sub: 'Application', icon: a.icon, words: a.search, go: () => show(a.id, 'search') })),
    ];
    const res = h('div', { class: 'sr-res' });
    const inp = h('input', { class: 'sr-in', placeholder: 'Taper ici pour rechercher', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    function upd() {
      const q = norm(inp.value);
      if (!q) { res.replaceChildren(h('p', { class: 'sr-tip' }, 'Tape le nom d’une application. Par exemple : panneau, invite…')); return; }
      const found = entries.filter((e) => e.words.some((w) => norm(w).startsWith(q) || q.startsWith(norm(w))) || norm(e.title).includes(q));
      res.replaceChildren(...(found.length
        ? [h('div', { class: 'sr-h' }, 'Meilleur résultat'), ...found.map((e) => h('button', { class: 'sr-item', onclick: () => e.go() }, h('span', { html: e.icon }), h('span', {}, h('b', {}, e.title), h('small', {}, e.sub))))]
        : [h('p', { class: 'sr-tip' }, `Aucun résultat pour « ${inp.value} ».`)]));
    }
    inp.addEventListener('input', upd);
    upd();
    overlay.dataset.kind = 'search';
    overlay.replaceChildren(h('div', { class: 'sm sr' }, res, h('form', { class: 'sr-f', onsubmit: (e) => { e.preventDefault(); res.querySelector('.sr-item')?.click(); } }, h('span', { html: SVG.search }), inp)));
    overlay.hidden = false;
    inp.focus({ preventScroll: true });
  }

  // ---------- Icône réseau (en bas à droite) ----------
  function netFlyout() {
    if (!overlay.hidden && overlay.dataset.kind === 'net') return hideOverlay();
    const s = tray.net();
    S.emit('tray-net', { state: s });
    overlay.dataset.kind = 'net';
    overlay.replaceChildren(h('div', { class: 'net-fly' }, h('div', { class: 'nf-row' }, h('span', { class: 'tb-net ' + s, html: TRAY_ICO }), h('span', {}, h('b', {}, tray.name?.() || 'Ethernet'), h('small', {}, TRAY_TXT[s]))), h('button', { class: 'nf-link', onclick: () => { hideOverlay(); S.coach('Les « Paramètres réseau et Internet » montrent la même chose, en plus joli. Les techniciens vont plutôt dans « Connexions réseau » (ncpa.cpl).'); } }, 'Paramètres réseau et Internet')));
    overlay.hidden = false;
  }

  // ---------- Menu Windows + X (clic droit sur Démarrer) ----------
  function winX(via = 'clic droit') {
    S.emit('sh-winx', { via });
    const no = (t) => () => { hideOverlay(); S.coach(t); };
    const items = [
      ['Applications et fonctionnalités'], ['Options d’alimentation'], ['Observateur d’événements', byId('eventvwr') ? () => show('eventvwr', 'winx') : null], ['Système', byId('sysdm') ? () => show('sysdm', 'winx') : null], ['Gestionnaire de périphériques', byId('devmgmt') ? () => show('devmgmt', 'winx') : null],
      ['Connexions réseau', no('Sur Windows 10 récent, ce menu ouvre l’application « Paramètres », pas la vraie fenêtre « Connexions réseau ». Les techniciens passent par ncpa.cpl ou le Panneau de configuration.')],
      ['Gestion du disque'], ['Gestion de l’ordinateur', byId('compmgmt') ? () => show('compmgmt', 'winx') : null], null, ['Windows PowerShell', byId('ps') ? () => show('ps', 'winx') : null], ['Windows PowerShell (admin)', byId('ps') ? () => show('ps', 'winx') : null], null,
      ['Gestionnaire des tâches', byId('taskmgr') ? () => show('taskmgr', 'winx') : null], ['Paramètres', byId('settings') ? () => show('settings', 'winx') : null], ['Explorateur de fichiers', byId('explorer') ? () => show('explorer', 'winx') : null], ['Rechercher', () => openSearch()], ['Exécuter', () => openRun('winx')], null,
      ['Arrêter ou se déconnecter ›', no('Pas question d’éteindre le PC de l’accueil en pleine journée 😉')], ['Bureau', () => { hideOverlay(); if (current) minimize(current); }],
    ];
    overlay.dataset.kind = 'winx';
    overlay.replaceChildren(h('div', { class: 'wx' }, items.map((it) => (it ? h('button', { onclick: it[1] || no(`« ${it[0]} » ne sert pas pour cette mission.`) }, it[0]) : h('hr')))));
    overlay.hidden = false;
  }

  // ---------- Clic droit sur la barre des tâches ----------
  function tbMenu() {
    if (!overlay.hidden && overlay.dataset.kind === 'tbm') return hideOverlay();
    S.emit('sh-tbmenu');
    const no = (t) => () => { hideOverlay(); S.coach(t); };
    overlay.dataset.kind = 'tbm';
    overlay.replaceChildren(h('div', { class: 'wx tbm' }, [['Barres d’outils ›'], ['Rechercher ›'], null, ['Gestionnaire des tâches', byId('taskmgr') ? () => { hideOverlay(); show('taskmgr', 'menu'); } : null], null, ['Verrouiller la barre des tâches'], ['Paramètres de la barre des tâches']]
      .map((it) => (it ? h('button', { onclick: it[1] || no(`« ${it[0]} » ne sert pas pour cette mission.`) }, it[0]) : h('hr')))));
    overlay.hidden = false;
  }

  // ---------- Exécuter (Windows + R) ----------
  function openRun(via) {
    hideOverlay();
    S.emit('sh-run-open', { via });
    const inp = h('input', { class: 'run-in', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Ouvrir' });
    const go = () => {
      const text = inp.value.trim();
      if (!text) return;
      close();
      const key = text.toLowerCase().replace(/\.exe$/, '');
      const target = run[key] ?? run[text.toLowerCase()];
      if (typeof target === 'function') { S.emit('sh-run', { text, ok: true }); return target(text); }
      if (target && byId(target)) { S.emit('sh-run', { text, ok: true, target }); return show(target, 'run'); }
      if (runAny && runAny(text)) { S.emit('sh-run', { text, ok: true, target: 'any' }); return; }
      if (key === 'control' || key === 'control panel') { S.emit('sh-run', { text, ok: true, target: 'control' }); return show('control', 'run'); }
      S.emit('sh-run', { text, ok: false });
      msgBox(api, { title: text, icon: 'err', text: `Windows ne trouve pas « ${text} ». Vérifiez que vous avez correctement tapé le nom, puis réessayez.` });
    };
    const close = openDialog(winFrame({
      title: 'Exécuter', icon: SVG.run, dialog: true, cls: 'run', onClose: () => close(),
      body: h('form', { class: 'win-body dlg-body', onsubmit: (e) => { e.preventDefault(); go(); } },
        h('div', { class: 'run-top' }, h('span', { class: 'run-ico', html: SVG.run.replace(/16/g, '32') }), h('p', {}, 'Entrez le nom d’un programme, dossier, document ou ressource Internet, et Windows l’ouvrira pour vous.')),
        h('label', { class: 'run-row' }, h('span', {}, 'Ouvrir :'), inp),
        h('div', { class: 'brow end' }, h('button', { class: 'wbtn def', type: 'submit' }, 'OK'), btn('Annuler', () => close()), btn('Parcourir…', () => S.coach('« Parcourir » cherche un fichier sur le disque. Tape plutôt le nom directement.')))),
    }));
    inp.focus({ preventScroll: true });
  }

  // ---------- Clavier (pour faire Windows + R sur un téléphone) ----------
  let winHeld = false, heldTimer = 0;
  function drawKeys() {
    const k = (label, onclick, cls = '') => h('button', { class: 'key ' + cls, onclick }, label);
    keys.replaceChildren(
      h('span', { class: 'k-lbl' }, '⌨️ Clavier'),
      k('⊞ Windows', () => { winHeld = !winHeld; clearTimeout(heldTimer); if (winHeld) heldTimer = setTimeout(() => { winHeld = false; drawKeys(); }, 4000); drawKeys(); }, winHeld ? 'held' : ''),
      k('R', () => letter('r')), k('E', () => letter('e')), k('X', () => letter('x')),
      ...(byId('taskmgr') ? [k('Ctrl + Maj + Échap', () => { winHeld = false; hideOverlay(); show('taskmgr', 'key'); }, 'wide')] : []),
      h('span', { class: 'k-tip' }, winHeld ? 'maintenue… touche une lettre' : ''));
  }
  function letter(l) {
    const held = winHeld;
    winHeld = false; drawKeys();
    if (!held) return S.coach('Seule, cette lettre ne fait rien. Un raccourci, c’est la touche ⊞ Windows ET une lettre en même temps : touche d’abord « ⊞ Windows », puis la lettre.');
    if (l === 'r') return openRun('run-key');
    if (l === 'x') return winX('raccourci');
    if (l === 'e') return byId('explorer') ? show('explorer', 'key') : S.coach('Windows + E ouvre l’Explorateur de fichiers. Il ne sert pas dans cette mission.');
  }

  // ---------- Panneau de configuration ----------
  const cpBody = h('div', { class: 'win-body cp' });
  const hist = [];
  function cpGo(page, push = true) {
    if (push && cpPage) hist.push(cpPage);
    cpPage = page;
    S.emit('cp-page', { page });
    drawCp();
  }
  let cpPage = 'home';
  function linkTo(target, label) {
    if (!target) return () => S.coach(`« ${label} » ne sert pas pour cette mission.`);
    if (target === 'nsc' || PAGES[target] || target === 'home') return () => cpGo(target);
    if (links[target]) return () => { closeApp('control'); show(links[target], 'cp'); };
    return () => S.coach(`« ${label} » ne sert pas pour cette mission.`);
  }
  const a = (item, cls = 'cp-link') => { const [label, target] = Array.isArray(item) ? item : [item, null]; return h('button', { class: cls, onclick: linkTo(target, label) }, label); };
  function cpAddr() {
    const crumbs = cpPage === 'home' ? [] : cpPage === 'nsc' ? ['Réseau et Internet', 'Centre Réseau et partage'] : PAGES[cpPage].crumbs;
    return h('div', { class: 'cp-addr' },
      h('button', { class: 'cp-nav', disabled: !hist.length, onclick: () => { const p = hist.pop(); if (p) cpGo(p, false); } }, '←'),
      h('button', { class: 'cp-nav', onclick: () => cpGo('home') }, '↑'),
      h('div', { class: 'cp-crumbs' }, h('span', { html: SVG.cp }), h('span', {}, ' › Panneau de configuration'), crumbs.map((c) => h('span', {}, ` › ${c}`))));
  }
  function drawCp() {
    if (cpPage === 'home') {
      cpBody.replaceChildren(cpAddr(), h('div', { class: 'cp-main' },
        h('div', { class: 'cp-headrow' }, h('h2', { class: 'cp-h' }, 'Ajuster les paramètres de l’ordinateur'), h('span', { class: 'cp-view' }, 'Afficher par : Catégorie ▾')),
        h('div', { class: 'cp-cats' }, CATS.map((c) => h('div', { class: 'cp-cat' },
          h('span', { class: 'cp-cat-ico', style: `background:${c.color}` }),
          h('div', {}, h('button', { class: 'cp-cat-t', onclick: linkTo(PAGES[c.id] ? c.id : null, c.title) }, c.title), c.links.map((l) => a(l))))))));
    } else if (cpPage === 'nsc') {
      cpBody.replaceChildren(cpAddr(), h('div', { class: 'cp-split' },
        h('div', { class: 'cp-side' }, a(['Page d’accueil du panneau de configuration', 'home']), a(['Modifier les paramètres de la carte', 'adapters']), a('Modifier les paramètres de partage avancés'), a('Options de diffusion multimédia en continu')),
        h('div', { class: 'cp-main' },
          h('h2', { class: 'cp-h' }, 'Afficher les informations de base de votre réseau et configurer des connexions'),
          h('div', { class: 'cp-sec' }, 'Afficher vos réseaux actifs'),
          h('div', { class: 'cp-netbox' },
            h('div', {}, h('b', {}, 'entreprise.local'), h('div', {}, 'Réseau avec domaine')),
            h('div', { class: 'cp-kv' }, h('span', {}, 'Type d’accès :'), h('span', {}, 'Internet'), h('span', {}, 'Connexions :'), a(['Ethernet', null]))),
          h('div', { class: 'cp-sec' }, 'Modifier vos paramètres réseau'),
          a('Configurer une nouvelle connexion ou un nouveau réseau'), a('Résoudre les problèmes'))));
    } else {
      const P = PAGES[cpPage];
      cpBody.replaceChildren(cpAddr(), h('div', { class: 'cp-split' },
        h('div', { class: 'cp-side' }, a(['Page d’accueil du panneau de configuration', 'home']), ...CATS.filter((c) => PAGES[c.id]).map((c) => h('button', { class: 'cp-link' + (c.id === cpPage ? ' on' : ''), onclick: () => cpGo(c.id) }, c.title))),
        h('div', { class: 'cp-main' }, P.sections.map((s) => h('div', { class: 'cp-block' }, a(s.title, 'cp-cat-t'), h('div', {}, s.links.map((l) => a(l))))))));
    }
  }
  const cpWin = winFrame({ title: 'Panneau de configuration', icon: SVG.cp, body: cpBody });
  list.push({ id: 'control', title: 'Panneau de configuration', short: 'Panneau de config.', icon: SVG.cp, el: cpWin, onOpen: (first) => { if (first) { hist.length = 0; cpPage = 'home'; drawCp(); } } });
  drawCp();

  // ---------- Gestionnaire de serveur (sur un serveur, il s'ouvre tout seul à la connexion) ----------
  if (server) {
    const TOOLS = ['Centre d’administration Active Directory', 'DHCP', 'DNS', 'Domaines et approbations Active Directory', 'Gestion de l’impression', 'Gestion du système de fichiers distribués DFS', 'Gestion de l’ordinateur', 'Gestion de stratégie de groupe', 'Gestionnaire de ressources du serveur de fichiers', 'Gestionnaire Hyper-V', 'Modification ADSI', 'Observateur d’événements', 'Services', 'Sites et services Active Directory', 'Utilisateurs et ordinateurs Active Directory', 'Windows PowerShell'];
    const drop = h('div', { class: 'smgr-drop', hidden: true });
    const toggleTools = () => {
      drop.hidden = !drop.hidden;
      if (drop.hidden) return;
      S.emit('smgr-tools');
      drop.replaceChildren(...TOOLS.map((t) => { const real = list.find((x) => x.title === t); return h('button', { class: real ? 'real' : '', onclick: () => { drop.hidden = true; if (real) show(real.id, 'menu'); else S.coach(`« ${t} » ne sert pas pour cette mission.`); } }, t); }));
    };
    const body = h('div', { class: 'win-body smgr', onclick: (e) => { if (!e.target.closest('.smgr-menu')) drop.hidden = true; } },
      h('div', { class: 'smgr-top' },
        h('span', { class: 'smgr-crumb' }, '◂ ▸  Gestionnaire de serveur › ', h('b', {}, 'Tableau de bord')),
        h('span', { class: 'smgr-menu' }, ['Gérer', 'Outils', 'Afficher', 'Aide'].map((t) => h('button', { class: t === 'Outils' ? 'tools' : '', onclick: (e) => { e.stopPropagation(); if (t === 'Outils') toggleTools(); else if (t === 'Gérer' && list.find((x) => x.id === 'roles')) { S.emit('smgr-manage'); show('roles', 'menu'); } else S.coach(`Le menu « ${t} » ne sert pas ici. Les consoles d’administration sont dans « Outils ».`); } }, t)))),
      drop,
      list.find((x) => x.id === 'promo') ? h('button', { class: 'smgr-flag', onclick: () => show('promo', 'menu') }, '🚩 Configuration post-déploiement : Promouvoir ce serveur en contrôleur de domaine') : null,
      h('div', { class: 'smgr-main' },
        h('div', { class: 'smgr-nav' }, ['Tableau de bord', 'Serveur local', 'Tous les serveurs', 'AD DS', 'DNS', 'Services de fichiers et de stockage ▸'].map((t, i) => h('div', { class: i ? '' : 'on', onclick: i === 1 ? () => { if (list.find((x) => x.id === 'local')) show('local', 'menu'); else S.coach('« Serveur local » ne sert pas pour cette mission.'); } : i === 5 ? () => { if (list.find((x) => x.id === 'fsm')) show('fsm', 'menu'); else S.coach('« Services de fichiers et de stockage » ne sert pas pour cette mission.'); } : null }, t))),
        h('div', { class: 'smgr-dash' },
          h('div', { class: 'smgr-welcome' }, 'BIENVENUE DANS GESTIONNAIRE DE SERVEUR'),
          h('div', { class: 'smgr-steps' }, ['Configurer ce serveur local', 'Ajouter des rôles et des fonctionnalités', 'Ajouter d’autres serveurs à gérer', 'Créer un groupe de serveurs', 'Connecter ce serveur aux services cloud'].map((t, i) => h('div', { onclick: i === 1 ? () => { if (list.find((x) => x.id === 'roles')) show('roles', 'menu'); } : null }, h('b', {}, String(i + 1)), t))))));
    list.push({ id: 'srvmgr', title: 'Gestionnaire de serveur', short: 'Gestionnaire de serveur', icon: SVG.srvmgr, el: winFrame({ title: 'Gestionnaire de serveur', icon: SVG.srvmgr, body }) });
  }

  // ---------- Boîtes de dialogue ----------
  function openDialog(dlgEl) { hideOverlay(); const wrap = h('div', { class: 'desk-dialog' }, dlgEl); layers.append(wrap); wrap.scrollIntoView({ block: 'nearest' }); return () => wrap.remove(); }

  stage.append(icons, ...list.map((x) => x.el), overlay, layers);
  stage.addEventListener('click', (e) => { if (!overlay.hidden && !e.composedPath().includes(overlay)) hideOverlay(); });
  list.forEach(wire);
  drawIcons(); drawBar(); drawKeys();
  const api = { el, show, openDialog, closeApp, isOpen: (id) => open.has(id), get current() { return current; }, openRun, toggleStart, refresh: () => drawBar() };
  if (start) show(start, 'start');
  return api;
}
