import { vueJournee, ticketFait, lireJournee } from './journee.js';
import { scoreExpert } from './expert.js';
import { MODES as MODES_3D, mode3d, poserMode3d } from './reglage3d.js';
import { ISLANDS, MIST, WORDS } from './data.js';
import { createMap } from './map3d.js';
import { MISSIONS } from './missions/index.js';
import * as store from './store.js';
import * as filet from './filet.js';
import * as synchro from './synchro.js';
import { h, modal, pick } from './ui.js';
import { PAL_DECORS } from './decors.js';

const $ = (s) => document.querySelector(s);
const portCard = $('#port-card'), sheet = $('#sheet'), missionEl = $('#mission'), ileEl = $('#ile');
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

const map = createMap($('#map'), $('#labels'), { islands: ISLANDS, mist: MIST, onPick: openIsland });

// La prochaine mission conseillée : la suite de la dernière île jouée, puis les îles dans l'ordre.
const reussie = (m) => !!store.get().missions[m.id];
function prochaine() {
  const suite = [...ISLANDS].filter((I) => I.zones).sort((a, b) => a.order - b.order).map((I) => ({ I, ms: I.zones.flatMap((_, z) => zoneMissions(I.id, z)) }));
  const faites = store.get().missions;
  const der = store.get().derniere || Object.keys(faites).sort((a, b) => faites[b].last - faites[a].last)[0];
  const ici = suite.find((x) => x.ms.some((m) => m.id === der));
  if (ici) {
    const k = ici.ms.findIndex((m) => m.id === der);
    const m = ici.ms.slice(k + 1).find((x) => !reussie(x)) || ici.ms.find((x) => !reussie(x));
    if (m) return m;
  }
  return suite.flatMap((x) => x.ms).find((x) => !reussie(x)) || null;
}
const parId = (id) => MISSIONS.find((m) => m.id === id);
const revisions = () => store.aRevoir().map(parId).filter(Boolean);

// Missions réussies par île, pour les noms et les drapeaux de la carte
function avancement(id) { const ms = MISSIONS.filter((m) => m.island === id); return ms.length ? { n: ms.filter(reussie).length, t: ms.length } : null; }
let ileDuBouton = 'port'; // l'île du bouton « Continuer » (le Port la toute première fois)
function renderPort() {
  map.rafraichir(avancement);
  const n = store.get().carnet.length;
  const ec = store.dernierEnCours(), reprise = ec && parId(ec.id);
  const m = reprise || prochaine();
  const debut = !Object.keys(store.get().missions).length && !reprise;
  ileDuBouton = m && !debut ? m.island : 'port';
  const rev = revisions();
  const ou = m && `${byId[m.island].label} · ${zoneLabel(byId[m.island], m.zone)}`;
  const fait = reprise ? ec.etat.done?.filter(Boolean).length : 0;
  portCard.replaceChildren(...[
    m ? h('button', { class: 'btn primary continuer', onclick: () => startMission(m, reprise ? ec.flemme : false) },
      h('span', { class: 'cont-txt' }, h('small', {}, reprise ? `Reprendre · ${fait ? `étape ${Math.min(fait + 1, ec.etat.done.length)} sur ${ec.etat.done.length}` : ou}` : `${debut ? 'Commencer' : 'Continuer'} · ${ou}`), h('b', {}, (m.boss ? '👑 ' : '') + m.title)),
      h('span', { class: 'cont-ico', 'aria-hidden': 'true' }, '▶')) : null,
    rev.length ? h('button', { class: 'btn revoir', onclick: () => startMission(rev[0], true) }, `🔁 À revoir : ${rev.length} mission${rev.length > 1 ? 's' : ''} de 2 min`) : null,
    h('div', { class: 'row' },
      h('button', { class: 'btn stack', onclick: startFlemme }, h('i', {}, '😴'), 'Flemme', h('small', {}, '2 min')),
      h('button', { class: 'btn stack', onclick: showJournee }, h('i', {}, '☎️'), 'Journée', h('small', {}, '5 tickets')),
      h('button', { class: 'btn stack', onclick: showBilan }, h('i', {}, '📊'), 'Bilan', h('small', {}, `${MISSIONS.filter(reussie).length}/${MISSIONS.length}`)),
      h('button', { class: 'btn stack', onclick: openCarnet }, h('i', {}, '📖'), 'Carnet', h('small', {}, `${n} mot${n > 1 ? 's' : ''}`)),
      h('button', { class: 'btn stack settings-btn', onclick: openSettings, 'aria-label': 'Réglages' }, h('i', {}, '⚙️'), h('span', { class: 'large' }, 'Réglages'), h('small', {}, ['cle', 'droits', 'note'].includes(synchro.etat().pb) ? '⚠️ Synchro' : 'et synchro'))),
  ].filter(Boolean));
}

