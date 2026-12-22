// Exchange Online simulé (en français) : le centre d'administration Exchange (boîtes aux lettres, délégation, adresses,
// transfert, conversion en boîte partagée, groupes et listes de distribution, ressources/salles) et les commandes
// PowerShell Exchange Online. Il travaille sur le même tenant que m365.js. Tout est inventé.
//
// Une boîte = une entrée de T.users (kind 'user' | 'shared' | 'room' | 'equip') avec u.box = { full[], sendAs[], behalf[], fwd, keep, cap, auto }.
// Évènements (S.emit) :
//   m3-page { site: 'exo', page, via }   x-box { upn }   x-tab { upn, tab }   x-err { why, addr, by }
//   x-deleg { upn, right: 'full'|'sendas'|'behalf', who, on, via }   x-alias { upn, alias, via }
//   x-shared-add { upn, name, via }   x-room-add { upn, name, kind, cap, auto, via }   x-room { upn, cap, auto, via }
//   x-convert { upn, via }   x-fwd { upn, to, keep, via }   x-dl-add { name, mail, via }   x-dl-del { name, via }
//   x-dl-member { group, upn, on, via }   x-group { name }   ps-exo {}
import { h } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: `en-tr ${cls}`, type: onclick ? 'button' : null, onclick }, cells);
const head = (cls, names) => h('div', { class: `en-tr head ${cls}` }, names.map((x) => h('span', {}, x)));
const field = (label, input) => h('label', { class: 'ms-f' }, h('span', {}, label), input);
export const BOX_TYPE = { user: 'Utilisateur', shared: 'Partagée', room: 'Salle', equip: 'Équipement' };
const RIGHTS = [['full', 'Accès total', 'Ouvrir la boîte et lire tous ses mails.'], ['sendas', 'Envoyer en tant que', 'Envoyer un mail qui semble venir de la boîte elle-même.'], ['behalf', 'Envoyer de la part de', 'Envoyer « X de la part de Y » : on voit qui a écrit.']];
export const EXO_URL = { mailboxes: '#/mailboxes', groups: '#/groups', resources: '#/resources', trace: '#/messagetrace', rules: '#/transportrules' };
const EXO_PAGES = [['mailboxes', '📬 Boîtes aux lettres'], ['groups', '👥 Groupes'], ['resources', '🏢 Ressources'], ['trace', '🔎 Suivi des messages'], ['rules', '📏 Règles']];

export const mbox = (u) => (u.box = Object.assign({ full: [], sendAs: [], behalf: [], fwd: '', keep: true, cap: 0, auto: false, automap: {} }, u.box || {}));
export const boxes = (T) => T.users.filter((u) => ['user', 'shared', 'room', 'equip'].includes(u.kind) && (u.kind !== 'user' || u.lic.length));
// Une adresse est-elle déjà prise (boîte, alias ou groupe) ?
export const taken = (T, addr) => { const a = addr.toLowerCase(); const u = T.find(a); if (u) return u.display; const g = T.groups.find((x) => x.mail === a); return g ? `le groupe « ${g.name} »` : null; };
export function addShared(T, name, login, kind = 'shared') {
  const u = T.addUser({ first: name, last: '', display: name, login, lic: [], kind, service: '', sessions: 0, mfa: [] });
  mbox(u); return u;
}
export function setDeleg(T, u, right, who, on) {
  const k = { full: 'full', sendas: 'sendAs', behalf: 'behalf' }[right]; const list = mbox(u)[k];
  if (on && !list.includes(who)) list.push(who); if (!on) u.box[k] = list.filter((x) => x !== who);
}

