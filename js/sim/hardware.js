// Le matériel du réseau, en vrai : sous le bureau (arrière du PC, cordon, prise murale), la baie
// (panneau de brassage + switch) et le testeur de câble. Tout est relié dans « phys » :
//   phys = {
//     desks: [{ id, who, host, wall: 'B12', panel: 12, pcPlug, wallPlug, cord: 'ok'|'broken'|'cat5', wallLink: 'ok'|'broken', net? }],
//     rack:  { n: 12, uplink: 12, cords: [{ p, s }], spare: 3 },
//   }
// linkOf(phys, desk) → { up, speed, swPort }. Évènements : hw-see { what }, hw-plug { desk, end, on }, hw-cord-new { desk, kind },
// hw-test { desk, part, ok, broken }, rack-cord { p, s }, rack-unplug { p }, rack-see { p }.
import { h, shuffle } from '../ui.js';
import { de } from '../missions/common.js';

export function linkOf(phys, d) {
  const cord = phys.rack.cords.find((c) => c.p === d.panel);
  const up = !!(d.pcPlug && d.wallPlug && d.cord !== 'broken' && d.wallLink === 'ok' && cord && cord.s !== phys.rack.uplink);
  return { up, speed: up ? (d.cord === 'cat5' ? 100 : 1000) : 0, swPort: cord?.s || null };
}
// Quel bureau est derrière un port du switch ?
export const deskOnSwitch = (phys, s) => { const c = phys.rack.cords.find((x) => x.s === s); return c ? phys.desks.find((d) => d.panel === c.p) : null; };

const BROKEN_PAIRS = [[3, 6], [1, 2], [4, 5], [7, 8]];

// ---------- Le testeur de câble ----------
function testerEl(result) {
  const leds = (side) => h('div', { class: 'tst-leds' }, [1, 2, 3, 4, 5, 6, 7, 8].map((n) => h('span', { class: 'tst-led', 'data-n': n }, String(n))));
  const a = leds('a'), b = leds('b');
  const line = h('p', { class: 'tst-res' }, 'Test en cours…');
  const el = h('div', { class: 'tst' }, h('div', { class: 'tst-box' }, h('b', {}, 'Testeur'), a), h('span', { class: 'tst-wire' }), h('div', { class: 'tst-box' }, h('b', {}, 'Bouchon'), b), line);
  let n = 0;
  const tick = () => {
    n++;
    for (const box of [a, b]) box.querySelectorAll('.tst-led').forEach((l) => { l.className = 'tst-led' + (+l.dataset.n === n ? (result.broken.includes(n) ? ' off' : ' on') : ''); });
    if (n < 8) setTimeout(tick, 220);
    else {
      for (const box of [a, b]) box.querySelectorAll('.tst-led').forEach((l) => { l.className = 'tst-led ' + (result.broken.includes(+l.dataset.n) ? 'off' : 'on'); });
      line.textContent = result.broken.length ? `✗ Fils ${result.broken.join(' et ')} coupés : ${result.broken.some((x) => x <= 6 && x !== 4 && x !== 5) ? 'ce câble ne marche plus.' : 'le câble ne marchera qu’à 100 Mb/s au lieu de 1 Gb/s.'}` : '✓ Les 8 fils passent : ce câble est bon.';
      line.className = 'tst-res ' + (result.broken.length ? 'bad' : 'ok');
    }
  };
  setTimeout(tick, 250);
  return el;
}