// ---------- Îles ----------
function openIsland(id) {
  if (!missionEl.hidden) return;
  if (id === 'port' && !sheet.hidden) { map.sailTo('port'); back(); return; }
  // Toucher une île ouvre tout de suite ses missions ; la visite en 3D, plus longue à charger, se demande dans la fiche.
  if (byId[id].zones) { showSheet(byId[id]); map.sailTo(id); return; }
  const aller = () => map.sailTo(id, () => ouvrirIle(id));
  if (sheet.hidden) aller(); else { addEventListener('popstate', aller, { once: true }); back(); }
}

// L'île en 3D, en plein écran. La carte est arrêtée pendant ce temps : une seule scène active à la fois.
let ile = null, demande = 0; // ile = { id, vue } quand une île est ouverte
async function ouvrirIle(id) {
  if (ile || !missionEl.hidden || !sheet.hidden) return;
  if (mode3d() === 'coupee') { if (byId[id].zones) showSheet(byId[id]); return; }
  const I = byId[id], n = ++demande, carte = h('section', { class: 'card port-card ile-carte', 'aria-live': 'polite' });
  ile = { id, vue: null, carte }; dessinerCarteIle();
  map.setActive(false); ileEl.hidden = false; document.body.classList.add('in-ile');
  pushLayer(fermerIle);
  try {
    const { ouvrir } = await import('./iles/vue.js');
    if (n !== demande) return;
    const vue = await ouvrir(ileEl, id, { titre: I.court || I.label, zones: etatZones(I), carte, retour: retourCarte, onPick: () => { if (I.zones && sheet.hidden) showSheet(I); }, fond: () => (sheet.hidden || innerWidth >= 900 ? carte.offsetHeight + 16 : sheet.offsetHeight) });
    if (n !== demande) { vue.fermer(); return; }
    ile.vue = vue; if (!missionEl.hidden) vue.pause(true);
  } catch (e) { // pas de 3D sur cet appareil : la fiche s'ouvre sur la carte, comme avant
    console.warn('île 3D', e); if (n !== demande) return;
    if (I.zones) addEventListener('popstate', () => showSheet(I), { once: true });
    back();
  }
}
function fermerIle() { demande++; const v = ile?.vue; ile = null; v?.fermer(); ileEl.replaceChildren(); ileEl.hidden = true; document.body.classList.remove('in-ile'); map.setActive(true); renderPort(); }
function retourCarte() { if (!sheet.hidden) addEventListener('popstate', back, { once: true }); back(); }
const etatZones = (I) => (I.zones || []).map((_, z) => { const ms = zoneMissions(I.id, z); return ms.length > 0 && ms.every(reussie); });
function dessinerCarteIle() {
  const I = byId[ile.id], a = avancement(I.id), ec = store.dernierEnCours(), ecm = ec && parId(ec.id);
  const reprise = ecm && (!I.zones || ecm.island === I.id) ? ecm : null;
  const m = reprise || (I.zones ? I.zones.flatMap((_, z) => zoneMissions(I.id, z)).find((x) => !reussie(x)) : prochaine());
  ile.carte.replaceChildren(...[
    m ? h('button', { class: 'btn primary continuer', onclick: () => startMission(m, reprise ? ec.flemme : false) },
      h('span', { class: 'cont-txt' }, h('small', {}, `${reprise ? 'Reprendre' : a?.n ? 'Continuer' : 'Commencer'} · ${I.zones ? '' : `${byId[m.island].label} · `}${zoneLabel(byId[m.island], m.zone)}`), h('b', {}, (m.boss ? '👑 ' : '') + m.title)),
      h('span', { class: 'cont-ico', 'aria-hidden': 'true' }, '▶')) : null,
    I.zones ? h('button', { class: 'btn toutes', onclick: () => { if (sheet.hidden) showSheet(I); } }, '📋 Voir toutes les missions', h('small', {}, a.n >= a.t ? `👑 ${a.n}/${a.t}` : `${a.n}/${a.t}`)) : null,
  ].filter(Boolean));
}

