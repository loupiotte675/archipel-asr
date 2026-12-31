// Vérifie que les sauvegardes de l'utilisateur restent valables. À lancer AVANT toute mise en ligne :
//   node tools/sauvegardes/verifier.mjs .
// Il faut "type": "module" pour lire les fichiers js du dépôt : le script crée un package.json temporaire s'il n'y en a pas.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const depot = path.resolve(process.argv[2] || '.'), ici = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const lire = (n) => JSON.parse(fs.readFileSync(path.join(decodeURIComponent(ici), n), 'utf8'));
const pkg = path.join(depot, 'package.json'), cree = !fs.existsSync(pkg); if (cree) fs.writeFileSync(pkg, '{"type":"module"}');
let ko = 0; const verif = (ok, t) => { console.log(ok ? 'OK    ' : 'ERREUR', t); if (!ok) ko++; };
try {
  const mem = new Map(), exemple = lire('sauvegarde-exemple.json');
  mem.set('archipel-asr-v1', JSON.stringify(exemple));
  const faux = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : faux()), apply: () => faux(), set: () => true });
  const poser = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  poser('localStorage', { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) });
  poser('document', faux()); poser('window', globalThis); poser('location', { search: '', hash: '', hostname: 'test', pathname: '/' }); poser('navigator', {}); globalThis.addEventListener ??= () => {};
  const imp = (f) => import(pathToFileURL(path.join(depot, f)).href);
  const store = await imp('js/store.js'), { MISSIONS } = await imp('js/missions/index.js'), { WORDS } = await imp('js/data.js');
  const ids = new Set(MISSIONS.map((m) => m.id)), mots = new Set(Object.keys(WORDS));
  const perdus = lire('identifiants-missions.json').filter((i) => !ids.has(i)), motsPerdus = lire('identifiants-carnet.json').filter((i) => !mots.has(i));
  verif(!perdus.length, `missions d'origine toujours là (${perdus.length} perdue(s)) ${perdus.slice(0, 10).join(', ')}`);
  verif(!motsPerdus.length, `mots du carnet toujours là (${motsPerdus.length} perdu(s)) ${motsPerdus.slice(0, 10).join(', ')}`);
  verif(ids.size === MISSIONS.length, 'aucun identifiant de mission en double');
  const d = store.get();
  verif(Object.entries(exemple.missions).every(([i, m]) => d.missions[i]?.done >= m.done && d.missions[i]?.last >= m.last), 'une ancienne sauvegarde se charge, missions réussies intactes');
  verif(exemple.carnet.every((w) => d.carnet.includes(w)), 'carnet intact');
  verif(!!d.enCours && Object.keys(exemple.enCours).every((k) => d.enCours[k]), 'mission commencée intacte');
  const n = Object.keys(d.missions).length;
  store.importer(JSON.stringify({ appli: 'archipel-asr', version: 1, donnees: { missions: exemple.missions, carnet: exemple.carnet, derniere: exemple.derniere } }), { missions: ids, mots });
  verif(Object.keys(store.get().missions).length >= n, 'un ancien fichier de sauvegarde se récupère sans rien perdre');
  const cle = Object.keys(exemple.missions)[0]; store.markMission(cle); const ecrit = JSON.parse(mem.get('archipel-asr-v1') || 'null');
  verif(ecrit?.missions?.[cle]?.done > exemple.missions[cle].done && Object.keys(exemple.missions).every((i) => ecrit.missions[i]), 'la progression est toujours écrite sous la clé archipel-asr-v1');
} catch (e) { verif(false, 'le contrôle a échoué : ' + (e.stack || e)); } finally { if (cree) fs.unlinkSync(pkg); }
console.log(ko ? `\n${ko} problème(s) : NE PAS METTRE EN LIGNE.` : '\nTout est bon pour les sauvegardes.'); process.exit(ko ? 1 : 0);
