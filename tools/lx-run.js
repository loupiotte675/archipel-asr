// Aides de test pour l'île Linux (chargées par runall.js après test-solver et sv-run).
// LX.go(host, user) se connecte par le chemin du jour ; LX.sh('commande') tape une ligne ; LX.edit(chemin, texte) passe par nano.
window.LX = {
  sl: (ms) => new Promise((r) => setTimeout(r, ms)),
  el: () => [...document.querySelectorAll('div')].find((d) => d.__lx),
  v: () => LX.el().__v,
  w: () => LX.el().__lx,
  X: () => LX.w().X,
  route: () => new URLSearchParams(location.search).get('route') || 'clic',
  term() { return LX.route() === 'clic' ? document.querySelector('.pt-win') : [...document.querySelectorAll('.lx-win')].find((x) => !x.closest('.pt-win')); },
  async go(host = 'srv-lnx01', user = 'admin') {
    const sl = LX.sl;
    if (LX.route() === 'clic') {
      const t = document.querySelector('.pt-win');
      if (!t.offsetParent) { [...document.querySelectorAll('.sh-icon')].find((b) => b.textContent.includes('PuTTY')).click(); await sl(150); }
      if (t.querySelector('.pt-cfg').hidden) { for (let i = 0; i < 3 && t.querySelector('.pt-cfg').hidden; i++) await LX.sh('exit'); }
      t.querySelector('.pt-host').value = host; t.querySelector('.pt-open').click(); await sl(150);
      const acc = [...t.querySelectorAll('.pt-alert button')].find((b) => b.textContent === 'Accept'); if (acc) { acc.click(); await sl(120); }
      await LX.sh(user); await LX.sh('Entrainement-2026');
    } else {
      const w = LX.term();
      if (!w || !w.offsetParent) { await T.winR('cmd'); await sl(200); }
      if (/\$ $|# $/.test(LX.out().slice(-3)) || LX.term().querySelector('.cmd-prompt').textContent.includes('@')) { for (let i = 0; i < 3 && LX.term().querySelector('.cmd-prompt').textContent.includes('@'); i++) await LX.sh('exit'); }
      await LX.sh(`ssh ${user}@${host}`);
      if (/continue connecting/.test(LX.out().slice(-200))) await LX.sh('yes');
      await LX.sh('Entrainement-2026');
    }
  },
  out() { const t = LX.term(); return t ? t.querySelector('.cmd-out').textContent : ''; },
  last(n = 600) { return LX.out().slice(-n); },
  async sh(...lines) { for (const line of lines) { const t = LX.term(); const inp = t.querySelector('.cmd-in'); inp.value = line; inp.form.requestSubmit(); await LX.sl(80); } },
  async nano(text, append = false) { const t = LX.term(); const ta = t.querySelector('.lx-nano-ta'); if (!ta) throw new Error('nano pas ouvert'); ta.value = append ? ta.value + text : text; ta.dispatchEvent(new Event('input')); const [save, quit] = t.querySelectorAll('.lx-nano-btn'); save.click(); await LX.sl(60); for (let i = 0; i < 2 && t.querySelector('.lx-nano'); i++) { t.querySelector('.lx-nano .lx-nano-btn:last-child').click(); await LX.sl(60); } },
  async edit(path, text, { append = false, sudo = false } = {}) { await LX.sh(`${sudo ? 'sudo ' : ''}nano ${path}`); await LX.nano(text, append); },
  async editFn(path, fn, { sudo = false } = {}) { await LX.sh(`${sudo ? 'sudo ' : ''}nano ${path}`); const ta = LX.term().querySelector('.lx-nano-ta'); await LX.nano(fn(ta.value)); },
};
window.SVRUN = window.SVRUN || {};
'lx-run ok';