// Les missions d'une zone, dans l'ordre (n), le boss à la fin.
const zoneMissions = (island, z) => MISSIONS.filter((m) => m.island === island && m.zone === z)
  .map((m, k) => [m, k]).sort((a, b) => (a[0].boss - b[0].boss) || ((a[0].n ?? 50 + a[1]) - (b[0].n ?? 50 + b[1]))).map(([m]) => m);
export const zoneLabel = (I, z) => `Zone ${I.zero ? z : z + 1}`;
const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}` : `${Math.round(min)} min`);
const openZones = {};
renderPort();
map.ouvrirSur(ileDuBouton);

// La fiche s'ouvre en bas ; la carte remonte l'île au-dessus.
let listeDe = null, revenir = null; // l'île dont la liste des missions est ouverte ; la mission lancée depuis cette liste
let cote = false; // sur PC : la fiche s'ouvre à gauche si l'île est à droite
function ouvrirFiche() {
  listeDe = null;
  sheet.scrollTop = 0;
  sheet.classList.toggle('gauche', cote); cote = false;
  if (sheet.hidden) { sheet.hidden = false; pushLayer(() => { sheet.hidden = true; map.panneau(0); ile?.vue?.cadrer(); }); }
  map.panneau(sheet.offsetHeight); ile?.vue?.cadrer();
}

// ---------- Trouver une mission : par un mot, ou parmi les dernières ouvertes ----------
const simple = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
let index = null;
const indexer = () => index ||= MISSIONS.map((m) => {
  const I = byId[m.island], texte = [m.ticket, m.kid, m.compare, m.lesson, m.flemme, m.notes, m.recherche].map((f) => String(f || '')).join(' ');
  return { m, titre: simple(m.title), lieu: simple(`${I.label} ${I.zones[m.zone] || ''}`), mots: simple((m.words || []).map((w) => WORDS[w]?.t || '').join(' ')), texte: simple(texte) };
});
function trouver(q) {
  const mots = simple(q).split(/\s+/).filter((x) => x.length > 1); if (!mots.length) return [];
  return indexer().map((x) => { let n = 0; for (const w of mots) { const p = x.titre.includes(w) ? 10 : x.mots.includes(w) ? 6 : x.lieu.includes(w) ? 4 : x.texte.includes(w) ? 1 : 0; if (!p) return null; n += p; } return { m: x.m, n }; }).filter(Boolean).sort((a, b) => b.n - a.n).slice(0, 40).map((x) => x.m);
}
function recentes() {
  const s = store.get(), t = {};
  for (const [id, m] of Object.entries(s.missions)) t[id] = m.last || 0;
  for (const [k, e] of Object.entries(s.enCours || {})) { const id = k.replace(/~flemme$/, ''); t[id] = Math.max(t[id] || 0, e.t || 0); }
  return Object.entries(t).sort((a, b) => b[1] - a[1]).map(([id, q]) => ({ m: parId(id), t: q })).filter((x) => x.m && x.t).slice(0, 12);
}
const quand = (t) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86400000), h2 = new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d <= 0 ? `aujourd’hui, ${h2}` : d === 1 ? `hier, ${h2}` : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
function showRecherche() {
  if (!missionEl.hidden) return;
  const ligne = (m, info) => { const enCours = store.lireEnCours(m.id, false), I = byId[m.island];
    return h('div', { class: 'mission-row' + (m.boss ? ' boss' : '') }, h('div', {}, h('b', {}, (m.boss ? '👑 ' : '') + m.title), h('small', { class: 'muted' }, `${I.label} · ${zoneLabel(I, m.zone)} · ${I.zones[m.zone]}`), info || reussie(m) || enCours ? h('small', { class: 'muted' }, [info, enCours ? '⏳ en cours' : reussie(m) ? '✓ réussie' : ''].filter(Boolean).join(' · ')) : null),
      h('button', { class: 'btn' + (reussie(m) && !enCours ? '' : ' primary'), onclick: () => startMission(m, false) }, enCours ? 'Reprendre' : reussie(m) ? 'Rejouer' : 'Jouer')); };
  const zone = h('div'), champ = h('input', { class: 'cherche', type: 'search', placeholder: 'Ex. voice vlan, imprimante, mot de passe…', 'aria-label': 'Trouver une mission' });
  const lister = () => { const q = champ.value.trim(), rec = recentes();
    if (q.length < 2) { zone.replaceChildren(...(rec.length ? [h('h3', {}, 'Tes dernières missions'), ...rec.map((x) => ligne(x.m, quand(x.t)))] : [h('p', { class: 'muted' }, 'Écris un mot : le nom d’un logiciel, une panne, un appareil…')])); return; }
    const r = trouver(q); zone.replaceChildren(h('h3', {}, r.length ? `${r.length === 40 ? 'Les 40 premières' : r.length} mission${r.length > 1 ? 's' : ''}` : 'Rien trouvé'), ...(r.length ? r.map((m) => ligne(m)) : [h('p', { class: 'muted' }, 'Essaie un seul mot, plus court.')])); };
  champ.addEventListener('input', lister); lister();
  sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('div', {}, h('h2', {}, 'Trouver une mission')), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')), champ, zone);
  sheet.style.setProperty('--ile', '#1f6f94'); ouvrirFiche(); if (matchMedia('(pointer: fine)').matches) champ.focus();
}
$('#chercher').onclick = showRecherche;

// Le bilan : les chiffres, un conseil, et où en sont les îles commencées.
function showBilan() {
  if (!missionEl.hidden) return;
  const s = store.get().missions, faites = MISSIONS.filter(reussie), n = faites.length, semaine = faites.filter((m) => Date.now() - s[m.id].last < 7 * 86400000).length;
  const iles = ISLANDS.filter((I) => I.zones).map((I) => ({ I, ...avancement(I.id) })), finies = iles.filter((x) => x.n >= x.t).length;
  const enRoute = iles.filter((x) => x.n && x.n < x.t).sort((a, b) => b.n / b.t - a.n / a.t), m = prochaine(), rev = revisions();
  const boss = faites.filter((x) => x.boss).length, chiffre = (v, t) => h('div', { class: 'chiffre' }, h('b', {}, v), h('small', {}, t));
  const dit = !n ? 'Commence par l’île Réseau : le reste s’appuie dessus.'
    : rev.length ? `Conseil du jour : d’abord ${rev.length > 1 ? 'les révisions' : 'la révision'}, puis la suite de « ${byId[m?.island]?.label || 'ton parcours'} ».`
      : semaine ? `${semaine} mission${semaine > 1 ? 's' : ''} ces 7 derniers jours. Continue à ton rythme.` : 'On reprend quand tu veux. Une seule mission suffit pour aujourd’hui.';
  sheet.replaceChildren(...[
    h('div', { class: 'sheet-head' }, h('div', {}, h('h2', {}, 'Ton bilan')), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    h('p', { class: 'blurb' }, dit),
    h('div', { class: 'chiffres' }, chiffre(`${n}`, `mission${n > 1 ? 's' : ''} sur ${MISSIONS.length}`), chiffre(boss, 'boss battus'), chiffre(finies, `île${finies > 1 ? 's' : ''} terminée${finies > 1 ? 's' : ''}`), chiffre(store.get().carnet.length, 'mots du carnet')),
    m ? h('button', { class: 'btn primary big', onclick: () => startMission(m, false) }, `${n ? 'Continuer' : 'Commencer'} : ${m.title} →`) : null,
    h('button', { class: 'btn revoir', onclick: showJournee }, lireJournee()?.valide ? '☎️ Reprendre ta journée de support' : '☎️ Journée de support : 5 tickets à trier et à résoudre'),
    rev.length ? h('button', { class: 'btn revoir', onclick: () => startMission(rev[0], true) }, `🔁 À revoir : ${rev.length} mission${rev.length > 1 ? 's' : ''} de 2 min`) : null,
    enRoute.length ? h('h3', {}, 'Tes îles en cours') : null,
    ...enRoute.map((x) => h('button', { class: 'ile-ligne', onclick: () => { sheet.scrollTop = 0; showSheet(x.I); map.sailTo(x.I.id); } }, h('b', {}, x.I.label), h('div', { class: 'bar' }, h('i', { style: `width:${(x.n / x.t) * 100}%` })), h('small', {}, `${x.n}/${x.t}`))),
  ].filter(Boolean));
  sheet.style.setProperty('--ile', '#1fa37e'); ouvrirFiche();
}

const COULEURS = { reseau: '#2b7bd4', windows: '#2f6fb5', telephonie: '#c8463a', imprimantes: '#a34a3a', support: '#c8463a' };
function showSheet(I) {
  sheet.style.setProperty('--ile', COULEURS[I.id] || PAL_DECORS[I.id]?.tree[0] || '#1f6f94');
  const done = (mid) => store.get().missions[mid]?.done || 0;
  const all = MISSIONS.filter((m) => m.island === I.id);
  const ok = all.filter((m) => done(m.id));
  const left = all.filter((m) => !done(m.id)).reduce((a, m) => a + m.minutes, 0);
  const firstTodo = I.zones.findIndex((_, i) => zoneMissions(I.id, i).some((m) => !done(m.id)));
  if (openZones[I.id] == null) openZones[I.id] = Math.max(0, firstTodo);
  sheet.replaceChildren(...[
    h('div', { class: 'sheet-head' },
      h('div', {}, h('h2', {}, I.label), h('p', { class: 'muted' }, `${I.nick} · étape ${I.order} conseillée`)),
      h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    all.length ? h('div', { class: 'isl-prog' },
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((ok.length / all.length) * 100)}%` })),
      h('small', { class: 'muted' }, `${ok.length} / ${all.length} missions réussies · encore ≈ ${hm(left)}`)) : null,
    h('div', { class: 'outils-liste' }, ...[h('button', { class: 'btn deplier', type: 'button', onclick: (e) => { const Z = [...sheet.querySelectorAll('details.zone')], ouvrir = Z.some((z) => !z.open); for (const z of Z) z.open = ouvrir; e.currentTarget.textContent = ouvrir ? '▴ Replier les zones' : '▾ Tout afficher'; } }, '▾ Tout afficher'),
      ile || mode3d() === 'coupee' ? null : h('button', { class: 'btn visiter', type: 'button', onclick: () => { addEventListener('popstate', () => ouvrirIle(I.id), { once: true }); back(); } }, '🏝️ Voir en 3D')].filter(Boolean)),
    h('ol', { class: 'zones' }, I.zones.map((name, i) => {
      const ms = zoneMissions(I.id, i);
      const n = ms.filter((m) => done(m.id)).length;
      const boss = ms.find((m) => m.boss);
      const zone = h('details', { class: 'zone' + (ms.length ? '' : ' soon'), open: openZones[I.id] === i, ontoggle: (e) => { if (e.target.open) openZones[I.id] = i; } },
        h('summary', { class: 'zone-name' }, h('span', { class: 'zone-n' }, zoneLabel(I, i)), name,
          ms.length ? h('small', { class: 'zone-count' + (n === ms.length ? ' full' : '') }, boss && done(boss.id) ? `👑 ${n}/${ms.length}` : `${n}/${ms.length}`) : null),
        ms.length
          ? ms.map((m, k) => h('div', { class: 'mission-row' + (m.boss ? ' boss' : '') },
            h('div', {}, h('b', {}, (m.boss ? '👑 ' : `${k + 1}. `) + m.title), h('small', { class: 'muted' }, (m.boss ? 'Boss de la zone · ' : '') + `≈ ${m.minutes} min` + (done(m.id) ? ` · ✓ réussie ×${done(m.id)}` : '') + (scoreExpert(m.id) != null ? ` · 🎓 ${scoreExpert(m.id) ? `Expert, ${scoreExpert(m.id)} aide${scoreExpert(m.id) > 1 ? 's' : ''}` : 'Expert sans aide'}` : ''))),
            h('button', { class: 'btn' + (done(m.id) ? '' : ' primary'), onclick: () => startMission(m, false) }, done(m.id) ? 'Rejouer' : 'Jouer')))
          : h('small', { class: 'muted' }, '🛠️ En construction'));
      return h('li', {}, zone);
    })),
    h('details', { class: 'presentation' }, h('summary', {}, 'Présentation de l’île'), h('p', { class: 'blurb' }, I.blurb)),
  ].filter(Boolean));
  const nom = [...document.querySelectorAll('.isl')].find((e) => e.querySelector('b')?.textContent === (I.court || I.label))?.getBoundingClientRect();
  cote = !ile && !!nom && nom.left + nom.width / 2 > innerWidth / 2;
  ouvrirFiche(); listeDe = I.id;
}

