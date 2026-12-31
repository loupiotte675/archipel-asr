// Simulateur de la console NinjaOne (RMM : gestion à distance des PC et serveurs des clients).
// Disposition et noms d'après la vraie console (en français) ; toutes les données sont inventées.
import { h } from '../ui.js';

// Les icônes au trait de la vraie console (dessinées ici, sans aucun fichier externe).
const TRAITS = {
  dashboard: 'M10 3a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15zM10 10.500l3.500-3.500M5.500 10.500h1M10 6V5', devices: 'M2.500 4h10v8h-10zM5 15h5M7.500 12v3M14.500 7h3.500v9h-3.500zM16 14h.5', orgs: 'M7.500 3h5v4h-5zM2.500 13h5v4h-5zM12.500 13h5v4h-5zM10 7v3M5 13v-3h10v3', tickets: 'M2.500 5.500h15v3a1.500 1.500 0 0 0 0 3v3h-15v-3a1.500 1.500 0 0 0 0-3zM7 8.500h6M7 11.500h6', docs: 'M5 2.500h7l3 3v12H5zM12 2.500v3h3M7.500 9h5M7.500 12h5', admin: 'M10 7.200a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 0 0 0-5.600zM10 2.500v2.200M10 15.300v2.200M2.500 10h2.200M15.300 10h2.200M4.700 4.700l1.500 1.500M13.800 13.800l1.500 1.500M4.700 15.300l1.500-1.500M13.800 6.200l1.500-1.500',
  loupe: 'M8.500 3.500a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12.200 12.200l4.300 4.300', plus: 'M10 4v12M4 10h12', bulle: 'M3 4h14v10H9l-3 3v-3H3zM6 8h8M6 11h5', grille: 'M3.500 3.500h5v5h-5zM11.500 3.500h5v5h-5zM3.500 11.500h5v5h-5zM11.500 11.500h5v5h-5z', aide: 'M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM8 8a2 2 0 1 1 2.800 1.800c-.6.300-.8.700-.8 1.500M10 13.800v.2', moi: 'M10 3.500a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM4 17c0-3.500 2.500-5 6-5s6 1.500 6 5', etoile: 'M10 3l2.100 4.500l4.900.6l-3.600 3.300l1 4.800L10 13.800l-4.400 2.400l1-4.800L3 8.100l4.900-.6z', jouer: 'M6 4l9.500 6L6 16z', terminal: 'M3.500 6l4 4l-4 4M9.500 15h7', ecran: 'M2.500 3.500h11v8h-11zM8 11.500V15M5 15h4M11 13.500h6.500v-6h-4', relance: 'M16 10a6 6 0 1 1-2-4.500M16 3v3.500h-3.500', plier: 'M5 5l5 5l-5 5M10 5l5 5l-5 5', win: 'M3 4.500l6-1v6H3zM10.500 3.300l6.500-1v7.200h-6.500zM3 11h6v5.500l-6-1zM10.500 11H17v7l-6.500-1.200z', insecte: 'M7 8a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM3.500 7l3.500 2M16.500 7L13 9M3 11.500h4M13 11.500h4M4 16l3-2M16 16l-3-2', fleche: 'M10 15V6M6 9.500l4-4l4 4', alerte: 'M10 3.500l7 12.500H3zM10 8.500v3.500M10 14v.2',
};
const PLEIN = new Set(['jouer', 'win']);
export const njIcon = (n, c = '') => h('span', { class: 'nj-i ' + c, 'aria-hidden': 'true', html: `<svg viewBox="0 0 20 20" fill="${PLEIN.has(n) ? 'currentColor' : 'none'}" stroke="${PLEIN.has(n) ? 'none' : 'currentColor'}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><path d="${TRAITS[n]}"/></svg>` });
// Une petite courbe, toujours la même pour un même appareil.
const courbe = (graine, base, amp, c) => { let a = [...graine].reduce((x, k) => (x * 31 + k.charCodeAt(0)) >>> 0, 7); const p = Array.from({ length: 30 }, (_, i) => { a = (a * 1103515245 + 12345) >>> 0; return `${(i / 29) * 150},${(40 - Math.max(1, Math.min(39, (base + ((a >>> 16) % 100) / 100 * amp - amp / 2) * 0.4))).toFixed(1)}`; }); return h('div', { class: 'nj-courbe', html: `<svg viewBox="0 0 150 40" preserveAspectRatio="none"><polygon points="0,40 ${p.join(' ')} 150,40" fill="${c}" opacity=".28"/><polyline points="${p.join(' ')}" fill="none" stroke="${c}" stroke-width="1.400" vector-effect="non-scaling-stroke"/></svg>` }); };
let menuOuvert = globalThis.innerWidth > 900; // le menu de gauche se plie avec », comme dans la vraie console

/*
ninjaOne({ S, model, start = 'dashboard' })
model = {
  orgs:    [{ id, name, locations: ['Siège', …], policies: { 'Windows Desktop': 'nom de policy', … }, endUsers: ['Prénom NOM', …] }],
  devices: [{ id, name, org, location, role, os, user, ip, online, lastSeen, cpu, ram, disks: [{ letter, size, free }],
              software: [{ name, ver, publisher }], patches: [{ kb, title, status: 'pending'|'installed'|'failed', reason }],
              services: [{ name, display, status: 'Running'|'Stopped', start }], activities: [{ t, text }], alerts: [ '…' ],
              policy, overrides: ['…'], fields: { … }, pendingReboot, maintenance, serial }],
  tickets: [{ id, subject, status, priority, type, org, location, requester, device, desc, notes: [{ priv, text, by }], assignee }],
  policies:[{ name, role, parent, conditions: ['…'] }],
  scripts: [{ name, cat, runAs, effect(dev) → texte de sortie }],
  me: 'Sophie Martin',
}
Évènements : nj-page, nj-search, nj-device, nj-tab, nj-tool, nj-service, nj-term, nj-script, nj-reboot, nj-remote, nj-chat,
             nj-maint, nj-reset-alerts, nj-wol, nj-patch-scan, nj-patch-install, nj-policy, nj-clear-overrides,
             nj-ticket-new, nj-ticket-created, nj-ticket-open, nj-ticket-saved, nj-comment, nj-org, nj-admin
*/
const NAV = [['dashboard', 'Tableau de bord'], ['devices', 'Appareils'], ['orgs', 'Organisations'], ['tickets', 'Gestion des tickets'], ['docs', 'Documentation']].map(([id, t]) => [id, id, t]);
const ico = (x) => (TRAITS[x] ? njIcon(x) : h('span', { class: 'ico' }, x));
const DTABS = [['overview', 'Vue d’ensemble'], ['details', 'Détails'], ['software', 'Logiciels'], ['patching', 'Correctifs'], ['activities', 'Activités'], ['ticketing', 'Tickets'], ['settings', 'Paramètres'], ['fields', 'Champs personnalisés']];
const TOOLS = [['services', 'Services'], ['processes', 'Gestionnaire des tâches'], ['registry', 'Registre'], ['files', 'Fichiers'], ['terminal', 'Terminal (PowerShell)']];
export const PRIORITIES = ['Aucune', 'Basse', 'Moyenne', 'Haute', 'Critique'];
export const STATUSES = ['Nouveau', 'En cours', 'En attente retour client', 'En attente prestataire', 'En pause', 'Résolu', 'Fermé'];
export const TYPES = [['PROBLEM', 'Problème (incident)'], ['SERVICE_REQUEST', 'Demande de service']];

