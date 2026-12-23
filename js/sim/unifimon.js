// Les pages « supervision » de l'application UniFi Network : Alarm Manager (déclencheur + portée + action),
// journal système (System Log) avec filtres, SNMP et envoi des journaux (Syslog). Branchées dans unifi.js quand
// le modèle contient model.mon. Tout est inventé.
import { h } from '../ui.js';

/*
model.mon = {
  alarms: [{ trigger, scope, action, target, on }], log: [{ t: '22/12 08:14', cat, sev, src, msg }],
  snmp: { on, ver, community, v3: { user, auth, priv } }, syslog: { on, host, port }, isp: { up, lat: [ms…], labels, down: '…' }
}
Évènements : uf-alarm-new, uf-alarm-save {ok, trigger, scope, action, target}, uf-alarm-toggle, uf-alarm-del, uf-log-filter {cat, sev, q}, uf-log-open {msg, src}, uf-snmp-save, uf-syslog-save {ok, on, host, port}
*/
export const TRIG = [['Internet Disconnected', 'Internet coupé'], ['Device Disconnected', 'appareil UniFi hors ligne'], ['High Latency', 'Internet lent'], ['PoE Budget Exceeded', 'plus assez de courant'], ['STP Port Blocked', 'boucle réseau détectée'], ['Threat Detected', 'menace détectée'], ['Client Connected', 'un appareil se connecte']];
export const ACT = [['Notify', 'notification dans la console'], ['Email', 'e-mail'], ['Webhook', 'message vers Teams ou un autre outil']];
const CATS = [['all', 'All', 'tout'], ['Internet', 'Internet', ''], ['Devices', 'UniFi Devices', 'appareils UniFi'], ['Clients', 'Client Devices', 'clients'], ['Security', 'Security', 'sécurité'], ['Admin', 'Admin Activity', 'qui a changé quoi']];

