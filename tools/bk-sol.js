// Aides de test et solveurs de l'île Sauvegarde (chargés par runall.js après test-solver, sv-run et sec-sol).
window.BK = {
  sl: (ms = 120) => new Promise((r) => setTimeout(r, ms)),
  el: () => [...document.querySelectorAll('div')].find((d) => d.__bk),
  v: () => BK.el().__v,
  route: () => new URLSearchParams(location.search).get('route') || 'clic',
  b(t, root = document, sel = 'button') { return [...root.querySelectorAll(sel)].filter((x) => x.offsetParent).find((x) => x.textContent.includes(t)); },
  async click(t, root = document, sel = 'button') { const x = BK.b(t, root, sel); if (!x) throw new Error('introuvable : ' + t); x.click(); await BK.sl(); return x; },
  nj: () => document.querySelector('.nj'),
  set(el, val) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); },
  field(root, label) { const l = [...root.querySelectorAll('label')].filter((x) => x.offsetParent).find((x) => x.querySelector('span')?.textContent.trim().startsWith(label)); if (!l) throw new Error('champ introuvable : ' + label); return l.querySelector('input,select,textarea'); },
  async ninja() {
    if (BK.route() === 'clic') { const e = document.querySelector('.edge'); if (!e || !e.offsetParent) await SEC.start('Edge'); await BK.click('NinjaOne', document.querySelector('.edge'), '.edge-fav'); } else await T.winR('https://rmm.entreprise.local');
    await BK.sl(250); return BK.nj();
  },
  async nav(label) { await BK.click(label, BK.nj().querySelector('.nj-side')); },
  async tab(label) { await BK.click(label, BK.nj().querySelector('.nj-page .nj-tabs')); },
  async bk(tab) { await BK.nav('Sauvegarde'); if (tab) await BK.tab(tab); },
  async dev(name, tab = 'Sauvegarde') { await BK.nav('Appareils'); await BK.click(name, BK.nj(), '.nj-tr'); if (tab) await BK.click(tab, BK.nj().querySelector('.nj-dev .nj-tabs')); },
  async job(txt) { await BK.click(txt, BK.nj(), '.bk-job'); },
  async plan(name) { await BK.bk('Plans'); await BK.click(name, BK.nj(), '.nj-tr'); },
  async runNow() { await BK.click('Sauvegarder maintenant', BK.nj()); },
  async wol() { const s = BK.nj().querySelector('.nj-more'); BK.set(s, 'wol'); await BK.sl(); },
  // Remplit et enregistre un plan (nouveau ou ouvert). p = { name, type, include, exclude, dest, nas, freq, time, day, keep, devices: [noms], uncheck: [noms] }
  async planForm(p) {
    const f = BK.nj().querySelector('.bk-form');
    if (p.name != null) BK.set(BK.field(f, 'Nom'), p.name);
    if (p.type) { BK.set(BK.field(f, 'Type'), p.type); await BK.sl(60); }
    const g = () => BK.nj().querySelector('.bk-form');
    if (p.include) BK.set(BK.field(g(), 'Dossiers inclus'), p.include.join('\n'));
    if (p.exclude) BK.set(BK.field(g(), 'Exclusions'), p.exclude.join('\n'));
    if (p.dest) { BK.set(BK.field(g(), 'Destination'), p.dest); await BK.sl(60); }
    if (p.nas) BK.set(BK.field(g(), 'Chemin local'), p.nas);
    if (p.freq) { BK.set(BK.field(g(), 'Fréquence'), p.freq); await BK.sl(60); }
    if (p.time) BK.set(BK.field(g(), 'Heure'), p.time);
    if (p.day) BK.set(BK.field(g(), 'Jour'), p.day);
    if (p.keep) BK.set(BK.field(g(), 'Conserver'), String(p.keep));
    for (const [names, on] of [[p.devices || [], true], [p.uncheck || [], false]]) for (const n of names) { const c = [...g().querySelectorAll('.bk-chk')].find((l) => l.textContent.includes(n)).querySelector('input'); if (c.checked !== on) { c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); } }
    await BK.click('Enregistrer', g());
  },
  async newPlan(p) { await BK.bk('Plans'); await BK.click('Nouveau plan', BK.nj()); await BK.planForm(p); },
  // Restauration de fichiers depuis la fiche (ou l'onglet Restaurer). r = { dev, date (début), path: ['dossier', …, 'fichier'], dest: 'orig'|'alt', alt, mode }
  async restore(r) {
    if (r.dev) { await BK.dev(r.dev); await BK.click('Restaurer des fichiers', BK.nj()); }
    await BK.click(r.date, BK.nj(), '.bk-point');
    const parts = r.path;
    for (const [i, p] of parts.entries()) {
      const last = i === parts.length - 1;
      const it = [...BK.nj().querySelectorAll('.bk-it')].find((x) => x.textContent.includes(p));
      if (!it) throw new Error('élément introuvable : ' + p);
      if (last) { const c = it.querySelector('input'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); await BK.sl(); }
      else { it.querySelector('.bk-dir').click(); await BK.sl(); }
    }
    for (const extra of r.also || []) { const it = [...BK.nj().querySelectorAll('.bk-it')].find((x) => x.textContent.includes(extra)); const c = it.querySelector('input'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); await BK.sl(); }
    const rs = BK.nj().querySelector('.bk-rs');
    if (r.dest === 'alt') { BK.set(BK.field(rs, 'Restaurer vers'), 'alt'); await BK.sl(); BK.set(BK.field(BK.nj().querySelector('.bk-rs'), 'Dossier de destination'), r.alt); }
    else if (r.mode) BK.set(BK.field(rs, 'Si le fichier existe'), r.mode);
    await BK.click(r.download ? 'Télécharger' : 'Restaurer', BK.nj().querySelector('.bk-rs'), '.nj-btn');
  },
  // L'Explorateur
  fx: () => document.querySelector('.fx'),
  async share() { if (BK.route() === 'clic') { [...document.querySelectorAll('.sh-icon')].find((b) => b.textContent.includes('Explorateur')).click(); await BK.sl(200); } else await T.winR('\\\\SRV-FIC01\\Commun'); return BK.fx(); },
  async fxOpen(name) { await BK.click(name, BK.fx(), '.fx-name'); },
  async fxPrev(name) { if (name) { const row = [...BK.fx().querySelectorAll('.fx-row')].find((r) => r.querySelector('.fx-name')?.textContent.includes(name)); row.querySelector('.fx-more').click(); await BK.sl(); await BK.click('Restaurer les versions précédentes', BK.fx().querySelector('.fx-menu')); } else await BK.click('Propriétés de ce dossier', BK.fx()); },
  async fxVer(date) { await BK.click(date, BK.fx().querySelector('.fx-props'), '.fx-vrow'); },
  async fxBtn(t) { await BK.click(t, BK.fx().querySelector('.fx-pbtn')); },
  async fxCopySnap(name) { const row = [...BK.fx().querySelectorAll('.fx-row')].find((r) => r.querySelector('.fx-name')?.textContent.includes(name)); row.querySelector('.fx-more').click(); await BK.sl(); await BK.click('Copier', BK.fx().querySelector('.fx-menu')); },
};
window.SVRUN = window.SVRUN || {};
Object.assign(window.SVRUN, {
  // ---------- Zone 0 ----------
  'bk-z0-pourquoi': async () => { await BK.ninja(); await BK.bk('Tableau de bord'); return 'ok'; },
  'bk-z0-regle': async () => { await BK.ninja(); await BK.plan('Serveurs - Image'); return 'ok'; },
  'bk-z0-types': async () => { await BK.ninja(); await BK.dev('SRV-FIC01'); return 'ok'; },
  'bk-z0-rpo': async () => { await BK.ninja(); await BK.plan('Postes - Documents'); return 'ok'; },
  'bk-z0-tableau': async () => { await BK.ninja(); await BK.bk('Tableau de bord'); return 'ok'; },
  'bk-z0-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.bk(); await BK.click(v.people[3].host, BK.nj(), '.bk-row'); return 'ok'; },
  // ---------- Zone 1 ----------
  'bk-z1-statut': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.who.host); return 'ok'; },
  'bk-z1-echec': async () => { await BK.ninja(); await BK.dev('SRV-FIC01'); await BK.job('Échec'); return 'ok'; },
  'bk-z1-relancer': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.who.host); await BK.job('Échec'); await BK.runNow(); return 'ok'; },
  'bk-z1-eteint': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.who.host); await BK.wol(); await BK.runNow(); return 'ok'; },
  'bk-z1-avert': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.who.host); await BK.job('Avertissement'); return 'ok'; },
  'bk-z1-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.who.host); await BK.runNow(); await BK.dev(v.who2.host); await BK.wol(); await BK.runNow(); await BK.dev('SRV-FIC01'); await BK.job('Échec'); return 'ok'; },
});
const PROF = ['C:\\Users\\*\\Documents', 'C:\\Users\\*\\Desktop'];
const docsP = (v) => ['C:\\Users', v.who.login, 'Documents'];
Object.assign(window.SVRUN, {
  // ---------- Zone 2 ----------
  'bk-z2-fichiers': async () => { const v = BK.v(); await BK.ninja(); await BK.newPlan({ name: 'Direction - Documents', include: PROF, dest: 'cloud', freq: 'daily', time: '12:30', keep: 30, devices: [v.who.host, v.who2.host] }); return 'ok'; },
  'bk-z2-exclure': async () => { const v = BK.v(); await BK.ninja(); await BK.plan('Postes - Documents'); await BK.planForm({ exclude: ['*.tmp', 'C:\\Users\\*\\Downloads', ...v.ext] }); return 'ok'; },
  'bk-z2-frequence': async () => { await BK.ninja(); await BK.plan('Compta - Documents'); await BK.planForm({ freq: 'hourly' }); return 'ok'; },
  'bk-z2-garder': async () => { await BK.ninja(); await BK.plan('Postes - Documents'); await BK.planForm({ keep: 60 }); return 'ok'; },
  'bk-z2-hybride': async () => { await BK.ninja(); await BK.plan('Postes - Documents'); await BK.planForm({ dest: 'hybrid', nas: '\\\\NAS01\\Sauvegardes' }); return 'ok'; },
  'bk-z2-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.newPlan({ name: 'Etudes - Documents', include: PROF, exclude: ['C:\\Users\\*\\Downloads', v.ext], dest: 'hybrid', nas: '\\\\NAS01\\Sauvegardes', freq: 'hourly', keep: 90, devices: [v.who.host, v.who2.host, v.who3.host] }); return 'ok'; },
  // ---------- Zone 3 ----------
  'bk-z3-image': async () => { await BK.ninja(); await BK.dev('SRV-DC01'); return 'ok'; },
  'bk-z3-nouveau': async () => { const v = BK.v(); await BK.ninja(); await BK.plan('Serveurs - Image'); await BK.planForm({ devices: [v.srv] }); await BK.dev(v.srv); await BK.runNow(); return 'ok'; },
  'bk-z3-nuit': async () => { await BK.ninja(); await BK.plan('Serveurs - Image'); await BK.planForm({ time: '22:00' }); return 'ok'; },
  'bk-z3-place': async () => { await BK.ninja(); await BK.plan('Serveurs - Image'); await BK.planForm({ keep: 30 }); return 'ok'; },
  'bk-z3-avant': async () => { const v = BK.v(); await BK.ninja(); await BK.dev(v.srv); await BK.runNow(); return 'ok'; },
  'bk-z3-boss': async () => { await BK.ninja(); await BK.plan('Compta - Serveur'); await BK.planForm({ dest: 'hybrid', nas: '\\\\NAS01\\Sauvegardes', time: '22:00', devices: ['SRV-COMPTA01'] }); await BK.dev('SRV-COMPTA01'); await BK.runNow(); return 'ok'; },
  // ---------- Zone 4 ----------
  'bk-z4-efface': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '22/12/2026 12:30', path: [...docsP(v), ...(v.f[1] ? [v.f[1]] : []), v.f[0]], dest: 'orig' }); return 'ok'; },
  'bk-z4-ecrase': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '20/12/2026 12:30', path: [...docsP(v), v.f[0]], mode: 'keep' }); return 'ok'; },
  'bk-z4-autre': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '21/12/2026 12:30', path: [...docsP(v), ...(v.f[1] ? [v.f[1]] : []), v.f[0]], dest: 'alt', alt: v.dir }); return 'ok'; },
  'bk-z4-dossier': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '21/12/2026 12:30', path: [...docsP(v), v.dir] }); return 'ok'; },
  'bk-z4-vole': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '22/12/2026 12:30', path: [...docsP(v), v.f[0]], download: true }); return 'ok'; },
  'bk-z4-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '21/12/2026 12:30', path: [...docsP(v), 'Contrats'] }); await BK.restore({ dev: v.who.host, date: '20/12/2026 12:30', path: [...docsP(v), 'Budget 2027.xlsx'], dest: 'alt', alt: 'C:\\Restauration' }); return 'ok'; },
});
Object.assign(window.BK, {
  async m365(name, tab) { await BK.bk('Microsoft 365'); await BK.click(name, BK.nj(), '.nj-tr'); if (tab) await BK.click(tab, BK.nj().querySelector('.nj-page .nj-tabs:last-of-type') || BK.nj()); },
  async mTab(t) { const tabs = [...BK.nj().querySelectorAll('.nj-tabs')].pop(); await BK.click(t, tabs); },
  mTarget(val) { const s = BK.nj().querySelector('.bk-target'); s.value = val; },
  async mRow(txt, btn = 'Restaurer') { const row = [...BK.nj().querySelectorAll('.nj-tr')].find((r) => r.textContent.includes(txt)); if (!row) throw new Error('ligne introuvable ' + txt); const s = row.querySelector('.bk-ver'); if (BK._ver && s) { BK.set(s, BK._ver); BK._ver = null; } [...row.querySelectorAll('button')].find((b) => b.textContent.includes(btn)).click(); await BK.sl(); },
});
const mailP = (p) => `${p.login}@entreprise.fr`;
Object.assign(window.SVRUN, {
  // ---------- Zone 5 ----------
  'bk-z5-trouver': async () => { const v = BK.v(); await BK.share(); await BK.fxOpen(v.f[0]); await BK.fxPrev(v.f[1]); return 'ok'; },
  'bk-z5-restaurer': async () => { const v = BK.v(); await BK.share(); await BK.fxOpen(v.f[0]); await BK.fxPrev(v.f[1]); await BK.fxVer('22/12/2026 07:00'); await BK.fxBtn('Restaurer'); return 'ok'; },
  'bk-z5-copier': async () => { const v = BK.v(); await BK.share(); await BK.fxOpen(v.f[0]); await BK.fxPrev(v.f[1]); await BK.fxVer('21/12/2026 12:00'); await BK.fxBtn('Copier'); return 'ok'; },
  'bk-z5-efface': async () => { const v = BK.v(); await BK.share(); for (const p of v.f[0].split('\\')) await BK.fxOpen(p); await BK.fxPrev(); await BK.fxVer('22/12/2026 07:00'); await BK.fxBtn('Ouvrir'); await BK.fxCopySnap(v.f[1]); return 'ok'; },
  'bk-z5-tropvieux': async () => { await BK.share(); await BK.fxOpen('Compta'); await BK.fxPrev('Bilan 2025.pdf'); await BK.ninja(); await BK.restore({ dev: 'SRV-FIC01', date: '17/12/2026 22:00', path: ['D:\\Partages', 'Commun', 'Compta', 'Bilan 2025.pdf'] }); return 'ok'; },
  'bk-z5-boss': async () => { const v = BK.v(); await BK.share(); await BK.fxOpen(v.f[0]); await BK.fxPrev(v.f[1]); await BK.fxVer('22/12/2026 07:00'); await BK.fxBtn('Restaurer'); await BK.click('↑', BK.fx(), '.fx-up'); for (const p of v.g[0].split('\\')) await BK.fxOpen(p); await BK.fxPrev(); await BK.fxVer('22/12/2026 07:00'); await BK.fxBtn('Ouvrir'); await BK.fxCopySnap(v.g[1]); return 'ok'; },
  // ---------- Zone 6 ----------
  'bk-z6-pourquoi': async () => { await BK.ninja(); await BK.bk('Microsoft 365'); return 'ok'; },
  'bk-z6-mail': async () => { const v = BK.v(); await BK.ninja(); await BK.m365(v.who.full); await BK.mRow(v.s); return 'ok'; },
  'bk-z6-version': async () => { const v = BK.v(); await BK.ninja(); await BK.m365(v.who.full); await BK.mTab('OneDrive'); BK._ver = '18/12/2026'; await BK.mRow('Présentation client'); return 'ok'; },
  'bk-z6-efface': async () => { const v = BK.v(); await BK.ninja(); await BK.m365(v.who.full); await BK.mTab('OneDrive'); await BK.mRow(v.f.split('\\')[1]); return 'ok'; },
  'bk-z6-depart': async () => { const v = BK.v(); await BK.ninja(); await BK.m365(v.who.full); BK.mTarget(mailP(v.boss2)); await BK.mRow(v.s); return 'ok'; },
  'bk-z6-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.m365(v.who.full); BK.mTarget(mailP(v.boss2)); await BK.click('Restaurer toute la boîte', BK.nj()); await BK.click('Utilisateurs', BK.nj()); await BK.click(v.third.full, BK.nj(), '.nj-tr'); await BK.mTab('OneDrive'); BK._ver = '20/12/2026'; await BK.mRow('Suivi des ventes'); return 'ok'; },
});
Object.assign(window.BK, {
  async image(dev, date, target) { await BK.dev(dev); await BK.click('Restaurer l’image', BK.nj()); const f = [...BK.nj().querySelectorAll('.bk-form')].pop(); const [ps, tg] = f.querySelectorAll('select'); BK.set(ps, date); BK.set(tg, target); await BK.click('Lancer la restauration', f); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 7 ----------
  'bk-z7-test': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: 'SRV-FIC01', date: '21/12/2026 22:00', path: ['D:\\Partages', 'Commun', v.f[0], v.f[1]], dest: 'alt', alt: 'D:\\TestRestauration' }); return 'ok'; },
  'bk-z7-vm': async () => { const v = BK.v(); await BK.ninja(); await BK.image(v.srv, '21/12/2026 22:00', 'vm'); return 'ok'; },
  'bk-z7-ordre': async () => { await BK.ninja(); await BK.dev('SRV-DC01'); return 'ok'; },
  'bk-z7-rto': async () => { await BK.ninja(); await BK.plan('Serveurs - Image'); return 'ok'; },
  'bk-z7-mort': async () => { await BK.ninja(); await BK.image('SRV-FIC01', '21/12/2026 22:00', 'same'); return 'ok'; },
  'bk-z7-boss': async () => { await BK.ninja(); await BK.image('SRV-DC01', '21/12/2026 22:00', 'vm'); await BK.image('SRV-FIC01', '21/12/2026 22:00', 'vm'); return 'ok'; },
  // ---------- Zone 8 ----------
  'bk-z8-immuable': async () => { await BK.ninja(); await BK.bk('Tableau de bord'); return 'ok'; },
  'bk-z8-nas': async () => { await BK.ninja(); await BK.plan('Serveurs - Image'); return 'ok'; },
  'bk-z8-derniere': async () => { await BK.ninja(); await BK.dev('SRV-FIC01'); return 'ok'; },
  'bk-z8-serveur': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: 'SRV-FIC01', date: v.good, path: ['D:\\Partages', 'Commun'], mode: 'overwrite' }); return 'ok'; },
  'bk-z8-poste': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: v.who.host, date: '21/12/2026 12:30', path: ['C:\\Users', v.who.login, 'Documents'], mode: 'overwrite' }); return 'ok'; },
  'bk-z8-boss': async () => { const v = BK.v(); await BK.ninja(); await BK.restore({ dev: 'SRV-FIC01', date: v.good, path: ['D:\\Partages', 'Commun'], mode: 'overwrite' }); await BK.restore({ dev: v.who.host, date: '21/12/2026 12:30', path: ['C:\\Users', v.who.login, 'Documents'], mode: 'overwrite' }); return 'ok'; },
});
