// Le poste de travail (île Poste de travail) : premier démarrage de Windows (OOBE), Paramètres (Informations,
// Windows Update, Comptes, Accès professionnel ou scolaire, Applications), Gestionnaire de périphériques, BitLocker,
// l'écran de récupération BitLocker, et les commandes winget, msiexec, dsregcmd, manage-bde, Rename-Computer, net localgroup.
// Tout est inventé. Chaque fonction d'app renvoie une « app » pour shell() : { id, title, short, icon, el, menu, search, onOpen }.
//
// pc (en plus de netPC) = {
//   host, newName (renommé, appliqué au redémarrage), sticker: { inv, serial, model },
//   users: [{ name, full, admin, enabled }],
//   devices: [{ cat, name, ok, code, hwid, fix: 'dossier', fixed: 'nom après pilote' }], usb: ['D:\\Pilotes\\…'],
//   wu: { rounds: [[{ kb, title }]], pending: [], state: 'idle'|'found'|'installing'|'restart'|'uptodate', history: [{ kb, title, date, ok }] },
//   entra: { joined, domain, tenant, user, disabled, deviceId }, tenantUsers: { 'mail': 'motdepasse' },
//   bl: { on, keyId, key, backup: [] , pct }, apps: [{ name, ver, publisher }], catalog: [{ id, name, ver, publisher }], msi: { 'chemin': { name, ver, publisher, agent? } }
// }
// Évènements : set-page { page }, pc-rename { name, via }, pc-restart { why }, wu-check { found }, wu-install { kbs }, wu-history,
//   acct-type { user, admin, via }, en-join { ok, email, err }, en-leave, app-uninstall { name, via }, dm-props { dev }, dm-tab { tab },
//   dm-update { dev, ok, how, folder }, bl-step { step }, bl-on { backup, via }, bl-key { how }, bl-unlock { ok },
//   oobe-step { step }, oobe-done { name, local, privacy, account }, dsreg { joined, domain }, winget { cmd, id, ok },
//   msi { path, quiet, ok, name }, bde { cmd }, lg { action, user }
import { h } from '../ui.js';
import { winFrame, btn } from './win.js';

const IC = {
  set: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="none" stroke="#2d7dd2" stroke-width="2" stroke-dasharray="2.2 1.6"/><circle cx="8" cy="8" r="2" fill="none" stroke="#2d7dd2" stroke-width="1.4"/></svg>',
  dm: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="9" rx="1" fill="#dfe8ef" stroke="#5c7a94"/><rect x="4" y="6" width="3" height="3" fill="#5c7a94"/><rect x="9" y="6" width="3" height="3" fill="#5c7a94"/><path d="M5 12v2M11 12v2" stroke="#5c7a94"/></svg>',
  bl: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="7" width="12" height="8" rx="1" fill="#c9d1d8" stroke="#5c6f80"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="#5c6f80" stroke-width="1.6"/><circle cx="8" cy="11" r="1.3" fill="#2d7dd2"/></svg>',
};
const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const inp = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const low = (t) => String(t || '').trim().toLowerCase();
const today = () => new Date().toLocaleDateString('fr-FR');
export const nameOk = (n) => /^[A-Za-z0-9-]{1,15}$/.test(n) && !/^\d+$/.test(n);

// Applique ce qui attend un redémarrage (nouveau nom, mises à jour).
export function restartPC(S, pc, why = 'restart') {
  if (pc.newName) { pc.host = pc.newName; pc.newName = null; }
  if (pc.wu?.state === 'restart') { pc.wu.state = 'idle'; }
  pc.needRestart = false;
  S.emit('pc-restart', { why, name: pc.host });
}

