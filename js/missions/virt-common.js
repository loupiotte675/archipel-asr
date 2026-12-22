// Ingrédients communs de l'île Virtualisation : le serveur hôte SRV-HV01 (Gestionnaire de serveur, assistant
// des rôles, Gestionnaire Hyper-V, PowerShell), les deux chemins (clic = Gestionnaire Hyper-V ; raccourci =
// PowerShell) et les objectifs qui reviennent. Tout est inventé.
import { h, pick, rint } from '../ui.js';
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { serverDesk } from '../sim/winadmin.js';
import { createCmd, PS_ICON } from '../sim/cmd.js';
import { rolesApp, rolesCmds } from '../sim/roles.js';
import { hvHost, mkVM, hyperVManager, hvCmds, fmtMB, STATE } from '../sim/hyperv.js';
import { svVariant, flow } from './support-common.js';
import { exObj } from './telephonie-common.js';

export { h, pick, rint, flow, exObj, mkVM, hvHost, fmtMB, STATE };
export const W_HV = 'Le serveur SRV-HV01 (salle serveur)';
export const SAM = 'Sam Durand';
export const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
export const ex = (S, list) => exercises(S, list).el;
export const tk = (v, cat, subject, message, short, solved, who) => ({ from: who ? who.full : SAM, service: who ? who.service : 'Équipe technique', host: who?.host || 'PC-TECH-01', category: `Virtualisation › ${cat}`, subject, message, short, solved });
export const hvVariant = () => svVariant(6);
export const PATH_HV = { goal: 'Ouvrir le Gestionnaire Hyper-V', clic: ['Gestionnaire de serveur', 'Outils (en haut à droite)', 'Gestionnaire Hyper-V'], raccourci: ['⊞ Windows + R', 'powershell', 'OK', 'Get-VM'] };
export const PATH_ROLE = { goal: 'Installer le rôle Hyper-V', clic: ['Gestionnaire de serveur', 'Gérer', 'Ajouter des rôles et des fonctionnalités', 'Hyper-V', 'Installer'], raccourci: ['⊞ Windows + R', 'powershell', 'Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart'] };
export const hvPath = (goal, clic, ps) => ({ goal, clic: ['Gestionnaire Hyper-V', ...clic], raccourci: ['PowerShell', ...[].concat(ps)] });

// Le serveur hôte. H = hvHost(...) ; extra(line, l, io) = commandes en plus.
export function hvServer({ S, H, extra = null }) {
  const srv = { host: H.host, ip: `${H.lan}.20`, roles: new Set(H.role ? ['hyperv'] : []) };
  const onAdd = (id) => { if (id === 'hyperv') { H.role = true; H.refresh(); } };
  let M = null;
  const parts = [
    () => { M = hyperVManager({ S, H }); return { app: M, run: { 'virtmgmt.msc': 'hyperv' } }; },
    () => ({ app: rolesApp({ S, srv, onAdd }) }),
    () => {
      const rc = rolesCmds({ S, srv, onAdd }); const hc = hvCmds({ S, H });
      const con = createCmd({ user: 'Administrateur', ps: true, onCommand: async (line, io) => {
        if (!line) return; const l = line.toLowerCase(); S.emit('cmd', { line, ps: true });
        for (const f of [extra, rc, hc]) { if (!f) continue; const r = await f(line, l, io); if (r !== false) return; }
        if (/^(get-help|help)\b/.test(l)) { io.print('Commandes Hyper-V de ce simulateur :\n  Get-VM, Start-VM, Stop-VM [-TurnOff|-Save], New-VM, Set-VM, Rename-VM, Remove-VM, Get-VMHost, Set-VMHost\n  Get-VMMemory, Set-VMMemory, Set-VMProcessor, Get-VMSwitch, New-VMSwitch, Get-NetAdapter\n  Get-VMNetworkAdapter, Connect-VMNetworkAdapter, Set-VMNetworkAdapterVlan\n  Checkpoint-VM, Get-VMCheckpoint, Restore-VMCheckpoint, Remove-VMCheckpoint\n  Get-VHD, New-VHD, Resize-VHD, Add-VMHardDiskDrive, Get-VMHardDiskDrive, Set-VMHardDiskDrive, Set-VMDvdDrive\n  Get-VMFirmware, Set-VMFirmware, Export-VM, Import-VM, Enable-VMReplication, Get-VMReplication, Start-VMFailover\n  Get-WindowsFeature, Install-WindowsFeature, Get-Volume\n'); return; }
        io.print(`${line.split(/\s+/)[0]} : Le terme « ${line.split(/\s+/)[0]} » n’est pas reconnu comme nom d’applet de commande. Vérifie l’orthographe (Get-Help liste les commandes).\n`);
      } });
      return { app: { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: con.el, search: ['powershell', 'windows powershell'] }, con, run: { powershell: 'ps' } };
    },
  ];
  const d = serverDesk(S, parts);
  return { ...d, M, H, srv };
}

