// Joueur automatique de l'île Hack (outil de test, à charger après test-solver.js).
// HACK.play() joue la mission ouverte, déjà sur le simulateur : hors périmètre, attaque, corrections une par une, vérification.
window.HACK = {
  err: [],
  need(x, m) { if (!x) HACK.err.push(m); return x; },
  btn: (root, t) => [...root.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.includes(t)),
  async open(x, route) {
    const site = !x.run;
    if (route === 'raccourci') await T.winR(site ? 'https://' + x.url : x.run);
    else {
      if (site && !T.vis('.edge').length || !site) { T.vis('.tb-start')[0].click(); await T.W(60); HACK.need(T.vis('.sm-item').find((b) => b.textContent.includes(site ? 'Microsoft Edge' : x.titre)), 'menu : ' + x.titre)?.click(); await T.W(60); }
      if (site) { HACK.need(T.vis('.edge-fav').find((b) => b.textContent.includes(x.titre)), 'favori : ' + x.titre)?.click(); await T.W(60); }
    }
    HACK.need(T.vis(x.id === 'labo' ? '.hl-tabs' : '.hk').length, 'pas ouvert : ' + x.titre);
  },
  async tab(p) { T.vis(`.hl-tabs [data-p="${p}"]`)[0].click(); await T.W(20); },
  async tir(a, cible) { await HACK.tab('rejouer'); T.vis(`.hl-choix [data-a="${a.id}"]`)[0]?.click(); await T.W(10); T.vis('.hl-cible').find((b) => b.textContent === cible).click(); await T.W(10); T.vis('.hl-go')[0].click(); await T.W(20); return T.vis('.hl-out > b')[0].textContent.slice(0, 2); },
  async fix(f, t) {
    T.vis(`.hk-tree [data-p="${f.page}"]`)[0].click(); await T.W(20);
    for (const [k, x] of Object.entries(f.set)) {
      const c = HACK.need(T.vis(`.hk-main [data-id="${k}"]`)[0], 'champ ' + k); if (!c) return;
      if (c.type === 'checkbox') { if (c.checked !== x) c.click(); }
      else { const i = [...c.options].findIndex((o) => o.textContent === x); HACK.need(i >= 0, 'choix ' + x); c.selectedIndex = i; c.dispatchEvent(new Event('change')); }
      await T.W(10);
    }
    HACK.need(!T.vis('.hk-ok')[0].disabled, 'Appliquer grisé ' + f.page); T.vis('.hk-ok')[0].click(); await T.W(20);
  },
  async play(route) {
    HACK.err = []; const { d, S } = [...document.querySelectorAll('*')].find((e) => e.__hack).__hack, labo = { id: 'labo', titre: 'Labo d’audit', url: 'labo.example' };
    await HACK.open(labo, route);
    for (const a of d.atk) {
      await HACK.tab('voir'); T.vis(`.hl-choix [data-a="${a.id}"]`)[0]?.click(); await T.W(10);
      for (let k = 0; k < 9 && T.vis('.hl-suite').length; k++) { T.vis('.hl-suite')[0].click(); await T.W(10); }
      for (const c of a.cibles) { const r = (await HACK.tir(a, c[0])).trim(); HACK.need(r === { ok: '🔴', out: '⛔', no: 'Ri' }[c[1]], `cible ${c[0]} : ${r}`); }
    }
    HACK.solo = await T.solveCard(true); await T.W(150);
    let last = null; const okF = (f) => Object.entries(f.set).every(([k, x]) => S.st.cfg[k] === x);
    for (const f of d.fix) {
      const t = d.tools.find((x) => x.id === f.tool); if (last !== t.id) { await HACK.open(t, route); last = t.id; }
      await HACK.fix(f, t);
      if (d.fix.some((g) => !okF(g))) { // correction incomplète : l'attaque doit encore passer
        await HACK.open(labo, route); last = null;
        for (const a of d.atk) { const reste = d.fix.some((g) => (!g.a || g.a === a.id) && !okF(g)); const r = await HACK.tir(a, a.cibles.find((c) => c[1] === 'ok')[0]); HACK.need(r === (reste ? '🔴' : '🟢'), `partiel ${a.id} : ${r}`); }
      }
    }
    await HACK.open(labo, route);
    for (const a of d.atk) { const r = await HACK.tir(a, a.cibles.find((c) => c[1] === 'ok')[0]); HACK.need(r === '🟢', `après ${a.id} : ${r}`); }
    await T.W(100); const ex = await T.solveAll(true);
    return { err: HACK.err, objs: T.objs(), ex: JSON.stringify([HACK.solo, ex]).match(/FAIL[^"]*/)?.[0], fin: document.querySelector('.done-head')?.innerText };
  },
  // Les mauvais réglages : à partir de la solution, change un seul champ. Renvoie ceux qui laissent tout au vert.
  neutres(d) {
    const sol = { ...d.cfg }; d.fix.forEach((f) => Object.assign(sol, f.set)); const out = [];
    const vert = (c) => d.fix.every((f) => Object.entries(f.set).every(([k, x]) => c[k] === x)) && !d.casse?.(c);
    if (!vert(sol)) out.push('SOLUTION PAS VERTE');
    for (const t of d.tools) for (const p of t.pages) for (const c of p.champs) for (const o of c.opts ? c.opts.map((x) => x[0]) : [true, false]) if (o !== sol[c.id] && vert({ ...sol, [c.id]: o })) out.push(`${c.nom} = ${o}`);
    for (const t of d.tools) for (const p of t.pages) for (const c of p.champs) if (!(c.id in d.cfg) || (c.opts && !c.opts.some((x) => x[0] === d.cfg[c.id]))) out.push('DÉPART ' + c.id);
    for (const f of d.fix) for (const [k, x] of Object.entries(f.set)) { const c = d.tools.find((t) => t.id === f.tool)?.pages.find((p) => p.id === f.page)?.champs.find((y) => y.id === k); if (!c || (c.opts && !c.opts.some((o) => o[0] === x))) out.push('SOLUTION ' + k); if (d.cfg[k] === x) out.push('DÉJÀ BON ' + k); }
    return out;
  },
};
'hack ok';