export function ninjaOne({ S, model, start = 'dashboard', ext = null }) {
  let page = start, selDev = null, dTab = 'overview', tool = null, selOrg = null, oTab = 'devices', selTicket = null, ticketNew = false, board = 'all', admin = 'policies', selPolicy = null, filter = { org: '', role: '', status: '', group: '' }, query = '', toast = '', checked = new Set(), bulk = null, addDev = false, polTab = 0;
  const root = h('div', { class: 'nj' });
  const devOf = (id) => model.devices.find((d) => d.id === id);
  const orgOf = (id) => model.orgs.find((o) => o.id === id);
  const now = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const log = (d, text) => { d.activities.unshift({ t: `Aujourd’hui ${now()}`, text: `${text} — par ${model.me || 'toi'}` }); };
  const say = (t) => { toast = t; render(); };
  const health = (d) => (!d.online ? ['Hors ligne', 'off'] : d.alerts?.length || d.pendingReboot || d.disks?.some((k) => k.free / k.size < 0.1) || d.patches?.some((p) => p.status === 'failed') ? ['Attention requise', 'warn'] : ['Sain', 'ok']);
  const btn = (label, onclick, cls = '') => h('button', { class: 'nj-btn ' + cls, type: 'button', onclick }, label);
  const field = (label, ctrl, help) => h('label', { class: 'nj-field' }, h('span', { class: 'nj-lbl' }, label), ctrl, help ? h('small', { class: 'nj-help' }, help) : null);
  const table = (cols, rows, cls = '') => h('div', { class: 'nj-table ' + cls }, h('div', { class: 'nj-tr head' }, cols.map((c) => h('span', {}, c))), rows.length ? rows : h('p', { class: 'nj-empty' }, 'Aucun élément.'));

  const API = { S, model, h, btn, field, table, card: (...a) => card(...a), say, log, now, render: () => render(), go: (p) => go(p), openDev: (id, via) => openDev(id, via), devOf, orgOf, health, setTab: (t) => { dTab = t; render(); } };
  function go(p) { page = p; selDev = null; tool = null; selOrg = null; selTicket = null; ticketNew = false; selDoc = null; docNew = false; toast = ''; render(); S.emit('nj-page', { page: p }); }
  function render() {
    root.replaceChildren(
      h('div', { class: 'nj-side' + (menuOuvert ? ' large' : '') },
        h('div', { class: 'nj-logo', title: 'NinjaOne' }, 'N1'),
        [...NAV, ...(ext?.nav || [])].map(([id, i, t]) => h('button', { class: page === id ? 'on' : '', type: 'button', title: t, onclick: () => go(id) }, ico(i), h('span', { class: 'lb' }, t))),
        h('button', { class: page === 'admin' ? 'on' : '', type: 'button', title: 'Administration', onclick: () => go('admin') }, njIcon('admin'), h('span', { class: 'lb' }, 'Administration')),
        h('div', { class: 'nj-sp' }),
        h('button', { class: 'nj-plier', type: 'button', title: menuOuvert ? 'Réduire le menu' : 'Afficher les noms du menu', onclick: () => { menuOuvert = !menuOuvert; render(); } }, njIcon('plier', menuOuvert ? 'inv' : ''), h('span', { class: 'lb' }, 'Réduire'))),
      h('div', { class: 'nj-main' },
        h('div', { class: 'nj-top' }, search(), h('button', { class: 'nj-plus', type: 'button', title: 'Ajouter : appareil, organisation, ticket', onclick: () => { page = 'tickets'; selTicket = null; ticketNew = true; render(); S.emit('nj-ticket-new', { via: 'plus' }); } }, njIcon('plus')), ...[['bulle', 'Discussions'], ['grille', 'Applications'], ['aide', 'Aide']].map(([i, t]) => h('span', { class: 'nj-topi', title: t }, njIcon(i))), h('span', { class: 'nj-me' }, (model.me || 'Toi').split(' ').map((x) => x[0]).join(''))),
        toast ? h('div', { class: 'nj-toast' }, toast, h('button', { type: 'button', onclick: () => { toast = ''; render(); } }, '✕')) : null,
        h('div', { class: 'nj-page' }, PAGES[page] ? PAGES[page]() : ext.pages[page](API)),
        h('div', { class: 'nj-pied' }, 'Support technique ', h('span', {}, 'support@infogerance.example'))));
  }

  // ---------- Recherche en haut : PC, utilisateur, IP ----------
  function search() {
    const q = h('input', { class: 'nj-search', value: query, placeholder: 'Rechercher : appareil, utilisateur, IP…', 'aria-label': 'Rechercher' });
    const form = h('form', { class: 'nj-sf', onsubmit: (e) => { e.preventDefault(); query = q.value.trim(); const hits = hitsOf(query); S.emit('nj-search', { q: query, n: hits.length }); if (hits.length === 1) openDev(hits[0].id, 'search'); else { page = 'devices'; selDev = null; render(); } } }, njIcon('loupe'), q);
    return form;
  }
  const hitsOf = (q) => { const s = q.toLowerCase(); return !s ? model.devices : model.devices.filter((d) => [d.name, d.user, d.ip, d.fields?.['Nom complet']].some((x) => x && String(x).toLowerCase().includes(s))); };
  function openDev(id, via = 'list') { page = 'devices'; selDev = id; dTab = 'overview'; tool = null; toast = ''; render(); const d = devOf(id); S.emit('nj-device', { id, name: d.name, online: d.online, via }); }

  const PAGES = {
    // ---------- Tableau de bord : intégrité du parc, tickets, alertes ----------
    dashboard: () => {
      const hs = model.devices.map(health);
      const n = (k) => hs.filter((x) => x[1] === k).length;
      const open = model.tickets.filter((t) => !['Résolu', 'Fermé'].includes(t.status));
      const alerts = model.devices.flatMap((d) => (d.alerts || []).map((a) => [d, a]));
      const tot = model.devices.length || 1, pc = (k) => (n(k) / tot) * 100, pb = (f) => model.devices.filter(f).length;
      const jeton = (l, v, c) => h('div', { class: 'nj-jeton ' + c }, h('span', {}, l), h('b', {}, String(v)));
      return h('div', {},
        h('div', { class: 'nj-fil' }, 'Accueil › ', h('b', {}, 'Vue d’ensemble')), h('h2', { class: 'nj-h grand' }, njIcon('dashboard'), 'Tableau de bord'),
        h('div', { class: 'nj-tabs' }, [['Vue d’ensemble', null], ['Appareils ▾', 'devices'], ['Gestion des tickets', 'tickets'], ['Base de connaissances', 'docs']].map(([t, p]) => h('button', { type: 'button', class: p ? '' : 'on', onclick: () => p && go(p) }, t))),
        h('div', { class: 'nj-dash' },
          card('Organisations', h('div', { class: 'nj-orgs' }, model.orgs.map((o) => { const ds = model.devices.filter((d) => d.org === o.id), w = ds.filter((d) => health(d)[1] !== 'ok').length; return h('button', { type: 'button', class: w ? 'warn2' : 'ok2', onclick: () => { page = 'orgs'; selOrg = o.id; oTab = 'devices'; render(); S.emit('nj-org', { id: o.id, name: o.name }); } }, h('b', {}, o.name), h('small', {}, `${ds.length} appareil${ds.length > 1 ? 's' : ''}`), w ? h('small', { class: 'nj-al' }, njIcon('alerte'), String(w)) : null); })), `${model.orgs.length} résultat${model.orgs.length > 1 ? 's' : ''}`),
          h('div', { class: 'nj-col' },
            card('Résumé de l’intégrité des appareils', h('div', {}, h('small', {}, `${pc('ok').toFixed(1)} % en bon état`), h('div', { class: 'nj-barre' }, h('i', { class: 'b-ok', style: `width:${pc('ok')}%` }), h('i', { class: 'b-warn', style: `width:${pc('warn')}%` }), h('i', { class: 'b-off', style: `width:${pc('off')}%` })), h('div', { class: 'nj-leg' }, h('span', { class: 'l-ok' }, `Sain ${n('ok')}`), h('span', { class: 'l-warn' }, `Attention requise ${n('warn')}`), h('span', { class: 'l-off' }, `Hors ligne ${n('off')}`))), `${model.devices.length} appareils`),
            card('Problèmes d’intégrité des appareils', h('div', { class: 'nj-pb' }, [['Serveurs hors service', pb((d) => !d.online && /server/i.test(d.role))], ['Correctifs échoués', pb((d) => d.patches?.some((p) => p.status === 'failed'))], ['Redémarrage en attente', pb((d) => d.pendingReboot)], ['Espace disque faible', pb((d) => d.disks?.some((k) => k.free / k.size < 0.1))]].map(([t, v]) => h('div', {}, h('span', {}, t), h('b', { class: v ? 'bad' : '' }, String(v))))), '')),
          h('div', { class: 'nj-col' },
            card('Gestion des tickets', h('div', { class: 'nj-jetons' }, jeton('Ouvert', open.length, 'j'), jeton('En attente', open.filter((t) => t.status.startsWith('En attente')).length, 'b'), jeton('Non attribués', open.filter((t) => !t.assignee).length, '')), ''),
            card('Actions en cours d’exécution', h('div', { class: 'nj-pb' }, ['Action', 'Antivirus', 'Correctifs de système d’exploitation', 'Sauvegarde'].map((t) => h('div', {}, h('span', {}, t), h('b', {}, '0')))), ''))),
        h('h3', { class: 'nj-h3' }, 'Alertes en cours'),
        table(['Appareil', 'Alerte', 'Organisation'], alerts.map(([d, a]) => h('button', { class: 'nj-tr', type: 'button', onclick: () => openDev(d.id, 'alert') }, h('b', {}, d.name), h('span', { class: 'warn' }, a), h('span', {}, orgOf(d.org)?.name || '')))));
    },

    // ---------- Appareils : filtres + liste, ou la fiche d'un appareil ----------
    devices: () => {
      if (selDev) return devicePage(devOf(selDev));
      const sel = (key, opts) => h('select', { class: 'nj-in', onchange: (e) => { filter[key] = e.target.value; render(); } }, opts.map(([v, t]) => h('option', { value: v, selected: filter[key] === v }, t)));
      const list = hitsOf(query).filter((d) => (!filter.org || d.org === filter.org) && (!filter.role || d.role === filter.role) && (!filter.status || health(d)[1] === filter.status));
      const gsel = model.groups?.length ? sel('group', [['', 'Groupe : tous'], ...model.groups.map((g) => [g.name, g.name])]) : null;
      const list2 = list.filter((d) => !filter.group || model.groups.find((g) => g.name === filter.group)?.ids.includes(d.id));
      const picked = list2.filter((d) => checked.has(d.id));
      const wcol = !!model.warrantyCol;
      const all = h('input', { type: 'checkbox', 'aria-label': 'Tout sélectionner', checked: list2.length > 0 && picked.length === list2.length, onclick: (e) => { e.stopPropagation(); if (e.target.checked) list2.forEach((d) => checked.add(d.id)); else list2.forEach((d) => checked.delete(d.id)); render(); S.emit('nj-check', { all: true, on: e.target.checked, n: checked.size }); } });
      return h('div', {},
        h('div', { class: 'nj-bar' }, h('h2', { class: 'nj-h' }, 'Appareils', h('small', {}, ` ${list2.length} / ${model.devices.length}`)), btn('＋ Ajouter un appareil', () => { addDev = true; page = 'add'; render(); S.emit('nj-add-open', {}); }, 'primary')),
        query ? h('p', { class: 'nj-help' }, `Recherche : « ${query} » `, h('button', { class: 'nj-link', type: 'button', onclick: () => { query = ''; render(); } }, 'effacer')) : null,
        h('div', { class: 'nj-filters' },
          sel('org', [['', 'Organisation : toutes'], ...model.orgs.map((o) => [o.id, o.name])]),
          sel('role', [['', 'Rôle : tous'], ...[...new Set(model.devices.map((d) => d.role))].map((r) => [r, r])]),
          sel('status', [['', 'Statut : tous'], ['ok', 'Sain'], ['warn', 'Attention requise'], ['off', 'Hors ligne']]), gsel),
        picked.length ? bulkBar(picked) : null,
        h('div', { class: 'nj-table c6' }, h('div', { class: 'nj-tr head' }, h('span', {}, all), ['Appareil ↑', 'Intégrité', 'Organisation', 'Rôle', wcol ? 'Fin de garantie' : 'Dernier utilisateur'].map((c) => h('span', {}, c))),
          list2.length ? list2.map((d) => { const [t, c] = health(d); return h('div', { class: 'nj-tr', role: 'button', onclick: (e) => { if (e.target.type === 'checkbox') return; openDev(d.id); } },
            h('span', {}, h('input', { type: 'checkbox', 'aria-label': `Sélectionner ${d.name}`, checked: checked.has(d.id), onclick: (e) => { e.stopPropagation(); if (e.target.checked) checked.add(d.id); else checked.delete(d.id); render(); S.emit('nj-check', { id: d.id, on: e.target.checked, n: checked.size }); } })),
            h('b', { class: 'nj-nom s-' + c }, njIcon('win'), d.name), h('span', { class: 'nj-int ' + c, title: t }, d.online ? [njIcon('insecte', 'v'), njIcon('fleche', 'v rond')] : null, c === 'warn' ? njIcon('alerte') : null, d.pendingReboot ? njIcon('relance') : null, h('small', {}, t)), h('span', {}, orgOf(d.org)?.name || ''), h('span', {}, d.role), h('span', { class: wcol && d.warranty && d.warrantyPast ? 'bad' : '' }, wcol ? d.warranty || '—' : d.user || '—')); }) : h('p', { class: 'nj-empty' }, 'Aucun élément.')));
    },
    add: () => addDevicePage(),

    // ---------- Organisations : un client, ses emplacements, ses appareils, ses policies ----------
    orgs: () => {
      if (selOrg) return orgPage(orgOf(selOrg));
      return h('div', {}, h('h2', { class: 'nj-h' }, 'Organisations'),
        table(['Nom', 'Emplacements', 'Appareils', 'Approbation des nouveaux appareils'], model.orgs.map((o) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { selOrg = o.id; oTab = 'devices'; render(); S.emit('nj-org', { id: o.id, name: o.name }); } }, h('b', {}, o.name), h('span', {}, String(o.locations.length)), h('span', {}, String(model.devices.filter((d) => d.org === o.id).length)), h('span', {}, o.approval || 'Automatique')))));
    },

    tickets: () => (ticketNew ? ticketForm() : selTicket ? ticketPage(model.tickets.find((t) => t.id === selTicket)) : ticketList()),
    docs: () => docsPage(),
    admin: () => adminPage(),
  };
  // ---------- Documentation : base de connaissances et checklists (model.docs) ----------
  let selDoc = null, docNew = false, docQ = '';
  function docsPage() {
    const docs = (model.docs ||= []);
    if (docNew) {
      const title = h('input', { class: 'nj-in', placeholder: 'ex. Procédure - nouveau poste' });
      const folder = h('select', { class: 'nj-in' }, ['Procédures', 'Base de connaissances', 'Checklists'].map((f) => h('option', { selected: f === 'Checklists' }, f)));
      const items = h('textarea', { class: 'nj-in', rows: 6, placeholder: 'Une étape par ligne' });
      const err = h('p', { class: 'nj-err' });
      return h('div', { class: 'nj-form' }, h('h2', { class: 'nj-h' }, 'Nouvelle checklist'), field('Nom *', title), field('Dossier', folder), field('Étapes (une par ligne) *', items, 'Des étapes courtes, dans l’ordre, avec le chemin exact. Jamais de mot de passe.'), err,
        h('div', { class: 'nj-row' }, btn('Enregistrer', () => {
          const lines = items.value.split('\n').map((x) => x.trim()).filter(Boolean);
          if (!title.value.trim() || !lines.length) { err.textContent = 'Il faut un nom et au moins une étape.'; return; }
          const d = { id: 'd' + (docs.length + 1), title: title.value.trim(), folder: folder.value, kind: 'checklist', body: lines, by: model.me };
          docs.unshift(d); docNew = false; selDoc = d.id; toast = 'Document enregistré ✓'; render(); S.emit('nj-doc-save', { ...d });
        }, 'primary'), btn('Annuler', () => { docNew = false; render(); })));
    }
    const d = docs.find((x) => x.id === selDoc);
    if (d) return h('div', { class: 'nj-form' }, h('button', { class: 'nj-link', type: 'button', onclick: () => { selDoc = null; render(); } }, '‹ Documentation'),
      h('h2', { class: 'nj-h' }, d.title), h('small', { class: 'nj-help' }, `${d.folder} · ${d.kind === 'checklist' ? 'Checklist' : 'Article'}${d.by ? ` · ${d.by}` : ''}`),
      d.kind === 'checklist' ? h('ol', { class: 'nj-check' }, d.body.map((l) => h('li', {}, h('label', {}, h('input', { type: 'checkbox' }), ' ', l)))) : d.body.map((l) => h('p', {}, l)));
    const q = h('input', { class: 'nj-in', value: docQ, placeholder: 'Rechercher dans la documentation…', 'aria-label': 'Rechercher dans la documentation' });
    const s = docQ.toLowerCase();
    const list = docs.filter((x) => !s || [x.title, ...x.body].some((t) => t.toLowerCase().includes(s)));
    return h('div', {}, h('div', { class: 'nj-bar' }, h('h2', { class: 'nj-h' }, 'Documentation'), btn('＋ Nouvelle checklist', () => { docNew = true; render(); S.emit('nj-doc-new', {}); }, 'primary')),
      h('form', { class: 'nj-row', onsubmit: (e) => { e.preventDefault(); docQ = q.value.trim(); render(); S.emit('nj-doc-search', { q: docQ, n: docs.filter((x) => [x.title, ...x.body].some((t) => t.toLowerCase().includes(docQ.toLowerCase()))).length }); } }, q, h('button', { class: 'nj-btn', type: 'submit' }, '🔍')),
      table(['Document', 'Dossier', 'Type'], list.map((x) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { selDoc = x.id; render(); S.emit('nj-doc', { id: x.id, title: x.title }); } }, h('b', {}, x.title), h('span', {}, x.folder), h('span', {}, x.kind === 'checklist' ? 'Checklist' : 'Article')))));
  }
  function card(title, value, sub) { return h('div', { class: 'nj-card' }, h('span', { class: 'nj-lbl' }, title), value, h('small', {}, sub)); }

  // ---------- La fiche d'un appareil ----------
  function devicePage(d) {
    const [ht, hc] = health(d);
    const need = (fn) => () => { if (!d.online) { say(`« ${d.name} » est hors ligne : impossible d’agir dessus. Vérifie d’abord qu’il est allumé, puis le service NinjaRMMAgent et le port 443 sortant.`); S.emit('nj-offline-action', { id: d.id }); return; } fn(); };
    const ib = (i, t, f) => h('button', { type: 'button', class: 'nj-ib', title: t, onclick: f }, njIcon(i), h('small', {}, t));
    const actions = h('div', { class: 'nj-actions' },
      ib('jouer', 'Exécuter', need(() => { tool = 'run'; render(); })),
      ib('bulle', 'Chat', need(() => { say('⚠️ La bulle ouvre une fenêtre de chat SUR L’ÉCRAN de l’utilisateur. Préviens-le d’abord (téléphone, ticket).'); S.emit('nj-chat', { id: d.id }); })),
      ib('terminal', 'Outils', need(() => { tool = 'services'; render(); S.emit('nj-tool', { id: d.id, tool: 'services' }); })),
      ib('ecran', 'Remote', need(() => { log(d, 'Session NinjaOne Remote ouverte'); say(`Session NinjaOne Remote ouverte sur ${d.name} : tu vois son écran. Préviens la personne avant, et déconnecte-toi à la fin.`); S.emit('nj-remote', { id: d.id }); })),
      ib('relance', 'Redémarrer', need(() => confirmReboot(d))),
      h('select', { class: 'nj-in nj-more', 'aria-label': 'Actions', onchange: (e) => { const a = e.target.value; e.target.value = ''; doAction(d, a); } },
        h('option', { value: '' }, 'Actions ▾'), h('option', { value: 'maint' }, d.maintenance ? 'Quitter le mode maintenance' : 'Mode maintenance'), h('option', { value: 'reset' }, 'Réinitialiser les alertes'), h('option', { value: 'wol' }, 'Wake on LAN')));
    return h('div', { class: 'nj-dev' },
      h('div', { class: 'nj-crumb' }, h('button', { class: 'nj-link', type: 'button', onclick: () => { selDev = null; tool = null; render(); } }, '‹ Appareils'), ` › ${orgOf(d.org)?.name || ''} › ${d.location} › `, h('b', {}, d.name)),
      h('div', { class: 'nj-devhead s-' + hc }, h('div', {}, h('h2', { class: 'nj-h grand' }, njIcon('win'), d.name), h('span', { class: d.online ? 'ok' : 'off' }, `● ${d.online ? 'En ligne' : `Hors ligne depuis ${d.lastSeen || '?'}`}`), ' · ', h('span', { class: hc }, ht), d.maintenance ? h('span', { class: 'nj-tag' }, '🔧 Maintenance') : null), actions),
      tool ? toolPanel(d) : null,
      h('div', { class: 'nj-tabs' }, [...DTABS, ...(ext?.dtabs || [])].map(([id, t]) => h('button', { class: dTab === id ? 'on' : '', type: 'button', onclick: () => { dTab = id; render(); S.emit('nj-tab', { id: d.id, tab: id }); } }, t))),
      DEVTAB[dTab] ? DEVTAB[dTab](d) : ext.dtab[dTab](d, API));
  }
  function doAction(d, a) {
    if (!a) return;
    if (a === 'wol') { if (d.online) say('Il est déjà allumé.'); else if (d.wol) { d.online = true; d.lastSeen = null; log(d, 'Wake on LAN : appareil réveillé'); say(`${d.name} s’est réveillé (Wake on LAN) ✓`); } else say('Wake on LAN : pas de réponse. Il faut un autre agent NinjaOne allumé sur le même réseau, et un PC compatible (sinon : demander à quelqu’un sur place).'); S.emit('nj-wol', { id: d.id, ok: d.online }); return; }
    if (!d.online) { say(`« ${d.name} » est hors ligne : impossible d’agir dessus.`); return; }
    if (a === 'maint') { d.maintenance = !d.maintenance; log(d, d.maintenance ? 'Mode maintenance activé (alertes coupées)' : 'Mode maintenance désactivé'); say(d.maintenance ? 'Mode maintenance : les alertes sont coupées pendant ton intervention.' : 'Mode maintenance terminé : les alertes reviennent.'); S.emit('nj-maint', { id: d.id, on: d.maintenance }); }
    if (a === 'reset') { const n = (d.alerts || []).length; d.alerts = []; log(d, 'Alertes réinitialisées'); say(n ? `${n} alerte(s) effacée(s). Si la cause est toujours là, l’alerte reviendra.` : 'Aucune alerte à effacer.'); S.emit('nj-reset-alerts', { id: d.id, n }); }
  }
  function confirmReboot(d) {
    tool = 'reboot'; render();
  }
  function reboot(d) {
    tool = null; d.online = false; d.lastSeen = 'à l’instant'; log(d, 'Redémarrage demandé'); say(`${d.name} redémarre…`); S.emit('nj-reboot', { id: d.id, name: d.name });
    setTimeout(() => {
      d.online = true; d.lastSeen = null; d.pendingReboot = false;
      for (const p of d.patches || []) if (p.status === 'failed' && /redémarrage/i.test(p.reason || '')) p.reason = 'Redémarrage fait : relance l’installation.';
      log(d, 'Appareil de nouveau en ligne'); toast = `${d.name} est de nouveau en ligne ✓`; render(); S.emit('nj-online', { id: d.id });
    }, 1600);
  }

  // ---------- Outils : on agit sans déranger (en SYSTEM, tout est journalisé) ----------
  function toolPanel(d) {
    if (tool === 'reboot') return h('div', { class: 'nj-dialog' }, h('b', {}, `Redémarrer ${d.name} ?`), h('p', {}, `C’est immédiat. ${d.user ? `${d.user} perd` : 'L’utilisateur perd'} son travail non enregistré : préviens-le avant.`), h('div', { class: 'nj-row' }, btn('Redémarrer', () => reboot(d), 'primary'), btn('Annuler', () => { tool = null; render(); })));
    if (tool === 'run') return h('div', { class: 'nj-dialog' }, h('b', {}, 'Exécuter une automatisation'), h('p', { class: 'nj-help' }, 'Bibliothèque › Automatisation. Le script tourne en SYSTEM, sauf indication. La sortie arrive dans Activités.'),
      table(['Nom', 'Catégorie', 'Exécuter en tant que', ''], (model.scripts || []).map((s) => h('div', { class: 'nj-tr' }, h('b', {}, s.name), h('span', {}, s.cat), h('span', {}, s.runAs || 'SYSTEM'), btn('Exécuter', () => runScript(d, s), 'primary')))),
      btn('Fermer', () => { tool = null; render(); }));
    return h('div', { class: 'nj-tools' },
      h('div', { class: 'nj-subtabs' }, TOOLS.map(([id, t]) => h('button', { class: tool === id ? 'on' : '', type: 'button', onclick: () => { tool = id; render(); S.emit('nj-tool', { id: d.id, tool: id }); } }, t)), h('button', { type: 'button', class: 'nj-x', onclick: () => { tool = null; render(); } }, '✕')),
      TOOL[tool] ? TOOL[tool](d) : null);
  }
  function runScript(d, s) {
    const out = s.effect ? s.effect(d) : 'Terminé.';
    const ok = !/^ÉCHEC/.test(out);
    log(d, `Script « ${s.name} » : ${ok ? 'succès (code retour 0)' : 'échec (code retour 1)'} — ${out}`);
    tool = null; dTab = 'activities'; toast = `Script « ${s.name} » terminé : ${ok ? 'succès ✓' : 'échec ✗'} (sortie dans Activités).`; render();
    S.emit('nj-script', { id: d.id, name: s.name, ok, out });
  }
  const TOOL = {
    services: (d) => table(['Service', 'Nom affiché', 'État', 'Démarrage', ''], (d.services || []).map((s) => h('div', { class: 'nj-tr c5' }, h('span', { class: 'mono' }, s.name), h('span', {}, s.display), h('span', { class: s.status === 'Running' ? 'ok' : 'bad' }, s.status === 'Running' ? 'En cours' : 'Arrêté'), h('span', {}, s.start || 'Automatique'),
      h('span', { class: 'nj-row' }, s.status === 'Running' ? [btn('Redémarrer', () => svc(d, s, 'restart')), btn('Arrêter', () => svc(d, s, 'stop'))] : btn('Démarrer', () => svc(d, s, 'start'), 'primary')))), 'c5'),
    processes: (d) => table(['Processus', 'Processeur', 'Mémoire', ''], (d.processes || [['explorer.exe', '1 %', '84 Mo'], ['OUTLOOK.EXE', '3 %', '310 Mo']]).map(([n, c, m], i) => h('div', { class: 'nj-tr' }, h('span', { class: 'mono' }, n), h('span', {}, c), h('span', {}, m), btn('Terminer', () => { (d.processes ||= [['explorer.exe', '1 %', '84 Mo'], ['OUTLOOK.EXE', '3 %', '310 Mo']]).splice(i, 1); log(d, `Processus ${n} terminé`); render(); S.emit('nj-kill', { id: d.id, name: n }); })))),
    registry: () => h('p', { class: 'nj-empty' }, 'Éditeur du registre : lire ou corriger une clé. Rien à modifier pour cette mission.'),
    files: () => h('p', { class: 'nj-empty' }, 'Explorateur de fichiers : récupérer un journal, déposer un fichier. Rappel : les lecteurs réseau de l’utilisateur ne sont pas visibles en SYSTEM.'),
    terminal: (d) => {
      const out = h('pre', { class: 'nj-term' }, d.term || `PS C:\\Windows\\system32> # PowerShell en SYSTEM sur ${d.name}\n`);
      const inp = h('input', { class: 'nj-in mono', placeholder: 'ex. Get-Service Spooler', 'aria-label': 'Commande PowerShell' });
      return h('form', { class: 'nj-termf', onsubmit: (e) => { e.preventDefault(); const c = inp.value.trim(); if (!c) return; const r = (model.term && model.term(c, d)) ?? builtinTerm(c, d); d.term = `${out.textContent}PS C:\\Windows\\system32> ${c}\n${r}\n`; log(d, `Terminal : ${c}`); render(); S.emit('nj-term', { id: d.id, cmd: c, out: r }); } }, out, h('div', { class: 'nj-row' }, inp, h('button', { class: 'nj-btn primary', type: 'submit' }, 'Entrée')));
    },
  };
  function svc(d, s, action) {
    if (action === 'stop') s.status = 'Stopped'; else s.status = 'Running';
    log(d, `Service ${s.display} : ${action === 'restart' ? 'redémarré' : action === 'stop' ? 'arrêté' : 'démarré'}`);
    if (s.onFix && action !== 'stop') s.onFix(d);
    render(); S.emit('nj-service', { id: d.id, name: s.name, action, status: s.status });
  }
  function builtinTerm(c, d) {
    const m = c.match(/^(get-service|restart-service|start-service|stop-service)\s+(\S+)/i);
    if (m) {
      const s = (d.services || []).find((x) => x.name.toLowerCase() === m[2].toLowerCase() || x.display.toLowerCase() === m[2].toLowerCase());
      if (!s) return `${m[1]} : Impossible de trouver un service correspondant au nom « ${m[2]} ».`;
      const v = m[1].toLowerCase();
      if (v !== 'get-service') { s.status = v === 'stop-service' ? 'Stopped' : 'Running'; if (s.onFix && v !== 'stop-service') s.onFix(d); S.emit('nj-service', { id: d.id, name: s.name, action: v.split('-')[0], status: s.status, via: 'term' }); return ''; }
      return `Status   Name        DisplayName\n------   ----        -----------\n${s.status.padEnd(9)}${s.name.padEnd(12)}${s.display}`;
    }
    if (/^ipconfig/i.test(c)) return `Adresse IPv4. . . . . . . : ${d.ip}`;
    if (/^hostname$/i.test(c)) return d.name;
    if (/^whoami$/i.test(c)) return 'autorite nt\\système';
    return `Commande exécutée. (Dans ce simulateur, essaie : Get-Service, Restart-Service, ipconfig.)`;
  }

  // ---------- Les onglets de la fiche ----------
  const DEVTAB = {
    overview: (d) => {
      const gr = [...d.name].reduce((x, k) => x + k.charCodeAt(0), 0), cpu = !d.online ? 0 : d.cpuPct ?? 6 + (gr % 22), mem = !d.online ? 0 : d.memPct ?? 48 + (gr % 30), plein = (k) => Math.round((1 - k.free / k.size) * 100);
      const jauge = (t, dit, base, amp, c) => h('div', { class: 'nj-card' }, h('div', { class: 'nj-jt' }, h('b', {}, t), h('small', {}, 'Dernière heure')), h('small', {}, dit), courbe(d.name + t, base, amp, c));
      return h('div', { class: 'nj-vue' },
        h('div', { class: 'nj-col' }, jauge('CPU', d.online ? `${cpu} % utilisés` : 'Hors ligne', cpu, 16, '#26a5a5'), jauge('Mémoire', d.online ? `${mem} % utilisés` : 'Hors ligne', mem, 8, '#8b63d9'),
          h('div', { class: 'nj-card' }, h('div', { class: 'nj-jt' }, h('b', {}, 'Disques')), (d.disks || []).map((k) => h('div', {}, h('small', { class: k.free / k.size < 0.1 ? 'bad' : '' }, `Volume ${k.letter} ${plein(k)} % utilisés · ${k.free} Go libres sur ${k.size} Go${k.free / k.size < 0.1 ? ' ⚠️' : ''}`), h('div', { class: 'nj-barre' }, h('i', { class: k.free / k.size < 0.1 ? 'b-bad' : 'b-disq', style: `width:${plein(k)}%` })))))),
        h('div', { class: 'nj-card' }, h('b', {}, 'Informations sur l’appareil'), h('dl', { class: 'nj-dl' }, ...kv([['Système d’exploitation', d.os], ['Fabricant/Modèle', `${d.maker || 'Dell Inc.'}, ${d.model || 'OptiPlex 7010'}`], ['Numéro de série', d.serial || '—'], ['Dernier utilisateur', d.user || '—'], ['Adresse IP', d.ip], ['Processeur', d.cpu || 'Intel Core i5'], ['Mémoire', d.ram || '16 Go'], ['Rôle de l’appareil', d.role], ['Stratégie', d.policy], ['Remplacements de stratégie', (d.overrides || []).length ? String(d.overrides.length) : 'Aucun'], ['Organisation', orgOf(d.org)?.name || '—'], ['Emplacement', d.location], ['Dernière connexion', d.online ? 'maintenant' : d.lastSeen || '?']]))),
        h('div', { class: 'nj-card' }, h('b', {}, 'Alertes'), (d.alerts || []).length ? h('ul', { class: 'nj-ul' }, d.alerts.map((a) => h('li', { class: 'warn' }, a))) : h('p', { class: 'nj-empty' }, 'Aucune alerte.'), d.pendingReboot ? h('p', { class: 'warn' }, '⟳ Redémarrage en attente') : null,
          h('b', {}, 'Activités'), h('ul', { class: 'nj-act' }, (d.activities || []).slice(0, 5).map((a) => h('li', {}, h('small', {}, a.t), h('span', {}, a.text))))));
    },
    details: (d) => h('dl', { class: 'nj-dl' }, ...kv([['Fabricant', d.maker || 'Dell Inc.'], ['Modèle', d.model || 'OptiPlex 7010'], ['BIOS', d.bios || '1.18.0'], ['Numéro de série', d.serial || '—'], ['Carte réseau', `Ethernet · ${d.ip}`], ['Domaine', d.domain || 'entreprise.local']])),
    software: (d) => { const q = h('input', { class: 'nj-in', placeholder: 'Rechercher un logiciel' }); const body = h('div'); const draw = () => body.replaceChildren(table(['Éditeur', 'Logiciel', 'Version', ...(model.appCatalog ? [''] : [])], (d.software || []).filter((s) => !q.value || (s.name + s.publisher).toLowerCase().includes(q.value.toLowerCase())).map((s) => h('div', { class: 'nj-tr' }, h('span', {}, s.publisher), h('b', {}, s.name), h('span', { class: 'mono' }, s.ver), model.appCatalog ? btn('Désinstaller', () => appUninstall([d], s.name)) : h('span'))), model.appCatalog ? 'c4' : '')); q.oninput = draw; draw(); return h('div', {}, model.appCatalog ? h('div', { class: 'nj-row' }, btn('＋ Installer une application', () => { bulk = { action: 'app', ids: [d.id] }; render(); S.emit('nj-app-open', { id: d.id }); })) : null, bulk?.action === 'app' && bulk.ids.length === 1 && bulk.ids[0] === d.id ? appPicker([d]) : null, q, body); },
    patching: (d) => h('div', {},
      h('div', { class: 'nj-row' }, btn('Analyser', () => { log(d, 'Analyse des correctifs lancée'); say('Analyse terminée : la liste est à jour.'); S.emit('nj-patch-scan', { id: d.id }); }), d.pendingReboot ? h('span', { class: 'warn' }, '⟳ Redémarrage en attente : il bloque souvent les installations.') : null),
      table(['Correctif', 'Titre', 'État', ''], (d.patches || []).map((p) => h('div', { class: 'nj-tr' }, h('span', { class: 'mono' }, p.kb), h('span', {}, p.title), h('span', { class: p.status === 'failed' ? 'bad' : p.status === 'installed' ? 'ok' : 'warn' }, { failed: 'En échec', installed: 'Installé', pending: 'En attente' }[p.status], p.status === 'failed' && p.reason ? h('small', {}, ` (${p.reason})`) : null),
        p.status !== 'installed' ? btn('Installer', () => installPatch(d, p)) : h('span'))))),
    activities: (d) => table(['Quand', 'Ce qui s’est passé'], (d.activities || []).map((a) => h('div', { class: 'nj-tr' }, h('small', {}, a.t), h('span', {}, a.text)))),
    ticketing: (d) => h('div', {}, btn('＋ Créer un ticket', () => { page = 'tickets'; ticketNew = { device: d.id, org: d.org, location: d.location }; selDev = null; render(); S.emit('nj-ticket-new', { device: d.id }); }, 'primary'),
      table(['N°', 'Objet', 'Statut'], model.tickets.filter((t) => t.device === d.id).map((t) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { page = 'tickets'; selTicket = t.id; selDev = null; render(); } }, h('span', {}, `#${t.id}`), h('b', {}, t.subject), h('span', {}, t.status))))),
    settings: (d) => {
      const pol = h('select', { class: 'nj-in' }, (model.policies || []).filter((p) => p.role === d.role).map((p) => h('option', { selected: p.name === d.policy }, p.name)));
      return h('div', { class: 'nj-form' },
        moveBox(d),
        field('Rôle', h('span', {}, d.role), 'Le rôle (type d’appareil) choisit la policy par défaut de l’organisation.'),
        field('Stratégie (policy)', pol),
        field('Remplacements (overrides) sur cet appareil', (d.overrides || []).length ? h('ul', { class: 'nj-ul' }, d.overrides.map((o) => h('li', { class: 'warn' }, o))) : h('span', { class: 'nj-help' }, 'Aucun : l’appareil suit sa policy.'), 'Un appareil surchargé ne suit PLUS les changements de sa policy.'),
        h('div', { class: 'nj-row' }, btn('Enregistrer', () => { d.policy = pol.value; log(d, `Stratégie : ${d.policy}`); say('Enregistré : la stratégie part tout de suite vers l’appareil.'); S.emit('nj-policy', { id: d.id, policy: d.policy }); }, 'primary'),
          (d.overrides || []).length ? btn('Effacer les remplacements (Clear overrides)', () => { const n = d.overrides.length; d.overrides = []; log(d, 'Remplacements effacés : retour à la policy'); say('Remplacements effacés : l’appareil suit de nouveau sa policy.'); S.emit('nj-clear-overrides', { id: d.id, n }); }) : null));
    },
    fields: (d) => {
      const names = [...new Set([...(model.fieldNames || ['Nom complet', 'Service', 'Téléphone']), ...Object.keys(d.fields || {})])];
      const ins = names.map((k) => [k, h('input', { class: 'nj-in', value: d.fields?.[k] || '', 'aria-label': k })]);
      return h('div', { class: 'nj-form' }, h('p', { class: 'nj-help' }, 'Champs remplis par l’équipe : ils servent à retrouver l’appareil (la recherche lit « Nom complet »).'),
        ins.map(([k, i]) => field(k, i)),
        h('div', { class: 'nj-row' }, btn('Enregistrer', () => { d.fields ||= {}; ins.forEach(([k, i]) => { d.fields[k] = i.value.trim(); }); log(d, 'Champs personnalisés modifiés'); say('Champs enregistrés ✓'); S.emit('nj-fields', { id: d.id, fields: { ...d.fields } }); }, 'primary')));
    },
  };
  const kv = (pairs) => pairs.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v ?? '—')]);
  function installPatch(d, p) {
    if (!d.online) { say('Hors ligne : impossible.'); return; }
    if (p.needFree && (d.disks?.[0]?.free ?? 99) < p.needFree) { p.status = 'failed'; p.reason = `Espace disque insuffisant (0x80070070) : il faut ${p.needFree} Go libres`; log(d, `${p.kb} : échec (espace disque insuffisant)`); say(`${p.kb} : échec. Il n’y a pas assez de place sur le disque C: (${d.disks[0].free} Go libres, il en faut ${p.needFree}).`); S.emit('nj-patch-install', { id: d.id, kb: p.kb, ok: false, reason: 'disk' }); return; }
    if (d.pendingReboot) { p.status = 'failed'; p.reason = 'Redémarrage en attente'; log(d, `${p.kb} : échec (redémarrage en attente)`); say(`${p.kb} : échec. Un redémarrage est en attente : redémarre d’abord (en prévenant la personne), puis relance.`); S.emit('nj-patch-install', { id: d.id, kb: p.kb, ok: false }); return; }
    p.status = 'installed'; p.reason = ''; log(d, `${p.kb} installé`); say(`${p.kb} installé ✓`); S.emit('nj-patch-install', { id: d.id, kb: p.kb, ok: true });
  }

  // ---------- Plusieurs appareils cochés : une action pour tous ----------
  function bulkBar(picked) {
    const ids = picked.map((d) => d.id);
    const act = h('select', { class: 'nj-in', 'aria-label': 'Action groupée' }, h('option', { value: '' }, 'Actions ▾'), [['script', 'Exécuter une automatisation'], ['app', 'Installer une application'], ['unapp', 'Désinstaller une application'], ['patch', 'Analyser les correctifs'], ['reboot', 'Redémarrer']].map(([v, t]) => h('option', { value: v, selected: bulk?.action === v }, t)));
    act.onchange = () => { bulk = act.value ? { action: act.value, ids } : null; render(); S.emit('nj-bulk-open', { action: act.value, n: ids.length }); };
    const panel = !bulk || bulk.ids.join() !== ids.join() ? null
      : bulk.action === 'script' ? table(['Automatisation', 'Catégorie', ''], (model.scripts || []).map((s) => h('div', { class: 'nj-tr' }, h('b', {}, s.name), h('span', {}, s.cat), btn('Exécuter', () => runBulk(picked, s), 'primary'))))
        : bulk.action === 'app' ? appPicker(picked)
          : bulk.action === 'unapp' ? table(['Logiciel installé', 'Sur', ''], [...new Set(picked.flatMap((d) => (d.software || []).map((s) => s.name)))].sort().map((n) => h('div', { class: 'nj-tr' }, h('b', {}, n), h('span', {}, `${picked.filter((d) => (d.software || []).some((s) => s.name === n)).length} appareil(s)`), btn('Désinstaller', () => { bulk = null; appUninstall(picked.filter((d) => (d.software || []).some((s) => s.name === n)), n); }, 'primary'))))
          : bulk.action === 'patch' ? h('div', { class: 'nj-row' }, btn(`Analyser ${picked.length} appareil(s)`, () => { picked.forEach((d) => log(d, 'Analyse des correctifs lancée')); bulk = null; say(`Analyse lancée sur ${picked.length} appareil(s).`); S.emit('nj-bulk', { action: 'patch', ids }); }, 'primary'))
            : h('div', { class: 'nj-dialog' }, h('b', {}, `Redémarrer ${picked.length} appareil(s) maintenant ?`), h('p', {}, 'Tous les utilisateurs perdent leur travail non enregistré. Hors heures de travail, ou fenêtre de maintenance.'), h('div', { class: 'nj-row' }, btn('Redémarrer', () => { picked.forEach((d) => { d.pendingReboot = false; log(d, 'Redémarrage'); }); bulk = null; say(`${picked.length} appareil(s) redémarré(s).`); S.emit('nj-bulk', { action: 'reboot', ids }); }, 'primary'), btn('Annuler', () => { bulk = null; render(); })));
    return h('div', { class: 'nj-bulk' }, h('div', { class: 'nj-row' }, h('b', {}, `${picked.length} sélectionné(s)`), act, btn('Tout désélectionner', () => { checked.clear(); bulk = null; render(); })), panel);
  }
  function runBulk(list, s) {
    const res = list.map((d) => { if (!d.online) { log(d, `Script « ${s.name} » : en attente (hors ligne)`); return { id: d.id, ok: false, off: true }; } const out = s.effect ? s.effect(d) : 'Terminé.'; const ok = !/^ÉCHEC/.test(out); log(d, `Script « ${s.name} » : ${ok ? 'succès' : 'échec'} — ${out}`); return { id: d.id, ok, out }; });
    bulk = null; const n = res.filter((r) => r.ok).length; const off = res.filter((r) => r.off).length;
    say(`Script « ${s.name} » : ${n} succès${off ? `, ${off} hors ligne (lancé à leur retour)` : ''}${res.length - n - off ? `, ${res.length - n - off} échec(s)` : ''}. Sorties dans Activités de chaque appareil.`);
    S.emit('nj-bulk-script', { ids: list.map((d) => d.id), name: s.name, ok: n, off, res });
  }
  function appPicker(list) {
    return table(['Application', 'Éditeur', 'Version', ''], (model.appCatalog || []).map((a) => h('div', { class: 'nj-tr' }, h('b', {}, a.name), h('span', {}, a.publisher), h('span', { class: 'mono' }, a.ver), btn('Installer', () => appInstall(list, a), 'primary'))));
  }
  function appInstall(list, a) {
    let n = 0;
    list.forEach((d) => { if (!d.online) return log(d, `${a.name} : en attente (hors ligne)`); d.software ||= []; if (!d.software.some((s) => s.name === a.name)) d.software.push({ name: a.name, ver: a.ver, publisher: a.publisher }); n++; log(d, `Application installée : ${a.name} ${a.ver}`); a.onInstall?.(d); });
    bulk = null; say(`${a.name} : installé sur ${n} appareil(s) ✓${n < list.length ? ` (${list.length - n} hors ligne : à leur retour)` : ''}`);
    S.emit('nj-app-install', { ids: list.map((d) => d.id), name: a.name, n });
  }
  function appUninstall(list, name) {
    let n = 0; list.forEach((d) => { if (!d.online) return log(d, `Désinstallation de ${name} : en attente (hors ligne)`); d.software = (d.software || []).filter((s) => s.name !== name); n++; log(d, `Application désinstallée : ${name}`); });
    say(`${name} désinstallé sur ${n} appareil(s) ✓${n < list.length ? ` (${list.length - n} hors ligne : à leur retour)` : ''}`); S.emit('nj-app-uninstall', { ids: list.map((d) => d.id), name, n });
  }

  // ---------- Ajouter un appareil : l'installateur de l'agent, propre à une organisation ET un emplacement ----------
  function addDevicePage() {
    const org = h('select', { class: 'nj-in', 'aria-label': 'Organisation' }, h('option', { value: '' }, '—'), model.orgs.map((o) => h('option', { value: o.id }, o.name)));
    const loc = h('select', { class: 'nj-in', 'aria-label': 'Emplacement' });
    const os = h('select', { class: 'nj-in', 'aria-label': 'Système' }, ['Windows (MSI 64 bits)', 'macOS (PKG)', 'Linux (DEB)'].map((x) => h('option', {}, x)));
    const err = h('p', { class: 'nj-err' });
    org.onchange = () => loc.replaceChildren(h('option', { value: '' }, '—'), ...(orgOf(org.value)?.locations || []).map((l) => h('option', {}, l)));
    return h('div', { class: 'nj-form' }, h('button', { class: 'nj-link', type: 'button', onclick: () => { page = 'devices'; render(); } }, '‹ Appareils'), h('h2', { class: 'nj-h' }, 'Ajouter un appareil › Agent Windows'),
      h('p', { class: 'nj-help' }, 'L’installateur porte l’organisation et l’emplacement : le PC arrivera directement au bon endroit, avec la policy de son rôle.'),
      field('Organisation *', org), field('Emplacement *', loc), field('Type d’installateur', os),
      err, h('div', { class: 'nj-row' }, btn('Générer l’installateur', () => {
        if (!org.value || !loc.value) { err.textContent = 'Choisis l’organisation ET l’emplacement : un agent mal rangé atterrit chez le mauvais client.'; return; }
        if (!/Windows/.test(os.value)) { err.textContent = 'Le PC est sous Windows : prends l’installateur MSI.'; return; }
        const o = orgOf(org.value);
        const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\W+/g, '');
        const file = `NinjaOneAgent-${slug(o.name)}-${slug(loc.value)}.msi`;
        model.onInstaller?.(o.id, loc.value, file);
        say(`Installateur prêt : ${file} (copié sur la clé USB du technicien, dossier D:\\Agents).`);
        S.emit('nj-installer', { org: o.id, location: loc.value, file });
      }, 'primary')));
  }

  // ---------- Déplacer un appareil (mauvaise organisation ou emplacement) ----------
  function moveBox(d) {
    if (!model.canMove) return null;
    const org = h('select', { class: 'nj-in', 'aria-label': 'Organisation de l’appareil' }, model.orgs.map((o) => h('option', { value: o.id, selected: o.id === d.org }, o.name)));
    const loc = h('select', { class: 'nj-in', 'aria-label': 'Emplacement de l’appareil' });
    const fill = () => loc.replaceChildren(...(orgOf(org.value)?.locations || []).map((l) => h('option', { selected: l === d.location }, l)));
    org.onchange = fill; fill();
    return h('div', { class: 'nj-grid2' }, field('Organisation', org), field('Emplacement', h('div', { class: 'nj-row' }, loc, btn('Déplacer', () => {
      d.org = org.value; d.location = loc.value; const o = orgOf(d.org); if (o?.policies?.[d.role]) d.policy = o.policies[d.role];
      log(d, `Déplacé vers ${o.name} › ${d.location} (policy : ${d.policy})`); say(`Déplacé vers ${o.name} › ${d.location}. Policy appliquée : ${d.policy}.`);
      S.emit('nj-move', { id: d.id, org: d.org, location: d.location, policy: d.policy });
    }))));
  }

  // ---------- Les onglets d'une policy ----------
  function polBody(p) {
    if (polTab === 1) {
      const sc = h('select', { class: 'nj-in', 'aria-label': 'Automatisation' }, (model.scripts || []).map((s) => h('option', {}, s.name)));
      const day = h('select', { class: 'nj-in', 'aria-label': 'Jour' }, ['Tous les jours', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((x) => h('option', {}, x)));
      const hour = h('select', { class: 'nj-in', 'aria-label': 'Heure' }, ['02:00', '06:00', '08:00', '12:00', '18:00', '22:00'].map((x) => h('option', {}, x)));
      return h('div', {}, table(['Automatisation', 'Planification', ''], (p.scheduled || []).map((x, i) => h('div', { class: 'nj-tr' }, h('b', {}, x.script), h('span', {}, `${x.day} à ${x.hour}`), btn('Supprimer', () => { p.scheduled.splice(i, 1); say('Planification supprimée.'); S.emit('nj-sched-del', { policy: p.name, script: x.script }); })))),
        h('div', { class: 'nj-form' }, h('h3', { class: 'nj-h3' }, '＋ Ajouter une automatisation planifiée'), field('Automatisation', sc), h('div', { class: 'nj-grid2' }, field('Jour', day), field('Heure', hour)),
          h('div', { class: 'nj-row' }, btn('Ajouter', () => { (p.scheduled ||= []).push({ script: sc.value, day: day.value, hour: hour.value }); say(`Planifié : « ${sc.value} », ${day.value.toLowerCase()} à ${hour.value}, sur tous les appareils de « ${p.name} ».`); S.emit('nj-sched', { policy: p.name, script: sc.value, day: day.value, hour: hour.value }); }, 'primary'))));
    }
    if (polTab === 2) {
      const cats = ['Mises à jour de sécurité critiques', 'Mises à jour cumulatives', 'Pilotes', 'Mises à jour de fonctionnalités'];
      p.patchCat ||= {}; p.approvals ||= {};
      const catSel = cats.map((c) => [c, h('select', { class: 'nj-in', 'aria-label': c }, ['Approuver', 'Refuser', 'Manuel'].map((x) => h('option', { selected: (p.patchCat[c] || 'Manuel') === x }, x)))]);
      const reboot = h('select', { class: 'nj-in', 'aria-label': 'Redémarrage' }, ['Ne jamais redémarrer automatiquement', 'Redémarrer pendant la fenêtre de maintenance', 'Redémarrer tout de suite'].map((x) => h('option', { selected: (p.reboot || 'Ne jamais redémarrer automatiquement') === x }, x)));
      const when = h('select', { class: 'nj-in', 'aria-label': 'Fenêtre de maintenance' }, ['—', 'Tous les jours 12:00', 'Mardi 22:00', 'Mercredi 02:00', 'Samedi 02:00'].map((x) => h('option', { selected: (p.window || '—') === x }, x)));
      const kbSel = (model.patchCatalog || []).map((k) => [k, h('select', { class: 'nj-in', 'aria-label': k.kb }, ['Selon la catégorie', 'Approuver', 'Refuser'].map((x) => h('option', { selected: (p.approvals[k.kb] || 'Selon la catégorie') === x }, x)))]);
      return h('div', { class: 'nj-form' }, h('p', { class: 'nj-help' }, 'Approuver = installé automatiquement. Refuser = jamais installé. Manuel = attend qu’un technicien décide.'),
        h('h3', { class: 'nj-h3' }, 'Approbations par catégorie'), catSel.map(([c, s]) => field(c, s)),
        kbSel.length ? [h('h3', { class: 'nj-h3' }, 'Correctifs précis (remplacent la catégorie)'), table(['Correctif', 'Titre', 'Décision'], kbSel.map(([k, s]) => h('div', { class: 'nj-tr' }, h('span', { class: 'mono' }, k.kb), h('span', {}, k.title), s)))] : null,
        h('h3', { class: 'nj-h3' }, 'Planification'), field('Fenêtre de maintenance (installation)', when), field('Redémarrage', reboot),
        h('div', { class: 'nj-row' }, btn('Enregistrer', () => {
          catSel.forEach(([c, s]) => { p.patchCat[c] = s.value; }); kbSel.forEach(([k, s]) => { if (s.value === 'Selon la catégorie') delete p.approvals[k.kb]; else p.approvals[k.kb] = s.value; });
          p.reboot = reboot.value; p.window = when.value; say('Policy enregistrée : les appareils reçoivent les nouveaux réglages.');
          S.emit('nj-patch-policy', { policy: p.name, cat: { ...p.patchCat }, approvals: { ...p.approvals }, reboot: p.reboot, window: p.window }); model.onPatchPolicy?.(p);
        }, 'primary')));
    }
    if (polTab === 0) return table(['Condition', 'Réinitialisation'], (p.conditions || []).map((c) => h('div', { class: 'nj-tr' }, h('span', {}, c), h('span', {}, 'Quand ce n’est plus vrai'))));
    return h('p', { class: 'nj-empty' }, 'Rien à régler ici pour cette mission.');
  }

  // ---------- Organisation ----------
  function orgPage(o) {
    const devs = model.devices.filter((d) => d.org === o.id);
    const OT = [['locations', 'Emplacements'], ['devices', 'Appareils'], ['policies', 'Stratégies'], ['tickets', 'Tickets'], ['users', 'Utilisateurs finaux']];
    const body = {
      locations: () => table(['Emplacement', 'Appareils'], o.locations.map((l) => h('div', { class: 'nj-tr' }, h('b', {}, l), h('span', {}, String(devs.filter((d) => d.location === l).length))))),
      devices: () => table(['Nom', 'Intégrité', 'Emplacement'], devs.map((d) => { const [t, c] = health(d); return h('button', { class: 'nj-tr', type: 'button', onclick: () => openDev(d.id) }, h('b', {}, d.name), h('span', { class: c }, `● ${t}`), h('span', {}, d.location)); })),
      policies: () => table(['Rôle', 'Stratégie par défaut'], Object.entries(o.policies || {}).map(([r, p]) => h('div', { class: 'nj-tr' }, h('span', {}, r), h('b', {}, p)))),
      tickets: () => table(['N°', 'Objet', 'Statut'], model.tickets.filter((t) => t.org === o.id).map((t) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { page = 'tickets'; selTicket = t.id; selOrg = null; render(); } }, h('span', {}, `#${t.id}`), h('b', {}, t.subject), h('span', {}, t.status)))),
      users: () => table(['Contact'], (o.endUsers || []).map((u) => h('div', { class: 'nj-tr' }, h('span', {}, u)))),
    };
    return h('div', {}, h('div', { class: 'nj-crumb' }, h('button', { class: 'nj-link', type: 'button', onclick: () => { selOrg = null; render(); } }, '‹ Organisations')), h('h2', { class: 'nj-h' }, o.name),
      h('div', { class: 'nj-tabs' }, OT.map(([id, t]) => h('button', { class: oTab === id ? 'on' : '', type: 'button', onclick: () => { oTab = id; render(); S.emit('nj-org-tab', { id: o.id, tab: id }); } }, t))), body[oTab]());
  }

  // ---------- Gestion des tickets ----------
  function ticketList() {
    const B = [['all', 'Tous les tickets ouverts'], ['mine', 'Mes tickets'], ['unassigned', 'Tickets non attribués'], ['waiting', 'En attente'], ['stale', 'Sans changement depuis 3 jours'], ['done', 'Résolus']];
    const open = (t) => !['Résolu', 'Fermé'].includes(t.status);
    const f = { all: open, mine: (t) => open(t) && t.assignee === model.me, unassigned: (t) => open(t) && !t.assignee, waiting: (t) => t.status.startsWith('En attente'), stale: (t) => open(t) && (t.age || 0) >= 3, done: (t) => !open(t) }[board];
    return h('div', { class: 'nj-tk' },
      h('div', { class: 'nj-boards' }, B.map(([id, t]) => h('button', { class: board === id ? 'on' : '', type: 'button', onclick: () => { board = id; render(); S.emit('nj-board', { board: id }); } }, t, h('small', {}, ` ${model.tickets.filter({ all: open, mine: (x) => open(x) && x.assignee === model.me, unassigned: (x) => open(x) && !x.assignee, waiting: (x) => x.status.startsWith('En attente'), stale: (x) => open(x) && (x.age || 0) >= 3, done: (x) => !open(x) }[id]).length}`)))),
      h('div', {}, h('div', { class: 'nj-fil' }, 'Accueil › Gestion des tickets › ', h('b', {}, B.find((x) => x[0] === board)[1])), h('div', { class: 'nj-bar' }, h('h2', { class: 'nj-h grand' }, 'Gestion des tickets'), btn('＋ Créer un ticket', () => { ticketNew = true; render(); S.emit('nj-ticket-new', { via: 'list' }); }, 'primary')),
        table(['N°', 'Objet', 'Priorité', 'Statut', 'Attribué à'], model.tickets.filter(f).map((t) => h('button', { class: 'nj-tr c5', type: 'button', onclick: () => { selTicket = t.id; render(); S.emit('nj-ticket-open', { id: t.id }); } }, h('span', { class: 'nj-nom t-' + (['Résolu', 'Fermé'].includes(t.status) ? 'v' : t.status.startsWith('En attente') ? 'b' : 'j') }, `#${t.id}`), h('b', {}, t.subject, h('small', { class: 'nj-age' }, ` · ${t.age ? `il y a ${t.age} j` : 'aujourd’hui'}`)), h('span', { class: `pr${PRIORITIES.indexOf(t.priority)}` }, t.priority), h('span', {}, t.status), h('span', {}, t.assignee || '—'))), 'c5')));
  }
  function ticketForm() {
    const pre = typeof ticketNew === 'object' ? ticketNew : {};
    const subject = h('input', { class: 'nj-in', placeholder: 'Élément - symptôme (ex. Imprimante compta - hors ligne)' });
    const org = h('select', { class: 'nj-in' }, h('option', { value: '' }, '—'), model.orgs.map((o) => h('option', { value: o.id, selected: pre.org === o.id }, o.name)));
    const loc = h('select', { class: 'nj-in' });
    const req = h('select', { class: 'nj-in' });
    const dev = h('select', { class: 'nj-in' });
    const fill = () => {
      const o = orgOf(org.value);
      loc.replaceChildren(h('option', { value: '' }, '—'), ...(o?.locations || []).map((l) => h('option', { selected: pre.location === l || o.locations.length === 1 }, l)));
      req.replaceChildren(h('option', { value: '' }, '— (ne jamais deviner)'), ...(o?.endUsers || []).map((u) => h('option', {}, u)));
      dev.replaceChildren(h('option', { value: '' }, '—'), ...model.devices.filter((d) => d.org === org.value).map((d) => h('option', { value: d.id, selected: pre.device === d.id }, `${d.name}${d.user ? ` (${d.user})` : ''}`)));
    };
    org.onchange = fill; fill();
    const type = h('select', { class: 'nj-in' }, TYPES.map(([v, t]) => h('option', { value: v }, t)));
    const prio = h('select', { class: 'nj-in' }, PRIORITIES.map((p) => h('option', { selected: p === 'Basse' }, p)));
    const status = h('select', { class: 'nj-in' }, STATUSES.map((s) => h('option', { selected: s === 'Nouveau' }, s)));
    const desc = h('textarea', { class: 'nj-in', rows: 3, placeholder: 'Ce que le client lit : ce qui a été signalé, le résultat. Pas d’IP, pas de nom de poste.' });
    const note = h('textarea', { class: 'nj-in priv', rows: 3, placeholder: 'Le technique : diagnostic, actions avec le chemin, IP, matériel.' });
    const err = h('p', { class: 'nj-err' });
    function create() {
      const t = { subject: subject.value.trim(), org: org.value, location: loc.value, requester: req.value, device: dev.value, type: type.value, priority: prio.value, status: status.value, desc: desc.value.trim(), notes: note.value.trim() ? [{ priv: true, text: note.value.trim(), by: model.me }] : [], assignee: model.me };
      const problem = !t.subject ? 'L’objet est obligatoire.' : !t.org ? 'Choisis l’organisation (le client).' : !t.location ? 'L’emplacement est obligatoire : celui du poste, sinon le seul de l’organisation.' : !t.desc ? 'La description publique est obligatoire.' : null;
      if (problem) { err.textContent = problem; S.emit('nj-ticket-created', { ok: false, err: problem }); return; }
      t.id = Math.max(1000, ...model.tickets.map((x) => x.id)) + 1;
      model.tickets.unshift(t); ticketNew = false; selTicket = t.id; toast = `Ticket #${t.id} créé ✓`; render();
      { const { type: ttype, ...rest } = t; S.emit('nj-ticket-created', { ok: true, ...rest, ttype }); }
    }
    return h('div', { class: 'nj-form' }, h('h2', { class: 'nj-h' }, 'Nouveau ticket'),
      field('Objet *', subject, 'Court : « élément - symptôme ». Jamais de nom de client final.'),
      h('div', { class: 'nj-grid2' }, field('Organisation *', org), field('Emplacement *', loc), field('Demandeur', req, 'Le contact du client. Absent de la liste : laisser vide.'), field('Appareil', dev)),
      h('div', { class: 'nj-grid3' }, field('Type', type), field('Priorité', prio), field('Statut', status)),
      field('Description publique * (envoyée au client par e-mail)', desc),
      field('🔒 Note privée (interne, jamais vue par le client)', note),
      err, h('div', { class: 'nj-row' }, btn('Créer', create, 'primary'), btn('Annuler', () => { ticketNew = false; render(); })));
  }
  const init = (n) => n.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  function ticketPage(t) {
    const status = h('select', { class: 'nj-in' }, STATUSES.map((s) => h('option', { selected: s === t.status }, s)));
    const prio = h('select', { class: 'nj-in' }, PRIORITIES.map((p) => h('option', { selected: p === t.priority }, p)));
    let priv = true;
    const txt = h('textarea', { class: 'nj-in priv', rows: 3, placeholder: 'Écris ici…' });
    const seg = h('div', { class: 'nj-seg' });
    const drawSeg = () => { seg.replaceChildren(h('button', { type: 'button', class: priv ? 'on' : '', onclick: () => { priv = true; txt.className = 'nj-in priv'; drawSeg(); } }, '🔒 Privé'), h('button', { type: 'button', class: priv ? '' : 'on', onclick: () => { priv = false; txt.className = 'nj-in'; drawSeg(); } }, '✉️ Public')); };
    drawSeg();
    const d = devOf(t.device);
    return h('div', { class: 'nj-form' },
      h('div', { class: 'nj-crumb' }, h('button', { class: 'nj-link', type: 'button', onclick: () => { selTicket = null; render(); } }, '‹ Gestion des tickets'), ' › Tous les tickets › ', h('b', {}, `#${t.id}`)),
      h('h2', { class: 'nj-h grand' }, njIcon('tickets'), `#${t.id} · ${t.subject}`),
      h('div', { class: 'nj-tabs' }, h('button', { type: 'button', class: 'on' }, 'Vue d’ensemble')),
      h('div', { class: 'nj-tkp' }, h('div', { class: 'nj-col' }, h('div', { class: 'nj-card' }, h('b', {}, 'Demandeur'), h('dl', { class: 'nj-dl' }, ...kv([['Organisation', orgOf(t.org)?.name], ['Emplacement', t.location || '—'], ['Demandeur', t.requester || '—'], ['Appareil', d ? h('button', { class: 'nj-link', type: 'button', onclick: () => openDev(d.id, 'ticket') }, d.name) : '—'], ['Type', TYPES.find((x) => x[0] === t.type)?.[1] || t.type], ['Attribué à', t.assignee === model.me ? t.assignee : h('span', {}, t.assignee || '— ', btn('M’attribuer', () => { t.assignee = model.me; t.age = 0; toast = `Ticket #${t.id} attribué à ${model.me} ✓`; render(); S.emit('nj-assign', { id: t.id }); }))]]))),
      h('div', { class: 'nj-card' }, h('b', {}, 'Détails'), field('Statut', status, '« Résolu » quand c’est réglé (jamais « Fermé » directement).'), field('Priorité', prio))),
      h('div', { class: 'nj-col' }, h('div', { class: 'nj-card' }, h('b', {}, `Activités du ticket (${(t.notes || []).length + 1})`),
      [...(t.notes || [])].reverse().map((n) => h('div', { class: 'nj-note' + (n.priv ? ' priv' : '') }, h('i', { class: 'nj-av' }, init(n.by || '?')), h('div', {}, h('small', {}, h('b', {}, n.by || ''), ' ', h('span', { class: 'nj-tag' }, n.priv ? '🔒 Privé' : '✉️ Public')), h('p', {}, n.text)))),
        h('div', { class: 'nj-note' }, h('i', { class: 'nj-av' }, init(t.requester || '?')), h('div', {}, h('small', {}, h('b', {}, t.requester || 'Demandeur'), ' · Description publique'), h('p', {}, t.desc || '—')))),
      h('div', { class: 'nj-card' }, field('Ajouter un commentaire', h('div', {}, seg, txt), 'Par défaut : privé. Un commentaire public part par e-mail chez le client.'),
      h('div', { class: 'nj-row' }, btn('Enregistrer', () => {
        if (txt.value.trim()) { (t.notes ||= []).push({ priv, text: txt.value.trim(), by: model.me }); S.emit('nj-comment', { id: t.id, priv, text: txt.value.trim() }); }
        t.status = status.value; t.priority = prio.value; t.age = 0; toast = `Ticket #${t.id} enregistré ✓`; render();
        S.emit('nj-ticket-saved', { id: t.id, status: t.status, priority: t.priority });
      }, 'primary'))))));
  }

  // ---------- Administration (la roue dentée) ----------
  function adminPage() {
    const A = [['policies', 'Stratégies'], ['library', 'Bibliothèque'], ['apps', 'Applications'], ['accounts', 'Comptes'], ['tasks', 'Tâches']];
    const body = {
      policies: () => {
        if (selPolicy) {
          const p = model.policies.find((x) => x.name === selPolicy);
          return h('div', {}, h('button', { class: 'nj-link', type: 'button', onclick: () => { selPolicy = null; render(); } }, '‹ Stratégies d’agent'), h('h3', { class: 'nj-h3' }, p.name), h('p', { class: 'nj-help' }, p.parent ? `Hérite de : ${p.parent}. Modifier la parente modifie les enfants qui n’ont pas surchargé ce réglage.` : 'Stratégie parente.'),
            h('div', { class: 'nj-subtabs' }, ['Conditions', 'Automatisations planifiées', 'Correctifs du système', 'Correctifs logiciels', 'Antivirus', 'Général'].map((s, i) => h('button', { type: 'button', class: i === polTab ? 'on' : '', onclick: () => { polTab = i; render(); S.emit('nj-pol-tab', { policy: p.name, tab: s }); } }, s))),
            polBody(p));
        }
        return table(['Nom', 'Rôle', 'Hérite de'], (model.policies || []).map((p) => h('button', { class: 'nj-tr', type: 'button', onclick: () => { selPolicy = p.name; render(); S.emit('nj-admin', { page: 'policy', name: p.name }); } }, h('b', {}, p.name), h('span', {}, p.role), h('span', {}, p.parent || '—'))));
      },
      library: () => table(['Automatisation', 'Catégorie', 'Exécuter en tant que'], (model.scripts || []).map((s) => h('div', { class: 'nj-tr' }, h('b', {}, s.name), h('span', {}, s.cat), h('span', {}, s.runAs || 'SYSTEM')))),
      apps: () => h('p', { class: 'nj-empty' }, 'Remote, Ticketing, Documentation, winget, canaux de notification (Teams, e-mail). Rien à régler pour cette mission.'),
      accounts: () => h('p', { class: 'nj-empty' }, 'Techniciens, rôles, utilisateurs finaux, sécurité (MFA obligatoire). Rien à régler pour cette mission.'),
      tasks: () => h('p', { class: 'nj-empty' }, 'Tâches planifiées (scripts lancés à heure fixe sur un groupe d’appareils). Rien à régler pour cette mission.'),
    };
    return h('div', {}, h('h2', { class: 'nj-h' }, 'Administration'),
      h('div', { class: 'nj-tabs' }, A.map(([id, t]) => h('button', { class: admin === id ? 'on' : '', type: 'button', onclick: () => { admin = id; selPolicy = null; render(); S.emit('nj-admin', { page: id }); } }, t))), body[admin]());
  }

  render();
  return { el: root, model, rerender: render, open: openDev, go, API };
}

