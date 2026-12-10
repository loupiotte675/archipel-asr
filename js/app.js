import { ISLANDS, MIST, WORDS } from './data.js';
import { createMap } from './map3d.js';
import { MISSIONS } from './missions/index.js';
import * as store from './store.js';
import { h, modal, pick } from './ui.js';

const $ = (s) => document.querySelector(s);
const portCard = $('#port-card'), sheet = $('#sheet'), missionEl = $('#mission');
const byId = Object.fromEntries(ISLANDS.map((I) => [I.id, I]));

// Bouton « retour » d'Android : chaque couche ouverte (fiche d'île, mission, carnet) se ferme avec lui.
const layers = [];
function pushLayer(close) { layers.push(close); history.pushState({ layer: layers.length }, ''); }
function swapLayer(close) { if (!layers.length) pushLayer(close); else layers[layers.length - 1] = close; }
const back = () => { if (layers.length) history.back(); };
addEventListener('popstate', () => { const close = layers.pop(); close?.(); });

// ---------- Accueil sans culpabilité ----------
const prev = store.visit();
const days = prev ? (Date.now() - prev) / 86400000 : 0;
const greeting = !prev
  ? "Bienvenue au Port. Touche une île pour l'explorer. Conseil : commence par Réseau."
  : days >= 2
    ? 'Le feu est toujours allumé 🔥 Content de te revoir. On reprend tranquillement ?'
    : 'Re-bonjour ! Choisis une île, ou lance le mode flemme.';

const map = createMap($('#map'), $('#labels'), { islands: ISLANDS, mist: MIST, onPick: openIsland });

function renderPort() {
  const n = store.get().carnet.length;
  portCard.replaceChildren(
    h('p', { class: 'greet' }, greeting),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary stack', onclick: startFlemme }, '😴 Mode flemme', h('small', {}, 'une mission de 2 min')),
      h('button', { class: 'btn stack', onclick: openCarnet }, '📖 Carnet', h('small', {}, `${n} mot${n > 1 ? 's' : ''} appris`)),
      h('button', { class: 'btn stack settings-btn', onclick: openSettings, 'aria-label': 'Réglages' }, '⚙️', h('small', {}, 'Réglages'))),
  );
}
renderPort();

// ---------- Îles ----------
function openIsland(id) {
  if (!missionEl.hidden) return;
  if (id === 'port') { map.sailTo('port'); if (!sheet.hidden) back(); return; }
  map.sailTo(id, () => showSheet(byId[id]));
}

// Les missions d'une zone, dans l'ordre (n), le boss à la fin.
const zoneMissions = (island, z) => MISSIONS.filter((m) => m.island === island && m.zone === z)
  .map((m, k) => [m, k]).sort((a, b) => (a[0].boss - b[0].boss) || ((a[0].n ?? 50 + a[1]) - (b[0].n ?? 50 + b[1]))).map(([m]) => m);
export const zoneLabel = (I, z) => `Zone ${I.zero ? z : z + 1}`;
const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}` : `${Math.round(min)} min`);
const openZones = {};

function showSheet(I) {
  const done = (mid) => store.get().missions[mid]?.done || 0;
  const all = MISSIONS.filter((m) => m.island === I.id);
  const ok = all.filter((m) => done(m.id));
  const left = all.filter((m) => !done(m.id)).reduce((a, m) => a + m.minutes, 0);
  const firstTodo = I.zones.findIndex((_, i) => zoneMissions(I.id, i).some((m) => !done(m.id)));
  if (openZones[I.id] == null) openZones[I.id] = Math.max(0, firstTodo);
  sheet.replaceChildren(
    h('div', { class: 'sheet-head' },
      h('div', {}, h('h2', {}, I.label), h('p', { class: 'muted' }, `${I.nick} · étape ${I.order} conseillée`)),
      h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    h('p', { class: 'blurb' }, I.blurb),
    all.length ? h('div', { class: 'isl-prog' },
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((ok.length / all.length) * 100)}%` })),
      h('small', { class: 'muted' }, `${ok.length} / ${all.length} missions réussies · encore ≈ ${hm(left)}`)) : null,
    h('ol', { class: 'zones' }, I.zones.map((name, i) => {
      const ms = zoneMissions(I.id, i);
      const n = ms.filter((m) => done(m.id)).length;
      const boss = ms.find((m) => m.boss);
      const zone = h('details', { class: 'zone' + (ms.length ? '' : ' soon'), open: openZones[I.id] === i, ontoggle: (e) => { if (e.target.open) openZones[I.id] = i; } },
        h('summary', { class: 'zone-name' }, h('span', { class: 'zone-n' }, zoneLabel(I, i)), name,
          ms.length ? h('small', { class: 'zone-count' + (n === ms.length ? ' full' : '') }, boss && done(boss.id) ? `👑 ${n}/${ms.length}` : `${n}/${ms.length}`) : null),
        ms.length
          ? ms.map((m, k) => h('div', { class: 'mission-row' + (m.boss ? ' boss' : '') },
            h('div', {}, h('b', {}, (m.boss ? '👑 ' : `${k + 1}. `) + m.title), h('small', { class: 'muted' }, (m.boss ? 'Boss de la zone · ' : '') + `≈ ${m.minutes} min` + (done(m.id) ? ` · ✓ réussie ×${done(m.id)}` : ''))),
            h('button', { class: 'btn' + (done(m.id) ? '' : ' primary'), onclick: () => startMission(m, false) }, done(m.id) ? 'Rejouer' : 'Jouer')))
          : h('small', { class: 'muted' }, '🛠️ En construction'));
      return h('li', {}, zone);
    })),
  );
  sheet.scrollTop = 0;
  if (sheet.hidden) { sheet.hidden = false; pushLayer(() => { sheet.hidden = true; }); }
}

