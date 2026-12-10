// Serveur de fichiers Windows : Explorateur sur D:\Partages, Propriétés du dossier › Partage (Partage avancé, Autorisations) et Sécurité (NTFS).
import { h } from '../ui.js';
import { winFrame, desktop, btn, msgBox, ICONS } from './win.js';
import { shell } from './shell.js';
import { createCmd, PS_ICON } from './cmd.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const GROUP = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="5.5" cy="5" r="2.4" fill="#e6b98f"/><path d="M1 14c0-3.4 2-5 4.5-5S10 10.6 10 14z" fill="#3a9a5b"/><circle cx="10.8" cy="6" r="2.4" fill="#e6b98f"/><path d="M6.3 15c0-3.4 2-5 4.5-5s4.5 1.6 4.5 5z" fill="#2d7dd2"/></svg>';
const USER = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3" fill="#e6b98f"/><path d="M2 15c0-4 2.7-6 6-6s6 2 6 6z" fill="#2d7dd2"/></svg>';
const SHARED = '<svg width="34" height="34" viewBox="0 0 34 34"><path d="M2 6h11l3 3h16v19H2z" fill="#e8b84a"/><path d="M2 12h30v16H2z" fill="#f7d774"/><circle cx="9" cy="27" r="5" fill="#fff" stroke="#2d7dd2" stroke-width="1.4"/><circle cx="7.6" cy="26" r="1.2" fill="#2d7dd2"/><circle cx="10.6" cy="26" r="1.2" fill="#2d7dd2"/><path d="M6.6 29.2h5" stroke="#2d7dd2"/></svg>';
const FOLDER = '<svg width="34" height="34" viewBox="0 0 34 34"><path d="M2 6h11l3 3h16v19H2z" fill="#e8b84a"/><path d="M2 12h30v16H2z" fill="#f7d774"/></svg>';

// Autorisations NTFS : de la plus forte à la plus faible. « Modification » coche aussi celles du dessous (sauf Contrôle total).
export const NTFS = ['Contrôle total', 'Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'];
const IMPLIES = {
  'Contrôle total': NTFS, Modification: ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'],
  'Lecture et exécution': ['Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture'], 'Affichage du contenu du dossier': ['Affichage du contenu du dossier'], Lecture: ['Lecture'], 'Écriture': ['Écriture'],
};
export const SHARE = ['Contrôle total', 'Modifier', 'Lecture'];
const SHARE_IMPLIES = { 'Contrôle total': SHARE, Modifier: ['Modifier', 'Lecture'], Lecture: ['Lecture'] };

// Ce qu'une personne (avec ses groupes) peut faire sur un dossier : partage ET NTFS (le plus restrictif gagne).
export function effective(folder, who) {
  const names = new Set(who.map((x) => x.toLowerCase()));
  const pick = (acl) => acl.filter((a) => names.has(a.who.toLowerCase()));
  const sh = pick(folder.share || []), nt = pick(folder.ntfs);
  const has = (list, perms) => list.some((a) => perms.some((p) => a.allow.includes(p))) && !list.some((a) => perms.some((p) => (a.deny || []).includes(p)));
  const shareRead = folder.shared && has(sh, SHARE), shareWrite = folder.shared && has(sh, ['Contrôle total', 'Modifier']);
  const ntfsRead = has(nt, ['Contrôle total', 'Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture']);
  const ntfsWrite = has(nt, ['Contrôle total', 'Modification', 'Écriture']);
  return { shared: folder.shared, read: shareRead && ntfsRead, write: shareWrite && ntfsWrite, shareRead, shareWrite, ntfsRead, ntfsWrite };
}

