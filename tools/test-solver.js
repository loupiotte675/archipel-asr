// Outil de test (pas chargé par l'appli) : à coller dans la console pour résoudre une mission à exercices.
window.T = {
  W: (ms) => new Promise((r) => setTimeout(r, ms)),
  vis: (sel) => [...document.querySelectorAll(sel)].filter((x) => x.offsetParent),
  clk(t) { const b = [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim().startsWith(t)); b?.click(); return !!b; },
  coach: () => document.querySelector('.coach-line')?.textContent,
  objs: () => [...document.querySelectorAll('.obj li')].map((l) => l.className || '-').join(','),
  async toSim() { T.clk('Voir le schéma'); await T.W(300); T.vis('.m-body > .btn.primary.big').at(-1)?.click(); await T.W(400); },
  async solveCard(wrongFirst = false) {
    const wrap = document.querySelector('.ex-wrap'); if (!wrap) return 'no-wrap';
    const cards = [...wrap.children]; const i = cards.findIndex((c) => !c.classList.contains('done') && !c.classList.contains('locked'));
    if (i < 0) return 'all-done';
    const x = wrap.__ex[i], card = cards[i], log = [];
    const chip = (t) => [...card.querySelectorAll('.ex-pool .ex-chip')].find((c) => c.textContent === t);
    if (x.kind === 'sort') {
      for (const it of x.items) {
        if (wrongFirst && it === x.items[0]) { chip(it.t).click(); const bad = x.cats.findIndex((c) => c.id !== it.cat); [...wrap.children[i].querySelectorAll('.ex-bin')][bad].click(); await T.W(50); log.push('wrong:' + wrap.children[i].querySelector('.ex-fb').textContent.slice(0, 80)); }
        const c2 = wrap.children[i]; [...c2.querySelectorAll('.ex-pool .ex-chip')].find((c) => c.textContent === it.t).click();
        [...wrap.children[i].querySelectorAll('.ex-bin')][x.cats.findIndex((c) => c.id === it.cat)].click(); await T.W(30);
      }
    } else if (x.kind === 'order') {
      if (wrongFirst) { [...card.querySelectorAll('.ex-pool .ex-chip')].find((c) => c.textContent === x.items.at(-1)).click(); log.push('wrong:' + card.querySelector('.ex-fb').textContent.slice(0, 80)); }
      for (const t of x.items) { [...wrap.children[i].querySelectorAll('.ex-pool .ex-chip')].find((c) => c.textContent === t).click(); await T.W(30); }
    } else if (x.kind === 'binary') {
      for (const n of x.values) {
        const c = wrap.children[i];
        if (x.mode === 'bits') { [128, 64, 32, 16, 8, 4, 2, 1].forEach((w, k) => { if (n & w) c.querySelectorAll('.ex-lamp')[k].click(); }); }
        else c.querySelector('.ex-input').value = String(n);
        [...c.querySelectorAll('button')].find((b) => b.textContent === 'Vérifier').click(); await T.W(1000);
      }
    } else if (x.kind === 'ask') {
      for (const q of x.questions) {
        const c = wrap.children[i];
        if (typeof q.a === 'function') { if (!q.sol) return `ask needs sol: ${q.q}`; c.querySelector('.ex-input').value = q.sol; }
        else c.querySelector('.ex-input').value = q.a[0];
        c.querySelector('form').requestSubmit(); await T.W(1000);
        if (c.isConnected && c.querySelector('.ex-fb:not(.ok):not([hidden])')) { log.push('FAIL ' + q.q); break; }
      }
    } else if (x.kind === 'choose') {
      for (const q of x.questions) {
        const c = wrap.children[i]; const good = q.options.find((o) => o.ok).t;
        if (wrongFirst) { [...c.querySelectorAll('.quiz-opts .btn')].find((b) => b.textContent !== good).click(); log.push('wrong:' + c.querySelector('.ex-fb').textContent.slice(0, 60)); }
        [...c.querySelectorAll('.quiz-opts .btn')].find((b) => b.textContent === good).click(); await T.W(1200);
      }
    }
    return [x.id, ...log];
  },
  async winR(t) { T.vis('button').find((b) => b.textContent.trim() === '⊞ Windows').click(); T.vis('button').find((b) => b.textContent.trim() === 'R').click(); await T.W(200); const i = T.vis('.run-in')[0]; i.value = t; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await T.W(50); T.vis('.wbtn').find((b) => b.textContent === 'OK' && b.closest('.run'))?.click(); await T.W(300); },
  async cmd(t, ms = 900) { const i = T.vis('.cmd-in').at(-1); i.value = t; i.form.requestSubmit(); await T.W(ms); const o = i.closest('.win')?.querySelector('.cmd-out') || document.querySelector('.cmd-out'); return o.textContent.slice(-600); },
  async startCmd(route) { if (route === 'clic') { T.vis('.taskbar button')[0].click(); await T.W(150); T.vis('button').find((b) => b.textContent.trim().startsWith('📁Système Windows')).click(); await T.W(150); T.vis('button').find((b) => b.textContent.trim().includes('Invite de commandes')).click(); await T.W(200); } else await T.winR('cmd'); },
  async quiz() { const q = document.querySelector('.card.quiz'); if (!q) return null; const b = [...q.querySelectorAll('.quiz-opts .btn')]; for (const x of b) { x.click(); await T.W(50); if (x.classList.contains('right')) break; } await T.W(50); q.querySelector('.feedback .btn')?.click(); await T.W(300); return 'quiz'; },
  async solveAll(wrongFirst = true) { const out = []; for (let k = 0; k < 8; k++) { const r = await T.solveCard(wrongFirst); out.push(r); await T.W(300); await T.quiz(); if (r === 'all-done' || r === 'no-wrap') break; } await T.W(800); await T.quiz(); await T.quiz(); return out; },
};
'T ok';