// ---------- Objectifs et conseils ----------
export const viaHv = (e, v) => (v.route === 'clic' ? e.via === 'gui' : e.via === 'ps');
export const openHv = {
  text: (v) => (v.route === 'clic' ? 'Ouvre le Gestionnaire Hyper-V (Gestionnaire de serveur › Outils).' : 'Ouvre PowerShell avec ⊞ Windows + R › powershell.'),
  solution: (v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Outils › Gestionnaire Hyper-V.' : '⊞ Windows + R › powershell › OK.'),
  hints: [(v) => (v.route === 'clic' ? 'Le Gestionnaire de serveur est ouvert. En haut à droite : le menu « Outils ».' : 'Sous le bureau : « ⊞ Windows » puis « R ».')],
  done: (e, v) => e.type === 'app-open' && (v.route === 'clic' ? e.id === 'hyperv' && ['menu', 'search', 'desktop'].includes(e.via) : e.id === 'ps' && e.via === 'run'),
};
// Un objectif « fais X » : clic = Gestionnaire, raccourci = PowerShell. test(e, v, st) doit être vrai, via du jour.
export const act = (text, clic, ps, test, hint) => ({ text, solution: (v) => (v.route === 'clic' ? (typeof clic === 'function' ? clic(v) : clic) : (typeof ps === 'function' ? ps(v) : ps)), hints: [(v) => (v.route === 'clic' ? hint?.[0] || 'Sélectionne la VM, puis regarde le volet « Actions » à droite.' : hint?.[1] || 'Get-Help liste les commandes Hyper-V.')], done: (e, v, st) => !!e.via && viaHv(e, v) && test(e, v, st) });
export function hvCoach(e, v, st, S) {
  const r = v.route;
  if (e.type === 'smgr-tools' && r === 'clic' && !st.c1) { st.c1 = true; S.coach('Voici les outils du serveur. Choisis « Gestionnaire Hyper-V ».'); return true; }
  if (e.type === 'smgr-tools' && r === 'raccourci') { S.coach('Les outils marchent aussi, mais aujourd’hui on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'sh-run-open' && r === 'clic' && !st.c2) { st.c2 = true; S.coach('Aujourd’hui, on clique : Gestionnaire de serveur › Outils › Gestionnaire Hyper-V.'); return true; }
  if (e.type === 'app-open' && e.id === 'hyperv' && r === 'raccourci') { S.coach('Le Gestionnaire marche aussi, mais aujourd’hui on s’entraîne avec PowerShell : ⊞ Windows + R › powershell.'); return true; }
  if (e.type === 'app-open' && e.id === 'hyperv' && e.first) { S.coach('Voici le Gestionnaire Hyper-V : la liste des VM au milieu, les actions à droite.'); return true; }
  if (e.type === 'app-open' && e.id === 'ps' && e.first && r === 'raccourci') { S.coach('PowerShell est prêt. Get-VM liste les ordinateurs virtuels.'); return true; }
  return false;
}

// Une mission de l'île, avec les valeurs par défaut.
export const vmission = (o) => mission({ island: 'virt', minutes: 11, start: () => 'Aller au serveur →', where: () => W_HV, state: () => ({}), variant: hvVariant, ...o });

// Quelques VM « de fond » de l'entreprise.
export const baseVMs = () => [
  mkVM({ name: 'SRV-DC01', state: 'running', ram: 4096, cpu: 2, cpuUse: 4, ip: '192.168.10.10', auto: 'Start', disks: [{ path: 'D:\\Hyper-V\\SRV-DC01.vhdx', size: 80, used: 31, kind: 'dyn', os: true }] }),
  mkVM({ name: 'SRV-FIC01', state: 'running', ram: 8192, cpu: 4, cpuUse: 9, ip: '192.168.10.12', disks: [{ path: 'D:\\Hyper-V\\SRV-FIC01.vhdx', size: 80, used: 40, kind: 'dyn', os: true }, { path: 'D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx', size: 500, used: 310, kind: 'dyn' }] }),
  mkVM({ name: 'SRV-APP01', state: 'running', ram: 6144, cpu: 2, cpuUse: 12, ip: '192.168.10.14', dyn: true, min: 2048, max: 8192, demand: 4096 }),
  mkVM({ name: 'SRV-TEST01', state: 'off', ram: 4096, cpu: 2, ip: '192.168.10.30' }),
];
