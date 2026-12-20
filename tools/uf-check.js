// Contrôle rapide d'une mission qui utilise UniFi (à charger après test-solver.js) :
// ouvre le simulateur, Edge › favori UniFi, puis chaque page et chaque rubrique de Settings ; renvoie les erreurs.
window.UFCHECK = async () => {
  const errs = [];
  window.addEventListener('error', (e) => errs.push(e.message));
  try { await T.toSim(); } catch (e) { errs.push('toSim ' + e.message); }
  await T.W(300);
  const out = { objs: T.vis('.objectives li').length };
  try {
    T.vis('.machines button').find((b) => /PC/.test(b.textContent))?.click(); await T.W(100);
    const edge = T.vis('button').find((b) => b.textContent.trim() === 'Microsoft Edge'); if (edge) { edge.click(); await T.W(400); }
    const fav = T.vis('button').find((b) => /UniFi/.test(b.textContent)); if (!fav) { out.uf = 'pas de favori'; out.errs = errs; return JSON.stringify(out); }
    fav.click(); await T.W(400);
    const navs = T.vis('.uf-nav button').map((b) => b.title);
    for (const t of navs) { T.vis('.uf-nav button').find((b) => b.title === t).click(); await T.W(60); }
    T.vis('.uf-nav button').find((b) => b.title.startsWith('Settings')).click(); await T.W(80);
    const subs = T.vis('.uf-sub button').map((b) => b.textContent);
    for (const s of subs) { T.vis('.uf-sub button').find((b) => b.textContent === s).click(); await T.W(60); }
    T.vis('.uf-sub button').find((b) => b.textContent.startsWith('Networks')).click(); await T.W(60);
    T.vis('.uf-tabs button').find((b) => b.textContent === 'IP Leases')?.click(); await T.W(60);
    T.vis('.uf-nav button').find((b) => b.title.startsWith('UniFi Devices')).click(); await T.W(60);
    for (const r of T.vis('.uf-page .uf-row:not(.head)').map((x) => x.textContent)) { T.vis('.uf-page .uf-row:not(.head)').find((x) => x.textContent === r)?.click(); await T.W(60); const pm = T.vis('.uf-tabs button').find((b) => b.textContent === 'Port Manager'); if (pm) { pm.click(); await T.W(60); T.vis('.uf-port')[0]?.click(); await T.W(60); } }
    out.uf = `${navs.length} pages, ${subs.length} rubriques`;
  } catch (e) { errs.push('uf ' + e.message); }
  out.errs = errs;
  return JSON.stringify(out);
};