// ===================================================================================
// 1. Paramètres (Informations, Windows Update, Comptes, Accès professionnel, Applications)
// ===================================================================================
export function settingsApp({ S, pc }) {
  let page = 'home', sub = null, dlg = null, msg = '', lastVia = null;
  const body = h('div', { class: 'win-body stg ws' });
  const go = (p, via) => { if (via) lastVia = via; page = p; sub = null; dlg = null; msg = ''; draw(); S.emit('set-page', { page: p, via: lastVia }); };
  const item = (t, p, ico = '›') => h('button', { class: 'stg-item', type: 'button', onclick: () => go(p) }, `${ico} ${t}`);
  const NAV = [['sys', 'Système'], ['apps', 'Applications'], ['acc', 'Comptes'], ['wu', 'Windows Update']];
  const navOf = (p) => ({ home: 'sys', about: 'sys', sys: 'sys', apps: 'apps', acc: 'acc', other: 'acc', work: 'acc', wu: 'wu', wuhist: 'wu' }[p]);

  // ---- Windows Update ----
  const wu = pc.wu || (pc.wu = { rounds: [], pending: [], state: 'uptodate', history: [] });
  function wuCheck() {
    if (wu.state === 'restart') { msg = 'Un redémarrage est nécessaire avant de chercher de nouvelles mises à jour.'; return draw(); }
    wu.state = 'checking'; draw();
    setTimeout(() => {
      if (!wu.pending.length && wu.rounds.length) wu.pending = wu.rounds.shift();
      wu.state = wu.pending.length ? 'found' : 'uptodate';
      wu.checked = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      draw(); S.emit('wu-check', { found: wu.pending.length, uptodate: wu.state === 'uptodate' });
    }, 700);
  }
  function wuInstall() {
    const kbs = wu.pending.map((u) => u.kb);
    wu.state = 'installing'; draw();
    setTimeout(() => {
      wu.pending.forEach((u) => wu.history.unshift({ ...u, date: today(), ok: true }));
      wu.pending = []; wu.state = 'restart'; pc.needRestart = true;
      draw(); S.emit('wu-install', { kbs });
    }, 900);
  }
  function wuPage() {
    const s = wu.state;
    const head = s === 'uptodate' ? ['✅', 'Vous êtes à jour', wu.checked ? `Dernière vérification : aujourd’hui, ${wu.checked}` : '']
      : s === 'checking' ? ['🔄', 'Recherche de mises à jour…', ''] : s === 'found' ? ['⬇️', 'Mises à jour disponibles', '']
        : s === 'installing' ? ['⏳', 'Installation en cours…', 'Ne redémarrez pas l’ordinateur.'] : s === 'restart' ? ['🔁', 'Redémarrage requis', 'Le PC doit redémarrer pour terminer l’installation.'] : ['🔎', 'Windows Update', 'Recherchez les mises à jour.'];
    return [h('h2', {}, 'Windows Update'), h('div', { class: 'ws-wu' }, h('span', { class: 'ws-big' }, head[0]), h('div', {}, h('b', {}, head[1]), h('br'), h('small', {}, head[2]))),
      msg ? h('p', { class: 'ws-msg' }, msg) : null,
      s === 'found' ? [h('div', { class: 'ws-list' }, wu.pending.map((u) => h('div', { class: 'ws-row' }, h('span', {}, u.title), h('small', {}, `(${u.kb})`)))), h('div', { class: 'brow' }, btn('Tout télécharger et installer', wuInstall, { primary: true }))]
        : s === 'restart' ? h('div', { class: 'brow' }, btn('Redémarrer maintenant', () => { restartPC(S, pc, 'wu'); msg = 'Le PC a redémarré.'; draw(); }, { primary: true }))
          : s === 'checking' || s === 'installing' ? null : h('div', { class: 'brow' }, btn('Rechercher des mises à jour', wuCheck, { primary: true })),
      item('Historique des mises à jour', 'wuhist', '🕘'), h('button', { class: 'stg-item', type: 'button', onclick: () => S.coach('Les options avancées (heures d’activité, autres produits Microsoft) ne servent pas ici.') }, '⚙️ Options avancées')];
  }
  function wuHist() {
    S.emit('wu-history', {});
    return [h('h2', {}, 'Windows Update › Historique des mises à jour'),
      wu.history.length ? h('div', { class: 'ws-list' }, wu.history.map((u) => h('div', { class: 'ws-row' }, h('span', {}, `${u.title} (${u.kb})`), h('small', { class: u.ok ? '' : 'bad' }, u.ok ? `Installée le ${u.date}` : `Échec de l’installation le ${u.date} - ${u.code || ''}`)))) : h('p', { class: 'small' }, 'Aucune mise à jour installée.'),
      h('button', { class: 'stg-item', type: 'button', onclick: () => go('wu') }, '‹ Windows Update')];
  }

  // ---- Système › Informations : renommer ce PC ----
  function about() {
    return [h('h2', {}, 'Système › Informations'),
      h('div', { class: 'ws-kv' }, h('span', {}, 'Nom de l’appareil'), h('b', {}, pc.host + (pc.newName ? ` (deviendra ${pc.newName} au redémarrage)` : '')), h('span', {}, 'Processeur'), h('span', {}, pc.cpu || 'Intel(R) Core(TM) i5-1345U'), h('span', {}, 'Mémoire RAM installée'), h('span', {}, pc.ram || '16,0 Go'),
        h('span', {}, 'Édition'), h('span', {}, 'Windows 11 Professionnel'), h('span', {}, 'Version'), h('span', {}, '24H2')),
      dlg === 'rename' ? (() => { const n = inp('', { placeholder: 'ex. PC-COMPTA-07', 'aria-label': 'Nouveau nom' }); const e = h('p', { class: 'ws-msg' });
        return h('div', { class: 'ws-dlg' }, h('b', {}, 'Renommer votre PC'), h('p', { class: 'small' }, 'Vous pouvez utiliser une combinaison de lettres, de traits d’union et de chiffres (15 caractères au maximum).'), n, e,
          h('div', { class: 'brow' }, btn('Suivant', () => { const v = n.value.trim(); if (!nameOk(v)) { e.textContent = 'Ce nom n’est pas valide : lettres, chiffres et traits d’union, 15 caractères au maximum.'; return; } pc.newName = v.toUpperCase(); pc.needRestart = true; dlg = 'renamed'; draw(); S.emit('pc-rename', { name: pc.newName, via: 'settings' }); }, { primary: true }), btn('Annuler', () => { dlg = null; draw(); }))); })()
        : dlg === 'renamed' ? h('div', { class: 'ws-dlg' }, h('b', {}, 'Redémarrez votre PC pour appliquer le nouveau nom'), h('div', { class: 'brow' }, btn('Redémarrer maintenant', () => { dlg = null; restartPC(S, pc, 'rename'); draw(); }, { primary: true }), btn('Redémarrer plus tard', () => { dlg = null; draw(); })))
          : h('div', { class: 'brow' }, btn('Renommer ce PC', () => { dlg = 'rename'; draw(); }))];
  }

  // ---- Comptes › Autres utilisateurs ----
  function other() {
    const U = pc.users || [];
    return [h('h2', {}, 'Comptes › Autres utilisateurs'),
      h('div', { class: 'ws-list' }, U.map((u) => h('div', { class: 'ws-row' + (sub === u ? ' on' : ''), onclick: () => { sub = u; dlg = null; draw(); } }, h('span', {}, `👤 ${u.full || u.name}`), h('small', {}, u.admin ? 'Administrateur' : 'Utilisateur standard')))),
      sub ? h('div', { class: 'ws-dlg' }, h('b', {}, `${sub.full || sub.name}`),
        dlg === 'type' ? (() => { const s = h('select', { class: 'win-in', 'aria-label': 'Type de compte' }, h('option', { value: 'std', selected: !sub.admin }, 'Utilisateur standard'), h('option', { value: 'adm', selected: sub.admin }, 'Administrateur'));
          return [h('label', { class: 'ad-f' }, h('span', {}, 'Type de compte :'), s), h('div', { class: 'brow' }, btn('OK', () => { sub.admin = s.value === 'adm'; dlg = null; draw(); S.emit('acct-type', { user: sub.name, admin: sub.admin, via: 'settings' }); }, { primary: true }), btn('Annuler', () => { dlg = null; draw(); }))]; })()
          : h('div', { class: 'brow' }, btn('Modifier le type de compte', () => { dlg = 'type'; draw(); }), btn('Supprimer', () => S.coach('On ne supprime pas un compte : ses fichiers partiraient avec. Change plutôt son type.')))) : h('p', { class: 'small' }, 'Touche un compte.')];
  }

  // ---- Comptes › Accès professionnel ou scolaire (joindre à Microsoft Entra) ----
  function work() {
    const E = pc.entra || (pc.entra = {});
    if (dlg === 'join') {
      const mail = inp('', { type: 'email', placeholder: 'prenom.nom@entreprise.fr', 'aria-label': 'Adresse e-mail' });
      const pass = inp('', { type: 'password', placeholder: 'Mot de passe', 'aria-label': 'Mot de passe' });
      const err = h('p', { class: 'ws-msg' });
      return [h('h2', {}, 'Configurer un compte professionnel ou scolaire'), h('div', { class: 'ws-dlg ms' }, h('b', {}, 'Microsoft'), h('p', {}, 'Se connecter'), mail, pass, err,
        h('div', { class: 'brow' }, btn('Suivant', () => {
          const m = low(mail.value), ok = pc.tenantUsers?.[m] && pc.tenantUsers[m] === pass.value;
          if (!/@entreprise\.fr$/.test(m)) { err.textContent = 'Ce compte n’existe pas dans l’organisation. Utilisez prenom.nom@entreprise.fr.'; S.emit('en-join', { ok: false, email: m, err: 'compte' }); return; }
          if (!ok) { err.textContent = 'Votre compte ou mot de passe est incorrect.'; S.emit('en-join', { ok: false, email: m, err: 'mdp' }); return; }
          dlg = { confirm: m }; draw();
        }, { primary: true }), btn('Annuler', () => { dlg = null; draw(); })))];
    }
    if (dlg?.confirm) return [h('h2', {}, 'Est-ce votre organisation ?'), h('div', { class: 'ws-dlg ms' }, h('p', {}, 'Vérifiez qu’il s’agit bien de votre organisation avant de continuer.'), h('div', { class: 'ws-kv' }, h('span', {}, 'Domaine'), h('b', {}, 'entreprise.fr'), h('span', {}, 'Utilisateur'), h('b', {}, dlg.confirm), h('span', {}, 'Type d’utilisateur'), h('span', {}, 'Administrateur')),
      h('p', { class: 'small' }, 'Si vous continuez, les stratégies système peuvent être activées et l’organisation pourra gérer cet appareil.'),
      h('div', { class: 'brow' }, btn('Joindre', () => { Object.assign(E, { joined: true, user: dlg.confirm, tenant: 'Entreprise', disabled: false, deviceId: E.deviceId || crypto.randomUUID?.() || 'b1c2d3e4-0000-4000-8000-123456789abc' }); const m = dlg.confirm; dlg = 'joined'; draw(); S.emit('en-join', { ok: true, email: m }); pc.onJoin?.(m); }, { primary: true }), btn('Annuler', () => { dlg = null; draw(); })))];
    if (dlg === 'joined') return [h('h2', {}, 'Vous êtes prêt'), h('div', { class: 'ws-dlg' }, h('p', {}, 'Cet appareil est joint à Entreprise.'), h('p', { class: 'small' }, 'La prochaine fois que vous vous connectez, utilisez votre compte professionnel.'), h('div', { class: 'brow' }, btn('Terminé', () => { dlg = null; draw(); }, { primary: true })))];
    return [h('h2', {}, 'Comptes › Accès professionnel ou scolaire'), h('p', { class: 'small' }, 'Accédez à des ressources telles que la messagerie, les applications et le réseau. La connexion signifie que votre organisation peut contrôler certains éléments de cet appareil.'),
      E.disabled ? h('p', { class: 'ws-msg bad' }, '⚠️ Votre organisation a désactivé cet appareil. Pour résoudre ce problème, contactez votre administrateur système et fournissez le code d’erreur 135011.') : null,
      E.joined || E.domain ? h('div', { class: 'ws-list' }, h('div', { class: 'ws-row' + (sub === 'acc' ? ' on' : ''), onclick: () => { sub = sub === 'acc' ? null : 'acc'; draw(); } },
        h('span', {}, E.joined ? `💼 Connecté à Entreprise via Microsoft Entra ID${E.user ? ` (${E.user})` : ''}` : '🏢 Connecté au domaine Active Directory ENTREPRISE'), h('small', {}, E.domain && E.joined ? 'Joint au domaine et à Entra (hybride)' : '')),
        sub === 'acc' ? h('div', { class: 'brow' }, btn('Infos', () => S.coach('« Infos » montre les stratégies reçues et la dernière synchronisation.')), btn('Déconnecter', () => {
          if (E.domain) return S.coach('Un PC hybride se retire du domaine (sysdm.cpl), pas d’ici.');
          dlg = 'leave'; draw();
        })) : null) : null,
      dlg === 'leave' ? h('div', { class: 'ws-dlg' }, h('b', {}, 'Voulez-vous vraiment supprimer ce compte ?'), h('p', { class: 'small' }, 'Vous perdrez l’accès aux ressources de l’organisation. Assurez-vous de connaître le mot de passe d’un compte administrateur local de ce PC.'),
        h('div', { class: 'brow' }, btn('Oui', () => { E.joined = false; E.user = null; dlg = null; sub = null; draw(); S.emit('en-leave', {}); }, { primary: true }), btn('Non', () => { dlg = null; draw(); }))) : null,
      E.joined ? null : h('div', { class: 'brow' }, btn('Connecter', () => S.coach('« Connecter » ajoute seulement un compte de travail (pour les applis). Pour JOINDRE le PC lui-même, touche « Joindre cet appareil à Microsoft Entra ID ».')), btn('Joindre cet appareil à Microsoft Entra ID', () => { dlg = 'join'; draw(); S.emit('set-page', { page: 'work-join', via: lastVia }); }, { primary: true }))];
  }

  // ---- Applications › Applications installées ----
  function apps() {
    const list = pc.apps || [];
    return [h('h2', {}, 'Applications › Applications installées'), h('p', { class: 'small' }, `${list.length} applications trouvées`),
      h('div', { class: 'ws-list' }, [...list].sort((a, b) => a.name.localeCompare(b.name)).map((a) => h('div', { class: 'ws-row' + (sub === a ? ' on' : ''), onclick: () => { sub = sub === a ? null : a; draw(); } },
        h('span', {}, h('b', {}, a.name), h('br'), h('small', {}, `${a.publisher || ''} · ${a.ver || ''}`)),
        sub === a ? btn('Désinstaller', () => { pc.apps = pc.apps.filter((x) => x !== a); sub = null; draw(); S.emit('app-uninstall', { name: a.name, via: 'settings' }); }) : h('small', {}, '⋯'))))];
  }

  function draw() {
    const nav = h('div', { class: 'stg-nav' }, h('div', { class: 'ws-me' }, '👤 ', pc.user || 'Utilisateur'), NAV.map(([id, t]) => h('button', { type: 'button', class: navOf(page) === id ? 'on' : '', onclick: () => go(id) }, t)));
    const P = {
      home: () => [h('h2', {}, 'Système'), item('Informations', 'about', 'ℹ️'), item('Windows Update', 'wu', '🔄')],
      sys: () => [h('h2', {}, 'Système'), item('Affichage', 'sys', '🖥️'), item('Son', 'sys', '🔊'), item('Stockage', 'sys', '💽'), item('Informations', 'about', 'ℹ️')],
      about, wu: wuPage, wuhist: wuHist, other, work, apps,
      acc: () => [h('h2', {}, 'Comptes'), item('Vos informations', 'acc', '👤'), item('Autres utilisateurs', 'other', '👥'), item('Accès professionnel ou scolaire', 'work', '💼')],
    };
    put(body, nav, h('div', { class: 'stg-main' }, P[page]()));
  }
  draw();
  const app = { id: 'settings', title: 'Paramètres', short: 'Paramètres', icon: IC.set, search: ['paramètres', 'parametres', 'settings', 'windows update', 'comptes'], el: winFrame({ title: 'Paramètres', icon: IC.set, cls: 'stg-win', body }), onOpen: (first, via) => { lastVia = via; draw(); } };
  return { app, go, refresh: draw };
}

