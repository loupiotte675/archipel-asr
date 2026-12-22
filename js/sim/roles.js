// L'assistant « Ajout de rôles et de fonctionnalités » du Gestionnaire de serveur, et ses commandes PowerShell
// (Get-WindowsFeature, Install-WindowsFeature). Réutilisable par toutes les îles serveur. Tout est inventé.
// srv = { host, roles: Set(['ad-ds', …]) }   Évènements : role-wiz { step }  role-add { role, tools, restart, via: 'wizard'|'ps' }
import { h } from '../ui.js';
import { winFrame } from './win.js';

export const ROLES = [
  ['ad-ds', 'Services AD DS', 'AD-Domain-Services'], ['dhcp', 'Serveur DHCP', 'DHCP'], ['dns', 'Serveur DNS', 'DNS'],
  ['fs', 'Services de fichiers et de stockage', 'FS-FileServer'], ['hyperv', 'Hyper-V', 'Hyper-V'], ['print', 'Services d’impression et de numérisation de document', 'Print-Services'],
  ['wsus', 'Services WSUS (Windows Server Update Services)', 'UpdateServices'], ['iis', 'Serveur Web (IIS)', 'Web-Server'],
  ['fsrm', 'Gestionnaire de ressources du serveur de fichiers', 'FS-Resource-Manager'], ['dfs', 'Espaces de noms DFS', 'FS-DFS-Namespace'], ['wsb', 'Fonctionnalité : Sauvegarde Windows Server', 'Windows-Server-Backup'],
];
const ICON = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="1" fill="#5b6770"/><path d="M5 8h6M8 5v6" stroke="#fff" stroke-width="2"/></svg>';

export function rolesApp({ S, srv, onAdd = () => {} }) {
  let step = 0, pick = null;
  const body = h('div', { class: 'win-body rl' });
  const STEPS = ['Avant de commencer', 'Type d’installation', 'Sélection du serveur', 'Rôles de serveurs', 'Confirmation'];
  const nav = (n) => { step = n; draw(); S.emit('role-wiz', { step }); };
  function draw() {
    const side = h('div', { class: 'rl-side' }, STEPS.map((t, i) => h('div', { class: i === step ? 'on' : '' }, t)));
    let main;
    if (step === 0) main = [h('h3', {}, 'Avant de commencer'), h('p', {}, 'Cet assistant installe des rôles (Hyper-V, DHCP, DNS…) sur un serveur. Vérifie que le serveur a une adresse IP fixe et ses mises à jour.')];
    else if (step === 1) main = [h('h3', {}, 'Type d’installation'), h('label', { class: 'wradio' }, h('input', { type: 'radio', name: 'rl-t', checked: true }), ' Installation basée sur un rôle ou une fonctionnalité')];
    else if (step === 2) main = [h('h3', {}, 'Sélection du serveur'), h('div', { class: 'wrow sel' }, h('b', {}, srv.host), h('span', {}, '  ' + (srv.ip || '')))];
    else if (step === 3) main = [h('h3', {}, 'Rôles de serveurs'), h('p', { class: 'small' }, 'Coche le rôle à installer.'),
      ...ROLES.map(([id, t]) => { const has = srv.roles.has(id) && !(srv.noTools && srv.noTools.has(id)); const c = h('input', { type: 'checkbox', checked: has || pick === id, disabled: has, 'aria-label': t, onchange: () => { pick = c.checked ? id : null; } }); return h('label', { class: 'wcheck' + (has ? ' off' : '') }, c, ` ${t}${has ? ' (Installé)' : ''}`); })];
    else { const t = ROLES.find((r) => r[0] === pick); const tools = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Inclure les outils de gestion' }); const rs = h('input', { type: 'checkbox', 'aria-label': 'Redémarrer automatiquement le serveur de destination, si nécessaire' });
      main = [h('h3', {}, 'Confirmation'), t ? h('p', {}, `Rôle à installer : ${t[1]}`) : h('p', { class: 'bad' }, 'Aucun rôle choisi : reviens à « Rôles de serveurs ».'), h('label', { class: 'wcheck' }, tools, ' Inclure les outils de gestion'), h('label', { class: 'wcheck' }, rs, ' Redémarrer automatiquement le serveur de destination, si nécessaire'),
        h('button', { class: 'wbtn def', type: 'button', disabled: !t, onclick: () => { srv.roles.add(pick); srv.noTools = srv.noTools || new Set(); if (tools.checked) srv.noTools.delete(pick); else srv.noTools.add(pick); const id = pick; pick = null; step = 0; draw(); S.coach?.(`Installation de « ${t[1]} » terminée ✓${rs.checked ? ' Le serveur a redémarré.' : ' Un redémarrage peut être demandé.'}`); onAdd(id); S.emit('role-add', { role: id, tools: tools.checked, restart: rs.checked, via: 'wizard' }); } }, 'Installer')]; }
    body.replaceChildren(h('div', { class: 'rl-wrap' }, side, h('div', { class: 'rl-main' }, ...main)),
      h('div', { class: 'rl-bar' }, h('button', { class: 'wbtn', type: 'button', disabled: step === 0, onclick: () => nav(step - 1) }, '< Précédent'), step < 4 ? h('button', { class: 'wbtn def', type: 'button', onclick: () => { if (step === 3 && !pick) { S.coach?.('Coche d’abord le rôle à installer.'); return; } nav(step + 1); } }, 'Suivant >') : null));
  }
  draw();
  return { id: 'roles', title: 'Assistant Ajout de rôles et de fonctionnalités', short: 'Ajout de rôles', icon: ICON, el: winFrame({ title: 'Assistant Ajout de rôles et de fonctionnalités', icon: ICON, body }), onOpen: (first) => { if (first) { step = 0; pick = null; draw(); } } };
}

