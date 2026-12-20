// Outils de dépannage du poste Windows (île Support) : Gestionnaire des tâches, Services (services.msc),
// Paramètres › Stockage et Nettoyage de disque (cleanmgr). Chaque fonction renvoie une « app » pour shell().
// Évènements : tm-tab { tab }, tm-sort { by }, tm-kill { name }, tm-startup { name, on }, svc { name, action, status },
//              svc-type { name, start }, st-page { page }, st-clean { freed, downloads, via }
import { h } from '../ui.js';
import { winFrame, btn } from './win.js';

const IC = {
  tm: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="12" rx="1" fill="#fff" stroke="#3c6e91"/><path d="M3 11l3-4 2 2 3-5 2 3" stroke="#2d9d5a" stroke-width="1.5" fill="none"/></svg>',
  svc: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="#e6eef5" stroke="#5c7a94" stroke-width="1.6" stroke-dasharray="2.2 1.4"/><circle cx="8" cy="8" r="2" fill="#5c7a94"/></svg>',
  set: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="none" stroke="#2d7dd2" stroke-width="2" stroke-dasharray="2.2 1.6"/><circle cx="8" cy="8" r="2" fill="none" stroke="#2d7dd2" stroke-width="1.4"/></svg>',
  disk: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="4" width="14" height="8" rx="1.5" fill="#dfe6ec" stroke="#6b7a86"/><circle cx="12" cy="8" r="1" fill="#2d9d5a"/></svg>',
};
const go = (n) => `${Math.round(n * 10) / 10} Go`;

// ---------- Gestionnaire des tâches ----------
// procs : [{ name, cpu, mem (Mo), hung? }] ; startup : [{ name, publisher, on, impact }]
export function taskManagerApp({ S, procs, startup = [], ram = 8192 }) {
  let tab = 'proc', sort = null, sel = null;
  const body = h('div', { class: 'win-body tm' });
  function draw() {
    const tabs = [['proc', 'Processus'], ['perf', 'Performance'], ['start', 'Démarrage'], ['users', 'Utilisateurs'], ['svc', 'Services']];
    const cpu = Math.min(100, procs.reduce((s, p) => s + p.cpu, 0) + 2);
    const mem = procs.reduce((s, p) => s + p.mem, 0) + 1900;
    const head = h('div', { class: 'tabs tm-tabs' }, tabs.map(([id, t]) => h('span', { class: tab === id ? 'on' : '', onclick: () => { tab = id; sel = null; draw(); S.emit('tm-tab', { tab: id }); } }, t)));
    let main;
    if (tab === 'proc') {
      const list = sort ? [...procs].sort((a, b) => b[sort] - a[sort]) : procs;
      const col = (id, t) => h('span', { class: 'tm-c num' + (sort === id ? ' on' : ''), onclick: () => { sort = id; draw(); S.emit('tm-sort', { by: id }); } }, t + (sort === id ? ' ▾' : ''));
      main = [h('div', { class: 'tm-row head' }, h('span', {}, 'Nom'), h('span', { class: 'tm-c' }, 'Statut'), col('cpu', `${cpu} %\nProcesseur`), col('mem', `${Math.round((mem / ram) * 100)} %\nMémoire`)),
        h('div', { class: 'tm-sec' }, `Applications et processus (${procs.length})`),
        list.map((p) => h('div', { class: 'tm-row' + (sel === p ? ' sel' : '') + (p.cpu >= 50 ? ' hot' : ''), onclick: () => { sel = p; draw(); } },
          h('span', {}, p.name), h('span', { class: 'tm-c st' }, p.hung ? 'Ne répond pas' : ''), h('span', { class: 'tm-c num' }, `${p.cpu} %`), h('span', { class: 'tm-c num' }, `${p.mem} Mo`))),
        h('div', { class: 'brow end' }, btn('Fin de tâche', () => {
          if (!sel) return S.coach('Touche d’abord une ligne (le programme à fermer), puis « Fin de tâche ».');
          const p = sel; procs.splice(procs.indexOf(p), 1); sel = null; draw(); S.emit('tm-kill', { name: p.name, hung: !!p.hung, cpu: p.cpu });
        }, { primary: true }))];
    } else if (tab === 'perf') {
      main = h('div', { class: 'tm-perf' }, h('div', {}, h('b', {}, 'Processeur'), h('div', { class: 'tm-gauge' }, h('i', { style: `width:${cpu}%` })), `${cpu} %`),
        h('div', {}, h('b', {}, 'Mémoire'), h('div', { class: 'tm-gauge' }, h('i', { style: `width:${Math.round((mem / ram) * 100)}%` })), `${go(mem / 1024)} / ${go(ram / 1024)} (${Math.round((mem / ram) * 100)} %)`),
        h('div', {}, h('b', {}, 'Disque 0 (C:)'), h('div', { class: 'tm-gauge' }, h('i', { style: 'width:6%' })), '6 %'));
    } else if (tab === 'start') {
      main = [h('div', { class: 'tm-row s4 head' }, h('span', {}, 'Nom'), h('span', {}, 'Éditeur'), h('span', {}, 'Statut'), h('span', {}, 'Impact')),
        startup.map((p) => h('div', { class: 'tm-row s4' + (sel === p ? ' sel' : ''), onclick: () => { sel = p; draw(); } }, h('span', {}, p.name), h('span', {}, p.publisher), h('span', {}, p.on ? 'Activé' : 'Désactivé'), h('span', {}, p.impact))),
        h('div', { class: 'brow end' }, btn(sel && !sel.on ? 'Activer' : 'Désactiver', () => {
          if (!sel) return S.coach('Touche d’abord un programme de la liste.');
          sel.on = !sel.on; const p = sel; draw(); S.emit('tm-startup', { name: p.name, on: p.on });
        }, { primary: true }))];
    } else main = h('p', { class: 'small' }, tab === 'svc' ? 'La liste des services existe ici aussi, mais pour les régler on ouvre la console « Services » (services.msc).' : 'Une seule personne connectée : toi.');
    body.replaceChildren(head, h('div', { class: 'tm-main' }, main));
  }
  draw();
  return { id: 'taskmgr', title: 'Gestionnaire des tâches', short: 'Gestionnaire des tâches', icon: IC.tm, menu: 'Système Windows', search: ['gestionnaire des tâches', 'gestionnaire', 'taches', 'tâches', 'taskmgr'],
    el: winFrame({ title: 'Gestionnaire des tâches', icon: IC.tm, cls: 'tm-win', body }), onOpen: draw };
}

