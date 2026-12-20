// Garde l'appli dans le téléphone pour qu'elle marche sans internet.
// Après chaque mise à jour de l'appli, changer le numéro de version ci-dessous.
const CACHE = 'archipel-v16';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/data.js',
  'js/engine.js',
  'js/map3d.js',
  'js/missions/common.js',
  'js/missions/imprimantes-gpo.js',
  'js/missions/imprimantes-ip.js',
  'js/missions/imprimantes-panne.js',
  'js/missions/imprimantes-serveur.js',
  'js/missions/index.js',
  'js/missions/reseau-dns.js',
  'js/missions/reseau-ipconfig.js',
  'js/missions/reseau-ip-fixe.js',
  'js/missions/reseau-panne.js',
  'js/missions/reseau-vlan.js',
  'js/missions/reseau-z0-bases.js',
  'js/missions/reseau-z1-materiel.js',
  'js/missions/reseau-z2-mac.js',
  'js/missions/reseau-z3-ip.js',
  'js/missions/reseau-z4-tests.js',
  'js/missions/reseau-z5-dhcp-dns.js',
  'js/missions/reseau-z6-routage.js',
  'js/missions/reseau-z7-vlan-poe.js',
  'js/missions/reseau-z8-wifi.js',
  'js/missions/support-common.js',
  'js/missions/support-z0-bases.js',
  'js/missions/support-z1-tickets.js',
  'js/missions/support-z2-questions.js',
  'js/missions/support-z3-priorites.js',
  'js/missions/support-z4-distance.js',
  'js/missions/support-z5-poste.js',
  'js/missions/support-z6-escalade.js',
  'js/missions/support-z7-documenter.js',
  'js/missions/support-z8-cloturer.js',
  'js/missions/telephonie-appel.js',
  'js/missions/telephonie-common.js',
  'js/missions/telephonie-groupe.js',
  'js/missions/telephonie-wazo.js',
  'js/missions/telephonie-yealink.js',
  'js/missions/telephonie-z0-bases.js',
  'js/missions/telephonie-z1-reseau.js',
  'js/missions/telephonie-z2-wazo.js',
  'js/missions/telephonie-z3-trunks.js',
  'js/missions/telephonie-z4-yealink.js',
  'js/missions/telephonie-z5-groupes.js',
  'js/missions/telephonie-z6-svi.js',
  'js/missions/telephonie-z7-qualite.js',
  'js/missions/telephonie-z8-3cx.js',
  'js/missions/windows-common.js',
  'js/missions/windows-gpo-lecteur.js',
  'js/missions/windows-nouveau.js',
  'js/missions/windows-ou-groupes.js',
  'js/missions/windows-partage.js',
  'js/missions/windows-verrouille.js',
  'js/missions/windows-z0-bases.js',
  'js/missions/windows-z1-locaux.js',
  'js/missions/windows-z2-domaine.js',
  'js/missions/windows-z3-comptes.js',
  'js/missions/windows-z4-mdp.js',
  'js/missions/windows-z5-groupes.js',
  'js/missions/windows-z6-gpo.js',
  'js/missions/windows-z7-profils.js',
  'js/missions/windows-z8-partages.js',
  'js/schema.js',
  'js/sim/aduc.js',
  'js/sim/browser.js',
  'js/sim/call.js',
  'js/sim/cmd.js',
  'js/sim/exercises.js',
  'js/sim/fileserver.js',
  'js/sim/gpmc.js',
  'js/sim/hardware.js',
  'js/sim/netpc.js',
  'js/sim/ninja.js',
  'js/sim/oui.js',
  'js/sim/phone.js',
  'js/sim/printing.js',
  'js/sim/printlab.js',
  'js/sim/shell.js',
  'js/sim/threecx.js',
  'js/sim/unifi.js',
  'js/sim/wifi.js',
  'js/sim/win.js',
  'js/sim/winadmin.js',
  'js/sim/winpc.js',
  'js/sim/wintools.js',
  'js/store.js',
  'js/ui.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
