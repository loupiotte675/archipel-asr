// Sauvegarde : le module « Sauvegarde » de la console NinjaOne (tableau de bord, plans, restauration,
// Microsoft 365) branché sur ninjaOne({ ext }), et l'Explorateur de fichiers avec « Versions précédentes ».
// Disposition d'après les vraies consoles ; toutes les données sont inventées.
import { h } from '../ui.js';
import { winFrame } from './win.js';
const fxIco = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 4h5l1.5 1.5H15V13H1z" fill="#e8b33a"/><path d="M1 6h14v7H1z" fill="#f6cd5b"/></svg>';

/*
model.backup = {
  plans:  [{ name, type: 'files'|'image', include: ['C:\\Users\\*\\Documents', …], exclude: ['*.tmp', …], dest: 'cloud'|'local'|'hybrid',
             nas: '\\\\NAS01\\Sauvegardes', sched: { freq: 'daily'|'hourly'|'weekly', time: '21:00', day: 'Dimanche' }, keep: 30, devices: [ids] }],
  m365:   { tenant, users: [{ name, mail, licensed, mails: [{ id, subject, from, date, folder, deleted }], drive: [{ path, versions: ['date', …], deleted }] }] },
  restores: [ … ]
}
device.backup = { plan, jobs: [{ date, type, status: 'ok'|'warn'|'fail'|'none', size, err, skipped: [] }], points: [{ date, files: [{ path, size, mod }] }] }
Évènements : bk-page {tab}, bk-dev {id}, bk-job {id, status}, bk-run {id, ok, plan}, bk-plan-open, bk-plan-new, bk-plan-save {ok, isNew, …plan},
             bk-plan-assign {plan, id, on}, bk-restore-open {id, via}, bk-restore-point {id, date}, bk-restore-nav {path}, bk-restore-pick {path, on},
             bk-restore {ok, id, date, paths, dest, alt, mode, why}, bk-download {id, date, paths}, bk-image-restore {id, date, target},
             bk-m365-user {mail}, bk-m365-tab {tab}, bk-m365-restore {ok, kind, mail, item, target, to}
*/
export const FREQ = [['hourly', 'Toutes les heures'], ['daily', 'Tous les jours'], ['weekly', 'Toutes les semaines']];
export const DEST = [['cloud', 'Cloud (NinjaOne)'], ['local', 'Local (NAS / partage réseau)'], ['hybrid', 'Hybride : local + cloud']];
const destLabel = (d) => (DEST.find((x) => x[0] === d) || [, d])[1];
const ST = { ok: ['✔ Réussie', 'ok'], warn: ['⚠ Avertissement', 'warn'], fail: ['✖ Échec', 'bad'], none: ['— Jamais sauvegardé', 'off'], running: ['⟳ En cours', 'warn'] };
const folderOf = (p) => p.slice(0, p.lastIndexOf('\\'));
const baseOf = (p) => p.slice(p.lastIndexOf('\\') + 1);