// ---------- Missions ----------
let journee = false; // la mission ouverte vient de la journée de support
function showJournee() {
  if (!missionEl.hidden) return;
  const zone = h('div', { class: 'jr' });
  sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('div', {}, h('h2', {}, 'Journée de support')), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')), zone);
  vueJournee(zone, { parId, enCours: (id) => !!store.lireEnCours(id, false), jouer: (m, graine) => { journee = true; startMission(m, false, graine); } });
  sheet.style.setProperty('--ile', '#c8463a'); ouvrirFiche();
}
function startMission(def, flemme, graine) {
  revenir = !sheet.hidden && listeDe === def.island ? def : null;
  if (!sheet.hidden) { sheet.hidden = true; map.panneau(0); swapLayer(closeMission); } else pushLayer(closeMission);
  document.body.classList.add('in-mission');
  map.setActive(false);
  // La vue de l'île, en fond de mission ; puis la scène 3D s'arrête.
  const fondVue = ile?.vue?.photo();
  if (fondVue) document.documentElement.style.setProperty('--vue', `url(${fondVue})`); else document.documentElement.style.removeProperty('--vue');
  ile?.vue?.pause(true);
  missionEl.hidden = false;
  const ctx = {
    flemme, graine,
    islandName: byId[def.island].label,
    zoneLabel: '', next: null, // remplis par run()
    onExit: back,
    avance: () => ({ ile: byId[def.island].label, ...avancement(def.island) }),
    replay: () => run(),
    // En mode flemme : la révision suivante, s'il en reste aujourd'hui.
    suivante: () => { const m = flemme && revisions().find((x) => x.id !== def.id); return m ? { title: m.title, go: () => { def = m; run(); } } : null; },
    complete: ({ dur, aides } = {}) => { if (journee) ticketFait(def.id, aides); ctx.graine = undefined; store.markMission(def.id, { dur, flemme }); const neufs = store.addWords(def.words).map((w) => WORDS[w].t); synchro.synchroniser(); return neufs; },
  };
  const run = () => {
    if (revenir) revenir = def;
    const I2 = byId[def.island], l2 = zoneMissions(def.island, def.zone), k2 = l2.indexOf(def);
    const nd = flemme ? null : l2[k2 + 1] || zoneMissions(def.island, def.zone + 1)[0] || null;
    ctx.zoneLabel = zoneLabel(I2, def.zone);
    ctx.islandName = I2.label;
    ctx.next = journee ? { retour: '☎️ Retour à la journée →', go: back } : nd ? { title: nd.title, boss: nd.boss, go: () => { def = nd; run(); } } : null;
    missionEl.scrollTop = 0; def.start(missionEl, ctx);
  };
  run();
}
function closeMission() {
  missionEl.hidden = true;
  missionEl.replaceChildren();
  document.body.classList.remove('in-mission');
  if (ile) { dessinerCarteIle(); ile.vue?.zones(etatZones(byId[ile.id])); ile.vue?.pause(false); } else map.setActive(true);
  renderPort();
  if (journee) { journee = false; setTimeout(showJournee, 60); }
  else if (revenir) { const d = revenir; revenir = null; setTimeout(() => { if (sheet.hidden && missionEl.hidden) { openZones[d.island] = d.zone; showSheet(byId[d.island]); const z = sheet.querySelectorAll('details.zone')[d.zone]; if (z) sheet.scrollTop = z.offsetTop - sheet.querySelector('.sheet-head').offsetHeight - 8; } }, 60); } // retour à la liste, dans la même zone
}

