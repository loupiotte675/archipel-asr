// Aides de test pour l'île Support (à charger après test-solver.js) : ouvrir NinjaOne par le chemin du jour, y naviguer.
window.SV = {
  route: () => new URLSearchParams(location.search).get('route') || 'clic',
  async open() {
    if (SV.route() === 'clic') { T.vis('.taskbar button')[0].click(); await T.W(150); T.vis('button').find((b) => /Microsoft Edge/.test(b.textContent)).click(); await T.W(200); T.vis('button').find((b) => b.textContent.includes('NinjaOne'))?.click(); await T.W(300); }
    else await T.winR('https://rmm.entreprise.local'), await T.W(400);
  },
  nav: async (t) => { T.vis('.nj-side button').find((b) => b.title === t).click(); await T.W(120); },
  row: async (t) => { T.vis('.nj-page .nj-tr').find((r) => r.textContent.includes(t)).click(); await T.W(150); },
  btn: async (t) => { T.vis('.nj button').find((b) => b.textContent.trim().startsWith(t)).click(); await T.W(200); },
  tab: async (t) => { T.vis('.nj-tabs button').find((b) => b.textContent === t).click(); await T.W(150); },
  page: () => T.vis('.nj-page')[0]?.innerText.replace(/\n/g, ' | ').slice(0, 600),
  async dev(q, host) { if (SV.route() === 'clic') { await SV.nav('Appareils'); await SV.row(host); } else { const i = T.vis('.nj-search')[0]; i.value = q; i.form.requestSubmit(); await T.W(200); } },
  async newTk() { if (SV.route() === 'clic') { await SV.nav('Gestion des tickets'); await SV.btn('＋ Créer un ticket'); } else { T.vis('.nj-plus')[0].click(); await T.W(150); } },
  async ticket(id) { await SV.nav('Gestion des tickets'); const r = T.vis('.nj-tr').find((x) => x.textContent.startsWith(`#${id}`)); if (!r) { for (const b of T.vis('.nj-boards button')) { b.click(); await T.W(60); const r2 = T.vis('.nj-tr').find((x) => x.textContent.startsWith(`#${id}`)); if (r2) { r2.click(); await T.W(150); return; } } } else { r.click(); await T.W(150); } },
  setSel(label, text) { const f = T.vis('.nj-field').find((x) => x.querySelector('.nj-lbl')?.textContent.startsWith(label)); const s = f.querySelector('select'); s.value = [...s.options].find((o) => o.text.includes(text) || o.value === text).value; s.dispatchEvent(new Event('change')); },
  setIn(label, text) { const f = T.vis('.nj-field').find((x) => x.querySelector('.nj-lbl')?.textContent.startsWith(label)); const i = f.querySelector('input, textarea'); i.value = text; },
  async save(fields = {}) { for (const [k, v] of Object.entries(fields)) SV.setSel(k, v); await SV.btn('Enregistrer'); },
  st: () => document.querySelector('.ex-wrap'),
  coach: () => T.coach(), objs: () => T.objs(),
};
'SV ok';
