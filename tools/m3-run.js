// Résolution automatique des missions de l'île Microsoft 365 (outil de test, pas chargé par l'appli).
// for (const s of ['test-solver','sv-test','sv-run','pl-run','pt-run','m3-run']) eval(await (await fetch('/tools/'+s+'.js?'+Date.now())).text()); await GO('m365-z0-tenant')
window.M3 = {
  r: () => SV.route(),
  HOST: { admin: 'admin.microsoft.com', entra: 'entra.microsoft.com', exo: 'admin.exchange.microsoft.com', def: 'security.microsoft.com', teams: 'admin.teams.microsoft.com', sp: 'entreprise.sharepoint.com', dns: 'manager.domainefacile.fr', intune: 'intune.microsoft.com' },
  DEEP: { admin: { users: '#/users', deleted: '#/deletedusers', groups: '#/groups', licenses: '#/licenses', roles: '#/rolemanagement', health: '#/servicehealth', domains: '#/domains' }, entra: { users: '#view/users', signins: '#view/signins', ca: '#view/conditionalaccess' }, exo: { mailboxes: '#/mailboxes', groups: '#/groups', resources: '#/resources', trace: '#/messagetrace', rules: '#/transportrules' }, def: { quarantine: 'quarantine', dkim: 'authentication', outbound: 'antispam', submissions: 'reportsubmission', score: 'securescore' }, dns: { zone: 'zone' }, teams: { teams: '#/teams', guest: '#/orgwidesettings/guestaccess' }, intune: { devices: '#view/devices' } },
  NAV: { admin: { users: 'Utilisateurs actifs', deleted: 'Utilisateurs supprimés', groups: 'Équipes et groupes', licenses: 'Licences', roles: 'Rôles', health: 'Santé du service', domains: 'Domaines' }, entra: { users: 'Utilisateurs', signins: 'Journaux de connexion', ca: 'Accès conditionnel' }, exo: { mailboxes: 'Boîtes aux lettres', groups: 'Groupes', resources: 'Ressources', trace: 'Suivi des messages', rules: 'Règles' }, def: { quarantine: 'Quarantaine', dkim: 'Authentification', outbound: 'Stratégies anti-spam', submissions: 'Soumissions', score: 'Score' }, teams: { teams: 'Gérer les équipes', guest: 'Accès invité' }, intune: { devices: 'Tous les appareils' } },
  LBL: { admin: 'Admin Microsoft 365', entra: 'Entra', exo: 'Exchange', def: 'Defender', teams: 'Teams admin', sp: 'SharePoint', dns: 'DomaineFacile', intune: 'Intune' },
  root: () => T.vis('.edge-page')[0],
  btn: (t) => T.vis('.edge-page button').find((b) => b.textContent.trim().startsWith(t)),
  async click(t) { const b = M3.btn(t); if (!b) throw new Error('bouton ' + t); b.click(); await T.W(150); },
  // Ouvrir un site et une page : clic = Edge › favori › menu ; raccourci = ⊞ + R › adresse directe.
  async open(site, page) {
    const edgeOpen = T.vis('.edge-favs').length;
    if (M3.r() === 'clic') {
      if (!edgeOpen) { T.vis('.tb-start')[0].click(); await T.W(150); T.vis('.sm-item').find((x) => x.textContent.includes('Microsoft Edge')).click(); await T.W(250); }
      T.vis('.edge-fav').find((b) => b.textContent.includes(M3.LBL[site])).click(); await T.W(250);
      if (page) await M3.nav(site, page);
    } else { await T.winR(`https://${M3.HOST[site]}/${(M3.DEEP[site] || {})[page] || ''}`.replace(/\/$/, '')); await T.W(350); }
  },
  async nav(site, page) { T.vis('.edge-page .en-nav button').find((b) => b.textContent.includes(M3.NAV[site][page])).click(); await T.W(150); },
  async row(t) { const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(t)); if (!r) throw new Error('ligne ' + t); r.click(); await T.W(150); },
  async tab(t) { T.vis('.edge-page .ms-tabs button').find((b) => b.textContent === t).click(); await T.W(150); },
  set(label, val) { const i = T.vis(`.edge-page [aria-label="${label}"]`)[0]; if (!i) throw new Error('champ ' + label); if (i.type === 'checkbox' || i.type === 'radio') i.checked = val; else if (i.tagName === 'SELECT') { i.value = [...i.options].find((o) => o.value === val || o.text.includes(val)).value; } else i.value = val; },
  async user(name) { await M3.row(name); },
  async ps(c, ms = 900) { if (!T.vis('.cmd-in').length || !T.vis('.cmd-in').some((x) => x.closest('[data-app="ps"], .ps'))) { if (M3.r() === 'clic') await PT.menu('Système Windows', 'Windows PowerShell'); else await T.winR('powershell'); await T.W(300); } return T.cmd(c, ms); },
};
Object.assign(SVRUN, {
  'm365-z0-tenant': async () => { await M3.open('admin', 'domains'); },
  'm365-z0-licences': async () => { await M3.open('admin', 'licenses'); },
  'm365-z0-services': async () => { await M3.open('admin', 'health'); },
  'm365-z0-roles': async () => { await M3.open('admin', 'roles'); },
  'm365-z0-centre': async () => { const n = __tk.match(/Infos sur (.+)\n/)?.[1] || __tk.match(/appeler (.+?), regarde/)[1]; await M3.open('admin', 'users'); await M3.user(n.trim()); await M3.tab('Licences et applications'); },
  'm365-z0-boss': async () => { await M3.open('admin', 'health'); T.vis('.edge-page .en-tr').find((r) => r.textContent.includes('dégradé')).click(); await T.W(150); },
});
const SK = { basic: 'Microsoft 365 Business Basic', std: 'Microsoft 365 Business Standard', prem: 'Microsoft 365 Business Premium' };
const plainL = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
Object.assign(M3, {
  async wizard(full, lic) {
    const [first, ...rest] = full.split(' '); const last = rest.join(' ');
    await M3.click('＋ Ajouter un utilisateur');
    M3.set('Prénom', first); M3.set('Nom', last); M3.set('Nom d’utilisateur', plainL(`${first}.${last}`)); await M3.click('Suivant');
    M3.set('Emplacement', 'France'); if (lic) M3.set(SK[lic], true); else M3.set('Sans licence', true); await M3.click('Suivant');
    await M3.click('Suivant'); await M3.click('Terminer l’ajout');
  },
  async back() { const b = T.vis('.edge-page .en-link')[0]; if (b) { b.click(); await T.W(150); } },
  async licSave(loc, lics) { M3.set('Emplacement', loc); for (const [k, on] of Object.entries(lics)) M3.set(SK[k], on); await M3.click('Enregistrer les modifications'); },
  async groupAdd(g, name) { await M3.row(g); M3.set('Ajouter un membre', name); await M3.click('Ajouter des membres'); },
});
// Le nom d'un salarié bloqué qui garde une licence (dans la liste de la licence Premium)
M3.blockedIn = () => T.vis('.edge-page .en-tr:not(.head)').find((r) => /bloqu/i.test(r.textContent))?.querySelector('b')?.textContent.replace(/\s*\(bloqué\)/, '').trim();
Object.assign(SVRUN, {
  'm365-z1-creer': async () => { const n = __tk.match(/Arrivée de (.+)/)[1].trim(); await M3.open('admin', 'users'); await M3.wizard(n, 'std'); },
  'm365-z1-licence': async () => { const n = document.querySelector('.ticket b, .tk-from')?.textContent; const who = __tk.match(/De\s*:?\s*([^\n(]+)/)?.[1]?.trim(); await M3.open('admin', 'users'); const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes('Sans licence') && !x.textContent.includes('urgence')); r.click(); await T.W(150); await M3.tab('Licences et applications'); await M3.licSave('France', { std: true }); },
  'm365-z1-groupe': async () => { const n = __tk.match(/Premium pour (.+)/)[1].trim(); await M3.open('admin', 'groups'); await M3.groupAdd('Licence Premium', n); await M3.nav('admin', 'users'); await M3.user(n); await M3.tab('Licences et applications'); },
  'm365-z1-plus': async () => { const n = __tk.match(/impossible pour (.+)/)[1].trim(); await M3.open('admin', 'licenses'); await M3.row('Premium'); const old = M3.blockedIn(); await M3.nav('admin', 'users'); await M3.user(old); await M3.tab('Licences et applications'); await M3.licSave('France', { prem: false }); await M3.back(); await M3.user(n); await M3.tab('Licences et applications'); },
  'm365-z1-nom': async () => { const m = __tk.match(/m’appelle maintenant (\S+) (\S+)\./); const first = m[1], nl = m[2]; await M3.open('admin', 'users'); const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.querySelector('b')?.textContent.startsWith(first + ' ')); const full = r.querySelector('b').textContent.trim(); r.click(); await T.W(150);
    await M3.click('Modifier'); M3.set('Nom', nl); M3.set('Nom d’affichage', `${first} ${nl}`); await M3.click('Enregistrer'); await M3.click('Gérer'); M3.set('Nom d’utilisateur principal', plainL(`${first}.${nl}`)); T.vis('.edge-page .ms-dlg button').filter((b) => b.textContent === 'Enregistrer').at(-1).click(); await T.W(150); },
  'm365-z1-boss': async () => { const m = __tk.match(/arrivent : (.+?) et (.+?) \(Business Standard\), et (.+?), nouvelle/); await M3.open('admin', 'users'); await M3.wizard(m[1], 'std'); await M3.back(); await M3.wizard(m[2], 'std'); await M3.back();
    await M3.nav('admin', 'licenses'); await M3.row('Premium'); const old = M3.blockedIn(); await M3.nav('admin', 'users'); await M3.user(old); await M3.tab('Licences et applications'); await M3.licSave('France', { prem: false }); await M3.back();
    await M3.wizard(m[3], null); await M3.nav('admin', 'groups'); await M3.groupAdd('Licence Premium', m[3]); },
});
const UPN = (full) => plainL(full.replace(' ', '.')) + '@entreprise.fr';
Object.assign(M3, {
  async psOpen() { await T.winR('powershell'); await T.W(300); await T.cmd('Connect-MgGraph', 900); },
  who() { return (__tk.match(/Demandeur\s*\n?\s*([^\n]+)/) || [])[1]?.trim(); },
  async en(name, tab) { await M3.row(name); if (tab) await M3.tab(tab); },
});
Object.assign(SVRUN, {
  'm365-z2-reset': async () => { const n = M3.who(); if (M3.r() === 'clic') { await M3.open('admin', 'users'); await M3.user(n); await M3.click('🔑 Réinitialiser'); T.vis('.edge-page .ms-dlg button').find((b) => b.textContent === 'Réinitialiser le mot de passe').click(); await T.W(150); }
    else { await M3.psOpen(); await T.cmd(`Update-MgUser -UserId ${UPN(n)} -PasswordProfile @{Password="Nouveau2026!"; ForceChangePasswordNextSignIn=$true}`); } },
  'm365-z2-couper': async () => { const n = __tk.match(/accès de (.+)/)[1].trim(); if (M3.r() === 'clic') { await M3.open('admin', 'users'); await M3.user(n); await M3.click('🚫 Bloquer'); await M3.click('🔑 Réinitialiser'); T.vis('.edge-page .ms-dlg button').find((b) => b.textContent === 'Réinitialiser le mot de passe').click(); await T.W(150); await M3.click('Se déconnecter de toutes'); }
    else { const u = UPN(n); await M3.psOpen(); await T.cmd(`Update-MgUser -UserId ${u} -AccountEnabled:$false`); await T.cmd(`Update-MgUser -UserId ${u} -PasswordProfile @{Password="Nouveau2026!"; ForceChangePasswordNextSignIn=$true}`); await T.cmd(`Revoke-MgUserSignInSession -UserId ${u}`); } },
  'm365-z2-mfa': async () => { const n = __tk.match(/MFA de (.+)/)[1].trim(); await M3.open('entra', 'users'); await M3.en(n, 'Méthodes d’authentification'); },
  'm365-z2-perdu': async () => { const n = M3.who(); await M3.open('entra', 'users'); await M3.en(n, 'Méthodes d’authentification'); await M3.click('Exiger un nouvel'); await M3.click('Révoquer les sessions'); },
  'm365-z2-journaux': async () => { const n = __tk.match(/compte de (.+)/)[1].trim(); await M3.open('entra', 'signins'); const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(n) && x.textContent.includes('Échec')); r.click(); await T.W(150); },
  'm365-z2-boss': async () => { const m = __tk.match(/matin, (.+?), (.+?) et (.+?) n’arrivent/); await M3.open('entra', 'signins'); await M3.row('Échec'); await M3.back();
    await M3.nav('entra', 'users'); await M3.en(m[2], 'Méthodes d’authentification'); await M3.click('Exiger un nouvel');
    if (M3.r() === 'clic') { T.vis('.edge-fav').find((b) => b.textContent.includes('Admin Microsoft 365')).click(); await T.W(250); await M3.nav('admin', 'users'); } else { await T.winR('https://admin.microsoft.com/#/users'); await T.W(350); }
    await M3.user(m[1]); await M3.click('✔ Débloquer'); await M3.back(); await M3.user(m[3]); await M3.click('🔑 Réinitialiser'); T.vis('.edge-page .ms-dlg button').find((b) => b.textContent === 'Réinitialiser le mot de passe').click(); await T.W(150); },
});
Object.assign(M3, {
  async psExo() { await T.winR('powershell'); await T.W(300); await T.cmd('Connect-ExchangeOnline', 1000); },
  async deleg(box, rightLabel, name) { M3.set(rightLabel, name); const card = T.vis('.edge-page .ms-card').find((c) => c.querySelector('b')?.textContent === rightLabel); card.querySelector('.en-bar:last-child button').click(); await T.W(150); },
  async eacShared(name, login) { await M3.click('＋ Ajouter une boîte aux lettres partagée'); M3.set('Nom d’affichage', name); M3.set('Adresse e-mail', login); await M3.click('Créer'); },
  async eacRoom(name, login, cap) { await M3.click('＋ Ajouter une ressource'); M3.set('Type de ressource', 'room'); M3.set('Nom', name); M3.set('Adresse e-mail', login); M3.set('Capacité', String(cap)); M3.set('Accepter automatiquement', true); await M3.click('Créer'); },
  async psRoom(name, login, cap) { await T.cmd(`New-Mailbox -Room -Name "${name}" -PrimarySmtpAddress ${login}@entreprise.fr`); await T.cmd(`Set-Mailbox -Identity ${login}@entreprise.fr -ResourceCapacity ${cap}`); await T.cmd(`Set-CalendarProcessing -Identity ${login}@entreprise.fr -AutomateProcessing AutoAccept`); },
});
const roomOf = () => { const m = __tk.match(/« Salle (\S+) » \((\d+) places/); return { name: `Salle ${m[1]}`, login: `salle.${plainL(m[1])}`, cap: +m[2] }; };
Object.assign(SVRUN, {
  'm365-z3-types': async () => { if (M3.r() === 'clic') await M3.open('exo', 'mailboxes'); else { await M3.psExo(); await T.cmd('Get-Mailbox -RecipientTypeDetails SharedMailbox'); } },
  'm365-z3-partagee': async () => { const m = __tk.match(/« Contact » avec cette adresse\. (.+?) et (.+?) doivent/); const a = UPN(m[1]), b = UPN(m[2]);
    if (M3.r() === 'clic') { await M3.open('exo', 'mailboxes'); await M3.eacShared('Contact', 'contact'); for (const n of [m[1], m[2]]) { await M3.deleg('', 'Accès total', n); await M3.deleg('', 'Envoyer en tant que', n); } }
    else { await M3.psExo(); await T.cmd('New-Mailbox -Shared -Name "Contact" -PrimarySmtpAddress contact@entreprise.fr'); for (const u of [a, b]) { await T.cmd(`Add-MailboxPermission -Identity contact@entreprise.fr -User ${u} -AccessRights FullAccess`); await T.cmd(`Add-RecipientPermission -Identity contact@entreprise.fr -Trustee ${u} -AccessRights SendAs -Confirm:$false`); } } },
  'm365-z3-droits': async () => { const m = __tk.match(/^(.+?) devient l’assistant·e de (.+?)\./m); if (M3.r() === 'clic') { await M3.open('exo', 'mailboxes'); await M3.row(m[2]); await M3.tab('Délégation'); await M3.deleg('', 'Envoyer de la part de', m[1]); } else { await M3.psExo(); await T.cmd(`Set-Mailbox -Identity ${UPN(m[2])} -GrantSendOnBehalfTo ${UPN(m[1])}`); } },
  'm365-z3-alias': async () => { const al = __tk.match(/l’adresse (\S+)@entreprise\.fr/)[1]; const n = __tk.match(/dans la boîte de (.+?)\./)[1]; if (M3.r() === 'clic') { await M3.open('exo', 'mailboxes'); await M3.row(n); await M3.tab('Adresses e-mail'); M3.set('Nouvelle adresse', al); await M3.click('Ajouter'); } else { await M3.psExo(); await T.cmd(`Set-Mailbox -Identity ${UPN(n)} -EmailAddresses @{add="${al}@entreprise.fr"}`); } },
  'm365-z3-salle': async () => { const r = roomOf(); if (M3.r() === 'clic') { await M3.open('exo', 'resources'); await M3.eacRoom(r.name, r.login, r.cap); } else { await M3.psExo(); await M3.psRoom(r.name, r.login, r.cap); } },
  'm365-z3-boss': async () => { const m = __tk.match(/pour (\S+), (\S+) et (\S+) : lire/); const r = roomOf(); const names = [m[1], m[2], m[3]];
    if (M3.r() === 'clic') { await M3.open('exo', 'mailboxes'); await M3.eacShared('Accueil', 'accueil'); await M3.nav('exo', 'groups'); await M3.row('Liste Accueil'); await M3.click('🗑 Supprimer le groupe'); await M3.click('Supprimer'); await M3.nav('exo', 'mailboxes'); await M3.eacShared('Accueil', 'accueil');
      for (const f of names) { const full = [...T.vis('.edge-page select[aria-label="Accès total"]')[0].options].find((o) => o.text.startsWith(f + ' ')).text; await M3.deleg('', 'Accès total', full); await M3.deleg('', 'Envoyer en tant que', full); } await M3.nav('exo', 'resources'); await M3.eacRoom(r.name, r.login, r.cap); }
    else { await M3.psExo(); await T.cmd('New-Mailbox -Shared -Name "Accueil" -PrimarySmtpAddress accueil@entreprise.fr'); await T.cmd('Remove-DistributionGroup -Identity accueil@entreprise.fr'); await T.cmd('New-Mailbox -Shared -Name "Accueil" -PrimarySmtpAddress accueil@entreprise.fr');
      await T.cmd('Get-Mailbox -RecipientTypeDetails UserMailbox', 600); const out = T.vis('.cmd-out').map((o) => o.textContent).join(' '); for (const f of names) { const upn = (out.match(new RegExp(`(${plainL(f)}\\.[a-z-]+@entreprise\\.fr)`)) || [])[1]; await T.cmd(`Add-MailboxPermission -Identity accueil -User ${upn} -AccessRights FullAccess`); await T.cmd(`Add-RecipientPermission -Identity accueil -Trustee ${upn} -AccessRights SendAs`); } await M3.psRoom(r.name, r.login, r.cap); } },
});
window.OL = {
  btn: (t) => T.vis('.ol button').find((b) => b.textContent.trim().startsWith(t)),
  async click(t) { const b = OL.btn(t); if (!b) throw new Error('outlook bouton ' + t); b.click(); await T.W(150); },
  set(label, val) { const i = T.vis(`.ol [aria-label="${label}"]`)[0]; if (!i) throw new Error('outlook champ ' + label); if (i.type === 'checkbox' || i.type === 'radio') i.checked = val; else if (i.tagName === 'SELECT') i.value = [...i.options].find((o) => o.value === val || o.text === val || o.text.startsWith(val)).value; else i.value = val; },
  async open() { if (M3.r() === 'clic') { T.vis('.tb-start')[0].click(); await T.W(150); T.vis('.sm-item').find((x) => x.textContent.trim() === 'Outlook').click(); } else await T.winR('outlook'); await T.W(250); },
  async file() { if (M3.r() === 'clic') await OL.click('Fichier'); else { T.vis('.ol')[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'f', altKey: true, bubbles: true })); await T.W(150); } },
  async card(t) { await OL.click(t); },
};
const tkDate = (s) => s.split('/').reverse().join('-');
Object.assign(SVRUN, {
  'm365-z4-partagee': async () => { await OL.open(); await OL.file(); await OL.click('Boîtes aux lettres supplémentaires'); OL.set('Adresse de la boîte', 'contact@entreprise.fr'); await OL.click('Ajouter'); },
  'm365-z4-regles': async () => { const m = __tk.match(/\((\S+@\S+)\) par jour.*dossier « (.+?) »/s); await OL.open(); await OL.click('📁 Nouveau dossier'); OL.set('Nom du dossier', m[2]); await OL.click('OK'); await OL.file(); await OL.click('Gérer les règles et alertes'); OL.set('De', m[1]); OL.set('Dossier', m[2]); await OL.click('Terminer'); },
  'm365-z4-signature': async () => { const n = __tk.match(/Signature de (.+)/)[1].trim(); const tel = __tk.match(/Tél\. : ([\d ]+)/)[1].trim(); const svc = __tk.match(/\(service (.+?)\)/)[1]; await OL.open(); await OL.file(); await OL.click('Options');
    const T2 = window.__tk; OL.set('Nom de la signature', 'Entreprise'); OL.set('Modifier la signature', `${n}\n${svc}\nEntreprise\nTél. : ${tel}`); await OL.click('Enregistrer la signature'); OL.set('Nouveaux messages', 'Entreprise'); OL.set('Réponses/transferts', 'Entreprise'); await OL.click('OK'); },
  'm365-z4-absence': async () => { const m = __tk.match(/du (\d\d\/\d\d\/\d{4}) au (\d\d\/\d\d\/\d{4})/); await OL.open(); await OL.file(); await OL.click('Réponses automatiques'); await OL.click('Réponses automatiques');
    OL.set('Envoyer des réponses automatiques', true); OL.set('Envoyer uniquement pendant cette période', true); OL.set('Heure de début', tkDate(m[1])); OL.set('Heure de fin', tkDate(m[2])); OL.set('Dans mon organisation', `Je suis absent jusqu’au ${m[2]}.`); OL.set('Répondre aux personnes extérieures', true); OL.set('En dehors de mon organisation', `Bonjour, je suis absent jusqu’au ${m[2]}. Merci.`); await OL.click('OK'); },
  'm365-z4-agenda': async () => { const n = __tk.match(/^(.+?) doit pouvoir gérer/m)[1]; await OL.open(); await OL.file(); await OL.click('Accès délégué'); OL.set('Délégué', n); OL.set('Calendrier', 'Éditeur'); OL.set('Boîte de réception', 'Aucun'); await OL.click('OK'); },
  'm365-z4-boss': async () => { const n = __tk.match(/^(.+?) est mon nouvel/m)[1]; const f = n.split(' ')[0]; const boss = M3.who(); const m = __tk.match(/du (\d\d\/\d\d\/\d{4}) au (\d\d\/\d\d\/\d{4})/);
    await OL.open(); await OL.file(); await OL.click('Accès délégué'); OL.set('Délégué', n); OL.set('Calendrier', 'Éditeur'); OL.set('Boîte de réception', 'Aucun'); await OL.click('OK');
    await OL.click('Réponses automatiques'); OL.set('Envoyer des réponses automatiques', true); OL.set('Envoyer uniquement pendant cette période', true); OL.set('Heure de début', tkDate(m[1])); OL.set('Heure de fin', tkDate(m[2])); OL.set('Dans mon organisation', `En déplacement, contactez ${f}.`); OL.set('Répondre aux personnes extérieures', true); OL.set('En dehors de mon organisation', `En déplacement : merci de contacter ${f}.`); await OL.click('OK');
    T.vis('.tb-start')[0].click(); await T.W(150); T.vis('.sm-item').find((x) => x.textContent.includes('Microsoft Edge')).click(); await T.W(250); T.vis('.edge-fav').find((b) => b.textContent.includes('Exchange')).click(); await T.W(250); await M3.nav('exo', 'mailboxes'); await M3.row(boss); await M3.tab('Délégation'); await M3.deleg('', 'Accès total', n); await M3.deleg('', 'Envoyer de la part de', n); },
});
Object.assign(M3, {
  async trace(from) { if (M3.r() === 'clic') { await M3.open('exo', 'trace'); M3.set('Expéditeur', from); await M3.click('Rechercher'); } else { await M3.psExo(); await T.cmd(`Get-MessageTraceV2 -SenderAddress ${from}`); } },
  async spf(inc) { const r = T.vis('.edge-page .en-tr').find((x) => x.textContent.includes('v=spf1')); [...r.querySelectorAll('button')].find((b) => b.textContent === 'Modifier').click(); await T.W(150); M3.set('Valeur', `v=spf1 include:spf.protection.outlook.com include:${inc} -all`); await M3.click('Enregistrer'); },
  async cname(n, v) { await M3.click('＋ Ajouter un enregistrement'); M3.set('Type', 'CNAME'); M3.set('Nom (sous-domaine)', n); M3.set('Valeur (cible)', v); await M3.click('Ajouter'); },
  async fav(lbl) { if (!T.vis('.edge-favs').length) { T.vis('.tb-start')[0].click(); await T.W(150); T.vis('.sm-item').find((x) => x.textContent.includes('Microsoft Edge')).click(); await T.W(250); } T.vis('.edge-fav').find((b) => b.textContent.includes(lbl)).click(); await T.W(250); },
  async cmdq(q) { await T.winR('cmd'); await T.W(300); await T.cmd(q); },
});
Object.assign(SVRUN, {
  'm365-z5-suivi': async () => { await M3.trace(UPN(M3.who())); },
  'm365-z5-ndr': async () => { await M3.trace(UPN(M3.who())); if (M3.r() === 'clic') { await M3.row('Échec'); } },
  'm365-z5-quarantaine': async () => { await M3.open('def', 'quarantine'); await M3.row('Commande'); await M3.click('✔ Libérer'); await M3.click('Libérer le message'); await M3.row('URGENT'); await M3.click('🗑 Supprimer'); },
  'm365-z5-dns': async () => { if (M3.r() === 'clic') await M3.fav('DomaineFacile'); else { await M3.cmdq('nslookup -type=mx entreprise.fr'); await T.cmd('nslookup -type=txt entreprise.fr'); } },
  'm365-z5-spf': async () => { if (M3.r() === 'clic') await M3.fav('DomaineFacile'); else { await T.winR('https://manager.domainefacile.fr/zone'); await T.W(350); } await M3.spf('spf.facturo.example'); await M3.cmdq('nslookup -type=txt entreprise.fr'); },
  'm365-z5-boss': async () => { await M3.trace('newsletter@entreprise.fr'); if (M3.r() === 'clic') { await M3.fav('DomaineFacile'); } else { await T.winR('https://manager.domainefacile.fr/zone'); await T.W(350); }
    await M3.spf('spf.mailcampagne.example'); await M3.cname('selector1._domainkey', 'selector1-entreprise-fr._domainkey.entreprise.onmicrosoft.com'); await M3.cname('selector2._domainkey', 'selector2-entreprise-fr._domainkey.entreprise.onmicrosoft.com');
    if (M3.r() === 'clic') await M3.fav('Defender'); else { await T.winR('https://security.microsoft.com/authentication'); await T.W(350); } await M3.click('Activer'); },
});
Object.assign(M3, {
  async teamPs(name, owner, mems) { await T.winR('powershell'); await T.W(300); await T.cmd('Connect-MicrosoftTeams', 900); const out = await T.cmd(`New-Team -DisplayName "${name}" -Visibility Private -Owner ${owner}`); const gid = out.match(/([0-9a-f]{8}-1a2b-4c3d-8e9f-[0-9a-f]{12})/)[1]; for (const m of mems) await T.cmd(`Add-TeamUser -GroupId ${gid} -User ${m} -Role Member`); },
  async teamUi(name, ownerFull, memFulls) { await M3.click('＋ Ajouter'); M3.set('Nom de l’équipe', name); M3.set('Confidentialité', 'private'); M3.set('Propriétaire', ownerFull); await M3.click('Appliquer'); for (const m of memFulls) { M3.set('Ajouter un membre', m); M3.set('Rôle', 'member'); T.vis('.edge-page .en-bar button').find((b) => b.textContent === 'Ajouter').click(); await T.W(150); } },
  async sp(id, view) { if (M3.r() === 'clic') { await M3.fav('SharePoint'); await M3.row(`/sites/${id}`); if (view !== 'docs') { T.vis('.edge-page .en-nav button').find((b) => b.textContent.includes(view === 'perms' ? 'Autorisations' : 'Corbeille')).click(); await T.W(150); } } else { await T.winR(`https://entreprise.sharepoint.com/sites/${id}${view === 'perms' ? '/_layouts/15/user.aspx' : view === 'bin' ? '/_layouts/15/recyclebin.aspx' : ''}`); await T.W(350); } },
  async fileBtn(file, t) { const r = T.vis('.edge-page .en-tr').find((x) => x.textContent.includes(file)); [...r.querySelectorAll('button')].find((b) => b.textContent.startsWith(t)).click(); await T.W(150); },
  async guest(mail) { await M3.click('Ajouter un invité'); },
});
const fullOf = (first) => [...document.querySelectorAll('.edge-page select option')].map((o) => o.text).find((t) => t.startsWith(first + ' '));
Object.assign(SVRUN, {
  'm365-z6-equipe': async () => { const m = __tk.match(/« Projet (.+?) » : (.+?) en est le\/la propriétaire, (.+?) et (.+?) sont membres/); const name = `Projet ${m[1]}`;
    if (M3.r() === 'clic') { await M3.open('teams', 'teams'); await M3.teamUi(name, m[2], [m[3], m[4]]); } else await M3.teamPs(name, UPN(m[2]), [UPN(m[3]), UPN(m[4])]); },
  'm365-z6-invite': async () => { const mail = __tk.match(/\((\S+@\S+)\)/)[1]; const p = __tk.match(/équipe « (.+?) »/)[1]; await M3.open('teams', 'guest'); M3.set('Accès invité', true); await M3.click('Enregistrer'); await M3.nav('teams', 'teams'); await M3.row(p); M3.set('Adresse de l’invité', mail); [...T.vis('.edge-page .ms-card button')].find((b) => b.textContent === 'Ajouter').click(); await T.W(150); },
  'm365-z6-droits': async () => { const m = __tk.match(/: (.+?) doit pouvoir MODIFIER les documents, (.+?) doit seulement/); await M3.sp('direction', 'perms'); M3.set('Ajouter à Membres', m[1]); [...T.vis('.edge-page .ms-card')].find((c) => c.textContent.startsWith('Membres')).querySelector('.en-bar button').click(); await T.W(150); M3.set('Ajouter à Visiteurs', m[2]); [...T.vis('.edge-page .ms-card')].find((c) => c.textContent.startsWith('Visiteurs')).querySelector('.en-bar button').click(); await T.W(150); },
  'm365-z6-partage': async () => { await M3.sp('commercial', 'docs'); await M3.fileBtn('Catalogue 2027.pdf', 'Partager'); M3.set('Qui peut utiliser le lien', 'people'); M3.set('Personnes', 'achats@client-beta.example'); M3.set('Autorisation', 'view'); await M3.click('Envoyer'); },
  'm365-z6-version': async () => { await M3.sp('commercial', 'docs'); await M3.fileBtn('Tarifs 2027.xlsx', 'Historique'); const r = T.vis('.edge-page .ms-dlg .en-tr').find((x) => x.textContent.includes('5.0')); r.querySelector('button').click(); await T.W(150);
    if (M3.r() === 'clic') { T.vis('.edge-page .en-nav button').find((b) => b.textContent.includes('Corbeille')).click(); await T.W(150); } else { await T.winR('https://entreprise.sharepoint.com/sites/commercial/_layouts/15/recyclebin.aspx'); await T.W(350); } await M3.click('Restaurer'); },
  'm365-z6-boss': async () => { const m = __tk.match(/« Horizon », (.+?) propriétaire, (\S+) et (\S+) membres/); const mail = __tk.match(/\((\S+@\S+)\)/)[1];
    if (M3.r() === 'clic') { await M3.open('teams', 'teams'); } else { await T.winR('https://admin.teams.microsoft.com/#/teams'); await T.W(350); }
    await M3.click('＋ Ajouter'); M3.set('Nom de l’équipe', 'Horizon'); M3.set('Confidentialité', 'private'); M3.set('Propriétaire', m[1]); await M3.click('Appliquer');
    for (const f of [m[2], m[3]]) { M3.set('Ajouter un membre', fullOf(f)); T.vis('.edge-page .en-bar button').find((b) => b.textContent === 'Ajouter').click(); await T.W(150); }
    await M3.nav('teams', 'guest'); M3.set('Accès invité', true); await M3.click('Enregistrer'); await M3.nav('teams', 'teams'); await M3.row('Horizon'); M3.set('Adresse de l’invité', mail); [...T.vis('.edge-page .ms-card button')].find((b) => b.textContent === 'Ajouter').click(); await T.W(150);
    await M3.sp('horizon', 'docs'); M3.set('Nouveau dossier', 'Confidentiel'); await M3.click('＋ Nouveau dossier'); await M3.fileBtn('Confidentiel', 'Gérer'); await M3.click('Arrêter l’héritage'); },
});
const rowBtn = async (rowText, btnText, sc = '.edge-page .en-tr') => { const r = T.vis(sc).find((x) => x.textContent.includes(rowText)); if (!r) throw new Error('ligne ' + rowText); [...r.querySelectorAll('button')].find((b) => b.textContent.startsWith(btnText)).click(); await T.W(150); };
const cutUser = async (n) => { if (M3.r() === 'clic') { await M3.open('admin', 'users'); await M3.user(n); await M3.click('🚫 Bloquer'); await M3.click('🔑 Réinitialiser'); T.vis('.edge-page .ms-dlg button').find((b) => b.textContent === 'Réinitialiser le mot de passe').click(); await T.W(150); await M3.click('Se déconnecter de toutes'); }
  else { const u = UPN(n); await M3.psOpen(); await T.cmd(`Update-MgUser -UserId ${u} -AccountEnabled:$false`); await T.cmd(`Update-MgUser -UserId ${u} -PasswordProfile @{Password="Nouveau2026!"; ForceChangePasswordNextSignIn=$true}`); await T.cmd(`Revoke-MgUserSignInSession -UserId ${u}`); } };