// ===================================================================================
// 2. Gestionnaire de périphériques
// ===================================================================================
export function devmgmtApp({ S, pc, desk: getDesk }) {
  let sel = null, open = new Set(), props = null, tab = 'gen', upd = null;
  const body = h('div', { class: 'win-body dm' });
  const cats = () => [...new Set(pc.devices.map((d) => d.cat))].sort((a, b) => a.localeCompare(b));
  function draw() {
    const tree = h('div', { class: 'dm-tree' }, h('div', { class: 'dm-node root' }, `🖥️ ${pc.host}`),
      cats().map((c) => { const ds = pc.devices.filter((d) => d.cat === c); const bad = ds.some((d) => !d.ok); const isOpen = open.has(c) || bad;
        return [h('div', { class: 'dm-node cat', onclick: () => { open.has(c) ? open.delete(c) : open.add(c); draw(); } }, `${isOpen ? '⌄' : '›'} ${c}`),
          isOpen ? ds.map((d) => h('div', { class: 'dm-node dev' + (sel === d ? ' sel' : ''), onclick: () => { if (sel === d) { props = d; tab = 'gen'; upd = null; S.emit('dm-props', { dev: d.name, ok: d.ok }); } sel = d; draw(); } }, d.ok ? '▫️ ' : '⚠️ ', d.name)) : null]; }));
    put(body, h('div', { class: 'ad-menubar' }, h('span', {}, 'Fichier'), h('span', {}, 'Action'), h('span', { onclick: () => { if (!sel) return S.coach('Touche d’abord un périphérique (deux fois : ses propriétés).'); props = sel; tab = 'gen'; S.emit('dm-props', { dev: sel.name, ok: sel.ok }); draw(); } }, 'Propriétés'), h('span', { onclick: () => { S.emit('dm-scan', {}); S.coach('Windows a recherché les modifications sur le matériel : rien de nouveau.'); } }, 'Rechercher les modifications')),
      tree, props ? propsDlg(props) : h('p', { class: 'small' }, 'Touche deux fois un périphérique pour ouvrir ses propriétés. ⚠️ = pilote manquant ou en erreur.'));
  }
  function propsDlg(d) {
    const tabs = h('div', { class: 'tabs' }, [['gen', 'Général'], ['drv', 'Pilote'], ['det', 'Détails']].map(([id, t]) => h('span', { class: tab === id ? 'on' : '', onclick: () => { tab = id; draw(); S.emit('dm-tab', { tab: id, dev: d.name }); } }, t)));
    let main;
    if (upd === 'how') main = [h('b', {}, 'Comment voulez-vous rechercher des pilotes ?'),
      h('button', { class: 'stg-item', type: 'button', onclick: () => {
        const online = !!pc.internet && !d.noAuto;
        if (!online) { upd = 'none'; draw(); S.emit('dm-update', { dev: d.name, ok: false, how: 'auto' }); return; }
        upd = null; fixDev(d, 'auto');
      } }, '🔎 Rechercher automatiquement les pilotes'),
      h('button', { class: 'stg-item', type: 'button', onclick: () => { upd = 'browse'; draw(); } }, '📁 Parcourir mon poste de travail pour rechercher des pilotes')];
    else if (upd === 'none') main = [h('b', {}, 'Windows n’a pas pu trouver de pilotes pour votre périphérique'), h('p', { class: 'small' }, 'Pas de connexion Internet : Windows ne peut pas chercher en ligne. Les pilotes sont peut-être sur la clé USB du fabricant (D:\\Pilotes).'), h('div', { class: 'brow' }, btn('Fermer', () => { upd = null; draw(); }))];
    else if (upd === 'browse') {
      const s = h('select', { class: 'win-in', 'aria-label': 'Dossier' }, (pc.usb || []).map((f) => h('option', {}, f)));
      main = [h('b', {}, 'Rechercher les pilotes sur votre ordinateur'), h('label', { class: 'ad-f' }, h('span', {}, 'Rechercher des pilotes dans cet emplacement :'), s), h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: true }), ' Inclure les sous-dossiers'),
        h('div', { class: 'brow' }, btn('Suivant', () => {
          const f = s.value;
          if (d.fix && low(f) === low(d.fix)) { upd = null; fixDev(d, 'browse', f); return; }
          upd = 'bad'; draw(); S.emit('dm-update', { dev: d.name, ok: false, how: 'browse', folder: f });
        }, { primary: true }), btn('Annuler', () => { upd = null; draw(); }))];
    } else if (upd === 'bad') main = [h('b', {}, 'Les meilleurs pilotes pour votre périphérique ne se trouvent pas dans ce dossier'), h('p', { class: 'small' }, 'Le dossier ne contient pas de pilote pour ce matériel. Compare l’ID du matériel (onglet Détails) au nom du dossier : VEN_8086 = Intel, VEN_10EC = Realtek.'), h('div', { class: 'brow' }, btn('Fermer', () => { upd = null; draw(); }))];
    else if (tab === 'gen') main = [h('b', {}, d.name), h('div', { class: 'ws-kv' }, h('span', {}, 'Type de périphérique'), h('span', {}, d.cat), h('span', {}, 'Fabricant'), h('span', {}, d.maker || (d.ok ? 'Microsoft' : 'Inconnu'))),
      h('fieldset', { class: 'ipset' }, h('legend', {}, 'État du périphérique'), h('p', { class: d.ok ? '' : 'bad' }, d.ok ? 'Ce périphérique fonctionne correctement.' : `Les pilotes de ce périphérique ne sont pas installés. (Code ${d.code || 28})`)),
      d.ok ? null : h('div', { class: 'brow' }, btn('Mettre à jour le pilote', () => { upd = 'how'; draw(); }, { primary: true }))];
    else if (tab === 'drv') main = [h('div', { class: 'ws-kv' }, h('span', {}, 'Fournisseur'), h('span', {}, d.ok ? (d.maker || 'Microsoft') : 'Non disponible'), h('span', {}, 'Version du pilote'), h('span', {}, d.ok ? d.ver || '10.0.26100.1' : 'Non disponible')),
      h('div', { class: 'brow' }, btn('Mettre à jour le pilote', () => { upd = 'how'; tab = 'gen'; draw(); }), btn('Désinstaller l’appareil', () => S.coach('Désinstaller ne sert pas ici : il faut le BON pilote.')))];
    else main = [h('label', { class: 'ad-f' }, h('span', {}, 'Propriété :'), h('select', { class: 'win-in' }, h('option', {}, 'ID du matériel'))), h('div', { class: 'ws-list mono' }, h('div', { class: 'ws-row' }, d.hwid || 'ACPI\\PNP0C0A'), h('div', { class: 'ws-row' }, (d.hwid || '').split('&').slice(0, 2).join('&')))];
    return h('div', { class: 'ws-dlg dm-props' }, h('div', { class: 'ws-dh' }, h('b', {}, `Propriétés de : ${d.name}`), h('button', { class: 'nj-link', type: 'button', onclick: () => { props = null; upd = null; draw(); } }, '✕')), upd ? null : tabs, main);
  }
  function fixDev(d, how, folder) {
    d.ok = true; d.name = d.fixed || d.name; if (d.toCat) d.cat = d.toCat; d.maker = d.fixMaker || d.maker;
    d.onFix?.(pc); props = d; tab = 'gen'; draw();
    S.emit('dm-update', { dev: d.name, ok: true, how, folder, all: pc.devices.every((x) => x.ok) });
  }
  draw();
  return { id: 'devmgmt', title: 'Gestionnaire de périphériques', short: 'Gest. de périph.', icon: IC.dm, menu: null, search: ['gestionnaire de périphériques', 'devmgmt', 'periph'], el: winFrame({ title: 'Gestionnaire de périphériques', icon: IC.dm, cls: 'dm-win', body }), onOpen: () => draw() };
}

