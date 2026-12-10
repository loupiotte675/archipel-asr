// Contrôle rapide d'une mission Téléphonie (à charger après test-solver.js et tel-test.js) :
// ouvre le simulateur, puis chaque page de Wazo et de 3CX s'il y en a, et renvoie les erreurs.
window.TELCHECK = async () => {
  const errs = [];
  window.addEventListener('error', (e) => errs.push(e.message));
  window.addEventListener('unhandledrejection', (e) => errs.push(String(e.reason)));
  try { await T.toSim(); } catch (e) { errs.push('toSim ' + e.message); }
  await T.W(300);
  const out = { objs: [...document.querySelectorAll('.objectives li')].length };
  const favs = async (name) => {
    try {
      T.vis('.machines button').find((b) => /PC/.test(b.textContent))?.click(); await T.W(100);
      const tb = T.vis('.taskbar button')[0]; if (!tb) return false; tb.click(); await T.W(150);
      const edge = T.vis('button').find((b) => /Microsoft Edge/.test(b.textContent)); if (!edge) return false; edge.click(); await T.W(400);
      const fav = T.vis('button').find((b) => b.textContent.trim() === name || b.textContent.includes(name)); if (!fav) return false; fav.click(); await T.W(400);
      return true;
    } catch (e) { errs.push('open ' + name + ' ' + e.message); return false; }
  };
  if (await favs('Wazo') && document.querySelector('.wz:not(.tcx)')) {
    const pages = [...document.querySelectorAll('.wz-inner .wz-nav button')].map((b) => b.textContent);
    for (const p of pages) { try { [...document.querySelectorAll('.wz-inner .wz-nav button')].find((b) => b.textContent === p).click(); await T.W(60); } catch (e) { errs.push('wz ' + p + ' ' + e.message); } }
    out.wazo = pages.length;
  }
  if (await favs('3CX') && document.querySelector('.wz.tcx')) {
    const pages = [...document.querySelectorAll('.tx-nav button')].map((b) => b.textContent);
    for (const p of pages) { try { [...document.querySelectorAll('.tx-nav button')].find((b) => b.textContent === p).click(); await T.W(60); } catch (e) { errs.push('tcx ' + p + ' ' + e.message); } }
    out.tcx = pages.length;
  }
  out.errs = errs;
  return JSON.stringify(out);
};