// ---------- Sous le bureau ----------
// opts = { canNewCord, canTestWall, cords: ['cat6', 'cat5', 'rj11'] }
export function deskView({ S, phys, desk, onChange, opts = {} }) {
  const el = h('div', { class: 'hw' });
  let tester = null, box = false;
  function draw() {
    const L = linkOf(phys, desk);
    const led = (on, cls) => h('i', { class: 'hw-led ' + cls + (on ? ' on' : '') });
    const cordCls = 'hw-cord' + (desk.cord === 'broken' ? ' worn' : '') + (desk.cord === 'cat5' ? ' old' : '');
    el.replaceChildren(...[
      opts.screen ? h('div', { class: 'hw-screen ' + (L.up ? 'ok' : 'bad') }, h('b', {}, `🖥️ Écran du PC ${de(desk.who)}`), h('span', {}, L.up ? 'icône réseau : connecté ✓' : 'icône réseau : croix rouge ✗')) : null,
      h('div', { class: 'hw-scene' },
        h('div', { class: 'hw-pc' },
          h('b', {}, `Arrière du PC (${desk.host})`),
          h('div', { class: 'hw-port' + (desk.pcPlug ? ' plugged' : '') }, h('span', { class: 'hw-rj' }), led(L.up, 'g'), led(L.up, 'o blink')),
          h('small', {}, L.up ? (L.speed === 1000 ? 'voyant vert + orange qui clignote' : 'voyant orange seulement (lien lent)') : 'voyants éteints')),
        h('div', { class: cordCls }, h('span', {}, desk.cord === 'cat5' ? 'cordon « CAT5 »' : desk.cord === 'broken' ? 'cordon (vieux, écrasé)' : 'cordon « CAT6 »')),
        h('div', { class: 'hw-wall' + (desk.wallPlug ? ' plugged' : '') },
          h('b', {}, 'Prise murale'),
          h('button', { class: 'hw-label', onclick: () => S.emit('hw-see', { what: 'wall', desk: desk.id, label: desk.wall }) }, `🏷️ ${desk.wall}`),
          h('span', { class: 'hw-rj' }))),
      h('div', { class: 'hw-actions' },
        h('button', { class: 'btn', onclick: () => plug('pc') }, desk.pcPlug ? '🔌 Débrancher côté PC' : '🔌 Brancher le cordon dans le PC'),
        h('button', { class: 'btn', onclick: () => plug('wall') }, desk.wallPlug ? '🔌 Débrancher côté prise murale' : '🔌 Brancher le cordon dans la prise murale'),
        h('button', { class: 'btn', onclick: () => test('cord') }, '🧪 Tester le cordon'),
        opts.canTestWall !== false ? h('button', { class: 'btn', onclick: () => test('wall') }, '🧪 Tester le câble du mur (prise → baie)') : null,
        opts.canNewCord !== false ? h('button', { class: 'btn', onclick: () => { box = !box; draw(); } }, '📦 Prendre un cordon neuf') : null,
        opts.spare && desk.wall !== opts.spare.wall ? h('button', { class: 'btn', onclick: moveWall }, `🔁 Passer sur la prise libre d’à côté (${opts.spare.wall})`) : null),
      box ? h('div', { class: 'hw-box' }, h('p', {}, 'Le carton de cordons. Lequel prends-tu ?'), shuffle(opts.cords || ['cat6', 'cat5', 'rj11']).map((k) => h('button', { class: 'btn', onclick: () => newCord(k) }, { cat6: 'Cordon RJ45 CAT6, 2 m (neuf)', cat5: 'Cordon RJ45 « CAT5 », vieux', rj11: 'Cordon de téléphone RJ11 (petite prise)' }[k]))) : null,
      tester].filter(Boolean));
  }
  function plug(end) {
    if (end === 'pc') desk.pcPlug = !desk.pcPlug; else desk.wallPlug = !desk.wallPlug;
    tester = null; S.emit('hw-plug', { desk: desk.id, end, on: end === 'pc' ? desk.pcPlug : desk.wallPlug }); onChange?.(); draw();
  }
  function moveWall() {
    desk.wall = opts.spare.wall; desk.panel = opts.spare.panel; desk.wallLink = 'ok'; desk.wallPlug = true; tester = null;
    S.emit('hw-move-wall', { desk: desk.id, wall: desk.wall, panel: desk.panel }); onChange?.(); draw();
  }
  function newCord(kind) {
    box = false;
    if (kind === 'rj11') { S.emit('hw-cord-new', { desk: desk.id, kind, ok: false }); S.coach('Cette prise est trop petite : c’est un RJ11 (téléphone). Il faut un RJ45.'); draw(); return; }
    desk.cord = kind === 'cat6' ? 'ok' : 'cat5'; desk.pcPlug = true; desk.wallPlug = true; tester = null;
    S.emit('hw-cord-new', { desk: desk.id, kind, ok: kind === 'cat6' }); onChange?.(); draw();
  }
  function test(part) {
    const broken = part === 'cord' ? (desk.cord === 'broken' ? desk.cordPairs || BROKEN_PAIRS[0] : desk.cord === 'cat5' ? [7, 8] : []) : desk.wallLink === 'broken' ? desk.wallPairs || BROKEN_PAIRS[1] : [];
    tester = h('div', { class: 'hw-test' }, h('b', {}, part === 'cord' ? '🧪 Test du cordon (débranché aux deux bouts)' : `🧪 Test du câble du mur : prise ${desk.wall} → panneau, port ${desk.panel}`), testerEl({ broken }));
    S.emit('hw-test', { desk: desk.id, part, ok: !broken.length, broken }); draw();
  }
  draw();
  return { el, draw };
}