// ===================================================================================
// 3. BitLocker (Panneau de configuration › Système et sécurité › Chiffrement de lecteur BitLocker)
// ===================================================================================
export const blKey = () => Array.from({ length: 8 }, () => String(Math.floor(Math.random() * 999999)).padStart(6, '0')).join('-');
export const blId = () => Array.from({ length: 8 }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join('');
export function bitlockerApp({ S, pc }) {
  let step = null, backup = null;
  const body = h('div', { class: 'win-body bl' });
  const B = pc.bl || (pc.bl = { on: false });
  const st = (n) => { step = n; draw(); S.emit('bl-step', { step: n }); };
  function draw() {
    let main;
    if (step === 'save') main = [h('h3', {}, 'Comment voulez-vous sauvegarder votre clé de récupération ?'), h('p', { class: 'small' }, 'Une clé de récupération permet d’accéder à vos fichiers si vous avez des difficultés à déverrouiller votre PC. Il est conseillé d’en avoir plusieurs et de les conserver en lieu sûr.'),
      [['entra', 'Enregistrer sur votre compte Microsoft Entra'], ['usb', 'Enregistrer sur un disque mémoire flash USB'], ['file', 'Enregistrer dans un fichier'], ['print', 'Imprimer la clé de récupération']].map(([k, t]) => h('button', { class: 'stg-item', type: 'button', onclick: () => {
        if (k === 'entra' && !pc.entra?.joined) return S.coach('Ce PC n’est pas joint à Entra : impossible d’y enregistrer la clé.');
        if (k === 'usb' || k === 'print') { S.emit('bl-key', { how: k }); return S.coach(k === 'usb' ? 'Une clé USB qu’on range avec le PC… et qu’on perd avec lui. La règle de l’entreprise : la clé va dans Entra (et NinjaOne la lit).' : 'Une feuille imprimée, c’est un post-it géant. La règle : la clé va dans Entra.'); }
        if (k === 'file') { S.emit('bl-key', { how: k }); return S.coach('Windows refuse d’enregistrer la clé sur le disque qu’on chiffre. Et un fichier qui traîne n’est pas sûr : la règle, c’est Entra.'); }
        backup = k; S.emit('bl-key', { how: k }); st('scope');
      } }, `› ${t}`))];
    else if (step === 'scope') main = [h('h3', {}, 'Choisir dans quelle proportion le lecteur doit être chiffré'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'blsc', checked: true }), ' Ne chiffrer que l’espace disque utilisé (recommandé pour un PC neuf)'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'blsc' }), ' Chiffrer tout le lecteur'), h('div', { class: 'brow' }, btn('Suivant', () => st('mode'), { primary: true }))];
    else if (step === 'mode') main = [h('h3', {}, 'Choisir le mode de chiffrement à utiliser'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'blm', checked: true }), ' Nouveau mode de chiffrement (pour les disques fixes de cet appareil)'), h('label', { class: 'wcheck' }, h('input', { type: 'radio', name: 'blm' }), ' Mode Compatible (pour les disques amovibles)'), h('div', { class: 'brow' }, btn('Suivant', () => st('go'), { primary: true }))];
    else if (step === 'go') main = [h('h3', {}, 'Êtes-vous prêt à chiffrer ce lecteur ?'), h('label', { class: 'wcheck' }, h('input', { type: 'checkbox', checked: true }), ' Exécuter la vérification du système BitLocker'), h('p', { class: 'small' }, 'Le chiffrement peut prendre un certain temps ; vous pouvez continuer à travailler.'),
      h('div', { class: 'brow' }, btn('Démarrer le chiffrement', () => { turnOn(S, pc, backup, 'panel'); step = null; draw(); }, { primary: true }))];
    else main = [h('h3', {}, 'Chiffrement de lecteur BitLocker'), h('p', { class: 'small' }, 'Aidez à protéger vos fichiers et dossiers contre tout accès non autorisé en protégeant vos lecteurs avec BitLocker.'),
      h('b', {}, 'Lecteur du système d’exploitation'),
      h('div', { class: 'ws-row' }, h('span', {}, `💽 C: BitLocker ${B.on ? 'activé' : 'désactivé'}`),
        B.on ? h('span', {}, btn('Sauvegarder votre clé de récupération', () => S.coach(B.backup?.length ? `La clé est déjà sauvegardée (${B.backup.join(', ')}).` : 'Sauvegarde-la dans Entra.')), btn('Désactiver BitLocker', () => S.coach('Non ! On ne désactive pas BitLocker sur un portable.')))
          : btn('Activer BitLocker', () => { if (!pc.tpm && pc.tpm !== undefined) return S.coach('Pas de puce TPM : BitLocker ne peut pas démarrer.'); st('save'); }, { primary: true })),
      h('b', {}, 'Lecteurs de données amovibles - BitLocker To Go'), h('p', { class: 'small' }, 'Insérez un lecteur flash USB amovible pour utiliser BitLocker To Go.')];
    put(body, h('div', { class: 'bl-crumb' }, 'Panneau de configuration › Système et sécurité › Chiffrement de lecteur BitLocker'), main);
  }
  draw();
  return { id: 'bitlocker', title: 'Chiffrement de lecteur BitLocker', short: 'BitLocker', icon: IC.bl, el: winFrame({ title: 'Chiffrement de lecteur BitLocker', icon: IC.bl, cls: 'bl-win', body }), onOpen: () => { step = null; draw(); } };
}
function turnOn(S, pc, backup, via) {
  const B = pc.bl;
  B.on = true; B.keyId ||= blId(); B.key ||= blKey(); B.backup = backup ? [backup] : [];
  pc.onBitlocker?.(B);
  S.emit('bl-on', { backup, via, keyId: B.keyId });
}

