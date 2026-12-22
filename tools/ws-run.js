// Résolution automatique des missions de l'île Windows Server (outil de test, pas chargé par l'appli).
// for (const s of ['test-solver','sv-test','sv-run','pl-run','pt-run','m3-run','hv-run','ps-run','ws-run']) eval(await (await fetch('/tools/'+s+'.js?'+Date.now())).text()); await GO('ws-z0-local')
window.WS = {
  r: () => SV.route(),
  W: () => [...document.querySelectorAll('div')].find((x) => x.__ws)?.__ws,
  E: () => [...document.querySelectorAll('div')].find((x) => x.__ws)?.__ps,
  v: () => [...document.querySelectorAll('div')].find((x) => x.__ws)?.__v,
  async tools(name) { let tb = T.vis('.smgr-menu .tools')[0]; if (!tb) { await PL.startApp(null, 'Gestionnaire de serveur'); tb = T.vis('.smgr-menu .tools')[0]; } tb.click(); await T.W(120); const b = T.vis('.smgr-drop button').find((x) => x.textContent === name); if (!b) throw new Error('outil ' + name); b.click(); await T.W(220); },
  async nav(name) { let n = T.vis('.smgr-nav div').find((x) => x.textContent.startsWith(name)); if (!n) { await PL.startApp(null, 'Gestionnaire de serveur'); n = T.vis('.smgr-nav div').find((x) => x.textContent.startsWith(name)); } n.click(); await T.W(220); },
  async manage() { let b = T.vis('.smgr-menu button').find((x) => x.textContent === 'Gérer'); if (!b) { await PL.startApp(null, 'Gestionnaire de serveur'); b = T.vis('.smgr-menu button').find((x) => x.textContent === 'Gérer'); } b.click(); await T.W(200); },
  // Ouvre l'outil de la mission selon le chemin du jour.
  async open(t) {
    if (WS.r() !== 'clic') { if (!T.vis('.cmd-body.ps').length) { await T.winR('powershell'); await T.W(300); } return; }
    if (t === 'local') return WS.nav('Serveur local');
    if (t === 'fsm') return WS.nav('Services de fichiers');
    if (t === 'roles') return WS.manage();
    if (t === 'promo') { T.vis('.smgr-flag')[0].click(); await T.W(200); return; }
    if (t === 'wu') { await WS.nav('Serveur local'); T.vis('.ws-local .ws-link').find((b) => /il y a|instant/.test(b.textContent)).click(); await T.W(200); return; }
    const L = { dhcp: 'DHCP', dns: 'DNS', fsrm: 'Gestionnaire de ressources du serveur de fichiers', dfs: 'Gestion du système de fichiers distribués DFS', sites: 'Sites et services Active Directory', eventvwr: 'Observateur d’événements' };
    return WS.tools(L[t]);
  },
  async ps(c, ms = 450) { if (!T.vis('.cmd-body.ps').length) { if (WS.r() === 'clic') await PL.startApp(null, 'Windows PowerShell'); else await T.winR('powershell'); await T.W(300); } return T.cmd(c, ms); },
  async node(label, i = 0) { const n = T.vis('.ws-tree [data-node]').filter((x) => x.dataset.node.startsWith(label))[i]; if (!n) throw new Error('nœud ' + label); n.click(); await T.W(150); },
  async btn(t, scope = '') { const b = T.vis(`${scope} button`).filter((x) => !x.closest('.ws-dlg')).find((x) => x.textContent.trim() === t) || T.vis(`${scope} button`).filter((x) => !x.closest('.ws-dlg')).find((x) => x.textContent.trim().startsWith(t)); if (!b) throw new Error('bouton ' + t); b.click(); await T.W(180); },
  set(aria, val) { const d = T.vis('.ws-dlg').at(-1) || document; const i = [...d.querySelectorAll(`[aria-label="${aria}"]`)].find((x) => x.offsetParent) || T.vis(`[aria-label="${aria}"]`)[0]; if (!i) throw new Error('champ ' + aria); if (i.type === 'checkbox') i.checked = val; else if (i.tagName === 'SELECT') { const o = [...i.options].find((x) => x.text === val || x.value === val) || [...i.options].find((x) => x.text.includes(val)); i.value = o.value; } else i.value = val; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); },
  async dlg(fields, ok = 'OK') { for (const [k, v] of Object.entries(fields)) WS.set(k, v); const d = T.vis('.ws-dlg').at(-1); const b = [...d.querySelectorAll('button')].find((x) => x.textContent.trim() === ok); if (!b) throw new Error('dlg ' + ok); b.click(); await T.W(180); const m = d.querySelector('.ws-msg'); if (d.offsetParent && m?.textContent) throw new Error('dlg: ' + m.textContent); },
  async role(label, o = {}) { await WS.manage(); for (let i = 0; i < 3; i++) await WS.btn('Suivant >', '.rl'); const c = T.vis(`.rl [aria-label="${label}"]`)[0]; if (!c) throw new Error('rôle ' + label); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); await WS.btn('Suivant >', '.rl'); T.vis('.rl [aria-label="Inclure les outils de gestion"]')[0].checked = o.tools !== false; T.vis('.rl [aria-label="Redémarrer automatiquement le serveur de destination, si nécessaire"]')[0].checked = !!o.restart; await WS.btn('Installer', '.rl'); },
  tk: (re) => (__tk.match(re) || [])[1],
};
const wt = (re) => WS.tk(re);
const SC = (n3) => `192.168.${n3}.0`;
Object.assign(SVRUN, {
  // ---------- Z0 ----------
  'ws-z0-local': async () => { await WS.open('local'); if (WS.r() !== 'clic') { await WS.ps('Get-ComputerInfo'); await WS.ps('Get-NetIPConfiguration'); } },
  'ws-z0-roles': async () => { await WS.open('roles'); if (WS.r() !== 'clic') await WS.ps('Get-WindowsFeature'); },
  'ws-z0-rename': async () => { const n = wt(/Renomme-le (\S+), puis/); await WS.open('local'); if (WS.r() === 'clic') { T.vis('.ws-local .ws-link')[0].click(); await T.W(150); await WS.dlg({ 'Nom de l’ordinateur': n }); await WS.btn('Redémarrer maintenant', '.ws-local'); } else await WS.ps(`Rename-Computer -NewName ${n} -Restart`); },
  'ws-z0-dc': async () => { await WS.open('sites'); if (WS.r() !== 'clic') await WS.ps('Get-ADDomainController -Filter *'); },
  'ws-z0-promote': async () => { await WS.open('promo'); if (WS.r() === 'clic') { WS.set('Mot de passe DSRM', 'Restaur3-Annuaire'); WS.set('Confirmer le mot de passe', 'Restaur3-Annuaire'); await WS.btn('Installer', '.ws-promo'); } else await WS.ps("Install-ADDSDomainController -DomainName entreprise.local -InstallDns -SafeModeAdministratorPassword (ConvertTo-SecureString 'Restaur3-Annuaire' -AsPlainText -Force)"); },
  'ws-z0-boss': async () => { const n = wt(/Renomme-le (\S+) et/); await WS.open('local'); if (WS.r() === 'clic') { await WS.manage(); await WS.nav('Serveur local'); T.vis('.ws-local .ws-link')[0].click(); await T.W(150); await WS.dlg({ 'Nom de l’ordinateur': n }); await WS.btn('Redémarrer maintenant', '.ws-local'); } else { await WS.ps('Get-NetIPConfiguration'); await WS.ps('Get-WindowsFeature'); await WS.ps(`Rename-Computer -NewName ${n} -Restart`); } },
  // ---------- Z1 ----------
  'ws-z1-dhcp': async () => { await WS.open('roles'); if (WS.r() === 'clic') await WS.role('Serveur DHCP'); else await WS.ps('Install-WindowsFeature DHCP -IncludeManagementTools'); },
  'ws-z1-feature': async () => { await WS.open('roles'); if (WS.r() === 'clic') await WS.role('Fonctionnalité : Sauvegarde Windows Server'); else { await WS.ps('Get-WindowsFeature *Backup*'); await WS.ps('Install-WindowsFeature Windows-Server-Backup'); } },
  'ws-z1-list': async () => { await WS.open('roles'); if (WS.r() !== 'clic') await WS.ps('Get-WindowsFeature | Where-Object Installed'); },
  'ws-z1-tools': async () => { await WS.open('roles'); if (WS.r() === 'clic') await WS.role('Serveur DNS'); else await WS.ps('Install-WindowsFeature DNS -IncludeManagementTools'); },
  'ws-z1-print': async () => { await WS.open('roles'); if (WS.r() === 'clic') await WS.role('Services d’impression et de numérisation de document', { restart: true }); else await WS.ps('Install-WindowsFeature Print-Services -IncludeManagementTools -Restart'); },
  'ws-z1-boss': async () => { await WS.open('roles'); if (WS.r() === 'clic') { await WS.role('Serveur DHCP'); await WS.role('Serveur DNS'); await WS.role('Fonctionnalité : Sauvegarde Windows Server'); } else await WS.ps('Install-WindowsFeature DHCP, DNS, Windows-Server-Backup -IncludeManagementTools'); },
  // ---------- Z2 ----------
  'ws-z2-auth': async () => { await WS.open('dhcp'); if (WS.r() === 'clic') await WS.btn('Autoriser'); else { await WS.ps('Get-DhcpServerInDC'); await WS.ps('Add-DhcpServerInDC'); } },
  'ws-z2-scope': async () => { const m = __tk.match(/de 192\.168\.(\d+)\.(\d+) à 192\.168\.\d+\.(\d+)/); const [n3, a, b] = [m[1], m[2], m[3]]; const ip = WS.W().ip; await WS.open('dhcp');
    if (WS.r() === 'clic') { await WS.node('IPv4'); await WS.btn('Nouvelle étendue…'); await WS.dlg({ Nom: 'Etage2', 'Adresse IP de début': `192.168.${n3}.${a}`, 'Adresse IP de fin': `192.168.${n3}.${b}`, 'Routeur (passerelle par défaut)': `192.168.${n3}.1`, 'Serveur DNS': ip }, 'Terminer'); }
    else { await WS.ps(`Add-DhcpServerv4Scope -Name Etage2 -StartRange 192.168.${n3}.${a} -EndRange 192.168.${n3}.${b} -SubnetMask 255.255.255.0`); await WS.ps(`Set-DhcpServerv4OptionValue -ScopeId ${SC(n3)} -Router 192.168.${n3}.1 -DnsServer ${ip} -DnsDomain entreprise.local`); } },
  'ws-z2-excl': async () => { const e = wt(/à 192\.168\.10\.(\d+), mais/); await WS.open('dhcp'); if (WS.r() === 'clic') { await WS.node('Pool d’adresses'); await WS.btn('Nouvelle plage d’exclusion…'); await WS.dlg({ 'Adresse IP de début': '192.168.10.100', 'Adresse IP de fin': `192.168.10.${e}` }, 'Ajouter'); } else await WS.ps(`Add-DhcpServerv4ExclusionRange -ScopeId 192.168.10.0 -StartRange 192.168.10.100 -EndRange 192.168.10.${e}`); },
  'ws-z2-resv': async () => { const n = wt(/L’imprimante (\S+) prend/), ip = wt(/l’adresse (192\.168\.10\.\d+)\./); const mac = WS.W().dhcp.scopes[0].leases.find((l) => l.name === n).mac; await WS.open('dhcp');
    if (WS.r() === 'clic') { await WS.node('Baux d’adresses'); await WS.node('Réservations'); await WS.btn('Nouvelle réservation…'); await WS.dlg({ 'Nom de réservation': n, 'Adresse IP': ip, 'Adresse MAC': mac }, 'Ajouter'); }
    else { await WS.ps('Get-DhcpServerv4Lease -ScopeId 192.168.10.0'); await WS.ps(`Add-DhcpServerv4Reservation -ScopeId 192.168.10.0 -IPAddress ${ip} -ClientId ${mac} -Name ${n}`); } },
  'ws-z2-opts': async () => { const gw = wt(/est en (\d+\.\d+\.\d+\.\d+)\./); await WS.open('dhcp'); if (WS.r() === 'clic') { await WS.node('Options d’étendue'); await WS.btn('Configurer les options…'); await WS.dlg({ '003 Routeur': gw }); } else { await WS.ps('Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0'); await WS.ps(`Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router ${gw}`); } },
  'ws-z2-boss': async () => { const n3 = wt(/étendue 192\.168\.(\d+)\.0/); const ip = WS.W().ip; await WS.open('dhcp');
    if (WS.r() === 'clic') { await WS.btn('Autoriser'); await WS.node(`Étendue [${SC(n3)}]`); await WS.btn('Activer'); await WS.node('Options d’étendue', 1); await WS.btn('Configurer les options…'); await WS.dlg({ '006 Serveurs DNS': ip }); }
    else { await WS.ps('Add-DhcpServerInDC'); await WS.ps(`Set-DhcpServerv4Scope -ScopeId ${SC(n3)} -State Active`); await WS.ps(`Set-DhcpServerv4OptionValue -ScopeId ${SC(n3)} -DnsServer ${ip}`); } },
});
const DZ = 'entreprise.local';
WS.dnsZone = async (z = DZ) => { await WS.node(z); };
Object.assign(SVRUN, {
  // ---------- Z3 ----------
  'ws-z3-a': async () => { const { name: n, ip } = WS.v(); await WS.open('dns');
    if (WS.r() === 'clic') { await WS.dnsZone(); await WS.btn('Nouvel hôte (A)…'); await WS.dlg({ 'Nom (utilise le domaine parent si vide)': n, 'Adresse IP': ip }, 'Ajouter un hôte'); } else await WS.ps(`Add-DnsServerResourceRecordA -ZoneName ${DZ} -Name ${n} -IPv4Address ${ip}`); },
  'ws-z3-cname': async () => { const { alias: a, target: t } = WS.v(); await WS.open('dns');
    if (WS.r() === 'clic') { await WS.dnsZone(); await WS.btn('Nouvel alias (CNAME)…'); await WS.dlg({ 'Nom de l’alias': a, 'Nom de domaine complet (FQDN) pour l’hôte de destination': `${t}.${DZ}` }); } else await WS.ps(`Add-DnsServerResourceRecordCName -ZoneName ${DZ} -Name ${a} -HostNameAlias ${t}.${DZ}`); },
  'ws-z3-rev': async () => { const v = WS.v(); const n = v.name, ip = `192.168.10.${v.last}`; await WS.open('dns');
    if (WS.r() === 'clic') { await WS.node('Zones de recherche inversées'); await WS.btn('Nouvelle zone…'); await WS.dlg({ 'ID réseau (3 premiers octets)': '192.168.10' }, 'Terminer'); await WS.dnsZone(); await WS.btn('Nouvel hôte (A)…'); await WS.dlg({ 'Nom (utilise le domaine parent si vide)': n, 'Adresse IP': ip, 'Créer un pointeur d’enregistrement PTR associé': true }, 'Ajouter un hôte'); }
    else { await WS.ps('Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain'); await WS.ps(`Add-DnsServerResourceRecordA -ZoneName ${DZ} -Name ${n} -IPv4Address ${ip} -CreatePtr`); } },
  'ws-z3-fwd': async () => { const v = WS.v(); const m = [0, v.a, v.b]; await WS.open('dns');
    if (WS.r() === 'clic') { await WS.node('Redirecteurs'); await WS.btn('Modifier…'); await WS.dlg({ 'Adresses IP des redirecteurs (séparées par des virgules)': `${m[1]}, ${m[2]}` }); } else { await WS.ps(`Set-DnsServerForwarder -IPAddress ${m[1]}, ${m[2]}`); await WS.ps('Get-DnsServerForwarder'); } },
  'ws-z3-fix': async () => { const { name: n, ip } = WS.v(); await WS.open('dns');
    if (WS.r() === 'clic') { await WS.dnsZone(); T.vis('.ws-main .ws-row').find((r) => r.firstChild?.textContent === n).click(); await T.W(150); await WS.dlg({ 'Données': ip }, 'Appliquer'); await WS.node(WS.W().host); await WS.btn('Effacer le cache'); }
    else { await WS.ps(`Remove-DnsServerResourceRecord -ZoneName ${DZ} -Name ${n} -RRType A -Force`); await WS.ps(`Add-DnsServerResourceRecordA -ZoneName ${DZ} -Name ${n} -IPv4Address ${ip}`); await WS.ps('Clear-DnsServerCache'); } },
  'ws-z3-boss': async () => { const { ip } = WS.v(); await WS.open('dns');
    if (WS.r() === 'clic') { await WS.dnsZone(); await WS.btn('Nouvel hôte (A)…'); await WS.dlg({ 'Nom (utilise le domaine parent si vide)': 'srv-web01', 'Adresse IP': ip, 'Créer un pointeur d’enregistrement PTR associé': true }, 'Ajouter un hôte'); T.vis('.ws-main .ws-row').find((r) => r.firstChild?.textContent === 'intranet').click(); await T.W(150); await WS.dlg({ 'Données': `srv-web01.${DZ}` }, 'Appliquer'); }
    else { await WS.ps(`Get-DnsServerResourceRecord -ZoneName ${DZ}`); await WS.ps(`Add-DnsServerResourceRecordA -ZoneName ${DZ} -Name srv-web01 -IPv4Address ${ip} -CreatePtr`); await WS.ps(`Remove-DnsServerResourceRecord -ZoneName ${DZ} -Name intranet -RRType CName -Force`); await WS.ps(`Add-DnsServerResourceRecordCName -ZoneName ${DZ} -Name intranet -HostNameAlias srv-web01.${DZ}`); } },
});
Object.assign(SVRUN, {
  // ---------- Z4 ----------
  'ws-z4-fsmo': async () => { await WS.open('sites'); if (WS.r() === 'clic') await WS.node('Maîtres d’opérations'); else await WS.ps('netdom query fsmo'); },
  'ws-z4-repl': async () => { await WS.open('sites'); if (WS.r() !== 'clic') await WS.ps('repadmin /replsummary'); },
  'ws-z4-sync': async () => { const { to } = WS.v(); await WS.open('sites'); if (WS.r() === 'clic') { await WS.node(`${to} › NTDS Settings`); await WS.btn('Répliquer maintenant depuis SRV-DC01'); } else await WS.ps('repadmin /syncall /AdeP'); },
  'ws-z4-dcdiag': async () => { await WS.ps('dcdiag'); },
  'ws-z4-time': async () => { await WS.ps('w32tm /query /status'); await WS.ps('w32tm /resync'); },
  'ws-z4-boss': async () => { await WS.open('sites'); if (WS.r() === 'clic') { await WS.ps('w32tm /query /status'); await WS.ps('w32tm /resync'); await WS.open('sites'); await WS.node('SRV-DC02 › NTDS Settings'); await WS.btn('Répliquer maintenant depuis SRV-DC01'); } else { await WS.ps('repadmin /replsummary'); await WS.ps('w32tm /query /status'); await WS.ps('w32tm /resync'); await WS.ps('repadmin /syncall /AdeP'); } },
});
WS.share = async (n, p, g) => { if (WS.r() === 'clic') { await WS.open('fsm'); await WS.btn('Nouveau partage…', '.ws-fsm'); await WS.dlg({ 'Nom du partage': n, 'Chemin local': p, 'Groupe avec l’accès Modifier': g }, 'Créer'); } else await WS.ps(`New-SmbShare -Name ${n} -Path ${p} -ChangeAccess "${g}"`); };
WS.quota = async (p, gb) => { if (WS.r() === 'clic') { await WS.open('fsrm'); await WS.node('Gestion du quota'); await WS.btn('Créer un quota…'); await WS.dlg({ 'Chemin d’accès du quota': p, 'Limite (Go)': String(gb), Type: 'Quota inconditionnel (stricte)' }, 'Créer'); } else await WS.ps(`New-FsrmQuota -Path ${p} -Size ${gb}GB`); };
WS.screen = async (p, g) => { if (WS.r() === 'clic') { await WS.open('fsrm'); await WS.node('Gestion du filtrage'); await WS.btn('Créer un filtre de fichiers…'); await WS.dlg({ 'Chemin d’accès du filtre': p, 'Groupe de fichiers à bloquer': g }, 'Créer'); } else await WS.ps(`New-FsrmFileScreen -Path ${p} -IncludeGroup "${g}"`); };
WS.dfs = async (n, t) => { if (WS.r() === 'clic') { await WS.open('dfs'); await WS.node('\\\\entreprise.local'); await WS.btn('Nouveau dossier…'); await WS.dlg({ Nom: n, 'Chemin d’accès à la cible du dossier': t }); } else await WS.ps(`New-DfsnFolder -Path \\\\entreprise.local\\Partages\\${n} -TargetPath ${t}`); };
Object.assign(SVRUN, {
  // ---------- Z5 ----------
  'ws-z5-share': async () => { const { dep } = WS.v(); await WS.open('fsm'); await WS.share(dep, `D:\\Partages\\${dep}`, `GG_${dep}`); },
  'ws-z5-quota': async () => { const { dir, gb } = WS.v(); await WS.open('fsrm'); await WS.quota(`D:\\Partages\\${dir}`, gb); },
  'ws-z5-screen': async () => { const { g } = WS.v(); await WS.open('fsrm'); await WS.screen('D:\\Partages\\Commun', g); },
  'ws-z5-dfs': async () => { const { t } = WS.v(); await WS.open('dfs'); await WS.dfs(t[0], `\\\\${t[1]}\\${t[0]}`); },
  'ws-z5-shadow': async () => { await WS.open('fsm'); if (WS.r() === 'clic') await WS.btn('Activer', '.ws-fsm'); else { await WS.ps('vssadmin create shadow /for=D:'); await WS.ps('vssadmin list shadows'); } },
  'ws-z5-boss': async () => { const { dep, gb } = WS.v(); const p = `D:\\Partages\\${dep}`; await WS.open('fsm'); await WS.share(dep, p, `GG_${dep}`); await WS.quota(p, gb); await WS.screen(p, 'Fichiers audio et vidéo'); await WS.dfs(dep, `\\\\SRV-FIC01\\${dep}`); },
});
WS.ev = async (log, id) => { if (WS.r() === 'clic') { await WS.open('eventvwr'); T.vis('.ad-lbl').find((l) => l.textContent.trim() === (log === 'Security' ? 'Sécurité' : 'Système')).click(); await T.W(120); T.vis('button').find((b) => b.textContent.startsWith('Filtrer le journal actuel')).click(); await T.W(150); const d = T.vis('.dlg-body').at(-1); const i = [...d.querySelectorAll('input.win-in, input')].filter((x) => x.type !== 'checkbox').at(-1); i.value = String(id); [...d.querySelectorAll('button')].find((b) => b.textContent.trim() === 'OK').click(); await T.W(150); } else await WS.ps(`Get-WinEvent -FilterHashtable @{LogName='${log}'; Id=${id}} | Format-List TimeCreated, Message`); };
Object.assign(SVRUN, {
  // ---------- Z6 ----------
  'ws-z6-lock': async () => { await WS.open('eventvwr'); await WS.ev('Security', 4740); },
  'ws-z6-4625': async () => { await WS.open('eventvwr'); await WS.ev('Security', 4625); },
  'ws-z6-6008': async () => { await WS.open('eventvwr'); await WS.ev('System', 6008); },
  'ws-z6-7000': async () => { await WS.open('eventvwr'); await WS.ev('System', 7000); },
  'ws-z6-dhcp': async () => { await WS.open('eventvwr'); await WS.ev('System', 1020); },
  'ws-z6-boss': async () => { await WS.open('eventvwr'); await WS.ev('System', 6008); await WS.ev('System', 7000); await WS.ev('Security', 4740); },
});
WS.wu = async (t) => { await WS.btn(t, '.ws-wu'); };
WS.hist = async () => { const d = T.vis('.ws-wu details')[0]; d.open = true; await T.W(200); };
Object.assign(SVRUN, {
  // ---------- Z7 ----------
  'ws-z7-check': async () => { await WS.open('wu'); if (WS.r() === 'clic') await WS.wu('Rechercher des mises à jour'); else await WS.ps('Get-WindowsUpdate'); },
  'ws-z7-install': async () => { await WS.open('wu'); if (WS.r() === 'clic') { await WS.wu('Installer maintenant'); await WS.wu('Redémarrer maintenant'); } else { await WS.ps('Install-WindowsUpdate -AcceptAll'); await WS.ps('Restart-Computer'); } },
  'ws-z7-hotfix': async () => { await WS.open('wu'); if (WS.r() === 'clic') await WS.hist(); else await WS.ps('Get-HotFix'); },
  'ws-z7-hours': async () => { const { a, b } = WS.v(); if (WS.r() === 'clic') await WS.open('wu'); else { await T.winR('ms-settings:windowsupdate'); await T.W(250); } T.vis('.ws-wu .ws-link').find((x) => /h –/.test(x.textContent)).click(); await T.W(150); await WS.dlg({ 'Heure de début': String(a), 'Heure de fin': String(b) }); },
  'ws-z7-pending': async () => { await WS.open('local'); if (WS.r() === 'clic') await WS.btn('Redémarrer maintenant', '.ws-local'); else { await WS.ps('Get-WURebootStatus'); await WS.ps('Restart-Computer'); } },
  'ws-z7-boss': async () => { await WS.open('wu'); if (WS.r() === 'clic') { await WS.wu('Rechercher des mises à jour'); await WS.wu('Installer maintenant'); await WS.wu('Redémarrer maintenant'); await WS.hist(); } else { await WS.ps('Get-WindowsUpdate'); await WS.ps('Install-WindowsUpdate -AcceptAll'); await WS.ps('Restart-Computer'); await WS.ps('Get-HotFix'); } },
});
WS.extend = async () => { if (WS.r() === 'clic') { await WS.open('dhcp'); await WS.node('Étendue [192.168.10.0]'); await WS.btn('Propriétés…'); await WS.dlg({ 'Adresse IP de fin': '192.168.10.220' }); } else { await WS.ps('Get-DhcpServerv4ScopeStatistics'); await WS.ps('Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -EndRange 192.168.10.220'); } };
WS.dedup = async (bad) => { if (WS.r() === 'clic') { await WS.open('dns'); await WS.node('entreprise.local'); T.vis('.ws-main .ws-row').find((r) => r.firstChild?.textContent === 'srv-app01' && r.textContent.includes(bad)).click(); await T.W(150); await WS.dlg({ Action: 'Supprimer' }, 'Appliquer'); } else { await WS.ps('Get-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01'); await WS.ps(`Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01 -RRType A -RecordData ${bad} -Force`); } };
Object.assign(SVRUN, {
  // ---------- Z8 ----------
  'ws-z8-full': async () => { await WS.open('dhcp'); await WS.extend(); },
  'ws-z8-dns': async () => { const { bad } = WS.v(); await WS.open('dns'); await WS.dedup(bad); },
  'ws-z8-ntds': async () => { await WS.ps('dcdiag'); await WS.ps('Get-Service NTDS'); await WS.ps('Start-Service NTDS'); },
  'ws-z8-quota': async () => { const { gb, add } = WS.v(); await WS.open('fsrm'); if (WS.r() === 'clic') { await WS.node('Gestion du quota'); T.vis('.ws-main .ws-row').find((r) => r.firstChild?.textContent === 'D:\\Partages\\Commun').click(); await T.W(150); await WS.dlg({ 'Limite (Go)': String(gb + add) }); } else { await WS.ps('Get-FsrmQuota'); await WS.ps(`Set-FsrmQuota -Path D:\\Partages\\Commun -Size ${gb + add}GB`); } },
  'ws-z8-time': async () => { await WS.ps('w32tm /query /status'); await WS.ps('w32tm /resync'); },
  'ws-z8-boss': async () => { const { bad } = WS.v(); await WS.open('dhcp'); await WS.extend(); await WS.dedup(bad); await WS.ps('w32tm /resync'); },
});
