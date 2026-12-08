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
      h('button', { class: 'btn stack', onclick: openCarnet }, '📖 Carnet', h('small', {}, `${n} mot${n > 1 ? 's' : ''} appris`))),
  );
}
renderPort();

// ---------- Îles ----------
function openIsland(id) {
  if (!missionEl.hidden) return;
  if (id === 'port') { map.sailTo('port'); if (!sheet.hidden) back(); return; }
  map.sailTo(id, () => showSheet(byId[id]));
}

function showSheet(I) {
  const done = (mid) => store.get().missions[mid]?.done || 0;
  sheet.replaceChildren(
    h('div', { class: 'sheet-head' },
      h('div', {}, h('h2', {}, I.label), h('p', { class: 'muted' }, `${I.nick} · étape ${I.order} conseillée sur 4`)),
      h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    h('p', { class: 'blurb' }, I.blurb),
    h('ol', { class: 'zones' }, I.zones.map((name, i) => {
      const ms = MISSIONS.filter((m) => m.island === I.id && m.zone === i);
      return h('li', { class: 'zone' + (ms.length ? '' : ' soon') },
        h('div', { class: 'zone-name' }, h('span', { class: 'zone-n' }, `Zone ${i + 1}`), name),
        ms.length
          ? ms.map((m) => h('div', { class: 'mission-row' },
            h('div', {}, h('b', {}, m.title), h('small', { class: 'muted' }, `≈ ${m.minutes} min` + (done(m.id) ? ` · réussie ×${done(m.id)}` : ''))),
            h('button', { class: 'btn primary', onclick: () => startMission(m, false) }, done(m.id) ? 'Rejouer' : 'Jouer')))
          : h('small', { class: 'muted' }, '🛠️ En construction'));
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
    onExit: back,
    replay: () => run(),
    complete: () => { store.markMission(def.id); return store.addWords(def.words).map((w) => WORDS[w].t); },
  };
  const run = () => { missionEl.scrollTop = 0; def.start(missionEl, ctx); };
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

// ---------- Hors ligne ----------
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search.includes('sw'))) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Raccourci de test : #m=<id> ouvre directement une mission (#f=<id> en mode flemme).
const direct = location.hash.match(/^#([mf])=(.+)$/);
if (direct) { const m = MISSIONS.find((x) => x.id === direct[2]); history.replaceState(null, '', location.pathname + location.search); if (m) startMission(m, direct[1] === 'f'); }
