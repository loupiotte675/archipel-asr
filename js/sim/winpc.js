// Le PC d'un utilisateur du domaine : invite de commandes (gpupdate, gpresult, net use…) et explorateur « Ce PC ».
// Les commandes en plus se branchent avec `commands` : { nom: async (args, io, low) => … }.
import { h } from '../ui.js';
import { createCmd } from './cmd.js';
import { winFrame, desktop, ICONS } from './win.js';
import { shell } from './shell.js';

const DRIVE = '<svg width="34" height="34" viewBox="0 0 34 34"><rect x="3" y="10" width="28" height="14" rx="2" fill="#c9d1d8" stroke="#7d8790"/><rect x="5" y="19" width="24" height="3" fill="#9aa5ae"/><circle cx="27" cy="14" r="1.5" fill="#3ddc72"/></svg>';
const NETDRIVE = '<svg width="34" height="34" viewBox="0 0 34 34"><rect x="3" y="6" width="28" height="14" rx="2" fill="#c9d1d8" stroke="#7d8790"/><rect x="5" y="15" width="24" height="3" fill="#9aa5ae"/><path d="M17 20v5M9 28h16" stroke="#2d7dd2" stroke-width="2.4"/><circle cx="17" cy="28" r="2.6" fill="#2d7dd2"/></svg>';
const NETDRIVE_X = NETDRIVE.replace('</svg>', '<circle cx="27" cy="26" r="5" fill="#c42b1c"/><path d="M25 24l4 4M29 24l-4 4" stroke="#fff" stroke-width="1.5"/></svg>');
const PRINTER = '<svg width="34" height="34" viewBox="0 0 34 34"><rect x="9" y="4" width="16" height="9" fill="#fff" stroke="#7d8790"/><rect x="3" y="12" width="28" height="12" rx="2" fill="#5b6770"/><rect x="9" y="20" width="16" height="10" fill="#fff" stroke="#7d8790"/><circle cx="27" cy="16" r="1.4" fill="#3ddc72"/></svg>';
export const PC_ICONS = { DRIVE, NETDRIVE, PRINTER };

