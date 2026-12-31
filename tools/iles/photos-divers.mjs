// L'icône de l'appli et le petit voilier de la carte, photographiés dans la même 3D que les îles.
//   node tools/iles/photos-divers.mjs <dossier des PNG> icone|bateau
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const D = path.resolve(import.meta.dirname, '../..'), [OUT, quoi] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/vide') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<body style="margin:0"><canvas style="width:1024px;height:1024px;display:block"></canvas>'); } const f = path.join(D, u); if (!f.startsWith(D) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise((f) => srv.once('listening', f));
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await nav.newPage({ viewport: { width: 1024, height: 1024 } }); page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(e.message)); page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.goto(`http://localhost:${srv.address().port}/vide`);
const L = await page.evaluate(async (quoi) => {
  const { creerIle } = await import('/js/iles/socle.js'), cv = document.querySelector('canvas'), N = 1024; let bateau;
  const ICONE = { graine: 401, quai: -0.45, rochers: 2.4, forme: 0.6, plats: [[-0.9, -0.3, 1.8], [1.3, 0.1, 1.2]], chemins: [[[0.5, 2], [-0.3, 1.2], [-0.8, 0.7]]], places: [[-0.9, -0.3, 1.7], [1.5, -0.2, 1]],
    palmiers: [[2.75, 0.9, 1.25, 0.5, 0.25], [2.9, -1.2, 1.35, 0.35, -0.1], [-3.3, 0.7, 1.05, -0.5, 0.3]], grands: [], petits: [[-2.7, -1.6, 0.6, 0.4]], buissons: [[0.6, -1.3, 0.35], [-2.4, 0.9, 0.3], [2, 1.2, 0.25]],
    construire({ phare, cabane, ile }) { phare(-0.9, -0.3); const p = ile.children.at(-1); p.scale.setScalar(1.6); cabane(1.45, -0.3, -0.2, { s: 1.35, porte: '#1f5f8a' }); } };
  const BATEAU = { graine: 5, places: [], construire({ THREE: T, M, V3, barque, tube, cyl, mobile, planche }) {
    barque(30, 0, 0); const g = bateau = mobile(new T.Group()); this.g = g; const bois = M('#8a5a33', 0.7), toileM = M('#fbf4e4', 0.85, { side: T.DoubleSide }), vert = M('#1f8f86', 0.85, { side: T.DoubleSide });
    cyl(0.022, 0.014, 1.75, bois, 0, 0.08, 0.14, g, 12); tube([V3(0, 0.42, 0.12), V3(0, 0.4, -0.62)], 0.014, 0.012, bois, g, 4, 8);
    const voile = (a, b, c, m, creux) => { const n = 14, P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, v = j / n * (1 - u), w = 1 - u - v, q = V3(0, 0, 0).addScaledVector(a, u).addScaledVector(b, v).addScaledVector(c, w); q.x += creux * 27 * u * v * w + creux * v * w * 2; P.push(q.x, q.y, q.z); if (i < n && j < n) { const k = i * (n + 1) + j; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); G.setIndex(I); G.computeVertexNormals(); const o = new T.Mesh(G, m); o.castShadow = true; g.add(o); };
    voile(V3(0, 1.78, 0.12), V3(0, 0.46, -0.6), V3(0, 0.46, 0.11), toileM, 0.13); voile(V3(0, 1.62, 0.16), V3(0, 0.3, 0.85), V3(0, 0.42, 0.18), vert, 0.1);
  } };
  const e = creerIle(cv, quoi === 'icone' ? ICONE : BATEAU, { mesurer: false }); await e.charge; e.setActive(false); e.fanions([]);
  const { R, S, cam, compo, dome, mer, mouettes } = e.interne; for (const m of mouettes) m.g.visible = false;
  e.dessiner('jour'); cam.clearViewOffset(); cam.aspect = 1; cam.fov = 24; cam.updateProjectionMatrix();
  const viser = (demi, inc, x, y, z, yaw) => { const d = demi / Math.tan(12 * Math.PI / 180); cam.position.set(x + Math.sin(yaw) * Math.cos(inc) * d, y + Math.sin(inc) * d, z + Math.cos(yaw) * Math.cos(inc) * d); cam.lookAt(x, y, z); dome.position.copy(cam.position); cam.updateMatrixWorld(true); R.shadowMap.needsUpdate = true; };
  if (quoi === 'icone') { const R2 = []; for (const [amb, demi, y] of [['jour', 5.35, 2.05], ['soir', 5.35, 2.05], ['jour', 6.7, 2.05], ['soir', 6.7, 2.05]]) { e.dessiner(amb); cam.clearViewOffset(); cam.aspect = 1; cam.fov = 24; cam.updateProjectionMatrix(); viser(demi, 0.42, 0.1, y, 0, 0.1); compo.render(0); R2.push(cv.toDataURL('image/png')); } return R2; } // image normale, puis « maskable » avec plus de marge, de jour et de soir
  // Le voilier, vu sous 16 angles, sur fond vide.
  const ile = S.children[0]; let coque; ile.traverse((o) => { if (o.userData.mobile && o !== bateau && o.children.length > 4 && !coque) { const w = o.getWorldPosition(cam.position.clone()); if (w.x < 20) coque = o; } });
  const b = coque.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.visible = true; for (const o of [...S.children]) if (!o.isLight && !o.target && o.type !== 'Object3D') o.visible = false;
  bateau.add(b); S.add(bateau); bateau.position.set(0, 0, 0); bateau.visible = true; const c = document.createElement('canvas'); c.width = c.height = N; const k = c.getContext('2d'), gl = R.getContext();
  S.fog = null; R.setClearColor(0, 0); const t2 = document.createElement('canvas'); t2.width = t2.height = N; const k2 = t2.getContext('2d');
  for (let i = 0; i < 16; i++) { bateau.rotation.y = i / 16 * Math.PI * 2; viser(1.12, 1.0, 0, 0.62, 0, 0); R.setRenderTarget(null); R.clear(); R.render(S, cam); const a = new Uint8Array(N * N * 4); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, a); const im = k2.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(a.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); k2.putImageData(im, 0, 0); k.imageSmoothingQuality = 'high'; k.drawImage(t2, (i % 4) * 256, (i >> 2) * 256, 256, 256); }
  return [c.toDataURL('image/png')];
}, quoi);
L.forEach((x, i) => fs.writeFileSync(path.join(OUT, quoi + (i || '') + '.png'), Buffer.from(x.split(',')[1], 'base64'))); await nav.close(); srv.close(); console.log(quoi, 'ok');