// L'écran de récupération (le PC ne démarre pas sans la clé).
export function blRecovery({ S, pc, onOk }) {
  const B = pc.bl;
  const el = h('div', { class: 'blr' });
  let err = '';
  function draw() {
    const i = h('input', { class: 'blr-in', inputmode: 'numeric', placeholder: '000000-000000-000000-000000-000000-000000-000000-000000', 'aria-label': 'Clé de récupération' });
    put(el, h('h2', {}, 'Récupération BitLocker'), h('p', {}, 'Entrez la clé de récupération pour ce lecteur'), h('form', { onsubmit: (e) => { e.preventDefault();
      const ok = i.value.replace(/\D/g, '') === B.key.replace(/\D/g, '');
      S.emit('bl-unlock', { ok });
      if (ok) { el.replaceChildren(h('h2', {}, 'Windows démarre…'), h('p', {}, '✔ Lecteur déverrouillé.')); onOk?.(); } else { err = 'Cette clé de récupération n’est pas correcte. Réessayez.'; draw(); }
    } }, i, h('button', { class: 'blr-go' }, 'Entrée ⏎')), err ? h('p', { class: 'blr-err' }, err) : null,
    h('p', {}, 'Pour plus d’informations sur la façon de récupérer cette clé, accédez à https://aka.ms/recoverykeyfaq depuis un autre PC ou appareil mobile.'),
    h('p', {}, `Utilisez la touche Échap pour d’autres options de récupération.`), h('p', { class: 'blr-id' }, `ID de clé de récupération : ${B.keyId}`));
  }
  draw();
  return { el };
}

