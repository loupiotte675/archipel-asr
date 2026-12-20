// Résolution automatique des missions de l'île Support (outil de test, pas chargé par l'appli).
// Dans la console : for (const s of ['test-solver','sv-test','sv-run']) eval(await (await fetch('/tools/'+s+'.js')).text()); await GO('support-z0-ticket')
const OBJ = () => document.querySelector('.obj').innerText;
const num = (re) => +OBJ().match(re)[1];
const firstOf = () => OBJ().match(/PC d(?:’|e )(\S+?) /)[1];
window.SVRUN = Object.assign(window.SVRUN || {}, {
  'support-z0-ticket': async () => { const tk = num(/ticket n° (\d+)/); await SV.open(); await SV.ticket(tk); },
  'support-z0-type': async () => { await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Nouvel arrivant'); },
  'support-z0-priorite': async () => { const tk = num(/ticket n° (\d+)/); await SV.open(); await SV.ticket(tk); await SV.save({ Priorité: 'Moyenne' }); const c = SV.coach(); await SV.save({ Priorité: 'Haute' }); return c; },
  'support-z0-sla': async () => { await SV.open(); await SV.nav('Gestion des tickets'); T.vis('.nj-boards button').find((b) => b.textContent.startsWith('Sans changement')).click(); await T.W(150); return SV.page().slice(0, 200); },
  'support-z0-niveaux': async () => { const f = firstOf(); await SV.open(); await SV.dev(f, f); return SV.coach(); },
  'support-z0-boss': async () => { const tk = num(/Ticket n° (\d+)/); await SV.open(); await SV.ticket(tk); await SV.save({ Priorité: 'Critique' }); await SV.ticket(tk + 1); await SV.save({ Priorité: 'Basse' }); await SV.ticket(tk + 2); await SV.save({ Priorité: 'Haute' }); const c = SV.coach(); await SV.save({ Priorité: 'Moyenne' }); return c; },
});
window.GO = async (id) => {
  const err = []; addEventListener('error', (e) => err.push(e.message)); addEventListener('unhandledrejection', (e) => err.push(String(e.reason)));
  window.__tk = document.querySelector('.ticket')?.innerText || ''; await T.toSim();
  let x; try { x = await SVRUN[id](); } catch (e) { x = 'ÉCHEC ' + e.message; }
  const r = await T.solveAll(true); await T.W(1000); await T.quiz(); await T.W(1000);
  return JSON.stringify({ id, route: SV.route(), x, r, objs: SV.objs(), coach: SV.coach(), err, end: document.querySelector('.done-head')?.innerText.replace(/\n/g, ' ') });
};
'GO ok';
// ---------- Zone 1 ----------
// Le demandeur : l'option de la liste qui commence par le n-ième prénom cité dans le ticket.
const names = () => [...document.querySelectorAll('.nj-field select')].find((s) => [...s.options].some((o) => o.text.includes('ne jamais deviner')));
const reqN = (first) => [...names().options].map((o) => o.text).find((t) => t.startsWith(first + ' '));
const tkFirst = (re) => (__tk.match(re) || [])[1];
SV.fill = async (o) => { SV.setIn('Objet', o.subject); SV.setSel('Organisation', 'Entreprise'); await T.W(50); SV.setSel('Emplacement', o.loc || 'Siège'); if (o.req) SV.setSel('Demandeur', reqN(o.req)); if (o.type) SV.setSel('Type', o.type); if (o.prio) SV.setSel('Priorité', o.prio); SV.setIn('Description', o.desc || 'Signalé par téléphone.'); await SV.btn('Créer'); return SV.coach(); };
Object.assign(SVRUN, {
  'support-z1-creer': async () => { const f = tkFirst(/c’est (\S+), du service/); await SV.open(); await SV.newTk(); const a = await SV.fill({ subject: `${f} ne peut plus imprimer`, loc: 'Siège', req: f }); await SV.newTk(); return [a, await SV.fill({ subject: 'Imprimante service - hors ligne', loc: 'Siège', req: f })]; },
  'support-z1-client': async () => { const f = tkFirst(/c’est (\S+)\. Mon PC/); await SV.open(); await SV.dev(f, f); const c = SV.coach(); await SV.tab('Tickets'); await SV.btn('＋ Créer un ticket'); return [c, await SV.fill({ subject: 'PC - lent après mise à jour', req: f })]; },
  'support-z1-prive': async () => { const tk = num(/ticket (\d{4})/); await SV.open(); await SV.ticket(tk); SV.setIn('Ajouter un commentaire', 'Spouleur redémarré via Outils › Services.'); await SV.btn('Enregistrer'); const a = SV.coach(); await SV.btn('✉️ Public'); SV.setIn('Ajouter un commentaire', 'IP 192.168.1.40 vérifiée'); await SV.btn('Enregistrer'); const b = SV.coach(); await SV.btn('✉️ Public'); SV.setIn('Ajouter un commentaire', 'Vos impressions fonctionnent de nouveau.'); await SV.btn('Enregistrer'); return [a, b, SV.coach()]; },
  'support-z1-statut': async () => { const tk = num(/Ticket (\d{4})/); await SV.open(); await SV.ticket(tk); await SV.save({ Statut: 'Fermé' }); const a = SV.coach(); await SV.save({ Statut: 'En attente retour client' }); return [a, SV.coach()]; },
  'support-z1-doublon': async () => { const f = tkFirst(/« Bonjour, (\S+) à l’appareil/); await SV.open(); await SV.newTk(); const a = SV.coach(); await SV.nav('Gestion des tickets'); await SV.row('Copieur'); SV.setIn('Ajouter un commentaire', `2e appel : ${f} aussi bloqué.`); await SV.btn('Enregistrer'); return [a]; },
  'support-z1-boss': async () => { const m = [...__tk.matchAll(/\d\) (\S+) /g)].map((x) => x[1]); await SV.open(); const out = []; await SV.newTk(); out.push(await SV.fill({ subject: 'Dossier partagé - inaccessible', req: m[1], prio: 'Moyenne' })); await SV.newTk(); out.push(await SV.fill({ subject: 'Dossier partagé - inaccessible', req: m[1], prio: 'Haute' })); await SV.newTk(); out.push(await SV.fill({ subject: 'Outlook - se ferme tout seul', req: m[0], prio: 'Moyenne' })); await SV.newTk(); out.push(await SV.fill({ subject: 'Acrobat Pro - installation', req: m[2], prio: 'Basse' })); await SV.newTk(); out.push(await SV.fill({ subject: 'Acrobat Pro - installation', req: m[2], prio: 'Basse', type: 'Demande' })); return out; },
});
// ---------- Zone 2 ----------
SV.ask = async (start) => { T.vis('.machines button').find((b) => /appel/.test(b.textContent))?.click(); await T.W(80); const b = T.vis('.call-q').find((x) => x.textContent.startsWith(start)); b?.click(); await T.W(350); return !!b; };
SV.pc = async () => { T.vis('.machines button').find((b) => /Ton PC/.test(b.textContent)).click(); await T.W(100); };
const callFirst = () => (__tk.match(/^Demandeur\s*\n?(\S+)/m) || __tk.match(/Demandeur\s+(\S+)/) || [])[1];
Object.assign(SVRUN, {
  'support-z2-cinq': async () => { const f = callFirst(); for (const q of ['Vous avez encore', 'Qu’est-ce qui', 'Depuis', 'Vos collègues', 'Quelque chose', 'Y a-t-il']) await SV.ask(q); const c = SV.coach(); await SV.pc(); await SV.open(); await SV.dev(f, f); await SV.tab('Logiciels'); return [f, c, SV.coach()]; },
  'support-z2-ouvertes': async () => { const f = callFirst(); for (const q of ['Google', 'Racontez', 'Que voyez', 'C’est seulement']) await SV.ask(q); const c = SV.coach(); await SV.pc(); await SV.open(); await SV.dev(f, f); return [f, c]; },
  'support-z2-message': async () => { const f = callFirst(); await SV.ask('Il dit quoi'); const a = SV.coach(); await SV.ask('Pouvez-vous me lire'); const code = T.vis('.call-b.them').at(-1).textContent.match(/0x\w+/)[0]; await SV.pc(); await SV.open(); await SV.newTk(); const b = await SV.fill({ subject: 'Outlook - erreur de connexion', req: f, desc: 'Impossible de se connecter.' }); await SV.newTk(); return [a, b, await SV.fill({ subject: 'Outlook - erreur de connexion', req: f, desc: `Message : Impossible de se connecter au serveur. Code ${code}.` })]; },
  'support-z2-portee': async () => { await SV.ask('Redémarrez'); const a = SV.coach(); await SV.ask('Vos collègues'); await SV.pc(); await SV.open(); if (SV.route() === 'clic') { await SV.nav('Appareils'); await SV.row('SRV-FICHIERS'); } else { const i = T.vis('.nj-search')[0]; i.value = 'SRV'; i.form.requestSubmit(); await T.W(200); } return [a, SV.coach()]; },
  'support-z2-reproduire': async () => { const f = callFirst(); await SV.pc(); await SV.open(); await SV.dev(f, f); await SV.btn('🖥 Remote'); const a = SV.coach(); await SV.ask('Je peux me connecter'); await SV.pc(); await SV.btn('🖥 Remote'); return [a, SV.coach()]; },
  'support-z2-boss': async () => { const f = callFirst(); for (const q of ['Calmez-vous', 'Je comprends', 'Depuis', 'Quelque chose', 'Que dit']) await SV.ask(q); await SV.pc(); await SV.open(); await SV.newTk(); const a = await SV.fill({ subject: 'Plus rien ne marche', req: f }); await SV.newTk(); return [a, await SV.fill({ subject: 'Outlook - demande le mot de passe en boucle', req: f })]; },
});
// ---------- Zone 3 ----------
SV.board = async (t) => { await SV.nav('Gestion des tickets'); T.vis('.nj-boards button').find((b) => b.textContent.startsWith(t)).click(); await T.W(120); };
SV.comment = async (text, pub, fields = {}) => { if (pub) await SV.btn('✉️ Public'); SV.setIn('Ajouter un commentaire', text); await SV.save(fields); return SV.coach(); };
SV.assign = async () => { await SV.btn('M’attribuer'); return SV.coach(); };
const tk0 = () => num(/(?:Ticket|ticket) (\d{4})/);
Object.assign(SVRUN, {
  'support-z3-file': async () => { const tk = tk0(); await SV.open(); await SV.ticket(tk); await SV.save({ Priorité: 'Haute' }); const a = SV.coach(); await SV.save({ Priorité: 'Critique' }); await SV.ticket(tk + 1); await SV.save({ Priorité: 'Basse' }); return [a, SV.coach()]; },
  'support-z3-relance': async () => { await SV.open(); await SV.board('Sans changement'); T.vis('.nj-tr')[1].click(); await T.W(150); const a = await SV.comment('Relance privée', false); const b = await SV.comment('Bonjour, avez-vous pu réessayer ?', true, { Statut: 'En attente retour client' }); return [a, b]; },
  'support-z3-grade': async () => { await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Fond d’écran'); const a = await SV.assign(); await SV.nav('Gestion des tickets'); await SV.row('Logiciel métier'); await SV.assign(); await SV.save({ Statut: 'En cours' }); return [a, SV.coach()]; },
  'support-z3-critique': async () => { await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Acrobat'); await SV.save({ Statut: 'En pause' }); const a = SV.coach(); await SV.comment('Téléchargé, pas encore installé.', false, { Statut: 'En pause' }); await SV.nav('Gestion des tickets'); await SV.row('Internet'); await SV.assign(); await SV.save({ Statut: 'En cours' }); return [a, SV.coach()]; },
  'support-z3-attribuer': async () => { await SV.open(); await SV.board('Tickets non attribués'); await SV.row('Écran'); const a = await SV.assign(); await SV.board('Tickets non attribués'); await SV.row('Imprimante'); await SV.assign(); await SV.board('Tickets non attribués'); await SV.row('Session'); await SV.assign(); await SV.board('Mes tickets'); return [a, SV.coach()]; },
  'support-z3-boss': async () => { await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Serveur de fichiers'); await SV.assign(); await SV.save({ Statut: 'En cours' }); const a = SV.coach(); await SV.save({ Statut: 'En cours', Priorité: 'Critique' }); await SV.board('Sans changement'); await SV.row('Scanner'); await SV.comment('Bonjour, avez-vous pu réessayer ?', true); return [a]; },
});
// ---------- Zone 4 ----------
SV.term = async (c) => { await SV.btn('>_ Outils'); T.vis('.nj-subtabs button').find((b) => b.textContent.startsWith('Terminal')).click(); await T.W(120); const i = T.vis('.nj-termf input')[0]; i.value = c; i.form.requestSubmit(); await T.W(200); };
SV.spool = async () => { if (SV.route() === 'clic') { await SV.btn('>_ Outils'); T.vis('.nj-tr').find((r) => r.textContent.includes('Spooler')).querySelector('button').click(); await T.W(150); } else await SV.term('Restart-Service Spooler'); return SV.coach(); };
SV.script = async () => { await SV.btn('▶ Exécuter'); T.vis('.nj-tr').find((r) => r.textContent.includes('Nettoyage')).querySelector('button').click(); await T.W(200); return SV.coach(); };
SV.patch = async () => { await SV.tab('Correctifs'); T.vis('.nj-tr').find((r) => r.textContent.includes('KB5048685'))?.querySelector('button')?.click(); await T.W(150); return SV.coach(); };
SV.reboot = async () => { await SV.btn('⟳ Redémarrer'); T.vis('.nj-dialog button').find((b) => b.textContent === 'Redémarrer').click(); await T.W(1900); };
const f1 = () => OBJ().match(/PC d(?:’|e )(\S+?) /)?.[1];
const tkFirsts = () => [...__tk.matchAll(/chez (\S+?)[,.]/g)].map((x) => x[1]);
Object.assign(SVRUN, {
  'support-z4-fiche': async () => { const f = f1(); await SV.open(); await SV.dev(f, f); await SV.tab('Activités'); return SV.coach(); },
  'support-z4-prevenir': async () => { const f = f1(); await SV.open(); await SV.dev(f, f); await SV.btn('🖥 Remote'); const a = SV.coach(); if (SV.route() === 'clic') await SV.btn('>_ Outils'); else await SV.term('Get-Service'); return [a, SV.coach()]; },
  'support-z4-spouleur': async () => { const f = f1(); const tk = +__tk.match(/Ticket n° (\d+)/)?.[1]; await SV.open(); await SV.dev(f, f); const a = await SV.spool(); await SV.nav('Gestion des tickets'); await SV.row('Impression'); await SV.comment('Spouleur redémarré via Outils.', false, { Statut: 'Résolu' }); return [a, SV.coach()]; },
  'support-z4-disque': async () => { const f = f1(); await SV.open(); await SV.dev(f, f); return await SV.script(); },
  'support-z4-maj': async () => { const f = f1(); await SV.open(); await SV.dev(f, f); const a = await SV.patch(); await SV.nav('Gestion des tickets'); await SV.row('Correctifs'); await SV.comment('Je redémarre votre PC dans 5 minutes, enregistrez votre travail.', true); await SV.dev(f, f); await SV.reboot(); const b = await SV.patch(); return [a, b]; },
  'support-z4-horsligne': async () => { const f = f1(); await SV.open(); await SV.dev(f, f); await SV.btn('🖥 Remote'); const a = SV.coach(); const s = T.vis('.nj-more')[0]; s.value = 'wol'; s.dispatchEvent(new Event('change')); await T.W(150); return [a, SV.coach()]; },
  'support-z4-boss': async () => { const [a, b, c] = tkFirsts(); await SV.open(); await SV.dev(a, a); await SV.spool(); await SV.dev(b, b); await SV.script(); await SV.nav('Gestion des tickets'); await SV.row('Correctifs'); await SV.comment('Je redémarre votre PC dans 5 minutes.', true); await SV.dev(c, c); await SV.patch(); await SV.reboot(); return [a, b, c, await SV.patch()]; },
});
// ---------- Zone 5 ----------
SV.startApp = async (folder, label) => { T.vis('.taskbar button')[0].click(); await T.W(150); if (folder) { T.vis('button').find((b) => b.textContent.trim().startsWith('📁' + folder)).click(); await T.W(150); } T.vis('button').find((b) => b.textContent.trim().includes(label)).click(); await T.W(250); };
SV.tm = async () => { if (SV.route() === 'clic') { document.querySelector('.taskbar').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await T.W(150); T.vis('.tbm button').find((b) => b.textContent.includes('Gestionnaire')).click(); await T.W(250); } else { T.vis('button').find((b) => b.textContent.trim() === 'Ctrl + Maj + Échap').click(); await T.W(250); } };
SV.svcOpen = async () => { if (SV.route() === 'clic') await SV.startApp('Outils d’administration Windows', 'Services'); else await T.winR('services.msc'); };
SV.tmRow = (t) => T.vis('.tm-row').find((r) => r.textContent.includes(t));
SV.wbtn = async (t) => { T.vis('.win-body button, .wbtn').find((b) => b.textContent.trim().startsWith(t)).click(); await T.W(150); };
SV.hog = async () => { T.vis('.tm-c.num')[0].click(); await T.W(100); const hog = T.vis('.tm-row:not(.head)')[0].querySelector('span').textContent; T.vis('.tm-tabs span').find((s) => s.textContent === 'Démarrage').click(); await T.W(100); SV.tmRow(hog).click(); await T.W(80); await SV.wbtn('Désactiver'); return hog; };
SV.spoolW = async () => { T.vis('.svc-row').find((r) => r.textContent.includes('Spouleur')).click(); await T.W(100); const s = T.vis('.svc-props select')[0]; s.value = 'Automatique'; await SV.wbtn('Appliquer'); await SV.wbtn('▶ Démarrer'); };
SV.clean = async () => { if (SV.route() === 'clic') { await SV.startApp(null, 'Paramètres'); T.vis('.stg-item').find((b) => b.textContent.includes('Stockage')).click(); await T.W(120); T.vis('.stg-item').find((b) => b.textContent.includes('temporaires')).click(); await T.W(120); T.vis('.win-body button').find((b) => /Supprimer/.test(b.textContent)).click(); } else { await T.winR('cleanmgr'); T.vis('.win-body button, .wbtn').find((b) => b.textContent.trim() === 'OK' && !b.closest('.run')).click(); } await T.W(200); };
Object.assign(SVRUN, {
  'support-z5-fige': async () => { await SV.tm(); const a = SV.coach(); SV.tmRow('Ne répond pas').click(); await T.W(80); await SV.wbtn('Fin de tâche'); return [a, SV.coach()]; },
  'support-z5-lent': async () => { await SV.tm(); const hog = await SV.hog(); T.ask?.([hog]); return [hog, SV.coach()]; },
  'support-z5-service': async () => { await SV.svcOpen(); const a = SV.coach(); await SV.spoolW(); return [a, SV.coach()]; },
  'support-z5-journal': async () => { if (SV.route() === 'clic') await SV.startApp('Outils d’administration Windows', 'Observateur'); else await T.winR('eventvwr'); T.vis('.ad-lbl').find((l) => l.textContent.trim() === 'Système').click(); await T.W(120); T.vis('.ad-row.ev5').find((r) => r.textContent.includes('Kernel-Power')).click(); await T.W(120); return SV.coach(); },
  'support-z5-stockage': async () => { await SV.clean(); return SV.coach(); },
  'support-z5-boss': async () => { await SV.tm(); await SV.hog(); await SV.clean(); await SV.svcOpen(); await SV.spoolW(); return SV.coach(); },
});
// ---------- Zone 6 ----------
const TK = () => +(__tk.match(/ticket (?:principal )?\(?(\d{4})/) || [])[1];
const ESC_T = 'Escalade N2 : problème constaté ce matin. Déjà fait : vérifications de base, sans succès. Piste : côté serveur. Urgence : voir priorité.';
Object.assign(SVRUN, {
  'support-z6-quand': async () => { const tk = TK(); await SV.open(); await SV.ticket(tk); const a = await SV.comment('court', false); return [tk, a, await SV.comment(ESC_T, false)]; },
  'support-z6-aqui': async () => { const tk = SV.tkId(); await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Logiciel compta'); return await SV.save({ Statut: 'En attente prestataire' }); },
  'support-z6-note': async () => { const tk = TK(); await SV.open(); await SV.ticket(tk); return await SV.comment(ESC_T, false); },
  'support-z6-attente': async () => { const tk = TK(); await SV.open(); await SV.ticket(tk); const a = await SV.comment('Bonjour, le technicien arrive bientôt.', true); const b = await SV.comment('Bonjour, le technicien du copieur passe demain matin.', true, { Statut: 'En attente prestataire' }); return [a, b]; },
  'support-z6-majeur': async () => { const tk = TK(); await SV.open(); await SV.ticket(tk); await SV.comment('La messagerie est en panne pour tous. Prochaine information à 11 h.', true, { Priorité: 'Critique' }); return SV.coach(); },
  'support-z6-boss': async () => { const tk = TK(); await SV.open(); await SV.dev('SRV-FICHIERS', 'SRV-FICHIERS'); const a = SV.coach(); await SV.ticket(tk); await SV.comment(ESC_T, false, { Priorité: 'Critique' }); await SV.comment('Les dossiers partagés sont inaccessibles. Prochaine information à 10 h.', true, { Statut: 'En attente prestataire' }); return [tk, a, SV.coach()]; },
});
SV.tkId = () => TK();
// ---------- Zone 7 ----------
const TK7 = () => +(__tk.match(/ticket (\d{4})/) || __tk.match(/\((\d{4}) et/) || [])[1];
SV.docSearch = async (q) => { const i = T.vis('.nj-page input').find((x) => /documentation/i.test(x.placeholder)); i.value = q; i.form.requestSubmit(); await T.W(150); };
Object.assign(SVRUN, {
  'support-z7-note': async () => { const tk = TK7(); await SV.open(); await SV.ticket(tk); const a = await SV.comment('Réparé, c’est bon maintenant pour elle.', false); return [a, await SV.comment('Spouleur redémarré : NinjaOne › fiche › Outils › Services › Spouleur. Test OK.', false)]; },
  'support-z7-chercher': async () => { await SV.open(); await SV.nav('Documentation'); if (SV.route() === 'raccourci') await SV.docSearch('Outlook'); await SV.row('Outlook'); return SV.coach(); },
  'support-z7-procedure': async () => { await SV.open(); await SV.nav('Documentation'); await SV.btn('＋ Nouvelle checklist'); SV.setIn('Nom', 'Checklist - départ d’un salarié'); SV.setIn('Étapes', 'PC et badge\nMot de passe : azerty1\nE-mails\nAccès\nSupprimer'); await SV.btn('Enregistrer'); const a = SV.coach(); await SV.nav('Documentation'); await SV.btn('＋ Nouvelle checklist'); SV.setIn('Nom', 'Checklist - départ d’un salarié'); SV.setIn('Étapes', 'Récupérer le PC et le badge\nDésactiver le compte\nTransférer les e-mails\nRetirer les accès\nSupprimer après 30 jours'); await SV.btn('Enregistrer'); return [a, SV.coach()]; },
  'support-z7-champs': async () => { const f = __tk.match(/PC d(?:’|e )(\S+?),/)[1]; const full = __tk.match(/Nom complet \(([^)]+)\)/)[1]; const svc = __tk.match(/Service \(([^)]+)\)/)[1]; await SV.open(); await SV.dev(f, f); await SV.tab('Champs personnalisés'); const ins = T.vis('.nj-page input.nj-in'); ins[0].value = full; ins[1].value = svc; await SV.btn('Enregistrer'); return SV.coach(); },
  'support-z7-secret': async () => { const tk = TK7(); await SV.open(); await SV.ticket(tk); const a = await SV.comment('Clé donnée : 123456-654321-111111', false); return [a, await SV.comment('Clé BitLocker donnée par téléphone après vérification d’identité. PC OK.', false)]; },
  'support-z7-boss': async () => { const tk = TK7(); await SV.open(); await SV.ticket(tk); await SV.assign(); await SV.ticket(tk + 1); await SV.assign(); const a = await SV.comment('Corrigé.', false); return [tk, a, await SV.comment('Lecture seule : Explorateur › clic droit › Propriétés › décocher Lecture seule. Testé OK.', false)]; },
});
// ---------- Zone 8 ----------
const TK8 = () => +(__tk.match(/ticket (\d{4})/) || [])[1];
Object.assign(SVRUN, {
  'support-z8-verifier': async () => { const tk = TK8(); await SV.open(); await SV.ticket(tk); await SV.save({ Statut: 'Résolu' }); const a = SV.coach(); await SV.comment('Bonjour, pouvez-vous réessayer d’imprimer ?', true); await T.W(800); const b = SV.coach(); await SV.save({ Statut: 'Résolu' }); return [a, b]; },
  'support-z8-description': async () => { const tk = TK8(); await SV.open(); await SV.ticket(tk); const a = await SV.comment('Bail DHCP renouvelé, IP OK pour vous.', true); return [a, await SV.comment('Bonjour, votre PC n’arrivait plus à se connecter. Je l’ai reconnecté à distance, tout remarche.', true)]; },
  'support-z8-expliquer': async () => { await SV.open(); await SV.nav('Gestion des tickets'); await SV.row('Question'); return await SV.comment('Redémarrer, c’est comme ranger son bureau le soir : on repart propre et tout va plus vite.', true); },
  'support-z8-mecontent': async () => { const tk = TK8(); await SV.ask('« Calmez'); const a = SV.coach(); for (const s of ['« Je comprends', '« Si je comprends', '« Je m’en occupe']) await SV.ask(s); const b = SV.coach(); await SV.pc(); await SV.open(); await SV.ticket(tk); await SV.comment('Bonjour, comme convenu, je vous rappelle avant 14 h.', true); return [a, b]; },
  'support-z8-resolu': async () => { const tk = TK8(); await SV.open(); await SV.ticket(tk); await SV.save({ Statut: 'Fermé' }); const a = SV.coach(); await SV.comment('Identifiants Office supprimés : Gestionnaire d’identification › Windows. Outlook OK.', false); await SV.comment('Bonjour, Outlook ne vous demandera plus votre mot de passe. Répondez si ça revient.', true, { Statut: 'Résolu' }); return [a, SV.coach()]; },
  'support-z8-boss': async () => { const f = __tk.match(/^(\S+) appelle/m)?.[1] || callFirst(); for (const s of ['« Que se passe', '« Vos collègues', '« Depuis']) await SV.ask(s); await SV.pc(); await SV.open(); await SV.newTk(); await SV.fill({ subject: 'Impression - documents bloqués en attente', req: f }); const a = SV.coach(); await SV.dev(f, f); await SV.spool(); await SV.nav('Gestion des tickets'); await SV.row('Impression'); await SV.comment('Bonjour, le programme qui envoie vos documents à l’imprimante s’était arrêté. Je l’ai relancé : vous pouvez imprimer.', true, { Statut: 'Résolu' }); return [f, a, SV.coach()]; },
});
