// Microsoft 365 simulé (en français) : le tenant partagé, le centre d'administration Microsoft 365, Entra (utilisateurs,
// méthodes d'authentification, journaux de connexion, accès conditionnel) et les commandes Microsoft Graph.
// Tout est inventé : Entreprise, entreprise.fr, entreprise.onmicrosoft.com.
//
// Évènements (S.emit) :
//   m3-page { site, page, via: 'nav'|'url' }          m3-user { upn }                 m3-tab { upn, tab }
//   m3-user-add { upn, first, last, loc, lic[], mustChange, service }               m3-lic { upn, loc, lic[] }
//   m3-reset { upn, mustChange, via }  m3-block { upn, blocked, via }  m3-signout { upn, via }  m3-delete { upn }
//   m3-restore { upn }  m3-rename { upn, first, last, display }  m3-alias { upn, alias }  m3-upn { old, upn }
//   m3-group-add { group, upn }  m3-group-del { group, upn }  m3-role { role, upn }  m3-sku { sku }
//   m3-mfa-reset { upn }  m3-signin { id, code, upn }  m3-ca { name, state }  m3-health { id }
import { h } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: `en-tr ${cls}`, type: onclick ? 'button' : null, onclick }, cells);
const head = (cls, names) => h('div', { class: `en-tr head ${cls}` }, names.map((x) => h('span', {}, x)));
const field = (label, input) => h('label', { class: 'ms-f' }, h('span', {}, label), input);

export const SKUS = { basic: 'Microsoft 365 Business Basic', std: 'Microsoft 365 Business Standard', prem: 'Microsoft 365 Business Premium' };
export const ROLES = [
  ['Administrateur général', 'Tout. À réserver à 2 à 4 comptes, dont les comptes de secours.'],
  ['Administrateur d’utilisateurs', 'Comptes, groupes, licences, mots de passe des non-administrateurs.'],
  ['Administrateur du support technique', 'Mots de passe des non-administrateurs, déconnexion forcée.'],
  ['Administrateur Exchange', 'Boîtes aux lettres, groupes, flux de messagerie.'],
  ['Administrateur d’authentification', 'Méthodes MFA des non-administrateurs.'],
  ['Administrateur de facturation', 'Achats, factures, licences.'],
  ['Lecteur général', 'Tout voir, rien modifier.'],
  ['Administrateur Teams', 'Teams uniquement.'],
];
export const SIGNIN_CODES = {
  0: 'Réussite',
  50126: 'Nom d’utilisateur ou mot de passe incorrect.',
  50053: 'Compte verrouillé : trop de tentatives avec un mauvais mot de passe.',
  50057: 'Le compte est désactivé (connexion bloquée par un administrateur).',
  50055: 'Le mot de passe a expiré.',
  500121: 'L’authentification multifacteur a échoué (pas de réponse sur le téléphone).',
  53003: 'Accès bloqué par une stratégie d’accès conditionnel.',
};

// ---------- Le tenant ----------
// tenant({ users: [{ first, last, login, service, lic, loc, ... }], skus: { basic, std, prem } (totaux), groups, signins, ... })
export function tenant(o = {}) {
  const T = {
    name: 'Entreprise', domain: 'entreprise.fr', onms: 'entreprise.onmicrosoft.com',
    skus: Object.entries(o.skus || { std: 10, prem: 4 }).map(([id, total]) => ({ id, name: SKUS[id], total })),
    users: [], deleted: [], groups: o.groups || [], signins: o.signins || [], ca: o.ca || [], health: o.health || [],
    subs: new Set(),
    refresh() { T.subs.forEach((f) => f()); },
    find(q) { const s = String(q || '').toLowerCase().trim(); return T.users.find((u) => u.upn === s || u.aliases.includes(s) || u.display.toLowerCase() === s || u.login === s); },
    used(sku) { return T.users.filter((u) => u.lic.includes(sku)).length; },
    free(sku) { const k = T.skus.find((x) => x.id === sku); return k ? k.total - T.used(sku) : 0; },
    addUser(p) { const u = mkUser(T, p); T.users.push(u); return u; },
    applyGroups() { T.groups.filter((g) => g.sku).forEach((g) => g.members.forEach((upn) => { const u = T.find(upn); if (u && u.loc && !u.lic.includes(g.sku) && T.free(g.sku) > 0) { u.lic.push(g.sku); u.licVia[g.sku] = g.name; } })); },
  };
  (o.users || []).forEach((p) => T.addUser(p));
  T.applyGroups();
  return T;
}
function mkUser(T, p) {
  const upn = p.upn || `${p.login}@${T.domain}`;
  return { first: p.first, last: p.last, display: p.display || `${p.first} ${p.last}`, login: upn.split('@')[0], upn, aliases: p.aliases || [], service: p.service || '', title: p.title || '',
    loc: p.loc === undefined ? 'France' : p.loc, lic: p.lic || ['std'], licVia: {}, blocked: !!p.blocked, sessions: p.sessions ?? 2, roles: p.roles || [],
    mfa: p.mfa || ['Microsoft Authenticator'], reRegister: false, mustChange: false, kind: p.kind || 'user', box: p.box || {}, onedrive: p.onedrive || [], extra: p.extra || {} };
}

// ---------- Le centre d'administration Microsoft 365 ----------
const ADM_PAGES = [['home', '🏠 Accueil'], ['users', '👤 Utilisateurs actifs'], ['deleted', '🗑 Utilisateurs supprimés'], ['groups', '👥 Équipes et groupes'], ['licenses', '🧾 Facturation › Licences'], ['roles', '🛡 Rôles'], ['health', '❤️ Santé du service'], ['domains', '🌐 Paramètres › Domaines']];
export const ADM_URL = { users: '#/users', deleted: '#/deletedusers', groups: '#/groups', licenses: '#/licenses', roles: '#/rolemanagement', health: '#/servicehealth', domains: '#/domains' };