export function exoAdmin({ S, T, pages = EXO_PAGES.map((p) => p[0]), extra = {} }) {
  let page = 'mailboxes', sel = null, tab = 'general', toast = '', form = null, selG = null, q = '', confirm = null;
  const root = h('div', { class: 'en ms-exo' });
  const go = (p, via = 'nav') => { page = p; sel = null; tab = 'general'; toast = ''; form = null; selG = null; confirm = null; draw(); S.emit('m3-page', { site: 'exo', page: p, via }); };
  const say = (t) => { toast = t; T.refresh(); };
  const err = (why, addr, by) => { toast = `⚠ Impossible : l’adresse ${addr} est déjà utilisée par ${by}.`; T.refresh(); S.emit('x-err', { why, addr, by }); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '✉ Centre d’administration Exchange'), EXO_PAGES.filter(([id]) => pages.includes(id)).map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, body()));
  }
  const userOpts = (exclude = []) => T.users.filter((u) => u.kind === 'user' && !exclude.includes(u.upn)).map((u) => h('option', { value: u.upn }, u.display));
  function body() {
    if (extra[page]) return extra[page]({ say, draw });
    if (page === 'mailboxes') {
      if (form === 'shared') return sharedForm();
      if (sel) return boxPanel(T.find(sel));
      const inp = h('input', { class: 'en-in', value: q, placeholder: 'Rechercher', 'aria-label': 'Rechercher une boîte' });
      const list = boxes(T).filter((u) => !q || (u.display + u.upn).toLowerCase().includes(q.toLowerCase()));
      return [h('h2', {}, 'Gérer les boîtes aux lettres'), h('div', { class: 'en-bar' }, b('＋ Ajouter une boîte aux lettres partagée', () => { form = 'shared'; draw(); }, 'primary')),
        h('form', { class: 'en-bar', onsubmit: (e) => { e.preventDefault(); q = inp.value.trim(); draw(); } }, inp, h('button', { class: 'en-btn', type: 'submit' }, 'Rechercher')),
        h('div', { class: 'en-table' }, head('c3', ['Nom d’affichage', 'Adresse e-mail', 'Type']), list.map((u) => row('c3', [h('b', {}, u.display), h('span', {}, u.upn), h('span', {}, BOX_TYPE[u.kind])], () => { sel = u.upn; tab = 'general'; draw(); S.emit('x-box', { upn: u.upn }); })))];
    }
    if (page === 'resources') {
      if (form === 'room') return roomForm();
      if (sel) return boxPanel(T.find(sel));
      const list = T.users.filter((u) => u.kind === 'room' || u.kind === 'equip');
      return [h('h2', {}, 'Ressources'), h('p', { class: 'en-help' }, 'Une salle ou un équipement a sa propre boîte : on la réserve en l’invitant à une réunion.'), h('div', { class: 'en-bar' }, b('＋ Ajouter une ressource', () => { form = 'room'; draw(); }, 'primary')),
        h('div', { class: 'en-table' }, head('c3', ['Nom', 'Adresse e-mail', 'Capacité']), list.length ? list.map((u) => row('c3', [h('b', {}, u.display), h('span', {}, u.upn), h('span', {}, mbox(u).cap ? String(u.box.cap) : '—')], () => { sel = u.upn; tab = 'booking'; draw(); S.emit('x-box', { upn: u.upn }); })) : h('p', { class: 'en-empty' }, 'Aucune ressource.'))];
    }
    if (page === 'groups') {
      if (form === 'dl') return dlForm();
      if (selG) return groupPanel(T.groups.find((g) => g.name === selG));
      return [h('h2', {}, 'Groupes'), h('div', { class: 'en-bar' }, b('＋ Ajouter un groupe', () => { form = 'dl'; draw(); }, 'primary')),
        h('div', { class: 'en-table' }, head('c4', ['Nom', 'Adresse e-mail', 'Type', 'Membres']), T.groups.filter((g) => g.type !== 'sec').map((g) => row('c4', [h('b', {}, g.name), h('span', {}, g.mail || '—'), h('span', {}, { m365: 'Microsoft 365', dl: 'Liste de distribution' }[g.type]), h('span', {}, String(g.members.length))], () => { selG = g.name; confirm = null; draw(); S.emit('x-group', { name: g.name }); })))];
    }
    return h('p', { class: 'en-empty' }, 'Rien à faire ici pour cette mission.');
  }
  function sharedForm() {
    const n = h('input', { class: 'en-in', 'aria-label': 'Nom d’affichage' }), a = h('input', { class: 'en-in', 'aria-label': 'Adresse e-mail' });
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { form = null; draw(); } }, '‹ Boîtes aux lettres'), h('h2', {}, 'Ajouter une boîte aux lettres partagée'), h('p', { class: 'en-help' }, 'Une boîte partagée n’a pas besoin de licence (jusqu’à 50 Go) et personne ne s’y connecte directement : on donne des droits aux membres.'),
      field('Nom d’affichage', n), field('Adresse e-mail', h('div', { class: 'en-bar' }, a, h('span', {}, `@${T.domain}`))),
      b('Créer', () => { const login = a.value.trim().toLowerCase().replace(/@.*/, ''); const name = n.value.trim(); if (!name || !/^[a-z0-9._-]+$/.test(login)) { say('Remplis le nom d’affichage et l’adresse (lettres, chiffres, point).'); return; }
        const addr = `${login}@${T.domain}`; const by = taken(T, addr); if (by) { err('taken', addr, by); return; }
        const u = addShared(T, name, login); form = null; sel = u.upn; tab = 'deleg'; say(`Boîte partagée ${addr} créée ✓ Ajoute maintenant les membres (Délégation).`); S.emit('x-shared-add', { upn: u.upn, name, via: 'eac' }); }, 'primary')];
  }
  function roomForm() {
    const k = h('select', { class: 'en-in', 'aria-label': 'Type de ressource' }, h('option', { value: 'room' }, 'Salle'), h('option', { value: 'equip' }, 'Équipement'));
    const n = h('input', { class: 'en-in', 'aria-label': 'Nom' }), a = h('input', { class: 'en-in', 'aria-label': 'Adresse e-mail' }), c = h('input', { class: 'en-in', type: 'number', min: 0, 'aria-label': 'Capacité' });
    const auto = h('input', { type: 'checkbox', 'aria-label': 'Accepter automatiquement' });
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { form = null; draw(); } }, '‹ Ressources'), h('h2', {}, 'Ajouter une ressource'), field('Type de ressource', k), field('Nom', n), field('Adresse e-mail', h('div', { class: 'en-bar' }, a, h('span', {}, `@${T.domain}`))), field('Capacité', c),
      h('label', { class: 'wcheck' }, auto, ' Accepter ou refuser automatiquement les demandes de réservation'),
      b('Créer', () => { const login = a.value.trim().toLowerCase().replace(/@.*/, ''); const name = n.value.trim(); if (!name || !/^[a-z0-9._-]+$/.test(login)) { say('Remplis le nom et l’adresse.'); return; }
        const addr = `${login}@${T.domain}`; const by = taken(T, addr); if (by) { err('taken', addr, by); return; }
        const u = addShared(T, name, login, k.value); Object.assign(u.box, { cap: +c.value || 0, auto: auto.checked }); form = null; say(`Ressource « ${name} » créée ✓`); S.emit('x-room-add', { upn: u.upn, name, kind: k.value, cap: u.box.cap, auto: u.box.auto, via: 'eac' }); }, 'primary')];
  }
  function dlForm() {
    const n = h('input', { class: 'en-in', 'aria-label': 'Nom du groupe' }), a = h('input', { class: 'en-in', 'aria-label': 'Adresse du groupe' });
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { form = null; draw(); } }, '‹ Groupes'), h('h2', {}, 'Ajouter une liste de distribution'), h('p', { class: 'en-help' }, 'Une liste de distribution : un mail envoyé à son adresse arrive chez chaque membre. Pas de boîte commune.'), field('Nom du groupe', n), field('Adresse du groupe', h('div', { class: 'en-bar' }, a, h('span', {}, `@${T.domain}`))),
      b('Créer', () => { const login = a.value.trim().toLowerCase().replace(/@.*/, ''); const name = n.value.trim(); if (!name || !login) return; const addr = `${login}@${T.domain}`; const by = taken(T, addr); if (by) { err('taken', addr, by); return; }
        T.groups.push({ name, type: 'dl', mail: addr, members: [] }); form = null; selG = name; say(`Liste ${addr} créée ✓`); S.emit('x-dl-add', { name, mail: addr, via: 'eac' }); }, 'primary')];
  }
  function groupPanel(g) {
    if (!g) { selG = null; return body(); }
    const inp = h('select', { class: 'en-in', 'aria-label': 'Ajouter un membre' }, h('option', { value: '' }, '— choisir —'), userOpts(g.members));
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { selG = null; draw(); } }, '‹ Groupes'), h('h2', {}, g.name, h('small', {}, `  ${g.mail || ''}`)),
      h('div', { class: 'en-bar' }, b('🗑 Supprimer le groupe', () => { confirm = g.name; draw(); }, 'bad')),
      confirm === g.name ? h('div', { class: 'en-confirm' }, h('b', {}, `Supprimer « ${g.name} » ?`), h('p', {}, `L’adresse ${g.mail || ''} sera libérée.`), h('div', { class: 'en-bar' }, b('Supprimer', () => { T.groups = T.groups.filter((x) => x !== g); selG = null; confirm = null; say(`Groupe « ${g.name} » supprimé ✓ L’adresse ${g.mail || ''} est libre.`); S.emit('x-dl-del', { name: g.name, via: 'eac' }); }, 'primary'), b('Annuler', () => { confirm = null; draw(); }))) : null,
      h('h3', {}, `Membres (${g.members.length})`), h('div', { class: 'en-table' }, g.members.map((m) => row('c2', [h('b', {}, T.find(m)?.display || m), h('span', {}, b('Retirer', () => { g.members = g.members.filter((x) => x !== m); say('Membre retiré.'); S.emit('x-dl-member', { group: g.name, upn: m, on: false, via: 'eac' }); }))]))),
      h('div', { class: 'en-bar' }, inp, b('Ajouter', () => { if (!inp.value) return; g.members.push(inp.value); say('Membre ajouté ✓'); S.emit('x-dl-member', { group: g.name, upn: inp.value, on: true, via: 'eac' }); }, 'primary'))];
  }
  function boxPanel(u) {
    if (!u) { sel = null; return body(); }
    mbox(u);
    const res = u.kind === 'room' || u.kind === 'equip';
    const tabs = [['general', 'Général'], ['deleg', 'Délégation'], ['mail', 'Adresses e-mail'], res ? ['booking', 'Réservation'] : ['other', 'Autres']];
    let c;
    if (tab === 'general') c = h('dl', { class: 'en-dl' }, [['Nom d’affichage', u.display], ['Adresse principale', u.upn], ['Type de boîte', BOX_TYPE[u.kind]], ['Licence', u.lic.length ? 'Oui' : 'Aucune (pas besoin pour une boîte partagée ou une salle)'], ['Taille', '3,4 Go sur ' + (u.kind === 'user' ? '100 Go' : '50 Go')]].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
    else if (tab === 'deleg') c = h('div', {}, RIGHTS.map(([id, name, desc]) => { const key = { full: 'full', sendas: 'sendAs', behalf: 'behalf' }[id]; const inp = h('select', { class: 'en-in', 'aria-label': name }, h('option', { value: '' }, '— ajouter un membre —'), userOpts([...u.box[key], u.upn]));
      return h('div', { class: 'ms-card' }, h('b', {}, name), h('small', {}, desc), u.box[key].length ? u.box[key].map((m) => h('div', { class: 'en-bar' }, h('span', {}, T.find(m)?.display || m), b('Retirer', () => { setDeleg(T, u, id, m, false); say(`${T.find(m)?.display} : « ${name} » retiré.`); S.emit('x-deleg', { upn: u.upn, right: id, who: m, on: false, via: 'eac' }); }))) : h('small', { class: 'en-empty' }, 'Personne.'),
        h('div', { class: 'en-bar' }, inp, b('Ajouter', () => { if (!inp.value) return; setDeleg(T, u, id, inp.value, true); say(`${T.find(inp.value)?.display} : « ${name} » ✓${id === 'full' ? ' La boîte apparaîtra toute seule dans son Outlook (mappage automatique).' : ''}`); S.emit('x-deleg', { upn: u.upn, right: id, who: inp.value, on: true, via: 'eac' }); }))); }));
    else if (tab === 'mail') { const al = h('input', { class: 'en-in', 'aria-label': 'Nouvelle adresse' });
      c = h('div', {}, h('p', {}, h('b', {}, 'SMTP (principale) : '), u.upn), u.aliases.length ? u.aliases.map((a) => h('p', {}, 'smtp : ', a)) : h('p', { class: 'en-help' }, 'Aucune autre adresse.'),
        field('Ajouter une adresse e-mail', h('div', { class: 'en-bar' }, al, h('span', {}, `@${T.domain}`), b('Ajouter', () => { const a = `${al.value.trim().toLowerCase().replace(/@.*/, '')}@${T.domain}`; if (!/^[a-z0-9._-]+@/.test(a)) return; const by = taken(T, a); if (by) { err('taken', a, by); return; } u.aliases.push(a); say(`Adresse ${a} ajoutée ✓ Les mails envoyés à ${a} arrivent dans cette boîte.`); S.emit('x-alias', { upn: u.upn, alias: a, via: 'eac' }); }, 'primary')))); }
    else if (tab === 'booking') { const cap = h('input', { class: 'en-in', type: 'number', min: 0, value: u.box.cap || '', 'aria-label': 'Capacité' }); const auto = h('input', { type: 'checkbox', checked: u.box.auto, 'aria-label': 'Accepter automatiquement' });
      c = h('div', {}, field('Capacité', cap), h('label', { class: 'wcheck' }, auto, ' Accepter ou refuser automatiquement les demandes de réservation'), b('Enregistrer', () => { u.box.cap = +cap.value || 0; u.box.auto = auto.checked; say('Réservation enregistrée ✓'); S.emit('x-room', { upn: u.upn, cap: u.box.cap, auto: u.box.auto, via: 'eac' }); }, 'primary')); }
    else { const to = h('input', { class: 'en-in', value: u.box.fwd, 'aria-label': 'Transférer à' }); const keep = h('input', { type: 'checkbox', checked: u.box.keep, 'aria-label': 'Conserver une copie' });
      c = h('div', {}, h('div', { class: 'ms-card' }, h('b', {}, 'Transfert du courrier'), field('Transférer tous les mails à', to), h('label', { class: 'wcheck' }, keep, ' Conserver une copie dans la boîte'), b('Enregistrer', () => { u.box.fwd = to.value.trim().toLowerCase(); u.box.keep = keep.checked; say(u.box.fwd ? `Transfert vers ${u.box.fwd} ✓` : 'Transfert arrêté ✓'); S.emit('x-fwd', { upn: u.upn, to: u.box.fwd, keep: u.box.keep, via: 'eac' }); })),
        u.kind === 'user' ? h('div', { class: 'ms-card' }, h('b', {}, 'Convertir en boîte aux lettres partagée'), h('small', {}, 'Garde tous les mails, libère la licence ensuite. Ne supprime jamais le compte d’une boîte convertie !'), b('Convertir', () => { u.kind = 'shared'; u.converted = true; u.blocked = true; say(`${u.display} est maintenant une boîte partagée ✓ Tu peux retirer sa licence.`); S.emit('x-convert', { upn: u.upn, via: 'eac' }); }, 'primary')) : null); }
    return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; draw(); } }, res ? '‹ Ressources' : '‹ Boîtes aux lettres'), h('h2', {}, u.display, h('small', {}, `  ${u.upn} · ${BOX_TYPE[u.kind]}`)),
      h('div', { class: 'ms-tabs' }, tabs.map(([id, t]) => h('button', { type: 'button', class: tab === id ? 'on' : '', onclick: () => { tab = id; draw(); S.emit('x-tab', { upn: u.upn, tab: id }); } }, t))), c];
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, go, route(path) { const p = Object.entries(EXO_URL).find(([, x]) => path.startsWith(x.toLowerCase())); go(p ? p[0] : 'mailboxes', 'url'); } };
}

