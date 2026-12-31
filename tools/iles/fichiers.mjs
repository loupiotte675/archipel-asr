// Met à jour la liste des fichiers gardés hors ligne dans sw.js (css, js, carte, icons ; pas nature/), sans changer la version.
//   node tools/iles/fichiers.mjs
import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(import.meta.dirname, '../..'), L = ['./', 'index.html', 'manifest.webmanifest'];
for (const d of ['css', 'js', 'carte', 'icons']) L.push(...fs.readdirSync(path.join(D, d), { recursive: true }).map((f) => `${d}/${f.replaceAll('\\', '/')}`).filter((f) => /\.(css|js|png|svg|webp)$/.test(f)).sort());
const p = path.join(D, 'sw.js'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n${L.map((f) => `  '${f}',`).join('\n')}\n];`)); console.log(L.length, 'fichiers');