export const fsPath = (model, f) => `${model.drive}\\${model.root}\\${f.in ? `${f.in}\\` : ''}${f.name}`;
// Les noms qui comptent pour une personne : elle, ses groupes, et les groupes « tout le monde ».
export const whoOf = (model, name) => [name, ...((model.memberOf || {})[name] || []), 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine'];
// Droits NTFS d'une liste de noms (un refus gagne sur une autorisation).
export function ntfsRights(acl, who) {
  const names = new Set(who.map((x) => x.toLowerCase()));
  const mine = acl.filter((a) => names.has(a.who.toLowerCase()));
  const allow = new Set(mine.flatMap((a) => a.allow.flatMap((p) => IMPLIES[p] || [p])));
  const deny = new Set(mine.flatMap((a) => (a.deny || []).flatMap((p) => [p])));
  return NTFS.filter((p) => allow.has(p) && !(IMPLIES[p] || [p]).some((x) => deny.has(x)));
}
export function shareRights(f, who) {
  f = f.viaShare || f;
  if (!f.shared) return [];
  const names = new Set(who.map((x) => x.toLowerCase()));
  const mine = (f.share || []).filter((a) => names.has(a.who.toLowerCase()));
  const allow = new Set(mine.flatMap((a) => a.allow.flatMap((p) => SHARE_IMPLIES[p] || [p])));
  const deny = new Set(mine.flatMap((a) => a.deny || []));
  return SHARE.filter((p) => allow.has(p) && !(SHARE_IMPLIES[p] || [p]).some((x) => deny.has(x)));
}
// Accès effectif depuis le réseau : chaque droit NTFS, limité par le partage.
const NEED_SHARE = { 'Contrôle total': 'Contrôle total', Modification: 'Modifier', 'Écriture': 'Modifier', 'Lecture et exécution': 'Lecture', 'Affichage du contenu du dossier': 'Lecture', Lecture: 'Lecture' };
export function effectiveRights(f, who, { network = true } = {}) {
  const nt = ntfsRights(f.ntfs, who), sh = shareRights(f, who);
  return NTFS.map((p) => { const okN = nt.includes(p), okS = !network || sh.includes(NEED_SHARE[p]); return { perm: p, ok: okN && okS, by: !okN ? 'NTFS' : !okS ? 'Partage' : '' }; });
}

/*
 model = { server: 'SRV-FS01', drive: 'D:', root: 'Partages', domain: 'ENTREPRISE',
           folders: [{ name, shared, shareName, share: [{ who, allow: [] }], ntfs: [{ who, allow: [], inherited }], files: [] }],
           principals: [{ name, kind: 'group'|'user', builtin? }] }
 Événements : fs-select, fs-menu, fs-props {folder, tab}, fs-share-adv, fs-shared {folder}, fs-unshared, fs-share-perms {folder},
              fs-sec-edit, fs-ntfs-saved {folder}, fs-add-principal {name}
*/
export function fileServer({ S, model, desk: deskOpts = null }) {
  let sel = null;
  const ctx = h('div', { class: 'ctxmenu', hidden: true });
  const tiles = h('div', { class: 'ex-grid fs-grid' });
  const body = h('div', { class: 'win-body explorer ex', onclick: (e) => { if (!e.target.closest('.ctxmenu') && !e.target.closest('.ex-tile.sel')) ctx.hidden = true; } },
    h('div', { class: 'addr' }, `🖥️  › Ce PC › Données (${model.drive}) › ${model.root}`),
    h('p', { class: 'tip' }, 'Sur un vrai serveur, on fait un clic droit sur le dossier. Ici : touche-le, puis touche-le encore.'),
    tiles, ctx);
  const full = (f) => fsPath(model, f);
  function draw() {
    put(tiles, model.folders.map((f) => h('button', {
      class: 'ex-tile' + (sel === f ? ' sel' : ''),
      onclick: (e) => { const again = sel === f; sel = f; draw(); S.emit('fs-select', { folder: f }); if (again) menu(f, tiles.querySelector('.ex-tile.sel')); },
      ondblclick: () => S.coach('Ouvrir le dossier ne sert pas ici : ce sont ses Propriétés qui comptent.'),
      oncontextmenu: (e) => { e.preventDefault(); sel = f; draw(); menu(f, tiles.querySelector('.ex-tile.sel')); },
    }, h('span', { html: f.shared ? SHARED : FOLDER }), h('span', { class: 'ex-t' }, h('b', {}, f.in ? `${f.in} › ${f.name}` : f.name), h('span', {}, f.shared ? `Partagé (\\\\${model.server}\\${f.shareName})` : 'Dossier de fichiers')))));
  }
  const unused = (label) => () => { S.emit('fs-unused', { label }); S.coach(`« ${label.replace('…', '')} » ne sert pas pour cette mission.`); };
  function menu(f, anchor) {
    S.emit('fs-menu', { folder: f });
    const items = [['Ouvrir'], ['Ouvrir dans une nouvelle fenêtre'], ['Épingler à Accès rapide'], ['Accorder l’accès à', true], ['Restaurer les versions précédentes'], ['Inclure dans la bibliothèque'], '-', ['Envoyer vers'], '-', ['Couper'], ['Copier'], '-', ['Créer un raccourci'], ['Supprimer'], ['Renommer'], '-', ['Propriétés', false, true]];
    put(ctx, items.map((x) => (x === '-' ? h('hr') : h('button', { class: x[2] ? 'bold' : '', onclick: (e) => { e.stopPropagation(); ctx.hidden = true; if (x[0] === 'Propriétés') return props(f); if (x[0] === 'Accorder l’accès à') return S.coach('« Accorder l’accès à » est un raccourci simplifié. Les pros passent par Propriétés › Partage › Partage avancé.'); unused(x[0])(); } }, x[0] + (x[1] ? '  ▸' : '')))));
    ctx.hidden = false;
    const br = body.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(ar.left - br.left + 30, br.width - 214))}px`;
    ctx.style.top = `${Math.max(0, Math.min(ar.bottom - br.top - 4, body.offsetHeight - ctx.offsetHeight - 2))}px`;
  }

  // ---------- Choisir un utilisateur ou un groupe ----------
  function choose(onOk) {
    const ta = h('textarea', { class: 'win-in ad-names', rows: 2, autocapitalize: 'off', spellcheck: 'false' });
    const preview = h('div', { class: 'ad-resolved' });
    let resolved = null;
    async function check() {
      const t = ta.value.trim().toLowerCase().replace(/^.*\\/, '');
      if (!t) return null;
      const exact = model.principals.find((p) => p.name.toLowerCase() === t);
      const found = exact ? [exact] : model.principals.filter((p) => p.name.toLowerCase().startsWith(t) || p.name.toLowerCase().includes(t));
      if (found.length !== 1) {
        S.emit('fs-name-notfound', { text: ta.value, many: found.length > 1 });
        await msgBox(desk, { title: found.length ? 'Plusieurs noms trouvés' : 'Nom introuvable', icon: 'err', text: found.length ? `Plusieurs objets correspondent à « ${ta.value.trim()} » : ${found.map((p) => p.name).join(', ')}. Tape le nom complet.` : `Impossible de trouver un objet nommé « ${ta.value.trim()} ». Vérifiez le nom de l’objet sélectionné et réessayez.` });
        return null;
      }
      resolved = found[0]; ta.value = resolved.name; put(preview, h('u', {}, resolved.name));
      return resolved;
    }
    ta.addEventListener('input', () => { resolved = null; put(preview); });
    const close = desk.openDialog(winFrame({
      title: 'Sélectionnez des utilisateurs, des ordinateurs, des comptes de service ou des groupes', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('label', { class: 'ad-f' }, h('span', {}, 'Sélectionnez le type de cet objet :'), h('span', { class: 'win-in ro' }, 'des utilisateurs, des groupes ou Principaux de sécurité intégrés')),
        h('label', { class: 'ad-f' }, h('span', {}, 'À partir de cet emplacement :'), h('span', { class: 'win-in ro' }, 'entreprise.local')),
        h('label', { class: 'ad-f' }, h('span', {}, 'Entrez les noms des objets à sélectionner (exemples) :'), ta), preview,
        h('div', { class: 'brow' }, btn('Vérifier les noms', () => check()), btn('Avancé…', unused('Avancé…'))),
        h('div', { class: 'brow end' }, btn('OK', async () => { if (!ta.value.trim()) return close(); const r = resolved || await check(); if (!r) return; close(); S.emit('fs-add-principal', { name: r.name }); onOk(r); }, { primary: true }), btn('Annuler', () => close()))),
    }));
    ta.focus();
  }

  // ---------- Liste « noms + cases Autoriser / Refuser » (partage et NTFS) ----------
  function aclEditor({ acl, perms, implies, editable, onChange, label }) {
    let cur = acl[0] || null;
    const list = h('div', { class: 'wlist fs-who' });
    const grid = h('div', { class: 'fs-perms' });
    const el = h('div', {}, h('p', {}, 'Noms de groupes ou d’utilisateurs :'), list, editable ? h('div', { class: 'brow end' }, btn('Ajouter…', () => choose((p) => {
      let a = acl.find((x) => x.who.toLowerCase() === p.name.toLowerCase());
      if (!a) { a = { who: p.name, allow: [...(label === 'share' ? ['Lecture'] : ['Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture'])], deny: [] }; acl.push(a); }
      cur = a; draw(); onChange();
    })), btn('Supprimer', () => { if (!cur) return; if (cur.inherited) return msgBox(desk, { title: 'Sécurité Windows', icon: 'warn', text: `Impossible de supprimer « ${cur.who} » car cet objet hérite des autorisations de son parent. Pour supprimer cette entrée, il faut d’abord désactiver l’héritage (bouton Avancé).` }); acl.splice(acl.indexOf(cur), 1); cur = acl[0] || null; draw(); onChange(); })) : null, grid);
    function draw() {
      put(list, acl.map((a) => h('div', { class: 'wrow' + (a === cur ? ' sel' : ''), onclick: () => { cur = a; draw(); } }, h('span', { html: /^(gg_|tout|utilisateurs|administrateurs|système|admins|créateur)/i.test(a.who) ? GROUP : USER }), ` ${a.who}`)));
      put(grid, h('div', { class: 'fs-pr head' }, h('span', {}, cur ? `Autorisations pour ${cur.who}` : 'Autorisations'), h('span', {}, 'Autoriser'), h('span', {}, 'Refuser')),
        perms.map((p) => {
          const on = cur?.allow.includes(p), no = cur?.deny?.includes(p);
          const box = (checked, deny) => h('input', { type: 'checkbox', checked, disabled: !editable || !cur || (cur.inherited && !deny && on), onchange: (e) => {
            const list2 = deny ? (cur.deny ||= []) : cur.allow;
            const set = implies[p];
            if (e.target.checked) set.forEach((x) => { if (!list2.includes(x)) list2.push(x); });
            else { const drop = Object.keys(implies).filter((k) => implies[k].includes(p)); const keep = list2.filter((x) => !drop.includes(x)); list2.length = 0; list2.push(...keep); }
            draw(); onChange();
          } });
          return h('div', { class: 'fs-pr' }, h('span', {}, p), h('span', {}, box(on, false)), h('span', {}, box(no, true)));
        }),
        !editable ? h('p', { class: 'small' }, 'Pour modifier les autorisations, cliquez sur Modifier.') : null);
    }
    draw();
    return { el, redraw: draw };
  }

  // ---------- Propriétés du dossier ----------
  function props(f) {
    let tab = 'Général';
    S.emit('fs-props', { folder: f, tab });
    const tabsEl = h('div', { class: 'tabs wrap' }), pane = h('div', { class: 'fs-pane' });
    function draw() {
      put(tabsEl, ['Général', 'Partage', 'Sécurité', 'Versions précédentes', 'Personnaliser'].map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; draw(); S.emit('fs-props', { folder: f, tab: t }); } }, t)));
      if (tab === 'Général') put(pane, h('div', { class: 'ad-hd' }, h('span', { html: FOLDER }), h('b', {}, f.name)), h('hr'), h('dl', { class: 'uf-dl gp-dl' }, h('dt', {}, 'Type :'), h('dd', {}, 'Dossier de fichiers'), h('dt', {}, 'Emplacement :'), h('dd', {}, `${model.drive}\\${model.root}`), h('dt', {}, 'Contenu :'), h('dd', {}, `${f.files.length} fichiers`)));
      else if (tab === 'Partage') put(pane,
        h('fieldset', {}, h('legend', {}, 'Partage de fichiers et de dossiers en réseau'), h('div', { class: 'ad-hd' }, h('span', { html: f.shared ? SHARED : FOLDER }), h('div', {}, h('b', {}, f.name), h('div', {}, f.shared ? 'Partagé' : 'Non partagé'))),
          h('p', {}, 'Chemin réseau :'), h('p', { class: 'mono' }, f.shared ? `\\\\${model.server}\\${f.shareName}` : 'Non partagé'), h('div', { class: 'brow' }, btn('Partager…', () => S.coach('« Partager… » est l’assistant simplifié. Utilise plutôt « Partage avancé… » juste en dessous.')))),
        h('fieldset', {}, h('legend', {}, 'Partage avancé'), h('p', { class: 'small' }, 'Définir des autorisations personnalisées, créer des partages multiples et définir d’autres options de partage avancé.'), h('div', { class: 'brow' }, btn('Partage avancé…', () => advanced(f, draw)))));
      else if (tab === 'Sécurité') {
        const view = aclEditor({ acl: f.ntfs, perms: NTFS, implies: IMPLIES, editable: false, onChange: () => {} });
        put(pane, h('p', {}, 'Nom de l’objet : ', h('span', { class: 'mono' }, full(f))), view.el, h('div', { class: 'brow end' }, btn('Modifier…', () => secEdit(f, () => { draw(); }))),
          h('p', { class: 'small' }, 'Pour les autorisations spéciales et les paramètres avancés, cliquez sur Avancé.'), h('div', { class: 'brow end' }, btn('Avancé', () => advSec(f, draw))));
      } else put(pane, h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.'));
    }
    draw();
    const close = desk.openDialog(winFrame({
      title: `Propriétés de : ${f.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, tabsEl, pane, h('div', { class: 'brow end' }, btn('Fermer', () => close(), { primary: true }), btn('Annuler', () => close()), btn('Appliquer', null, { disabled: true }))),
    }));
  }

  function advanced(f, redrawParent) {
    S.emit('fs-share-adv', { folder: f });
    const on = h('input', { type: 'checkbox', checked: f.shared });
    const name = h('input', { class: 'win-in', value: f.shareName || f.name, disabled: !f.shared });
    const share = (f.shared ? f.share : [{ who: 'Tout le monde', allow: ['Lecture'], deny: [] }]).map((a) => ({ ...a, allow: [...a.allow], deny: [...(a.deny || [])] }));
    on.addEventListener('change', () => { name.disabled = !on.checked; permBtn.disabled = !on.checked; });
    const permBtn = btn('Autorisations', () => {
      S.emit('fs-share-perms-open', { folder: f });
      const ed = aclEditor({ acl: share, perms: SHARE, implies: SHARE_IMPLIES, editable: true, onChange: () => {}, label: 'share' });
      const close2 = desk.openDialog(winFrame({
        title: `Autorisations pour ${name.value || f.name}`, dialog: true, onClose: () => close2(),
        body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Autorisations du partage')), ed.el,
          h('div', { class: 'brow end' }, btn('OK', () => { close2(); S.emit('fs-share-perms', { folder: f, share }); }, { primary: true }), btn('Annuler', () => close2()), btn('Appliquer', null, { disabled: true }))),
      }));
    }, { disabled: !f.shared });
    const close = desk.openDialog(winFrame({
      title: 'Partage avancé', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('label', { class: 'wcheck' }, on, ' Partager ce dossier'),
        h('fieldset', {}, h('legend', {}, 'Paramètres'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom du partage :'), name),
          h('div', { class: 'brow' }, btn('Ajouter', null, { disabled: true }), btn('Supprimer', null, { disabled: true })),
          h('label', { class: 'ad-f' }, h('span', {}, 'Limiter le nombre d’utilisateurs simultanés à :'), h('input', { class: 'win-in short', value: '16777216', disabled: true })),
          h('label', { class: 'ad-f' }, h('span', {}, 'Commentaires :'), h('input', { class: 'win-in' })),
          h('div', { class: 'brow' }, permBtn, btn('Mise en cache', unused('Mise en cache')))),
        h('div', { class: 'brow end' }, btn('OK', async () => {
          const was = f.shared;
          if (on.checked) {
            const nm = name.value.trim();
            if (!nm) return msgBox(desk, { title: 'Partage avancé', icon: 'err', text: 'Vous devez entrer un nom de partage.' });
            if (model.folders.some((x) => x !== f && x.shared && x.shareName.toLowerCase() === nm.toLowerCase())) return msgBox(desk, { title: 'Partage avancé', icon: 'err', text: 'Ce nom de partage existe déjà sur cet ordinateur.' });
            Object.assign(f, { shared: true, shareName: nm, share });
            close(); draw(); redrawParent();
            S.emit('fs-shared', { folder: f, first: !was });
          } else {
            if (was) { f.shared = false; S.emit('fs-unshared', { folder: f }); }
            close(); draw(); redrawParent();
          }
        }, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', null, { disabled: true }))),
    }));
  }

  function secEdit(f, after) {
    S.emit('fs-sec-edit', { folder: f });
    const acl = f.ntfs.map((a) => ({ ...a, allow: [...a.allow], deny: [...(a.deny || [])] }));
    const ed = aclEditor({ acl, perms: NTFS, implies: IMPLIES, editable: true, onChange: () => {} });
    const close = desk.openDialog(winFrame({
      title: `Autorisations pour ${f.name}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Sécurité')), h('p', {}, 'Nom de l’objet : ', h('span', { class: 'mono' }, full(f))), ed.el,
        h('div', { class: 'brow end' }, btn('OK', () => { f.ntfs = acl; close(); after(); S.emit('fs-ntfs-saved', { folder: f }); }, { primary: true }), btn('Annuler', () => close()), btn('Appliquer', null, { disabled: true }))),
    }));
  }

  // ---------- Paramètres de sécurité avancés : propriétaire, héritage, accès effectif ----------
  const SHORT = (a) => (a.allow.includes('Contrôle total') ? 'Contrôle total' : a.allow.includes('Modification') ? 'Modification' : a.allow.includes('Lecture et exécution') ? 'Lecture et exécution' : a.allow.includes('Écriture') ? 'Écriture' : a.allow.includes('Lecture') ? 'Lecture' : 'Spéciale');
  function advSec(f, after) {
    S.emit('fs-adv-sec', { folder: f });
    let tab = 'Autorisations', effWho = null;
    const box = h('div', { class: 'win-body dlg-body' });
    const close = desk.openDialog(winFrame({ title: `Paramètres de sécurité avancés pour ${f.name}`, dialog: true, onClose: () => { close(); after(); }, body: box }));
    function inheritOff() {
      const closeQ = desk.openDialog(winFrame({
        title: 'Bloquer l’héritage', dialog: true, onClose: () => closeQ(),
        body: h('div', { class: 'win-body dlg-body' }, h('p', {}, 'Que voulez-vous faire des autorisations héritées actuelles ?'), h('p', { class: 'small' }, 'Vous êtes sur le point de bloquer l’héritage pour cet objet, ce qui signifie que les autorisations héritées d’un objet parent ne seront plus appliquées à cet objet.'),
          h('div', { class: 'fs-choices' },
            btn('Convertir les autorisations héritées en autorisations explicites sur cet objet.', () => { f.ntfs.forEach((a) => { a.inherited = false; }); f.noInherit = true; closeQ(); draw(); S.emit('fs-inherit-off', { folder: f, mode: 'convert' }); }),
            btn('Supprimer toutes les autorisations héritées de cet objet.', () => { f.ntfs = f.ntfs.filter((a) => !a.inherited); f.noInherit = true; closeQ(); draw(); S.emit('fs-inherit-off', { folder: f, mode: 'remove' }); }),
            btn('Annuler', () => closeQ()))),
      }));
    }
    function draw() {
      const tabs = h('div', { class: 'tabs' }, ['Autorisations', 'Partage', 'Audit', 'Accès effectif'].map((t) => h('span', { class: t === tab ? 'on' : '', onclick: () => { tab = t; draw(); S.emit('fs-adv-tab', { folder: f, tab: t }); } }, t)));
      let content;
      if (tab === 'Autorisations') {
        content = [h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head c4' }, h('span', {}, 'Type'), h('span', {}, 'Principal'), h('span', {}, 'Accès'), h('span', {}, 'Hérité de')),
          f.ntfs.map((a) => [a.allow.length ? h('div', { class: 'gp-tr c4' }, h('span', {}, 'Autoriser'), h('span', {}, a.who), h('span', {}, SHORT(a)), h('span', {}, a.inherited ? `${model.drive}\\${model.root}${f.in ? `\\${f.in}` : ''}\\` : 'Aucun')) : null,
            (a.deny || []).length ? h('div', { class: 'gp-tr c4 deny' }, h('span', {}, 'Refuser'), h('span', {}, a.who), h('span', {}, a.deny.join(', ')), h('span', {}, a.inherited ? 'Parent' : 'Aucun')) : null])),
          h('div', { class: 'brow' }, btn('Modifier…', () => secEdit(f, draw)), f.ntfs.some((a) => a.inherited) ? btn('Désactiver l’héritage', () => inheritOff()) : f.noInherit ? btn('Activer l’héritage', () => {
            (f.parentAcl || []).forEach((p) => { if (!f.ntfs.some((a) => a.inherited && a.who === p.who)) f.ntfs.push({ ...p, allow: [...p.allow], deny: [...(p.deny || [])], inherited: true }); });
            f.noInherit = false; draw(); S.emit('fs-inherit-on', { folder: f });
          }) : null)];
      } else if (tab === 'Partage') content = f.shared ? [h('p', {}, `Partage réseau : \\\\${model.server}\\${f.shareName}`), h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head c2' }, h('span', {}, 'Principal'), h('span', {}, 'Accès')), f.share.map((a) => h('div', { class: 'gp-tr c2' }, h('span', {}, a.who), h('span', {}, a.allow[0] || '—'))))] : h('p', { class: 'ad-empty' }, 'Ce dossier n’est pas partagé.');
      else if (tab === 'Accès effectif') {
        const res = effWho ? effectiveRights(f, whoOf(model, effWho)) : null;
        content = [h('p', { class: 'small' }, 'L’accès effectif vous permet de voir les autorisations d’un utilisateur ou d’un groupe, en tenant compte de ses groupes et du partage.'),
          h('div', { class: 'brow' }, h('span', {}, 'Utilisateur/Groupe : ', h('b', {}, effWho || '—')), btn('Sélectionner un utilisateur', () => choose((p) => { effWho = p.name; draw(); }))),
          h('div', { class: 'brow' }, btn('Afficher l’accès effectif', () => { if (!effWho) return; tab = 'Accès effectif'; draw(); S.emit('fs-effective', { folder: f, who: effWho, rights: effectiveRights(f, whoOf(model, effWho)).filter((x) => x.ok).map((x) => x.perm) }); }, { disabled: !effWho })),
          res ? h('div', { class: 'gp-table' }, h('div', { class: 'gp-tr head c4' }, h('span', {}, 'Accès effectif'), h('span', {}, 'Autorisation'), h('span', {}, 'Limité par'), h('span', {}, '')),
            res.map((x) => h('div', { class: 'gp-tr c4' + (x.ok ? '' : ' off') }, h('span', {}, x.ok ? '✅' : '❌'), h('span', {}, x.perm), h('span', {}, x.by), h('span', {}, '')))) : null];
      } else content = h('p', { class: 'ad-empty' }, 'Rien à régler dans cet onglet pour cette mission.');
      put(box, h('p', {}, 'Nom : ', h('span', { class: 'mono' }, full(f))),
        h('div', { class: 'brow' }, h('span', {}, 'Propriétaire : ', h('b', {}, f.owner || 'Administrateurs (SRV-FS01\\Administrateurs)')), btn('Modifier', () => choose((p) => { f.owner = p.name; draw(); S.emit('fs-owner', { folder: f, owner: p.name }); }))),
        tabs, content, h('div', { class: 'brow end' }, btn('OK', () => { close(); after(); }, { primary: true }), btn('Annuler', () => { close(); after(); }), btn('Appliquer', null, { disabled: true })));
    }
    draw();
  }

  // ---------- Gestionnaire de serveur › Services de fichiers et de stockage › Partages ----------
  let fsel = null;
  const fsmList = h('div', { class: 'wlist' });
  function drawFsm() {
    put(fsmList, h('div', { class: 'wrow head' }, h('span', {}, 'Partage'), h('span', {}, 'Chemin local'), h('span', {}, 'Protocole')),
      model.folders.filter((f) => f.shared).map((f) => h('div', { class: 'wrow' + (fsel === f ? ' sel' : ''), onclick: () => { const again = fsel === f; fsel = f; drawFsm(); S.emit('fsm-select', { folder: f }); if (again) shareProps(f); } }, h('span', {}, f.shareName), h('span', {}, full(f)), h('span', {}, 'SMB'))));
  }
  function shareProps(f) {
    S.emit('fsm-props', { folder: f });
    let page = 'Général';
    const abe = h('input', { type: 'checkbox', checked: !!f.abe });
    const pane = h('div', { class: 'fs-pane' }), nav = h('div', { class: 'fsm-nav' });
    function draw2() {
      put(nav, ['Général', 'Autorisations', 'Paramètres', 'Gestion'].map((p) => h('div', { class: p === page ? 'on' : '', onclick: () => { page = p; draw2(); } }, p)));
      if (page === 'Paramètres') put(pane, h('label', { class: 'wcheck' }, abe, ' Activer l’énumération basée sur l’accès'), h('p', { class: 'small' }, 'L’énumération basée sur l’accès affiche uniquement les fichiers et dossiers qu’un utilisateur est autorisé à ouvrir.'),
        h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: true, disabled: true }), ' Autoriser la mise en cache du partage'), h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', disabled: true }), ' Chiffrer l’accès aux données'));
      else if (page === 'Général') put(pane, h('dl', { class: 'uf-dl gp-dl' }, h('dt', {}, 'Nom du partage :'), h('dd', {}, f.shareName), h('dt', {}, 'Chemin local :'), h('dd', {}, full(f)), h('dt', {}, 'Chemin distant :'), h('dd', {}, `\\\\${model.server}\\${f.shareName}`)));
      else put(pane, h('p', { class: 'ad-empty' }, 'Rien à régler ici pour cette mission.'));
    }
    draw2();
    const close = desk.openDialog(winFrame({
      title: `Propriétés de ${f.shareName}`, dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' }, h('div', { class: 'fsm-props' }, nav, pane),
        h('div', { class: 'brow end' }, btn('OK', () => { const was = !!f.abe; f.abe = abe.checked; close(); if (was !== f.abe) S.emit('fs-abe', { folder: f, on: f.abe }); }, { primary: true }), btn('Annuler', () => close()))),
    }));
  }
  drawFsm();
  const fsmApp = { id: 'fsm', title: 'Services de fichiers et de stockage', short: 'Fichiers et stockage', icon: ICONS.folder, search: ['partages', 'services de fichiers', 'stockage'],
    el: winFrame({ title: 'Gestionnaire de serveur › Services de fichiers et de stockage › Partages', icon: ICONS.folder, body: h('div', { class: 'win-body' }, h('p', { class: 'tip' }, 'Touche un partage, puis touche-le encore pour ses Propriétés.'), fsmList) }), onOpen: () => drawFsm() };

  draw();
  const win = winFrame({ title: model.root, icon: ICONS.folder, body });
  const app = { id: deskOpts ? 'explorer' : 'ex', title: 'Explorateur de fichiers', short: 'Explorateur', icon: ICONS.folder, el: win, search: ['explorateur', 'fichiers', 'ce pc'] };
  const desk = deskOpts?.host || (deskOpts ? shell({ S, apps: [app], server: true, start: 'srvmgr', ...deskOpts }) : desktop([app]));
  return { app, fsmApp, el: desk.el, desk, model, draw: () => { draw(); drawFsm(); } };
}

/* PowerShell (et icacls) du serveur de fichiers. fs = ce que renvoie fileServer (pour redessiner). */
const SMB = { 'Contrôle total': 'Full', Modifier: 'Change', Lecture: 'Read' };
const SMB_IN = { full: 'Contrôle total', change: 'Modifier', read: 'Lecture' };
const ICA = { F: 'Contrôle total', M: 'Modification', RX: 'Lecture et exécution', R: 'Lecture', W: 'Écriture' };
const icaShort = (a) => (a.allow.includes('Contrôle total') ? 'F' : a.allow.includes('Modification') ? 'M' : a.allow.includes('Lecture et exécution') ? 'RX' : a.allow.includes('Écriture') ? 'W' : 'R');
export function fsPowerShell({ S, model, fs }) {
  const low = (s) => String(s || '').toLowerCase();
  const arg = (line, name) => { const m = line.match(new RegExp(`-${name}\\s+("[^"]*"|'[^']*'|\\S+)`, 'i')); return m ? m[1].replace(/^["']|["']$/g, '') : null; };
  const byShare = (n) => model.folders.find((f) => f.shared && low(f.shareName) === low(n));
  const byPath = (p) => model.folders.find((f) => low(fsPath(model, f)) === low(p).replace(/\\+$/, ''));
  const who = (n) => model.principals.find((p) => low(p.name) === low(n).replace(/^.*\\/, ''));
  const redraw = () => fs?.draw();
  async function onCommand(line, io) {
    if (!line) return;
    const l = line.toLowerCase();
    S.emit('cmd', { line: l, ps: true, srv: true });
    const out = (t) => io.print(t);
    if (l === 'cls' || l === 'clear') return io.clear();
    if (/^get-smbshare\b/.test(l)) {
      const n = arg(line, 'name') || line.split(/\s+/)[1];
      const list = model.folders.filter((f) => f.shared && (!n || n.startsWith('-') || low(f.shareName) === low(n)));
      out(`\nName${' '.repeat(12)}Path${' '.repeat(28)}FolderEnumerationMode\n----${' '.repeat(12)}----${' '.repeat(28)}---------------------\n${list.map((f) => `${f.shareName.padEnd(16)}${fsPath(model, f).padEnd(32)}${f.abe ? 'AccessBased' : 'Unrestricted'}\n`).join('')}`);
      return S.emit('ps-smbshare', { names: list.map((f) => f.shareName) });
    }
    if (/^get-smbshareaccess\b/.test(l)) {
      const f = byShare(arg(line, 'name') || line.split(/\s+/)[1] || '');
      if (!f) return out('Get-SmbShareAccess : Le partage est introuvable. Exemple : Get-SmbShareAccess -Name Compta\n');
      out(`\nName${' '.repeat(12)}AccountName${' '.repeat(16)}AccessControlType AccessRight\n----${' '.repeat(12)}-----------${' '.repeat(16)}----------------- -----------\n${f.share.map((a) => `${f.shareName.padEnd(16)}${a.who.padEnd(27)}${(a.deny?.length ? 'Deny' : 'Allow').padEnd(18)}${SMB[a.allow[0]] || 'Read'}\n`).join('')}`);
      return S.emit('ps-smbaccess', { folder: f });
    }
    if (/^(grant|revoke)-smbshareaccess\b/.test(l)) {
      const grant = l.startsWith('grant');
      const f = byShare(arg(line, 'name') || ''), acc = arg(line, 'accountname'), right = SMB_IN[low(arg(line, 'accessright'))];
      if (!f || !acc || (grant && !right)) return out(`Exemple : ${grant ? 'Grant-SmbShareAccess -Name Compta -AccountName "Utilisateurs authentifiés" -AccessRight Change -Force' : 'Revoke-SmbShareAccess -Name Compta -AccountName "Tout le monde" -Force'}\n  -AccessRight : Full, Change ou Read\n`);
      const p = who(acc); if (!p) return out(`Impossible de trouver le compte « ${acc} ».\n`);
      f.share = f.share.filter((a) => low(a.who) !== low(p.name));
      if (grant) f.share.push({ who: p.name, allow: [...SHARE_IMPLIES[right]], deny: [] });
      redraw(); out(`\nName : ${f.shareName}\nAccountName : ${p.name}\nAccessRight : ${grant ? SMB[right] : '(retiré)'}\n`);
      return S.emit('fs-share-perms', { folder: f, share: f.share, ps: true });
    }
    if (/^set-smbshare\b/.test(l)) {
      const f = byShare(arg(line, 'name') || ''), mode = low(arg(line, 'folderenumerationmode'));
      if (!f || !['accessbased', 'unrestricted'].includes(mode)) return out('Exemple : Set-SmbShare -Name Compta -FolderEnumerationMode AccessBased -Force\n');
      const was = !!f.abe; f.abe = mode === 'accessbased'; redraw();
      if (was !== f.abe) S.emit('fs-abe', { folder: f, on: f.abe, ps: true });
      return;
    }
    if (/^(icacls|get-acl)\b/.test(l)) {
      const pm = line.match(/^\S+\s+("[^"]+"|\S+)/);
      const f = pm ? byPath(pm[1].replace(/"/g, '')) : null;
      if (!f) return out(`${pm ? pm[1].replace(/"/g, '') : ''} : Le chemin d’accès spécifié est introuvable.\nExemple : icacls "${fsPath(model, model.folders[0])}"\n`);
      const rest = line.slice(pm[0].length).trim();
      if (/^get-acl/.test(l) || !rest) {
        if (/^get-acl/.test(l)) out(`\nPath   : ${fsPath(model, f)}\nOwner  : ${f.owner || 'BUILTIN\\Administrateurs'}\nAccess : ${f.ntfs.map((a) => (a.allow.length ? `${a.who} Allow ${SHORT_PS(a)}` : '') + ((a.deny || []).length ? `${a.allow.length ? '\n         ' : ''}${a.who} Deny ${a.deny.includes('Écriture') ? 'Write' : a.deny.join(',')}` : '')).join('\n         ')}\n`);
        else out(`${fsPath(model, f)} ${f.ntfs.map((a, i) => `${i ? ' '.repeat(fsPath(model, f).length + 1) : ''}${a.who}:${a.inherited ? '(I)' : ''}${a.allow.length ? `(OI)(CI)(${icaShort(a)})` : ''}${(a.deny || []).length ? `(DENY)(${a.deny.includes('Écriture') ? 'W' : a.deny.join(',')})` : ''}`).join('\n')}\n1 fichier correctement traité ; échec du traitement de 0 fichiers\n`);
        return S.emit('fs-acl-show', { folder: f, ps: true });
      }
      let m;
      if ((m = rest.match(/^\/inheritance:([edr])$/i))) {
        const k = m[1].toLowerCase();
        if (k === 'e') { (f.parentAcl || []).forEach((p) => { if (!f.ntfs.some((a) => a.inherited && a.who === p.who)) f.ntfs.push({ ...p, allow: [...p.allow], deny: [...(p.deny || [])], inherited: true }); }); f.noInherit = false; S.emit('fs-inherit-on', { folder: f, ps: true }); }
        else { if (k === 'd') f.ntfs.forEach((a) => { a.inherited = false; }); else f.ntfs = f.ntfs.filter((a) => !a.inherited); f.noInherit = true; S.emit('fs-inherit-off', { folder: f, mode: k === 'd' ? 'convert' : 'remove', ps: true }); }
      } else if ((m = rest.match(/^\/grant(?::r)?\s+"?([^:"]+):(?:\(OI\))?(?:\(CI\))?\(?(F|M|RX|R|W)\)?"?$/i))) {
        const p = who(m[1]); if (!p) return out(`${m[1]} : Le mappage entre les noms de compte et les ID de sécurité n’a pas été effectué.\n`);
        f.ntfs = f.ntfs.filter((a) => !(low(a.who) === low(p.name) && !a.inherited));
        const top = ICA[m[2].toUpperCase()];
        f.ntfs.push({ who: p.name, allow: [...IMPLIES[top]], deny: [] });
        S.emit('fs-ntfs-saved', { folder: f, ps: true });
      } else if ((m = rest.match(/^\/remove(?::g)?\s+"?([^"]+?)"?$/i))) {
        const p = who(m[1]); if (!p) return out(`${m[1]} : Le mappage entre les noms de compte et les ID de sécurité n’a pas été effectué.\n`);
        if (f.ntfs.some((a) => low(a.who) === low(p.name) && a.inherited)) return out(`icacls : « ${p.name} » est hérité du dossier parent. Désactive d’abord l’héritage : icacls "${fsPath(model, f)}" /inheritance:d\n`);
        f.ntfs = f.ntfs.filter((a) => low(a.who) !== low(p.name));
        S.emit('fs-ntfs-saved', { folder: f, ps: true });
      } else if ((m = rest.match(/^\/setowner\s+"?([^"]+?)"?$/i))) {
        const p = who(m[1]); if (!p) return out(`${m[1]} : Le mappage entre les noms de compte et les ID de sécurité n’a pas été effectué.\n`);
        f.owner = p.name; S.emit('fs-owner', { folder: f, owner: p.name, ps: true });
      } else return out('Exemples :\n  icacls "D:\\Partages\\Dossier"                       (afficher)\n  icacls "…" /inheritance:d                            (désactiver l’héritage en gardant une copie)\n  icacls "…" /grant "GG_GROUPE:(OI)(CI)M"             (M = modifier, RX = lire, F = contrôle total)\n  icacls "…" /remove "GG_GROUPE"\n  icacls "…" /setowner "Administrateurs"\n');
      redraw(); out('Fichier traité : ' + fsPath(model, f) + '\n1 fichier correctement traité ; échec du traitement de 0 fichiers\n');
      return;
    }
    out(`${line.split(/\s+/)[0]} : Le terme « ${line.split(/\s+/)[0]} » n’est pas reconnu. Commandes de ce serveur : Get-SmbShare, Get-SmbShareAccess, Grant-SmbShareAccess, Revoke-SmbShareAccess, Set-SmbShare, Get-Acl, icacls\n`);
  }
  const con = createCmd({ user: 'Administrateur', onCommand, ps: true });
  return { app: { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: con.el, search: ['powershell', 'windows powershell'] }, con, run: { powershell: 'ps' } };
}
const SHORT_PS = (a) => (a.allow.includes('Contrôle total') ? 'FullControl' : a.allow.includes('Modification') ? 'Modify' : a.allow.includes('Lecture et exécution') ? 'ReadAndExecute' : a.allow.includes('Écriture') ? 'Write' : 'Read');