// Mode flemme : d'abord ce qui est à revoir, sinon une mission déjà réussie, sinon la prochaine du parcours.
// Jamais une mission au hasard dans une île pas encore vue.
function startFlemme() {
  const rev = revisions(), known = MISSIONS.filter((m) => m.flemme && reussie(m));
  startMission(rev[0] || (known.length ? pick(known) : prochaine()), true);
}

// ---------- Carnet ----------
function openCarnet() {
  const ids = store.get().carnet.filter((id) => WORDS[id]); // un autre appareil plus à jour peut connaître d'autres mots
  const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), liste = h('dl', { class: 'carnet' });
  const lister = (q) => { const l = ids.filter((id) => simple(WORDS[id].t + ' ' + WORDS[id].d).includes(simple(q.trim()))); liste.replaceChildren(...(l.length ? l.flatMap((id) => [h('dt', {}, WORDS[id].t), h('dd', {}, WORDS[id].d)]) : [h('p', { class: 'muted' }, 'Aucun mot trouvé.')])); };
  lister('');
  const close = modal([
    h('div', { class: 'sheet-head' }, h('h2', {}, '📖 Ton carnet'), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    ids.length
      ? [ids.length > 8 ? h('input', { class: 'cherche', type: 'search', placeholder: '🔍 Chercher un mot…', 'aria-label': 'Chercher un mot', oninput: (e) => lister(e.target.value) }) : null, liste]
      : h('p', { class: 'muted' }, 'Ton carnet se remplira au fil des missions.'),
  ], { onDismiss: back });
  pushLayer(close);
}