// Un parc d'exemple, entièrement inventé (pour les missions et les tests).
export function demoNinja() {
  const svc = () => [{ name: 'Spooler', display: 'Spouleur d’impression', status: 'Running', start: 'Automatique' }, { name: 'NinjaRMMAgent', display: 'NinjaRMMAgent', status: 'Running', start: 'Automatique' }, { name: 'wuauserv', display: 'Windows Update', status: 'Running', start: 'Manuel' }];
  const sw = [{ name: 'Microsoft 365 Apps', ver: '16.0.18129', publisher: 'Microsoft' }, { name: 'Google Chrome', ver: '131.0.6778', publisher: 'Google' }, { name: 'Adobe Acrobat Reader', ver: '24.005.20320', publisher: 'Adobe' }];
  const dev = (id, name, user, ip, extra = {}) => ({ id, name, org: 'ent', location: 'Siège', role: 'Windows Desktop', os: 'Windows 11 Pro 24H2', user, ip, online: true, disks: [{ letter: 'C:', size: 237, free: 96 }], software: sw.slice(), patches: [{ kb: 'KB5048667', title: 'Mise à jour cumulative 2026-12', status: 'installed' }], services: svc(), activities: [{ t: 'Hier 18:02', text: 'Correctifs installés' }], alerts: [], policy: 'Postes - Standard', overrides: [], fields: { 'Nom complet': user }, serial: `ENT${id.toUpperCase()}7Q`, ...extra });
  return {
    me: 'Sophie Martin',
    orgs: [{ id: 'ent', name: 'Entreprise', locations: ['Siège', 'Agence'], policies: { 'Windows Desktop': 'Postes - Standard', 'Windows Server': 'Serveurs - Standard' }, endUsers: ['Lucas GARNIER', 'Julie MARTIN', 'Karim BENALI'] }],
    devices: [
      dev('p1', 'PC-ACCUEIL-01', 'Julie Martin', '192.168.10.21', { alerts: ['Service « Spouleur d’impression » arrêté'], services: [{ name: 'Spooler', display: 'Spouleur d’impression', status: 'Stopped', start: 'Automatique', onFix: (d) => { d.alerts = d.alerts.filter((a) => !/Spouleur/.test(a)); } }, ...svc().slice(1)] }),
      dev('p2', 'PC-COMPTA-02', 'Karim Benali', '192.168.10.22', { disks: [{ letter: 'C:', size: 237, free: 9 }], alerts: ['Low disk space : C: sous 10 %'] }),
      dev('p3', 'PC-DIRECTION-03', 'Lucas Garnier', '192.168.10.23', { pendingReboot: true, patches: [{ kb: 'KB5048685', title: 'Mise à jour cumulative 2026-12', status: 'failed', reason: 'Redémarrage en attente' }] }),
      dev('p4', 'PC-AGENCE-04', 'Inès Moreau', '192.168.20.24', { location: 'Agence', online: false, lastSeen: 'hier 17:48', wol: true }),
      dev('s1', 'SRV-FICHIERS', null, '192.168.10.5', { role: 'Windows Server', os: 'Windows Server 2022', policy: 'Serveurs - Standard', fields: {} }),
    ],
    tickets: [{ id: 1042, subject: 'Imprimante accueil - impression bloquée', status: 'Nouveau', priority: 'Moyenne', type: 'PROBLEM', org: 'ent', location: 'Siège', requester: 'Julie MARTIN', device: 'p1', desc: 'Les impressions restent en attente depuis ce matin.', notes: [], assignee: null }],
    policies: [{ name: 'Postes - Standard', role: 'Windows Desktop', parent: 'Windows Workstation Policy', conditions: ['Service « Spouleur d’impression » arrêté depuis 3 min', 'Espace disque faible (moins de 10 %)', 'Processeur au-dessus de 90 % pendant 15 min'] }, { name: 'Windows Workstation Policy', role: 'Windows Desktop', parent: null, conditions: [] }, { name: 'Serveurs - Standard', role: 'Windows Server', parent: 'Windows Server Policy', conditions: ['Appareil hors ligne (Device Down) depuis 10 min'] }],
    scripts: [{ name: 'Nettoyage disque (Temp, corbeille, DISM)', cat: 'Maintenance', effect: (d) => { const k = d.disks[0]; const before = k.free; k.free = Math.min(k.size, k.free + 31); d.alerts = d.alerts.filter((a) => !/disk/i.test(a)); return `${k.free - before} Go libérés sur ${k.letter}`; } }, { name: 'Réparer Windows Update', cat: 'Maintenance' }],
  };
}