// ===================================================================================
// 4. Premier démarrage (OOBE) — Windows 11 Professionnel
// ===================================================================================
export function oobe({ S, pc, onDone }) {
  const el = h('div', { class: 'oobe' });
  const r = { region: null, kb: null, name: null, account: null, local: null, pass: null, privacy: null };
  let step = 'region', err = '';
  const STEPS = ['region', 'kb', 'net', 'name', 'how', 'signin', 'local', 'pass', 'privacy'];
  const next = (s) => { step = s; err = ''; draw(); S.emit('oobe-step', { step: s }); };
  const list = (opts, pick, sel) => h('div', { class: 'oobe-list' }, opts.map((o) => h('button', { type: 'button', class: sel === o ? 'on' : '', onclick: () => pick(o) }, o)));
  function draw() {
    let main, foot;
    const yes = (fn, t = 'Oui') => h('button', { class: 'oobe-go', type: 'button', onclick: fn }, t);
    if (step === 'region') { main = [h('h2', {}, 'S’agit-il du bon pays ou de la bonne région ?'), list(['Belgique', 'Canada', 'France', 'Luxembourg', 'Suisse'], (o) => { r.region = o; draw(); }, r.region)]; foot = yes(() => { if (!r.region) return; next('kb'); }); }
    else if (step === 'kb') { main = [h('h2', {}, 'S’agit-il de la bonne disposition de clavier ou de la bonne méthode d’entrée ?'), list(['Belge (point)', 'Canadien multilingue', 'Français', 'Suisse romand'], (o) => { r.kb = o; draw(); }, r.kb)]; foot = yes(() => { if (!r.kb) return; next('net'); }); }
    else if (step === 'net') { main = [h('h2', {}, 'Connectons-vous à un réseau'), h('p', {}, pc.cable ? '🔌 Ethernet : Connecté' : 'Aucun réseau détecté.'), pc.cable ? null : h('p', { class: 'small' }, 'Le pilote réseau manque peut-être.')]; foot = yes(() => next('name'), 'Suivant'); }
    else if (step === 'name') { const n = inp(r.name || '', { placeholder: 'ex. PC-COMPTA-07', 'aria-label': 'Nom de l’appareil' });
      main = [h('h2', {}, 'Nommer votre appareil'), h('p', {}, 'Donnez à votre appareil un nom unique et facilement reconnaissable. Il redémarrera après avoir été nommé.'), n, h('small', {}, '15 caractères au maximum : lettres, chiffres et traits d’union.'), err ? h('p', { class: 'oobe-err' }, err) : null];
      foot = h('div', { class: 'brow' }, h('button', { class: 'oobe-sec', type: 'button', onclick: () => { r.name = null; next('how'); } }, 'Ignorer pour l’instant'), yes(() => { const v = n.value.trim(); if (!nameOk(v)) { err = 'Ce nom n’est pas valide.'; return draw(); } r.name = v.toUpperCase(); next('how'); }, 'Suivant')); }
    else if (step === 'how') { main = [h('h2', {}, 'Comment voulez-vous configurer cet appareil ?'), list(['Configurer pour un usage personnel', 'Configurer pour le travail ou l’école'], (o) => { r.how = o; draw(); }, r.how)]; foot = yes(() => { if (!r.how) return; if (/personnel/.test(r.how)) { r.account = 'perso'; S.emit('oobe-step', { step: 'perso' }); return S.coach('Usage personnel = un compte Microsoft privé. Un PC d’entreprise se configure « pour le travail ».'); } next('signin'); }, 'Suivant'); }
    else if (step === 'signin') { main = [h('h2', {}, 'Configuration pour le travail ou l’école'), h('p', {}, 'Nous allons vous connecter avec votre compte professionnel ou scolaire.'), inp('', { placeholder: 'Adresse e-mail', 'aria-label': 'Adresse e-mail', onfocus: () => S.coach('Ici, on joindrait le PC à Entra avec le compte de l’utilisateur. Pour préparer le PC nous-mêmes, on prend « Options de connexion › Joindre un domaine à la place » : un compte local temporaire.') })];
      foot = h('div', { class: 'brow' }, h('button', { class: 'oobe-sec', type: 'button', onclick: () => next('opts') }, 'Options de connexion'), yes(() => S.coach('Pas de compte de l’utilisateur ici : prends « Options de connexion ».'), 'Suivant')); }
    else if (step === 'opts') { main = [h('h2', {}, 'Options de connexion'), list(['Clé de sécurité', 'Joindre un domaine à la place'], (o) => { if (/domaine/.test(o)) { r.account = 'local'; next('local'); } else S.coach('Pas de clé de sécurité ici.'); })]; foot = null; }
    else if (step === 'local') { const n = inp(r.local || '', { placeholder: 'Nom d’utilisateur', 'aria-label': 'Nom d’utilisateur' });
      main = [h('h2', {}, 'Qui va utiliser cet appareil ?'), h('p', {}, 'Quel nom voulez-vous utiliser ?'), n, err ? h('p', { class: 'oobe-err' }, err) : null];
      foot = yes(() => { const v = n.value.trim(); if (!v || /^(administrateur|administrator|admin|user|invité)$/i.test(v)) { err = 'Ce nom d’utilisateur est réservé ou vide. Choisissez-en un autre.'; return draw(); } r.local = v; next('pass'); }, 'Suivant'); }
    else if (step === 'pass') { const p1 = inp('', { type: 'password', 'aria-label': 'Mot de passe' }); const p2 = inp('', { type: 'password', 'aria-label': 'Confirmer le mot de passe' });
      main = [h('h2', {}, 'Créez un mot de passe facile à retenir'), p1, p2, h('small', {}, 'Puis trois questions de sécurité (le simulateur les remplit pour toi).'), err ? h('p', { class: 'oobe-err' }, err) : null];
      foot = yes(() => { if (!p1.value) { err = 'Un PC d’entreprise a TOUJOURS un mot de passe.'; return draw(); } if (p1.value !== p2.value) { err = 'Les mots de passe ne correspondent pas.'; return draw(); } r.pass = p1.value; next('privacy'); }, 'Suivant'); }
    else if (step === 'privacy') { const items = ['Localisation', 'Localiser mon appareil', 'Données de diagnostic facultatives', 'Saisie manuscrite et frappe', 'Expériences personnalisées', 'Identifiant de publicité'].map((t) => [t, h('input', { type: 'checkbox', checked: true })]);
      main = [h('h2', {}, 'Choisir les paramètres de confidentialité de votre appareil'), items.map(([t, c]) => h('label', { class: 'wcheck oobe-ck' }, c, ' ', t))];
      foot = yes(() => { r.privacy = items.filter(([, c]) => c.checked).map(([t]) => t); finish(); }, 'Accepter'); }
    put(el, h('div', { class: 'oobe-card' }, h('div', { class: 'oobe-steps' }, STEPS.map((s) => h('i', { class: STEPS.indexOf(s) <= STEPS.indexOf(step === 'opts' ? 'signin' : step) ? 'on' : '' }))), main, h('div', { class: 'oobe-foot' }, foot)));
  }
  function finish() {
    if (r.name) pc.host = r.name;
    if (r.local) { pc.user = r.local; (pc.users ||= []).unshift({ name: r.local, full: r.local, admin: true, enabled: true }); }
    put(el, h('div', { class: 'oobe-card' }, h('h2', {}, 'Bonjour'), h('p', {}, 'Préparation de Windows… ne mettez pas votre ordinateur hors tension.')));
    S.emit('oobe-done', { ...r });
    setTimeout(() => onDone?.(r), 700);
  }
  draw();
  return { el };
}