// ---------- Missions ----------
function startMission(def, flemme) {
  if (!sheet.hidden) { sheet.hidden = true; swapLayer(closeMission); } else pushLayer(closeMission);
  document.body.classList.add('in-mission');
  map.setActive(false);
  missionEl.hidden = false;
  const ctx = {
    flemme,
    islandName: byId[def.island].label,
    zoneLabel: '', next: null, // remplis par run()
    onExit: back,
    replay: () => run(),
    complete: () => { store.markMission(def.id); return store.addWords(def.words).map((w) => WORDS[w].t); },
  };
  const run = () => {
    const I2 = byId[def.island], l2 = zoneMissions(def.island, def.zone), k2 = l2.indexOf(def);
    const nd = flemme ? null : l2[k2 + 1] || zoneMissions(def.island, def.zone + 1)[0] || null;
    ctx.zoneLabel = zoneLabel(I2, def.zone);
    ctx.next = nd ? { title: nd.title, boss: nd.boss, go: () => { def = nd; run(); } } : null;
    missionEl.scrollTop = 0; def.start(missionEl, ctx);
  };
  run();
}
function closeMission() {
  missionEl.hidden = true;
  missionEl.replaceChildren();
  document.body.classList.remove('in-mission');
  map.setActive(true);
  renderPort();
}

function startFlemme() {
  const ok = MISSIONS.filter((m) => m.flemme);
  const known = ok.filter((m) => store.get().missions[m.id]); // de préférence une révision
  startMission(pick(known.length ? known : ok), true);
}

// ---------- Carnet ----------
function openCarnet() {
  const ids = store.get().carnet;
  const close = modal([
    h('div', { class: 'sheet-head' }, h('h2', {}, '📖 Ton carnet'), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    ids.length
      ? h('dl', { class: 'carnet' }, ids.map((id) => [h('dt', {}, WORDS[id].t), h('dd', {}, WORDS[id].d)]))
      : h('p', { class: 'muted' }, 'Ton carnet se remplira au fil des missions.'),
  ], { onDismiss: back });
  pushLayer(close);
}

// ---------- Réglages ----------
function openSettings() {
  const done = Object.keys(store.get().missions).length, words = store.get().carnet.length;
  const body = h('div', {});
  const ask = () => body.replaceChildren(
    h('p', {}, h('b', {}, 'Tout effacer ?'), ` Les ${done} mission${done > 1 ? 's' : ''} jouée${done > 1 ? 's' : ''} et les ${words} mot${words > 1 ? 's' : ''} du carnet disparaissent. On ne peut pas revenir en arrière.`),
    h('div', { class: 'row' },
      h('button', { class: 'btn danger', onclick: () => { store.reset(); location.replace(location.pathname + location.search); } }, '🗑️ Oui, tout effacer'),
      h('button', { class: 'btn', onclick: show }, 'Non, garder')));
  const show = () => body.replaceChildren(
    h('h3', {}, 'Ma progression'),
    h('p', { class: 'muted' }, `${done} mission${done > 1 ? 's' : ''} jouée${done > 1 ? 's' : ''} · ${words} mot${words > 1 ? 's' : ''} dans le carnet. Tout est gardé sur ce téléphone seulement.`),
    h('button', { class: 'btn', onclick: ask }, '🔄 Remettre ma progression à zéro'));
  show();
  const close = modal([
    h('div', { class: 'sheet-head' }, h('h2', {}, '⚙️ Réglages'), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    body,
  ], { onDismiss: back });
  pushLayer(close);
}

// ---------- Hors ligne ----------
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search.includes('sw'))) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Raccourci de test : #m=<id> ouvre directement une mission (#f=<id> en mode flemme).
const direct = location.hash.match(/^#([mf])=(.+)$/);
if (direct) { const m = MISSIONS.find((x) => x.id === direct[2]); history.replaceState(null, '', location.pathname + location.search); if (m) startMission(m, direct[1] === 'f'); }
