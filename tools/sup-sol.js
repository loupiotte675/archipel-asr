// Aides de test et solveurs de l'île Supervision (chargés par runall.js après sec-sol et bk-sol).
window.SU = {
  uf: () => document.querySelector('.uf'),
  async mon(tab) { await BK.nav('Supervision'); if (tab) await BK.tab(tab); },
  async al(txt) { await SU.mon('Alertes'); await BK.click(txt, BK.nj(), '.mon-al'); },
  async b(t) { await BK.click(t, BK.nj().querySelector('.nj-page')); },
  async mute(min) { await SU.b('Mettre en sourdine'); const f = BK.nj().querySelector('.mon-mute'); BK.set(BK.field(f, 'Durée'), String(min)); BK.set(BK.field(f, 'Raison'), 'Grosse copie prévue'); await SU.b('Couper cette alerte'); },
  async svc(host, name) { await BK.dev(host, null); await SU.b('Outils'); const row = [...BK.nj().querySelectorAll('.nj-tools .nj-tr')].find((r) => r.textContent.includes(name)); await BK.click('Démarrer', row); },
  async script(host) { await BK.dev(host, null); await SU.b('Exécuter'); const row = [...BK.nj().querySelectorAll('.nj-dialog .nj-tr')].find((r) => r.textContent.includes('Nettoyage disque')); await BK.click('Exécuter', row); },
  // Condition : c = { open | (nouvelle), name, kind, policy, thr, unit, service, dur, sev, channel, ticket, script }
  async cond(c) {
    await SU.mon('Conditions');
    if (c.open) await BK.click(c.open, BK.nj(), '.mon-cd'); else await SU.b('Nouvelle condition');
    const f = BK.nj().querySelector('.mon-cond'), s = (l, x) => { if (x != null) BK.set(BK.field(f, l), String(x)); };
    s('Nom', c.name); s('Ce qu’on surveille', c.kind); s('Stratégie', c.policy); s('Seuil', c.thr); s('Unité', c.unit); s('Nom du service', c.service); s('Pendant', c.dur); s('Gravité', c.sev); s('Prévenir par', c.channel); s('Automatisation', c.script);
    if (c.ticket) f.querySelector('.mon-tk input').checked = true;
    await BK.click('Enregistrer', f);
  },
  async net(ip, ver, a) {
    await SU.mon('Équipements réseau'); await SU.b('Ajouter un équipement'); const f = BK.nj().querySelector('.mon-net');
    BK.set(BK.field(f, 'Adresse IP'), ip); BK.set(BK.field(f, 'Version'), ver); await BK.sl(60);
    if (ver === 'v2c') BK.set(BK.field(f, 'Communauté'), a.com); else { BK.set(BK.field(f, 'Utilisateur'), a.user); BK.set(BK.field(f, 'Clé d’authentification'), a.auth); BK.set(BK.field(f, 'Clé de chiffrement'), a.priv); }
    await BK.click('Tester et ajouter', f); const e = BK.nj().querySelector('.mon-net .nj-err'); if (e?.textContent) throw new Error(e.textContent);
  },
  async netOpen(n) { await SU.mon('Équipements réseau'); await BK.click(n, BK.nj(), '.mon-nt'); },
  async up(n) { await SU.mon('Disponibilité'); await BK.click(n, BK.nj(), '.mon-up'); },
  async rep(r) { await SU.mon('Rapports'); await SU.b('Nouveau rapport'); const f = BK.nj().querySelector('.mon-rep'); for (const [l, x] of Object.entries(r)) BK.set(BK.field(f, l), x); await BK.click('Enregistrer', f); },
  async unifi() { await SEC.site('uf'); },
  async ufNav(t) { SU.uf().querySelector(`.uf-nav button[title^="${t}"]`).click(); await BK.sl(); },
  async alarm(a) {
    await SU.ufNav('Alarm'); if (a.open) await BK.click(a.open, SU.uf(), '.uf-lk'); else await BK.click('Create Alarm', SU.uf());
    const f = SU.uf().querySelector('.uf-almform'); if (a.del) { await BK.click('Delete', f); return; }
    if (a.t) BK.set(BK.field(f, 'Trigger'), a.t); if (a.s) BK.set(BK.field(f, 'Scope'), a.s); if (a.a) BK.set(BK.field(f, 'Action'), a.a); if (a.to) BK.set(BK.field(f, 'Target'), a.to);
    await BK.click('Save', f);
  },
  async log(txt) { await SU.ufNav('Insights'); if (txt) await BK.click(txt, SU.uf(), '.uf-lg'); },
  async cat(t) { await BK.click(t, SU.uf().querySelector('.uf-log .uf-tabs')); },
  async snmp(o) { await SEC.ufSettings('Control Plane'); const f = SU.uf().querySelector('.uf-snmp'); f.querySelector('input[type=checkbox]').checked = true; BK.set(BK.field(f, 'Version'), o.ver); if (o.com) BK.set(BK.field(f, 'Community'), o.com); if (o.user) { BK.set(BK.field(f, 'Username'), o.user); BK.set(BK.field(f, 'Authentication'), o.auth); BK.set(BK.field(f, 'Privacy'), o.priv); } await BK.click('Apply SNMP', f); },
  async syslog(ip) { await SEC.ufSettings('Control Plane'); const f = SU.uf().querySelector('.uf-sys'); f.querySelector('input[type=checkbox]').checked = true; BK.set(BK.field(f, 'Server'), ip); await BK.click('Apply Syslog', f); },
  async maint(host) { await BK.dev(host, null); BK.set(BK.nj().querySelector('.nj-more'), 'maint'); await BK.sl(); },
};
(() => {
  const PC = 'Postes - Standard', SRV = 'Serveurs - Standard', C = ['Tableau de bord', 'E-mail équipe', 'Teams #alertes', 'SMS + appel astreinte'], HOOK = 'https://teams.entreprise.example/webhook/alertes', MAIL = 'alertes@entreprise.fr';
  const X = (id, f) => { SVRUN[id] = async () => { await f(BK.v()); return 'ok'; }; };
  const nj = () => BK.ninja();
  // Les exercices placés entre deux gestes : on les résout avant de continuer.
  const ex = async () => { await T.solveAll(true); await BK.sl(300); };
  // Zone 0
  X('sup-z0-pourquoi', async () => { await ex(); await nj(); await SU.mon('Alertes'); });
  X('sup-z0-mots', async () => { await ex(); await nj(); await SU.al('Processeur'); });
  X('sup-z0-dispo', async () => { await ex(); await nj(); await SU.up('SRV-FIC01'); });
  X('sup-z0-comment', async () => { await ex(); await nj(); await SU.mon('Équipements réseau'); });
  X('sup-z0-deux', async () => { await SU.unifi(); await nj(); await BK.dev('SRV-FIC01', 'Graphiques'); });
  X('sup-z0-boss', async () => { await nj(); await SU.al('SRV-FIC01'); });
  // Zone 1
  X('sup-z1-charge', async (v) => { await nj(); await SU.al(v.people[0].host); await SU.b('Prendre en charge'); });
  X('sup-z1-service', async (v) => { await nj(); await SU.al(v.people[0].host); await SU.b('Prendre en charge'); await SU.svc(v.people[0].host, 'Spooler'); });
  X('sup-z1-disque', async (v) => { await nj(); await SU.al('Espace disque'); await ex(); await SU.script(v.people[0].host); await SU.mon('Alertes'); });
  X('sup-z1-ticket', async () => { await nj(); await SU.al('SRV-FIC01'); await SU.b('Prendre en charge'); await SU.b('Créer un ticket'); await BK.nav('Gestion des tickets'); await BK.click('SRV-FIC01', BK.nj(), '.nj-tr'); BK.set(BK.field(BK.nj().querySelector('.nj-form'), 'Statut'), 'En attente prestataire'); await SU.b('Enregistrer'); });
  X('sup-z1-revient', async () => { await nj(); await SU.al('SRV-FIC01'); await ex(); await SU.b('Créer un ticket'); });
  X('sup-z1-boss', async (v) => { await nj(); await SU.svc('SRV-FIC01', 'LanmanServer'); await SU.svc(v.people[0].host, 'Spooler'); await SU.script(v.people[1].host); });
  // Zone 2
  X('sup-z2-disque', async (v) => { await nj(); await SU.cond({ name: 'Disque faible', kind: 'disk', policy: PC, thr: v.thr, unit: '%', sev: 'mid', channel: C[1] }); });
  X('sup-z2-duree', async (v) => { await ex(); await nj(); await SU.cond({ open: 'Processeur', dur: v.dur }); });
  X('sup-z2-auto', async () => { await nj(); await SU.cond({ name: 'Spouleur', kind: 'service', service: 'Spooler', policy: PC, dur: 3, sev: 'low', channel: C[0], script: 'Redémarrer le service' }); });
  X('sup-z2-serveur', async (v) => { await nj(); await SU.cond({ name: 'Serveur muet', kind: 'offline', policy: SRV, dur: v.dur, sev: 'crit', channel: C[3], ticket: true }); });
  X('sup-z2-gravite', async () => { await ex(); await nj(); await SU.cond({ open: 'Disque presque plein', sev: 'mid', channel: C[1] }); });
  X('sup-z2-boss', async () => { await nj(); await SU.cond({ name: 'Serveur muet', kind: 'offline', policy: SRV, dur: 5, sev: 'crit', channel: C[3] }); await SU.cond({ name: 'Disque serveur', kind: 'disk', policy: SRV, thr: 50, unit: 'Go', sev: 'high', channel: C[2] }); await SU.cond({ name: 'Mémoire', kind: 'ram', policy: PC, thr: 95, dur: 20, sev: 'low', channel: C[0] }); });
  // Zone 3
  X('sup-z3-fatigue', async () => { await ex(); await nj(); await SU.mon('Alertes'); BK.set(BK.nj().querySelector('.nj-filters select'), 'crit'); await BK.sl(); await BK.click('SRV-FIC01', BK.nj(), '.mon-al'); });
  X('sup-z3-maint', async () => { await nj(); await SU.maint('SRV-DC01'); await SU.b('⟳ Redémarrer'); await BK.click('Redémarrer', BK.nj().querySelector('.nj-dialog')); await BK.sl(2200); await SU.maint('SRV-DC01'); });
  X('sup-z3-sourdine', async () => { await nj(); await SU.al('Espace disque'); await SU.mute(240); });
  X('sup-z3-seuil', async () => { await ex(); await nj(); await SU.cond({ open: 'Disque serveur', thr: 60, unit: 'Go' }); });
  X('sup-z3-portable', async () => { await ex(); await nj(); await SU.cond({ open: 'Appareil éteint', policy: SRV }); });
  X('sup-z3-boss', async () => { await nj(); await SU.maint('SRV-DC01'); await SU.al('Espace disque'); await SU.mute(240); await SU.cond({ open: 'Processeur', dur: 15 }); });
  // Zone 4
  X('sup-z4-quoi', async () => { await ex(); await nj(); await SU.netOpen('IMP-ACCUEIL'); });
  X('sup-z4-imprimante', async (v) => { await nj(); await SU.net(v.ip, 'v2c', { com: v.com }); });
  X('sup-z4-capteurs', async () => { await nj(); await SU.netOpen('IMP-ACCUEIL'); await SU.netOpen('OND-BAIE'); });
  X('sup-z4-v3', async (v) => { await nj(); await SU.net('192.168.10.45', 'v3', { user: 'supervision', ...v }); });
  X('sup-z4-unifi', async (v) => { await SU.unifi(); await SU.snmp({ ver: 'v2c', com: v.com }); await nj(); await SU.net('192.168.10.2', 'v2c', { com: v.com }); });
  X('sup-z4-boss', async (v) => { await SU.unifi(); await SU.snmp({ ver: 'v3', user: v.user, auth: v.auth, priv: v.priv }); await nj(); await SU.netOpen('SW-Bureau'); await SU.b('Retirer cet équipement'); await SU.net('192.168.10.2', 'v3', v); });
  // Zone 5
  X('sup-z5-internet', async () => { await SU.unifi(); await SU.alarm({ t: 'Internet Disconnected', a: 'Email', to: MAIL }); });
  X('sup-z5-borne', async () => { await SU.unifi(); await SU.alarm({ t: 'Device Disconnected', s: 'AP-Accueil', a: 'Notify' }); });
  X('sup-z5-webhook', async () => { await SU.unifi(); await SU.alarm({ open: 'Threat Detected', a: 'Webhook', to: HOOK }); });
  X('sup-z5-latence', async () => { await SU.unifi(); await ex(); await SU.alarm({ t: 'High Latency', a: 'Notify' }); });
  X('sup-z5-tombee', async () => { await SU.unifi(); await SU.ufNav('UniFi Devices'); await BK.click('AP-Accueil', SU.uf(), '.uf-row'); await SU.log('disabled'); });
  X('sup-z5-boss', async () => { await SU.unifi(); await SU.alarm({ t: 'Internet Disconnected', a: 'Email', to: MAIL }); await SU.alarm({ t: 'Device Disconnected', s: 'SW-Bureau', a: 'Webhook', to: HOOK }); await SU.alarm({ open: 'Client Connected', del: true }); });
  // Zone 6
  X('sup-z6-ligne', async () => { await SU.unifi(); await SU.log('STP'); });
  X('sup-z6-filtrer', async () => { await SU.unifi(); await SU.log(); await SU.cat('Internet'); BK.set(SU.uf().querySelector('.uf-log select'), 'High'); });
  X('sup-z6-chercher', async (v) => { await SU.unifi(); await SU.log(); BK.set(SU.uf().querySelector('.uf-log form input'), v.h); await BK.click('🔍', SU.uf()); });
  X('sup-z6-syslog', async (v) => { await SU.unifi(); await SU.syslog(v.ip); });
  X('sup-z6-frise', async () => { await SU.unifi(); await SU.log('PoE budget'); });
  X('sup-z6-boss', async (v) => { await SU.unifi(); await SU.log(); await SU.cat('Admin'); await ex(); await SU.syslog(v.ip); });
  // Zone 7
  X('sup-z7-sante', async () => { await nj(); await BK.nav('Tableau de bord'); });
  X('sup-z7-tendance', async () => { await nj(); await BK.dev('SRV-FIC01', 'Graphiques'); });
  X('sup-z7-contrat', async () => { await nj(); await SU.up('SRV-FIC01'); });
  X('sup-z7-programmer', async (v) => { await nj(); await SU.rep({ Nom: 'Mensuel', Contenu: 'Disponibilité', Période: 'Mois précédent', Envoi: 'Le 1er du mois à 08:00', Destinataire: v.to }); });
  X('sup-z7-expliquer', async () => { await nj(); await SU.mon('Rapports'); await BK.click('Novembre', BK.nj(), '.mon-rp'); });
  X('sup-z7-boss', async () => { await nj(); await BK.dev('SRV-FIC01', 'Graphiques'); await ex(); await SU.up('SRV-FIC01'); await ex(); await SU.rep({ Nom: 'Hebdo', Contenu: 'Santé du parc', Période: '7 derniers jours', Envoi: 'Tous les lundis à 08:00', Destinataire: 'direction@entreprise.fr' }); });
  // Zone 8
  X('sup-z8-planning', async (v) => { await nj(); await SU.mon('Notifications'); [...BK.nj().querySelectorAll('.mon-wk select')].forEach((s, i) => BK.set(s, v.o[i])); await SU.b('Enregistrer le planning'); });
  X('sup-z8-canaux', async () => { await nj(); await SU.mon('Notifications'); [...BK.nj().querySelectorAll('.mon-rt')].forEach((r, i) => BK.set(r.querySelectorAll('select')[1], [C[3], C[1], C[0], C[0]][i])); await SU.b('Enregistrer les notifications'); });
  X('sup-z8-escalade', async () => { await ex(); await nj(); await SU.mon('Notifications'); const o = BK.nj().querySelector('.mon-oc'); BK.set(BK.field(o, 'Sans réponse'), '15'); BK.set(BK.field(o, 'Escalader'), 'Sam Durand'); await SU.b('Enregistrer les notifications'); });
  X('sup-z8-nuit', async () => { await nj(); await SU.al('SRV-DC01'); await SU.b('Prendre en charge'); await SU.b('Créer un ticket'); await SU.svc('SRV-DC01', 'DNS'); });
  X('sup-z8-rendu', async (v) => { await ex(); await nj(); await BK.nav('Gestion des tickets'); await BK.click('SRV-DC01', BK.nj(), '.nj-tr'); BK.set(BK.nj().querySelector('.nj-form textarea'), `Panne DNS de ${v.d} min, service relancé.`); await SU.b('Enregistrer'); });
  X('sup-z8-boss', async () => { await nj(); await SU.al('SRV-FIC01'); await SU.b('Prendre en charge'); await SU.svc('SRV-FIC01', 'LanmanServer'); await SU.unifi(); await SU.log('link down'); });
})();