// PowerShell : Get-WindowsFeature / Install-WindowsFeature.
export function rolesCmds({ S, srv, onAdd = () => {} }) {
  return async (line, l, io) => {
    if (!/^(get-windowsfeature|install-windowsfeature|add-windowsfeature)\b/.test(l)) return false;
    const name = (line.match(/-name\s+(\S+)/i)?.[1] || line.split(/\s+/)[1] || '').replace(/["',]/g, '');
    if (/^get-windowsfeature/.test(l)) {
      const list = ROLES.filter((r) => !name || r[2].toLowerCase().includes(name.toLowerCase().replace('*', '')));
      io.print('\nDisplay Name                                   Name                 Install State\n------------                                   ----                 -------------\n' + list.map(([id, t, n]) => `[${srv.roles.has(id) ? 'X' : ' '}] ${t.slice(0, 42).padEnd(43)}${n.padEnd(21)}${srv.roles.has(id) ? 'Installed' : 'Available'}`).join('\n') + '\n');
      return true;
    }
    const r = ROLES.find((x) => x[2].toLowerCase() === name.toLowerCase());
    if (!r) { io.print(`Install-WindowsFeature : le nom de fonctionnalité « ${name || '?'} » est introuvable. Vérifie avec Get-WindowsFeature.\n`); return true; }
    await io.wait(1200);
    const tools = /-includemanagementtools/i.test(line), restart = /-restart/i.test(line); srv.noTools = srv.noTools || new Set();
    const had = srv.roles.has(r[0]) && !(tools && srv.noTools.has(r[0])); srv.roles.add(r[0]); if (tools) srv.noTools.delete(r[0]); else if (!had) srv.noTools.add(r[0]); onAdd(r[0]);
    io.print(`\nSuccess Restart Needed Exit Code      Feature Result\n------- -------------- ---------      --------------\nTrue    ${had ? 'No ' : restart ? 'No ' : 'Yes'}            ${had ? 'NoChangeNeeded' : 'Success       '} {${had ? '' : r[1]}}\n${!had && !restart ? 'AVERTISSEMENT : pour terminer l’installation, redémarre le serveur (ou ajoute -Restart).\n' : ''}${!had && restart ? 'Le serveur redémarre… c’est fait.\n' : ''}`);
    if (!had) S.emit('role-add', { role: r[0], tools, restart, via: 'ps' });
    return true;
  };
}
