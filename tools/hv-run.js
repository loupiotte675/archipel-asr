// Résolution automatique des missions de l'île Virtualisation (outil de test, pas chargé par l'appli).
// for (const s of ['test-solver','sv-test','sv-run','pl-run','pt-run','m3-run','hv-run']) eval(await (await fetch('/tools/'+s+'.js?'+Date.now())).text()); await GO('virt-z0-hote')
window.HV = {
  r: () => SV.route(),
  vis: (s) => T.vis(s),
  async tools(name) { let tb = T.vis('.smgr-menu .tools')[0]; if (!tb) { await PL.startApp(null, 'Gestionnaire de serveur'); tb = T.vis('.smgr-menu .tools')[0]; } tb.click(); await T.W(120); T.vis('.smgr-drop button').find((b) => b.textContent === name).click(); await T.W(200); },
  async open() { if (HV.r() === 'clic') { if (!T.vis('.hv').length) await HV.tools('Gestionnaire Hyper-V'); } else if (!T.vis('.cmd-body.ps').length) { await T.winR('powershell'); await T.W(300); } },
  async ps(c, ms = 500) { await HV.open(); return T.cmd(c, ms); },
  btn: (t) => T.vis('.hv button').find((b) => b.textContent.trim() === t) || T.vis('.hv button').find((b) => b.textContent.trim().startsWith(t)),
  async click(t) { const b = HV.btn(t); if (!b) throw new Error('hv bouton ' + t); b.click(); await T.W(120); },
  set(aria, val) { const i = T.vis(`.hv [aria-label="${aria}"]`)[0]; if (!i) throw new Error('hv champ ' + aria); if (i.type === 'checkbox' || i.type === 'radio') i.checked = val; else if (i.tagName === 'SELECT') { const o = [...i.options].find((x) => x.value === val || x.text === val) || [...i.options].find((x) => x.text.includes(val)); i.value = o.value; } else i.value = val; i.dispatchEvent(new Event('change', { bubbles: true })); i.dispatchEvent(new Event('input', { bubbles: true })); },
  async vm(name) { const r = T.vis('.hv .hv-tr:not(.head)').find((x) => x.querySelector('b')?.textContent === name); if (!r) throw new Error('vm ' + name); r.click(); await T.W(120); },
  async page(t) { T.vis('.hv-set-nav button').find((b) => b.textContent.startsWith(t)).click(); await T.W(100); },
  async settings(name, page) { await HV.open(); await HV.vm(name); await HV.click('Paramètres…'); if (page) await HV.page(page); },
  async ok() { await HV.click('OK'); },
  // Assistant Nouvel ordinateur virtuel. o = { name, gen, ram, dyn, sw, disk: 'new'|'old'|'later', size, path, existing, iso }
  async wizard(o) { await HV.open(); await HV.click('Nouveau › Ordinateur virtuel…'); HV.set('Nom', o.name); await HV.click('Suivant >'); HV.set(o.gen === 1 ? 'Génération 1' : 'Génération 2', true); await HV.click('Suivant >');
    HV.set('Mémoire de démarrage (Mo)', String(o.ram)); HV.set('Utiliser la mémoire dynamique pour cet ordinateur virtuel', !!o.dyn); await HV.click('Suivant >'); HV.set('Connexion', o.sw || ''); await HV.click('Suivant >');
    HV.set('Disque dur virtuel', o.disk || 'new'); if (o.size) HV.set('Taille (Go)', String(o.size)); if (o.path) HV.set('Emplacement du disque', o.path); if (o.existing) HV.set('Disque existant', o.existing); await HV.click('Suivant >');
    HV.set('Options d’installation', o.iso ? 'iso' : 'later'); if (o.iso) HV.set('Fichier image (.iso)', o.iso); await HV.click('Suivant >'); await HV.click('Terminer'); },
  coach: () => document.querySelector('.coach, .m-coach')?.textContent || '',
};
const tkx = (re) => (__tk.match(re) || [])[1];
Object.assign(SVRUN, {
  'virt-z0-hote': async () => { if (HV.r() === 'clic') await HV.open(); else await HV.ps('Get-VM'); },
  'virt-z0-types': async () => { await HV.open(); },
  'virt-z0-ressources': async () => { if (HV.r() === 'clic') await HV.open(); else await HV.ps('Get-VMHost'); },
  'virt-z0-fichiers': async () => { if (HV.r() === 'clic') { await HV.open(); await HV.vm('SRV-FIC01'); } else await HV.ps('Get-VMHardDiskDrive -VMName SRV-FIC01'); },
  'virt-z0-pourquoi': async () => { await HV.open(); },
  'virt-z0-boss': async () => { if (HV.r() === 'clic') await HV.open(); else { await HV.ps('Get-VMHost'); await HV.ps('Get-VM'); } },
});
HV.manage = async () => { let b = T.vis('.smgr-menu button').find((x) => x.textContent === 'Gérer'); if (!b) { await PL.startApp(null, 'Gestionnaire de serveur'); b = T.vis('.smgr-menu button').find((x) => x.textContent === 'Gérer'); } b.click(); await T.W(200); };
HV.rbtn = async (t) => { T.vis('.rl button').find((b) => b.textContent.trim() === t).click(); await T.W(120); };
HV.role = async (tools = true) => { if (HV.r() === 'clic') { await HV.manage(); for (let i = 0; i < 3; i++) await HV.rbtn('Suivant >'); const c = T.vis('.rl [aria-label="Hyper-V"]')[0]; c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); await HV.rbtn('Suivant >'); const t = T.vis('.rl [aria-label="Inclure les outils de gestion"]')[0]; t.checked = tools; await HV.rbtn('Installer'); await T.W(300); } else { await HV.ps('Install-WindowsFeature -Name Hyper-V' + (tools ? ' -IncludeManagementTools' : '') + ' -Restart', 1800); } };
HV.hostPath = async (p) => { if (HV.r() === 'clic') { await HV.open(); await HV.click('Paramètres Hyper-V…'); HV.set('Disques durs virtuels (dossier par défaut)', p); await HV.ok(); } else await HV.ps('Set-VMHost -VirtualHardDiskPath ' + p); };
HV.act = async (vm, clicBtn, ps) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); await HV.click(clicBtn); } else await HV.ps(ps); };
Object.assign(SVRUN, {
  'virt-z1-prerequis': async () => { if (HV.r() === 'clic') { await HV.manage(); for (let i = 0; i < 3; i++) await HV.rbtn('Suivant >'); } else await HV.ps('Get-WindowsFeature Hyper-V'); },
  'virt-z1-role': async () => { await HV.role(false); await HV.role(true); },
  'virt-z1-decouvrir': async () => { const vm = tkx(/VM (SRV-\w+)/); if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); } else await HV.ps('Get-VMMemory -VMName ' + vm); },
  'virt-z1-demarrer': async () => { await HV.open(); await HV.act('SRV-APP01', 'Éteindre…', 'Stop-VM -Name SRV-APP01 -TurnOff'); await HV.act('SRV-TEST01', 'Démarrer', 'Start-VM -Name SRV-TEST01'); await HV.act('SRV-APP01', 'Démarrer', 'Start-VM -Name SRV-APP01'); await HV.act('SRV-APP01', 'Arrêter…', 'Stop-VM -Name SRV-APP01'); },
  'virt-z1-chemins': async () => { await HV.open(); await HV.hostPath('D:\\Hyper-V'); },
  'virt-z1-boss': async () => { await HV.role(true); await HV.hostPath('D:\\Hyper-V'); },
});
HV.mk = async (o) => { if (HV.r() === 'clic') await HV.wizard(o); else { let c = `New-VM -Name ${o.name} -Generation ${o.gen || 2} -MemoryStartupBytes ${o.ram / 1024}GB`; if (o.sw) c += ' -SwitchName ' + o.sw; if (o.size) c += ` -NewVHDPath D:\\Hyper-V\\${o.name}.vhdx -NewVHDSizeBytes ${o.size}GB`; if (o.existing) c += ' -VHDPath ' + o.existing; await HV.ps(c); if (o.iso) await HV.ps(`Set-VMDvdDrive -VMName ${o.name} -Path ${o.iso}`); } };
HV.del = async (name) => { if (HV.r() === 'clic') { await HV.vm(name); await HV.click('Supprimer…'); const b = T.vis('.hv-dlg button').find((x) => /^Supprimer$/.test(x.textContent.trim())); if (b) { b.click(); await T.W(120); } } else await HV.ps('Remove-VM -Name ' + name + ' -Force'); };
HV.dvd = async (name, iso) => { if (HV.r() === 'clic') { await HV.settings(name, 'Lecteur DVD'); HV.set('Fichier image (.iso)', iso); await HV.ok(); } else await HV.ps(`Set-VMDvdDrive -VMName ${name} -Path ${iso}`); };
HV.start = async (name) => HV.act(name, 'Démarrer', 'Start-VM -Name ' + name);
const ISO = 'D:\\ISO\\WindowsServer2022.iso';
Object.assign(SVRUN, {
  'virt-z2-generation': async () => { const n = tkx(/nommée (SRV-\w+)/); await HV.open(); await HV.mk({ name: n, gen: 1, ram: 1024 }); await HV.del(n); await HV.mk({ name: n, gen: 2, ram: 1024 }); },
  'virt-z2-assistant': async () => { const n = tkx(/créer (SRV-\w+)/); const ram = +tkx(/(\d+) Go de mémoire/) * 1024; const size = +tkx(/disque de (\d+) Go/); await HV.open(); await HV.mk({ name: n, ram: 2048, sw: 'LAN', size }); await HV.del(n); await HV.mk({ name: n, ram, sw: 'LAN', size }); },
  'virt-z2-iso': async () => { const n = tkx(/VM (SRV-\w+)/); await HV.open(); await HV.dvd(n, ISO); await HV.start(n); },
  'virt-z2-existant': async () => { const n = tkx(/Crée la VM (SRV-\w+)/); const tpl = tkx(/(D:\\Modeles\\[\w-]+\.vhdx)/) || [...document.querySelectorAll('*')].map((x) => x.textContent.match(/D:\\Modeles\\[\w-]+\.vhdx/)).find(Boolean)?.[0]; await HV.open(); await HV.mk({ name: n, ram: 4096, sw: 'LAN', disk: 'old', existing: tpl }); await HV.start(n); },
  'virt-z2-connecter': async () => { const n = tkx(/VM (SRV-\w+)/); await HV.open(); await HV.start(n); if (HV.r() === 'clic') { await HV.click('Se connecter…'); } else await HV.ps('Get-VMNetworkAdapter -VMName ' + n); },
  'virt-z2-boss': async () => { const n = tkx(/: (SRV-\w+), génération/); const ram = +tkx(/(\d+) Go de mémoire/) * 1024; const size = +tkx(/disque de (\d+) Go/); await HV.open(); await HV.mk({ name: n, ram, sw: 'LAN', size, iso: ISO }); await HV.start(n); },
});
HV.sw = async (name, type, nic) => { if (HV.r() === 'clic') { await HV.open(); await HV.click('Gestionnaire de commutateur virtuel…'); HV.set('Type de commutateur', type); HV.set('Nom du commutateur', name); if (nic) HV.set('Carte réseau externe', nic); await HV.click('Créer le commutateur virtuel'); await HV.click('Fermer'); } else await HV.ps(`New-VMSwitch -Name ${name} ` + (type === 'external' ? `-NetAdapterName "${nic}"` : `-SwitchType ${type === 'private' ? 'Private' : 'Internal'}`)); };
HV.nic = async (vm, sw, vlan) => { if (HV.r() === 'clic') { await HV.settings(vm, 'Carte réseau'); if (sw !== undefined) HV.set('Commutateur virtuel', sw); if (vlan !== undefined) { HV.set('Activer l’identification LAN virtuelle', !!vlan); HV.set('Identificateur VLAN', String(vlan || '')); } await HV.ok(); } else { if (sw !== undefined) await HV.ps(`Connect-VMNetworkAdapter -VMName ${vm} -SwitchName ${sw}`); if (vlan !== undefined) await HV.ps(vlan ? `Set-VMNetworkAdapterVlan -VMName ${vm} -Access -VlanId ${vlan}` : `Set-VMNetworkAdapterVlan -VMName ${vm} -Untagged`); } };
Object.assign(SVRUN, {
  'virt-z3-types': async () => { if (HV.r() === 'clic') { await HV.open(); await HV.click('Gestionnaire de commutateur virtuel…'); } else await HV.ps('Get-VMSwitch'); },
  'virt-z3-externe': async () => { const sw = tkx(/externe nommé « ([^»]+) »/); const vm = tkx(/la VM (SRV-\w+)/); await HV.open(); await HV.sw('Mauvais', 'external', 'Ethernet 2'); await HV.sw(sw, 'external', 'Ethernet'); await HV.nic(vm, sw); },
  'virt-z3-prive': async () => { const sw = tkx(/privé « ([^»]+) »/); await HV.open(); await HV.sw(sw, 'private'); await HV.nic('LAB-SRV', sw); await HV.nic('LAB-PC', sw); },
  'virt-z3-vlan': async () => { const vm = tkx(/La VM (SRV-\w+)/); const id = +tkx(/VLAN (\d+)/); await HV.open(); await HV.nic(vm, undefined, id + 1); await HV.nic(vm, undefined, id); },
  'virt-z3-debranche': async () => { const vm = tkx(/joindre (SRV-\w+)/); if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); } else await HV.ps('Get-VMNetworkAdapter -VMName ' + vm); await HV.nic(vm, 'LAN'); },
  'virt-z3-boss': async () => { const vm = tkx(/web (SRV-\w+)/); const id = +tkx(/VLAN (\d+)/); await HV.open(); await HV.sw('DMZ', 'external', 'Ethernet 2'); await HV.nic(vm, 'DMZ', id); },
});
HV.addDisk = async (vm, path, size, kind) => { if (HV.r() === 'clic') { await HV.settings(vm, 'Disque dur'); HV.set('Nouveau disque (chemin)', path); HV.set('Taille du nouveau disque (Go)', String(size)); HV.set('Type du nouveau disque', kind); await HV.ok(); } else { await HV.ps(`New-VHD -Path ${path} -SizeBytes ${size}GB ${kind === 'fixed' ? '-Fixed' : '-Dynamic'}`); await HV.ps(`Add-VMHardDiskDrive -VMName ${vm} -Path ${path}`); } };
HV.resize = async (path, size) => { if (HV.r() === 'clic') { await HV.open(); await HV.click('Modifier le disque…'); HV.set('Disque à modifier', path); HV.set('Nouvelle taille (Go)', String(size)); await HV.click('Terminer'); const x = T.vis('.hv-dlg .hv-x')[0]; if (x) { x.click(); await T.W(100); } } else await HV.ps(`Resize-VHD -Path ${path} -SizeBytes ${size}GB`); };
const DATA = 'D:\\Hyper-V\\SRV-FIC01-Donnees.vhdx';
Object.assign(SVRUN, {
  'virt-z4-types': async () => { await HV.open(); if (HV.r() === 'clic') await HV.settings('SRV-SQL01', 'Disque dur'); else await HV.ps('Get-VHD -Path D:\\Hyper-V\\SRV-SQL01-Data.vhdx'); },
  'virt-z4-ajouter': async () => { const p = tkx(/fichier (D:\\Hyper-V\\[\w-]+\.vhdx)/); const vm = tkx(/^(SRV-\w+) a besoin/m) || tkx(/(SRV-\w+) a besoin/); const size = +tkx(/: (\d+) Go, dynamique/); await HV.open(); await HV.addDisk(vm, p, size, 'dyn'); },
  'virt-z4-agrandir': async () => { const size = +tkx(/à (\d+) Go/); await HV.open(); await HV.resize(DATA, 400); await HV.resize(DATA, size); },
  'virt-z4-fixe': async () => { const size = +tkx(/de (\d+) Go pour/); await HV.open(); await HV.addDisk('SRV-SQL01', 'D:\\Hyper-V\\SRV-SQL01-Tmp.vhdx', size, 'dyn'); await HV.addDisk('SRV-SQL01', 'D:\\Hyper-V\\SRV-SQL01-Logs.vhdx', size, 'fixed'); },
  'virt-z4-gen1': async () => { const size = +tkx(/à (\d+) Go/); const p = 'D:\\Hyper-V\\SRV-OLD01.vhdx'; await HV.open(); await HV.resize(p, size); await HV.act('SRV-OLD01', 'Arrêter…', 'Stop-VM -Name SRV-OLD01'); await HV.resize(p, size); await HV.start('SRV-OLD01'); },
  'virt-z4-boss': async () => { const size = +tkx(/données \([^)]*\) à (\d+) Go/); const arch = +tkx(/dynamique de (\d+) Go/); await HV.open(); await HV.resize(DATA, size); await HV.addDisk('SRV-FIC01', 'D:\\Hyper-V\\SRV-FIC01-Archives.vhdx', arch, 'dyn'); if (HV.r() === 'raccourci') await HV.ps('Get-Volume'); },
});
HV.cp = async (vm, name) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); await HV.click('Point de contrôle'); } else await HV.ps(`Checkpoint-VM -Name ${vm} -SnapshotName ${name || 'Avant-MAJ'}`); };
HV.cpRow = (name) => T.vis('.hv .hv-cp').find((r) => r.querySelector('span')?.textContent.includes(name || ''));
HV.applyCp = async (vm, name) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); const r = name ? HV.cpRow(name) : T.vis('.hv .hv-cp')[0]; [...r.querySelectorAll('button')].find((b) => b.textContent === 'Appliquer').click(); await T.W(120); T.vis('.hv-dlg button').find((b) => b.textContent.trim() === 'Appliquer').click(); await T.W(120); } else { let n = name; if (!n) { const o = await HV.ps('Get-VMCheckpoint -VMName ' + vm); n = (o.match(new RegExp(vm + '\\s+(\\S+)')) || [])[1]; } await HV.ps(`Restore-VMCheckpoint -VMName ${vm} -Name ${n}`); } };
HV.delAllCp = async (vm) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); for (let i = 0; i < 9; i++) { const r = T.vis('.hv .hv-box .hv-cp').find((x) => [...x.querySelectorAll('button')].some((b) => b.textContent === 'Supprimer')); if (!r) break; [...r.querySelectorAll('button')].find((b) => b.textContent === 'Supprimer').click(); await T.W(120); } } else await HV.ps(`Remove-VMCheckpoint -VMName ${vm} -Name *`); };
Object.assign(SVRUN, {
  'virt-z5-avant': async () => { const vm = tkx(/sur (SRV-\w+)\./); await HV.open(); await HV.cp(vm); },
  'virt-z5-revenir': async () => { const cp = tkx(/contrôle « ([^»]+) »/); await HV.open(); await HV.applyCp('SRV-APP01', cp); await HV.start('SRV-APP01'); },
  'virt-z5-types': async () => { await HV.open(); if (HV.r() === 'clic') { await HV.settings('SRV-TEST01', 'Points de contrôle'); HV.set('Type de point de contrôle', 'Standard'); await HV.ok(); } else await HV.ps('Set-VM -Name SRV-TEST01 -CheckpointType Standard'); },
  'virt-z5-liste': async () => { if (HV.r() === 'clic') { await HV.open(); await HV.vm('SRV-FIC01'); } else await HV.ps('Get-VMCheckpoint -VMName SRV-FIC01'); },
  'virt-z5-menage': async () => { await HV.open(); await HV.delAllCp('SRV-FIC01'); },
  'virt-z5-boss': async () => { await HV.open(); await HV.cp('SRV-APP01'); await T.W(700); await HV.applyCp('SRV-APP01', HV.r() === 'clic' ? null : 'Avant-MAJ'); await HV.start('SRV-APP01'); await HV.delAllCp('SRV-APP01'); },
});
HV.mem = async (vm, o) => { if (HV.r() === 'clic') { await HV.settings(vm, 'Mémoire'); if (o.ram) HV.set('RAM (Mo)', String(o.ram)); if (o.dyn !== undefined) HV.set('Activer la mémoire dynamique', o.dyn); if (o.min) HV.set('RAM minimale (Mo)', String(o.min)); if (o.max) HV.set('RAM maximale (Mo)', String(o.max)); await HV.ok(); } else { let c = `Set-VMMemory -VMName ${vm}`; if (o.dyn !== undefined) c += ' -DynamicMemoryEnabled ' + (o.dyn ? '$true' : '$false'); if (o.ram) c += ` -StartupBytes ${o.ram}MB`; if (o.min) c += ` -MinimumBytes ${o.min}MB`; if (o.max) c += ` -MaximumBytes ${o.max}MB`; await HV.ps(c); } };
HV.auto = async (vm, a, d) => { if (HV.r() === 'clic') { await HV.settings(vm, 'Action de démarrage automatique'); HV.set('Action de démarrage automatique', a); HV.set('Délai de démarrage (secondes)', String(d)); await HV.ok(); } else await HV.ps(`Set-VM -Name ${vm} -AutomaticStartAction ${a} -AutomaticStartDelay ${d}`); };
Object.assign(SVRUN, {
  'virt-z6-memdyn': async () => { const min = +tkx(/minimum (\d+) Mo/); const max = +tkx(/maximum (\d+) Mo/); await HV.open(); await HV.mem('SRV-TEST01', { dyn: true, min, max }); },
  'virt-z6-avertissement': async () => { await HV.open(); await HV.mem('SRV-APP01', { max: 9000 }); await HV.mem('SRV-APP01', { max: 12288 }); },
  'virt-z6-cpu': async () => { const n = +tkx(/conseille (\d+) processeurs/); await HV.open(); if (HV.r() === 'clic') { await HV.act('SRV-SQL01', 'Arrêter…', ''); await HV.settings('SRV-SQL01', 'Processeur'); HV.set('Nombre de processeurs virtuels', String(n)); await HV.ok(); } else { await HV.ps('Set-VMProcessor -VMName SRV-SQL01 -Count ' + n); await HV.ps('Stop-VM -Name SRV-SQL01'); await HV.ps('Set-VMProcessor -VMName SRV-SQL01 -Count ' + n); } await HV.start('SRV-SQL01'); },
  'virt-z6-auto': async () => { const d = +tkx(/mais (\d+) secondes/); await HV.open(); await HV.auto('SRV-DC01', 'Start', 0); await HV.auto('SRV-APP01', 'Start', d); },
  'virt-z6-gourmand': async () => { if (HV.r() === 'clic') await HV.open(); else await HV.ps('Get-VM'); },
  'virt-z6-boss': async () => { await HV.open(); await HV.start('SRV-RDS01'); if (HV.r() === 'raccourci') await HV.ps('Get-VMHost'); await HV.mem('SRV-RDS01', { ram: 2048, dyn: true, min: 2048, max: 16384 }); await HV.start('SRV-RDS01'); },
});
HV.exp = async (vm) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); await HV.click('Exporter…'); HV.set('Emplacement', 'E:\\Export'); await HV.click('Exporter'); } else await HV.ps(`Export-VM -Name ${vm} -Path E:\\Export`); };
HV.imp = async (path, mode) => { if (HV.r() === 'clic') { await HV.open(); await HV.click('Importer un ordinateur virtuel…'); HV.set('Dossier', path); HV.set('Type d’importation', mode); await HV.click('Terminer'); const x = T.vis('.hv-dlg .hv-x')[0]; if (x) { x.click(); await T.W(100); } } else await HV.ps(`Import-VM -Path ${path}` + (mode === 'copy' ? ' -Copy -GenerateNewId' : mode === 'restore' ? ' -Copy' : '')); };
HV.repl = async (vm) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); await HV.click('Activer la réplication…'); HV.set('Serveur de réplica', 'SRV-HV02'); await HV.click('Terminer'); } else await HV.ps(`Enable-VMReplication -VMName ${vm} -ReplicaServerName SRV-HV02`); };
Object.assign(SVRUN, {
  'virt-z7-exporter': async () => { const vm = tkx(/logiciel de (SRV-\w+)/); await HV.exp(vm); },
  'virt-z7-importer': async () => { const vm = tkx(/E:\\Import\\(SRV-\w+)/); await HV.imp('E:\\Import\\' + vm, 'register'); await HV.imp('E:\\Import\\' + vm, 'copy'); await HV.nic(vm, 'LAN'); await HV.start(vm); },
  'virt-z7-copie': async () => { await HV.imp('E:\\Export\\SRV-APP01', 'register'); await HV.imp('E:\\Export\\SRV-APP01', 'copy'); if (HV.r() === 'clic') { await HV.vm('SRV-APP01 (copie)'); await HV.click('Renommer…'); HV.set('Nouveau nom', 'SRV-APP01-TEST'); await HV.click('OK'); } else await HV.ps('Rename-VM -Name "SRV-APP01 (copie)" -NewName SRV-APP01-TEST'); },
  'virt-z7-replication': async () => { const vm = tkx(/Protéger (SRV-\w+)/) || tkx(/réplication de (SRV-\w+)/); await HV.repl(vm); if (HV.r() === 'raccourci') await HV.ps('Get-VMReplication'); },
  'virt-z7-basculement': async () => { await HV.open(); await HV.act('SRV-APP01', 'Arrêter…', 'Stop-VM -Name SRV-APP01'); if (HV.r() === 'clic') { await HV.vm('SRV-APP01'); await HV.click('Réplication › Basculement planifié…'); } else await HV.ps('Start-VMFailover -VMName SRV-APP01 -Prepare'); },
  'virt-z7-boss': async () => { await HV.repl('SRV-FIC01'); await HV.repl('SRV-APP01'); await HV.exp('SRV-TEST01'); },
});
HV.diskPath = async (vm, path) => { if (HV.r() === 'clic') { await HV.settings(vm, 'Disque dur'); HV.set('Chemin du disque', path); await HV.ok(); } else await HV.ps(`Set-VMHardDiskDrive -VMName ${vm} -Path ${path}`); };
HV.resume = async (vm) => { if (HV.r() === 'clic') { await HV.open(); await HV.vm(vm); await HV.click(HV.btn('Reprendre') ? 'Reprendre' : 'Démarrer'); } else await HV.ps('Start-VM -Name ' + vm); };
Object.assign(SVRUN, {
  'virt-z8-memoire': async () => { await HV.open(); await HV.start('SRV-PAIE01'); await HV.act('SRV-TEST01', 'Arrêter…', 'Stop-VM -Name SRV-TEST01'); await HV.start('SRV-PAIE01'); },
  'virt-z8-vhd': async () => { const vm = tkx(/Depuis, (SRV-\w+)/); await HV.open(); await HV.start(vm); let path; if (HV.r() === 'clic') { await HV.settings(vm, 'Disque dur'); path = [...T.vis('.hv [aria-label="Chemin du disque"]')[0].options].map((o) => o.value).find(Boolean); HV.set('Chemin du disque', path); await HV.ok(); } else { for (const d of ['Anciens', 'Deplaces', 'Archive']) { const o = await HV.ps('Get-ChildItem D:\\Hyper-V\\' + d); if (o.split('Répertoire').pop().includes(vm + '.vhdx')) { path = 'D:\\Hyper-V\\' + d + '\\' + vm + '.vhdx'; break; } } await HV.diskPath(vm, path); } await HV.start(vm); },
  'virt-z8-plein': async () => { await HV.open(); await HV.resume('SRV-FIC01'); await HV.delAllCp('SRV-TEST01'); await HV.resume('SRV-FIC01'); },
  'virt-z8-linux': async () => { const vm = tkx(/J’ai créé (SRV-\w+)/); await HV.open(); await HV.start(vm); if (HV.r() === 'clic') { await HV.click('Se connecter…'); const x = T.vis('.hv-dlg .hv-x')[0]; if (x) { x.click(); await T.W(100); } } await HV.act(vm, 'Éteindre…', `Stop-VM -Name ${vm} -TurnOff`); if (HV.r() === 'clic') { await HV.settings(vm, 'Microprogramme'); HV.set('Modèle', 'MicrosoftUEFICertificateAuthority'); await HV.ok(); } else await HV.ps(`Set-VMFirmware -VMName ${vm} -SecureBootTemplate MicrosoftUEFICertificateAuthority`); await HV.start(vm); },
  'virt-z8-reseau': async () => { const vm = tkx(/^(SRV-\w+) vient/m) || tkx(/(SRV-\w+) vient/); await HV.open(); await HV.nic(vm, 'LAN'); },
  'virt-z8-boss': async () => { await HV.open(); await HV.start('SRV-DC01'); await HV.auto('SRV-DC01', 'Start', 0); await HV.start('SRV-FIC01'); await HV.diskPath('SRV-FIC01', 'D:\\Hyper-V\\Rangement\\SRV-FIC01.vhdx'); await HV.start('SRV-FIC01'); await HV.nic('SRV-WEB01', 'LAN'); },
});
'HV ok';