export function m365Admin({ S, T, pages = ADM_PAGES.map((p) => p[0]), extraTabs = {} }) {
  let page = 'home', sel = null, tab = 'compte', dlg = null, toast = '', q = '', wiz = null, selG = null, selSku = null, selRole = null;
  const root = h('div', { class: 'en ms-adm' });
  const go = (p, via = 'nav') => { page = p; sel = null; dlg = null; toast = ''; wiz = null; selG = null; selSku = null; selRole = null; draw(); S.emit('m3-page', { site: 'admin', page: p, via }); };
  const say = (t) => { toast = t; T.refresh(); };
  const odTab = (u) => { const who = h('select', { class: 'en-in', 'aria-label': 'Donner l’accès à' }, h('option', { value: '' }, '— choisir —'), T.users.filter((x) => x.kind === 'user' && x !== u).map((x) => h('option', { value: x.upn }, x.display)));
    return h('div', {}, h('p', {}, 'OneDrive : 1,2 Go utilisés sur 1 To.'), h('div', { class: 'ms-card' }, h('b', {}, 'Accès aux fichiers'), h('small', {}, u.odTo ? `Accès donné à ${T.find(u.odTo)?.display || u.odTo} ✓` : 'Donner à quelqu’un (souvent le responsable) l’accès aux fichiers OneDrive de cet utilisateur. Après la suppression du compte, le OneDrive est gardé 30 jours.'),
      h('div', { class: 'en-bar' }, who, b('Créer le lien vers les fichiers', () => { if (!who.value) { say('Choisis la personne.'); return; } u.odTo = who.value; say(`Lien créé ✓ ${T.find(who.value).display} a accès aux fichiers OneDrive de ${u.display}.`); S.emit('m3-od', { upn: u.upn, who: who.value }); }, 'primary')))); };
  const lic = (u) => u.lic.map((k) => SKUS[k]?.replace('Microsoft 365 ', '')).join(', ') || 'Sans licence';
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '▦ Centre d’administration Microsoft 365'), ADM_PAGES.filter(([id]) => pages.includes(id)).map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, body()));
  }
  function body() {
    if (page === 'home') return [h('h2', {}, `Accueil · ${T.name}`), h('div', { class: 'ms-cards' },
      h('div', { class: 'ms-card' }, h('b', {}, 'Utilisateurs'), h('span', {}, `${T.users.filter((u) => u.kind === 'user').length} utilisateurs actifs`), b('Ajouter un utilisateur', () => { go('users'); wiz = { step: 1 }; draw(); })),
      h('div', { class: 'ms-card' }, h('b', {}, 'Licences'), T.skus.map((k) => h('span', {}, `${k.name.replace('Microsoft 365 ', '')} : ${T.free(k.id)} disponible(s) sur ${k.total}`))),
      h('div', { class: 'ms-card' }, h('b', {}, 'Santé du service'), h('span', {}, T.health.some((x) => x.status !== 'ok') ? '⚠ Un incident en cours' : '✔ Tout fonctionne'), b('Voir', () => go('health'))))];
    if (page === 'users') return wiz ? wizard() : sel ? userPanel(T.find(sel)) : usersList();
    if (page === 'deleted') return [h('h2', {}, 'Utilisateurs supprimés'), h('p', { class: 'en-help' }, 'Un utilisateur supprimé se restaure pendant 30 jours, avec sa boîte aux lettres et son OneDrive.'),
      h('div', { class: 'en-table' }, head('c3', ['Nom d’affichage', 'Nom d’utilisateur', 'Supprimé il y a']), T.deleted.length ? T.deleted.map((u) => row('c3', [h('b', {}, u.display), h('span', {}, u.upn), h('span', {}, `${u.days ?? 0} jour(s) `, b('Restaurer', () => { T.deleted = T.deleted.filter((x) => x !== u); T.users.push(u); u.blocked = false; say(`${u.display} est restauré ✓ (boîte aux lettres et OneDrive compris).`); S.emit('m3-restore', { upn: u.upn }); }))])) : h('p', { class: 'en-empty' }, 'Aucun utilisateur supprimé.'))];
    if (page === 'groups') return selG ? groupPanel(T.groups.find((g) => g.name === selG)) : [h('h2', {}, 'Équipes et groupes actifs'),
      h('div', { class: 'en-table' }, head('c3', ['Nom', 'Type', 'Membres']), T.groups.map((g) => row('c3', [h('b', {}, g.name), h('span', {}, { m365: 'Microsoft 365', dl: 'Liste de distribution', sec: 'Sécurité' }[g.type]), h('span', {}, String(g.members.length))], () => { selG = g.name; draw(); S.emit('m3-group', { group: g.name }); })))];
    if (page === 'licenses') {
      if (selSku) { const k = T.skus.find((x) => x.id === selSku); const us = T.users.filter((u) => u.lic.includes(k.id));
        return [h('button', { class: 'en-link', type: 'button', onclick: () => { selSku = null; draw(); } }, '‹ Licences'), h('h2', {}, k.name), h('p', {}, `${T.used(k.id)} attribuée(s) sur ${k.total} · ${T.free(k.id)} disponible(s)`),
          h('div', { class: 'en-table' }, head('c3', ['Utilisateur', 'Attribuée par', 'État du compte']), us.map((u) => row('c3', [h('b', {}, u.display), h('span', {}, u.licVia[k.id] ? `Groupe « ${u.licVia[k.id]} »` : 'Directement'), h('span', { class: u.blocked ? 'bad' : '' }, u.blocked ? 'Connexion bloquée' : 'Actif')], () => { page = 'users'; sel = u.upn; tab = 'licences'; draw(); S.emit('m3-user', { upn: u.upn }); })))]; }
      return [h('h2', {}, 'Facturation › Licences'), h('div', { class: 'en-table' }, head('c3', ['Produit', 'Attribuées', 'Disponibles']), T.skus.map((k) => row('c3', [h('b', {}, k.name), h('span', {}, `${T.used(k.id)} sur ${k.total}`), h('span', { class: T.free(k.id) ? '' : 'bad' }, String(T.free(k.id)))], () => { selSku = k.id; draw(); S.emit('m3-sku', { sku: k.id }); })))];
    }
    if (page === 'roles') {
      if (selRole) { const inp = h('select', { class: 'en-in', 'aria-label': 'Utilisateur' }, h('option', { value: '' }, '— choisir —'), T.users.filter((u) => u.kind === 'user').map((u) => h('option', { value: u.upn }, u.display)));
        return [h('button', { class: 'en-link', type: 'button', onclick: () => { selRole = null; draw(); } }, '‹ Attributions de rôles'), h('h2', {}, selRole), h('p', { class: 'en-help' }, ROLES.find((r) => r[0] === selRole)[1]),
          h('h3', {}, 'Attribué à'), h('ul', {}, T.users.filter((u) => u.roles.includes(selRole)).map((u) => h('li', {}, u.display))), h('div', { class: 'en-bar' }, inp, b('Ajouter', () => { const u = T.find(inp.value); if (!u) return; if (!u.roles.includes(selRole)) u.roles.push(selRole); say(`Rôle « ${selRole} » attribué à ${u.display} ✓`); S.emit('m3-role', { role: selRole, upn: u.upn }); }, 'primary'))]; }
      return [h('h2', {}, 'Rôles › Attributions de rôles'), h('div', { class: 'en-table' }, head('c2', ['Rôle', 'Ce qu’il permet']), ROLES.map(([r, d]) => row('c2', [h('b', {}, r), h('span', {}, d)], () => { selRole = r; draw(); })))];
    }
    if (page === 'health') return [h('h2', {}, 'Santé du service'), h('div', { class: 'en-table' }, head('c3', ['Service', 'État', 'Détail']), T.health.map((x) => row('c3', [h('b', {}, x.service), h('span', { class: x.status === 'ok' ? 'ok' : 'bad' }, x.status === 'ok' ? '✔ Opérationnel' : '⚠ Service dégradé'), h('span', {}, x.detail || '')], x.status === 'ok' ? null : () => { toast = `${x.id} : ${x.detail} — ${x.more || ''}`; draw(); S.emit('m3-health', { id: x.id }); })))];
    if (page === 'domains') return [h('h2', {}, 'Paramètres › Domaines'), h('div', { class: 'en-table' }, head('c3', ['Domaine', 'État', '']), [T.domain, T.onms].map((d, i) => row('c3', [h('b', {}, d), h('span', { class: 'ok' }, '✔ Sain'), h('span', {}, i ? 'Domaine initial (ne pas l’utiliser pour envoyer)' : 'Par défaut')])))];
    return h('p', { class: 'en-empty' }, 'Rien à faire ici pour cette mission.');
  }
  function usersList() {
    const inp = h('input', { class: 'en-in', value: q, placeholder: 'Rechercher un utilisateur', 'aria-label': 'Rechercher un utilisateur' });
    const list = T.users.filter((u) => (u.kind === 'user' || u.converted) && (!q || (u.display + u.upn).toLowerCase().includes(q.toLowerCase())));
    return [h('h2', {}, 'Utilisateurs actifs'), h('div', { class: 'en-bar' }, b('＋ Ajouter un utilisateur', () => { wiz = { step: 1 }; draw(); S.emit('m3-wizard', { step: 1 }); }, 'primary')),
      h('form', { class: 'en-bar', onsubmit: (e) => { e.preventDefault(); q = inp.value.trim(); draw(); S.emit('m3-search', { q, n: T.users.filter((u) => (u.display + u.upn).toLowerCase().includes(q.toLowerCase())).length }); } }, inp, h('button', { class: 'en-btn', type: 'submit' }, 'Rechercher')),
      h('div', { class: 'en-table' }, head('c3', ['Nom d’affichage', 'Nom d’utilisateur', 'Licences']), list.map((u) => row('c3', [h('b', {}, u.display, u.blocked ? h('small', { class: 'bad' }, ' (bloqué)') : null), h('span', {}, u.upn), h('span', {}, lic(u))], () => { sel = u.upn; tab = 'compte'; dlg = null; draw(); S.emit('m3-user', { upn: u.upn }); })))];
  }
  // L'assistant « Ajouter un utilisateur » : 1 infos de base, 2 licences, 3 paramètres facultatifs, 4 terminer.
  function wizard() {
    const w = wiz; const steps = ['Informations de base', 'Licences de produit', 'Paramètres facultatifs', 'Terminer'];
    const crumbs = h('div', { class: 'ms-steps' }, steps.map((s, i) => h('span', { class: i + 1 === w.step ? 'on' : '' }, `${i + 1}. ${s}`)));
    const err = h('p', { class: 'bad' });
    const cancel = b('Annuler', () => { wiz = null; draw(); });
    if (w.step === 1) {
      const f = h('input', { class: 'en-in', value: w.first || '', 'aria-label': 'Prénom' }), l = h('input', { class: 'en-in', value: w.last || '', 'aria-label': 'Nom' }), n = h('input', { class: 'en-in', value: w.login || '', 'aria-label': 'Nom d’utilisateur' });
      const dom = h('select', { class: 'en-in', 'aria-label': 'Domaine' }, [T.domain, T.onms].map((d) => h('option', {}, d)));
      const must = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Exiger le changement du mot de passe' });
      return [h('h2', {}, 'Ajouter un utilisateur'), crumbs, field('Prénom', f), field('Nom', l), field('Nom d’utilisateur', h('div', { class: 'en-bar' }, n, h('span', {}, '@'), dom)),
        h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: true, disabled: true }), ' Créer automatiquement un mot de passe'), h('label', { class: 'wcheck' }, must, ' Exiger que cet utilisateur change son mot de passe lors de sa première connexion'), err,
        h('div', { class: 'en-bar' }, cancel, b('Suivant', () => { const login = n.value.trim().toLowerCase(); if (!f.value.trim() || !l.value.trim() || !/^[a-z0-9._-]+$/.test(login)) { err.textContent = 'Remplis le prénom, le nom et un nom d’utilisateur valide (lettres, chiffres, point).'; return; }
          if (T.find(`${login}@${dom.value}`)) { err.textContent = 'Ce nom d’utilisateur est déjà pris.'; return; } Object.assign(w, { first: f.value.trim(), last: l.value.trim(), login, dom: dom.value, must: must.checked, step: 2 }); draw(); S.emit('m3-wizard', { step: 2 }); }, 'primary'))];
    }
    if (w.step === 2) {
      const loc = h('select', { class: 'en-in', 'aria-label': 'Emplacement' }, ['', 'France', 'Belgique', 'Suisse'].map((x) => h('option', { value: x, selected: x === (w.loc || '') }, x || '— Sélectionner un emplacement —')));
      const boxes = T.skus.map((k) => [k.id, h('input', { type: 'checkbox', disabled: !T.free(k.id), 'aria-label': k.name })]);
      const none = h('input', { type: 'radio', name: 'wl', 'aria-label': 'Sans licence' });
      return [h('h2', {}, 'Ajouter un utilisateur'), crumbs, field('Sélectionner l’emplacement', loc), h('p', { class: 'en-help' }, 'Attribuer une licence de produit à l’utilisateur :'),
        boxes.map(([id, c]) => h('label', { class: 'wcheck' }, c, ` ${SKUS[id]} — ${T.free(id)} disponible(s) sur ${T.skus.find((k) => k.id === id).total}`)),
        h('label', { class: 'wcheck' }, none, ' Créer un utilisateur sans licence (la licence viendra d’un groupe)'), err,
        h('div', { class: 'en-bar' }, b('Précédent', () => { w.step = 1; draw(); }), b('Suivant', () => { const sel2 = boxes.filter(([, c]) => c.checked).map(([id]) => id);
          if (!loc.value) { err.textContent = 'Choisis l’emplacement d’utilisation : sans lui, aucune licence ne peut être attribuée.'; S.emit('m3-wizard-err', { why: 'loc' }); return; }
          if (!sel2.length && !none.checked) { err.textContent = 'Coche une licence, ou « sans licence » si elle vient d’un groupe.'; return; }
          Object.assign(w, { loc: loc.value, lic: sel2, step: 3 }); draw(); S.emit('m3-wizard', { step: 3 }); }, 'primary'))];
    }
    if (w.step === 3) {
      const svc = h('input', { class: 'en-in', value: w.service || '', 'aria-label': 'Service' }), job = h('input', { class: 'en-in', value: w.title || '', 'aria-label': 'Fonction' });
      return [h('h2', {}, 'Ajouter un utilisateur'), crumbs, h('p', { class: 'en-help' }, 'Rôles : Utilisateur (aucun accès au centre d’administration).'), h('h3', {}, 'Informations de profil'), field('Fonction', job), field('Service', svc),
        h('div', { class: 'en-bar' }, b('Précédent', () => { w.step = 2; draw(); }), b('Suivant', () => { Object.assign(w, { service: svc.value.trim(), title: job.value.trim(), step: 4 }); draw(); S.emit('m3-wizard', { step: 4 }); }, 'primary'))];
    }
    const upn = `${w.login}@${w.dom}`;
    return [h('h2', {}, 'Ajouter un utilisateur'), crumbs, h('h3', {}, 'Vérifier et terminer'), h('dl', { class: 'en-dl' }, [['Nom d’affichage', `${w.first} ${w.last}`], ['Nom d’utilisateur', upn], ['Emplacement', w.loc], ['Licences', w.lic.map((k) => SKUS[k]).join(', ') || 'Aucune (groupe)'], ['Service', w.service || '—']].flatMap(([k, x]) => [h('dt', {}, k), h('dd', {}, x)])),
      h('div', { class: 'en-bar' }, b('Précédent', () => { w.step = 3; draw(); }), b('Terminer l’ajout', () => { const u = T.addUser({ first: w.first, last: w.last, upn, loc: w.loc, lic: w.lic, service: w.service, title: w.title }); u.mustChange = w.must; u.mfa = []; T.applyGroups(); wiz = null; sel = upn; tab = 'compte';
        say(`${u.display} est ajouté ✓ Mot de passe provisoire : ${pwd()} (à transmettre par un canal sûr).`); S.emit('m3-user-add', { upn, first: w.first, last: w.last, loc: w.loc, lic: [...w.lic], mustChange: w.must, service: w.service }); }, 'primary'))];
  }
  function userPanel(u) {
    if (!u) { sel = null; return usersList(); }
    const tabs = [['compte', 'Compte'], ['licences', 'Licences et applications'], ['courrier', 'Courrier'], ['onedrive', 'OneDrive']];
    const top = h('div', { class: 'en-bar' }, b('🔑 Réinitialiser le mot de passe', () => { dlg = 'reset'; draw(); }), b(u.blocked ? '✔ Débloquer la connexion' : '🚫 Bloquer la connexion', () => { u.blocked = !u.blocked; say(u.blocked ? `Connexion bloquée pour ${u.display}. Attention : jusqu’à 24 h pour être effectif partout. Pour couper tout de suite : réinitialise le mot de passe ET déconnecte les sessions.` : `${u.display} peut de nouveau se connecter ✓`); S.emit('m3-block', { upn: u.upn, blocked: u.blocked, via: 'admin' }); }), b('🗑 Supprimer l’utilisateur', () => { dlg = 'del'; draw(); }, 'bad'));
    let d = null;
    if (dlg === 'reset') { const must = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Exiger le changement' });
      d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, `Réinitialiser le mot de passe de ${u.display}`), h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: true, disabled: true }), ' Créer automatiquement un mot de passe'), h('label', { class: 'wcheck' }, must, ' Exiger que cet utilisateur change son mot de passe lors de sa première connexion'),
        h('div', { class: 'en-bar' }, b('Réinitialiser le mot de passe', () => { u.mustChange = must.checked; u.extra.pwdExpired = false; u.extra.locked = false; dlg = null; say(`Mot de passe réinitialisé ✓ Provisoire : ${pwd()}${must.checked ? ' (à changer à la connexion)' : ''}.`); S.emit('m3-reset', { upn: u.upn, mustChange: must.checked, via: 'admin' }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); }))); }
    if (dlg === 'del') d = h('div', { class: 'en-confirm' }, h('b', {}, `Supprimer ${u.display} ?`), h('p', {}, 'Sa licence est libérée. Le compte se restaure pendant 30 jours (Utilisateurs supprimés).' + (u.box.shared ? ' ⚠ Ce compte porte une boîte partagée : la supprimer efface la boîte !' : '')),
      h('div', { class: 'en-bar' }, b('Supprimer', () => { T.users = T.users.filter((x) => x !== u); u.days = 0; T.deleted.push(u); const was = [...u.lic]; u.lic = []; sel = null; dlg = null; say(`${u.display} supprimé. Licence libérée.`); S.emit('m3-delete', { upn: u.upn, had: was }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); })));
    if (dlg === 'name') { const f = h('input', { class: 'en-in', value: u.first, 'aria-label': 'Prénom' }), l = h('input', { class: 'en-in', value: u.last, 'aria-label': 'Nom' }), dn = h('input', { class: 'en-in', value: u.display, 'aria-label': 'Nom d’affichage' });
      d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, 'Modifier les informations de contact'), field('Prénom', f), field('Nom', l), field('Nom d’affichage', dn), h('div', { class: 'en-bar' }, b('Enregistrer', () => { Object.assign(u, { first: f.value.trim(), last: l.value.trim(), display: dn.value.trim() }); dlg = null; say('Informations enregistrées ✓'); S.emit('m3-rename', { upn: u.upn, first: u.first, last: u.last, display: u.display }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); }))); }
    if (dlg === 'mail') { const al = h('input', { class: 'en-in', 'aria-label': 'Alias' }), nu = h('input', { class: 'en-in', value: u.login, 'aria-label': 'Nom d’utilisateur principal' });
      d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, 'Gérer le nom d’utilisateur et l’e-mail'), h('p', {}, `Adresse principale : ${u.upn}`), u.aliases.length ? h('p', {}, `Alias : ${u.aliases.join(', ')}`) : h('p', { class: 'en-help' }, 'Aucun alias.'),
        field('Ajouter un alias', h('div', { class: 'en-bar' }, al, h('span', {}, `@${T.domain}`), b('Ajouter', () => { const a = `${al.value.trim().toLowerCase().replace(/@.*/, '')}@${T.domain}`; if (!/^[a-z0-9._-]+@/.test(a) || T.find(a)) { S.coach('Cet alias est vide ou déjà utilisé.'); return; } u.aliases.push(a); say(`Alias ${a} ajouté ✓`); S.emit('m3-alias', { upn: u.upn, alias: a }); }))),
        field('Nom d’utilisateur principal', h('div', { class: 'en-bar' }, nu, h('span', {}, `@${T.domain}`), b('Enregistrer', () => { const n = `${nu.value.trim().toLowerCase()}@${T.domain}`; if (n === u.upn) return; if (T.find(n)) { S.coach('Ce nom est déjà pris.'); return; } const old = u.upn; u.aliases.push(old); u.upn = n; u.login = n.split('@')[0]; sel = n; say(`Nouvelle adresse principale ${n} ✓ L’ancienne (${old}) reste en alias : les mails envoyés à l’ancienne adresse arrivent toujours.`); S.emit('m3-upn', { old, upn: n }); }))),
        b('Fermer', () => { dlg = null; draw(); })); }
    if (dlg && extraTabs.dialogs?.[dlg]) d = extraTabs.dialogs[dlg](u, { say, close: () => { dlg = null; draw(); } });
    let content;
    if (tab === 'compte') content = h('dl', { class: 'en-dl' },
      h('dt', {}, 'Nom d’affichage'), h('dd', {}, u.display, ' ', b('Modifier', () => { dlg = 'name'; draw(); })),
      h('dt', {}, 'Nom d’utilisateur et e-mail'), h('dd', {}, u.upn, u.aliases.length ? h('small', {}, ` (+${u.aliases.length} alias)`) : null, ' ', b('Gérer', () => { dlg = 'mail'; draw(); })),
      h('dt', {}, 'Groupes'), h('dd', {}, T.groups.filter((g) => g.members.includes(u.upn)).map((g) => g.name).join(', ') || '—'),
      h('dt', {}, 'Rôles'), h('dd', {}, u.roles.join(', ') || 'Utilisateur (aucun rôle d’administrateur)'),
      h('dt', {}, 'Service'), h('dd', {}, u.service || '—'),
      h('dt', {}, 'Connexion'), h('dd', { class: u.blocked ? 'bad' : 'ok' }, u.blocked ? 'Bloquée' : 'Autorisée'),
      h('dt', {}, 'Sessions'), h('dd', {}, `${u.sessions} appareil(s) connecté(s) `, b('Se déconnecter de toutes les sessions', () => { u.sessions = 0; say(`Toutes les sessions de ${u.display} sont fermées ✓ (Outlook, Teams, téléphone devront se reconnecter).`); S.emit('m3-signout', { upn: u.upn, via: 'admin' }); })));
    else if (tab === 'licences') {
      const loc = h('select', { class: 'en-in', 'aria-label': 'Emplacement' }, ['', 'France', 'Belgique', 'Suisse'].map((x) => h('option', { value: x, selected: x === (u.loc || '') }, x || '— Aucun —')));
      const boxes = T.skus.map((k) => [k.id, h('input', { type: 'checkbox', checked: u.lic.includes(k.id), disabled: !!u.licVia[k.id] || (!u.lic.includes(k.id) && !T.free(k.id)), 'aria-label': k.name })]);
      const err = h('p', { class: 'bad' });
      content = h('div', {}, field('Emplacement d’utilisation', loc), boxes.map(([id, c]) => h('label', { class: 'wcheck' }, c, ` ${SKUS[id]} — ${u.licVia[id] ? `attribuée par le groupe « ${u.licVia[id]} »` : `${T.free(id)} disponible(s)`}`)), err,
        b('Enregistrer les modifications', () => { const l2 = boxes.filter(([, c]) => c.checked).map(([id]) => id); if (l2.length && !loc.value) { err.textContent = 'Impossible : choisis d’abord l’emplacement d’utilisation (France).'; S.emit('m3-lic-err', { upn: u.upn, why: 'loc' }); return; }
          u.loc = loc.value || null; u.lic = l2; T.applyGroups(); say(`Licences de ${u.display} enregistrées ✓`); S.emit('m3-lic', { upn: u.upn, loc: u.loc, lic: [...u.lic] }); }, 'primary'));
    } else content = extraTabs[tab] ? extraTabs[tab](u, { say, dialog: (n) => { dlg = n; draw(); } }) : (tab === 'onedrive' ? odTab(u) : h('p', { class: 'en-empty' }, 'Boîte aux lettres : 3,4 Go utilisés sur 100 Go.'));
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; dlg = null; draw(); } }, '‹ Utilisateurs actifs'), h('h2', {}, u.display, h('small', {}, `  ${u.upn}`)), top, d,
      h('div', { class: 'ms-tabs' }, tabs.map(([id, t]) => h('button', { type: 'button', class: tab === id ? 'on' : '', onclick: () => { tab = id; dlg = null; draw(); S.emit('m3-tab', { upn: u.upn, tab: id }); } }, t))), content];
  }
  function groupPanel(g) {
    const inp = h('select', { class: 'en-in', 'aria-label': 'Ajouter un membre' }, h('option', { value: '' }, '— choisir un utilisateur —'), T.users.filter((u) => u.kind === 'user' && !g.members.includes(u.upn)).map((u) => h('option', { value: u.upn }, u.display)));
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { selG = null; draw(); } }, '‹ Équipes et groupes actifs'), h('h2', {}, g.name), h('p', { class: 'en-help' }, g.sku ? `Groupe de licences : tout membre reçoit « ${SKUS[g.sku]} ».` : g.desc || ''),
      h('h3', {}, `Membres (${g.members.length})`), h('div', { class: 'en-table' }, g.members.map((m) => { const u = T.find(m); return row('c2', [h('b', {}, u?.display || m), h('span', {}, b('Retirer', () => { g.members = g.members.filter((x) => x !== m); if (u && g.sku && u.licVia[g.sku] === g.name) { u.lic = u.lic.filter((k) => k !== g.sku); delete u.licVia[g.sku]; } say(`${u?.display || m} retiré du groupe.`); S.emit('m3-group-del', { group: g.name, upn: m }); }))]); })),
      h('div', { class: 'en-bar' }, inp, b('Ajouter des membres', () => { if (!inp.value) return; g.members.push(inp.value); T.applyGroups(); const u = T.find(inp.value); say(g.sku ? (u.loc ? (u.lic.includes(g.sku) ? `${u.display} ajouté ✓ La licence arrive par le groupe.` : `${u.display} ajouté, mais plus aucune licence disponible : erreur de licence !`) : `${u.display} ajouté, mais sans emplacement d’utilisation : la licence ne peut pas être attribuée.`) : `${u.display} ajouté ✓`); S.emit('m3-group-add', { group: g.name, upn: inp.value }); }, 'primary'))];
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, go, open(upn, t = 'compte') { page = 'users'; sel = upn; tab = t; draw(); S.emit('m3-user', { upn }); }, route(path) { const p = Object.entries(ADM_URL).find(([, x]) => path.startsWith(x.toLowerCase())); go(p ? p[0] : 'home', 'url'); } };
}
const pwd = () => `${['Lune', 'Vélo', 'Pomme', 'Tigre', 'Nuage'][Math.floor(Math.random() * 5)]}${Math.floor(1000 + Math.random() * 8999)}!`;

