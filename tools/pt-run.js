// Résolution automatique des missions de l'île Poste de travail (outil de test, pas chargé par l'appli).
// for (const s of ['test-solver','sv-test','sv-run','pl-run','pt-run']) eval(await (await fetch('/tools/'+s+'.js?'+Date.now())).text()); await GO('poste-z0-vie')
window.PT = {
  r: () => SV.route(),
  btn: (t, root = document) => T.vis('button', root).find((b) => b.textContent.trim().startsWith(t)),
  async click(t) { const b = PT.btn(t); if (!b) throw new Error('bouton ' + t); b.click(); await T.W(180); },
  async menu(...names) { T.vis('.tb-start')[0].click(); await T.W(150); for (const n of names) { const b = T.vis('.sm-item').find((x) => x.textContent.includes(n)); if (!b) throw new Error('menu ' + n); b.click(); await T.W(150); } },
  async winx(t) { T.vis('.tb-start')[0].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); await T.W(150); T.vis('.wx button').find((b) => b.textContent === t).click(); await T.W(200); },
  // Paramètres : clic = Démarrer › Paramètres › menu de gauche › élément ; raccourci = ms-settings:
  async set(page) {
    const R = { about: 'ms-settings:about', wu: 'ms-settings:windowsupdate', work: 'ms-settings:workplace', apps: 'ms-settings:appsfeatures', other: 'ms-settings:otherusers' };
    if (PT.r() === 'clic' || !R[page]) {
      await PT.menu('Paramètres');
      const nav = { about: 'Système', wu: 'Windows Update', work: 'Comptes', apps: 'Applications', other: 'Comptes' }[page];
      T.vis('.stg-nav button').find((b) => b.textContent === nav).click(); await T.W(120);
      const it = { about: 'Informations', work: 'Accès professionnel', other: 'Autres utilisateurs' }[page];
      if (it) { T.vis('.stg-item').find((b) => b.textContent.includes(it)).click(); await T.W(120); }
    } else { await T.winR(R[page]); await T.W(250); }
  },
  async dm() { if (PT.r() === 'clic') await PT.winx('Gestionnaire de périphériques'); else { await T.winR('devmgmt.msc'); await T.W(250); } },
  async dmDev(name) { const n = () => T.vis('.dm-node.dev').find((x) => x.textContent.includes(name)); n().click(); await T.W(80); n().click(); await T.W(150); },
  async cmd(c, ms = 1200) { if (!T.vis('.cmd-in').length) { if (PT.r() === 'clic') { await PT.menu('Système Windows', 'Invite de commandes'); } else { await T.winR('cmd'); } await T.W(300); } return T.cmd(c, ms); },
  async ps(c, ms = 1200) { if (!T.vis('.ps-in, .cmd-in').length) { await T.winR('powershell'); await T.W(300); } return T.cmd(c, ms); },
  async en() { if (PT.r() === 'clic') { await PT.menu('Microsoft Edge'); T.vis('button').find((b) => b.textContent.includes('Entra'))?.click(); await T.W(300); } else { await T.winR('https://entra.microsoft.com'); await T.W(400); } },
  async enDev(name) { T.vis('.en-nav button').find((b) => b.textContent.includes('Appareils')).click(); await T.W(100); T.vis('.en-tr').find((r) => r.textContent.includes(name)).click(); await T.W(150); },
  async oobe(o) {
    const go = async (t) => { T.vis('.oobe button').find((b) => b.textContent.trim() === t).click(); await T.W(150); };
    const pickL = async (t) => { T.vis('.oobe-list button').find((b) => b.textContent === t).click(); await T.W(80); };
    await pickL('France'); await go('Oui'); await pickL('Français'); await go('Oui'); await go('Suivant');
    if (o.name) { T.vis('.oobe .win-in')[0].value = o.name; await go('Suivant'); } else await go('Ignorer pour l’instant');
    await pickL('Configurer pour le travail ou l’école'); await go('Suivant'); await go('Options de connexion'); await pickL('Joindre un domaine à la place');
    T.vis('.oobe .win-in')[0].value = o.user || 'technicien'; await go('Suivant');
    const p = T.vis('.oobe .win-in'); p[0].value = p[1].value = o.pass || 'Atelier-2026!'; await go('Suivant');
    if (o.privacyOff) T.vis('.oobe input[type=checkbox]').forEach((c) => { c.checked = false; });
    await go('Accepter'); await T.W(900);
  },
  ask(i, val) { const c = T.vis('.ex-input')[i]; c.value = val; },
};
Object.assign(SVRUN, {
  'poste-z0-vie': async () => { await SV.open(); await SV.row('PC-'); },
  'poste-z0-master': async () => { await PT.dm(); },
  'poste-z0-agent': async () => { const u = __tk.match(/IP du PC d(?:’|e )(\S+?)\./)[1]; await SV.open(); await SV.dev(u, u); },
  'poste-z0-joint': async () => { if (PT.r() === 'clic') await PT.set('work'); else await PT.cmd('dsregcmd /status'); },
  'poste-z0-fiche': async () => { const u = __tk.match(/PC d(?:’|e )(\S+)\./)[1]; await SV.open(); await SV.dev(u, u); await SV.tab('Détails'); },
  'poste-z0-boss': async () => { const u = __tk.match(/PC d(?:’|e )(\S+) dans/)[1]; await SV.open(); await SV.dev(u, u); if (PT.r() === 'clic') await PT.set('work'); else await PT.cmd('dsregcmd /status'); await PT.dm(); },
});
Object.assign(PT, {
  async freeName() { await SV.nav('Documentation'); await SV.row('Règle de nommage'); await SV.nav('Appareils'); const code = __tk.match(/en (comptabilité)/i) ? 'COMPTA' : null; const names = T.vis('.nj-tr b').map((b) => b.textContent); const c = code || T.vis('.obj')[0].innerText.match(/PC-([A-Z]+)/)?.[1] || names.map((n) => n.match(/^PC-([A-Z]+)-/)?.[1]).filter(Boolean).sort((a, b) => names.filter((n) => n.includes(b)).length - names.filter((n) => n.includes(a)).length)[0]; let k = 1; while (names.includes(`PC-${c}-${String(k).padStart(2, '0')}`)) k++; return `PC-${c}-${String(k).padStart(2, '0')}`; },
  async rename(n) { if (PT.r() === 'clic') { await PT.set('about'); await PT.click('Renommer ce PC'); T.vis('.ws-dlg .win-in')[0].value = n; await PT.click('Suivant'); await PT.click('Redémarrer maintenant'); } else { await PT.ps(`Rename-Computer -NewName ${n} -Restart`, 1500); } },
  async drv(name, how, folder) { await PT.dmDev(name); await PT.click('Mettre à jour le pilote'); if (how === 'auto') { await PT.click('🔎'); } else { await PT.click('📁'); const s = T.vis('.dm-props select')[0]; s.value = folder; await PT.click('Suivant'); } },
  async wu(rounds = 2) { await PT.set('wu'); for (let i = 0; i < rounds; i++) { await PT.click('Rechercher des mises'); await T.W(900); await PT.click('Tout télécharger'); await T.W(1200); await PT.click('Redémarrer maintenant'); } await PT.click('Rechercher des mises'); await T.W(900); },
});
Object.assign(SVRUN, {
  'poste-z1-oobe': async () => { await PT.oobe({ privacyOff: true }); if (PT.r() === 'clic') await PT.set('about'); else await PT.cmd('hostname'); },
  'poste-z1-nom': async () => { await SV.open(); const n = await PT.freeName(); await PT.rename(n); return n; },
  'poste-z1-pilotes': async () => { await PT.dm(); await PT.drv('Contrôleur Ethernet', 'browse', 'D:\\Pilotes\\Intel-Reseau-I219'); await PT.drv('Périphérique audio', 'auto'); },
  'poste-z1-maj': async () => { await PT.wu(2); },
  'poste-z1-admin': async () => { const l = __tk.match(/« (\S+) »/)[1]; if (PT.r() === 'clic') { await PT.set('other'); T.vis('.ws-row').find((r) => r.textContent.includes(l)).click(); await T.W(100); await PT.click('Modifier le type'); T.vis('.ws-dlg select')[0].value = 'std'; await PT.click('OK'); } else { await PT.cmd('net localgroup administrateurs'); await PT.cmd(`net localgroup administrateurs ${l} /delete`); } },
  'poste-z1-boss': async () => { await SV.open(); const n = await PT.freeName(); await PT.rename(n); await PT.dm(); await PT.drv('Contrôleur de bus SM', 'browse', 'D:\\Pilotes\\Intel-Chipset'); await PT.drv('Périphérique audio', 'auto'); await PT.wu(2); return n; },
});
Object.assign(PT, {
  async join(mail, pass) { await PT.set('work'); await PT.click('Joindre cet appareil'); const i = T.vis('.ws-dlg.ms .win-in'); i[0].value = mail; i[1].value = pass; await PT.click('Suivant'); await PT.click('Joindre'); await PT.click('Terminé'); },
  async check() { if (PT.r() === 'clic') await PT.set('work'); else await PT.cmd('dsregcmd /status', 900); },
  async enBtn(t) { T.vis('.en-btn').find((b) => b.textContent.includes(t)).click(); await T.W(150); },
  mailOf: (full) => full.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(' ', '.') + '@entreprise.fr',
});
Object.assign(SVRUN, {
  'poste-z2-joindre': async () => { const [, m, p] = __tk.match(/: (\S+@entreprise\.fr), mot de passe provisoire (\S+) \(/); await PT.join(m, p); },
  'poste-z2-dsreg': async () => { const h = __tk.match(/le PC (\S+) était/i)[1]; await PT.check(); await PT.en(); await PT.enDev(h); },
  'poste-z2-hybride': async () => { const h = __tk.match(/(PC-\S+) : domaine/)[1]; await PT.check(); await PT.en(); await PT.enDev(h); },
  'poste-z2-desactive': async () => { const h = __tk.match(/Poste\s+(PC-\S+)/)[1]; await PT.en(); await PT.enDev(h); await PT.enBtn('Activer'); await PT.check(); },
  'poste-z2-retirer': async () => { const h = __tk.match(/L’ancien, (\S+),/)[1]; await PT.set('work'); T.vis('.ws-row')[0].click(); await T.W(100); await PT.click('Déconnecter'); await PT.click('Oui'); await PT.en(); await PT.enDev(h); await PT.enBtn('Supprimer'); await PT.enBtn('Oui'); },
  'poste-z2-boss': async () => { const h2 = __tk.match(/sur (PC-\S+) \(revenu/)[1]; const old = __tk.match(/2\) (PC-\S+),/)[1]; const full = __tk.match(/Le PC neuf de (\S+ \S+) \(/)[1]; const p = __tk.match(/provisoire (\S+?)\.(\s|$)/)[1]; await PT.en(); await PT.enDev(h2); await PT.enBtn('Activer'); await PT.enDev(old); await PT.enBtn('Supprimer'); await PT.enBtn('Oui'); await PT.join(PT.mailOf(full), p); },
});
Object.assign(PT, {
  async fields(inv, full, svc) { await SV.tab('Champs personnalisés'); SV.setIn('Numéro', inv); SV.setIn('Nom complet', full); SV.setIn('Service', svc); await SV.btn('Enregistrer'); },
  async njSearch(q) { const i = T.vis('.nj-search')[0]; i.value = q; i.form.requestSubmit(); await T.W(200); },
  async fx(...rows) { await PT.menu('Système Windows', 'Explorateur'); for (const r of rows) { const x = () => T.vis('.fx .ws-row').find((e) => e.textContent.includes(r)); x().click(); await T.W(60); x()?.click(); await T.W(150); } },
  async wizard() { for (const b of ['Suivant', 'J’accepte', 'Installer']) await PT.click(b); await T.W(900); await PT.click('Terminer'); },
});
Object.assign(SVRUN, {
  'poste-z3-agent': async () => { const loc = __tk.match(/site « (\S+) »/)[1]; const host = __tk.match(/Le PC (PC-\S+) de/)[1]; await SV.open(); await SV.btn('＋ Ajouter un appareil'); SV.setSel('Organisation', 'Entreprise'); await T.W(50); SV.setSel('Emplacement', loc); await SV.btn('Générer'); const file = T.vis('.nj-toast')[0].textContent.match(/(NinjaOneAgent-\S+\.msi)/)[1]; if (PT.r() === 'clic') { await PT.fx('CLE-TECH', 'Agents', file); await PT.wizard(); } else await PT.cmd(`msiexec /i D:\\Agents\\${file} /qn`, 1500); await SV.open(); await SV.dev(host, host); return file; },
  'poste-z3-apparait': async () => { const host = __tk.match(/Poste\s+(PC-\S+)/)[1]; if (PT.r() === 'clic') await PT.set('about'); else await PT.cmd('hostname'); await SV.open(); await SV.dev(host, host); await SV.tab('Paramètres'); },
  'poste-z3-policy': async () => { const host = __tk.match(/(PC-\S+) est un portable/)[1]; await SV.open(); await SV.dev(host, host); await SV.tab('Paramètres'); SV.setSel('Stratégie', 'Postes - Portables'); await SV.btn('Enregistrer'); },
  'poste-z3-champs': async () => { const host = __tk.match(/Fiche de (PC-\S+)/)[1]; const inv = __tk.match(/dit : (INV-[\d-]+)/)[1]; const svc = __tk.match(/service : ([^)]+)\)/)[1]; const full = __tk.match(/PC de (.+?), l’étiquette/)[1]; await SV.open(); await SV.dev(host, host); await PT.fields(inv, full, svc); await PT.njSearch(full); },
  'poste-z3-alertes': async () => { const host = __tk.match(/(PC-\S+) : Attention/)[1]; await SV.open(); await SV.dev(host, host); await SV.btn('⟳ Redémarrer'); await SV.btn('Redémarrer'); await T.W(2500); await SV.tab('Correctifs'); await SV.btn('Installer'); },
  'poste-z3-boss': async () => { const host = __tk.match(/\((PC-\S+), site/)[1]; const loc = __tk.match(/site « (\S+) »/)[1]; const inv = __tk.match(/étiquette (INV-[\d-]+)/)[1]; const svc = __tk.match(/service ([^)]+)\)\./)[1]; const full = __tk.match(/nouveau PC de (.+?) \(/)[1]; await SV.open(); await PT.njSearch(host); await SV.tab('Paramètres'); SV.setSel('Organisation', 'Entreprise'); await T.W(50); SV.setSel('Emplacement', loc); await SV.btn('Déplacer'); await PT.fields(inv, full, svc); },
});
Object.assign(PT, {
  async comAll() { if (PT.r() === 'clic') { await SV.nav('Appareils'); const s = T.vis('.nj-filters select').at(-1); s.value = 'Commercial'; s.dispatchEvent(new Event('change')); await T.W(150); } else await PT.njSearch('PC-COM-'); T.vis('.nj-tr.head input[type=checkbox]')[0].click(); await T.W(150); },
  async bulk(action, name) { const s = T.vis('.nj-bulk select')[0]; s.value = action; s.dispatchEvent(new Event('change')); await T.W(150); const row = T.vis('.nj-bulk .nj-tr').find((r) => r.textContent.includes(name)); row.querySelector('button').click(); await T.W(200); },
});
Object.assign(SVRUN, {
  'poste-z4-main': async () => { if (PT.r() === 'clic') await PT.fx('CLE-TECH', 'Logiciels', '7z2409'); else { await T.winR('D:\\Logiciels'); await T.W(250); const x = () => T.vis('.fx .ws-row').find((e) => e.textContent.includes('7z2409')); x().click(); await T.W(60); x().click(); await T.W(150); } await PT.wizard(); if (PT.r() === 'clic') await PT.set('apps'); else await PT.cmd('winget list'); },
  'poste-z4-winget': async () => { if (PT.r() === 'clic') { T.vis('.tb-search')[0].click(); await T.W(150); const i = T.vis('.sr-in')[0]; i.value = 'store'; i.dispatchEvent(new Event('input')); await T.W(200); T.vis('.sr-item').find((b) => /Microsoft Store/.test(b.textContent)).click(); await T.W(250); const q = T.vis('.st-bar input')[0]; q.value = 'VLC'; q.form.requestSubmit(); await T.W(150); await PT.click('Obtenir'); await PT.set('apps'); } else { await PT.cmd('winget search vlc'); await PT.cmd('winget install --id VideoLAN.VLC', 1500); await PT.cmd('winget list'); } },
  'poste-z4-msi': async () => { if (PT.r() === 'clic') await PT.menu('Système Windows', 'Invite de commandes'); else await T.winR('cmd'); await T.W(300); await T.cmd('msiexec /i D:\\Logiciels\\LecteurPDF-24.msi /qn', 1500); },
  'poste-z4-ninja': async () => { await SV.open(); await PT.comAll(); await PT.bulk('app', 'Zoom'); },
  'poste-z4-desinstaller': async () => { if (PT.r() === 'clic') { await PT.set('apps'); T.vis('.ws-row').find((r) => r.textContent.includes('MeteoPlus')).click(); await T.W(100); await PT.click('Désinstaller'); } else { await PT.cmd('winget list'); await PT.cmd('winget uninstall "MeteoPlus Widget"', 1200); } },
  'poste-z4-boss': async () => { await SV.open(); await PT.comAll(); await PT.bulk('app', 'Google Chrome'); await PT.bulk('unapp', 'Mozilla Firefox'); },
});
Object.assign(PT, {
  async pol(name, sets) { await SV.nav('Administration'); const bk = T.vis('.nj-link').find((b) => b.textContent.includes('Stratégies d’agent')); if (bk) { bk.click(); await T.W(100); } T.vis('.nj .nj-tr').find((r) => r.querySelector('b')?.textContent === name).click(); await T.W(150); T.vis('.nj-subtabs button').find((b) => b.textContent === 'Correctifs du système').click(); await T.W(150); for (const [k, val] of Object.entries(sets)) { const s = document.querySelector(`.nj select[aria-label="${k}"]`); s.value = val; } await SV.btn('Enregistrer'); },
  async group(g) { await SV.nav('Appareils'); const s = T.vis('.nj-filters select').at(-1); s.value = g; s.dispatchEvent(new Event('change')); await T.W(150); T.vis('.nj-tr.head input[type=checkbox]')[0].click(); await T.W(150); },
});
Object.assign(SVRUN, {
  'poste-z5-wu': async () => { await PT.set('wu'); await PT.click('🕘'); await PT.click('‹ Windows Update'); await PT.click('Rechercher des mises'); await T.W(900); await PT.click('Tout télécharger'); await T.W(1200); await PT.click('Redémarrer maintenant'); },
  'poste-z5-correctifs': async () => { const f = __tk.match(/Le PC d(?:’|e )(\S+) a des/)[1]; await SV.open(); await SV.dev(f, f); await SV.tab('Correctifs'); await SV.btn('Analyser'); await SV.btn('Installer'); await SV.btn('Installer'); },
  'poste-z5-approuver': async () => { await SV.open(); await PT.pol('Postes - Test', { 'Mises à jour cumulatives': 'Approuver', 'Mises à jour de fonctionnalités': 'Refuser' }); await PT.pol('Postes - Standard', { 'Mises à jour cumulatives': 'Manuel', 'Mises à jour de fonctionnalités': 'Refuser' }); },
  'poste-z5-echec': async () => { const f = __tk.match(/le PC d(?:’|e )(\S+), trois/)[1]; await SV.open(); await SV.dev(f, f); await SV.btn('▶ Exécuter'); T.vis('.nj-dialog .nj-tr').find((r) => /Nettoyage/.test(r.textContent)).querySelector('button').click(); await T.W(200); await SV.tab('Correctifs'); await SV.btn('Installer'); },
  'poste-z5-fenetre': async () => { await SV.open(); await PT.pol('Postes - Standard', { 'Fenêtre de maintenance': 'Mercredi 02:00', 'Redémarrage': 'Redémarrer pendant la fenêtre de maintenance' }); },
  'poste-z5-boss': async () => { await SV.open(); await PT.pol('Postes - Standard', { KB5050111: 'Refuser' }); await PT.pol('Postes - Test', { KB5050111: 'Refuser' }); await PT.group('Test'); await PT.bulk('script', 'Désinstaller le correctif'); },
});
Object.assign(PT, {
  async polTab(name, tab) { await SV.nav('Administration'); const bk = T.vis('.nj-link').find((b) => b.textContent.includes('Stratégies d’agent')); if (bk) { bk.click(); await T.W(100); } T.vis('.nj .nj-tr').find((r) => r.querySelector('b')?.textContent === name).click(); await T.W(150); T.vis('.nj-subtabs button').find((b) => b.textContent === tab).click(); await T.W(150); },
  async sched(script, day, hour) { const s = (l, val) => { const e = document.querySelector(`.nj select[aria-label="${l}"]`); e.value = [...e.options].find((o) => o.text.startsWith(val)).text; }; s('Automatisation', script); s('Jour', day); s('Heure', hour); await SV.btn('Ajouter'); },
  host: () => __tk.match(/PC-[A-Z]+-\d+/)[0],
  async runOn(host, name) { await SV.dev(host, host); await SV.btn('▶ Exécuter'); T.vis('.nj-dialog .nj-tr').find((r) => r.textContent.includes(name)).querySelector('button').click(); await T.W(200); },
});
Object.assign(SVRUN, {
  'poste-z6-biblio': async () => { await SV.open(); await SV.nav('Administration'); await SV.tab('Bibliothèque'); },
  'poste-z6-un': async () => { await SV.open(); await PT.runOn(PT.host(), 'Vider le cache de Teams'); },
  'poste-z6-groupe': async () => { await SV.open(); await PT.group('Postes'); await PT.bulk('script', 'Vider le cache DNS'); },
  'poste-z6-planif': async () => { await SV.open(); await PT.polTab('Postes - Standard', 'Automatisations planifiées'); await PT.sched('Nettoyage', 'Lundi', '06:00'); },
  'poste-z6-champ': async () => { const h3 = (document.querySelector('.ex-wrap')?.innerText.match(/\((PC-[A-Z]+-\d+)\)/) || [])[1]; await SV.open(); await PT.group('Postes'); await PT.bulk('script', 'Inventaire'); await SV.dev(h3, h3); await SV.tab('Champs personnalisés'); },
  'poste-z6-boss': async () => { const host = PT.host(); await SV.open(); await PT.polTab('Postes - Standard', 'Automatisations planifiées'); T.vis('.nj .nj-tr').find((r) => r.textContent.includes('Redémarrer le PC')).querySelector('button').click(); await T.W(150); await PT.sched('Nettoyage', 'Lundi', '06:00'); await PT.sched('Vider le cache de Teams', 'Lundi', '06:00'); await PT.runOn(host, 'Nettoyage disque'); },
});
Object.assign(PT, {
  async blCp() { await PT.menu('Système Windows', 'Panneau de configuration'); T.vis('.cp-cat-t').find((b) => b.textContent.includes('Système et sécurité')).click(); await T.W(200); T.vis('button').find((b) => b.textContent.includes('Chiffrement de lecteur BitLocker')).click(); await T.W(250); },
  async enKey(name) { await PT.enDev(name); await PT.enBtn('Afficher la clé'); },
});
Object.assign(SVRUN, {
  'poste-z7-pourquoi': async () => { if (PT.r() === 'clic') await PT.blCp(); else await PT.cmd('manage-bde -status'); },
  'poste-z7-activer': async () => { if (PT.r() === 'clic') { await PT.blCp(); await PT.click('Activer BitLocker'); await PT.click('› Enregistrer sur votre compte Microsoft Entra'); await PT.click('Suivant'); await PT.click('Suivant'); await PT.click('Démarrer le chiffrement'); T.vis('.win-close, .wf-close, button[title="Fermer"]').forEach((b) => b.closest('.bl-win') && b.click()); await T.W(150); await PT.blCp(); } else { await PT.cmd('manage-bde -on C:', 1500); await PT.cmd('manage-bde -status'); } },
  'poste-z7-cle': async () => { const h = __tk.match(/\((PC-\S+)\)/)[1]; await PT.en(); await PT.enKey(h); },
  'poste-z7-recup': async () => { const h = __tk.match(/PC-[A-Z]+-\d+/)[0]; await PT.en(); await PT.enKey(h); const key = T.vis('.en-kv b.mono').at(-1).textContent; const i = T.vis('.blr-in')[0]; i.value = key; i.form.requestSubmit(); await T.W(200); },
  'poste-z7-inventaire': async () => { await SV.open(); await SV.nav('Appareils'); },
  'poste-z7-boss': async () => { const h = __tk.match(/PC-[A-Z]+-\d+/)[0]; await PT.en(); await PT.enKey(h); await PT.enBtn('Désactiver'); },
});
Object.assign(PT, {
  oldNew: () => { const m = __tk.match(/PC-[A-Z]+-\d+/g); return m; },
  async appOn(host, name) { await SV.dev(host, host); await SV.tab('Logiciels'); await SV.btn('＋ Installer une application'); T.vis('.nj .nj-tr').find((r) => r.querySelector('b')?.textContent === name).querySelector('button').click(); await T.W(200); },
  async enDel(name) { await PT.enDev(name); await PT.enBtn('Supprimer'); await PT.enBtn('Oui'); },
});
Object.assign(SVRUN, {
  'poste-z8-preparer': async () => { const [old] = PT.oldNew(); await SV.open(); await SV.dev(old, old); await SV.tab('Logiciels'); },
  'poste-z8-donnees': async () => { const [old] = PT.oldNew(); await SV.open(); await PT.runOn(old, 'Vérifier la synchro OneDrive'); },
  'poste-z8-nouveau': async () => { const n = __tk.match(/Nomme-le (PC-\S+) et/)[1]; const [, m, p] = __tk.match(/compte : (\S+@entreprise\.fr), mot de passe provisoire (\S+) \(/); await PT.rename(n); await T.W(1500); await PT.join(m, p); },
  'poste-z8-jourj': async () => { const n = __tk.match(/sur (PC-\S+) depuis/)[1]; await SV.open(); await PT.appOn(n, 'DevisPro 2026'); },
  'poste-z8-effacer': async () => { const old = __tk.match(/ancien PC \((PC-\S+)\)/)[1]; await SV.open(); await PT.runOn(old, 'Réinitialiser Windows'); await PT.en(); await PT.enDel(old); },
  'poste-z8-boss': async () => { const [, old, nw] = __tk.match(/(PC-\S+) → (PC-\S+) \(/); await SV.open(); await PT.runOn(old, 'Vérifier la synchro OneDrive'); await PT.appOn(nw, 'SignaturePro'); await PT.runOn(old, 'Réinitialiser Windows'); await PT.en(); await PT.enDel(old); },
});
'PT ok';
