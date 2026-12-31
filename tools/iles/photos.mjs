// Photographie les îles 3D vues de haut, pour la carte : une image par île, l'eau claire fondue dans le vide autour.
//   node tools/iles/photos.mjs <dossier des PNG> <île> [<île>…]      puis  node tools/iles/photos-assembler.mjs
// Rend <île>.png (1024 × 1024, transparent) et <île>.json (haut et bas de l'île dans l'image).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const D = path.resolve(import.meta.dirname, '../..'), [OUT, ...ids] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', glb: 'model/gltf-binary', webmanifest: 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(D) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise((f) => srv.once('listening', f));
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) {
  const page = await nav.newPage({ viewport: { width: 1024, height: 1024 } }); page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(id, e.message));
  await page.goto(`http://localhost:${srv.address().port}/?fin=1#i=${id}`);
  await page.waitForFunction(() => document.querySelector('#ile').classList.contains('prete'), null, { polling: 500 });
  const res = await page.evaluate(() => {
    const e = window.__ile, { R, S, cam, compo, dome, mer, mouettes } = e.interne, N = 1024, DEMI = 6.1, INC = 0.86; e.setActive(false); e.fanions([]); for (const m of mouettes) m.g.visible = false;
    e.dessiner('jour'); cam.clearViewOffset(); cam.aspect = 1; cam.fov = 24; cam.updateProjectionMatrix(); const d = DEMI / Math.tan(12 * Math.PI / 180);
    cam.position.set(Math.sin(0.12) * Math.cos(INC) * d, 0.4 + Math.sin(INC) * d, 0.35 + Math.cos(0.12) * Math.cos(INC) * d); cam.lookAt(0, 0.4, 0.35); dome.position.copy(cam.position); cam.updateMatrixWorld(true);
    R.shadowMap.needsUpdate = true; compo.render(0); const gl = R.getContext(), lire = () => { const a = new Uint8Array(N * N * 4); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }, vue = lire();
    // Le masque : tout ce qui dépasse de l'eau.
    dome.visible = mer.visible = false; S.fog = null; R.clippingPlanes = [{ normal: cam.position.clone().set(0, 1, 0), constant: -0.03 }]; R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(S, cam); const masque = lire();
    R.clippingPlanes.push({ normal: cam.position.clone().set(0, -1, 0), constant: 0.42 }); R.clear(); R.render(S, cam); const sol = lire(); // seulement ce qui touche l'eau : pas de halo autour des cimes
    // Distance de chaque point d'eau à l'île (deux passes), puis fondu.
    const F = new Float32Array(N * N).fill(1e4); for (let i = 0; i < N * N; i++) if (sol[i * 4 + 3] > 128) F[i] = 0;
    const v = (i, j, k) => { const q = F[j] + k; if (q < F[i]) F[i] = q; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x) v(i, i - 1, 1); if (y) { v(i, i - N, 1); if (x) v(i, i - N - 1, 1.414); if (x < N - 1) v(i, i - N + 1, 1.414); } }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (x < N - 1) v(i, i + 1, 1); if (y < N - 1) { v(i, i + N, 1); if (x < N - 1) v(i, i + N + 1, 1.414); if (x) v(i, i + N - 1, 1.414); } }
    const c = document.createElement('canvas'); c.width = c.height = N; const k = c.getContext('2d'), im = k.createImageData(N, N); let haut = N, bas = 0, g = N, dr = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = ((N - 1 - y) * N + x) * 4, m = masque[i * 4 + 3] / 255, bord = Math.min(x, y, N - 1 - x, N - 1 - y) / 40; let a = Math.max(0, 1 - F[i] / 105); a = a * a * (3 - 2 * a); a = Math.max(a, m) * Math.min(1, bord); for (let q = 0; q < 3; q++) im.data[o + q] = vue[i * 4 + q]; im.data[o + 3] = a * 255; if (m > 0.6) { const Y = N - 1 - y; if (Y < haut) haut = Y; if (Y > bas) bas = Y; if (x < g) g = x; if (x > dr) dr = x; } }
    k.putImageData(im, 0, 0); return { img: c.toDataURL('image/png'), haut, bas, g, dr };
  });
  fs.writeFileSync(path.join(OUT, id + '.png'), Buffer.from(res.img.split(',')[1], 'base64')); delete res.img; fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(res)); console.log(id, JSON.stringify(res)); await page.close();
}
await nav.close(); srv.close();