// ---------- Réglages ----------
function openSettings() {
  let done, words;
  const compter = () => { done = Object.keys(store.get().missions).length; words = store.get().carnet.length; };
  compter();
  const body = h('div', {});
  const ask = () => body.replaceChildren(
    h('p', {}, h('b', {}, 'Tout effacer ?'), ` Les ${done} mission${done > 1 ? 's' : ''} jouée${done > 1 ? 's' : ''} et les ${words} mot${words > 1 ? 's' : ''} du carnet disparaissent. On ne peut pas revenir en arrière.${synchro.reliee() ? ' Cet appareil sera aussi déconnecté de la synchro. La copie en ligne et ton autre appareil ne changent pas.' : ''}`),
    h('div', { class: 'row' },
      h('button', { class: 'btn danger', onclick: async () => { synchro.deconnecter(); await filet.oublier(); store.reset(); location.replace(location.pathname + location.search); } }, '🗑️ Oui, tout effacer'),
      h('button', { class: 'btn', onclick: show }, 'Non, garder')));
  const msg = h('p', { class: 'muted', role: 'status' }), secours = h('p', { class: 'muted' });
  filet.etat().then((t) => { if (t) secours.textContent = `🛟 Copie de secours automatique : ${new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`; });
  const telecharger = () => {
    const d = new Date(), jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const url = URL.createObjectURL(new Blob([store.exporter()], { type: 'application/json' }));
    const a = h('a', { href: url, download: `archipel-asr-${jour}.json` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    show(); msg.textContent = '✅ Fichier enregistré dans tes téléchargements. Garde une copie ailleurs (Drive, mail…).';
  };
  const fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const n = store.importer(await f.text(), { missions: new Set(MISSIONS.map((m) => m.id)), mots: new Set(Object.keys(WORDS)) });
      renderPort(); show(); msg.textContent = `✅ Sauvegarde récupérée : ${n} mission${n > 1 ? 's' : ''} en plus. Rien n’a été effacé.`;
    } catch { msg.textContent = '⚠️ Ce fichier n’est pas une sauvegarde de l’appli. Choisis un fichier « archipel-asr ».'; }
    e.target.value = '';
  } });
  // Synchro entre appareils
  const zoneSync = h('div', { class: 'synchro' });
  const quand = (t) => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const dessinerSync = (info = '') => {
    const e = synchro.etat(), dit = h('p', { class: 'muted', role: 'status' }, info || (e.pb ? `⚠️ ${synchro.texte(e.pb)}` : ''));
    const formulaire = () => {
      const champ = h('input', { class: 'cle', type: 'password', placeholder: 'ghp_…', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Clé GitHub' });
      const ok = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        ok.disabled = true; dit.textContent = '⏳ Connexion à GitHub…';
        try { const n = await synchro.relier(champ.value); show(); dessinerSync(`✅ C’est relié. ${n > 0 ? `${n} mission${n > 1 ? 's' : ''} récupérée${n > 1 ? 's' : ''} de l’autre appareil.` : 'Fais la même chose sur ton autre appareil.'}`); renderPort(); }
        catch (x) { ok.disabled = false; dit.textContent = `⚠️ ${synchro.texte(x.pb)}`; }
      } }, '🔗 Relier cet appareil');
      return [h('ol', { class: 'pas' },
        h('li', {}, 'Ouvre GitHub avec le bouton. La case « gist » est déjà cochée : ne coche rien d’autre.'),
        h('li', {}, 'À « Expiration », choisis « No expiration ». En bas, touche « Generate token ».'),
        h('li', {}, 'Copie la clé qui commence par « ghp_ », et colle-la ici.')),
      h('a', { class: 'btn', href: synchro.PAGE_CLE, target: '_blank', rel: 'noopener' }, '🔑 Créer ma clé sur GitHub'), champ, ok];
    };
    if (!e.reliee) zoneSync.replaceChildren(h('p', { class: 'muted' }, 'Joue sur ton téléphone et continue sur ton PC. À faire une fois sur chaque appareil, avec une clé pour chacun.'), ...formulaire(), dit);
    else zoneSync.replaceChildren(h('p', { class: 'muted' }, `🔗 Appareil relié. ${e.date ? `Dernière synchro : ${quand(e.date)}.` : ''}`), ...(['cle', 'droits'].includes(e.pb) ? formulaire() : []), h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: async () => { dit.textContent = '⏳ Synchro…'; const b = await synchro.synchroniser(); show(); if (b) dessinerSync('✅ C’est à jour.'); } }, '🔄 Synchroniser'),
      h('button', { class: 'btn', type: 'button', onclick: () => { synchro.deconnecter(); show(); renderPort(); } }, 'Déconnecter')), dit);
  };
  const show = () => { compter(); dessinerSync(); msg.textContent = ''; body.replaceChildren(
    h('h3', {}, 'Ma progression'),
    h('p', { class: 'muted' }, `${done} mission${done > 1 ? 's' : ''} jouée${done > 1 ? 's' : ''} · ${words} mot${words > 1 ? 's' : ''} dans le carnet. ${synchro.reliee() ? 'Gardé sur cet appareil et sur ton compte GitHub.' : 'Tout est gardé sur cet appareil seulement.'}`),
    h('h3', {}, 'Téléphone et PC'), zoneSync,
    h('h3', {}, 'Sauvegarde'),
    h('p', { class: 'muted' }, 'Pour changer de téléphone sans rien perdre : enregistre un fichier, puis récupère-le sur l’autre. ' + (store.get().sauvegarde ? `Dernière sauvegarde : ${new Date(store.get().sauvegarde).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` : 'Pas encore de sauvegarde.')),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', onclick: telecharger }, '💾 Enregistrer'),
      h('button', { class: 'btn', onclick: () => fichier.click() }, '📂 Récupérer')),
    fichier, msg, secours,
    h('h3', {}, 'Îles en 3D'),
    h('div', { class: 'choix3d', role: 'group', 'aria-label': 'Qualité des îles en 3D' }, ...MODES_3D.map(([k, t]) => h('button', { class: 'btn' + (mode3d() === k ? ' primary' : ''), type: 'button', 'aria-pressed': String(mode3d() === k), onclick: () => { poserMode3d(k); show(); body.querySelector('.choix3d')?.scrollIntoView({ block: 'center' }); } }, t))),
    h('p', { class: 'muted' }, MODES_3D.find(([k]) => k === mode3d())?.[2] || ''),
    h('h3', {}, 'Repartir de zéro'),
    h('button', { class: 'btn', onclick: ask }, '🔄 Remettre ma progression à zéro'),
    h('p', { class: 'muted credits' }, 'Îles en 3D : photos et objets de Poly Haven (domaine public, CC0), moteur three.js (licence MIT), ombres n8ao (CC0).')); };
  show();
  const close = modal([
    h('div', { class: 'sheet-head' }, h('h2', {}, '⚙️ Réglages'), h('button', { class: 'btn ghost icon', 'aria-label': 'Fermer', onclick: back }, '✕')),
    body,
  ], { onDismiss: back });
  pushLayer(close);
}