// ---------- PowerShell : Exchange Online ----------
const arg = (line, name) => { const m = line.match(new RegExp(`-${name}\\s+(?:"([^"]+)"|'([^']+)'|(\\S+))`, 'i')); return m ? (m[1] || m[2] || m[3]) : null; };
export function exoCmds({ S, T }) {
  let on = false;
  const need = (io) => { if (!on) { io.print('Erreur : la commande n’est pas reconnue. Lance d’abord Connect-ExchangeOnline.\n'); return false; } return true; };
  const box = (io, id) => { const u = id ? T.find(id.toLowerCase()) || T.users.find((x) => x.display.toLowerCase() === id.toLowerCase()) : null; if (!u) io.print(`Erreur : la boîte « ${id || '?'} » est introuvable (essaie avec l’adresse e-mail).\n`); return u; };
  const who = (io, id) => { const u = id ? T.find(id.toLowerCase()) : null; if (!u) io.print(`Erreur : l’utilisateur « ${id || '?'} » est introuvable.\n`); return u; };
  return async (line, l, io, fromPs) => {
    if (!/^(connect-exchangeonline|get-mailbox|new-mailbox|add-mailboxpermission|remove-mailboxpermission|get-mailboxpermission|add-recipientpermission|set-mailbox|set-calendarprocessing|get-distributiongroup|remove-distributiongroup|new-distributiongroup|add-distributiongroupmember)\b/.test(l)) return false;
    if (!fromPs) { io.print(`'${line.split(' ')[0]}' n’est pas reconnu en tant que commande interne : c’est une commande PowerShell. Ouvre PowerShell.\n`); return true; }
    if (/^connect-exchangeonline/.test(l)) { await io.wait(700); on = true; T.exoOn = true; io.print(`\nConnecté à Exchange Online en tant que technicien@${T.domain}.\n`); S.emit('ps-exo', {}); return true; }
    if (!need(io)) return true;
    if (/^get-mailboxpermission/.test(l)) { const u = box(io, arg(line, 'Identity')); if (!u) return true; mbox(u); io.print('\nUser                              AccessRights\n----                              ------------\n' + (u.box.full.map((m) => `${m.padEnd(34)}{FullAccess}`).join('\n') || '(aucun)') + '\n'); return true; }
    if (/^get-mailbox/.test(l)) { const id = arg(line, 'Identity'); const t = (arg(line, 'RecipientTypeDetails') || '').toLowerCase(); const map = { usermailbox: 'user', sharedmailbox: 'shared', roommailbox: 'room', equipmentmailbox: 'equip' };
      const list = id ? [box(io, id)].filter(Boolean) : boxes(T).filter((u) => !t || u.kind === map[t]); const K = { user: 'UserMailbox', shared: 'SharedMailbox', room: 'RoomMailbox', equip: 'EquipmentMailbox' };
      io.print('\nName                    PrimarySmtpAddress                 RecipientTypeDetails\n----                    ------------------                 --------------------\n' + list.map((u) => `${u.display.padEnd(24)}${u.upn.padEnd(35)}${K[u.kind]}`).join('\n') + '\n'); S.emit('ps-getmbx', { kind: t }); return true; }
    if (/^get-distributiongroup/.test(l)) { io.print('\nName                    PrimarySmtpAddress\n----                    ------------------\n' + T.groups.filter((g) => g.type === 'dl').map((g) => `${g.name.padEnd(24)}${g.mail}`).join('\n') + '\n'); return true; }
    if (/^remove-distributiongroup/.test(l)) { const id = (arg(line, 'Identity') || '').toLowerCase(); const g = T.groups.find((x) => x.type === 'dl' && (x.name.toLowerCase() === id || x.mail === id || x.mail.split('@')[0] === id)); if (!g) { io.print(`Erreur : le groupe « ${id} » est introuvable.\n`); return true; } T.groups = T.groups.filter((x) => x !== g); T.refresh(); io.print(''); S.emit('x-dl-del', { name: g.name, via: 'ps' }); return true; }
    if (/^new-mailbox/.test(l)) { const kind = /-shared\b/.test(l) ? 'shared' : /-room\b/.test(l) ? 'room' : /-equipment\b/.test(l) ? 'equip' : null; const name = arg(line, 'Name');
      if (!kind || !name) { io.print('New-Mailbox : précise -Shared (ou -Room) et -Name "…".\n'); return true; }
      const smtp = (arg(line, 'PrimarySmtpAddress') || '').toLowerCase(); const login = (smtp.split('@')[0] || name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.')).replace(/^\.|\.$/g, ''); const addr = `${login}@${T.domain}`;
      const by = taken(T, addr); if (by) { io.print(`New-Mailbox : l’adresse proxy « SMTP:${addr} » est déjà utilisée par ${by}.\n`); S.emit('x-err', { why: 'taken', addr, by }); return true; }
      const u = addShared(T, name, login, kind); T.refresh(); io.print(`\nName                    PrimarySmtpAddress\n----                    ------------------\n${name.padEnd(24)}${addr}\n`);
      S.emit(kind === 'shared' ? 'x-shared-add' : 'x-room-add', { upn: u.upn, name, kind, cap: 0, auto: false, via: 'ps' }); return true; }
    if (/^(add|remove)-mailboxpermission/.test(l)) { const u = box(io, arg(line, 'Identity')); if (!u) return true; const w = who(io, arg(line, 'User')); if (!w) return true; if (!/-accessrights\s+fullaccess/.test(l)) { io.print('Précise -AccessRights FullAccess\n'); return true; }
      const add = /^add/.test(l); setDeleg(T, u, 'full', w.upn, add); if (add) u.box.automap[w.upn] = !/-automapping:?\s*\$false/.test(l); T.refresh(); io.print(`\nIdentity             User                               AccessRights\n--------             ----                               ------------\n${u.display.padEnd(21)}${w.upn.padEnd(35)}{FullAccess}\n`); S.emit('x-deleg', { upn: u.upn, right: 'full', who: w.upn, on: add, via: 'ps' }); return true; }
    if (/^add-recipientpermission/.test(l)) { const u = box(io, arg(line, 'Identity')); if (!u) return true; const w = who(io, arg(line, 'Trustee')); if (!w) return true; if (!/-accessrights\s+sendas/.test(l)) { io.print('Précise -AccessRights SendAs\n'); return true; }
      setDeleg(T, u, 'sendas', w.upn, true); T.refresh(); io.print(`\nIdentity             Trustee                            AccessRights\n--------             -------                            ------------\n${u.display.padEnd(21)}${w.upn.padEnd(35)}{SendAs}\n`); S.emit('x-deleg', { upn: u.upn, right: 'sendas', who: w.upn, on: true, via: 'ps' }); return true; }
    if (/^set-calendarprocessing/.test(l)) { const u = box(io, arg(line, 'Identity')); if (!u) return true; mbox(u).auto = /-automateprocessing\s+autoaccept/.test(l); T.refresh(); io.print(''); S.emit('x-room', { upn: u.upn, cap: u.box.cap, auto: u.box.auto, via: 'ps' }); return true; }
    if (/^set-mailbox/.test(l)) { const u = box(io, arg(line, 'Identity')); if (!u) return true; mbox(u);
      if (/-grantsendonbehalfto/.test(l)) { const w = who(io, arg(line, 'GrantSendOnBehalfTo')); if (!w) return true; setDeleg(T, u, 'behalf', w.upn, true); T.refresh(); io.print(''); S.emit('x-deleg', { upn: u.upn, right: 'behalf', who: w.upn, on: true, via: 'ps' }); return true; }
      if (/-emailaddresses/.test(l)) { const m = line.match(/add\s*=\s*["']?([^"'}\s]+)/i); if (!m) { io.print('Syntaxe : -EmailAddresses @{add="adresse@entreprise.fr"}\n'); return true; } const a = m[1].toLowerCase(); const by = taken(T, a); if (by) { io.print(`Set-Mailbox : l’adresse ${a} est déjà utilisée par ${by}.\n`); S.emit('x-err', { why: 'taken', addr: a, by }); return true; } u.aliases.push(a); T.refresh(); io.print(''); S.emit('x-alias', { upn: u.upn, alias: a, via: 'ps' }); return true; }
      if (/-type\s+shared/.test(l)) { u.kind = 'shared'; u.converted = true; u.blocked = true; T.refresh(); io.print(''); S.emit('x-convert', { upn: u.upn, via: 'ps' }); return true; }
      if (/-resourcecapacity/.test(l)) { u.box.cap = +arg(line, 'ResourceCapacity') || 0; T.refresh(); io.print(''); S.emit('x-room', { upn: u.upn, cap: u.box.cap, auto: u.box.auto, via: 'ps' }); return true; }
      if (/-forwardingsmtpaddress/.test(l)) { u.box.fwd = (arg(line, 'ForwardingSmtpAddress') || '').replace(/^\$null$/i, '').toLowerCase(); u.box.keep = /-delivertomailboxandforward:?\s*\$true/.test(l); T.refresh(); io.print(''); S.emit('x-fwd', { upn: u.upn, to: u.box.fwd, keep: u.box.keep, via: 'ps' }); return true; }
      io.print('Set-Mailbox : que faut-il changer ? (-GrantSendOnBehalfTo, -EmailAddresses, -Type Shared…)\n'); return true; }
    return false;
  };
}
