// Le navigateur Microsoft Edge (version simplifiée) : onglet, barre d'adresse, barre des favoris.
// Sert à ouvrir les consoles web (UniFi, page d'une imprimante, Wazo, NinjaOne…) en partant du bureau.
import { h } from '../ui.js';

export const EDGE_ICON = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#1b9de2"/><path d="M3 9.5c0-3 2.4-5 5.2-5 2.6 0 4.4 1.7 4.4 3.7H6.4c.1 1.8 1.6 2.8 3.4 2.8 1 0 2-.3 2.8-.8v2.3c-.9.5-2 .8-3.3.8C5.6 13.3 3 11.9 3 9.5z" fill="#fff" opacity=".9"/></svg>';

// Nettoie une adresse tapée : sans « https:// », sans « / » final, en minuscules.
export const cleanUrl = (t) => t.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');

/*
 edge({ S, sites, favorites })
   sites     : [{ match(url) → vrai si l'adresse ouvre ce site, url: 'adresse affichée', title, el }]
   favorites : [{ label, url }]
 Évènements : web-go { url, ok, via }  (via = 'fav' | 'bar' | 'run')
 Renvoie { app, go(url, via) } — app est à donner au bureau (shell).
*/
export function edge({ S, sites, favorites = [] }) {
  const page = h('div', { class: 'edge-page' });
  const addr = h('input', { class: 'edge-addr', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Barre d’adresse', placeholder: 'Rechercher ou entrer une adresse web', onfocus: (e) => e.target.select() });
  const tabTitle = h('span', { class: 'edge-tt' }, 'Nouvel onglet');
  let current = null;

  function newTab() {
    current = null; addr.value = ''; tabTitle.textContent = 'Nouvel onglet';
    const q = h('input', { class: 'edge-q', placeholder: 'Rechercher sur le web', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    page.replaceChildren(h('div', { class: 'edge-ntp' },
      h('form', { class: 'edge-qf', onsubmit: (e) => { e.preventDefault(); go(q.value, 'bar'); } }, h('span', {}, '🔍'), q),
      h('p', { class: 'edge-tip' }, 'Tape l’adresse du site dans la barre d’adresse (en haut), ou touche un favori.')));
  }
  function go(raw, via = 'bar') {
    const url = cleanUrl(raw || '');
    if (!url) return;
    const site = sites.find((s) => s.match(url));
    if (!site) {
      current = null; addr.value = raw.trim(); tabTitle.textContent = url;
      page.replaceChildren(h('div', { class: 'edge-err' },
        h('div', { class: 'edge-err-ico' }, '😕'),
        h('h3', {}, 'Hmmm… impossible d’atteindre cette page'),
        h('p', {}, `Vérifiez que l’adresse « ${url} » est correctement orthographiée.`)));
      S.emit('web-go', { url, ok: false, via });
      return;
    }
    current = site;
    addr.value = site.url; tabTitle.textContent = site.title;
    page.replaceChildren(site.el);
    S.emit('web-go', { url, ok: true, via, site: site.id });
  }

  const el = h('div', { class: 'win edge' },
    h('div', { class: 'win-title edge-tabs' },
      h('span', { class: 'edge-tab' }, h('span', { html: EDGE_ICON }), tabTitle, h('span', { class: 'edge-tx', onclick: (e) => { e.stopPropagation(); newTab(); } }, '✕')),
      h('span', { class: 'edge-plus', onclick: newTab }, '+'),
      h('span', { class: 'ctl' }, h('span', {}, '—'), h('span', {}, '☐'), h('span', { class: 'x' }, '✕'))),
    h('form', { class: 'edge-bar', onsubmit: (e) => { e.preventDefault(); go(addr.value, 'bar'); addr.blur(); } },
      h('span', { class: 'edge-nav' }, '←'), h('span', { class: 'edge-nav' }, '⟳'),
      h('span', { class: 'edge-lock' }, '🔒'), addr, h('span', { class: 'edge-nav' }, '⋯')),
    h('div', { class: 'edge-favs' }, favorites.length
      ? favorites.map((f) => h('button', { type: 'button', class: 'edge-fav', onclick: () => go(f.url, 'fav') }, '★ ', f.label))
      : h('span', { class: 'edge-tip' }, 'Aucun favori')),
    page);
  newTab();

  return {
    app: { id: 'edge', title: 'Microsoft Edge', short: 'Edge', icon: EDGE_ICON, el, tile: true, search: ['edge', 'microsoft edge', 'navigateur', 'internet'] },
    go, newTab, get site() { return current; },
  };
}
