// Range les photos de la carte (carte/*.webp + js/carte-photos.js) et l'icône (icons/).
//   node tools/iles/photos-assembler.mjs <dossier des îles> <dossier icone et bateau>      (demande le module sharp)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)(process.env.SHARP || 'sharp'), D = path.resolve(import.meta.dirname, '../..'), [A, B] = process.argv.slice(2), P = {}; let total = 0;
fs.mkdirSync(path.join(D, 'carte'), { recursive: true });
const ecrire = async (im, nom, quality) => { const f = path.join(D, 'carte', nom + '.webp'); await im.webp({ quality, alphaQuality: 80, effort: 6 }).toFile(f); total += fs.statSync(f).size; };
for (const f of fs.readdirSync(A).filter((f) => f.endsWith('.png')).sort()) { // un peu plus clair et plus vif : vues de loin, les îles paraissent plus sombres
  const id = f.slice(0, -4), { haut, bas } = JSON.parse(fs.readFileSync(path.join(A, id + '.json'))); P[id] = [haut / 1024, bas / 1024].map((v) => +v.toFixed(3));
  await ecrire(sharp(path.join(A, f)).resize(640, 640, { kernel: 'lanczos3' }).modulate({ brightness: 1.15, saturation: 1.15 }), id, 62);
}
await ecrire(sharp(path.join(B, 'bateau.png')).modulate({ brightness: 1.06, saturation: 1.1 }), 'bateau', 80);
fs.writeFileSync(path.join(D, 'js/carte-photos.js'), `// Fait par tools/iles/photos-assembler.mjs : où commence et finit chaque île dans sa photo (de 0 en haut à 1 en bas).\nexport const PHOTOS = ${JSON.stringify(P)};\n`);
const icone = (src, n, nom) => sharp(path.join(B, src)).resize(n, n, { kernel: 'lanczos3' }).modulate({ brightness: 1.07, saturation: 1.18 }).sharpen({ sigma: n < 300 ? 0.8 : 0.5 }).png({ palette: true, quality: 92, effort: 9 }).toFile(path.join(D, 'icons', nom));
await icone('icone.png', 192, 'ile-192.png'); await icone('icone.png', 512, 'ile-512.png'); await icone('icone2.png', 512, 'ile-maskable-512.png');
console.log(Object.keys(P).length, 'îles,', (total / 1024) | 0, 'Ko');