// ===================================================================================
// 5. Les commandes du poste (à brancher dans world.cmds)
// ===================================================================================
export function pcCmds({ S, pc, refresh = () => {} }) {
  const pad = (s, n) => String(s).padEnd(n);
  const yn = (b) => (b ? 'YES' : 'NO ');
  return async (line, l, io, fromPs) => {
    if (/^dsregcmd(\.exe)?\s+\/status\b/.test(l)) {
      const E = pc.entra || {};
      await io.wait(400);
      io.print(`\n+----------------------------------------------------------------------+\n| État de l’appareil                                                  |\n+----------------------------------------------------------------------+\n\n             AzureAdJoined : ${yn(E.joined)}\n          EnterpriseJoined : NO\n              DomainJoined : ${yn(E.domain)}${E.domain ? '\n                DomainName : ENTREPRISE' : ''}\n               Device Name : ${pc.host}\n\n+----------------------------------------------------------------------+\n| Détails de l’appareil                                               |\n+----------------------------------------------------------------------+\n\n                  DeviceId : ${E.joined ? E.deviceId || 'b1c2d3e4-0000-4000-8000-123456789abc' : ''}\n             DeviceAuthStatus : ${E.joined ? (E.disabled ? 'FAILED. Device is either disabled or deleted' : 'SUCCESS') : 'N/A'}\n\n+----------------------------------------------------------------------+\n| Détails du locataire                                                |\n+----------------------------------------------------------------------+\n\n                TenantName : ${E.joined ? 'Entreprise' : ''}\n\n`);
      S.emit('dsreg', { joined: !!E.joined, domain: !!E.domain, disabled: !!E.disabled });
      return true;
    }
    if (/^winget\b/.test(l)) {
      const a = l.replace(/^winget\s*/, '');
      const cat = pc.catalog || [];
      const findId = (q) => cat.find((c) => low(c.id) === low(q)) || cat.find((c) => low(c.name) === low(q));
      if (/^search\s+/.test(a)) {
        const q = a.replace(/^search\s+/, '').replace(/^"|"$/g, '');
        const hits = cat.filter((c) => [c.id, c.name].some((x) => low(x).includes(q.replace(/\s+/g, '').toLowerCase()) || low(x).includes(q)));
        io.print(hits.length ? `\n${pad('Nom', 28)} ${pad('ID', 30)} Version\n${'-'.repeat(70)}\n${hits.map((c) => `${pad(c.name, 28)} ${pad(c.id, 30)} ${c.ver}`).join('\n')}\n` : 'Aucun package ne correspond aux critères d’entrée.\n');
        S.emit('winget', { cmd: 'search', q, n: hits.length });
        return true;
      }
      if (/^install\b/.test(a)) {
        const q = (a.match(/--id\s+(\S+)/) || a.match(/^install\s+(?:-e\s+)?(?:--exact\s+)?"?([^"]+?)"?(\s+-|$)/) || [])[1];
        const c = q && findId(q.trim());
        if (!c) { io.print('Aucun package ne correspond aux critères d’entrée.\n'); S.emit('winget', { cmd: 'install', id: q, ok: false }); return true; }
        io.print(`Trouvé ${c.name} [${c.id}] Version ${c.ver}\nCette application vous est octroyée sous licence par son propriétaire.\nTéléchargement en cours…\n  ██████████████████████████████  100 %\n`); await io.wait(900);
        io.print('Hachage de l’installateur vérifié avec succès\nDémarrage de l’installation du package...\nInstallation réussie\n');
        (pc.apps ||= []).filter((x) => x.name === c.name).length || pc.apps.push({ name: c.name, ver: c.ver, publisher: c.publisher });
        S.emit('winget', { cmd: 'install', id: c.id, name: c.name, ok: true }); refresh();
        return true;
      }
      if (/^(uninstall|remove)\b/.test(a)) {
        const q = (a.match(/--id\s+(\S+)/) || a.match(/^\S+\s+"?([^"]+?)"?$/) || [])[1];
        const c = q && (findId(q) || { name: q });
        const had = (pc.apps || []).find((x) => low(x.name) === low(c?.name));
        if (!had) { io.print('Aucun package installé ne correspond aux critères d’entrée.\n'); S.emit('winget', { cmd: 'uninstall', id: q, ok: false }); return true; }
        await io.wait(600); pc.apps = pc.apps.filter((x) => x !== had); io.print('Démarrage de la désinstallation du package...\nDésinstallation réussie\n');
        S.emit('winget', { cmd: 'uninstall', id: q, name: had.name, ok: true }); refresh();
        return true;
      }
      if (/^list\b/.test(a)) {
        io.print(`\n${pad('Nom', 34)} ${pad('ID', 30)} Version\n${'-'.repeat(76)}\n${(pc.apps || []).map((x) => `${pad(x.name, 34)} ${pad(cat.find((c) => c.name === x.name)?.id || `ARP\\Machine\\${x.name.replace(/\s/g, '')}`, 30)} ${x.ver || ''}`).join('\n')}\n`);
        S.emit('winget', { cmd: 'list' });
        return true;
      }
      io.print('Gestionnaire de package Windows\nCommandes : search (chercher), install (installer), list (lister), upgrade, uninstall (désinstaller).\nExemple : winget install --id 7zip.7zip\n');
      return true;
    }
    if (/^msiexec(\.exe)?\b/.test(l)) {
      const path = (line.match(/\/i\s+"?([^"\s]+(?:\s[^"/]+)?)"?/i) || [])[1]?.trim();
      const quiet = /\s\/(qn|quiet)\b/i.test(l);
      const pkg = path && Object.entries(pc.msi || {}).find(([k]) => low(k) === low(path))?.[1];
      if (!path) { io.print('Windows ® Installer.\nmsiexec /i <fichier.msi> [/qn]   /i = installer, /qn = sans aucune fenêtre (silencieux)\n'); return true; }
      if (!pkg) { io.print(`Ce package d’installation n’a pas pu être ouvert. Vérifiez qu’il existe et que vous pouvez y accéder : ${path}\n`); S.emit('msi', { path, quiet, ok: false }); return true; }
      if (!quiet) { io.print(''); S.emit('msi', { path, quiet, ok: false, name: pkg.name, wizard: true }); S.coach(`L’assistant d’installation de ${pkg.name} s’ouvre et attend des clics (Suivant, J’accepte, Installer…). Sur 30 PC, impossible : ajoute /qn à la fin.`); return true; }
      await io.wait(900);
      applyMsi(pc, pkg);
      io.print(''); S.emit('msi', { path, quiet, ok: true, name: pkg.name }); refresh();
      return true;
    }
    if (/^manage-bde(\.exe)?\b/.test(l)) {
      const B = pc.bl || (pc.bl = { on: false });
      if (/-status\b/.test(l)) {
        io.print(`\nVolume C: [Windows]\n[Volume du système d’exploitation]\n\n    Taille :                    237,00 Go\n    Version BitLocker :         ${B.on ? '2.0' : 'Aucun'}\n    État de la conversion :     ${B.on ? 'Chiffrement intégral' : 'Déchiffrement intégral'}\n    Pourcentage chiffré :       ${B.on ? '100,0 %' : '0,0 %'}\n    Méthode de chiffrement :    ${B.on ? 'XTS-AES 128' : 'Aucun'}\n    État de la protection :     ${B.on ? 'Protection activée' : 'Protection désactivée'}\n    Protecteurs de clés :       ${B.on ? 'TPM, Mot de passe numérique' : 'Aucun trouvé'}\n`);
        S.emit('bde', { cmd: 'status', on: !!B.on }); return true;
      }
      if (/-protectors\s+-get\b/.test(l)) {
        if (!B.on) { io.print('ERREUR : aucun protecteur de clé trouvé.\n'); return true; }
        io.print(`\nVolume C: [Windows]\nTous les protecteurs de clés\n\n    TPM :\n      ID : {${blId()}-…}\n\n    Mot de passe numérique :\n      ID : {${B.keyId}-…}\n      Mot de passe :\n        ${B.key}\n`);
        S.emit('bde', { cmd: 'protectors' }); return true;
      }
      if (/-on\s+c:/.test(l)) {
        if (B.on) { io.print('ERREUR : le volume C: est déjà chiffré.\n'); return true; }
        await io.wait(700);
        io.print(`Ajout de protecteurs de clés : TPM, Mot de passe numérique\nID : {${(B.keyId ||= blId())}-…}\nLe chiffrement est en cours. La clé de récupération est sauvegardée dans Microsoft Entra ID (stratégie de l’entreprise).\n`);
        turnOn(S, pc, pc.entra?.joined ? 'entra' : null, 'cmd'); refresh();
        return true;
      }
      io.print('manage-bde -status | -on C: | -protectors -get C:\n'); return true;
    }
    if (/^rename-computer\b/.test(l)) {
      const n = (line.match(/-newname\s+"?([^"\s]+)"?/i) || [])[1];
      if (!n || !nameOk(n)) { io.print('Rename-Computer : le nom n’est pas valide (lettres, chiffres, traits d’union ; 15 caractères au maximum).\n'); return true; }
      pc.newName = n.toUpperCase(); pc.needRestart = true;
      S.emit('pc-rename', { name: pc.newName, via: 'ps' });
      if (/-restart\b/.test(l)) { io.print('Redémarrage…\n'); await io.wait(700); restartPC(S, pc, 'rename'); io.print(`Le PC a redémarré. Nom : ${pc.host}\n`); }
      else io.print(`AVERTISSEMENT : Les modifications seront prises en compte après le redémarrage de l’ordinateur ${pc.host}.\n`);
      refresh(); return true;
    }
    if (/^(restart-computer|shutdown(\.exe)?\s+\/r\b)/.test(l)) { io.print('Redémarrage…\n'); await io.wait(700); restartPC(S, pc, 'cmd'); io.print(`Le PC a redémarré (${pc.host}).\n`); refresh(); return true; }
    const lg = l.match(/^net\s+localgroup\s+(administrateurs|administrators)(?:\s+(\S+))?(?:\s+\/(add|delete))?\s*$/);
    if (lg) {
      const U = pc.users || [];
      if (lg[2] && lg[3]) {
        const u = U.find((x) => low(x.name) === low(lg[2]));
        if (!u) { io.print(`Erreur système 1332.\nLe mappage entre les noms de compte et les ID de sécurité n’a pas été effectué.\n`); return true; }
        u.admin = lg[3] === 'add'; io.print('La commande s’est terminée correctement.\n'); S.emit('acct-type', { user: u.name, admin: u.admin, via: 'cmd' }); S.emit('lg', { action: lg[3], user: u.name }); refresh(); return true;
      }
      io.print(`Nom alias     Administrateurs\nCommentaire   Les membres du groupe Administrateurs disposent d’un accès complet et illimité à l’ordinateur\n\nMembres\n\n-------------------------------------------------------------------------------\nAdministrateur\n${U.filter((u) => u.admin).map((u) => u.name).join('\n')}\nLa commande s’est terminée correctement.\n`);
      S.emit('lg', { action: 'list' }); return true;
    }
    return false;
  };
}

// ===================================================================================
// 6. Explorateur de fichiers (la clé USB du technicien) : double-clic sur un .msi = l'assistant d'installation.
// pc.msi = { 'D:\\Agents\\x.msi': { name, ver, publisher, agent? } } ; pc.usb = dossiers de pilotes.
// Évènements : fx-open { path }, msi { path, quiet: false, ok, name, via: 'wizard' }
// ===================================================================================
export function applyMsi(pc, pkg) {
  if (pkg.agent) pkg.agent(pc);
  else if (!(pc.apps ||= []).some((x) => x.name === pkg.name)) pc.apps.push({ name: pkg.name, ver: pkg.ver, publisher: pkg.publisher });
}
export function explorerApp({ S, pc, onChange = () => {} }) {
  let path = 'Ce PC', sel = null, wiz = null;
  const body = h('div', { class: 'win-body fx' });
  const files = () => [...(pc.usb || []).map((f) => f + '\\'), ...Object.keys(pc.msi || {})];
  const kids = (p) => {
    if (p === 'Ce PC') return [['C:', 'drive', 'Disque local (C:)'], ['D:', 'drive', 'CLE-TECH (D:)']];
    if (p === 'C:') return [['C:\\Program Files', 'dir', 'Program Files'], ['C:\\Users', 'dir', 'Utilisateurs'], ['C:\\Windows', 'dir', 'Windows']];
    const pre = p + '\\';
    const out = new Map();
    files().filter((f) => f.startsWith(pre)).forEach((f) => { const rest = f.slice(pre.length); const [first, ...more] = rest.split('\\'); if (!first) return; const full = pre + first; out.set(full, [full, more.length || f.endsWith('\\') ? 'dir' : 'file', first]); });
    return [...out.values()];
  };
  const open = (it) => {
    if (it[1] !== 'file') { path = it[0]; sel = null; draw(); S.emit('fx-open', { path }); return; }
    if (/\.msi$/i.test(it[0])) { wiz = { path: it[0], step: 0 }; draw(); S.emit('fx-open', { path: it[0] }); }
  };
  function wizard() {
    const pkg = pc.msi[wiz.path];
    const nxt = (n) => { wiz.step = n; draw(); };
    const steps = [
      [`Bienvenue dans l’assistant d’installation de ${pkg.name}`, 'L’assistant va installer le programme sur cet ordinateur. Cliquez sur Suivant pour continuer.', [['Suivant', () => nxt(1)]]],
      ['Contrat de licence', 'Veuillez lire attentivement le contrat de licence. ☑ J’accepte les termes du contrat de licence.', [['J’accepte', () => nxt(2)]]],
      ['Prêt à installer', `Cliquez sur Installer pour commencer l’installation de ${pkg.name}.`, [['Installer', () => { nxt(3); setTimeout(() => { applyMsi(pc, pkg); nxt(4); onChange(); S.emit('msi', { path: wiz.path, quiet: false, ok: true, name: pkg.name, via: 'wizard' }); }, 700); }]]],
      ['Installation en cours…', 'Veuillez patienter.', []],
      [`${pkg.name} est installé`, 'Cliquez sur Terminer pour quitter l’assistant.', [['Terminer', () => { wiz = null; draw(); }]]],
    ][wiz.step];
    return h('div', { class: 'ws-dlg fx-wiz' }, h('b', {}, steps[0]), h('p', { class: 'small' }, steps[1]), h('div', { class: 'brow' }, steps[2].map(([t, fn]) => btn(t, fn, { primary: true })), wiz.step < 3 ? btn('Annuler', () => { wiz = null; draw(); }) : null));
  }
  function draw() {
    const up = path === 'Ce PC' ? null : path.length === 2 ? 'Ce PC' : path.slice(0, path.lastIndexOf('\\')) || 'Ce PC';
    put(body, h('div', { class: 'fx-bar' }, h('button', { class: 'nj-link', type: 'button', disabled: !up, onclick: () => { if (up) { path = up; draw(); } } }, '↑'), h('span', { class: 'mono' }, path === 'Ce PC' ? 'Ce PC' : path)),
      h('div', { class: 'ws-list' }, kids(path).map((it) => h('div', { class: 'ws-row' + (sel === it[0] ? ' on' : ''), ondblclick: () => open(it), onclick: () => { if (sel === it[0]) open(it); else { sel = it[0]; draw(); } } }, h('span', {}, it[1] === 'drive' ? '💽 ' : it[1] === 'dir' ? '📁 ' : '📦 ', it[2]), h('small', {}, it[1] === 'file' ? 'Package Windows Installer' : '')))),
      wiz ? wizard() : h('p', { class: 'small' }, 'Touche deux fois un élément pour l’ouvrir.'));
  }
  draw();
  return { id: 'explorer', title: 'Explorateur de fichiers', short: 'Explorateur', icon: '📁', menu: 'Système Windows', search: ['explorateur', 'fichiers', 'explorer'], el: winFrame({ title: 'Explorateur de fichiers', icon: '', cls: 'fx-win', body }), onOpen: () => draw(), refresh: draw, go: (p) => { path = p; sel = null; wiz = null; draw(); S.emit('fx-open', { path: p }); } };
}

// ===================================================================================
// 7. Microsoft Store (le magasin d'applications, version entreprise : catalogue pc.catalog)
// Évènements : store-search { q, n }, store-get { id, name }
// ===================================================================================
export function storeApp({ S, pc, onChange = () => {} }) {
  let q = '', msg = '';
  const body = h('div', { class: 'win-body st' });
  function draw() {
    const i = inp(q, { placeholder: 'Rechercher des applications', 'aria-label': 'Rechercher dans le Store' });
    const s = low(q);
    const hits = s ? (pc.catalog || []).filter((c) => low(c.name).includes(s) || low(c.publisher).includes(s)) : [];
    put(body, h('form', { class: 'st-bar', onsubmit: (e) => { e.preventDefault(); q = i.value.trim(); msg = ''; draw(); S.emit('store-search', { q, n: (pc.catalog || []).filter((c) => low(c.name).includes(low(q))).length }); } }, i, btn('🔍', null)),
      msg ? h('p', { class: 'ws-msg' }, msg) : null,
      s ? h('div', { class: 'ws-list' }, hits.length ? hits.map((c) => { const have = (pc.apps || []).some((a) => a.name === c.name); return h('div', { class: 'ws-row' }, h('span', {}, h('b', {}, c.name), h('br'), h('small', {}, `${c.publisher} · Gratuit`)), have ? h('small', {}, 'Installé') : btn('Obtenir', () => { (pc.apps ||= []).push({ name: c.name, ver: c.ver, publisher: c.publisher }); msg = `${c.name} est installé ✓`; draw(); onChange(); S.emit('store-get', { id: c.id, name: c.name }); }, { primary: true })); }) : h('p', { class: 'small' }, 'Aucun résultat.'))
        : h('p', { class: 'small' }, 'Le Microsoft Store de l’entreprise : seules les applications autorisées apparaissent.'));
  }
  draw();
  return { id: 'store', title: 'Microsoft Store', short: 'Store', icon: '🛍️', menu: null, search: ['store', 'microsoft store', 'magasin'], el: winFrame({ title: 'Microsoft Store', icon: '', cls: 'st-win', body }), onOpen: () => draw() };
}
