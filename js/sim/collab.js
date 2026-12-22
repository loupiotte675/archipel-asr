// Teams et SharePoint simulés (île Microsoft 365) : le centre d'administration Teams (équipes, membres, invités,
// accès invité), SharePoint (sites, autorisations, bibliothèque, partage, versions, corbeille, dossier protégé) et
// les commandes PowerShell Teams. Tout est inventé.
//
// T.teams = [{ name, privacy, owners[], members[], guests[], site }]   T.sites = [{ id, name, owners[], members[], visitors[], files[], folders[], locked[] }]
// Évènements : t-team-add { name, privacy, owner, via }  t-member { team, upn, role, via }  t-guest { team, mail, ok, why }
//   t-guestset { on }  t-team { name }  sp-site { id }  sp-perm { site, group, upn }  sp-share { site, file, kind, who, edit }
//   sp-versions { file }  sp-restore { site, file, version }  sp-recycle { site, file }  sp-lock { site, folder }  ps-teams {}
import { h } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: `en-tr ${cls}`, type: onclick ? 'button' : null, onclick }, cells);
const head = (cls, names) => h('div', { class: `en-tr head ${cls}` }, names.map((x) => h('span', {}, x)));
const field = (label, input) => h('label', { class: 'ms-f' }, h('span', {}, label), input);
const inp = (o = {}) => h('input', { class: 'en-in', autocomplete: 'off', ...o });
export const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function addTeam(T, name, privacy, owner, members = []) {
  T.teams ||= []; T.sites ||= [];
  const team = { name, privacy, owners: [owner], members: [...members], guests: [], site: slug(name) };
  T.teams.push(team); T.groups.push({ name, type: 'm365', mail: `${slug(name)}@${T.domain}`, members: [owner, ...members], team: true });
  T.sites.push({ id: slug(name), name, owners: [owner], members: [...members], visitors: [], files: [], folders: ['Général'], locked: [] });
  return team;
}
const userOpts = (T, ex = []) => T.users.filter((u) => u.kind === 'user' && !ex.includes(u.upn)).map((u) => h('option', { value: u.upn }, u.display));

