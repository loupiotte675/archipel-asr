// Aides de test et solveurs de l'île Sécurité (chargés par runall.js après test-solver et sv-run).
window.SEC = {
  sl: (ms = 120) => new Promise((r) => setTimeout(r, ms)),
  el: () => [...document.querySelectorAll('div')].find((d) => d.__sec),
  s: () => SEC.el().__sec,
  v: () => SEC.el().__v,
  route: () => new URLSearchParams(location.search).get('route') || 'clic',
  // Un bouton (ou élément) visible dont le texte contient t, dans root.
  b(t, root = document, sel = 'button') { return [...root.querySelectorAll(sel)].filter((x) => x.offsetParent).find((x) => x.textContent.includes(t)); },
  async click(t, root, sel) { const x = SEC.b(t, root, sel); if (!x) throw new Error('introuvable : ' + t); x.click(); await SEC.sl(); return x; },
  win: (id) => document.querySelector({ winsec: '.wsec', wf: '.wf', wg: '.wg', mail: '.ml', edge: '.edge' }[id])?.closest('.win') || document.querySelector({ winsec: '.wsec', wf: '.wf', wg: '.wg', mail: '.ml', edge: '.edge' }[id]),
  async start(name) { T.vis('.taskbar button')[0].click(); await SEC.sl(); const b = T.vis('button').find((x) => x.textContent.trim().endsWith(name) || x.textContent.trim() === name || x.textContent.includes(name)); b.click(); await SEC.sl(200); },
  async winsec() { if (SEC.route() === 'clic') await SEC.start('Sécurité Windows'); else await T.winR('windowsdefender:'); await SEC.sl(200); return SEC.win('winsec'); },
  async ws(page) { const w = SEC.win('winsec'); await SEC.click(page, w.querySelector('.wsec-nav')); return w; },
  async wf() { if (SEC.route() === 'clic') { await SEC.winsec(); const w = await SEC.ws('Pare-feu'); await SEC.click('Paramètres avancés', w); } else await T.winR('wf.msc'); await SEC.sl(200); return SEC.win('wf'); },
  async site(id) {
    const url = { uf: 'https://192.168.10.1', s1: 'https://entreprise.sentinelone.example' }[id];
    const lbl = { uf: 'UniFi Network', s1: 'SentinelOne' }[id];
    if (SEC.route() === 'clic') { const e = SEC.win('edge'); if (!e || !e.offsetParent) await SEC.start('Edge'); await SEC.click(lbl, SEC.win('edge'), '.edge-fav'); } else await T.winR(url);
    await SEC.sl(250);
    return document.querySelector(id === 'uf' ? '.uf' : '.s1');
  },
  check(w, label, on = true) { const l = [...w.querySelectorAll('label')].filter((x) => x.offsetParent).find((x) => x.textContent.includes(label)); const i = l.querySelector('input'); if (i.checked !== on) { i.checked = on; i.dispatchEvent(new Event('change', { bubbles: true })); } },
  set(el, val) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); },
  field(root, label) { const f = [...root.querySelectorAll('label')].filter((x) => x.offsetParent).find((x) => x.querySelector('span')?.textContent.includes(label)); return f?.querySelector('input,select'); },
  async scan(kind = 'Analyse rapide') { const w = await SEC.ws('Virus'); await SEC.click(kind, w); await SEC.sl(800); return w; },
  async removeAll() { const w = SEC.win('winsec'); for (let i = 0; i < 5; i++) { const b = [...w.querySelectorAll('.wsec-hist button')].find((x) => x.textContent === 'Supprimer'); if (!b) break; b.click(); await SEC.sl(); } },
  // ----- UniFi -----
  async ufSettings(tab) { const u = document.querySelector('.uf'); u.querySelector('.uf-nav button[title^="Settings"]').click(); await SEC.sl(); await SEC.click(tab, u.querySelector('.uf-sub')); return u; },
  async ufRule(r) {
    const u = document.querySelector('.uf');
    await SEC.click('Create New Policy', u); await SEC.click('Firewall', u.querySelector('.uf-types'));
    const f = u.querySelector('.uf-form');
    SEC.set(SEC.field(f, 'Name'), r.name); SEC.set(SEC.field(f, 'Action'), r.action);
    const pickEnd = (lbl, val) => { const fl = [...f.querySelectorAll('label')].find((x) => x.querySelector('span')?.textContent.includes(lbl)); const s = fl.querySelector('select'); const ip = fl.querySelector('input'); if ([...s.options].some((o) => o.value === val)) SEC.set(s, val); else { SEC.set(s, 'ip'); SEC.set(ip, val); } };
    pickEnd('Source', r.src); pickEnd('Destination', r.dst);
    SEC.set(SEC.field(f, 'Port'), String(r.port || 'Any'));
    await SEC.click('Apply Changes', f);
  },
  // ----- SentinelOne -----
  s1: () => document.querySelector('.s1'),
  async s1go(page) { await SEC.click(page, SEC.s1().querySelector('.s1-nav')); },
  async s1alert(txt) { await SEC.s1go('Alerts'); await SEC.click(txt, SEC.s1(), '.s1-row'); },
  async s1agent(name) { await SEC.s1go('Endpoints'); await SEC.click(name, SEC.s1(), '.s1-row'); },
  async s1sel(label, val) { const s = SEC.field(SEC.s1(), label); SEC.set(s, val); await SEC.sl(); },
};
window.SVRUN = window.SVRUN || {};
const AV = () => SEC.win('winsec');
Object.assign(window.SVRUN, {
  // ---------- Zone 0 ----------
  'sec-z0-cia': async () => { await SEC.winsec(); return 'ok'; },
  'sec-z0-etat': async () => { await SEC.winsec(); const w = await SEC.ws('Virus'); SEC.check(w, 'Protection en temps réel'); await SEC.sl(); await SEC.click('Rechercher des mises à jour', AV()); return 'ok'; },
  'sec-z0-analyse': async () => { await SEC.winsec(); await SEC.scan(); await SEC.removeAll(); return 'ok'; },
  'sec-z0-quarantaine': async () => { await SEC.winsec(); await SEC.ws('Virus'); await SEC.removeAll(); return 'ok'; },
  'sec-z0-couches': async () => { await SEC.winsec(); const w = await SEC.ws('Pare-feu'); SEC.check(w, 'désactivé'); return 'ok'; },
  'sec-z0-boss': async () => { await SEC.winsec(); let w = await SEC.ws('Virus'); SEC.check(w, 'Protection en temps réel'); await SEC.sl(); SEC.check(AV(), 'falsifications'); await SEC.sl(); await SEC.click('Rechercher des mises à jour', AV()); await SEC.scan(); await SEC.removeAll(); w = await SEC.ws('Pare-feu'); for (let i = 0; i < 3; i++) { const l = [...AV().querySelectorAll('.wsec-sw')].find((x) => !x.querySelector('input').checked); if (!l) break; SEC.check(AV(), l.textContent); await SEC.sl(); } return 'ok'; },
});
Object.assign(window.SEC, {
  wfw: () => SEC.win('wf'),
  async wfIn() { await SEC.click('Règles de trafic entrant', SEC.wfw().querySelector('.wf-tree')); },
  async wfSel(name) { await SEC.click(name, SEC.wfw(), '.wf-tr'); },
  async wfAct(t) { await SEC.click(t, SEC.wfw(), '.wf-abtn'); },
  async wfRadio(t) { const l = SEC.b(t, SEC.wfw(), 'label'); const i = l.querySelector('input'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); await SEC.sl(60); },
  async wfNext() { const w = SEC.wfw(); const b = SEC.b('Suivant', w) || SEC.b('Terminer', w); b.click(); await SEC.sl(); },
  async wfPortRule(name, port, profiles = ['Domaine']) {
    await SEC.wfIn(); await SEC.wfAct('Nouvelle règle'); await SEC.wfRadio('Port —'); await SEC.wfNext();
    SEC.set(SEC.wfw().querySelector('.wf-in'), String(port)); await SEC.wfNext();
    await SEC.wfRadio('Autoriser la connexion'); await SEC.wfNext();
    for (const p of ['Domaine', 'Privé', 'Public']) { const l = SEC.b(p + ' —', SEC.wfw(), 'label'); const i = l.querySelector('input'); const want = profiles.includes(p); if (i.checked !== want) { i.checked = want; i.dispatchEvent(new Event('change', { bubbles: true })); } }
    await SEC.wfNext(); SEC.set(SEC.wfw().querySelector('.wf-in'), name); await SEC.wfNext();
  },
  async wfScope(name, ip) { await SEC.wfIn(); await SEC.wfSel(name); await SEC.wfAct('Propriétés'); const w = SEC.wfw(); const r = [...w.querySelectorAll('.wf-opt')].find((x) => x.textContent.includes('Ces adresses')).querySelector('input'); r.checked = true; SEC.set(w.querySelector('.wf-dlg .wf-in'), ip); await SEC.click('OK', w); },
});
const ICMP_N = 'Demande d’écho';
Object.assign(window.SVRUN, {
  // ---------- Zone 1 ----------
  'sec-z1-profils': async () => { await SEC.wf(); await SEC.wfIn(); return 'ok'; },
  'sec-z1-ping': async () => { await SEC.wf(); await SEC.wfIn(); await SEC.wfSel(ICMP_N); await SEC.wfAct('Activer la règle'); return 'ok'; },
  'sec-z1-port': async () => { const v = SEC.v(); await SEC.wf(); await SEC.wfPortRule(v.app, v.p); return 'ok'; },
  'sec-z1-portee': async () => { const v = SEC.v(); await SEC.wf(); await SEC.wfScope(v.app, v.ip); return 'ok'; },
  'sec-z1-vnc': async () => { await SEC.wf(); await SEC.wfIn(); await SEC.wfSel('VNC'); await SEC.wfAct('Désactiver la règle'); return 'ok'; },
  'sec-z1-boss': async () => { const v = SEC.v(); await SEC.wf(); await SEC.wfPortRule(v.app, v.p); await SEC.wfScope(v.app, v.ip); await SEC.wfSel(ICMP_N); await SEC.wfAct('Activer la règle'); await SEC.wfSel('VNC'); await SEC.wfAct('Désactiver la règle'); return 'ok'; },
});
Object.assign(window.SEC, {
  uf: () => document.querySelector('.uf'),
  async ufUp(name, times = 5) { for (let i = 0; i < times; i++) { const row = [...SEC.uf().querySelectorAll('.uf-fwrow')].find((r) => r.textContent.includes(name)); const up = row?.querySelector('.uf-mini'); if (!up || up.disabled) break; up.click(); await SEC.sl(60); } },
  async ufCyber(mode, nets, filterNet, cats) {
    const u = await SEC.ufSettings('CyberSecure'); const f = u.querySelector('.uf-form');
    SEC.set(SEC.field(f, 'Mode'), mode);
    for (const n of nets) { const l = [...f.querySelectorAll('label.uf-check')].find((x) => x.textContent.trim() === n); const i = l.querySelector('input'); if (!i.checked) { i.checked = true; } }
    if (filterNet) { SEC.set([...f.querySelectorAll('label.uf-field')].find((l) => /^Network(?!s)/.test(l.querySelector('span').textContent)).querySelector('select'), filterNet); await SEC.sl(60); for (const c of cats) { const l = [...f.querySelectorAll('.uf-cats label')].find((x) => x.textContent.trim() === c); const i = l.querySelector('input'); if (!i.checked) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); } } }
    await SEC.click('Apply Changes', f);
  },
  async ufDelFwd(name) { await SEC.click(name, SEC.uf(), '.uf-row'); await SEC.click('Delete', SEC.uf()); },
});
const GUESTS = { name: 'Bloquer Invités vers Bureau', action: 'Block', src: 'Invités', dst: 'Default', port: 'Any' };
Object.assign(window.SVRUN, {
  // ---------- Zone 2 ----------
  'sec-z2-regles': async () => { await SEC.site('uf'); await SEC.ufSettings('Policy Table'); return 'ok'; },
  'sec-z2-invites': async () => { await SEC.site('uf'); await SEC.ufSettings('Policy Table'); await SEC.ufRule(GUESTS); return 'ok'; },
  'sec-z2-exception': async () => { const v = SEC.v(); await SEC.site('uf'); await SEC.ufSettings('Policy Table'); await SEC.ufRule({ name: 'Invités vers imprimante', action: 'Allow', src: 'Invités', dst: v.prn, port: 9100 }); await SEC.ufUp('Invités vers imprimante'); return 'ok'; },
  'sec-z2-rdp': async () => { await SEC.site('uf'); await SEC.ufSettings('Policy Table'); await SEC.ufDelFwd('RDP serveur'); return 'ok'; },
  'sec-z2-ips': async () => { await SEC.site('uf'); await SEC.ufCyber('Notify and Block', ['Default', 'Invités'], 'Invités', ['Malware', 'Phishing', 'Adult']); return 'ok'; },
  'sec-z2-boss': async () => { await SEC.site('uf'); const u = await SEC.ufSettings('CyberSecure'); await SEC.click('RDP Brute Force', u, '.uf-row'); await SEC.click('Block Source IP', SEC.uf()); await SEC.ufCyber('Notify and Block', ['Default']); await SEC.ufSettings('Policy Table'); await SEC.ufDelFwd('RDP serveur'); await SEC.ufRule(GUESTS); return 'ok'; },
});
Object.assign(window.SEC, {
  async vpnClient(login) { const u = SEC.uf(); await SEC.click('Add Client', u); SEC.set(SEC.field(u, 'Client Name'), login); await SEC.click('Create', u); },
  async vpnRow(login, btn) { const row = [...SEC.uf().querySelectorAll('.uf-row')].find((r) => r.querySelector('b')?.textContent === login); await SEC.click(btn, row); },
  async wg(file) {
    if (SEC.route() === 'clic') { [...document.querySelectorAll('.sh-icon')].find((b) => b.textContent.includes('WireGuard')).click(); await SEC.sl(200); } else await T.winR('wireguard');
    const w = SEC.win('wg'); await SEC.click('Importer', w); await SEC.click(file, w); await SEC.click('Activer', w);
  },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 3 ----------
  'sec-z3-tunnel': async () => { await SEC.site('uf'); await SEC.ufSettings('VPN'); return 'ok'; },
  'sec-z3-serveur': async () => { await SEC.site('uf'); const u = await SEC.ufSettings('VPN'); await SEC.click('Create New', u); SEC.set(SEC.field(u, 'Gateway IP/Subnet'), '192.168.50.1/24'); await SEC.click('Apply Changes', u); return 'ok'; },
  'sec-z3-client': async () => { const v = SEC.v(); await SEC.site('uf'); await SEC.ufSettings('VPN'); await SEC.vpnClient(v.p.login); await SEC.vpnRow(v.p.login, '.conf'); return 'ok'; },
  'sec-z3-pc': async () => { const v = SEC.v(); await SEC.wg(`${v.p.login}.conf`); return SEC.win('wg').textContent.slice(0, 200); },
  'sec-z3-depart': async () => { const v = SEC.v(); await SEC.site('uf'); await SEC.ufSettings('VPN'); await SEC.vpnRow(v.gone.login, 'Revoke'); return 'ok'; },
  'sec-z3-boss': async () => { const v = SEC.v(); await SEC.site('uf'); const u = await SEC.ufSettings('VPN'); await SEC.vpnRow(v.gone.login, 'Revoke'); await SEC.vpnClient(v.nu.login); await SEC.vpnRow(v.nu.login, '.conf'); const sw = u.querySelector('.uf-bar .uf-sw input'); sw.checked = true; sw.dispatchEvent(new Event('change', { bubbles: true })); await SEC.sl(); await SEC.wg(`${v.nu.login}.conf`); return SEC.win('wg').textContent.slice(0, 200); },
});
Object.assign(window.SEC, {
  async s1menu(item) { await SEC.click('Actions', SEC.s1(), '.s1-btn'); await SEC.click(item, SEC.s1().querySelector('.s1-menu')); },
  async s1policy(scope, vals) {
    await SEC.s1go('Policy'); const s = SEC.field(SEC.s1(), 'Scope'); SEC.set(s, scope); await SEC.sl();
    const f = SEC.s1();
    for (const [lbl, val] of Object.entries(vals)) { const x = SEC.field(f, lbl); if (x.type === 'checkbox') { x.checked = val; x.dispatchEvent(new Event('change', { bubbles: true })); } else SEC.set(x, val); }
    await SEC.click('Save', f, '.s1-btn');
  },
  agentOf: (login) => SEC.s().V.s1.M.agents.find((a) => a.user === login),
});
Object.assign(window.SVRUN, {
  // ---------- Zone 4 ----------
  'sec-z4-edr': async () => { await SEC.site('s1'); await SEC.s1go('Endpoints'); return 'ok'; },
  'sec-z4-poste': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1agent(SEC.agentOf(v.who.login).name); return 'ok'; },
  'sec-z4-defender': async () => { await SEC.winsec(); await SEC.ws('Virus'); return 'ok'; },
  'sec-z4-offline': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1agent(SEC.agentOf(v.who.login).name); return 'ok'; },
  'sec-z4-policy': async () => { await SEC.site('s1'); await SEC.s1policy('Site:Siège', { 'Suspicious threats': 'Protect' }); return 'ok'; },
  'sec-z4-boss': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1agent(SEC.agentOf(v.who.login).name); await SEC.s1menu('Move to Another Site'); SEC.set(SEC.field(SEC.s1(), 'Target site'), 'Siège/Postes'); await SEC.click('Move', SEC.s1(), '.s1-btn.primary'); await SEC.s1menu('Show Passphrase'); await SEC.s1policy('Group:Siège/Serveurs', { 'Disconnect from network on threat': false }); return 'ok'; },
});
Object.assign(window.SEC, {
  async s1do(t) { await SEC.click(t, SEC.s1().querySelector('.s1-detail'), '.s1-btn'); },
  async s1close(verdict = 'True positive') { await SEC.s1sel('Analyst verdict', verdict); await SEC.s1sel('Incident status', 'In progress'); await SEC.s1sel('Incident status', 'Resolved'); },
  async s1block(scope = 'Account') { await SEC.s1do('Add to Blocklist'); SEC.set(SEC.field(SEC.s1(), 'Scope'), scope); await SEC.click('Save', SEC.s1(), '.s1-btn'); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 5 ----------
  'sec-z5-lire': async () => { await SEC.site('s1'); await SEC.s1alert('svch0st'); const d = SEC.s1().querySelector('details'); d.open = true; d.dispatchEvent(new Event('toggle')); await SEC.sl(); return 'ok'; },
  'sec-z5-statique': async () => { await SEC.site('s1'); await SEC.s1alert('Facture'); await SEC.s1do('Quarantine'); await SEC.s1close(); return 'ok'; },
  'sec-z5-isoler': async () => { await SEC.site('s1'); await SEC.s1alert('outil_compta'); await SEC.s1do('Disconnect'); await SEC.s1do('Remediate'); return 'ok'; },
  'sec-z5-blocklist': async () => { await SEC.site('s1'); await SEC.s1alert('svch0st'); await SEC.s1block(); await SEC.s1alert('svch0st'); await SEC.s1sel('Incident status', 'Resolved'); return 'ok'; },
  'sec-z5-rollback': async () => { await SEC.site('s1'); await SEC.s1alert('scan_0412'); await SEC.s1do('Disconnect'); await SEC.s1do('Rollback'); await SEC.s1close(); await SEC.s1do('Reconnect'); return 'ok'; },
  'sec-z5-boss': async () => { await SEC.site('s1'); await SEC.s1alert('Releve_compte'); await SEC.s1do('Quarantine'); await SEC.s1close(); await SEC.s1alert('scan_0412'); await SEC.s1do('Disconnect'); await SEC.s1do('Rollback'); await SEC.s1block(); await SEC.s1alert('scan_0412'); await SEC.s1close(); await SEC.s1do('Reconnect'); return 'ok'; },
});
Object.assign(window.SEC, {
  async s1excl({ type, value, mode, scope }, fromAlert = false) {
    if (fromAlert) await SEC.s1do('Mark as Safe'); else { await SEC.s1go('Exclusions'); await SEC.click('New Exclusion', SEC.s1(), '.s1-btn'); }
    const f = SEC.s1();
    SEC.set(SEC.field(f, 'Type'), type); await SEC.sl(60);
    if (value) SEC.set(SEC.field(f, 'Value'), value);
    if (mode) SEC.set(SEC.field(f, 'Mode'), mode);
    SEC.set(SEC.field(f, 'Scope'), scope);
    await SEC.click('Save', f, '.s1-btn');
  },
  async s1delExcl(test) { await SEC.s1go('Exclusions'); for (let i = 0; i < 6; i++) { const row = [...SEC.s1().querySelectorAll('.s1-row')].find((r) => !r.classList.contains('head') && test(r.textContent)); if (!row) break; row.querySelector('.s1-btn').click(); await SEC.sl(); } },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 6 ----------
  'sec-z6-faux': async () => { await SEC.site('s1'); await SEC.s1alert('_update'); await SEC.s1do('Unquarantine'); await SEC.s1sel('Analyst verdict', 'False positive'); return 'ok'; },
  'sec-z6-hash': async () => { await SEC.site('s1'); await SEC.s1alert('_update'); await SEC.s1excl({ type: 'Hash', scope: 'Site:Siège' }, true); await SEC.s1alert('_update'); await SEC.s1sel('Incident status', 'Resolved'); return 'ok'; },
  'sec-z6-signataire': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1excl({ type: 'Certificate', value: v.signer, scope: 'Site:Siège' }); return 'ok'; },
  'sec-z6-lent': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1excl({ type: 'Path', value: v.exe, mode: 'Interoperability', scope: 'Group:Siège/Postes' }); return 'ok'; },
  'sec-z6-trou': async () => { await SEC.site('s1'); await SEC.s1delExcl((t) => /C:\\Windows|\*\.exe|Microsoft Corporation/.test(t)); return 'ok'; },
  'sec-z6-boss': async () => { await SEC.site('s1'); await SEC.s1alert('_update'); await SEC.s1do('Unquarantine'); await SEC.s1sel('Analyst verdict', 'False positive'); await SEC.s1excl({ type: 'Hash', scope: 'Site:Siège' }, true); await SEC.s1alert('_update'); await SEC.s1sel('Incident status', 'Resolved'); await SEC.s1delExcl((t) => /C:\\Windows/.test(t)); return 'ok'; },
});
Object.assign(window.SEC, {
  async mail() { if (SEC.route() === 'clic') { [...document.querySelectorAll('.sh-icon')].find((b) => b.textContent.includes('Courrier')).click(); await SEC.sl(200); } else await T.winR('outlook'); return SEC.win('mail'); },
  async mOpen(subj) { await SEC.click(subj, SEC.win('mail'), '.ml-item'); },
  async mDo(t) { await SEC.click(t, SEC.win('mail').querySelector('.ml-view')); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 7 ----------
  'sec-z7-reperer': async () => { await SEC.mail(); await SEC.mOpen('mot de passe expire'); await SEC.mDo('voir l’adresse'); await SEC.mDo('Signaler'); return 'ok'; },
  'sec-z7-lien': async () => { await SEC.mail(); await SEC.mOpen('Opération suspecte'); await SEC.click('Espace client', SEC.win('mail'), '.ml-a'); await SEC.mDo('Signaler'); return 'ok'; },
  'sec-z7-entetes': async () => { await SEC.mail(); await SEC.mOpen('Urgent et confidentiel'); await SEC.mDo('Afficher les en-têtes'); await SEC.mDo('Signaler'); return 'ok'; },
  'sec-z7-piece': async () => { await SEC.mail(); await SEC.mOpen('Facture décembre'); await SEC.click('Facture_2026', SEC.win('mail'), '.ml-att'); await SEC.mDo('Signaler'); return 'ok'; },
  'sec-z7-clic': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1agent(v.who.host); await SEC.s1menu('Initiate Scan'); return 'ok'; },
  'sec-z7-boss': async () => { await SEC.mail(); for (const s of ['colis', 'Opération suspecte', 'Urgent et confidentiel']) { await SEC.mOpen(s); await SEC.mDo('Signaler'); } for (const s of ['Planning des congés', 'Rapport hebdomadaire']) { await SEC.mOpen(s); await SEC.mDo('pas un hameçonnage'); } return 'ok'; },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 8 ----------
  'sec-z8-plan': async () => { await SEC.site('s1'); return 'ok'; },
  'sec-z8-perimetre': async () => { await SEC.site('s1'); await SEC.s1alert('maj_lecteur'); await SEC.s1block(); return 'ok'; },
  'sec-z8-c2': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1alert('maj_lecteur'); const d = SEC.s1().querySelector('details'); d.open = true; d.dispatchEvent(new Event('toggle')); await SEC.sl(); await SEC.site('uf'); await SEC.ufSettings('Policy Table'); await SEC.ufRule({ name: 'Bloquer C2', action: 'Block', src: 'Any', dst: v.c2 }); return 'ok'; },
  'sec-z8-journal': async () => { await SEC.site('s1'); await SEC.s1go('Activity'); return 'ok'; },
  'sec-z8-retour': async () => { const v = SEC.v(); await SEC.site('s1'); await SEC.s1agent(v.who.host); await SEC.s1menu('Initiate Scan'); await SEC.s1alert('maj_lecteur'); await SEC.s1sel('Incident status', 'Resolved'); await SEC.s1do('Reconnect'); return 'ok'; },
  'sec-z8-boss': async () => {
    const v = SEC.v(); await SEC.site('s1');
    for (const p of [v.who, v.who2]) { await SEC.s1alert(p.host); await SEC.s1do('Disconnect'); await SEC.s1do('Rollback'); }
    await SEC.s1alert(v.who.host); await SEC.s1block();
    await SEC.site('uf'); await SEC.ufSettings('Policy Table'); await SEC.ufRule({ name: 'Bloquer C2', action: 'Block', src: 'Any', dst: v.c2 });
    await SEC.site('s1');
    for (const p of [v.who, v.who2]) { await SEC.s1alert(p.host); await SEC.s1close(); await SEC.s1do('Reconnect'); }
    return 'ok';
  },
});