/*
 pc = { host, user, domain: 'ENTREPRISE', drives: [{ letter, label, path, files: [] }], printers: [{ name, default }] }
 apps : quelles fenêtres sur le bureau ('cmd', 'explorer')
*/
export function winPC({ S, pc, commands = {}, apps = ['cmd', 'explorer'], start = 'cmd', extraApps = [], openPath = null, desk: deskOpts = null }) {
  // ---------- Invite de commandes ----------
  async function onCommand(line, io) {
    if (!line) return;
    const low = line.toLowerCase().replace(/\s+/g, ' ');
    const [name, ...rest] = low.split(' ');
    const args = rest.join(' ');
    S.emit('cmd', { line: low });
    const fn = commands[name.replace(/\.exe$/, '')];
    if (fn) return fn(args, io, low);
    if (low === 'cls') return io.clear();
    if (low === 'hostname') return io.print(pc.host + '\n');
    if (low === 'whoami') return io.print(`${pc.domain.toLowerCase()}\\${pc.user}\n`);
    if (low === 'net use') return netUse(io);
    if (low === 'help' || low === 'aide') return io.print(`Commandes possibles sur ce PC d’entraînement :\n  ${['hostname', 'whoami', 'net use', ...Object.keys(commands)].join(', ')}, cls\n`);
    if (low === 'exit') return io.print('(Dans ce simulateur, la fenêtre reste ouverte pendant la mission.)\n');
    io.print(`'${line.split(/\s+/)[0]}' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n`);
  }
  function netUse(io) {
    S.emit('net-use');
    if (!pc.drives.length) return io.print('Il n’y a aucune entrée dans la liste.\n');
    io.print('De nouvelles connexions seront mémorisées.\n\n\nÉtat         Local     Distant                   Réseau\n\n-------------------------------------------------------------------------------\n');
    for (const d of pc.drives) io.print(`${d.ok === false ? 'Non dispo   ' : 'OK          '} ${d.letter}        ${d.path.padEnd(25)} Microsoft Windows Network\n`);
    io.print('La commande s’est terminée correctement.\n');
  }
  const cmd = createCmd({ user: pc.user, onCommand });

  // ---------- Explorateur « Ce PC » ----------
  const exBody = h('div', { class: 'win-body explorer ex' });
  let where = 'pc';
  const msgArea = h('div');
  function addrBar(text) {
    const inp = h('input', { class: 'ex-addr', value: text, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Barre d’adresse', onfocus: (e) => e.target.select() });
    return h('form', { class: 'addr ex-addrf', onsubmit: (e) => { e.preventDefault(); go(inp.value.trim()); } }, h('span', {}, '🖥️'), inp, h('button', { class: 'ex-go', title: 'Aller' }, '→'));
  }
  async function go(path) {
    if (!path || /^ce pc$/i.test(path)) { where = 'pc'; return drawExplorer(); }
    S.emit('ex-go', { path });
    const r = openPath ? await openPath(path) : { error: 'notfound' };
    if (r.error) {
      S.emit('ex-open', { path, ok: false, error: r.error });
      return showMsg(r.error === 'denied'
        ? [`${path} n’est pas accessible. Vous n’avez peut-être pas l’autorisation d’utiliser cette ressource réseau. Contactez l’administrateur de ce serveur pour savoir si vous disposez des autorisations d’accès.`, 'Accès refusé.']
        : [`Windows ne trouve pas « ${path} ». Vérifiez l’orthographe et réessayez.`]);
    }
    where = { title: path, path, files: [...(r.files || [])], writable: r.writable, net: true };
    drawExplorer();
    S.emit('ex-open', { path, ok: true, writable: r.writable });
  }
  function showMsg(lines) {
    msgArea.replaceChildren(h('div', { class: 'wmsg' }, h('div', { class: 'wmsg-txt' }, h('span', { class: 'wmsg-ico' }, '⛔'), h('div', {}, lines.map((l) => h('p', {}, l)))), h('div', { class: 'brow end' }, h('button', { class: 'wbtn def', onclick: () => msgArea.replaceChildren() }, 'OK'))));
  }
  function drawExplorer() {
    msgArea.replaceChildren();
    if (where === 'pc') {
      const tile = (icon, title, sub, onclick, cls = '') => h('button', { class: 'ex-tile ' + cls, onclick }, h('span', { html: icon }), h('span', { class: 'ex-t' }, h('b', {}, title), sub ? h('span', {}, sub) : null));
      exBody.replaceChildren(
        openPath ? addrBar('Ce PC') : h('div', { class: 'addr' }, '🖥️  › Ce PC'),
        openPath ? h('p', { class: 'tip' }, 'Astuce : tape un chemin réseau dans la barre d’adresse (par exemple \\\\SERVEUR\\Partage), puis Entrée.') : '',
        msgArea,
        h('div', { class: 'ex-sec' }, 'Périphériques et lecteurs (1)'),
        h('div', { class: 'ex-grid' }, tile(DRIVE, 'Disque local (C:)', '112 Go disponibles sur 237 Go', () => S.coach('C’est le disque du PC lui-même. On cherche un lecteur réseau.'))),
        h('div', { class: 'ex-sec' }, `Emplacements réseau (${pc.drives.length})`),
        pc.drives.length ? h('div', { class: 'ex-grid' }, pc.drives.map((d) => tile(d.ok === false ? NETDRIVE_X : NETDRIVE, `${d.label || d.path.split('\\').pop()} (${d.path.split('\\').slice(0, 3).join('\\')}) (${d.letter})`, d.ok === false ? 'Déconnecté' : '', () => openDrive(d), 'net')))
          : h('p', { class: 'tip' }, 'Aucun lecteur réseau pour l’instant.'));
    } else {
      const d = where;
      const files = d.files || ['Dossier partagé.txt'];
      exBody.replaceChildren(
        openPath ? addrBar(d.path) : h('div', { class: 'addr' }, `🖥️  › Ce PC › ${d.label || ''} (${d.path}) (${d.letter})`),
        h('div', { class: 'ex-bar' }, h('button', { class: 'ex-back', onclick: () => { where = 'pc'; drawExplorer(); } }, '← Ce PC'), h('button', { class: 'ex-back', onclick: () => newFolder(d) }, '📁+ Nouveau dossier')),
        msgArea,
        h('div', { class: 'ex-files' }, files.length ? files.map((f) => h('div', { class: 'ex-file' }, h('span', { html: f.includes('.') ? '📄' : ICONS.folder }), f)) : h('p', { class: 'tip' }, 'Ce dossier est vide.')));
    }
  }
  function newFolder(d) {
    if (d.writable === false) { S.emit('ex-write', { path: d.path, ok: false }); return showMsg(['Accès au dossier refusé', 'Vous devez disposer d’une autorisation pour effectuer cette action.']); }
    d.files ||= [];
    let n = 'Nouveau dossier', i = 2;
    while (d.files.includes(n)) n = `Nouveau dossier (${i++})`;
    d.files.push(n); drawExplorer();
    S.emit('ex-write', { path: d.path, ok: true });
  }
  function openDrive(d) {
    if (d.ok === false) { S.emit('drive-open', { drive: d, ok: false }); return S.coach(d.why || 'Ce lecteur n’est pas accessible.'); }
    where = d; drawExplorer();
    S.emit('drive-open', { drive: d, ok: true });
  }
  const exWin = winFrame({ title: 'Ce PC', icon: ICONS.folder, body: exBody });
  drawExplorer();

  const list = [
    { id: 'cmd', title: 'Invite de commandes', short: 'Invite de cmd', icon: ICONS.cmd, el: cmd.el, menu: 'Système Windows', search: ['cmd', 'invite', 'commandes'] },
    { id: 'explorer', title: 'Explorateur de fichiers', short: 'Explorateur', icon: ICONS.folder, el: exWin, search: ['explorateur', 'fichiers', 'ce pc'], onOpen: () => { where = 'pc'; drawExplorer(); S.emit('explorer-open', { drives: pc.drives }); } },
    ...extraApps,
  ].filter((a) => apps.includes(a.id) || extraApps.includes(a));
  if (deskOpts) {
    // Nouveau bureau : tout est fermé au départ, on ouvre en cliquant ou au raccourci.
    const desk = shell({ S, apps: list, run: { cmd: 'cmd' }, runAny: openPath ? (t) => { if (!/^\\/.test(t)) return false; desk.show('explorer', 'run'); go(t); return true; } : null, ...deskOpts });
    S.setInput = (t) => { desk.show('cmd', 'hint'); cmd.setInput(t); };
    return { el: desk.el, desk, cmd, pc, refresh: drawExplorer };
  }
  const desk = desktop(list, { start });
  const show = desk.show;
  desk.show = (id) => { show(id); if (id === 'explorer') { where = 'pc'; drawExplorer(); S.emit('explorer-open', { drives: pc.drives }); } };
  // Rebrancher les boutons de la barre des tâches sur la nouvelle fonction show
  desk.el.querySelector('.taskbar').addEventListener('click', (e) => { const b = e.target.closest('.tb-app'); if (b && b.title === 'Explorateur de fichiers') setTimeout(() => { where = 'pc'; drawExplorer(); S.emit('explorer-open', { drives: pc.drives }); }); });
  S.setInput = (t) => { show('cmd'); cmd.setInput(t); };
  return { el: desk.el, desk, cmd, pc, refresh: drawExplorer };
}
