// Outlook classique simulé (en français), sur le PC d'un utilisateur : dossiers, boîtes partagées (mappage automatique
// ou ajout à la main), règles, signature, réponses automatiques, délégation d'agenda. Travaille sur le tenant de m365.js.
// Raccourcis clavier : Alt+F (Fichier), F9 (Envoyer/Recevoir), Ctrl+1 (Courrier), Ctrl+2 (Calendrier).
//
// Évènements (S.emit) :
//   o-open { auto[] }   o-file { via: 'click'|'key' }   o-fpage { page }   o-sync { via }   o-addbox { addr, ok, why }
//   o-folder { name, box }   o-rule { from, folder, run }   o-sig { name, text, newMsg, reply }
//   o-oof { on, period, from, to, inside, outside, ext }   o-delegate { who, cal, inbox, copies }   o-view { view, via }
import { h } from '../ui.js';
import { winFrame } from './win.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const b = (t, fn, cls = '') => h('button', { class: 'ol-btn ' + cls, type: 'button', onclick: fn }, t);
const field = (label, input) => h('label', { class: 'ms-f' }, h('span', {}, label), input);
const inp = (o = {}) => h('input', { class: 'win-in', autocomplete: 'off', spellcheck: 'false', ...o });
const ICON = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2" fill="#0a64ad"/><path d="M3 6l9 7 9-7" stroke="#fff" stroke-width="2" fill="none"/></svg>';
export const PERMS = ['Aucun', 'Relecteur', 'Auteur', 'Éditeur'];

