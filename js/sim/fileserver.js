// Serveur de fichiers Windows : Explorateur sur D:\Partages, Propriétés du dossier › Partage (Partage avancé, Autorisations) et Sécurité (NTFS).
import { h } from '../ui.js';
import { winFrame, desktop, btn, msgBox, ICONS } from './win.js';
import { shell } from './shell.js';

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
  const full = (f) => `${model.drive}\\${model.root}\\${f.name}`;
  function draw() {
    put(tiles, model.folders.map((f) => h('button', {
      class: 'ex-tile' + (sel === f ? ' sel' : ''),
      onclick: (e) => { const again = sel === f; sel = f; draw(); S.emit('fs-select', { folder: f }); if (again) menu(f, tiles.querySelector('.ex-tile.sel')); },
      ondblclick: () => S.coach('Ouvrir le dossier ne sert pas ici : ce sont ses Propriétés qui comptent.'),
      oncontextmenu: (e) => { e.preventDefault(); sel = f; draw(); menu(f, tiles.querySelector('.ex-tile.sel')); },
    }, h('span', { html: f.shared ? SHARED : FOLDER }), h('span', { class: 'ex-t' }, h('b', {}, f.name), h('span', {}, f.shared ? `Partagé (\\\\${model.server}\\${f.shareName})` : 'Dossier de fichiers')))));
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
          h('p', { class: 'small' }, 'Pour les autorisations spéciales et les paramètres avancés, cliquez sur Avancé.'), h('div', { class: 'brow end' }, btn('Avancé', unused('Avancé'))));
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

  draw();
  const win = winFrame({ title: model.root, icon: ICONS.folder, body });
  const app = { id: deskOpts ? 'explorer' : 'ex', title: 'Explorateur de fichiers', short: 'Explorateur', icon: ICONS.folder, el: win, search: ['explorateur', 'fichiers', 'ce pc'] };
  const desk = deskOpts ? shell({ S, apps: [app], server: true, start: 'srvmgr', ...deskOpts }) : desktop([app]);
  return { el: desk.el, desk, model, draw };
}
