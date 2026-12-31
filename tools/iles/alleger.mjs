// Allège des modèles Poly Haven (CC0) pour le dossier nature/ : formes simplifiées, textures WebP, compression meshopt.
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp   (hors du dépôt)
//   node alleger.mjs <dossier des scans> <dossier de sortie>
// Le dossier des scans suit les dépôts GitHub zuujis-cc0 : <catégorie>/<nom>/1k/…
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, textureCompress, meshopt, prune, dedup, flatten, join } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
const [, , T, OUT] = process.argv; await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const F = 'models-furniture', C = 'models-containers-and-storage', L = 'models-lighting', V = 'models-vehicles-and-transport';
const MODELES = [ // [catégorie, nom, triangles visés, taille des textures, nœuds gardés]
  [C, 'cement_bag', 844], [C, 'old_military_crate', 3500], [C, 'planter_box_01', 2500], [C, 'treasure_chest', 9000], [C, 'wine_barrel_01', 3500], [C, 'wooden_crate_02', 2500],
  [F, 'WoodenTable_01', 952], [F, 'hand_truck', 4000], [F, 'steel_frame_shelves_01', 2500], [F, 'tool_cart', 6000], [F, 'wooden_bookshelf_worn', 3500], [F, 'metal_office_desk', 3000],
  [L, 'wooden_lantern_01', 2500], [V, 'ocean_buoy', 4000], [V, 'dutch_ship_medium', 34000], [V, 'old_tyre', 1200],
];
let total = 0;
for (const [d, n, cible, tx = 512, garde] of MODELES) {
  const doc = await io.read(`${T}/${d}/${n}/1k/${n}_1k.gltf`), root = doc.getRoot();
  if (garde) for (const x of root.listNodes()) if (x.getMesh() && !garde.test(x.getName())) x.dispose();
  const tri = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
  await doc.transform(prune(), dedup(), flatten(), join(), weld()); const t0 = tri();
  if (t0 > cible * 1.1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: cible / t0, error: 0.02 }));
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tx, tx], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(`${OUT}/${n}.glb`, doc); const o = fs.statSync(`${OUT}/${n}.glb`).size; total += o; console.log(n, t0 | 0, '→', tri() | 0, 'triangles', (o / 1024).toFixed(0), 'Ko');
}
// Matières : couleur en 768, relief en 512. Un nombre = passée en gris clair (cette moyenne), pour être teintée par le code.
for (const [d, n, o, gris] of [['textures-stone', 'castle_wall_varriation', 'pierre'], ['textures-stone', 'dark_rock_02', 'roche'], ['textures-concrete', 'concrete_wall_006', 'beton', 165], ['textures-metal', 'container_side', 'conteneur', 200], ['textures-metal', 'metal_plate_02', 'metal', 150], ['textures-metal', 'corrugated_iron_02', 'tole', 185]]) {
  const D = `${T}/${d}/${n}/1k/`, f = (k) => D + fs.readdirSync(D).find((x) => x.includes(k));
  for (const [k, s, z] of [['_diff', '', 768], ['_nor_gl', '-n', 512]]) { let im = sharp(f(k)).resize(z, z); if (gris && !s) { const m = (await sharp(f(k)).greyscale().stats()).channels[0].mean; im = im.greyscale().linear(gris / m, 0); } await im.webp({ quality: 78 }).toFile(`${OUT}/${o}${s}.webp`); const q = fs.statSync(`${OUT}/${o}${s}.webp`).size; total += q; console.log(o + s, (q / 1024).toFixed(0), 'Ko'); }
}
console.log('Total', (total / 1e6).toFixed(2), 'Mo');
