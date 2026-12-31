// Deuxième allègement des arbres et rochers déjà dans nature/ : photos en 512, moitié moins de feuilles (agrandies). Ne pas le relancer sur ses propres fichiers.
//   node alleger-arbres.mjs <dossier nature> <dossier de sortie>   (mêmes modules que alleger.mjs)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { textureCompress, meshopt, prune, dedup, weld, simplify, dequantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [, , IN, OUT] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
// [nom, taille des photos (hors feuilles), part des feuilles gardées]
const L = [['island_tree_01', 512, 0.5], ['tree_small_02', 512, 0.5], ['searsia_lucida', 512, 1], ['dead_tree_trunk_02', 512, 1], ['namaqualand_boulder_02', 512, 1], ['namaqualand_boulder_04', 512, 1], ['namaqualand_boulder_05', 512, 1]];
let g = 7; const al = () => ((g = (g * 16807) % 2147483647) / 2147483647);
for (const [n, tx, part] of L) {
  const d = await io.read(`${IN}/${n}.glb`), r = d.getRoot(); await d.transform(dequantize());
  if (part < 1) for (const p of r.listMeshes().flatMap((m) => m.listPrimitives())) if (/leaves/.test(p.getMaterial().getName())) {
    // Une feuille = un morceau de triangles reliés. On en garde une partie, un peu agrandies : l'arbre reste aussi plein.
    const I = p.getIndices().getArray(), P = p.getAttribute('POSITION'), N = P.getCount(), u = Int32Array.from({ length: N }, (_, i) => i), f = (i) => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; };
    for (let i = 0; i < I.length; i += 3) { u[f(I[i + 1])] = f(I[i]); u[f(I[i + 2])] = f(I[i]); }
    const g2 = new Map(); for (let i = 0; i < N; i++) { const k = f(i), v = P.getElement(i, []); let q = g2.get(k); if (!q) g2.set(k, (q = { n: 0, c: [0, 0, 0], ok: al() < part })); q.n++; for (let a = 0; a < 3; a++) q.c[a] += v[a]; }
    const s = Math.sqrt(1 / part) * 0.97; for (let i = 0; i < N; i++) { const q = g2.get(f(i)), v = P.getElement(i, []); P.setElement(i, v.map((x, a) => q.c[a] / q.n + (x - q.c[a] / q.n) * s)); }
    const J = []; for (let i = 0; i < I.length; i += 3) if (g2.get(f(I[i])).ok) J.push(I[i], I[i + 1], I[i + 2]); p.getIndices().setArray(new Uint32Array(J)); console.log(n, g2.size, 'feuilles', I.length / 3, '→', J.length / 3);
  }
  await d.transform(weld(), prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tx, tx], quality: 80, pattern: /^(?!.*leaves)/ }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tx, tx], quality: 80, pattern: /leaves_nor/ }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(`${OUT}/${n}.glb`, d); console.log(n, (fs.statSync(`${IN}/${n}.glb`).size / 1024) | 0, '→', (fs.statSync(`${OUT}/${n}.glb`).size / 1024) | 0, 'Ko');
}