// ---------- Entra : utilisateurs, MFA, journaux de connexion, accès conditionnel ----------
export const EN_URL = { users: '#view/users', signins: '#view/signins', ca: '#view/conditionalaccess' };
export function m365Entra({ S, T }) {
  let page = 'users', sel = null, utab = 'overview', toast = '', selLog = null, q = '', selCa = null;
  const root = h('div', { class: 'en' });
  const go = (p, via = 'nav') => { page = p; sel = null; selLog = null; selCa = null; toast = ''; draw(); S.emit('m3-page', { site: 'entra', page: p, via }); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '◆ Microsoft Entra'), [['users', '👤 Utilisateurs'], ['signins', '📜 Journaux de connexion'], ['ca', '🚦 Accès conditionnel']].map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, body()));
  }
  const logs = (filter) => { const list = T.signins.filter(filter); return h('div', { class: 'en-table' }, head('c5', ['Date', 'Utilisateur', 'Application', 'Lieu', 'État']), list.length ? list.map((x) => row('c5', [h('span', {}, x.date), h('b', {}, T.find(x.upn)?.display || x.upn), h('span', {}, x.app), h('span', {}, `${x.city}, ${x.country}`), h('span', { class: x.code ? 'bad' : 'ok' }, x.code ? 'Échec' : 'Réussite')], () => { selLog = x.id; draw(); S.emit('m3-signin', { id: x.id, code: x.code, upn: x.upn }); })) : h('p', { class: 'en-empty' }, 'Aucune connexion.')); };
  function body() {
    if (selLog != null) { const x = T.signins.find((s) => s.id === selLog);
      return [h('button', { class: 'en-link', type: 'button', onclick: () => { selLog = null; draw(); } }, '‹ Journaux de connexion'), h('h2', {}, 'Détails de l’activité'), h('dl', { class: 'en-dl' }, [['Date', x.date], ['Utilisateur', `${T.find(x.upn)?.display || x.upn} (${x.upn})`], ['Application', x.app], ['Adresse IP', x.ip], ['Lieu', `${x.city}, ${x.country}`], ['État', x.code ? 'Échec' : 'Réussite'], ['Code d’erreur de connexion', String(x.code)], ['Raison de l’échec', SIGNIN_CODES[x.code] || '—'], ['Authentification multifacteur', x.mfa || '—'], ['Accès conditionnel', x.ca || 'Non appliqué']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', { class: k === 'Raison de l’échec' && x.code ? 'bad' : '' }, v)]))]; }
    if (page === 'users' && sel) return userPage(T.find(sel));
    if (page === 'users') { const inp = h('input', { class: 'en-in', value: q, placeholder: 'Rechercher', 'aria-label': 'Rechercher un utilisateur' });
      return [h('h2', {}, 'Utilisateurs | Tous les utilisateurs'), h('form', { class: 'en-bar', onsubmit: (e) => { e.preventDefault(); q = inp.value.trim(); draw(); } }, inp, h('button', { class: 'en-btn', type: 'submit' }, 'Rechercher')),
        h('div', { class: 'en-table' }, head('c3', ['Nom d’affichage', 'Nom d’utilisateur principal', 'Compte activé']), T.users.filter((u) => !q || (u.display + u.upn).toLowerCase().includes(q.toLowerCase())).map((u) => row('c3', [h('b', {}, u.display), h('span', {}, u.upn), h('span', { class: u.blocked ? 'bad' : 'ok' }, u.blocked ? 'Non' : 'Oui')], () => { sel = u.upn; utab = 'overview'; draw(); S.emit('m3-en-user', { upn: u.upn }); })))]; }
    if (page === 'signins') return [h('h2', {}, 'Journaux de connexion'), h('p', { class: 'en-help' }, 'Touche une ligne pour voir le code d’erreur et la raison.'), logs(() => true)];
    if (page === 'ca') {
      if (selCa) { const c = T.ca.find((x) => x.name === selCa); const st = h('select', { class: 'en-in', 'aria-label': 'Activer la stratégie' }, [['report', 'Rapport seul'], ['on', 'Activé'], ['off', 'Désactivé']].map(([k, t]) => h('option', { value: k, selected: c.state === k }, t)));
        return [h('button', { class: 'en-link', type: 'button', onclick: () => { selCa = null; draw(); } }, '‹ Stratégies'), h('h2', {}, c.name), h('dl', { class: 'en-dl' }, [['Utilisateurs', c.users], ['Exclus', c.excl || 'Aucun'], ['Ressources', c.apps || 'Toutes les ressources'], ['Conditions', c.cond || 'Aucune'], ['Accorder', c.grant]].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
          field('Activer la stratégie', st), b('Enregistrer', () => { c.state = st.value; toast = `Stratégie « ${c.name} » : ${st.options[st.selectedIndex].text} ✓`; T.refresh(); S.emit('m3-ca', { name: c.name, state: c.state }); }, 'primary')]; }
      return [h('h2', {}, 'Accès conditionnel | Stratégies'), h('p', { class: 'en-help' }, 'Une stratégie = SI (qui, quoi, d’où) ALORS (bloquer ou exiger la MFA). « Rapport seul » : on observe sans bloquer.'),
        h('div', { class: 'en-table' }, head('c3', ['Nom de la stratégie', 'État', 'Accorder']), T.ca.map((c) => row('c3', [h('b', {}, c.name), h('span', {}, { on: 'Activé', off: 'Désactivé', report: 'Rapport seul' }[c.state]), h('span', {}, c.grant)], () => { selCa = c.name; draw(); S.emit('m3-ca-open', { name: c.name }); })))];
    }
    return null;
  }
  function userPage(u) {
    if (!u) { sel = null; return null; }
    const tabs = [['overview', 'Vue d’ensemble'], ['auth', 'Méthodes d’authentification'], ['logs', 'Journaux de connexion']];
    let c;
    if (utab === 'overview') c = h('dl', { class: 'en-dl' }, [['Nom d’utilisateur principal', u.upn], ['Compte activé', u.blocked ? 'Non' : 'Oui'], ['Service', u.service || '—'], ['Licences', u.lic.map((k) => SKUS[k]).join(', ') || 'Aucune']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
    else if (utab === 'auth') c = h('div', {}, h('h3', {}, 'Méthodes d’authentification utilisables'), u.mfa.length ? h('ul', {}, u.mfa.map((m) => h('li', {}, m))) : h('p', { class: 'en-empty' }, 'Aucune méthode enregistrée : l’utilisateur devra enregistrer la MFA à sa prochaine connexion.'),
      h('div', { class: 'en-bar' }, b('Exiger un nouvel enregistrement de l’authentification multifacteur', () => { u.mfa = []; u.reRegister = true; toast = `${u.display} devra réenregistrer sa MFA (Authenticator) à la prochaine connexion ✓`; T.refresh(); S.emit('m3-mfa-reset', { upn: u.upn }); }, 'primary'),
        b('Révoquer les sessions', () => { u.sessions = 0; toast = `Sessions de ${u.display} révoquées ✓`; T.refresh(); S.emit('m3-signout', { upn: u.upn, via: 'entra' }); })));
    else c = logs((x) => x.upn === u.upn);
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; draw(); } }, '‹ Tous les utilisateurs'), h('h2', {}, u.display), h('div', { class: 'ms-tabs' }, tabs.map(([id, t]) => h('button', { type: 'button', class: utab === id ? 'on' : '', onclick: () => { utab = id; draw(); S.emit('m3-en-tab', { upn: u.upn, tab: id }); } }, t))), c];
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, go, route(path) { const p = Object.entries(EN_URL).find(([, x]) => path.startsWith(x.toLowerCase())); go(p ? p[0] : 'users', 'url'); } };
}

// ---------- PowerShell : Microsoft Graph ----------
export function graphCmds({ S, T }) {
  let mg = false;
  const need = (io) => { if (!mg) { io.print('Erreur : authentification nécessaire. Lance d’abord Connect-MgGraph.\n'); return false; } return true; };
  const uid = (l) => (l.match(/-userid\s+("?)([^\s"]+)\1/) || [])[2];
  return async (line, l, io, fromPs) => {
    if (!/^(connect-mggraph|get-mguser|revoke-mgusersigninsession|update-mguser|disconnect-mggraph)\b/.test(l)) return false;
    if (!fromPs) { io.print(`'${line.split(' ')[0]}' n’est pas reconnu en tant que commande interne : c’est une commande PowerShell. Ouvre PowerShell.\n`); return true; }
    if (/^connect-mggraph/.test(l)) { await io.wait(600); mg = true; io.print(`Welcome to Microsoft Graph!\nConnecté en tant que technicien@${T.domain} (tenant ${T.onms}).\n`); S.emit('ps-mg', {}); return true; }
    if (/^disconnect-mggraph/.test(l)) { mg = false; io.print('Déconnecté.\n'); return true; }
    if (!need(io)) return true;
    const id = uid(l); const u = id ? T.find(id) : null;
    if (/^get-mguser/.test(l)) {
      if (id && !u) { io.print(`Get-MgUser : Resource '${id}' does not exist.\n`); return true; }
      const list = u ? [u] : T.users;
      io.print('\nDisplayName            UserPrincipalName                  AccountEnabled\n-----------            -----------------                  --------------\n' + list.map((x) => `${x.display.padEnd(23)}${x.upn.padEnd(35)}${!x.blocked}`).join('\n') + '\n');
      S.emit('ps-mguser', { upn: u?.upn }); return true;
    }
    if (!u) { io.print(`Erreur : utilisateur « ${id || '?'} » introuvable. Utilise -UserId adresse@${T.domain}\n`); return true; }
    if (/^revoke-mgusersigninsession/.test(l)) { u.sessions = 0; T.refresh(); io.print('\nValue\n-----\nTrue\n'); S.emit('m3-signout', { upn: u.upn, via: 'ps' }); return true; }
    if (/^update-mguser/.test(l)) {
      if (/-accountenabled:?\s*\$false/.test(l)) { u.blocked = true; T.refresh(); io.print(''); S.emit('m3-block', { upn: u.upn, blocked: true, via: 'ps' }); return true; }
      if (/-accountenabled:?\s*\$true/.test(l)) { u.blocked = false; T.refresh(); io.print(''); S.emit('m3-block', { upn: u.upn, blocked: false, via: 'ps' }); return true; }
      if (/-passwordprofile/.test(l)) { const must = /forcechangepasswordnextsignin\s*=\s*\$true/.test(l); u.mustChange = must; u.extra.pwdExpired = false; T.refresh(); io.print(''); S.emit('m3-reset', { upn: u.upn, mustChange: must, via: 'ps' }); return true; }
      if (/-usagelocation\s+fr/.test(l)) { u.loc = 'France'; T.refresh(); io.print(''); S.emit('m3-loc', { upn: u.upn }); return true; }
      io.print('Update-MgUser : précise ce qu’il faut changer (-AccountEnabled:$false, -PasswordProfile @{…}).\n'); return true;
    }
    return false;
  };
}