export function outlookApp({ S, T, me, msgs = [] }) {
  const u = () => T.find(me);
  const ol = (x = u()) => (x.ol ||= { folders: ['Boîte de réception', 'Éléments envoyés', 'Brouillons', 'Éléments supprimés'], extra: [], auto: [], rules: [], sigs: [], oof: null, delegates: [] });
  let view = 'mail', fpage = 'info', box = me, folder = 'Boîte de réception', toast = '', dlg = null;
  const body = h('div', { class: 'win-body ol', tabindex: '0' });
  const say = (t) => { toast = t; draw(); };
  const visibleBoxes = () => [me, ...ol().auto, ...ol().extra];
  const autoOf = () => T.users.filter((x) => x.upn !== me && x.box?.full?.includes(me) && x.box.automap?.[me] !== false).map((x) => x.upn);
  const openFile = (via) => { view = 'file'; fpage = 'info'; dlg = null; toast = ''; draw(); S.emit('o-file', { via }); };
  const sync = (via) => { say('Envoyer/Recevoir : tous les dossiers sont à jour ✓'); S.emit('o-sync', { via }); };
  body.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); openFile('key'); }
    else if (e.key === 'F9') { e.preventDefault(); sync('key'); }
    else if (e.ctrlKey && (e.key === '1' || e.key === '2')) { e.preventDefault(); view = e.key === '1' ? 'mail' : 'cal'; draw(); S.emit('o-view', { view, via: 'key' }); }
    else if (e.key === 'Escape' && view === 'file') { view = 'mail'; draw(); }
  });
  function draw() {
    const x = u(); if (!x) return;
    if (view === 'file') return put(body, backstage(x));
    const ribbon = h('div', { class: 'ol-ribbon' }, b('Fichier', () => openFile('click'), 'file'), b('✉ Nouveau courrier', () => say('Nouveau message : pas besoin pour cette mission.')), b('📁 Nouveau dossier', () => { dlg = 'folder'; draw(); }), b('⟳ Envoyer/Recevoir', () => sync('click')), b(view === 'cal' ? '✉ Courrier' : '📅 Calendrier', () => { view = view === 'cal' ? 'mail' : 'cal'; draw(); S.emit('o-view', { view, via: 'click' }); }));
    const pane = h('div', { class: 'ol-pane' }, visibleBoxes().map((bx) => { const o = T.find(bx); if (!o) return null; const f = bx === me ? ol().folders : ['Boîte de réception', 'Éléments envoyés'];
      return h('div', { class: 'ol-box' }, h('b', {}, `▾ ${bx === me ? o.upn : o.display}`), f.map((name) => h('button', { type: 'button', class: 'ol-f' + (bx === box && name === folder ? ' on' : ''), onclick: () => { box = bx; folder = name; draw(); } }, name, ` (${msgs.filter((m) => (m.box || me) === bx && (m.folder || 'Boîte de réception') === name).length})`))); }));
    let main;
    if (view === 'cal') main = h('div', { class: 'ol-list' }, h('h3', {}, 'Calendrier'), h('p', { class: 'en-help' }, 'Lundi 9 h : Réunion d’équipe · Mardi 14 h : Point client · Jeudi 10 h : Comité de direction'));
    else { const list = msgs.filter((m) => (m.box || me) === box && (m.folder || 'Boîte de réception') === folder);
      main = h('div', { class: 'ol-list' }, h('h3', {}, folder), list.length ? list.map((m) => h('div', { class: 'ol-msg' }, h('b', {}, m.fromName || m.from), h('span', {}, m.subject))) : h('p', { class: 'en-empty' }, 'Aucun élément.')); }
    let d = null;
    if (dlg === 'folder') { const n = inp({ 'aria-label': 'Nom du dossier' });
      d = h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, 'Nouveau dossier (dans la boîte de réception)'), field('Nom', n), h('div', { class: 'en-bar' }, b('OK', () => { const name = n.value.trim(); if (!name) return; if (!ol().folders.includes(name)) ol().folders.push(name); dlg = null; say(`Dossier « ${name} » créé ✓`); S.emit('o-folder', { name, box: me }); }, 'primary'), b('Annuler', () => { dlg = null; draw(); }))); }
    put(body, ribbon, toast ? h('div', { class: 'en-toast' }, toast) : null, d, h('div', { class: 'ol-main' }, pane, main), h('div', { class: 'ol-status' }, `Connecté à : Microsoft Exchange · ${x.upn}`));
  }
  function backstage(x) {
    const nav = h('div', { class: 'ol-bnav' }, b('‹ Retour', () => { view = 'mail'; draw(); }), [['info', 'Informations'], ['oof', 'Réponses automatiques'], ['rules', 'Gérer les règles et alertes'], ['opt', 'Options']].map(([id, t]) => b(t, () => { fpage = id; dlg = null; toast = ''; draw(); S.emit('o-fpage', { page: id }); }, fpage === id ? 'on' : '')));
    return h('div', { class: 'ol-back' }, nav, h('div', { class: 'ol-bmain' }, toast ? h('div', { class: 'en-toast' }, toast) : null, page(x)));
  }
  function page(x) {
    const o = ol(x);
    if (fpage === 'info') {
      return [h('h2', {}, 'Informations sur le compte'), h('p', {}, `Microsoft Exchange · ${x.upn}`),
        h('div', { class: 'ms-cards' },
          h('div', { class: 'ms-card' }, h('b', {}, '⚙ Paramètres du compte'), h('small', {}, 'Ajouter des boîtes aux lettres, gérer l’accès délégué.'), b('Boîtes aux lettres supplémentaires', () => { fpage = 'acct'; draw(); S.emit('o-fpage', { page: 'acct' }); }), b('Accès délégué', () => { fpage = 'deleg'; draw(); S.emit('o-fpage', { page: 'deleg' }); })),
          h('div', { class: 'ms-card' }, h('b', {}, '💬 Réponses automatiques'), h('small', {}, o.oof?.on ? '⚠ Activées' : 'Désactivées'), b('Réponses automatiques', () => { fpage = 'oof'; draw(); S.emit('o-fpage', { page: 'oof' }); })),
          h('div', { class: 'ms-card' }, h('b', {}, '📏 Règles et alertes'), h('small', {}, `${o.rules.length} règle(s)`), b('Gérer les règles et alertes', () => { fpage = 'rules'; draw(); S.emit('o-fpage', { page: 'rules' }); })))];
    }
    if (fpage === 'acct') { const a = inp({ 'aria-label': 'Adresse de la boîte' });
      return [h('h2', {}, 'Paramètres du compte › Plus de paramètres › Avancé'), h('p', { class: 'en-help' }, 'Ouvrir ces boîtes aux lettres supplémentaires (il faut avoir l’Accès total) :'),
        o.extra.length ? o.extra.map((bx) => h('p', {}, '📬 ', T.find(bx)?.display || bx)) : h('p', { class: 'en-empty' }, 'Aucune.'), o.auto.length ? h('p', { class: 'en-help' }, `Déjà ajoutées automatiquement : ${o.auto.map((bx) => T.find(bx)?.display).join(', ')}`) : null,
        field('Ajouter une boîte aux lettres', h('div', { class: 'en-bar' }, a, b('Ajouter', () => { const t = a.value.trim().toLowerCase(); const bx = T.find(t) || T.find(`${t}@${T.domain}`);
          if (!bx) { say(`Outlook ne trouve pas « ${t} ». Tape l’adresse complète.`); S.emit('o-addbox', { addr: t, ok: false, why: 'unknown' }); return; }
          if (!bx.box?.full?.includes(me)) { say(`Impossible d’ouvrir l’ensemble des dossiers de « ${bx.display} » : tu n’as pas l’Accès total sur cette boîte.`); S.emit('o-addbox', { addr: bx.upn, ok: false, why: 'rights' }); return; }
          if (!o.extra.includes(bx.upn) && !o.auto.includes(bx.upn)) o.extra.push(bx.upn); say(`« ${bx.display} » est ajoutée ✓ Elle apparaît dans le volet des dossiers.`); S.emit('o-addbox', { addr: bx.upn, ok: true }); }, 'primary')))];
    }
    if (fpage === 'deleg') { const who = h('select', { class: 'win-in', 'aria-label': 'Délégué' }, h('option', { value: '' }, '— choisir —'), T.users.filter((y) => y.kind === 'user' && y.upn !== me).map((y) => h('option', { value: y.upn }, y.display)));
      const sel = (label, val) => h('select', { class: 'win-in', 'aria-label': label }, PERMS.map((p) => h('option', { selected: p === val }, p)));
      const cal = sel('Calendrier', 'Éditeur'), box2 = sel('Boîte de réception', 'Aucun'); const copies = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Copies des demandes de réunion' });
      return [h('h2', {}, 'Accès délégué'), h('p', { class: 'en-help' }, 'Un délégué peut gérer ton agenda : accepter les réunions, en créer pour toi.'),
        o.delegates.length ? o.delegates.map((dd) => h('p', {}, `👤 ${T.find(dd.who)?.display} — Calendrier : ${dd.cal}, Boîte de réception : ${dd.inbox}`)) : h('p', { class: 'en-empty' }, 'Aucun délégué.'),
        h('div', { class: 'ms-card' }, h('b', {}, 'Ajouter un délégué'), field('Délégué', who), field('Calendrier', cal), field('Boîte de réception', box2), h('label', { class: 'wcheck' }, copies, ' Le délégué reçoit des copies des demandes de réunion qui me sont adressées'),
          b('OK', () => { if (!who.value) return; o.delegates = o.delegates.filter((dd) => dd.who !== who.value); const dd = { who: who.value, cal: cal.value, inbox: box2.value, copies: copies.checked }; o.delegates.push(dd); say(`${T.find(who.value).display} est délégué ✓ (Calendrier : ${cal.value})`); S.emit('o-delegate', { ...dd }); }, 'primary'))];
    }
    if (fpage === 'oof') { const cur = o.oof || {}; const on = h('input', { type: 'radio', name: 'oof', checked: !!cur.on, 'aria-label': 'Envoyer des réponses automatiques' }); const off = h('input', { type: 'radio', name: 'oof', checked: !cur.on, 'aria-label': 'Ne pas envoyer' });
      const period = h('input', { type: 'checkbox', checked: !!cur.period, 'aria-label': 'Envoyer uniquement pendant cette période' }); const from = inp({ type: 'date', value: cur.from || '', 'aria-label': 'Heure de début' }); const to = inp({ type: 'date', value: cur.to || '', 'aria-label': 'Heure de fin' });
      const inside = h('textarea', { class: 'win-in', rows: 3, 'aria-label': 'Dans mon organisation' }, cur.inside || ''); const ext = h('input', { type: 'checkbox', checked: !!cur.ext, 'aria-label': 'Répondre aux personnes extérieures' }); const outside = h('textarea', { class: 'win-in', rows: 3, 'aria-label': 'En dehors de mon organisation' }, cur.outside || '');
      return [h('h2', {}, 'Réponses automatiques'), h('label', { class: 'wcheck' }, off, ' Ne pas envoyer de réponses automatiques'), h('label', { class: 'wcheck' }, on, ' Envoyer des réponses automatiques'), h('label', { class: 'wcheck' }, period, ' Envoyer uniquement pendant cette période :'), h('div', { class: 'en-bar' }, field('Heure de début', from), field('Heure de fin', to)),
        h('h3', {}, 'Dans mon organisation'), inside, h('h3', {}, 'En dehors de mon organisation'), h('label', { class: 'wcheck' }, ext, ' Répondre automatiquement aux personnes en dehors de mon organisation'), outside,
        b('OK', () => { o.oof = { on: on.checked, period: period.checked, from: from.value, to: to.value, inside: inside.value.trim(), outside: outside.value.trim(), ext: ext.checked }; say(o.oof.on ? 'Réponses automatiques activées ✓' : 'Réponses automatiques désactivées.'); S.emit('o-oof', { ...o.oof }); }, 'primary')];
    }
    if (fpage === 'rules') { const from = inp({ 'aria-label': 'De' }); const fsel = h('select', { class: 'win-in', 'aria-label': 'Dossier' }, h('option', { value: '' }, '— choisir un dossier —'), o.folders.filter((f) => !['Éléments envoyés', 'Brouillons', 'Éléments supprimés'].includes(f)).map((f) => h('option', {}, f))); const run = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Exécuter cette règle maintenant' });
      return [h('h2', {}, 'Règles et alertes'), o.rules.length ? o.rules.map((r) => h('div', { class: 'ms-card' }, h('b', {}, `📏 ${r.name || `De ${r.from}`}`), h('small', {}, r.fwd ? `Tous les messages → transférer à ${r.fwd}${r.del ? ', puis les supprimer' : ''}` : `De ${r.from} → déplacer vers « ${r.folder} »`), b('🗑 Supprimer la règle', () => { o.rules = o.rules.filter((x) => x !== r); say('Règle supprimée ✓'); S.emit('o-rule-del', { name: r.name || '', fwd: r.fwd || '', via: 'outlook' }); }))) : h('p', { class: 'en-empty' }, 'Aucune règle.'),
        h('div', { class: 'ms-card' }, h('b', {}, 'Nouvelle règle'), h('small', {}, 'Étape 1 : la condition. Étape 2 : l’action.'), field('Si le message vient de (adresse)', from), field('Le déplacer vers le dossier', fsel), h('small', {}, 'Le dossier n’existe pas ? Crée-le d’abord (Accueil › 📁 Nouveau dossier).'), h('label', { class: 'wcheck' }, run, ' Exécuter cette règle maintenant sur les messages déjà dans la boîte de réception'),
          b('Terminer', () => { const f = from.value.trim().toLowerCase(); if (!f || !fsel.value) { say('Remplis l’adresse et choisis un dossier.'); return; } o.rules.push({ from: f, folder: fsel.value }); let n = 0; if (run.checked) msgs.forEach((m) => { if ((m.box || me) === me && (m.folder || 'Boîte de réception') === 'Boîte de réception' && m.from.toLowerCase().includes(f)) { m.folder = fsel.value; n++; } }); say(`Règle créée ✓${run.checked ? ` ${n} message(s) déplacé(s).` : ''}`); S.emit('o-rule', { from: f, folder: fsel.value, run: run.checked, moved: n }); }, 'primary'))];
    }
    // Options › Courrier › Signatures
    const name = inp({ 'aria-label': 'Nom de la signature' }); const text = h('textarea', { class: 'win-in', rows: 6, 'aria-label': 'Modifier la signature' });
    const pick2 = (label) => h('select', { class: 'win-in', 'aria-label': label }, h('option', { value: '' }, '(aucune)'), o.sigs.map((s) => h('option', {}, s.name)));
    const nm = pick2('Nouveaux messages'), rp = pick2('Réponses/transferts');
    return [h('h2', {}, 'Options Outlook › Courrier › Signatures'), o.sigs.length ? o.sigs.map((s) => h('pre', { class: 'ms-mono' }, `${s.name} :\n${s.text}`)) : h('p', { class: 'en-empty' }, 'Aucune signature.'),
      h('div', { class: 'ms-card' }, h('b', {}, 'Nouvelle signature'), field('Nom', name), field('Texte', text), b('Enregistrer la signature', () => { const n = name.value.trim(); if (!n || !text.value.trim()) return; o.sigs = o.sigs.filter((s) => s.name !== n); o.sigs.push({ name: n, text: text.value.trim() }); say(`Signature « ${n} » enregistrée ✓ Choisis maintenant quand l’utiliser.`); })),
      h('div', { class: 'ms-card' }, h('b', {}, 'Choisir la signature par défaut'), field('Nouveaux messages', nm), field('Réponses/transferts', rp), b('OK', () => { const s = o.sigs.find((x) => x.name === nm.value) || o.sigs.find((x) => x.name === rp.value); o.sig = { newMsg: nm.value, reply: rp.value }; say('Signature par défaut enregistrée ✓'); S.emit('o-sig', { name: s?.name || '', text: s?.text || '', newMsg: nm.value, reply: rp.value }); }, 'primary'))];
  }
  const el = winFrame({ title: 'Outlook', icon: ICON, cls: 'ol-win', body });
  T.subs.add(() => { if (!el.hidden) draw(); });
  return { id: 'outlook', title: 'Outlook', short: 'Outlook', icon: ICON, menu: null, search: ['outlook', 'courrier', 'mail'], el,
    onOpen: () => { const o = ol(); const before = o.auto.length; o.auto = autoOf(); view = 'mail'; draw(); setTimeout(() => body.focus(), 0); S.emit('o-open', { auto: [...o.auto], added: o.auto.length > before }); } };
}
