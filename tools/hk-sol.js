// Résout toute seule les missions de l'île Hacking (outil de test, chargé après lx-run.js).
// Chaque objectif est joué avec SA solution affichée au joueur : si la solution est fausse, le test échoue.
window.HK = {
  root: () => [...document.querySelectorAll('div')].find((d) => d.__hk),
  txt: (x, v) => (typeof x === 'function' ? x(v) : x),
  doneN: () => [...document.querySelectorAll('.obj li')].map((l) => /\b(ok|done)\b/.test(l.className)),
  async edge(url) { const a = T.vis('.edge-addr')[0]; if (!a) throw new Error('Edge fermé'); a.value = url; a.form.requestSubmit(); await T.W(120); },
  set(sel, t) { const i = T.vis(sel)[0]; i.value = t; i.dispatchEvent(new Event('input')); return i; },
  async login(mail, pw = 'x') { await HK.edge('https://boutique.labo.example/connexion'); T.vis('.hk-out')[0]?.click(); await T.W(50); HK.set('.hk-mail', mail); HK.set('.hk-pw', pw); T.vis('.hk-login')[0].click(); await T.W(120); },
  async search(t) { await HK.edge('https://boutique.labo.example'); HK.set('.hk-q', t).form.requestSubmit(); await T.W(120); },
  async term() { const t = LX.term(); if (!t?.offsetParent) { const b = T.vis('.taskbar button').find((x) => /PuTTY|Invite/.test(x.title + x.textContent + (x.getAttribute('aria-label') || ''))); b?.click(); await T.W(120); } },
  web: {
    login: () => HK.login('client-test@labo.example', 'tortue-violon'), sqlerr: () => HK.login("'"), sqli: () => HK.login("' OR '1'='1"), 'sqli-blocked': () => HK.login("' OR '1'='1"),
    search: () => HK.search('clavier'), xss: () => HK.search("<script>alert('coucou')</script>"), 'xss-blocked': () => HK.search("<script>alert('coucou')</script>"),
    idor: (o, v) => HK.edge(HK.txt(o.solution, v)), 'idor-blocked': (o, v) => HK.edge(HK.txt(o.solution, v)),
  },
  async one(o, v, route) {
    const sol = HK.txt(o.solution, v), text = HK.txt(o.text, v);
    if (o.web) return HK.web[o.web](o, v);
    if (o.set) { await HK.edge('https://console.labo.example'); const g = T.vis('.hk-set').find((x) => x.dataset.id === o.set[0]); const t = sol.split('›').pop().trim(); const L = [...g.querySelectorAll('.hk-opt')]; (L.find((b) => b.textContent === t) || L.find((b) => b.textContent.startsWith(t.split(' ')[0]))).click(); return T.W(120); }
    if (/ouvre .* (en cliquant|avec ⊞)/.test(text)) { const m = sol.match(/favori ★ (.+?)\.$/); if (route === 'clic') { T.vis('.taskbar button')[0].click(); await T.W(120); T.vis('button').find((b) => /Microsoft Edge/.test(b.textContent)).click(); await T.W(150); T.vis('.edge-fav').find((b) => b.textContent.includes(m[1])).click(); } else await T.winR(sol.match(/› (\S+) › OK/)[1]); return T.W(200); }
    if (/^Connecte-toi à kali/.test(text)) return LX.go('kali', 'kali');
    if (/^Onglet/.test(sol)) { T.vis('.hk-tab').find((b) => sol.endsWith(b.textContent)).click(); return T.W(80); }
    if (/^(Cherche|Touche) /.test(sol)) { if (/recherche|Retour/.test(T.vis('.hk-main')[0]?.textContent || '')) T.vis('.hk-main button').find((b) => b.textContent.startsWith('←'))?.click(); await HK.edge('https://failles.example'); T.vis('.hk-main button').find((b) => b.textContent.startsWith('←'))?.click(); await T.W(60); T.vis('.hk-cve').find((b) => b.textContent.includes(sol.match(/CVE-[\dX-]+/)[0])).click(); return T.W(80); }
    if (o.type !== 'cmd') { // un exercice
      const r = await T.solveCard(true); await T.W(250); return r; }
    await HK.term();
    if (sol === 'ssh admin@srv-web') { await LX.sh(sol); if (/continue connecting/.test(LX.last(200))) await LX.sh('yes'); return LX.sh('Entrainement-2026'); }
    if (/nano \/etc\/nginx/.test(sol)) return LX.editFn('/etc/nginx/nginx.conf', (t) => t.replace('http {', 'http {\n    server_tokens off;'), { sudo: true });
    return LX.sh(sol);
  },
  async all(id) {
    const { MISSIONS } = await import('/js/missions/index.js'); const m = MISSIONS.find((x) => x.id === id); const log = [];
    const r = HK.root(), v = r?.__v || {}, route = LX.route();
    for (let i = 0; i < m.objectives.length; i++) {
      if (HK.doneN()[i]) continue;
      await HK.one(m.objectives[i], v, route); await T.W(120);
      if (document.querySelector('.done-head')) break;
      for (let k = 0; k < 12 && !HK.doneN()[i]; k++) await T.W(100);
      if (!HK.doneN()[i] && !document.querySelector('.done-head')) { let t = ''; try { t = LX.last(260); } catch { /* pas de terminal */ } throw new Error(`objectif ${i + 1} « ${HK.txt(m.objectives[i].text, v)} » [${HK.txt(m.objectives[i].solution, v)}] ${t}`); }
    }
    return log;
  },
};
window.SVRUN = new Proxy(window.SVRUN || {}, { get: (o, k) => o[k] || (String(k).startsWith('hk-') ? () => HK.all(k) : undefined) });
'hk-sol ok';
