// Simulateur de la console SentinelOne (EDR des postes), version « Operations Center ».
// Interface en anglais comme la vraie, avec un bouton « Traduire ». Tout est inventé (postes, menaces, hash).
//
// M = {
//   account: 'Entreprise', sites: [{ name, groups: ['Postes', 'Serveurs'] }],
//   agents: [{ name, site, group, os, ver, status: 'online'|'offline', seen, net: 'connected'|'disconnected', user, ip, pp, scan?, upgradeAuth? }],
//   alerts: [{ id, name, path, hash, engine, conf: 'Malicious'|'Suspicious', agent, user, date, story: [..], signer, executed,
//              done: Set(kill|quarantine|remediate|rollback), verdict, incident }],
//   blocklist: [{ hash, name, scope }], exclusions: [{ type, value, mode, scope, desc }],
//   policies: { 'Account': {...}, 'Site:Siège': {...}?, 'Group:Siège/Serveurs': {...}? }, activity: [..]
// }
import { h } from '../ui.js';

const noType = ({ type, ...r }) => ({ kind: type, ...r });
export const S1_ACTIONS = ['kill', 'quarantine', 'remediate', 'rollback'];
const ACT_LABEL = { kill: ['Kill', 'arrêter les processus'], quarantine: ['Quarantine', 'mettre en quarantaine'], remediate: ['Remediate', 'supprimer et annuler les changements'], rollback: ['Rollback', 'restaurer les fichiers (VSS)'] };
export const POLICY_DEFAULT = { malicious: 'Protect', suspicious: 'Detect', level: 'Kill & Quarantine', antiTamper: true, vss: true, interactive: false, deep: false, contain: false, upgradeAuth: true };
export const scopeKey = (a) => (a.group ? `Group:${a.site}/${a.group}` : a.site ? `Site:${a.site}` : 'Account');
// La policy qui s'applique vraiment à un poste : celle du group si elle existe, sinon du site, sinon du compte.
export function effPolicy(M, site, group) {
  return M.policies[`Group:${site}/${group}`] || M.policies[`Site:${site}`] || M.policies.Account;
}
export const mitigated = (al) => al.done.has('quarantine') || al.done.has('remediate') || al.done.has('rollback');
export const isDanger = (x) => /^(c:\\windows\\?(system32\\?)?|c:\\|\*\.exe|\*|c:\\program files\\?)$/i.test(x.value.trim()) || /lsass|svchost|explorer\.exe|chrome\.exe|msedge\.exe|winword\.exe/i.test(x.value) || (x.type === 'Certificate' && /^microsoft/i.test(x.value.trim()));