// ---------- Services ----------
// services : [{ name, display, desc, running, start: 'Automatique'|'Manuel'|'Désactivé', onStart? }]
export function servicesApp({ S, services }) {
  let sel = null;
  const body = h('div', { class: 'win-body svcw' });
  function act(action) {
    if (!sel) return S.coach('Touche d’abord un service dans la liste.');
    const s = sel;
    if (action !== 'stop' && s.start === 'Désactivé') return S.coach(`Windows refuse : « ${s.display} » est en type de démarrage « Désactivé ». Ouvre ses propriétés (double-clic) et mets « Automatique ».`);
    s.running = action !== 'stop';
    if (s.running) s.onStart?.(s);
    draw(); S.emit('svc', { name: s.name, display: s.display, action, status: s.running ? 'running' : 'stopped' });
  }
  function draw() {
    const props = sel ? (() => {
      const type = h('select', { class: 'win-in' }, ['Automatique', 'Manuel', 'Désactivé'].map((t) => h('option', { selected: t === sel.start }, t)));
      return h('div', { class: 'svc-props' }, h('b', {}, `Propriétés de ${sel.display}`), h('p', { class: 'small' }, sel.desc || ''),
        h('label', { class: 'run-row' }, h('span', {}, 'Type de démarrage :'), type),
        h('p', { class: 'small' }, `Statut du service : ${sel.running ? 'En cours d’exécution' : 'Arrêté'}`),
        h('div', { class: 'brow' }, btn('Appliquer', () => { sel.start = type.value; draw(); S.emit('svc-type', { name: sel.name, start: sel.start }); }, { primary: true })));
    })() : h('p', { class: 'small' }, 'Touche un service pour voir ses propriétés.');
    body.replaceChildren(
      h('div', { class: 'svc-tools' }, btn('▶ Démarrer', () => act('start')), btn('■ Arrêter', () => act('stop')), btn('⟳ Redémarrer', () => act('restart'))),
      h('div', { class: 'svc-row head' }, h('span', {}, 'Nom'), h('span', {}, 'Statut'), h('span', {}, 'Type de démarrage')),
      h('div', { class: 'svc-list' }, [...services].sort((a, b) => a.display.localeCompare(b.display)).map((s) => h('div', { class: 'svc-row' + (sel === s ? ' sel' : ''), onclick: () => { sel = s; draw(); S.emit('svc-select', { name: s.name }); } },
        h('span', {}, s.display), h('span', {}, s.running ? 'En cours d’exécution' : ''), h('span', {}, s.start)))),
      props);
  }
  draw();
  return { id: 'services', title: 'Services', short: 'Services', icon: IC.svc, menu: 'Outils d’administration Windows', search: ['services', 'services.msc'],
    el: winFrame({ title: 'Services', icon: IC.svc, cls: 'svc-win', body }), onOpen: draw };
}

