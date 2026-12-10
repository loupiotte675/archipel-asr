// Aides de test pour l'île Téléphonie (à charger après test-solver.js) : Wazo, portable, téléphone, page web Yealink.
window.WZ = {
  open: async (fav = 'Wazo') => { T.vis('.machines button').find((b) => /PC/.test(b.textContent))?.click(); await T.W(100); T.vis('.taskbar button')[0].click(); await T.W(150); T.vis('button').find((b) => /Microsoft Edge/.test(b.textContent)).click(); await T.W(200); T.vis('button').find((b) => b.textContent.includes(fav))?.click(); await T.W(300); },
  nav: async (p) => { [...document.querySelectorAll('.wz-nav button')].find((b) => b.textContent.includes(p)).click(); await T.W(150); },
  row: async (t) => { T.vis('.wz-row').find((r) => r.textContent.includes(t)).click(); await T.W(150); },
  tab: async (t) => { T.vis('.wz-tabs button').find((b) => b.textContent === t).click(); await T.W(150); },
  btn: async (t) => { T.vis('.wz-page button').find((b) => b.textContent.includes(t)).click(); await T.W(250); },
  page: () => T.vis('.wz-page')[0].innerText.replace(/\n/g, ' | '),
  setSel: (i, text) => { const s = T.vis('.wz-page select')[i]; s.value = [...s.options].find((o) => o.text.includes(text) || o.value === text).value; },
};
window.MOB = async (n, ans = true, key, when) => {
  T.vis('.machines button').find((b) => /portable/.test(b.textContent)).click(); await T.W(150);
  if (when !== undefined) { const s = T.vis('.mob-when')[0]; s.value = String(when); s.dispatchEvent(new Event('change', { bubbles: true })); }
  for (const k of n.replace(/\s/g, '')) { T.vis('.mob button').find((b) => b.textContent === k).click(); await T.W(10); }
  T.vis('.mob button').find((b) => b.textContent === '📞').click(); await T.W(400);
  T.vis('.mob button').find((b) => (ans ? /Quelqu’un décroche/ : /Personne/).test(b.textContent))?.click(); await T.W(key !== undefined ? 2200 : 4500);
  const k = T.vis('.mob-ask button').find((b) => b.textContent === (key || '(aucune)'));
  if (k && key !== undefined) { k.click(); await T.W(3500); }
  const t = T.vis('.mob-log')[0].innerText.replace(/\n/g, ' | ');
  const d = T.vis('.mob-del')[0]; for (let i = 0; i < 14; i++) d.click();
  T.vis('.machines button').find((b) => /PC/.test(b.textContent))?.click(); await T.W(100);
  return t;
};
window.TEL = async (n) => {
  T.vis('.machines button').find((b) => /Poste/.test(b.textContent)).click(); await T.W(150);
  for (const k of n) { T.vis('.yl-pad button').find((b) => b.textContent === k).click(); await T.W(10); }
  T.vis('.yl-soft button').find((b) => b.textContent === 'Envoyer').click(); await T.W(1400);
  const l = T.vis('.yl-lcd')[0].innerText.replace(/\n/g, ' | ');
  T.vis('.yl-soft button').find((b) => /Raccrocher/.test(b.textContent))?.click(); await T.W(150);
  T.vis('.machines button').find((b) => /PC/.test(b.textContent))?.click(); await T.W(100);
  return l;
};
window.FIN = async () => { await T.W(1300); await T.quiz(); await T.W(1500); await T.quiz(); await T.W(800); return !!document.querySelector('.done-head'); };
