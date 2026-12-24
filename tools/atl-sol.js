// Joueur automatique des îles 16 et plus (outil de test) : lit les étapes de la mission et les joue par le chemin du jour.
window.ATL = {
  err: [], need(x, m) { if (!x) ATL.err.push(m); return x; },
  w: () => [...document.querySelectorAll('div')].find((e) => e.__atl)?.__atl,
  async open(a, route) {
    const site = !!a.url;
    if (route === 'raccourci') await T.winR(site ? 'https://' + a.url : a.run);
    else {
      if (!site || !T.vis('.edge').length) { T.vis('.tb-start')[0].click(); await T.W(60); ATL.need(T.vis('.sm-item').find((b) => b.textContent.includes(site ? 'Microsoft Edge' : a.titre)), 'menu : ' + a.titre)?.click(); await T.W(60); }
      if (site) ATL.need(T.vis('.edge-fav').find((b) => b.textContent.includes(a.titre)), 'favori : ' + a.titre)?.click();
    }
    await T.W(70);
  },
  async set(f, t) {
    ATL.need(T.vis(`.hk-tree [data-p="${f.page}"]`)[0], 'page ' + f.page)?.click(); await T.W(20);
    for (const [k, x] of Object.entries(f.set)) {
      const c = ATL.need(T.vis(`.hk-main [data-id="${k}"]`)[0], 'champ ' + k); if (!c) return;
      if (c.type === 'checkbox') { if (c.checked !== x) c.click(); }
      else if (c.tagName === 'INPUT') { c.value = x; c.dispatchEvent(new Event('input')); }
      else { const i = [...c.options].findIndex((o) => o.textContent === x); ATL.need(i >= 0, 'choix ' + x); c.selectedIndex = i; c.dispatchEvent(new Event('change')); }
      await T.W(10);
    }
    const b = T.vis('.hk-ok')[0]; ATL.need(!b.disabled, 'bouton grisé ' + f.page); b.click(); await T.W(30);
  },
  async term() { // remettre la fenêtre du terminal devant
    const t = LX.term(); if (t?.offsetParent) return; const n = LX.route() === 'clic' ? 'PuTTY' : 'Invite de commandes'; const b = T.vis('.taskbar button, .tb-app, .sh-task button').find((x) => (x.title + x.textContent + (x.getAttribute('aria-label') || '')).includes(n)); if (b) { b.click(); await T.W(60); }
    if (!LX.term()?.offsetParent) { if (LX.route() === 'clic') T.vis('.sh-icon').find((x) => x.textContent.includes('PuTTY'))?.click(); else await T.winR('cmd'); await T.W(150); }
    ATL.need(LX.term()?.offsetParent, 'terminal introuvable');
  },
  async play(route, sauter) {
    ATL.err = []; const w = ATL.w(), { d, v, plan } = w; const ko = [];
    for (let k = 0; k < plan.length; k++) {
      const p = plan[k], s = d.steps[p.i];
      const fait = () => (document.querySelector('.done-head') ? true : [...document.querySelectorAll('.obj li')][k]?.classList.contains('done'));
      if (sauter?.[k]) { if (p.k === 'connect') { await LX.go(p.host); w.host = p.host; } continue; }
      const deja = fait();
      if (p.k === 'connect') { await LX.go(p.host); w.host = p.host; }
      if (p.k === 'open') await ATL.open(p.acces(v), route);
      if (/cmd|edit/.test(p.k)) { const hst = s.host || d.host || 'srv-lnx01'; if (w.host && hst !== w.host) { await ATL.term(); if (/MariaDB/.test(LX.term().querySelector('.cmd-prompt').textContent)) await LX.sh('exit'); await LX.go(hst); w.host = hst; } }
      if (p.k === 'cmd') { await ATL.term(); for (const l of s.sol) await LX.sh(l); }
      if (p.k === 'edit') { await ATL.term(); await LX.editFn(s.path, s.fn, { sudo: s.sudo }); await T.W(30); }
      if (p.k === 'set') { const t = d.tools.find((x) => x.id === s.tool); if (!T.vis(`.hk-tree [data-p="${s.page}"]`).length) await ATL.open(t, route); await ATL.set(s, t); }
      if (p.k === 'act') { const t = d.tools.find((x) => x.id === s.tool); if (!T.vis(`[data-outil="${s.tool}"]`).length) await ATL.open(t, route);
        for (const [q, val] of s.jeu) { const [sel, txt] = q.split('::'); const e = ATL.need(T.vis(sel).find((x) => !txt || x.textContent.includes(txt)), 'geste introuvable : ' + q); if (!e) break; if (val === undefined) e.click(); else if (e.tagName === 'SELECT') { const k = [...e.options].findIndex((o) => o.textContent === val); ATL.need(k >= 0, 'choix ' + val); e.selectedIndex = k; e.dispatchEvent(new Event('change', { bubbles: true })); } else { e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); } await T.W(s.pause || 25); } }
      if (p.k === 'bench') { if (!T.vis('.bt-go').length) await ATL.open({ titre: 'Banc d’essai', url: 'essais.example' }, route); T.vis(`[data-bt="${s.id}"]`)[0]?.click(); await T.W(10); T.vis('.bt-go')[0]?.click(); await T.W(30); }
      if (p.k === 'ex') { const r = await T.solveCard(true); if (/FAIL/.test(JSON.stringify(r))) ko.push(JSON.stringify(r).slice(0, 160)); await T.W(60); }
      if (!fait()) { await T.W(150); if (!fait()) ATL.err.push(`étape ${k + 1} (${p.k}) : ${LX.term() && /cmd|edit|connect/.test(p.k) ? LX.last(260) : ''}`); }
      if (deja && p.k !== 'connect') ATL.err.push(`étape ${k + 1} déjà faite avant`);
      if (ATL.err.length) break;
    }
    const jeu = document.body.innerText; for (let k = 0; k < 40 && !document.querySelector('.done-head'); k++) await T.W(100);
    return { err: ATL.err, ex: ko[0], jeu, fin: document.querySelector('.done-head')?.innerText };
  },
};
'atl ok';