export function backupExt() {
  let tab = 'overview', selPlan = null, planNew = false, rs = null, mUser = null, mTab = 'mail', imgFor = null;
  const lastJob = (d) => d.backup?.jobs?.[0] || { status: 'none' };

  // ---------- L'assistant de restauration (fichiers) ----------
  function startRestore(A, d, via) { rs = { id: d.id, date: null, cwd: null, picked: new Set(), dest: 'orig', alt: '', mode: 'keep' }; tab = 'restore'; A.go('backup'); A.S.emit('bk-restore-open', { id: d.id, via }); }
  function restoreView(A) {
    const { h: _, btn, field, say, S } = A;
    const devs = A.model.devices.filter((d) => d.backup?.points?.length);
    if (!rs) {
      return h('div', {}, h('h3', { class: 'nj-h3' }, 'Restaurer des fichiers : choisis l’appareil'),
        A.table(['Appareil', 'Dernier point de restauration', 'Plan'], devs.map((d) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { rs = { id: d.id, date: null, cwd: null, picked: new Set(), dest: 'orig', alt: '', mode: 'keep' }; A.render(); S.emit('bk-restore-open', { id: d.id, via: 'restore' }); } }, h('b', {}, d.name), h('span', {}, d.backup.points[0].date), h('span', {}, d.backup.plan || '—')))));
    }
    const d = A.devOf(rs.id);
    const back = h('button', { class: 'nj-link', type: 'button', onclick: () => { rs = null; A.render(); } }, '‹ Choisir un autre appareil');
    if (!rs.date) {
      return h('div', {}, back, h('h3', { class: 'nj-h3' }, `${d.name} : choisis le point de restauration (la date de la copie)`),
        A.table(['Date', 'Type', 'Fichiers'], d.backup.points.map((p) => h('button', { class: 'nj-tr bk-point', type: 'button', onclick: () => { rs.date = p.date; rs.cwd = null; A.render(); S.emit('bk-restore-point', { id: d.id, date: p.date }); } }, h('b', {}, p.date), h('span', {}, p.kind || 'Fichiers et dossiers'), h('span', {}, `${p.files.length} fichiers`)))));
    }
    const pt = d.backup.points.find((p) => p.date === rs.date);
    const roots = [...new Set(pt.files.map((f) => f.path.split('\\').slice(0, 2).join('\\')))];
    const cwd = rs.cwd;
    const inDir = cwd ? pt.files.filter((f) => f.path.startsWith(cwd + '\\')) : [];
    const subs = cwd ? [...new Set(inDir.map((f) => f.path.slice(cwd.length + 1)).filter((r) => r.includes('\\')).map((r) => r.split('\\')[0]))] : roots;
    const files = cwd ? inDir.filter((f) => !f.path.slice(cwd.length + 1).includes('\\')) : [];
    const nav = (p) => { rs.cwd = p; A.render(); S.emit('bk-restore-nav', { path: p }); };
    const pick = (p, on) => { if (on) rs.picked.add(p); else rs.picked.delete(p); A.render(); S.emit('bk-restore-pick', { path: p, on }); };
    const crumbs = cwd ? cwd.split('\\').map((x, i, a) => h('button', { class: 'nj-link', type: 'button', onclick: () => nav(i === 0 ? null : a.slice(0, i + 1).join('\\')) }, x)) : [];
    const altIn = h('input', { class: 'nj-in', value: rs.alt, placeholder: 'C:\\Restauration', oninput: (e) => { rs.alt = e.target.value; } });
    const doIt = () => {
      const paths = [...rs.picked];
      if (!paths.length) { say('Coche d’abord au moins un fichier ou un dossier à restaurer.'); return S.emit('bk-restore', { ok: false, why: 'empty' }); }
      if (!d.online) { say(`« ${d.name} » est hors ligne : la restauration attendra qu’il se reconnecte. Allume-le d’abord (ou télécharge les fichiers).`); return S.emit('bk-restore', { ok: false, why: 'offline', id: d.id }); }
      if (rs.dest === 'alt' && !/^[A-Za-z]:\\|^\\\\/.test(rs.alt.trim())) { say('Indique un dossier de destination complet (ex. C:\\Restauration).'); return S.emit('bk-restore', { ok: false, why: 'alt' }); }
      const all = pt.files.filter((f) => paths.some((p) => f.path === p || f.path.startsWith(p + '\\')));
      const r = { ok: true, id: d.id, date: rs.date, paths, files: all.map((f) => f.path), dest: rs.dest, alt: rs.alt.trim(), mode: rs.mode };
      (A.model.backup.restores ||= []).push(r);
      d.restored = (d.restored || []).concat(r);
      A.log(d, `Restauration de ${all.length} fichier(s) du ${rs.date} vers ${rs.dest === 'orig' ? 'l’emplacement d’origine' : rs.alt}`);
      say(`✔ Restauration terminée : ${all.length} fichier(s) du ${rs.date} remis ${rs.dest === 'orig' ? (rs.mode === 'overwrite' ? 'à leur place (les fichiers actuels ont été remplacés)' : 'à leur place (les fichiers actuels sont gardés, les restaurés ont « (restauré) » dans leur nom)') : `dans ${rs.alt.trim()}`}.`);
      S.emit('bk-restore', r);
    };
    const dl = () => { const paths = [...rs.picked]; if (!paths.length) return say('Coche d’abord un fichier.'); say(`⬇ Téléchargement de ${paths.length} élément(s) en .zip dans ton dossier Téléchargements.`); S.emit('bk-download', { id: d.id, date: rs.date, paths }); };
    return h('div', { class: 'bk-rs' }, back,
      h('h3', { class: 'nj-h3' }, `${d.name} · copie du ${rs.date} `, h('button', { class: 'nj-link', type: 'button', onclick: () => { rs.date = null; rs.picked.clear(); A.render(); } }, '(changer de date)')),
      h('div', { class: 'bk-crumb' }, h('button', { class: 'nj-link', type: 'button', onclick: () => nav(null) }, '🖥 ' + d.name), ...crumbs.flatMap((c) => [' › ', c])),
      h('div', { class: 'bk-tree' },
        subs.map((s) => { const p = cwd ? `${cwd}\\${s}` : s; return h('div', { class: 'bk-it' }, h('input', { type: 'checkbox', 'aria-label': `Choisir ${s}`, checked: rs.picked.has(p), onchange: (e) => pick(p, e.target.checked) }), h('button', { class: 'nj-link bk-dir', type: 'button', onclick: () => nav(p) }, '📁 ' + s)); }),
        files.map((f) => h('div', { class: 'bk-it' }, h('input', { type: 'checkbox', 'aria-label': `Choisir ${baseOf(f.path)}`, checked: rs.picked.has(f.path), onchange: (e) => pick(f.path, e.target.checked) }), h('span', { class: 'bk-file' }, '📄 ' + baseOf(f.path)), h('small', {}, `${f.size} · modifié le ${f.mod}`))),
        !subs.length && !files.length ? h('p', { class: 'nj-empty' }, 'Dossier vide dans cette copie.') : null),
      h('p', { class: 'nj-help' }, `${rs.picked.size} élément(s) coché(s)`),
      h('div', { class: 'bk-opts' },
        field('Restaurer vers', h('select', { class: 'nj-in', onchange: (e) => { rs.dest = e.target.value; A.render(); } }, [['orig', 'L’emplacement d’origine'], ['alt', 'Un autre dossier']].map(([v, t]) => h('option', { value: v, selected: rs.dest === v }, t)))),
        rs.dest === 'alt' ? field('Dossier de destination', altIn) : field('Si le fichier existe déjà', h('select', { class: 'nj-in', onchange: (e) => { rs.mode = e.target.value; } }, [['keep', 'Garder les deux (renommer le restauré)'], ['overwrite', 'Remplacer le fichier actuel']].map(([v, t]) => h('option', { value: v, selected: rs.mode === v }, t))))),
      h('div', { class: 'nj-row' }, btn('Restaurer', doIt, 'primary'), btn('⬇ Télécharger', dl)));
  }

  // ---------- Les plans ----------
  function planForm(A, p0) {
    const { btn, field, say, S } = A;
    const p = p0 ? { ...p0, include: [...p0.include], exclude: [...p0.exclude], sched: { ...p0.sched } } : { name: '', type: 'files', include: [], exclude: [], dest: 'cloud', nas: '', sched: { freq: 'daily', time: '21:00', day: 'Dimanche' }, keep: 30, devices: [] };
    const box = h('div', { class: 'bk-form' });
    const ta = (arr, ph, set) => h('textarea', { class: 'nj-in bk-ta', rows: 3, placeholder: ph, oninput: (e) => set(e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)) }, arr.join('\n'));
    const draw = () => box.replaceChildren(
      h('button', { class: 'nj-link', type: 'button', onclick: () => { selPlan = null; planNew = false; A.render(); } }, '‹ Plans de sauvegarde'),
      h('h3', { class: 'nj-h3' }, p0 ? `Plan « ${p0.name} »` : 'Nouveau plan de sauvegarde'),
      field('Nom', h('input', { class: 'nj-in', value: p.name, oninput: (e) => { p.name = e.target.value; } })),
      field('Type', h('select', { class: 'nj-in', onchange: (e) => { p.type = e.target.value; draw(); } }, [['files', 'Fichiers et dossiers'], ['image', 'Image (disque entier)']].map(([v, t]) => h('option', { value: v, selected: p.type === v }, t))), p.type === 'image' ? 'Tout le disque : système, programmes, réglages et données. Permet de tout reconstruire.' : 'Seulement les dossiers choisis. Plus léger et plus rapide.'),
      p.type === 'files' ? field('Dossiers inclus (un par ligne)', ta(p.include, 'C:\\Users\\*\\Documents', (x) => { p.include = x; }), '* = tous les profils. Exemple : C:\\Users\\*\\Desktop') : null,
      field('Exclusions (une par ligne)', ta(p.exclude, '*.tmp', (x) => { p.exclude = x; }), 'Ce qu’on ne sauvegarde pas : fichiers temporaires, vidéos perso, Téléchargements…'),
      field('Destination', h('select', { class: 'nj-in', onchange: (e) => { p.dest = e.target.value; draw(); } }, DEST.map(([v, t]) => h('option', { value: v, selected: p.dest === v }, t)))),
      p.dest !== 'cloud' ? field('Chemin local (NAS)', h('input', { class: 'nj-in', value: p.nas, placeholder: '\\\\NAS01\\Sauvegardes', oninput: (e) => { p.nas = e.target.value; } })) : null,
      field('Fréquence', h('select', { class: 'nj-in', onchange: (e) => { p.sched.freq = e.target.value; draw(); } }, FREQ.map(([v, t]) => h('option', { value: v, selected: p.sched.freq === v }, t)))),
      p.sched.freq !== 'hourly' ? field('Heure', h('input', { class: 'nj-in', type: 'time', value: p.sched.time, oninput: (e) => { p.sched.time = e.target.value; } })) : null,
      p.sched.freq === 'weekly' ? field('Jour', h('select', { class: 'nj-in', onchange: (e) => { p.sched.day = e.target.value; } }, ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((x) => h('option', { selected: p.sched.day === x }, x)))) : null,
      field('Conserver les versions (jours)', h('input', { class: 'nj-in', type: 'number', min: 1, value: p.keep, oninput: (e) => { p.keep = +e.target.value; } }), 'Combien de jours on peut revenir en arrière.'),
      h('div', { class: 'bk-assign' }, h('span', { class: 'nj-lbl' }, 'Appareils qui utilisent ce plan'),
        A.model.devices.map((d) => h('label', { class: 'bk-chk' }, h('input', { type: 'checkbox', checked: p.devices.includes(d.id), onchange: (e) => { if (e.target.checked) p.devices.push(d.id); else p.devices = p.devices.filter((x) => x !== d.id); } }), ` ${d.name}`, h('small', {}, ` ${d.role}`)))),
      h('div', { class: 'nj-row' }, btn('Enregistrer', save, 'primary')));
    function save() {
      const name = p.name.trim();
      const why = !name ? 'Donne un nom au plan.' : p.type === 'files' && !p.include.length ? 'Indique au moins un dossier à sauvegarder.' : p.dest !== 'cloud' && !/^\\\\[\w.-]+\\.+/.test(p.nas.trim()) ? 'Le chemin local doit être un partage réseau complet : \\\\NAS01\\Sauvegardes' : !(p.keep > 0) ? 'Durée de conservation invalide.' : (!p0 && A.model.backup.plans.some((x) => x.name.toLowerCase() === name.toLowerCase())) ? 'Un plan porte déjà ce nom.' : '';
      if (why) { say(why); return S.emit('bk-plan-save', { ok: false, why }); }
      const out = { ...p, name, nas: p.nas.trim() };
      if (p0) { const before = p0.devices; Object.assign(p0, out); before.filter((x) => !out.devices.includes(x)).forEach((id) => { const d = A.devOf(id); if (d.backup?.plan === p0.name) d.backup.plan = null; }); } else A.model.backup.plans.push(out);
      const plan = p0 || out;
      plan.devices.forEach((id) => { const d = A.devOf(id); d.backup ||= { jobs: [], points: [] }; if (d.backup.plan && d.backup.plan !== plan.name) { const old = A.model.backup.plans.find((x) => x.name === d.backup.plan); if (old) old.devices = old.devices.filter((x) => x !== id); } d.backup.plan = plan.name; });
      selPlan = null; planNew = false;
      say(`✔ Plan « ${name} » enregistré (${plan.devices.length} appareil(s)).`);
      const { type: kind, ...rest } = plan; S.emit('bk-plan-save', { ok: true, isNew: !p0, kind, ...rest });
    }
    draw();
    return box;
  }
  function plansView(A) {
    if (planNew) return planForm(A, null);
    if (selPlan) return planForm(A, A.model.backup.plans.find((x) => x.name === selPlan));
    const sched = (p) => p.sched.freq === 'hourly' ? 'Toutes les heures' : p.sched.freq === 'weekly' ? `${p.sched.day} ${p.sched.time}` : `Tous les jours ${p.sched.time}`;
    return h('div', {}, h('div', { class: 'nj-bar' }, h('h3', { class: 'nj-h3' }, 'Plans de sauvegarde'), A.btn('＋ Nouveau plan', () => { planNew = true; A.render(); A.S.emit('bk-plan-new', {}); }, 'primary')),
      A.table(['Nom', 'Type', 'Destination', 'Planification', 'Conservation', 'Appareils'], A.model.backup.plans.map((p) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { selPlan = p.name; A.render(); A.S.emit('bk-plan-open', { name: p.name }); } }, h('b', {}, p.name), h('span', {}, p.type === 'image' ? 'Image' : 'Fichiers'), h('span', {}, destLabel(p.dest)), h('span', {}, sched(p)), h('span', {}, `${p.keep} jours`), h('span', {}, String(p.devices.length)))), 'c6'));
  }

  // ---------- Microsoft 365 ----------
  function m365View(A) {
    const { btn, say, S } = A; const M = A.model.backup.m365;
    if (!M) return h('p', { class: 'nj-empty' }, 'Sauvegarde Microsoft 365 non activée pour ce client.');
    if (!mUser) return h('div', {}, h('h3', { class: 'nj-h3' }, `Microsoft 365 · ${M.tenant}`), h('p', { class: 'nj-help' }, 'Boîtes mail et OneDrive sauvegardés 3 fois par jour, conservés 1 an (même après la suppression du compte).'),
      A.table(['Utilisateur', 'Adresse', 'Licence', 'Dernière copie'], M.users.map((u) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { mUser = u.mail; mTab = 'mail'; A.render(); S.emit('bk-m365-user', { mail: u.mail }); } }, h('b', {}, u.name), h('span', {}, u.mail), h('span', { class: u.licensed ? 'ok' : 'warn' }, u.licensed ? 'Active' : 'Compte supprimé'), h('span', {}, M.last || 'Aujourd’hui 12:00')))));
    const u = M.users.find((x) => x.mail === mUser);
    const others = M.users.filter((x) => x.licensed && x.mail !== u.mail);
    const target = (id) => h('select', { class: 'nj-in bk-target', 'aria-label': 'Restaurer vers', id }, h('option', { value: 'orig' }, u.licensed ? 'Sa propre boîte / son OneDrive' : '(compte supprimé)'), others.map((o) => h('option', { value: o.mail }, `Vers ${o.name}`)));
    const tgt = target('bk-tg');
    const go = (kind, item) => {
      const to = tgt.value;
      if (to === 'orig' && !u.licensed) { say('Ce compte n’existe plus : restaure vers la boîte d’une autre personne (choisis-la dans « Restaurer vers »).'); return S.emit('bk-m365-restore', { ok: false, kind, mail: u.mail, why: 'deleted' }); }
      item.restoredTo = to === 'orig' ? u.mail : to;
      say(`✔ ${kind === 'mail' ? `Message « ${item.subject} »` : kind === 'mailbox' ? 'Boîte complète' : `Fichier « ${baseOf(item.path)} »`} restauré ${to === 'orig' ? 'à sa place' : `chez ${to} (dans un dossier « Restauration »)`}.`);
      S.emit('bk-m365-restore', { ok: true, kind, mail: u.mail, item: item.subject || item.path || 'mailbox', ver: item.ver, to: item.restoredTo });
    };
    const verSel = (f) => h('select', { class: 'nj-in bk-ver', 'aria-label': 'Version', onchange: (e) => { f.ver = e.target.value; } }, f.versions.map((x, i) => h('option', { value: x, selected: (f.ver || f.versions[0]) === x }, `${i === 0 ? 'Dernière copie' : 'Copie'} du ${x}`)));
    return h('div', {}, h('button', { class: 'nj-link', type: 'button', onclick: () => { mUser = null; A.render(); } }, '‹ Utilisateurs'),
      h('h3', { class: 'nj-h3' }, `${u.name} · ${u.mail}`, u.licensed ? '' : h('span', { class: 'warn' }, ' (compte supprimé)')),
      h('div', { class: 'nj-tabs' }, [['mail', 'Exchange (mails)'], ['drive', 'OneDrive']].map(([id, t]) => h('button', { class: mTab === id ? 'on' : '', type: 'button', onclick: () => { mTab = id; A.render(); S.emit('bk-m365-tab', { tab: id }); } }, t))),
      A.field('Restaurer vers', tgt),
      mTab === 'mail'
        ? h('div', {}, h('div', { class: 'nj-row' }, btn('Restaurer toute la boîte', () => go('mailbox', u))),
          A.table(['Dossier', 'Objet', 'De', 'Date', ''], u.mails.map((m) => h('div', { class: 'nj-tr' }, h('span', {}, m.folder), h('b', {}, m.subject, m.deleted ? h('small', { class: 'warn' }, ' (supprimé)') : ''), h('span', {}, m.from), h('span', {}, m.date), btn('Restaurer', () => go('mail', m)))), 'c5'))
        : A.table(['Fichier', 'Version', ''], u.drive.map((f) => h('div', { class: 'nj-tr' }, h('b', {}, f.path, f.deleted ? h('small', { class: 'warn' }, ' (supprimé)') : ''), verSel(f), btn('Restaurer', () => { f.ver ||= f.versions[0]; go('file', f); })))));
  }

  // ---------- Le tableau de bord Sauvegarde ----------
  function overview(A) {
    const ds = A.model.devices;
    const st = ds.map((d) => lastJob(d).status);
    const n = (k) => st.filter((x) => x === k).length;
    return h('div', {},
      h('div', { class: 'nj-cards' },
        A.card('Réussies', h('div', { class: 'ok bk-big' }, String(n('ok'))), 'dernière sauvegarde'),
        A.card('Avertissements', h('div', { class: 'warn bk-big' }, String(n('warn'))), 'des fichiers ignorés'),
        A.card('Échecs', h('div', { class: 'bad bk-big' }, String(n('fail'))), 'à traiter'),
        A.card('Sans sauvegarde', h('div', { class: 'off bk-big' }, String(n('none'))), 'aucun plan ou jamais lancée')),
      A.table(['Appareil', 'Statut', 'Dernière sauvegarde', 'Plan', 'Taille'], ds.map((d) => { const j = lastJob(d); const [t, c] = ST[j.status]; return h('button', { class: 'nj-tr bk-row', type: 'button', onclick: () => { A.openDev(d.id, 'backup'); A.setTab('backup'); A.S.emit('bk-dev', { id: d.id, name: d.name }); } }, h('b', {}, d.name), h('span', { class: c }, t), h('span', {}, j.date || '—'), h('span', {}, d.backup?.plan || '—'), h('span', {}, j.size || '—')); }), 'c5'));
  }

  const ext = {
    nav: [['backup', '💾', 'Sauvegarde']],
    pages: {
      backup: (A) => h('div', {}, h('h2', { class: 'nj-h' }, 'Sauvegarde'),
        h('div', { class: 'nj-tabs' }, [['overview', 'Tableau de bord'], ['plans', 'Plans'], ['restore', 'Restaurer'], ['m365', 'Microsoft 365']].map(([id, t]) => h('button', { class: tab === id ? 'on' : '', type: 'button', onclick: () => { tab = id; selPlan = null; planNew = false; if (id === 'restore') rs = null; A.render(); A.S.emit('bk-page', { tab: id }); } }, t))),
        tab === 'overview' ? overview(A) : tab === 'plans' ? plansView(A) : tab === 'restore' ? restoreView(A) : m365View(A)),
    },
    dtabs: [['backup', 'Sauvegarde']],
    dtab: {
      backup: (d, A) => {
        const b = d.backup || { jobs: [], points: [] };
        const plan = A.model.backup.plans.find((p) => p.name === b.plan);
        const run = () => {
          if (!plan) { A.say('Aucun plan de sauvegarde sur cet appareil : attribue-lui d’abord un plan (Sauvegarde › Plans).'); return A.S.emit('bk-run', { id: d.id, ok: false, why: 'noplan' }); }
          if (!d.online) { A.say(`« ${d.name} » est hors ligne : la sauvegarde ne peut pas démarrer. Il faut qu’il soit allumé et connecté.`); return A.S.emit('bk-run', { id: d.id, ok: false, why: 'offline' }); }
          const fix = d.backupFix ? d.backupFix(d, A.model) : true;
          const job = { date: `Aujourd’hui ${A.now()}`, type: plan.type === 'image' ? 'Image' : 'Fichiers', status: fix === true ? 'ok' : 'fail', size: fix === true ? (b.jobs[0]?.size || '4,2 Go') : '—', err: fix === true ? '' : fix };
          b.jobs.unshift(job); d.backup = b;
          if (job.status === 'ok') b.points.unshift({ date: job.date, kind: job.type === 'Image' ? 'Image' : 'Fichiers et dossiers', files: (b.points[0]?.files || []).slice() });
          A.log(d, `Sauvegarde manuelle (${plan.name}) : ${job.status === 'ok' ? 'réussie' : 'échec'}`);
          A.say(job.status === 'ok' ? `✔ Sauvegarde terminée avec succès (${plan.name}).` : `✖ La sauvegarde a encore échoué : ${job.err}`);
          A.S.emit('bk-run', { id: d.id, ok: job.status === 'ok', plan: plan.name, err: job.err });
        };
        return h('div', {},
          h('dl', { class: 'nj-dl' }, ...[['Plan', b.plan || 'Aucun'], ['Destination', plan ? `${destLabel(plan.dest)}${plan.nas ? ` · ${plan.nas}` : ''}` : '—'], ['Prochaine sauvegarde', plan ? (plan.sched.freq === 'hourly' ? 'Dans moins d’une heure' : `${plan.sched.freq === 'weekly' ? plan.sched.day : 'Ce soir'} ${plan.sched.time}`) : '—']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
          h('div', { class: 'nj-row' }, A.btn('▶ Sauvegarder maintenant', run, 'primary'), A.btn('↩ Restaurer des fichiers', () => startRestore(A, d, 'device')),
            plan?.type === 'image' ? A.btn('🖴 Restaurer l’image', () => { imgFor = d.id; A.render(); A.S.emit('bk-image-open', { id: d.id }); }) : null),
          imgFor === d.id ? imageBox(A, d) : null,
          h('h3', { class: 'nj-h3' }, 'Historique'),
          A.table(['Date', 'Type', 'Statut', 'Taille', 'Détail'], b.jobs.map((j, i) => { const [t, c] = ST[j.status]; return h('button', { class: 'nj-tr bk-job', type: 'button', onclick: () => { A.say(j.err ? `Détail : ${j.err}` : j.skipped?.length ? `Fichiers ignorés : ${j.skipped.join(' · ')}` : 'Sauvegarde complète, aucun problème.'); A.S.emit('bk-job', { id: d.id, i, status: j.status, err: j.err }); } }, h('span', {}, j.date), h('span', {}, j.type), h('span', { class: c }, t), h('span', {}, j.size), h('span', { class: 'bk-err' }, j.err || (j.skipped?.length ? `${j.skipped.length} fichier(s) ignoré(s)` : ''))); }), 'c5'));
      },
    },
  };
  // Restaurer l'image complète (sur la même machine ou une machine de secours).
  function imageBox(A, d) {
    const pts = d.backup.points.filter((p) => p.kind === 'Image');
    const ps = h('select', { class: 'nj-in', 'aria-label': 'Point de restauration' }, pts.map((p) => h('option', { value: p.date }, p.date)));
    const tg = h('select', { class: 'nj-in', 'aria-label': 'Cible' }, [['same', `Le même serveur (${d.name})`], ['vm', 'Une nouvelle machine virtuelle (Hyper-V)'], ['vhdx', 'Exporter en disque virtuel (.vhdx)']].map(([v, t]) => h('option', { value: v }, t)));
    return h('div', { class: 'bk-form' }, h('h3', { class: 'nj-h3' }, 'Restaurer l’image complète'), A.field('Point de restauration', ps), A.field('Restaurer sur', tg),
      h('p', { class: 'nj-help' }, '⚠ Restaurer sur le même serveur efface tout ce qui a changé depuis cette date.'),
      A.btn('Lancer la restauration', () => { imgFor = null; A.log(d, `Restauration de l’image du ${ps.value} (${tg.value})`); A.say(`✔ Restauration de l’image du ${ps.value} lancée (${tg.selectedOptions[0].textContent}).`); A.S.emit('bk-image-restore', { id: d.id, date: ps.value, target: tg.value }); }, 'primary'));
  }
  return ext;
}

// ---------- L'Explorateur de fichiers et « Versions précédentes » (clichés instantanés du serveur) ----------
// fs = { share: '\\\\SRV-FIC01\\Commun', files: [{ path (relatif, ex. 'Compta\\Budget.xlsx'), mod, size, dir? }], snaps: [{ date, files: [...] }] }
export function explorerFx({ S, fs, desktopFiles = [] }) {
  let cwd = '', props = null, pTab = 'prev', browse = null, toast = '';
  const el = h('div', { class: 'fx' });
  const list = (files, dir) => { const pre = dir ? dir + '\\' : ''; const kids = files.filter((f) => f.path.startsWith(pre) && f.path !== dir); const names = [...new Set(kids.map((f) => f.path.slice(pre.length).split('\\')[0]))]; return names.map((n) => { const p = pre + n; const f = files.find((x) => x.path === p); const isDir = files.some((x) => x.path.startsWith(p + '\\')) || f?.dir; return { name: n, path: p, dir: isDir, mod: f?.mod || '', size: f?.size || '' }; }).sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name)); };
  const exists = (p) => fs.files.some((f) => f.path === p || f.path.startsWith(p + '\\'));
  const snapsOf = (p) => fs.snaps.filter((s) => s.files.some((f) => f.path === p || f.path.startsWith(p + '\\'))).filter((s) => { const cur = fs.files.find((f) => f.path === p); const old = s.files.find((f) => f.path === p); return !cur || !old || old.mod !== cur.mod || old.dir; });
  const say = (t) => { toast = t; draw(); };
  function go(p, via = 'nav') { cwd = p; props = null; browse = null; toast = ''; draw(); S.emit('fx-nav', { path: p, via }); }
  function restore(p, snap, how) {
    const items = snap.files.filter((f) => f.path === p || f.path.startsWith(p + '\\'));
    if (how === 'restore') { fs.files = fs.files.filter((f) => !(f.path === p || f.path.startsWith(p + '\\'))).concat(items.map((f) => ({ ...f }))); say(`✔ « ${baseOf('\\' + p)} » remis dans l’état du ${snap.date} (la version actuelle a été remplacée).`); }
    else { const dest = 'Bureau'; desktopFiles.push(...items.map((f) => ({ ...f, from: snap.date }))); say(`✔ Copie de « ${baseOf('\\' + p)} » (version du ${snap.date}) posée sur ton Bureau. L’actuel n’a pas bougé.`); }
    props = null; browse = null; draw();
    S.emit(how === 'restore' ? 'fx-restore' : 'fx-copy', { path: p, date: snap.date, n: items.length });
  }
  function propsBox() {
    const p = props;
    const sn = snapsOf(p);
    const rows = sn.map((s) => h('div', { class: 'fx-vrow', role: 'button', tabindex: 0, onclick: () => { props_sel = s.date; draw(); S.emit('fx-prev-sel', { path: p, date: s.date }); } , 'data-on': props_sel === s.date ? '1' : '' }, h('span', {}, baseOf('\\' + p)), h('span', {}, s.date)));
    const sel = sn.find((s) => s.date === props_sel);
    const isDir = fs.files.some((f) => f.path.startsWith(p + '\\')) || sn.some((s) => s.files.some((f) => f.path.startsWith(p + '\\')));
    return h('div', { class: 'fx-props' }, h('div', { class: 'fx-ph' }, `Propriétés de : ${baseOf('\\' + p) || fs.share}`, h('button', { type: 'button', class: 'fx-x', onclick: () => { props = null; draw(); } }, '✕')),
      h('div', { class: 'fx-ptabs' }, ['Général', 'Partage', 'Sécurité', 'Versions précédentes'].map((t) => h('button', { type: 'button', class: (t === 'Versions précédentes') === (pTab === 'prev') ? 'on' : '', onclick: () => { pTab = t === 'Versions précédentes' ? 'prev' : 'gen'; draw(); if (pTab === 'prev') S.emit('fx-prev', { path: p }); } }, t))),
      pTab === 'prev'
        ? h('div', {}, h('p', { class: 'fx-help' }, 'Les versions précédentes proviennent des clichés instantanés du serveur (pris à 7 h et 12 h).'),
          h('div', { class: 'fx-vh' }, h('span', {}, 'Nom'), h('span', {}, 'Date de modification')),
          rows.length ? rows : h('p', { class: 'fx-help' }, 'Il n’existe aucune version précédente.'),
          h('div', { class: 'fx-pbtn' },
            isDir ? h('button', { type: 'button', disabled: !sel, onclick: () => { browse = { root: p, date: sel.date, cwd: p }; props = null; draw(); S.emit('fx-prev-open', { path: p, date: sel.date }); } }, 'Ouvrir') : null,
            h('button', { type: 'button', disabled: !sel, onclick: () => restore(p, sel, 'copy') }, 'Copier…'),
            h('button', { type: 'button', disabled: !sel, onclick: () => { if (confirm_(p, sel)) restore(p, sel, 'restore'); } }, 'Restaurer')))
        : h('p', { class: 'fx-help' }, `Emplacement : ${fs.share}${p ? '\\' + folderOf('\\' + p).slice(1) : ''}`));
  }
  let props_sel = null;
  const confirm_ = () => true;
  function draw() {
    const files = browse ? fs.snaps.find((s) => s.date === browse.date).files : fs.files;
    const dir = browse ? browse.cwd : cwd;
    const items = list(files, dir);
    const where = `${fs.share}${dir ? '\\' + dir : ''}${browse ? ` (${browse.date})` : ''}`;
    el.replaceChildren(
      h('div', { class: 'fx-bar' },
        h('button', { type: 'button', class: 'fx-up', title: 'Dossier parent', onclick: () => { if (browse) { browse.cwd = browse.cwd.includes('\\') ? folderOf('\\' + browse.cwd).slice(1) : (browse.cwd === browse.root ? browse.cwd : ''); draw(); } else if (cwd) go(cwd.includes('\\') ? folderOf('\\' + cwd).slice(1) : ''); } }, '↑'),
        h('input', { class: 'fx-addr', value: where, readonly: true, 'aria-label': 'Adresse' })),
      browse ? h('p', { class: 'fx-banner' }, `📸 Tu regardes le dossier tel qu’il était le ${browse.date}. Clic droit (ou ⋮) sur un fichier › Copier pour le récupérer. `, h('button', { type: 'button', class: 'fx-link', onclick: () => { browse = null; draw(); } }, 'Fermer')) : null,
      toast ? h('p', { class: 'fx-toast' }, toast) : null,
      h('div', { class: 'fx-body' },
        h('div', { class: 'fx-side' }, h('div', {}, '⭐ Accès rapide'), h('div', {}, '🖥 Bureau'), h('div', {}, '💻 Ce PC'), h('div', { class: 'on' }, '🌐 Réseau › SRV-FIC01 › Commun')),
        h('div', { class: 'fx-list' },
          h('div', { class: 'fx-row head' }, h('span', {}, 'Nom'), h('span', {}, 'Modifié le'), h('span', {}, 'Taille'), h('span', {})),
          items.length ? items.map((it) => h('div', { class: 'fx-row' + (it.dir ? ' dir' : ''), ondblclick: () => { if (!it.dir) return; if (browse) { browse.cwd = it.path; draw(); } else go(it.path, 'dbl'); }, oncontextmenu: (e) => { e.preventDefault(); menu(it); } },
            h('button', { type: 'button', class: 'fx-name', onclick: () => { if (it.dir) { if (browse) { browse.cwd = it.path; draw(); S.emit('fx-nav', { path: it.path, via: 'snap' }); } else go(it.path, 'click'); } } }, (it.dir ? '📁 ' : '📄 ') + it.name),
            h('span', {}, it.mod), h('span', {}, it.size), h('button', { type: 'button', class: 'fx-more', title: 'Plus d’options (clic droit)', 'aria-label': `Options de ${it.name}`, onclick: () => menu(it) }, '⋮'))) : h('p', { class: 'fx-help' }, 'Ce dossier est vide.'),
          h('button', { type: 'button', class: 'fx-link fx-dirprops', onclick: () => { props = dir; props_sel = null; pTab = 'prev'; draw(); S.emit('fx-props', { path: dir, via: 'folder' }); S.emit('fx-prev', { path: dir }); } }, browse ? '' : '⋮ Propriétés de ce dossier'))),
      menuBox || null,
      props != null ? propsBox() : null);
  }
  let menuBox = null;
  function menu(it) {
    const close = () => { menuBox = null; draw(); };
    menuBox = h('div', { class: 'fx-menu' }, h('div', { class: 'fx-mh' }, it.name),
      browse ? h('button', { type: 'button', onclick: () => { const s = fs.snaps.find((x) => x.date === browse.date); menuBox = null; restore(it.path, s, 'copy'); } }, 'Copier (vers le Bureau)') : null,
      !browse ? h('button', { type: 'button', onclick: () => { menuBox = null; props = it.path; props_sel = null; pTab = 'prev'; draw(); S.emit('fx-props', { path: it.path, via: 'menu' }); S.emit('fx-prev', { path: it.path }); } }, 'Restaurer les versions précédentes') : null,
      !browse ? h('button', { type: 'button', onclick: () => { menuBox = null; props = it.path; props_sel = null; pTab = 'gen'; draw(); S.emit('fx-props', { path: it.path, via: 'menu' }); } }, 'Propriétés') : null,
      h('button', { type: 'button', onclick: close }, 'Annuler'));
    draw();
  }
  draw();
  const app = { id: 'fx', title: 'Explorateur de fichiers', short: 'Explorateur', icon: fxIco, el: winFrame({ title: 'Explorateur de fichiers', icon: fxIco, body: el }), menu: 'Système Windows', tile: true, search: ['explorateur', 'fichiers', 'explorer', 'dossier'], onOpen: () => draw() };
  return { app, go, exists, el };
}