// ---------- Filet de sécurité ----------
filet.demarrer((n) => {
  if (!missionEl.children.length || missionEl.hidden) renderPort();
  if (n > 0) { const m = h('div', { class: 'filet', role: 'status' }, `🛟 Ta progression était effacée : ${n} mission${n > 1 ? 's' : ''} retrouvée${n > 1 ? 's' : ''}.`); document.body.append(m); setTimeout(() => m.remove(), 8000); }
});

// ---------- Synchro téléphone et PC ----------
synchro.demarrer(({ recu }) => {
  if (missionEl.hidden) renderPort();
  if (recu > 0 && missionEl.hidden) { const m = h('div', { class: 'filet', role: 'status' }, `🔄 ${recu} mission${recu > 1 ? 's' : ''} faite${recu > 1 ? 's' : ''} sur ton autre appareil.`); document.body.append(m); setTimeout(() => m.remove(), 5000); }
});

// ---------- Hors ligne ----------
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search.includes('sw'))) {
  // Nouvelle version prête : on recharge tout de suite si on est sur la carte, sinon elle sera là à la prochaine ouverture.
  const ancien = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (ancien && missionEl.hidden && sheet.hidden && !ile && !document.querySelector('.modal')) location.reload(); });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}

// Raccourci de test : #m=<id> ouvre directement une mission (#f=<id> en mode flemme).
const direct = location.hash.match(/^#([mf])=(.+)$/);
if (direct) { const m = MISSIONS.find((x) => x.id === direct[2]); history.replaceState(null, '', location.pathname + location.search); if (m) startMission(m, direct[1] === 'f'); }
// Et #i=<id> ouvre directement une île.
const directIle = location.hash.match(/^#i=(\w+)$/);
if (directIle && byId[directIle[1]]) { history.replaceState(null, '', location.pathname + location.search); ouvrirIle(directIle[1]); }
