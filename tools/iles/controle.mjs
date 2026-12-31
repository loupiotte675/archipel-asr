// Contrôle d'une île dans le vrai jeu, avec Playwright : PC et téléphone (360 px), jour, soir, nuit, mission ouverte, retour.
//   node tools/iles/controle.mjs <dossier des images> <île> [<île>…] [--vite] [--pc] [--tel]
// --vite : une seule vue de jour sur PC, pour régler le décor. La 3D est calculée sans carte graphique : lancer --pc et --tel en même temps pour aller plus vite.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const D = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), vite = args.includes('--vite'), [OUT, ...ids] = args.filter((a) => !a.startsWith('--')); fs.mkdirSync(OUT, { recursive: true });
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', glb: 'model/gltf-binary', webmanifest: 'application/json' }; let octets = 0;
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(D) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); if (f.includes('/nature/')) octets += b.length; r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b); }).listen(0);
await new Promise((f) => srv.once('listening', f)); const U = `http://localhost:${srv.address().port}/`;
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let ko = 0;
const verif = (ok, t) => { console.log(ok ? '  ok    ' : '  ERREUR', t); if (!ok) ko++; };
for (const id of ids) for (const tel of args.includes('--tel') ? [true] : args.includes('--pc') || vite ? [false] : [false, true]) {
  const t0 = Date.now(), nom = (n) => path.join(OUT, `${id}-${tel ? 'tel' : 'pc'}-${n}.png`), page = await nav.newPage({ viewport: tel ? { width: 360, height: 740 } : { width: 1280, height: 800 }, isMobile: tel, hasTouch: tel }), err = []; octets = 0;
  page.setDefaultTimeout(240000); page.on('pageerror', (e) => err.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|swiftshader|Automatic fallback/i.test(m.text())) err.push(m.text().slice(0, 300)); });
  const pret = () => page.waitForFunction(() => document.querySelector('#ile').classList.contains('prete'), null, { polling: 500 });
  const fige = () => page.evaluate(() => window.__ile.setActive(false)); // scène arrêtée entre deux gestes : bien plus rapide sans carte graphique
  const photo = async (n) => { await page.evaluate((k) => window.__ile.dessiner(k), n); await page.waitForTimeout(150); await page.screenshot({ path: nom(n) }); };
  // Sur PC, on passe par la carte et un vrai clic ; sur téléphone, par le raccourci.
  if (tel || vite) { await page.goto(`${U}?fin=1#i=${id}`); } else {
    await page.goto(`${U}?fin=1`); await page.waitForTimeout(1500); const L = await page.evaluate(async (i) => { const { ISLANDS } = await import('./js/data.js'); const I = ISLANDS.find((x) => x.id === i), e = [...document.querySelectorAll('.isl')].find((x) => x.querySelector('b')?.textContent === (I.court || I.label)), b = e?.getBoundingClientRect(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, id);
    if (L) await page.mouse.click(L.x, L.y); if (id !== 'port') { await page.locator('#sheet .visiter').click().catch(() => {}); } await page.waitForFunction(() => !document.querySelector('#ile').hidden).catch(() => {}); verif(!!L, 'île ouverte par un clic sur la carte'); }
  await pret(); await fige(); console.log(`${id} ${tel ? 'téléphone' : 'PC'} : prête en ${((Date.now() - t0) / 1000).toFixed(0)} s`, JSON.stringify(await page.evaluate(() => window.__ile.triangles())), `nature ${(octets / 1e6).toFixed(1)} Mo`);
  await photo('jour');
  if (!vite) {
    await page.locator('#ile .amb:not(.retour)').click(); await photo('soir'); await page.locator('#ile .amb:not(.retour)').click(); await photo('nuit');
    const zones = id !== 'port';
    if (zones) { await page.locator('.ile-carte .btn.toutes').click(); await page.waitForTimeout(600); verif(await page.locator('#sheet .mission-row').count() > 0, 'fiche des missions'); if (tel) await page.screenshot({ path: nom('fiche') }); await page.goBack(); await page.waitForTimeout(300); verif(await page.locator('#sheet').isHidden() && await page.locator('#ile').isVisible(), 'fiche fermée, île toujours là'); }
    await page.locator('.ile-carte .continuer').click(); await page.waitForTimeout(700); verif(await page.locator('#mission .m-body').isVisible(), 'mission ouverte'); verif(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--vue').startsWith('url(data:image/jpeg')), 'vue de l’île derrière la mission'); await page.screenshot({ path: nom('mission') });
    verif(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#mission').scrollWidth <= innerWidth + 1), 'rien ne dépasse en largeur');
    await page.goBack(); await page.waitForTimeout(600); await fige(); verif(await page.locator('#mission').isHidden() && await page.locator('#ile canvas').isVisible(), 'retour à l’île');
    await page.locator('.retour').click(); await page.waitForTimeout(500); verif(await page.locator('#ile').isHidden() && await page.locator('#ile canvas').count() === 0 && await page.locator('#port-card').isVisible(), 'retour à la carte, scène libérée');
  }
  verif(!err.length, `aucune erreur ${[...new Set(err)].slice(0, 6).join(' | ')}`); await page.close();
}
await nav.close(); srv.close(); console.log(ko ? `${ko} problème(s)` : 'Tout est bon.'); process.exit(ko ? 1 : 0);
