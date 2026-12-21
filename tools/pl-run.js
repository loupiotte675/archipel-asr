// Aides de test pour l'île Imprimantes (charger après test-solver, sv-test, sv-run).
window.PL = {
  route: () => new URLSearchParams(location.search).get('route') || 'clic',
  coach: () => T.coach(),
  async startApp(folder, label) { T.vis('.taskbar button')[0].click(); await T.W(150); if (folder) { T.vis('button').find((b) => b.textContent.trim().startsWith('📁' + folder)).click(); await T.W(150); } T.vis('button').find((b) => b.textContent.trim().includes(label) && !b.textContent.includes('📁')).click(); await T.W(250); },
  async printers() { if (PL.route() === 'clic') { await PL.startApp('Système Windows', 'Panneau de configuration'); T.vis('.cp-link').find((b) => b.textContent.includes('périphériques et imprimantes')).click(); await T.W(250); } else await T.winR('control printers'); },
  async ps() { if (PL.route() === 'clic') await PL.startApp('Windows PowerShell', 'Windows PowerShell'); else await T.winR('powershell'); },
  async type(cmd) { const i = T.vis('.cmd-in').at(-1); i.value = cmd; i.form.requestSubmit(); await T.W(1300); },
  tile: (t) => T.vis('.dp-tile').find((x) => x.textContent.includes(t)),
  async menu(t, item) { PL.tile(t).click(); await T.W(80); PL.tile(t).click(); await T.W(120); T.vis('.ctxmenu button').find((b) => b.textContent.startsWith(item)).click(); await T.W(300); },
  async b(t, scope = document) { const x = [...scope.querySelectorAll('button')].filter((b) => b.offsetParent).reverse().find((b) => b.textContent.trim().startsWith(t)); x.click(); await T.W(250); return !!x; },
  async tab(t) { T.vis('.pl-tabs span').find((s) => s.textContent === t).click(); await T.W(120); },
  async qmenu(menu, item) { T.vis('.q-body .ad-menubar span').find((s) => s.textContent === menu).click(); await T.W(80); T.vis('.q-body .ctxmenu button').find((b) => b.textContent.includes(item)).click(); await T.W(300); },
  async ews(ip) { if (PL.route() === 'clic') { await PL.startApp(null, 'Microsoft Edge'); const a = T.vis('.edge-addr')[0]; a.value = 'http://' + ip; a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); a.form?.requestSubmit?.(); await T.W(300); } else { await T.winR('http://' + ip); } },
  async machine(t) { const b = T.vis('.machines button').find((x) => x.textContent.includes(t)); if (!b && !T.vis('.machines').length) return; b.click(); await T.W(120); },
  async kp(t) { T.vis('.kp button').find((b) => b.textContent.includes(t)).click(); await T.W(200); },
  ip: (k) => (window.__tk.match(/\d+\.\d+\.\d+\.\d+/) || [])[0],
};
Object.assign(SVRUN, {
  'imprimantes-z0-laser': async () => { await PL.printers(); const a = PL.coach(); await PL.menu('ECOSYS', 'Imprimer une page de test'); await T.W(1400); return [a, PL.coach()]; },
  'imprimantes-z0-mfp': async () => { await PL.machine('copieur'); await PL.kp('État'); const ip = T.vis('.kp-status div').find((d) => d.textContent.startsWith('Adresse IP')).textContent.split(': ')[1]; await PL.machine('Ton PC'); await PL.ews(ip); return [ip, PL.coach()]; },
  'imprimantes-z0-pilote': async () => { await PL.printers(); await PL.menu('HP', 'Propriétés'); await PL.tab('Ports'); await PL.tab('Avancé'); return PL.coach(); },
  'imprimantes-z0-spouleur': async () => { await PL.printers(); await PL.menu('ECOSYS', 'Voir ce qui'); await PL.qmenu('Imprimante', 'Suspendre'); await T.W(2600); return PL.coach(); },
  'imprimantes-z0-sortes': async () => { await PL.ps(); await PL.type('Get-Printer'); return PL.coach(); },
  'imprimantes-z0-boss': async () => { await PL.printers(); await PL.menu('HP', 'Imprimer une page de test'); await T.W(1400); return PL.coach(); },
});
'PL ok';
Object.assign(PL, {
  ewsVis: () => T.vis('.kx').at(-1),
  async nav(label) { T.vis('.kx-nav button').find((b) => b.textContent.includes(label)).click(); await T.W(150); },
  async login() { const f = T.vis('.ews-login')[0]; if (!f) return; const [u, p] = f.querySelectorAll('input'); u.value = 'Admin'; p.value = 'Admin'; f.requestSubmit(); await T.W(200); },
  async kxSend() { T.vis('.kx .ews-btn').find((b) => b.textContent === 'Envoyer').click(); await T.W(1500); },
  setIn(label, val, scope = document) { const l = [...scope.querySelectorAll('label')].filter((x) => x.offsetParent).find((x) => x.textContent.includes(label)); const i = l.querySelector('input,select'); if (i.type === 'checkbox' || i.type === 'radio') { if (i.checked !== val) i.click(); } else { i.value = val; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } },
  async unifiFav(gw) { if (PL.route() === 'clic') { await PL.startApp(null, 'Microsoft Edge'); T.vis('.edge-fav, .edge-favs button').find((b) => b.textContent.includes('UniFi')).click(); await T.W(300); } else await T.winR('https://' + gw); },
});
Object.assign(SVRUN, {
  'imprimantes-z1-adresse': async () => { await PL.machine('🖨️'); await PL.kp('État'); await PL.b('🖨️ Imprimer la page'); const ip = T.vis('.kp-status div').find((d) => d.textContent.startsWith('Adresse IP')).textContent.split(': ')[1]; await PL.machine('Ton PC'); await T.startCmd(PL.route()); await T.cmd('ping ' + ip, 2500); return PL.coach(); },
  'imprimantes-z1-pageweb': async () => { const ip = __tk.match(/\((\d+\.\d+\.\d+\.\d+)\)/)[1]; await PL.ews(ip); await PL.nav('TCP/IP'); await PL.login(); await PL.nav('Accueil'); return PL.coach(); },
  'imprimantes-z1-reserve': async () => { const ip = __tk.match(/\((\d+\.\d+\.\d+\.\d+)\)/)[1]; const gw = ip.split('.').slice(0, 3).join('.'); const gws = [1, 254].map((x) => gw + '.' + x); await PL.machine('copieur'); const mac = T.vis('.pp-sticker')[0]?.textContent; await PL.machine('Ton PC');
    if (PL.route() === 'clic') await PL.unifiFav(); else { for (const g of gws) { await T.winR('https://' + g); if (T.vis('.uf').length) break; } }
    T.vis('.uf-nav button')[3].click(); await T.W(200); T.vis('.uf-row.c4').find((r) => r.textContent.includes(ip)).click(); await T.W(200); PL.setIn('Fixed IP', true); await T.W(50); T.vis('.uf-btn.primary')[0].click(); await T.W(300); return [mac, PL.coach()]; },
  'imprimantes-z1-ports': async () => { const ip = PL.ip(); await PL.ps(); await PL.type(`Test-NetConnection ${ip} -Port 9100`); await T.W(1500); await PL.ews(ip); await PL.nav('Protocoles'); await PL.login(); PL.setIn('RAW', true); await PL.kxSend(); await PL.ps(); await PL.type(`Test-NetConnection ${ip} -Port 9100`); await T.W(1500); await PL.printers(); await PL.menu('ECOSYS', 'Imprimer une page de test'); await T.W(1600); return PL.coach(); },
  'imprimantes-z1-boss': async () => { await PL.machine('🖨️'); await PL.kp('État'); const ip = T.vis('.kp-status div').find((d) => d.textContent.startsWith('Adresse IP')).textContent.split(': ')[1]; await PL.machine('Ton PC'); await PL.printers(); await PL.menu('ECOSYS', 'Propriétés'); await PL.tab('Ports'); const old = T.vis('.pl-port.sel span')[2].textContent; await PL.b('Annuler');
    await PL.ews(ip); await PL.nav('TCP/IP'); await PL.login(); PL.setIn('Manuelle', true); PL.setIn('Adresse IP', old); await PL.kxSend(); await PL.printers(); await PL.menu('ECOSYS', 'Imprimer une page de test'); await T.W(1600); window.__ans = { old, ip }; return PL.coach(); },
});
Object.assign(PL, {
  async newDrv(tile, maker, drv) { await PL.menu(tile, 'Propriétés'); await PL.tab('Avancé'); const s = T.vis('.pl-pane select')[0]; if ([...s.options].some((o) => o.value === drv)) { s.value = drv; s.dispatchEvent(new Event('change')); } else { await PL.b('Nouveau pilote'); T.vis('.pl-cols .ad-row.c1').find((r) => r.textContent === maker).click(); await T.W(80); T.vis('.pl-cols .ad-row.c1').find((r) => r.textContent === drv).click(); await T.W(80); await PL.b('OK'); } await PL.b('OK'); },
  async test(tile) { await PL.menu(tile, 'Imprimer une page de test'); await T.W(1600); },
  async srv() { if (PL.route() === 'clic') { await PL.printers(); await PL.b('Propriétés du serveur'); } else await T.winR('printui /s'); },
  async rmDrv(name) { T.vis('.pl-d3').find((r) => r.textContent.startsWith(name)).click(); await T.W(80); await PL.b('Supprimer…'); await PL.b('OK'); await T.W(200); },
  async ok() { const b = T.vis('.win button').reverse().find((x) => ['OK', 'Oui'].includes(x.textContent.trim())); b?.click(); await T.W(200); },
});
Object.assign(SVRUN, {
  'imprimantes-z2-langue': async () => { await PL.printers(); await PL.newDrv('ECOSYS', 'Kyocera', 'Kyocera Classic Universaldriver KPDL'); await PL.test('ECOSYS'); return PL.coach(); },
  'imprimantes-z2-universel': async () => { await PL.printers(); await PL.newDrv('P3145', 'Kyocera', 'Kyocera Classic Universaldriver PCL6'); await PL.newDrv('M2540', 'Kyocera', 'Kyocera Classic Universaldriver PCL6'); await PL.test('M2540'); return PL.coach(); },
  'imprimantes-z2-archi': async () => { await PL.ps(); await PL.type('Get-PrinterDriver'); return PL.coach(); },
  'imprimantes-z2-symboles': async () => { await PL.printers(); await PL.test('P2035'); const a = PL.coach(); await PL.newDrv('P2035', 'HP', 'HP LaserJet P2030 Series PCL 5'); await PL.test('P2035'); return [a, PL.coach()]; },
  'imprimantes-z2-supprimer': async () => { await PL.srv(); await PL.rmDrv('HP LaserJet P2030'); const a = PL.coach(); await PL.ok(); await PL.b('Fermer'); await PL.printers(); await PL.menu('P2035', 'Supprimer'); await PL.ok(); await PL.srv(); await PL.rmDrv('HP LaserJet P2030'); return [a, PL.coach()]; },
  'imprimantes-z2-boss': async () => { await PL.printers(); await PL.newDrv('M479', 'HP', 'HP Color LaserJet Pro M479 PCL 6'); await PL.newDrv('P2035', 'HP', 'HP LaserJet P2030 Series PCL 5'); await PL.test('P2035'); return PL.coach(); },
});
Object.assign(PL, {
  async add(ip, maker, drv) { await PL.b('Ajouter une imprimante'); await T.W(1300); T.vis('.pl-wiz a')[0].click(); await T.W(150); PL.setIn('adresse TCP/IP', true); await PL.b('Suivant'); const w = T.vis('.pl-wiz')[0]; PL.setIn('Nom d’hôte ou adresse IP', ip, w); await PL.b('Suivant'); await T.W(1100);
    if (T.vis('.pl-wiz .pl-cols').length) { T.vis('.pl-wiz .ad-row.c1').find((r) => r.textContent === maker).click(); await T.W(80); T.vis('.pl-wiz .ad-row.c1').find((r) => r.textContent === drv).click(); await T.W(80); await PL.b('Suivant'); }
    await PL.b('Suivant'); await T.W(900); await PL.b('Terminer'); },
  async scrIp(tab) { await PL.machine(tab); await PL.kp('État'); const ip = T.vis('.kp-status div').find((d) => d.textContent.startsWith('Adresse IP')).textContent.split(': ')[1]; T.vis('.kp-back')[0]?.click(); await T.W(80); await PL.machine('Ton PC'); return ip; },
  async prefs(tile, duplex, color) { await PL.menu(tile, 'Préférences'); const ss = T.vis('.win select'); const d = ss.find((s) => [...s.options].some((o) => o.value === 'long')); d.value = duplex; d.dispatchEvent(new Event('change')); const c = ss.find((s) => [...s.options].some((o) => o.value === 'bw')); if (c) { c.value = color; c.dispatchEvent(new Event('change')); } await PL.b('OK'); },
});
Object.assign(SVRUN, {
  'imprimantes-z3-ajout': async () => { const ip = await PL.scrIp('🖨️'); await PL.printers(); await PL.add(ip, 'Kyocera', 'Kyocera ECOSYS P3145dn KX'); await PL.test('P3145'); return PL.coach(); },
  'imprimantes-z3-wsd': async () => { const ip = await PL.scrIp('🖨️'); await PL.printers(); await PL.menu('M2540', 'Propriétés'); await PL.tab('Ports'); await PL.b('Ajouter un port'); PL.setIn('Nom ou adresse IP', ip); await PL.b('Suivant'); await PL.b('OK'); await PL.test('M2540'); return PL.coach(); },
  'imprimantes-z3-defaut': async () => { await PL.printers(); await PL.b('⚙ Imprimantes'); PL.setIn('Laisser Windows', false); await T.W(100); T.vis('.win .ctl .x').at(-1)?.click(); await T.W(150); await PL.menu('P3145', 'Définir comme'); await PL.ok(); return PL.coach(); },
  'imprimantes-z3-prefs': async () => { await PL.printers(); await PL.prefs('2553', 'long', 'bw'); await PL.test('2553'); return PL.coach(); },
  'imprimantes-z3-boss': async () => { const ip = await PL.scrIp('🖨️'); await PL.printers(); await PL.menu('(WSD)', 'Supprimer'); await PL.ok(); await PL.add(ip, 'Kyocera', 'Kyocera TASKalfa 2553ci KX'); await PL.menu('TASKalfa', 'Définir comme'); await PL.ok(); await PL.prefs('TASKalfa', 'long', 'bw'); await PL.test('TASKalfa'); return PL.coach(); },
});
Object.assign(PL, {
  async pm() { const vis = (s) => T.vis(s); if (PL.route() === 'clic') { let tb = vis('.smgr-menu .tools')[0]; if (!tb) { await PL.startApp(null, 'Gestionnaire de serveur'); tb = vis('.smgr-menu .tools')[0]; } tb.click(); await T.W(120); vis('.smgr-drop button').find((b) => b.textContent === 'Gestion de l’impression').click(); await T.W(250); } else await T.winR('printmanagement.msc'); },
  async node(label) { T.vis('.ad-node .ad-lbl').find((x) => x.textContent.includes(label)).click(); await T.W(120); },
  async pmRow(name, item) { const r = () => T.vis('.ad-row.pm4').find((x) => x.querySelector('.ad-name')?.textContent === name); r().click(); await T.W(80); r().click(); await T.W(120); T.vis('.ctxmenu button').find((b) => b.textContent.startsWith(item)).click(); await T.W(250); },
  async ptab(t) { T.vis('.pl-tabs span').find((s) => s.textContent === t).click(); await T.W(120); },
  name: (re) => (__tk.match(re) || [])[1],
});
Object.assign(SVRUN, {
  'imprimantes-z4-droits': async () => { const qn = PL.name(/sur (IMP-[A-Z]+-1)/); const g = PL.name(/\(groupe (GG_[A-Z]+)\)/); await PL.pm(); await PL.node('Imprimantes'); await PL.pmRow(qn, 'Propriétés'); await PL.ptab('Sécurité'); T.vis('.pl-pane .ad-row.c1').find((r) => r.textContent === 'Tout le monde').click(); await T.W(80); await PL.b('Supprimer'); const i = T.vis('.pl-pane input[aria-label^="Groupe"]')[0]; i.value = g; await PL.b('Ajouter…'); await PL.b('OK'); return PL.coach(); },
  'imprimantes-z4-priorite': async () => { const qn = PL.name(/file : (IMP-[A-Z]+-1-DIR)/); await PL.pm(); await PL.node('Imprimantes'); await PL.pmRow(qn, 'Propriétés'); await PL.ptab('Avancé'); PL.setIn('Priorité', '99'); await PL.b('OK'); return PL.coach(); },
  'imprimantes-z4-horaires': async () => { const [, f, t] = __tk.match(/de (\d\d:\d\d) à (\d\d:\d\d)/); await PL.pm(); await PL.node('Imprimantes'); await PL.pmRow('IMP-GROS-TRAVAUX', 'Propriétés'); await PL.ptab('Avancé'); PL.setIn('Disponible de', true); await T.W(100); PL.setIn('De :', f); PL.setIn('À :', t); await PL.b('OK'); return PL.coach(); },
  'imprimantes-z4-pool': async () => { const qn = PL.name(/ : (IMP-[A-Z]+-1) doit/); const b = PL.name(/Sa place : (\d+\.\d+\.\d+\.\d+)/); await PL.pm(); await PL.node('Imprimantes'); await PL.pmRow(qn, 'Propriétés'); await PL.ptab('Ports'); PL.setIn('Activer le pool', true); await T.W(100); PL.setIn(b, true); await PL.b('OK'); return PL.coach(); },
  'imprimantes-z4-boss': async () => { await PL.pm(); await PL.node('Gestion de l’impression'); await PL.node('Gestion de l’impression'); T.vis('.ctxmenu button')[0].click(); await T.W(200); await PL.b('Suivant'); await T.W(1500); await PL.b('Terminer'); await PL.machine('SRV-PRINT02'); await PL.pm(); await PL.node('Gestion de l’impression'); await PL.node('Gestion de l’impression'); T.vis('.ctxmenu button')[0].click(); await T.W(200); await PL.b('Suivant'); await T.W(1700); await PL.b('Terminer'); await PL.node('Imprimantes'); const n = T.vis('.ad-row.pm4 .ad-name')[0].textContent; await PL.pmRow(n, 'Imprimer une page'); return PL.coach(); },
});
Object.assign(PL, {
  async gpmc() { if (PL.route() === 'clic') { let tb = T.vis('.smgr-menu .tools')[0]; if (!tb) { await PL.startApp(null, 'Gestionnaire de serveur'); tb = T.vis('.smgr-menu .tools')[0]; } tb.click(); await T.W(120); T.vis('.smgr-drop button').find((b) => b.textContent === 'Gestion de stratégie de groupe').click(); await T.W(250); } else await T.winR('gpmc.msc'); },
  gl: (label, ed) => T.vis('.ad-node .ad-lbl').filter((x) => !!x.closest('.gpe') === !!ed && x.textContent === label),
  async gp(label, n = 0, ed = false) { PL.gl(label, ed).at(n).click(); await T.W(120); },
  async gpMenu(label, item, n = 0, ed = false) { await PL.gp(label, n, ed); await PL.gp(label, n, ed); const b = T.vis('.ctxmenu button').find((x) => x.textContent.trim().startsWith(item)); b.click(); await T.W(250); },
  async edit(ou, g) { await PL.gp(ou); await PL.gpMenu(g, 'Modifier'); await PL.gp('Préférences', -1, true); await PL.gp('Paramètres du Panneau de configuration', -1, true); await PL.gp('Imprimantes', 0, true); },
  async gpItem(path, item = 'Propriétés') { const r = () => T.vis('.gpe .ad-row.gp4').find((x) => x.textContent.includes(path)); r().click(); await T.W(80); r().click(); await T.W(120); T.vis('.gpe .ctxmenu button, .ctxmenu button').find((b) => b.textContent.startsWith(item)).click(); await T.W(250); },
  async closeEd() { const x = T.vis('.gpe .ctl .x').at(-1); (x || T.vis('.win .ctl .x').at(-1)).click(); await T.W(150); },
  async pcCmd(c, ms = 2200) { await T.startCmd(PL.route()); await T.cmd(c, ms); },
});
Object.assign(SVRUN, {
  'imprimantes-z5-quoi': async () => { await PL.pcCmd('gpresult /r', 1200); return PL.coach(); },
  'imprimantes-z5-ciblage': async () => { await PL.gpmc(); await PL.edit('Utilisateurs', 'Imprimantes - Étages'); await PL.gpMenu('Imprimantes', 'Nouveau', 0, true); T.vis('.ctxmenu button').find((b) => b.textContent === 'Imprimante partagée').click(); await T.W(200);
    PL.setIn('Chemin d’accès partagé', '\\\\SRV-PRINT01\\IMP-ETAGE2'); T.vis('.win .tabs span').find((s) => s.textContent === 'Commun').click(); await T.W(100); PL.setIn('Ciblage au niveau', true); PL.setIn('Le membre du groupe', 'GG_ETAGE2'); await PL.b('OK'); await PL.closeEd(); await PL.machine('PC de'); await PL.pcCmd('gpupdate /force'); await PL.printers(); return PL.coach(); },
});
Object.assign(PL, {
  async editG(prefix) { await PL.gp('Objets de stratégie de groupe'); const g = PL.gl('').length, lab = T.vis('.ad-node .ad-lbl').find((x) => !x.closest('.gpe') && x.textContent.startsWith(prefix)).textContent; await PL.gpMenu(lab, 'Modifier'); await PL.gp('Préférences', -1, true); await PL.gp('Paramètres du Panneau de configuration', -1, true); await PL.gp('Imprimantes', 0, true); return lab; },
  async pathSet(path, action) { if (path != null) PL.setIn('Chemin d’accès partagé', path); if (action) { const s = T.vis('.win select[aria-label="Action"]')[0]; s.value = action; s.dispatchEvent(new Event('change')); } await PL.b('OK'); },
});
Object.assign(SVRUN, {
  'imprimantes-z5-retirer': async () => { const old = __tk.match(/IMP-[A-Z]+-OLD/)[0]; await PL.gpmc(); await PL.editG('Imprimantes - '); await PL.gpItem(old); await PL.pathSet(null, 'Supprimer'); await PL.closeEd(); await PL.machine('PC de'); await PL.pcCmd('gpupdate /force'); return PL.coach(); },
  'imprimantes-z5-verifier': async () => { await PL.pcCmd('gpupdate /force'); await T.cmd('gpresult /r', 1200); await PL.ps(); await PL.type('Get-Printer'); return PL.coach(); },
  'imprimantes-z5-boss': async () => { const cur = __tk.match(/\\\\SRV-PRINT01\\(IMP-[A-Z]+-1)/)[1]; const code = cur.split('-')[1]; await PL.gpmc(); const lab = await PL.editG('Imprimantes - '); await PL.gpItem('SRV-PRINT1'); await PL.pathSet('\\\\SRV-PRINT01\\' + cur); await PL.closeEd();
    const ouName = lab.replace('Imprimantes - ', ''); await PL.gpMenu(ouName, 'Lier un objet'); T.vis('.wrow').find((r) => r.textContent === lab).click(); await T.W(80); await PL.b('OK');
    await PL.gp('Objets de stratégie de groupe'); await PL.gp(lab); T.vis('.tabs span').find((s) => s.textContent === 'Étendue')?.click(); await T.W(120); await PL.b('Ajouter…'); const i = T.vis('.win .dlg-body input').at(-1); i.value = 'GG_' + code; await PL.b('OK');
    await PL.machine('PC de'); await PL.pcCmd('gpupdate /force'); return PL.coach(); },
});
Object.assign(PL, {
  ipTk: () => __tk.match(/(\d+\.\d+\.\d+\.\d+)/)[1],
  async kx(page) { await PL.nav(page); await PL.login(); },
  async kxBtn(t) { T.vis('.kx button').find((b) => b.textContent.trim() === t).click(); await T.W(150); },
  kxSet(label, val) { PL.setIn(label, val, T.vis('.kx')[0]); },
  async acct(id, name, lim) { const row = T.vis('.kx-a4').find((r) => r.textContent.startsWith(id)); if (row) { row.click(); await T.W(80); } else { await PL.kxBtn('＋ Ajouter un compte'); PL.kxSet('ID de compte (1', id); PL.kxSet('Nom du compte', name); } if (lim !== undefined) { PL.kxSet('Restriction couleur', lim === 'deny' ? 'deny' : 'n'); if (lim !== 'deny') PL.kxSet('Limite (pages', String(lim)); } await PL.kxBtn('Enregistrer'); },
  async pad(code) { for (const k of [...code, 'OK']) { T.vis('.kp-pad button').find((b) => b.textContent === k).click(); await T.W(40); } await T.W(100); },
});
Object.assign(SVRUN, {
  'imprimantes-z6-panneau': async () => { await PL.ews(PL.ipTk()); return PL.coach(); },
  'imprimantes-z6-codes': async () => { const ids = [...__tk.matchAll(/« ([^»]+) » \(ID (\d+)\)/g)].map((m) => [m[2], m[1]]); await PL.ews(PL.ipTk()); await PL.kx('Comptabilité'); PL.kxSet('Comptabilité des tâches activée', true); await T.W(80); for (const [id, n] of ids) await PL.acct(id, n); PL.kxSet('Travaux sans ID', 'deny'); await T.W(80); await PL.acct(ids[0][0]); await PL.machine('copieur'); await PL.pad(ids[0][0]); await PL.kp('Copie'); T.vis('.kp-go')[0].click(); await T.W(200); return PL.coach(); },
  'imprimantes-z6-quotas': async () => { const lim = +__tk.match(/limitée à (\d+) pages/)[1]; await PL.ews(PL.ipTk()); await PL.kx('Comptabilité'); await PL.acct('1101', null, lim); await PL.acct('1102', null, 'deny'); return PL.coach(); },
});
Object.assign(SVRUN, {
  'imprimantes-z6-carnet': async () => { const mails = [...__tk.matchAll(/\(([\w.-]+@entreprise\.fr)\)/g)].map((m) => m[1]); await PL.ews(PL.ipTk()); await PL.kx('Carnet'); for (const m of mails) { await PL.kxBtn('＋ Ajouter un contact'); PL.kxSet('Nom :', m.split('@')[0]); PL.kxSet('Adresse e-mail', m); await PL.kxBtn('Enregistrer'); } await PL.machine('copieur'); await PL.kp('Envoyer'); return PL.coach(); },
  'imprimantes-z6-releve': async () => { await PL.ews(PL.ipTk()); await PL.kx('Comptabilité'); return PL.coach(); },
  'imprimantes-z6-boss': async () => { await PL.ews(PL.ipTk()); await PL.kx('Copie'); PL.kxSet('Sélection couleur', 'bw'); await PL.kxBtn('Envoyer'); await PL.nav('Comptabilité'); PL.kxSet('Travaux sans ID', 'deny'); await T.W(80); await PL.acct('3302', null, 1000); return PL.coach(); },
});
Object.assign(PL, {
  async smbContact(pass, isNew = true) { if (isNew) { await PL.kxBtn('＋ Ajouter un contact'); PL.kxSet('Nom :', 'Scans du service'); PL.kxSet('Nom d’hôte', 'SRV-FICHIERS'); PL.kxSet('Chemin d’accès', 'Scans'); PL.kxSet('Port', '445'); PL.kxSet('Nom d’utilisateur de connexion', 'svc-scan'); } else { T.vis('.kx-b3').find((r) => r.textContent.startsWith('Scans')).click(); await T.W(100); } PL.kxSet('Mot de passe de connexion', pass); await PL.kxBtn('Test'); await PL.kxBtn('Enregistrer'); },
  async smtpSet(o) { for (const [k, val] of Object.entries(o)) PL.kxSet(k, val); await T.W(50); },
  async send(name) { await PL.machine('copieur'); if (!T.vis('.kp-list button').length) await PL.kp('Envoyer'); T.vis('.kp-list button').find((b) => b.textContent.includes(name)).click(); await T.W(60); T.vis('.kp-go')[0].click(); await T.W(1200); },
});
Object.assign(SVRUN, {
  'imprimantes-z7-dossier': async () => { const pass = __tk.match(/mot de passe (\S+)\./)[1]; await PL.ews(PL.ipTk()); await PL.kx('Carnet'); await PL.smbContact(pass); await PL.send('Scans'); return PL.coach(); },
  'imprimantes-z7-mail': async () => { const pass = __tk.match(/mot de passe (\S+)\./)[1]; await PL.ews(PL.ipTk()); await PL.kx('E-mail'); await PL.smtpSet({ 'Nom du serveur SMTP': 'smtp.entreprise.fr', 'Numéro de port SMTP': '587', 'Sécurité SMTP': 'starttls', 'Authentification SMTP': true, 'Nom d’utilisateur de connexion': 'scanner@entreprise.fr', 'Mot de passe de connexion': pass, 'Adresse de l’expéditeur': 'scanner@entreprise.fr' }); await PL.kxBtn('Test'); await PL.kxBtn('Envoyer'); await PL.send('✉️'); return PL.coach(); },
  'imprimantes-z7-codes': async () => { await PL.ews(PL.ipTk()); await PL.kx('Journal'); return PL.coach(); },
  'imprimantes-z7-smbv1': async () => { await PL.send('Scans'); await PL.machine('PC'); await PL.ews(PL.ipTk()); await PL.kx('Protocoles'); PL.kxSet('Version SMB', '2'); await PL.kxBtn('Envoyer'); await PL.send('Scans'); return PL.coach(); },
  'imprimantes-z7-motdepasse': async () => { const pass = __tk.match(/nouveau : (\S+)\)/)[1]; await PL.ews(PL.ipTk()); await PL.kx('Carnet'); await PL.smbContact(pass, false); await PL.send('Scans'); return PL.coach(); },
  'imprimantes-z7-boss': async () => { await PL.ews(PL.ipTk()); await PL.kx('Protocoles'); PL.kxSet('SMTP (envo', true); await PL.kxBtn('Envoyer'); await PL.nav('E-mail'); await PL.smtpSet({ 'Numéro de port SMTP': '587', 'Sécurité SMTP': 'starttls' }); await PL.kxBtn('Envoyer'); await PL.smtpSet({ 'Adresse de l’expéditeur': 'scanner@entreprise.fr' }); await PL.kxBtn('Test'); await PL.kxBtn('Envoyer'); await PL.send('✉️'); return PL.coach(); },
});
Object.assign(PL, {
  async snmpOn() { await PL.machine('PC'); await PL.ews(PL.ipTk()); await PL.kx('Protocoles'); PL.kxSet('SNMPv1', true); await PL.kxBtn('Envoyer'); },
  async task(t) { T.vis('.tb-app').find((b) => b.textContent.includes(t)).click(); await T.W(150); },
  async steps() { for (let i = 0; i < 3; i++) { T.vis('.kp-go')[0].click(); await T.W(80); } },
  async queue(tile) { await PL.menu(tile, 'Voir ce qui'); },
  async restartDoc() { T.vis('.q-list .ad-row:not(.head)')[0].click(); await T.W(80); await PL.qmenu('Document', 'Redémarrer'); await T.W(1500); },
});
Object.assign(SVRUN, {
  'imprimantes-z8-horsligne': async () => { await PL.printers(); await PL.snmpOn(); await PL.machine('PC'); await PL.task('imprimantes'); await PL.test('P3145'); return PL.coach(); },
  'imprimantes-z8-bourrage': async () => { await PL.printers(); await PL.machine('copieur'); await PL.steps(); await PL.machine('PC'); await PL.queue('2553'); await PL.restartDoc(); return PL.coach(); },
  'imprimantes-z8-toner': async () => { await PL.ews(PL.ipTk()); await PL.machine('copieur'); T.vis('.kp-tile').find((b) => b.textContent.includes('TK-1170')).click(); await T.W(150); return PL.coach(); },
  'imprimantes-z8-spouleur': async () => { await PL.ps(); await PL.type('Get-WinEvent'); await PL.type('Restart-Service Spooler'); await T.W(1200); await PL.printers(); await PL.menu('P3145', 'Propriétés de l’imprimante'); PL.tab ? await PL.tab('Avancé') : null; PL.setIn('Pilote', 'Kyocera ECOSYS P3145dn KX'); await PL.b('OK'); await PL.test('P3145'); return PL.coach(); },
  'imprimantes-z8-boss': async () => { await PL.printers(); await PL.queue('P3145'); await PL.qmenu('Imprimante', 'Suspendre'); await T.W(1200); await PL.snmpOn(); await PL.machine('imprimante'); await PL.steps(); await PL.machine('PC'); await PL.restartDoc(); return PL.coach(); },
});
