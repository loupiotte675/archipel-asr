// Centre d'administration Microsoft Entra (version simplifiée, en français) : Appareils et clés de récupération BitLocker.
// Toutes les données sont inventées. On l'ouvre dans Edge (https://entra.microsoft.com).
//
// entraAdmin({ S, model })
// model = { devices: [{ id, name, enabled, os, join: 'entra'|'hybrid'|'registered', owner, last, bl: { keyId, key } | null }] }
// Évènements : en-page { page }, en-search { q, n }, en-dev { name }, en-enable { name, enabled }, en-delete { name }, en-key { name, keyId }
import { h } from '../ui.js';

const JOIN = { entra: 'Joint à Microsoft Entra', hybrid: 'Joint à Microsoft Entra hybride', registered: 'Inscrit auprès de Microsoft Entra' };
const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));

export function entraAdmin({ S, model }) {
  let page = 'devices', sel = null, q = '', toast = '', showKey = false, confirm = null;
  const root = h('div', { class: 'en' });
  const go = (p) => { page = p; sel = null; toast = ''; showKey = false; confirm = null; draw(); S.emit('en-page', { page: p }); };
  const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
  const devOf = (id) => model.devices.find((d) => d.id === id);
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '◆ Microsoft Entra'),
      [['home', '🏠 Accueil'], ['users', '👤 Utilisateurs'], ['groups', '👥 Groupes'], ['devices', '💻 Appareils'], ['keys', '🔑 Clés de récupération BitLocker']].map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    let main;
    if (page === 'devices' && sel) main = devPage(devOf(sel));
    else if (page === 'devices') {
      const inp = h('input', { class: 'en-in', value: q, placeholder: 'Rechercher par nom ou ID d’appareil', 'aria-label': 'Rechercher un appareil' });
      const list = model.devices.filter((d) => !q || d.name.toLowerCase().includes(q.toLowerCase()));
      main = [h('h2', {}, 'Appareils | Tous les appareils'), h('form', { class: 'en-bar', onsubmit: (e) => { e.preventDefault(); q = inp.value.trim(); draw(); S.emit('en-search', { q, n: model.devices.filter((d) => d.name.toLowerCase().includes(q.toLowerCase())).length }); } }, inp, b('Rechercher', null)),
        h('div', { class: 'en-table' }, h('div', { class: 'en-tr head' }, ['Nom', 'Activé', 'Type de jointure', 'Propriétaire', 'Activité'].map((x) => h('span', {}, x))),
          list.length ? list.map((d) => h('button', { class: 'en-tr', type: 'button', onclick: () => { sel = d.id; showKey = false; confirm = null; draw(); S.emit('en-dev', { name: d.name }); } }, h('b', {}, d.name), h('span', { class: d.enabled ? 'ok' : 'bad' }, d.enabled ? '✔ Oui' : '✖ Non'), h('span', {}, JOIN[d.join] || d.join), h('span', {}, d.owner || '—'), h('span', {}, d.last || '—'))) : h('p', { class: 'en-empty' }, 'Aucun appareil trouvé.'))];
    } else if (page === 'keys') {
      main = [h('h2', {}, 'Appareils | Clés de récupération BitLocker'), h('p', { class: 'en-help' }, 'Recherche par ID de clé : touche l’appareil, puis « Afficher la clé de récupération ».'),
        h('div', { class: 'en-table' }, h('div', { class: 'en-tr head' }, ['Appareil', 'ID de clé', 'Créée le'].map((x) => h('span', {}, x))),
          model.devices.filter((d) => d.bl).map((d) => h('button', { class: 'en-tr', type: 'button', onclick: () => { page = 'devices'; sel = d.id; showKey = false; draw(); S.emit('en-dev', { name: d.name }); } }, h('b', {}, d.name), h('span', { class: 'mono' }, d.bl.keyId), h('span', {}, d.bl.date || '—'))))];
    } else main = [h('h2', {}, { home: 'Accueil', users: 'Utilisateurs', groups: 'Groupes' }[page]), h('p', { class: 'en-empty' }, 'Rien à faire ici pour cette mission : va dans « Appareils ».')];
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, main));
  }
  function devPage(d) {
    if (!d) { sel = null; return h('p', {}, 'Appareil supprimé.'); }
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; draw(); } }, '‹ Tous les appareils'), h('h2', {}, d.name),
      h('div', { class: 'en-bar' }, b('✔ Activer', () => { d.enabled = true; toast = `${d.name} activé ✓`; draw(); S.emit('en-enable', { name: d.name, enabled: true }); d.onEnable?.(true); }), b('⊘ Désactiver', () => { d.enabled = false; toast = `${d.name} désactivé : plus personne ne peut s’y connecter avec un compte de l’entreprise.`; draw(); S.emit('en-enable', { name: d.name, enabled: false }); d.onEnable?.(false); }), b('🗑 Supprimer', () => { confirm = 'del'; draw(); }, 'bad')),
      confirm === 'del' ? h('div', { class: 'en-confirm' }, h('b', {}, `Supprimer ${d.name} ?`), h('p', {}, 'L’appareil ne pourra plus se connecter. Les clés BitLocker enregistrées pour cet appareil seront supprimées aussi.'),
        b('Oui', () => { model.devices = model.devices.filter((x) => x !== d); sel = null; confirm = null; toast = `${d.name} supprimé ✓`; draw(); S.emit('en-delete', { name: d.name }); d.onDelete?.(); }, 'primary'), b('Non', () => { confirm = null; draw(); })) : null,
      h('dl', { class: 'en-dl' }, [['Nom', d.name], ['Activé', d.enabled ? 'Oui' : 'Non'], ['Système', d.os || 'Windows 11 Professionnel'], ['Type de jointure', JOIN[d.join] || d.join], ['Propriétaire', d.owner || '—'], ['Dernière activité', d.last || '—'], ['ID de l’appareil', d.deviceId || '—']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('h3', {}, 'Clés de récupération BitLocker'),
      d.bl ? h('div', {}, h('div', { class: 'en-kv' }, h('span', {}, 'ID de clé'), h('b', { class: 'mono' }, d.bl.keyId)), showKey ? h('div', { class: 'en-kv' }, h('span', {}, 'Clé de récupération'), h('b', { class: 'mono' }, d.bl.key)) : b('Afficher la clé de récupération', () => { showKey = true; draw(); S.emit('en-key', { name: d.name, keyId: d.bl.keyId }); }))
        : h('p', { class: 'en-empty' }, 'Aucune clé de récupération BitLocker enregistrée pour cet appareil.')];
  }
  draw();
  return { el: root, model, refresh: draw };
}