// ---------- Centre d'administration Teams ----------
export const TEAMS_URL = { teams: '#/teams', guest: '#/orgwidesettings/guestaccess' };
export function teamsAdmin({ S, T }) {
  let page = 'teams', sel = null, toast = '', form = false;
  T.teams ||= []; T.guestOn ??= false;
  const root = h('div', { class: 'en ms-teams' });
  const go = (p, via = 'nav') => { page = p; sel = null; toast = ''; form = false; draw(); S.emit('m3-page', { site: 'teams', page: p, via }); };
  const say = (x) => { toast = x; T.refresh(); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '💬 Centre d’administration Teams'), [['teams', '👥 Gérer les équipes'], ['guest', '⚙ Paramètres › Accès invité']].map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, body()));
  }
  function body() {
    if (page === 'guest') { const c = h('input', { type: 'checkbox', checked: T.guestOn, 'aria-label': 'Accès invité' });
      return [h('h2', {}, 'Paramètres à l’échelle de l’organisation › Accès invité'), h('p', { class: 'en-help' }, 'Autoriser des personnes extérieures (partenaires, clients) dans les équipes. Elles ne voient que les équipes où on les invite.'), h('label', { class: 'wcheck' }, c, ' Autoriser l’accès invité dans Teams'), b('Enregistrer', () => { T.guestOn = c.checked; say(c.checked ? 'Accès invité activé ✓' : 'Accès invité désactivé.'); S.emit('t-guestset', { on: c.checked }); }, 'primary')]; }
    if (form) { const n = inp({ 'aria-label': 'Nom de l’équipe' }); const p = h('select', { class: 'en-in', 'aria-label': 'Confidentialité' }, h('option', { value: 'private' }, 'Privée (sur invitation)'), h('option', { value: 'public' }, 'Publique (tout le monde peut entrer)')); const o = h('select', { class: 'en-in', 'aria-label': 'Propriétaire' }, h('option', { value: '' }, '— choisir —'), userOpts(T));
      return [h('button', { class: 'en-link', type: 'button', onclick: () => { form = false; draw(); } }, '‹ Équipes'), h('h2', {}, 'Ajouter une équipe'), field('Nom', n), field('Confidentialité', p), field('Propriétaire', o),
        b('Appliquer', () => { const name = n.value.trim(); if (!name || !o.value) { say('Donne un nom et un propriétaire.'); return; } if (T.teams.some((x) => x.name.toLowerCase() === name.toLowerCase())) { say('Cette équipe existe déjà.'); return; } addTeam(T, name, p.value, o.value); form = false; sel = name; say(`Équipe « ${name} » créée ✓ (avec son groupe Microsoft 365 et son site SharePoint)`); S.emit('t-team-add', { name, privacy: p.value, owner: o.value, via: 'tac' }); }, 'primary')]; }
    if (sel) return teamPanel(T.teams.find((x) => x.name === sel));
    return [h('h2', {}, 'Gérer les équipes'), h('div', { class: 'en-bar' }, b('＋ Ajouter', () => { form = true; draw(); }, 'primary')),
      h('div', { class: 'en-table' }, head('c4', ['Nom', 'Confidentialité', 'Membres', 'Invités']), T.teams.length ? T.teams.map((x) => row('c4', [h('b', {}, x.name), h('span', {}, x.privacy === 'private' ? 'Privée' : 'Publique'), h('span', {}, String(x.owners.length + x.members.length)), h('span', {}, String(x.guests.length))], () => { sel = x.name; draw(); S.emit('t-team', { name: x.name }); })) : h('p', { class: 'en-empty' }, 'Aucune équipe.'))];
  }
  function teamPanel(x) {
    if (!x) { sel = null; return body(); }
    const who = h('select', { class: 'en-in', 'aria-label': 'Ajouter un membre' }, h('option', { value: '' }, '— choisir —'), userOpts(T, [...x.owners, ...x.members])); const role = h('select', { class: 'en-in', 'aria-label': 'Rôle' }, h('option', { value: 'member' }, 'Membre'), h('option', { value: 'owner' }, 'Propriétaire'));
    const g = inp({ 'aria-label': 'Adresse de l’invité', placeholder: 'prenom@partenaire.example' });
    const line = (upn, r) => row('c2', [h('b', {}, T.find(upn)?.display || upn), h('span', {}, r)]);
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; draw(); } }, '‹ Équipes'), h('h2', {}, x.name, h('small', {}, `  ${x.privacy === 'private' ? 'Privée' : 'Publique'} · site /sites/${x.site}`)),
      h('h3', {}, 'Membres'), h('div', { class: 'en-table' }, x.owners.map((u) => line(u, 'Propriétaire')), x.members.map((u) => line(u, 'Membre')), x.guests.map((m) => line(m, 'Invité'))),
      h('div', { class: 'en-bar' }, who, role, b('Ajouter', () => { if (!who.value) return; (role.value === 'owner' ? x.owners : x.members).push(who.value); T.groups.find((gg) => gg.name === x.name)?.members.push(who.value); T.sites.find((s) => s.id === x.site)?.[role.value === 'owner' ? 'owners' : 'members'].push(who.value); say(`${T.find(who.value).display} ajouté ✓`); S.emit('t-member', { team: x.name, upn: who.value, role: role.value, via: 'tac' }); }, 'primary')),
      h('div', { class: 'ms-card' }, h('b', {}, 'Ajouter un invité (personne extérieure)'), h('div', { class: 'en-bar' }, g, b('Ajouter', () => { const m = g.value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[a-z]+$/.test(m)) { say('Tape une adresse e-mail complète.'); return; }
        if (!T.guestOn) { say('⚠ Impossible : l’accès invité est désactivé pour l’organisation (Paramètres › Accès invité).'); S.emit('t-guest', { team: x.name, mail: m, ok: false, why: 'off' }); return; }
        if (!x.guests.includes(m)) x.guests.push(m); const site = T.sites.find((s) => s.id === x.site); if (site && !site.members.includes(m)) site.members.push(m); say(`${m} est invité ✓ Il reçoit un mail pour rejoindre l’équipe.`); S.emit('t-guest', { team: x.name, mail: m, ok: true }); }, 'primary')))];
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, go, route(path) { const p = Object.entries(TEAMS_URL).find(([, x]) => path.startsWith(x.toLowerCase())); go(p ? p[0] : 'teams', 'url'); } };
}