export function monPages({ S, model, L, btn, field, render, chart }) {
  let edit = null, f = { cat: 'all', sev: '', q: '' }, open = null;
  const M = () => model.mon;
  const sel = (list, cur) => h('select', { class: 'uf-in' }, list.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, '']; return h('option', { value: v, selected: v === cur }, t ? `${v} (${t})` : v); }));
  function alarms() {
    const list = M().alarms;
    if (edit !== null) {
      const a = edit === 'new' ? { trigger: 'Internet Disconnected', scope: 'All', action: 'Notify', target: '', on: true } : list[edit];
      const trigger = sel(TRIG, a.trigger), scope = sel(['All', ...model.devices.map((d) => d.name)], a.scope), action = sel(ACT, a.action), target = h('input', { class: 'uf-in', value: a.target || '', placeholder: 'adresse@entreprise.fr ou https://…', autocomplete: 'off' });
      const tf = field(L('Target', 'où envoyer : adresse e-mail ou adresse du webhook'), target), err = h('p', { class: 'uf-err' });
      const draw = () => { tf.hidden = action.value === 'Notify'; }; action.onchange = draw; draw();
      return h('div', { class: 'uf-form uf-almform' }, h('div', { class: 'uf-bar' }, h('b', {}, L(edit === 'new' ? 'Create Alarm' : 'Edit Alarm', 'alarme'))), field(L('Trigger', 'déclencheur : ce qui arrive'), trigger), field(L('Scope', 'portée : sur quoi'), scope), field(L('Action', 'ce que fait la console'), action), tf, err,
        h('div', { class: 'uf-actions' }, btn(L('Save', 'enregistrer'), () => {
          const n = { trigger: trigger.value, scope: scope.value, action: action.value, target: action.value === 'Notify' ? '' : target.value.trim(), on: a.on };
          const p = n.action === 'Email' && !/^[^\s@]+@[^\s@]+\.[a-z]+$/i.test(n.target) ? 'Enter a valid email address. (Adresse e-mail invalide.)' : n.action === 'Webhook' && !/^https:\/\/\S+\.\S+/i.test(n.target) ? 'Webhook URL must start with https:// (Le webhook commence par https://)' : null;
          if (p) { err.textContent = p; return S.emit('uf-alarm-save', { ok: false }); }
          const isNew = edit === 'new'; if (isNew) list.push(n); else Object.assign(a, n);
          edit = null; render(); S.emit('uf-alarm-save', { ok: true, isNew, ...n });
        }, 'primary'), btn(L('Cancel', 'annuler'), () => { edit = null; render(); }), edit === 'new' ? null : btn(L('Delete', 'supprimer'), () => { list.splice(edit, 1); edit = null; render(); S.emit('uf-alarm-del', { trigger: a.trigger }); })));
    }
    return h('div', {}, h('div', { class: 'uf-bar' }, h('b', {}, L('Alarms', 'alarmes : un déclencheur + une portée + une action')), btn(L('Create Alarm', 'créer une alarme'), () => { edit = 'new'; render(); S.emit('uf-alarm-new', {}); }, 'primary')),
      h('div', { class: 'uf-list' }, h('div', { class: 'uf-row head' }, h('span', {}, L('Trigger', 'déclencheur')), h('span', {}, L('Scope', 'portée')), h('span', {}, L('Action', 'action')), h('span', {}, '')),
        list.map((a, i) => h('div', { class: 'uf-row uf-alm' }, h('button', { class: 'uf-lk', type: 'button', onclick: () => { edit = i; render(); S.emit('uf-alarm-open', { trigger: a.trigger }); } }, h('b', {}, a.trigger)), h('span', {}, a.scope), h('span', {}, a.action, a.target ? h('small', {}, ` ${a.target}`) : null), h('button', { class: 'uf-btn uf-sw', type: 'button', onclick: () => { a.on = !a.on; render(); S.emit('uf-alarm-toggle', { trigger: a.trigger, on: a.on }); } }, a.on ? '● On' : '○ Off')))));
  }
  function log() {
    const q = h('input', { class: 'uf-in', value: f.q, placeholder: 'Search… (chercher)', 'aria-label': 'Search' });
    const rows = M().log.filter((x) => (f.cat === 'all' || x.cat === f.cat) && (!f.sev || x.sev === f.sev) && (!f.q || `${x.src} ${x.msg}`.toLowerCase().includes(f.q.toLowerCase())));
    const send = () => { open = null; render(); S.emit('uf-log-filter', { ...f, n: rows.length }); };
    const sv = h('select', { class: 'uf-in', 'aria-label': 'Severity', onchange: (e) => { f.sev = e.target.value; send(); } }, [['', 'All severities (toutes)'], ['High', 'High (grave)'], ['Medium', 'Medium (moyen)'], ['Low', 'Low (info)']].map(([v, t]) => h('option', { value: v, selected: f.sev === v }, t)));
    return h('div', { class: 'uf-log' }, h('div', { class: 'uf-bar' }, h('b', {}, L('System Log', 'journal : tout ce qui s’est passé, avec l’heure'))),
      h('div', { class: 'uf-tabs' }, CATS.map(([id, en, t]) => h('button', { type: 'button', class: f.cat === id ? 'on' : '', onclick: () => { f.cat = id; send(); } }, L(en, t)))),
      h('form', { class: 'uf-inline', onsubmit: (e) => { e.preventDefault(); f.q = q.value.trim(); send(); } }, sv, q, h('button', { class: 'uf-btn', type: 'submit' }, '🔍')),
      h('div', { class: 'uf-list' }, rows.length ? rows.map((x) => h('button', { class: 'uf-row uf-lg' + (open === x ? ' sel' : ''), type: 'button', onclick: () => { open = x; render(); S.emit('uf-log-open', { src: x.src, msg: x.msg, t: x.t }); } }, h('span', { class: 'mono' }, x.t), h('span', { class: { High: 'bad', Medium: 'warn' }[x.sev] || '' }, x.sev), h('span', {}, h('b', {}, x.src), ' ', x.msg, open === x && x.more ? h('small', { class: 'uf-more' }, x.more) : null))) : h('p', { class: 'uf-empty' }, 'No events. (Aucun évènement avec ce filtre.)')));
  }
  function control() {
    const s = M().snmp, y = M().syslog;
    const chk = (on) => h('input', { type: 'checkbox', checked: on }), inp = (v) => h('input', { class: 'uf-in', value: v || '', autocomplete: 'off' });
    const on = chk(s.on), ver = sel([['v2c'], ['v3']], s.ver), com = inp(s.community), user = inp(s.v3?.user), auth = inp(s.v3?.auth), priv = inp(s.v3?.priv), err = h('p', { class: 'uf-err' });
    const wc = field(L('Community String', 'le mot de passe SNMP v2c'), com), w3 = [field(L('Username', 'utilisateur'), user), field(L('Authentication Key', 'clé d’authentification, 8 caractères minimum'), auth), field(L('Privacy Key', 'clé de chiffrement, 8 caractères minimum'), priv)];
    const draw = () => { wc.hidden = ver.value !== 'v2c'; w3.forEach((x) => { x.hidden = ver.value !== 'v3'; }); }; ver.onchange = draw; draw();
    const yon = chk(y.on), host = inp(y.host), port = inp(y.port || 514), yerr = h('p', { class: 'uf-err' });
    return h('div', {}, h('div', { class: 'uf-form uf-snmp' }, h('b', {}, L('SNMP Monitoring', 'laisser un outil lire l’état du matériel')), h('label', { class: 'uf-field uf-check' }, on, ' ', L('Enable SNMP', 'activer')), field('Version', ver), wc, ...w3, err,
      h('div', { class: 'uf-actions' }, btn(L('Apply SNMP', 'appliquer'), () => {
        const n = { on: on.checked, ver: ver.value, community: com.value.trim(), v3: { user: user.value.trim(), auth: auth.value, priv: priv.value } };
        const p = !n.on ? null : n.ver === 'v2c' ? (!n.community ? 'Community is required. (Il faut une communauté.)' : /^(public|private)$/i.test(n.community) ? 'Default community refused. (« public » et « private » sont connues de tous : choisis autre chose.)' : null) : !n.v3.user || n.v3.auth.length < 8 || n.v3.priv.length < 8 ? 'Username and two keys of 8+ characters are required. (Un utilisateur et deux clés d’au moins 8 caractères.)' : null;
        if (p) { err.textContent = p; return S.emit('uf-snmp-save', { ok: false }); }
        Object.assign(s, n); render(); S.emit('uf-snmp-save', { ok: true, ...n });
      }, 'primary'))),
    h('div', { class: 'uf-form uf-sys' }, h('b', {}, L('Activity Logging (Syslog)', 'envoyer une copie des journaux vers un serveur')), h('label', { class: 'uf-field uf-check' }, yon, ' ', L('Send to Syslog server', 'activer l’envoi')), field(L('Server Address', 'adresse IP du serveur de journaux'), host), field(L('Port', '514 par défaut'), port), yerr,
      h('div', { class: 'uf-actions' }, btn(L('Apply Syslog', 'appliquer'), () => {
        const n = { on: yon.checked, host: host.value.trim(), port: +port.value };
        if (n.on && (!/^\d+\.\d+\.\d+\.\d+$/.test(n.host) || !(n.port > 0 && n.port < 65536))) { yerr.textContent = 'Enter a valid address and port. (Adresse IP et port valides.)'; return S.emit('uf-syslog-save', { ok: false }); }
        Object.assign(y, n); render(); S.emit('uf-syslog-save', { ok: true, ...n });
      }, 'primary'))));
  }
  const isp = () => (M().isp ? h('div', { class: 'uf-card uf-isp' }, h('span', {}, L('ISP Latency', 'temps de réponse d’Internet, en ms')), chart(M().isp.lat, { unit: 'ms', labels: M().isp.labels, line: M().isp.line }), h('small', {}, M().isp.down || '')) : null);
  return { alarms, log, control, isp, reset: () => { edit = null; open = null; } };
}
