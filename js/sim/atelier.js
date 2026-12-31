// L'atelier de dépannage : on regarde chaque élément, on essaie une action, puis on teste avec la personne.
// atelier({ S, dessin: () => svg, parts: [{ id, ico, nom, voir: () => texte, actes: [{ id, t, fait: () => texte }] }], test: { t, fait: () => ({ ok, texte }) } })
// Évènements : at-voir { part }, at-acte { part, act }, at-test { ok }
import { h } from '../ui.js';

export function atelier({ S, dessin, parts, test, titre = 'Sur place' }) {
  const vus = new Set(); let cur = null, note = null, essais = 0;
  const img = h('div', { class: 'at-img schema' }), box = h('div', { class: 'at-parts' }), det = h('div', { class: 'at-det', 'aria-live': 'polite' }), jour = h('ul', { class: 'at-log' }), log = [];
  const ecrire = (t) => { log.push(t); jour.replaceChildren(...log.slice(-6).map((x) => h('li', {}, x))); };
  function draw() {
    img.innerHTML = dessin();
    box.replaceChildren(...parts.map((p) => h('button', { type: 'button', class: 'at-part' + (cur === p ? ' on' : '') + (vus.has(p.id) ? ' vu' : ''), onclick: () => { cur = p; note = null; vus.add(p.id); draw(); S.emit('at-voir', { part: p.id }); } }, h('span', { class: 'at-ico' }, p.ico), h('span', {}, p.nom))));
    det.replaceChildren(...(cur ? [h('h4', {}, `${cur.ico} ${cur.nom}`), h('p', {}, cur.voir()), h('div', { class: 'at-actes' }, cur.actes.map((a) => h('button', { type: 'button', class: 'btn', onclick: () => { note = a.fait(); essais++; ecrire(`${cur.nom} › ${a.t}`); draw(); S.emit('at-acte', { part: cur.id, act: a.id }); } }, a.t))), note ? h('p', { class: 'at-note' }, note) : null].filter(Boolean) : [h('p', { class: 'muted' }, 'Touche un élément pour le regarder de près.')]));
  }
  const res = h('p', { class: 'at-res', hidden: true });
  const el = h('div', { class: 'at' }, h('div', { class: 'at-t' }, titre), img, box, det, h('div', { class: 'at-bas' }, h('button', { type: 'button', class: 'btn primary', onclick: () => { const r = test.fait(); res.hidden = false; res.className = 'at-res ' + (r.ok ? 'ok' : 'ko'); res.textContent = r.texte; ecrire(`Test : ${r.ok ? 'ça marche' : 'toujours pas'}`); draw(); S.emit('at-test', { ok: r.ok, essais }); } }, `🧪 ${test.t}`), res), h('details', { class: 'at-hist' }, h('summary', {}, 'Ce que tu as déjà fait'), jour));
  draw();
  return { el, refresh: draw, essais: () => essais };
}