// ---------- La baie : panneau de brassage + switch ----------
export function rackView({ S, phys, onChange, labels = true }) {
  const R = phys.rack, el = h('div', { class: 'hw rack' });
  let sel = null; // port du panneau choisi
  const labelOf = (p) => phys.desks.find((d) => d.panel === p)?.wall || (phys.labels?.[p]) || '';
  function draw() {
    const cordOfP = (p) => R.cords.find((c) => c.p === p), cordOfS = (s) => R.cords.find((c) => c.s === s);
    const swUp = (s) => { if (s === R.uplink) return true; if (!cordOfS(s)) return false; const d = deskOnSwitch(phys, s); return d ? linkOf(phys, d).up : true; };
    el.replaceChildren(
      h('p', { class: 'hw-how' }, sel ? `Port ${sel} du panneau choisi. Touche un port du switch pour y brancher le cordon${cordOfP(sel) ? ', ou retouche le port pour débrancher' : ''}.` : 'Touche un port du panneau de brassage pour le brasser (ou le débrancher).'),
      h('div', { class: 'rk-unit panel' }, h('b', {}, 'Panneau de brassage'),
        h('div', { class: 'rk-ports' }, Array.from({ length: R.n }, (_, i) => i + 1).map((p) => {
          const c = cordOfP(p);
          return h('button', { class: 'rk-port' + (sel === p ? ' sel' : '') + (c ? ' cord' : ''), onclick: () => pickP(p) },
            h('small', {}, p), h('span', { class: 'rk-jack' }), h('em', {}, labels ? labelOf(p) || '—' : ''), c ? h('i', { class: 'rk-to' }, `→ ${c.s}`) : null);
        }))),
      h('div', { class: 'rk-unit sw' }, h('b', {}, 'Switch'),
        h('div', { class: 'rk-ports' }, Array.from({ length: R.n }, (_, i) => i + 1).map((s) => {
          const c = cordOfS(s), up = swUp(s);
          return h('button', { class: 'rk-port' + (c || s === R.uplink ? ' cord' : ''), onclick: () => pickS(s) },
            h('small', {}, s), h('span', { class: 'rk-jack' }), h('i', { class: 'hw-led g' + (up ? ' on' : '') }), s === R.uplink ? h('i', { class: 'rk-to' }, '→ box') : c ? h('i', { class: 'rk-to' }, `← ${c.p}`) : null);
        }))),
      h('p', { class: 'hw-how' }, `Le port ${R.uplink} du switch monte vers la box : n’y touche pas. Cordons de brassage libres dans le tiroir : ${R.spare}.`));
  }
  function pickP(p) {
    S.emit('rack-see', { p });
    if (sel === p) {
      const i = R.cords.findIndex((c) => c.p === p);
      if (i >= 0) { R.cords.splice(i, 1); R.spare++; S.emit('rack-unplug', { p }); onChange?.(); }
      sel = null; return draw();
    }
    sel = p; draw();
  }
  function pickS(s) {
    if (!sel) { S.coach('Commence par le panneau de brassage (la rangée du haut) : touche le port d’où part le cordon.'); return; }
    if (s === R.uplink) { S.coach(`Le port ${s} est celui qui monte vers la box. Si tu le prends, tout le bureau perd Internet ! Choisis un autre port.`); return; }
    const taken = R.cords.find((c) => c.s === s && c.p !== sel);
    if (taken) { S.coach(`Le port ${s} du switch est déjà pris (cordon qui vient du port ${taken.p}). Choisis un port libre (sans cordon).`); return; }
    let c = R.cords.find((x) => x.p === sel);
    if (!c) { if (R.spare <= 0) { S.coach('Plus de cordon dans le tiroir.'); return; } R.spare--; c = { p: sel, s }; R.cords.push(c); }
    else c.s = s;
    S.emit('rack-cord', { p: sel, s }); sel = null; onChange?.(); draw();
  }
  draw();
  return { el, draw };
}

// Petits onglets de machines/lieux (comme dans la téléphonie).
export function places(list, first) {
  const bar = h('div', { class: 'machines' });
  const stage = h('div');
  let cur = first || list[0].id;
  function draw() {
    bar.replaceChildren(...list.map((x) => h('button', { class: x.id === cur ? 'on' : '', onclick: () => { cur = x.id; x.onShow?.(); draw(); } }, x.label)));
    stage.replaceChildren(list.find((x) => x.id === cur).el);
  }
  draw();
  return { el: h('div', {}, bar, stage), go: (id) => { cur = id; draw(); } };
}