// ---------- SharePoint ----------
export function sharepoint({ S, T }) {
  let site = null, view = 'docs', toast = '', dlg = null, folder = null;
  T.sites ||= [];
  const root = h('div', { class: 'en ms-sp' });
  const say = (x) => { toast = x; T.refresh(); };
  const open = (id, v = 'docs', via = 'nav') => { site = id; view = v; dlg = null; toast = ''; folder = null; draw(); S.emit('sp-site', { id, view: v, via }); };
  function draw() {
    const s = T.sites.find((x) => x.id === site);
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '🗂 SharePoint'), h('button', { type: 'button', class: !s ? 'on' : '', onclick: () => { site = null; draw(); } }, '🏠 Accueil · Sites'),
      s ? [['docs', '📄 Documents'], ['perms', '🔐 Paramètres › Autorisations'], ['bin', '🗑 Corbeille']].map(([id, t]) => h('button', { type: 'button', class: view === id ? 'on' : '', onclick: () => { view = id; dlg = null; folder = null; toast = ''; draw(); S.emit('sp-view', { site: s.id, view: id }); } }, t)) : null);
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, s ? siteBody(s) : home()));
  }
  const home = () => [h('h2', {}, 'Sites SharePoint'), h('div', { class: 'en-table' }, head('c2', ['Site', 'Adresse']), T.sites.map((x) => row('c2', [h('b', {}, x.name), h('span', {}, `entreprise.sharepoint.com/sites/${x.id}`)], () => open(x.id))))];
  function siteBody(s) {
    if (view === 'perms') { const grp = [['owners', 'Propriétaires', 'Contrôle total'], ['members', 'Membres', 'Modification'], ['visitors', 'Visiteurs', 'Lecture']];
      return [h('h2', {}, `${s.name} › Autorisations du site`), h('p', { class: 'en-help' }, 'Trois groupes : Propriétaires (contrôle total), Membres (modifier), Visiteurs (lire seulement). On ajoute les personnes au bon groupe.'),
        grp.map(([k, name, lvl]) => { const who = h('select', { class: 'en-in', 'aria-label': `Ajouter à ${name}` }, h('option', { value: '' }, '— ajouter —'), userOpts(T, s[k]));
          return h('div', { class: 'ms-card' }, h('b', {}, `${name} de ${s.name} (${lvl})`), h('small', {}, s[k].map((u) => T.find(u)?.display || u).join(', ') || 'Personne'), h('div', { class: 'en-bar' }, who, b('Ajouter', () => { if (!who.value) return; ['owners', 'members', 'visitors'].forEach((g) => { s[g] = s[g].filter((u) => u !== who.value); }); s[k].push(who.value); say(`${T.find(who.value).display} → ${name} (${lvl}) ✓`); S.emit('sp-perm', { site: s.id, group: k, upn: who.value }); }))); })]; }
    if (view === 'bin') { const del = s.files.filter((f) => f.deleted);
      return [h('h2', {}, `${s.name} › Corbeille`), h('p', { class: 'en-help' }, 'Les fichiers supprimés restent 93 jours.'), h('div', { class: 'en-table' }, head('c3', ['Nom', 'Supprimé par', '']), del.length ? del.map((f) => row('c3', [h('b', {}, f.name), h('span', {}, f.delBy || '—'), h('span', {}, b('Restaurer', () => { f.deleted = false; say(`« ${f.name} » restauré ✓`); S.emit('sp-recycle', { site: s.id, file: f.name }); }, 'primary'))])) : h('p', { class: 'en-empty' }, 'La corbeille est vide.'))]; }
    // Documents
    const here = s.files.filter((f) => !f.deleted && (f.folder || null) === folder);
    let d = null;
    if (dlg?.k === 'share') { const f = dlg.f; const kind = h('select', { class: 'en-in', 'aria-label': 'Qui peut utiliser le lien' }, h('option', { value: 'org' }, 'Personnes de Entreprise'), h('option', { value: 'people' }, 'Personnes spécifiques'), h('option', { value: 'anyone' }, 'Tout le monde (lien anonyme)')); const who = inp({ 'aria-label': 'Personnes', placeholder: 'adresse(s)' }); const edit = h('select', { class: 'en-in', 'aria-label': 'Autorisation' }, h('option', { value: 'view' }, 'Peut afficher'), h('option', { value: 'edit' }, 'Peut modifier'));
      d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, `Partager « ${f.name} »`), field('Qui peut utiliser le lien', kind), field('Personnes (pour « spécifiques »)', who), field('Autorisation', edit), h('div', { class: 'en-bar' }, b('Envoyer', () => { if (kind.value === 'people' && !who.value.trim()) { say('Indique la ou les personnes.'); return; } f.shares = [...(f.shares || []), { kind: kind.value, who: who.value.trim().toLowerCase(), edit: edit.value === 'edit' }]; dlg = null; say(kind.value === 'anyone' ? '⚠ Lien anonyme créé : n’importe qui avec le lien peut ouvrir le fichier !' : `Lien envoyé ✓ (${edit.value === 'edit' ? 'modification' : 'lecture seule'})`); S.emit('sp-share', { site: s.id, file: f.name, kind: kind.value, who: who.value.trim().toLowerCase(), edit: edit.value === 'edit' }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); }))); }
    if (dlg?.k === 'ver') { const f = dlg.f; d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, `Historique des versions · ${f.name}`), h('div', { class: 'en-table' }, head('c4', ['Version', 'Modifié le', 'Par', '']), f.versions.map((x, i) => row('c4', [h('b', {}, x.v), h('span', {}, x.date), h('span', {}, x.by), h('span', {}, i === 0 ? 'Actuelle' : b('Restaurer', () => { f.versions.unshift({ v: `${(parseFloat(f.versions[0].v) + 1).toFixed(1)}`, date: '22/12 à l’instant', by: 'Technicien', from: x.v }); dlg = null; say(`Version ${x.v} restaurée ✓ (elle devient la version actuelle)`); S.emit('sp-restore', { site: s.id, file: f.name, version: x.v }); }))]))), b('Fermer', () => { dlg = null; draw(); })); }
    if (dlg?.k === 'lock') { const fo = dlg.f; d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, `Gérer l’accès · dossier « ${fo} »`), h('p', {}, 'Arrêter l’héritage : le dossier n’a plus les droits du site. Seuls les Propriétaires gardent l’accès.'), h('div', { class: 'en-bar' }, b('Arrêter l’héritage (propriétaires seulement)', () => { if (!s.locked.includes(fo)) s.locked.push(fo); dlg = null; say(`Dossier « ${fo} » réservé aux propriétaires ✓`); S.emit('sp-lock', { site: s.id, folder: fo }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); }))); }
    const nf = inp({ 'aria-label': 'Nouveau dossier' });
    return [h('h2', {}, `${s.name} › Documents${folder ? ` › ${folder}` : ''}`), folder ? b('‹ Documents', () => { folder = null; dlg = null; draw(); }) : h('div', { class: 'en-bar' }, nf, b('＋ Nouveau dossier', () => { const n = nf.value.trim(); if (!n || s.folders.includes(n)) return; s.folders.push(n); say(`Dossier « ${n} » créé ✓`); S.emit('sp-folder', { site: s.id, folder: n }); })), d,
      h('div', { class: 'en-table' }, head('c3', ['Nom', 'Modifié', '']), !folder ? s.folders.map((fo) => row('c3', [h('b', {}, `📁 ${fo}${s.locked.includes(fo) ? ' 🔒' : ''}`), h('span', {}, ''), h('span', {}, b('Ouvrir', () => { folder = fo; dlg = null; draw(); }), b('Gérer l’accès', () => { dlg = { k: 'lock', f: fo }; draw(); }))])) : null,
        here.map((f) => row('c3', [h('b', {}, `📄 ${f.name}`), h('span', {}, `${f.versions[0].date} · ${f.versions[0].by}`), h('span', {}, b('Partager', () => { dlg = { k: 'share', f }; draw(); }), b('Historique des versions', () => { dlg = { k: 'ver', f }; draw(); S.emit('sp-versions', { file: f.name }); }))])))];
  }
  T.subs.add(draw);
  draw();
  // Adresses : /sites/<id> ; /sites/<id>/_layouts/15/user.aspx (autorisations) ; /sites/<id>/_layouts/15/recyclebin.aspx
  return { el: root, refresh: draw, open, route(path) { const m = path.match(/^sites\/([a-z0-9]+)(\/.*)?$/); if (!m || !T.sites.some((x) => x.id === m[1])) { site = null; draw(); return; } open(m[1], /user\.aspx/.test(m[2] || '') ? 'perms' : /recyclebin/.test(m[2] || '') ? 'bin' : 'docs', 'url'); } };
}