const killRule = async (upn) => { await M3.psExo(); const out = await T.cmd(`Get-InboxRule -Mailbox ${upn}`); const name = out.split('\n').find((l) => l.includes('Transférer à')).split(/\s+/)[0]; await T.cmd(`Remove-InboxRule -Mailbox ${upn} -Identity "${name}" -Confirm:$false`); };
Object.assign(SVRUN, {
  'm365-z7-phish': async () => { const s = __tk.match(/mail « (.+?) » avec/)[1]; await M3.open('def', 'submissions'); await rowBtn(s, 'Supprimer partout'); },
  'm365-z7-transfert': async () => { const n = __tk.match(/reçus par (.+?) doivent/)[1]; await M3.trace(UPN(n)); await M3.open('def', 'outbound'); await M3.click('＋ Créer une stratégie (sortant)'); M3.set('Nom de la stratégie', 'Transfert comptable'); M3.set('Utilisateurs', n); M3.set('Règles de transfert automatique', 'Activé (transfert autorisé)'); await M3.click('Créer'); },
  'm365-z7-regle': async () => { const n = M3.who(); if (M3.r() === 'clic') { await OL.open(); await OL.file(); await OL.click('Gérer les règles et alertes'); const c = T.vis('.ol .ms-card').find((x) => x.textContent.includes('transférer')); c.querySelector('button').click(); await T.W(150); } else await killRule(UPN(n)); },
  'm365-z7-ca': async () => { await M3.open('entra', 'ca'); await M3.row('Exiger la MFA'); M3.set('Activer la stratégie', 'on'); await M3.click('Enregistrer'); },
  'm365-z7-score': async () => { await M3.open('def', 'score'); await rowBtn('+10', 'Planifier'); await rowBtn('+8', 'Planifier'); },
  'm365-z7-boss': async () => { const n = M3.who(); await M3.open('entra', 'signins'); const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(n) && !/Nantes|Rennes|Angers/.test(x.textContent)); r.click(); await T.W(150);
    await cutUser(n); await killRule(UPN(n)); await M3.open('def', 'submissions'); await rowBtn('destinataires', 'Supprimer partout'); },
});
const z8 = {
  async box(n, boss) { if (M3.r() === 'clic') { await M3.open('exo', 'mailboxes'); await M3.row(n); await M3.tab('Autres'); await M3.click('Convertir'); await M3.tab('Délégation'); await M3.deleg('', 'Accès total', boss); }
    else { await M3.psExo(); await T.cmd(`Set-Mailbox -Identity ${UPN(n)} -Type Shared`); await T.cmd(`Add-MailboxPermission -Identity ${UPN(n)} -User ${UPN(boss)} -AccessRights FullAccess`); } },
  async lic(n) { await M3.open('admin', 'users'); await M3.user(n); await M3.tab('Licences et applications'); M3.set(SK.std, false); await M3.click('Enregistrer les modifications'); },
  async od(n, boss) { await M3.open('admin', 'users'); await M3.user(n); await M3.tab('OneDrive'); M3.set('Donner l’accès à', boss); await M3.click('Créer le lien vers les fichiers'); },
  async dev(first) { await M3.open('intune', 'devices'); await M3.row(`PC-PORT`); await M3.click('🧹 Réinitialiser'); await M3.click('Oui'); await M3.click('‹ Tous les appareils'); await M3.row(`iPhone de ${first}`); await M3.click('🚪 Mettre hors service'); await M3.click('Oui'); },
};
const leaver = () => __tk.match(/^(?:Départ de )?(.+?) (?:quitte|est parti)/m)[1];
Object.assign(SVRUN, {
  'm365-z8-jour': async () => { await cutUser(__tk.match(/^(.+?) quitte/m)[1]); },
  'm365-z8-boite': async () => { const n = __tk.match(/^(.+?) a quitté/m)[1]; const boss = M3.who(); await z8.box(n, boss); await z8.lic(n); },
  'm365-z8-onedrive': async () => { const n = __tk.match(/^(.+?) a quitté/m)[1]; await z8.od(n, M3.who()); },
  'm365-z8-appareils': async () => { const n = __tk.match(/^(.+?) part ce soir/m)[1]; await M3.open('intune', 'devices'); const me = n.split(' ')[0]; const pc = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(n) && x.textContent.includes('Entreprise')); pc.click(); await T.W(150); await M3.click('🧹 Réinitialiser'); await M3.click('Oui'); await M3.click('‹ Tous les appareils'); await M3.row(`iPhone de ${me}`); await M3.click('🚪 Mettre hors service'); await M3.click('Oui'); },
  'm365-z8-restaurer': async () => { const m = __tk.match(/compte de (.+?) au lieu de celui de (.+?) \(/); await M3.open('admin', 'deleted'); const r = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(m[1])); [...r.querySelectorAll('button')].find((b) => b.textContent === 'Restaurer').click(); await T.W(150);
    await M3.nav('admin', 'users'); await M3.user(m[2]); await M3.click('🗑 Supprimer'); T.vis('.edge-page .en-bar button').filter((b) => b.textContent === 'Supprimer').pop().click(); await T.W(150); },
  'm365-z8-boss': async () => { const n = __tk.match(/^(.+?) quitte/m)[1]; const boss = __tk.match(/responsable est (.+?)\./)[1]; await cutUser(n); await z8.box(n, boss); await z8.od(n, boss);
    await M3.open('intune', 'devices'); const pc = T.vis('.edge-page .en-tr:not(.head)').find((x) => x.textContent.includes(n) && x.textContent.includes('Entreprise')); pc.click(); await T.W(150); await M3.click('🧹 Réinitialiser'); await M3.click('Oui'); await M3.click('‹ Tous les appareils'); await M3.row(`iPhone de ${n.split(' ')[0]}`); await M3.click('🚪 Mettre hors service'); await M3.click('Oui');
    await z8.lic(n); },
});
'M3 ok';