// ---------- Stockage : Paramètres › Système › Stockage, et le Nettoyage de disque ----------
// disk : { size, free, temp, bin, downloads, update } en Go (partagé entre les deux apps)
function cleanItems(disk) { return [['temp', 'Fichiers temporaires', true], ['bin', 'Corbeille', true], ['update', 'Nettoyage de Windows Update', true], ['downloads', 'Téléchargements (les fichiers de la personne !)', false]].filter(([k]) => disk[k] > 0); }
function doClean(S, disk, picked, via) {
  const freed = picked.reduce((s, k) => s + disk[k], 0);
  disk.free = Math.round((disk.free + freed) * 10) / 10;
  picked.forEach((k) => { disk[k] = 0; });
  S.emit('st-clean', { freed, downloads: picked.includes('downloads'), via, free: disk.free });
  return freed;
}
export function storageApp({ S, disk }) {
  let page = 'sys';
  const body = h('div', { class: 'win-body stg' });
  const bar = () => h('div', { class: 'stg-bar' }, h('i', { style: `width:${Math.round(((disk.size - disk.free) / disk.size) * 100)}%`, class: disk.free / disk.size < 0.1 ? 'low' : '' }));
  function draw() {
    const nav = h('div', { class: 'stg-nav' }, [['sys', 'Système'], ['net', 'Réseau et Internet'], ['apps', 'Applications'], ['acc', 'Comptes'], ['upd', 'Windows Update']].map(([id, t]) => h('button', { class: page === id || (id === 'sys' && page !== 'other') ? 'on' : '', onclick: () => { page = id === 'sys' ? 'sys' : 'other'; draw(); } }, t)));
    let main;
    if (page === 'sys') main = [h('h2', {}, 'Système'), ['Affichage', 'Son', 'Notifications', ['Stockage', 'store'], 'Alimentation', 'Informations système'].map((x) => (Array.isArray(x) ? h('button', { class: 'stg-item', onclick: () => { page = 'store'; draw(); S.emit('st-page', { page: 'store' }); } }, '💾 ', x[0]) : h('button', { class: 'stg-item', onclick: () => S.coach(`« ${x} » ne sert pas ici.`) }, x)))];
    else if (page === 'store') main = [h('h2', {}, 'Système › Stockage'), h('b', {}, `Disque local (C:) — ${go(disk.free)} libres sur ${go(disk.size)}`), bar(),
      h('button', { class: 'stg-item', onclick: () => { page = 'temp'; draw(); S.emit('st-page', { page: 'temp' }); } }, `🗑️ Fichiers temporaires · ${go(disk.temp + disk.bin + disk.update + disk.downloads)}`),
      h('button', { class: 'stg-item', onclick: () => S.coach('Les applications, on ne les désinstalle pas sans l’accord de la personne.') }, '📦 Applications installées'),
      h('button', { class: 'stg-item', onclick: () => S.coach('Ses documents ! On n’y touche pas.') }, '📄 Documents')];
    else if (page === 'temp') {
      const checks = cleanItems(disk).map(([k, t, on]) => [k, h('input', { type: 'checkbox', checked: on })]);
      main = [h('h2', {}, 'Stockage › Fichiers temporaires'),
        checks.map(([k, c]) => h('label', { class: 'wcheck stg-ck' }, c, ` ${cleanItems(disk).find((x) => x[0] === k)[1]} — ${go(disk[k])}`)),
        checks.length ? h('div', { class: 'brow' }, btn('Supprimer les fichiers', () => { const freed = doClean(S, disk, checks.filter(([, c]) => c.checked).map(([k]) => k), 'settings'); S.coach(`${go(freed)} libérés.`); page = 'store'; draw(); }, { primary: true })) : h('p', {}, 'Plus rien à nettoyer.')];
    } else main = h('p', { class: 'small' }, 'Rien à faire ici : retourne dans « Système ».');
    body.replaceChildren(nav, h('div', { class: 'stg-main' }, main));
  }
  draw();
  return { id: 'settings', title: 'Paramètres', short: 'Paramètres', icon: IC.set, search: ['paramètres', 'parametres', 'stockage', 'settings'], el: winFrame({ title: 'Paramètres', icon: IC.set, cls: 'stg-win', body }), onOpen: draw };
}
export function cleanmgrApp({ S, disk }) {
  const body = h('div', { class: 'win-body dlg-body' });
  function draw() {
    const checks = cleanItems(disk).map(([k, t, on]) => [k, t, h('input', { type: 'checkbox', checked: on })]);
    body.replaceChildren(h('p', {}, `Vous pouvez utiliser le Nettoyage de disque pour libérer jusqu’à ${go(checks.reduce((s, [k]) => s + disk[k], 0))} sur Disque local (C:).`),
      h('b', {}, 'Fichiers à supprimer :'),
      h('div', { class: 'cm-list' }, checks.map(([k, t, c]) => h('label', { class: 'wcheck' }, c, ` ${t} — ${go(disk[k])}`))),
      h('div', { class: 'brow end' }, btn('OK', () => { const picked = checks.filter(([, , c]) => c.checked).map(([k]) => k); const freed = doClean(S, disk, picked, 'cleanmgr'); S.coach(`Nettoyage terminé : ${go(freed)} libérés. Il reste ${go(disk.free)} libres.`); draw(); }, { primary: true })));
  }
  draw();
  return { id: 'cleanmgr', title: 'Nettoyage de disque pour (C:)', short: 'Nettoyage de disque', icon: IC.disk, menu: 'Outils d’administration Windows', search: ['nettoyage de disque', 'cleanmgr', 'nettoyage'], el: winFrame({ title: 'Nettoyage de disque pour (C:)', icon: IC.disk, cls: 'cm-win', body }), onOpen: draw };
}