// ---------- PowerShell Teams ----------
export function teamsCmds({ S, T }) {
  let on = false;
  const arg = (line, name) => { const m = line.match(new RegExp(`-${name}\\s+(?:"([^"]+)"|'([^']+)'|(\\S+))`, 'i')); return m ? (m[1] || m[2] || m[3]) : null; };
  return async (line, l, io, fromPs) => {
    if (!/^(connect-microsoftteams|new-team|add-teamuser|get-team)\b/.test(l)) return false;
    if (!fromPs) { io.print('Commande PowerShell : ouvre PowerShell.\n'); return true; }
    if (/^connect-microsoftteams/.test(l)) { await io.wait(600); on = true; io.print(`\nAccount                     Environment Tenant\n-------                     ----------- ------\ntechnicien@${T.domain}   AzureCloud  ${T.onms}\n`); S.emit('ps-teams', {}); return true; }
    if (!on) { io.print('Erreur : lance d’abord Connect-MicrosoftTeams.\n'); return true; }
    T.teams ||= [];
    if (/^get-team/.test(l)) { io.print('\nGroupId                               DisplayName\n-------                               -----------\n' + T.teams.map((x) => `${(x.id ||= crypto.randomUUID?.() || String(Math.random()).slice(2)).padEnd(38)}${x.name}`).join('\n') + '\n'); return true; }
    if (/^new-team/.test(l)) { const name = arg(line, 'DisplayName'); const owner = (arg(line, 'Owner') || '').toLowerCase(); const vis = (arg(line, 'Visibility') || 'Private').toLowerCase() === 'public' ? 'public' : 'private';
      if (!name || !T.find(owner)) { io.print('New-Team : précise -DisplayName "…" et -Owner adresse@entreprise.fr\n'); return true; }
      const x = addTeam(T, name, vis, T.find(owner).upn); x.id = `${Math.random().toString(16).slice(2, 10)}-1a2b-4c3d-8e9f-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`; T.refresh();
      io.print(`\nGroupId                               DisplayName  Visibility\n-------                               -----------  ----------\n${x.id}  ${name}  ${vis === 'private' ? 'Private' : 'Public'}\n`); S.emit('t-team-add', { name, privacy: vis, owner: T.find(owner).upn, via: 'ps' }); return true; }
    if (/^add-teamuser/.test(l)) { const gid = arg(line, 'GroupId'); const x = T.teams.find((t) => t.id === gid || t.name.toLowerCase() === (gid || '').toLowerCase()); const u = T.find((arg(line, 'User') || '').toLowerCase()); const role = (arg(line, 'Role') || 'Member').toLowerCase() === 'owner' ? 'owner' : 'member';
      if (!x) { io.print(`Add-TeamUser : équipe « ${gid} » introuvable (utilise le GroupId affiché par New-Team ou Get-Team).\n`); return true; } if (!u) { io.print('Add-TeamUser : utilisateur introuvable.\n'); return true; }
      (role === 'owner' ? x.owners : x.members).push(u.upn); T.groups.find((g) => g.name === x.name)?.members.push(u.upn); T.sites.find((s) => s.id === x.site)?.[role === 'owner' ? 'owners' : 'members'].push(u.upn); T.refresh(); io.print(''); S.emit('t-member', { team: x.name, upn: u.upn, role, via: 'ps' }); return true; }
    return false;
  };
}