export function s1Console({ S, M, start = 'dashboard' }) {
  let page = start, fr = false, selAlert = null, selAgent = null, toast = '', q = '', exclForm = null, blockForm = null, polScope = 'Account', agentMenu = false, moveSite = false, pass = null;
  M.activity ||= []; M.blocklist ||= []; M.exclusions ||= []; M.policies ||= { Account: { ...POLICY_DEFAULT } };
  const root = h('div', { class: 's1' });
  const L = (en, frT) => [en, frT ? h('span', { class: 'tr' }, ` (${frT})`) : null];
  const btn = (label, onclick, cls = '', dis = false) => h('button', { class: 's1-btn ' + cls, type: 'button', onclick, disabled: dis }, label);
  const sel = (opts, cur, on) => { const s = h('select', { class: 's1-in' }, opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: v === cur }, t); })); if (on) s.onchange = () => on(s.value); return s; };
  const field = (label, ctrl, help) => h('label', { class: 's1-field' }, h('span', { class: 's1-lbl' }, label), ctrl, help ? h('small', { class: 's1-help' }, help) : null);
  const log = (t) => M.activity.unshift(`${new Date(2026, 11, 22, 9, 30 + M.activity.length).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${t}`);
  const say = (t) => { toast = t; render(); };
  const agentOf = (n) => M.agents.find((a) => a.name === n);
  const scopes = () => ['Account', ...M.sites.flatMap((s) => [`Site:${s.name}`, ...s.groups.map((g) => `Group:${s.name}/${g}`)])];
  const scopeLabel = (k) => (k === 'Account' ? `Account · ${M.account}` : k.startsWith('Site:') ? `Site · ${k.slice(5)}` : `Group · ${k.slice(6).replace('/', ' › ')}`);

  const NAV = [['dashboard', 'Dashboard', 'tableau de bord'], ['alerts', 'Alerts', 'alertes / menaces'], ['endpoints', 'Endpoints', 'postes avec l’agent'], ['policy', 'Policy', 'réglages de protection'], ['exclusions', 'Exclusions', 'exceptions'], ['blocklist', 'Blocklist', 'liste noire'], ['activity', 'Activity', 'journal']];
  const NAV_GROUP = { alerts: 'TRIAGE', endpoints: 'INVENTORY', policy: 'POLICIES & SETTINGS', exclusions: 'POLICIES & SETTINGS', blocklist: 'POLICIES & SETTINGS', activity: 'ACTIVITY', dashboard: '' };
  function go(id, via = 'nav') { page = id; selAlert = null; selAgent = null; toast = ''; exclForm = null; blockForm = null; agentMenu = false; moveSite = false; pass = null; render(); S.emit('s1-page', { page: id, via }); }

  function render() {
    root.className = 's1' + (fr ? ' fr' : '');
    root.replaceChildren(
      h('div', { class: 's1-top' }, h('span', { class: 's1-logo' }, 'S'), h('b', {}, 'Singularity Operations Center'), h('span', { class: 's1-scope' }, `${M.account}`),
        h('button', { class: 's1-tr', type: 'button', onclick: () => { fr = !fr; render(); } }, fr ? '🇬🇧 English only' : '🇫🇷 Traduire')),
      h('div', { class: 's1-main' },
        h('nav', { class: 's1-nav' }, NAV.map(([id, en, f]) => h('button', { class: page === id ? 'on' : '', type: 'button', onclick: () => go(id) }, NAV_GROUP[id] ? h('small', {}, NAV_GROUP[id]) : null, L(en, f)))),
        h('div', { class: 's1-page' }, toast ? h('div', { class: 's1-toast' }, toast) : null, PAGES[page]())));
  }

  const badge = (conf) => h('span', { class: 's1-badge ' + (conf === 'Malicious' ? 'mal' : 'sus') }, conf);
  const statusOf = (al) => (al.done.has('rollback') ? 'Rolled back' : al.done.has('remediate') ? 'Remediated' : al.done.has('quarantine') ? 'Quarantined' : al.done.has('kill') ? 'Killed' : 'Not mitigated');

  const PAGES = {
    dashboard: () => {
      const open = M.alerts.filter((a) => a.incident !== 'Resolved');
      return h('div', { class: 's1-cards' },
        card(L('Unresolved alerts', 'alertes à traiter'), String(open.length), open.length ? 'à regarder' : 'tout est traité', open.length ? 'bad' : 'ok'),
        card(L('Endpoints', 'postes'), String(M.agents.length), `${M.agents.filter((a) => a.status === 'offline').length} offline`),
        card(L('Disconnected from network', 'postes isolés'), String(M.agents.filter((a) => a.net === 'disconnected').length), 'isolés par la console'),
        card(L('Agent version', 'version'), M.agents[0]?.ver || '—', 'GA 26.1.2'));
    },
    alerts: () => (selAlert ? alertView(selAlert) : alertList()),
    endpoints: () => (selAgent ? agentView(selAgent) : agentList()),
    policy: policyPage,
    exclusions: exclPage,
    blocklist: blockPage,
    activity: () => h('div', { class: 's1-list' }, M.activity.length ? M.activity.map((t) => h('div', { class: 's1-row one' }, t)) : h('p', { class: 's1-empty' }, 'Aucune activité.')),
  };
  function card(label, big, small, cls = '') { return h('div', { class: 's1-card ' + cls }, h('span', {}, label), h('b', {}, big), h('small', {}, small)); }

  // ---------- Alertes ----------
  function alertList() {
    const f = h('input', { class: 's1-in', placeholder: 'Filtrer (poste, menace…)', value: q, oninput: (e) => { q = e.target.value; draw(); } });
    const list = h('div', { class: 's1-list' });
    const draw = () => {
      const rows = M.alerts.filter((a) => !q || `${a.name} ${a.agent} ${a.user}`.toLowerCase().includes(q.toLowerCase()));
      list.replaceChildren(h('div', { class: 's1-row head' }, h('span', {}, L('Threat', 'menace')), h('span', {}, L('Endpoint', 'poste')), h('span', {}, L('Confidence', 'confiance')), h('span', {}, L('Status', 'état'))),
        ...(rows.length ? rows.map((a) => h('button', { class: 's1-row', type: 'button', onclick: () => { selAlert = a; toast = ''; render(); S.emit('s1-alert-open', { id: a.id, name: a.name, agent: a.agent }); } },
          h('span', {}, h('b', {}, a.name), h('small', {}, ` ${a.date}`)), h('span', {}, a.agent), h('span', {}, badge(a.conf)), h('span', { class: a.incident === 'Resolved' ? 'ok' : '' }, `${statusOf(a)} · ${a.incident}`))) : [h('p', { class: 's1-empty' }, 'Aucune alerte.')]));
    };
    draw();
    return h('div', {}, h('div', { class: 's1-bar' }, f), list);
  }
  function alertView(a) {
    const ag = agentOf(a.agent);
    const can = (act) => !a.done.has(act) && (act === 'kill' || act === 'quarantine' || a.executed) && !(act === 'rollback' && !effPolicy(M, ag.site, ag.group).vss);
    const doAct = (act) => {
      if (ag.status === 'offline') { say('⏳ Endpoint offline : l’action partira quand le poste reviendra en ligne.'); S.emit('s1-action', { id: a.id, action: act, ok: false, why: 'offline' }); return; }
      const chain = S1_ACTIONS.slice(0, S1_ACTIONS.indexOf(act) + 1);
      chain.forEach((x) => a.done.add(x));
      log(`${ACT_LABEL[act][0]} · ${a.name} sur ${a.agent}`);
      say(`✓ ${ACT_LABEL[act][0]} : ${chain.length > 1 ? 'chaque action inclut les précédentes (' + chain.map((x) => ACT_LABEL[x][0]).join(' + ') + ')' : 'fait'}.`);
      S.emit('s1-action', { id: a.id, action: act, ok: true, done: [...a.done] });
    };
    const verdict = sel(['Undefined', 'True positive', 'False positive', 'Suspicious'], a.verdict, (v) => { a.verdict = v; log(`Verdict ${v} · ${a.name}`); say(`Verdict : ${v}.`); S.emit('s1-verdict', { id: a.id, verdict: v }); });
    const status = sel(['Unresolved', 'In progress', 'Resolved'], a.incident, (v) => {
      if (v === 'Resolved' && a.verdict === 'Undefined') { say('⚠ Set an analyst verdict first. (Donne d’abord un verdict : vrai ou faux positif.)'); S.emit('s1-status', { id: a.id, status: v, ok: false }); return; }
      a.incident = v; log(`Incident ${v} · ${a.name}`); say(v === 'Resolved' ? '✓ Resolved : l’alerte disparaît aussi de NinjaOne.' : `Incident status : ${v}.`); S.emit('s1-status', { id: a.id, status: v, ok: true });
    });
    const netBtn = ag.net === 'connected'
      ? btn(L('Disconnect from network', 'isoler le poste'), () => netAct(ag, 'disconnect'), 'warn')
      : btn(L('Reconnect to network', 'reconnecter le poste'), () => netAct(ag, 'reconnect'));
    const story = h('ol', { class: 's1-story' }, a.story.map((s) => h('li', { class: 'mono' }, s)));
    return h('div', { class: 's1-detail' },
      h('div', { class: 's1-bar' }, btn('← Alerts', () => { selAlert = null; toast = ''; render(); }), h('b', {}, a.name), badge(a.conf)),
      h('dl', { class: 's1-dl' },
        ...[['Endpoint', 'poste', a.agent], ['User', 'utilisateur', a.user], ['File path', 'chemin', a.path], ['SHA1', 'empreinte du fichier', a.hash], ['Engine', 'moteur qui a détecté', a.engine], ['Signer', 'éditeur qui a signé', a.signer || 'Unsigned (non signé)'], ['Detected', 'détecté le', a.date], ['Mitigation status', 'état', statusOf(a)], ['Network status', 'réseau du poste', ag.net === 'connected' ? 'Connected' : 'Disconnected']]
          .flatMap(([en, f, v]) => [h('dt', {}, L(en, f)), h('dd', { class: /SHA1|File path/.test(en) ? 'mono' : '' }, v)])),
      h('p', { class: 's1-help' }, a.executed ? '🔴 Le fichier s’est EXÉCUTÉ (moteur comportemental) : plus urgent.' : '🟡 Détecté AVANT exécution (moteur statique) : il n’a rien fait. Kill et Quarantine suffisent.'),
      h('details', { class: 's1-sec', ontoggle: (e) => e.target.open && S.emit('s1-story', { id: a.id }) }, h('summary', {}, L('Storyline', 'la chaîne des processus')), story),
      h('div', { class: 's1-sec' }, h('b', {}, L('Mitigation actions', 'actions sur la menace')), h('div', { class: 's1-acts' }, S1_ACTIONS.map((x) => btn(L(...ACT_LABEL[x]), () => doAct(x), x === 'remediate' || x === 'rollback' ? 'warn' : '', !can(x))),
        a.done.has('quarantine') && !a.done.has('remediate') ? btn(L('Unquarantine', 'sortir de quarantaine'), () => { a.done.delete('quarantine'); a.done.delete('kill'); log(`Unquarantine · ${a.name}`); say('✓ Fichier sorti de quarantaine et remis à sa place.'); S.emit('s1-action', { id: a.id, action: 'unquarantine', ok: true }); }) : null)),
      h('div', { class: 's1-sec' }, h('b', {}, L('Endpoint', 'le poste')), h('div', { class: 's1-acts' }, netBtn)),
      h('div', { class: 's1-sec s1-grid2' }, field(L('Analyst verdict', 'ton avis'), verdict), field(L('Incident status', 'état de l’incident'), status)),
      h('div', { class: 's1-sec' }, h('div', { class: 's1-acts' },
        btn(L('Add to Blocklist', 'bloquer ce hash partout'), () => { blockForm = { hash: a.hash, name: a.name }; page = 'blocklist'; selAlert = null; toast = ''; render(); S.emit('s1-page', { page: 'blocklist', via: 'alert' }); }),
        btn(L('Mark as Safe › Add to exclusions', 'c’est sain : créer une exception'), () => { exclForm = { type: 'Hash', value: a.hash, from: a.id, signer: a.signer, path: a.path }; page = 'exclusions'; selAlert = null; toast = ''; render(); S.emit('s1-page', { page: 'exclusions', via: 'alert' }); }))));
  }
  function netAct(ag, act) {
    if (ag.status === 'offline') { say('⏳ Endpoint offline : impossible de l’isoler tant qu’il n’est pas revenu.'); S.emit('s1-net', { agent: ag.name, action: act, ok: false }); return; }
    ag.net = act === 'disconnect' ? 'disconnected' : 'connected';
    log(`${act === 'disconnect' ? 'Disconnect from network' : 'Reconnect to network'} · ${ag.name}`);
    say(act === 'disconnect' ? `🔒 ${ag.name} est isolé : il ne parle plus qu’à la console.` : `✓ ${ag.name} est reconnecté au réseau.`);
    S.emit('s1-net', { agent: ag.name, action: act, ok: true });
  }

  // ---------- Postes ----------
  function agentList() {
    const f = h('input', { class: 's1-in', placeholder: 'Rechercher un poste…', value: q, oninput: (e) => { q = e.target.value; draw(); if (q.length > 2) S.emit('s1-filter', { q }); } });
    const list = h('div', { class: 's1-list' });
    const draw = () => {
      const rows = M.agents.filter((a) => !q || `${a.name} ${a.user} ${a.site} ${a.group}`.toLowerCase().includes(q.toLowerCase()));
      list.replaceChildren(h('div', { class: 's1-row head' }, h('span', {}, L('Endpoint', 'poste')), h('span', {}, L('Site › Group', 'client › groupe')), h('span', {}, L('Agent', 'version')), h('span', {}, L('Status', 'état'))),
        ...rows.map((a) => h('button', { class: 's1-row', type: 'button', onclick: () => { selAgent = a; agentMenu = false; moveSite = false; pass = null; toast = ''; render(); S.emit('s1-agent-open', { name: a.name }); } },
          h('span', {}, h('b', {}, a.name), h('small', {}, ` ${a.user || ''}`)), h('span', {}, `${a.site} › ${a.group}`), h('span', { class: 'mono' }, a.ver),
          h('span', { class: a.status === 'online' ? 'ok' : 'bad' }, a.status === 'online' ? '● Online' : `○ Offline · ${a.seen}`, a.net === 'disconnected' ? h('small', { class: 'bad' }, ' 🔒 isolé') : null))));
    };
    draw();
    return h('div', {}, h('div', { class: 's1-bar' }, f), list);
  }
  function agentView(a) {
    const P = effPolicy(M, a.site, a.group);
    const act = (id, fn) => () => { agentMenu = false; fn(); };
    const menu = agentMenu ? h('div', { class: 's1-menu' },
      h('small', {}, 'Response'),
      btn(a.net === 'connected' ? 'Disconnect From Network' : 'Reconnect To Network', act('net', () => netAct(a, a.net === 'connected' ? 'disconnect' : 'reconnect'))),
      btn(L('Initiate Scan', 'analyse complète'), act('scan', () => { if (a.status === 'offline') return say('⏳ Endpoint offline.'); a.scan = 'running'; log(`Full Disk Scan · ${a.name}`); say('🔍 Full Disk Scan lancé (normal que l’agent consomme du CPU pendant l’analyse).'); S.emit('s1-agent-act', { name: a.name, action: 'scan' }); })),
      h('small', {}, 'Agent Actions'),
      btn(L('Show Passphrase', 'code de l’agent'), act('pp', () => { pass = a.pp; log(`Show Passphrase · ${a.name}`); render(); S.emit('s1-agent-act', { name: a.name, action: 'passphrase' }); })),
      btn(L('Move to Another Site', 'changer de client'), act('move', () => { moveSite = true; render(); })),
      btn(L('Confirm Local Upgrade', 'autoriser la mise à jour locale'), act('up', () => { a.upgradeAuth = true; log(`Local upgrade authorized (21 jours) · ${a.name}`); say('✓ Mise à jour locale autorisée pour 21 jours.'); S.emit('s1-agent-act', { name: a.name, action: 'upgrade-auth' }); })),
      h('small', {}, 'Troubleshooting'),
      btn(L('Fetch Logs', 'récupérer les journaux'), act('logs', () => { if (a.status === 'offline') return say('⏳ Endpoint offline : les journaux arriveront quand il reviendra.'); log(`Fetch Logs · ${a.name} (fichier dans Activity › Log operations)`); say('✓ Journaux demandés : ils arrivent dans Activity.'); S.emit('s1-agent-act', { name: a.name, action: 'logs' }); })),
      btn(L('Uninstall', 'désinstaller l’agent'), act('un', () => { say('⚠ Désinstaller retire la protection : pas besoin pour cette mission.'); S.emit('s1-agent-act', { name: a.name, action: 'uninstall' }); }), 'warn')) : null;
    const mover = moveSite ? h('div', { class: 's1-sec' }, (() => {
      const s = sel(M.sites.flatMap((x) => x.groups.map((g) => [`${x.name}/${g}`, `${x.name} › ${g}`])), `${a.site}/${a.group}`);
      return [field(L('Target site › group', 'nouveau client › groupe'), s), btn(L('Move', 'déplacer'), () => { const [st, g] = s.value.split('/'); a.site = st; a.group = g; moveSite = false; log(`Move to ${st} › ${g} · ${a.name}`); say(`✓ ${a.name} est maintenant dans ${st} › ${g} (il en prend la policy).`); S.emit('s1-agent-act', { name: a.name, action: 'move', site: st, group: g }); }, 'primary')];
    })()) : null;
    return h('div', { class: 's1-detail' },
      h('div', { class: 's1-bar' }, btn('← Endpoints', () => { selAgent = null; toast = ''; render(); }), h('b', {}, a.name), btn(L('Actions ▾', 'actions'), () => { agentMenu = !agentMenu; render(); S.emit('s1-agent-menu', { name: a.name }); }, 'primary')),
      menu,
      h('dl', { class: 's1-dl' }, ...[['Status', 'état', a.status === 'online' ? '● Online' : `○ Offline (last seen ${a.seen})`], ['Network status', 'réseau', a.net === 'connected' ? 'Connected' : 'Disconnected (isolé)'], ['Site › Group', 'client › groupe', `${a.site} › ${a.group}`], ['OS', 'système', a.os], ['Agent version', 'version de l’agent', a.ver], ['Last logged-in user', 'dernier utilisateur', a.user || '—'], ['IP address', 'adresse IP', a.ip], ['Policy mode', 'mode de protection', `Malicious : ${P.malicious} · Suspicious : ${P.suspicious}`], ['Scan', 'analyse', a.scan === 'running' ? 'Full Disk Scan in progress' : 'Completed']]
        .flatMap(([en, f, v]) => [h('dt', {}, L(en, f)), h('dd', {}, v)])),
      pass ? h('div', { class: 's1-pass' }, h('b', {}, 'Passphrase : '), h('span', { class: 'mono' }, pass), h('small', { class: 's1-help' }, ' — code propre à CE poste, pour les commandes locales protégées (sentinelctl … -k).')) : null,
      mover);
  }

  // ---------- Policy ----------
  function policyPage() {
    const own = M.policies[polScope];
    const inheritedFrom = () => { if (polScope === 'Account') return null; const [kind, rest] = polScope.split(':'); if (kind === 'Group') { const [s] = rest.split('/'); return M.policies[`Site:${s}`] ? `Site · ${s}` : 'Account'; } return 'Account'; };
    const base = own || (polScope.startsWith('Group:') ? effPolicy(M, ...polScope.slice(6).split('/')) : M.policies.Account);
    const P = { ...base };
    const ctl = (k, opts) => sel(opts, P[k], (v) => { P[k] = v; });
    const tog = (k) => h('label', { class: 's1-sw' }, h('input', { type: 'checkbox', checked: !!P[k], onchange: (e) => { P[k] = e.target.checked; } }), 'On');
    const scope = sel(scopes().map((k) => [k, scopeLabel(k)]), polScope, (v) => { polScope = v; toast = ''; render(); S.emit('s1-policy-scope', { scope: v }); });
    const save = () => { M.policies[polScope] = { ...P }; log(`Policy saved · ${scopeLabel(polScope)}`); say(`✓ Policy enregistrée pour ${scopeLabel(polScope)}.`); S.emit('s1-policy-save', { scope: polScope, ...P }); };
    const revert = () => { delete M.policies[polScope]; log(`Revert to inherited policy · ${scopeLabel(polScope)}`); say('✓ Retour à la policy héritée.'); S.emit('s1-policy-revert', { scope: polScope }); };
    return h('div', { class: 's1-form' },
      field(L('Scope', 'à qui s’applique la policy'), scope, 'Account → Site → Group : on hérite du dessus, sauf si on enregistre une policy à soi.'),
      polScope !== 'Account' ? h('p', { class: 's1-help' }, own ? '✎ Policy propre à ce niveau (héritage rompu).' : `↳ Hérite de : ${inheritedFrom()}`) : null,
      h('div', { class: 's1-grid2' },
        field(L('Malicious threats', 'menaces sûres'), ctl('malicious', ['Protect', 'Detect']), 'Protect = bloque tout seul. Detect = prévient seulement.'),
        field(L('Suspicious threats', 'menaces douteuses'), ctl('suspicious', ['Protect', 'Detect'])),
        field(L('Protect level', 'jusqu’où agir seul'), ctl('level', ['Kill & Quarantine', 'Remediate', 'Rollback'])),
        field(L('Anti-Tamper', 'empêche d’arrêter l’agent'), tog('antiTamper')),
        field(L('Snapshots (VSS)', 'photos des fichiers pour le Rollback'), tog('vss')),
        field(L('Detect Interactive Threat', 'surveille les commandes tapées'), tog('interactive')),
        field(L('Deep Visibility', 'garder l’historique des événements'), tog('deep')),
        field(L('Disconnect from network on threat', 'isoler tout seul'), tog('contain'), 'Jamais sur un contrôleur de domaine, DNS ou DHCP.'),
        field(L('Local Upgrade Authorization', 'mises à jour locales à autoriser'), tog('upgradeAuth'))),
      h('div', { class: 's1-acts' }, btn(L('Save', 'enregistrer'), save, 'primary'), polScope !== 'Account' && own ? btn(L('Revert to inherited policy', 'revenir à l’héritage'), revert) : null));
  }

  // ---------- Exclusions ----------
  function exclPage() {
    if (exclForm) return exclEdit(exclForm);
    return h('div', {},
      h('div', { class: 's1-bar' }, h('b', {}, L('Exclusions', 'exceptions')), btn(L('New Exclusion', 'nouvelle exception'), () => { exclForm = {}; render(); S.emit('s1-excl-new'); }, 'primary')),
      h('div', { class: 's1-list' }, h('div', { class: 's1-row head' }, h('span', {}, L('Value', 'valeur')), h('span', {}, 'Type'), h('span', {}, L('Mode', 'mode')), h('span', {}, L('Scope', 'portée'))),
        ...(M.exclusions.length ? M.exclusions.map((x, i) => h('div', { class: 's1-row' + (isDanger(x) ? ' danger' : '') },
          h('span', { class: 'mono' }, x.value, x.desc ? h('small', {}, ` — ${x.desc}`) : null), h('span', {}, x.type), h('span', {}, x.mode),
          h('span', { class: 's1-acts' }, scopeLabel(x.scope), btn('🗑', () => { M.exclusions.splice(i, 1); log(`Exclusion supprimée · ${x.value}`); say(`✓ Exclusion « ${x.value} » supprimée.`); S.emit('s1-excl-del', noType(x)); }, 'mini')))) : [h('p', { class: 's1-empty' }, 'Aucune exclusion.')])),
      h('p', { class: 's1-help' }, 'Une exception = un trou dans la protection. La plus petite possible : un hash ou un éditeur précis, sur un seul site.'));
  }
  function exclEdit(pre) {
    const type = sel(['Hash', 'Path', 'Certificate', 'File Type'], pre.type || 'Path');
    const value = h('input', { class: 's1-in mono', value: pre.value || '', placeholder: 'C:\\Program Files\\Appli\\appli.exe' });
    const mode = sel(['Suppress Alerts', 'Interoperability', 'Interoperability - extended', 'Performance Focus'], 'Suppress Alerts');
    const scope = sel(scopes().map((k) => [k, scopeLabel(k)]), pre.scope || 'Account');
    const desc = h('input', { class: 's1-in', placeholder: 'Pourquoi ? (éditeur, ticket, date de revue)' });
    const hint = h('p', { class: 's1-help' });
    const upd = () => { mode.disabled = type.value !== 'Path'; if (type.value !== 'Path') mode.value = 'Suppress Alerts'; hint.textContent = type.value === 'Hash' ? 'Le hash (SHA1) = l’empreinte d’UN fichier précis. Le plus sûr.' : type.value === 'Certificate' ? 'Tous les programmes signés par cet éditeur (ex. « Logiciel Compta SAS »).' : type.value === 'Path' ? 'Un chemin : un fichier ou un dossier. Interoperability = l’agent arrête de s’injecter dans le programme (contre la lenteur).' : 'Une extension (.xyz).'; };
    type.onchange = () => { if (type.value === 'Certificate' && pre.signer) value.value = pre.signer; else if (type.value === 'Path' && pre.path) value.value = pre.path; else if (type.value === 'Hash' && pre.value) value.value = pre.value; upd(); };
    upd();
    const err = h('p', { class: 's1-err' });
    const save = () => {
      const x = { type: type.value, value: value.value.trim(), mode: mode.value, scope: scope.value, desc: desc.value.trim() };
      const problem = !x.value ? 'Value is required.' : x.type === 'Hash' && !/^[0-9a-f]{40}$/i.test(x.value) ? 'SHA1 must be 40 hexadecimal characters. (Copie le hash exact depuis l’alerte.)' : x.type === 'Path' && !/^([a-z]:|\*)\\/i.test(x.value) && !/^\w[\w.-]*\.\w+$/.test(x.value) ? 'Path is invalid (ex. C:\\Program Files\\Appli\\ ou appli.exe).' : null;
      if (problem) { err.textContent = problem; S.emit('s1-excl-add', { ok: false, why: problem }); return; }
      M.exclusions.push(x); exclForm = null; log(`Exclusion ajoutée · ${x.type} ${x.value} (${scopeLabel(x.scope)})`);
      const al = pre.from ? M.alerts.find((a) => a.id === pre.from) : null;
      say(isDanger(x) ? '⚠ Exclusion très large ajoutée : c’est une porte ouverte pour les virus !' : '✓ Exclusion ajoutée.');
      S.emit('s1-excl-add', { ok: true, ...noType(x), danger: isDanger(x), alert: al?.id });
    };
    return h('div', { class: 's1-form' },
      h('div', { class: 's1-bar' }, h('b', {}, L('New Exclusion', 'nouvelle exception')), pre.from ? h('small', { class: 's1-help' }, 'depuis l’alerte (Mark as Safe)') : null),
      field(L('Type', 'type'), type), hint, field(L('Value', 'valeur'), value), field(L('Mode', 'mode (chemins seulement)'), mode, 'Suppress Alerts : plus d’alerte mais l’agent surveille toujours. Interoperability : contre la lenteur d’un logiciel métier.'),
      field(L('OS', 'système'), sel(['Windows'], 'Windows')), field(L('Scope', 'portée'), scope, 'Le plus petit possible : le site du client, voire un groupe.'), field(L('Description', 'pourquoi'), desc),
      err, h('div', { class: 's1-acts' }, btn(L('Save', 'enregistrer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { exclForm = null; render(); })));
  }

  // ---------- Blocklist ----------
  function blockPage() {
    if (blockForm) {
      const hash = h('input', { class: 's1-in mono', value: blockForm.hash || '' });
      const name = h('input', { class: 's1-in', value: blockForm.name || '' });
      const scope = sel(scopes().filter((k) => !k.startsWith('Group:')).map((k) => [k, scopeLabel(k)]), `Site:${M.sites[0].name}`);
      const err = h('p', { class: 's1-err' });
      const save = () => {
        const b = { hash: hash.value.trim().toLowerCase(), name: name.value.trim(), scope: scope.value };
        if (!/^[0-9a-f]{40}$/.test(b.hash)) { err.textContent = 'SHA1 must be 40 hexadecimal characters.'; S.emit('s1-block', { ok: false }); return; }
        if (!M.blocklist.some((x) => x.hash === b.hash && x.scope === b.scope)) M.blocklist.push(b);
        blockForm = null; log(`Blocklist · ${b.name || b.hash} (${scopeLabel(b.scope)})`); say(`✓ Ce fichier est bloqué partout dans ${scopeLabel(b.scope)}.`); S.emit('s1-block', { ok: true, ...b });
      };
      return h('div', { class: 's1-form' }, h('div', { class: 's1-bar' }, h('b', {}, L('Add to Blocklist', 'bloquer un fichier'))),
        field('SHA1', hash), field(L('Description', 'nom'), name), field(L('Scope', 'portée'), scope, 'Account = chez tous les clients ; Site = chez un seul.'), field(L('OS', 'système'), sel(['Windows'], 'Windows')),
        err, h('div', { class: 's1-acts' }, btn(L('Save', 'enregistrer'), save, 'primary'), btn(L('Cancel', 'annuler'), () => { blockForm = null; render(); })));
    }
    return h('div', {},
      h('div', { class: 's1-bar' }, h('b', {}, 'Blocklist'), btn(L('Add', 'ajouter'), () => { blockForm = {}; render(); }, 'primary')),
      h('div', { class: 's1-list' }, ...(M.blocklist.length ? M.blocklist.map((b) => h('div', { class: 's1-row' }, h('span', { class: 'mono' }, b.hash), h('span', {}, b.name), h('span', {}, scopeLabel(b.scope)), h('span', {}, 'Windows'))) : [h('p', { class: 's1-empty' }, 'Aucun fichier bloqué.')])));
  }

  // L'adresse directe : …/#/alerts, #/endpoints, #/policy…
  function route(p) { const id = String(p || '').replace(/^#?\/?/, '').split('/')[0]; if (PAGES[id]) go(id, 'url'); }
  render();
  return { el: root, M, route, go, rerender: render };
}
