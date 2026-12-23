// Supervision : le module « Supervision » de la console NinjaOne, branché sur ninjaOne({ ext }) :
// alertes, conditions (seuils), équipements réseau (SNMP), disponibilité, rapports, notifications et astreinte.
// Disposition inspirée des vraies consoles ; toutes les données sont inventées.
import { h } from '../ui.js';

/*
model.mon = {
  alerts:   [{ id, dev, kind, text, sev, since, count, state: 'new'|'ack'|'muted'|'closed', value, series, line, unit, cause, fixed(d) }],
  conds:    [{ name, policy, kind, op, thr, unit, service, dur, sev, channel, ticket, script, on }],
  net:      [{ name, ip, ver, kind, values: [{ oid, label, val, bad }] }],          // équipements déjà supervisés
  lan:      [{ name, ip, kind, ver: 'v2c'|'v3', community, v3: { user, auth, priv }, on, values }],  // ce qui répond vraiment
  uptime:   [{ name, days, downs: [{ from, to, min, why, planned }] }],
  reports:  [{ name, rtype, period, freq, to }], samples: [{ name, lines: [[libellé, valeur, classe]] }],
  channels: ['Tableau de bord', 'E-mail équipe', 'Teams #alertes', 'SMS + appel astreinte'],
  routes:   { crit: { day, night }, high: …, mid: …, low: … }, esc: { after, to }, week: [{ from, who }]
}
device.metrics = [{ label, unit, series: [n…], labels: ['', …], line, max }]
Évènements (préfixe mon-) : page, alert-open, ack, mute, close, to-ticket, cond-open, cond-new, cond-save, cond-toggle, net-new, net-add, net-open,
  net-del, up-open, report-new, report-save, report-open, route-save, week-save.  Jamais de clé « type » dans les données : elle écraserait le nom.
*/
export const SEV = [['crit', 'Critique', 'bad'], ['high', 'Haute', 'warn'], ['mid', 'Moyenne', ''], ['low', 'Basse', 'off']];
export const sevName = (s) => (SEV.find((x) => x[0] === s) || [, s])[1];
export const KINDS = [['disk', 'Espace disque libre (inférieur à)'], ['cpu', 'Processeur (supérieur à)'], ['ram', 'Mémoire utilisée (supérieure à)'], ['service', 'Service Windows arrêté'], ['offline', 'Appareil hors ligne'], ['event', 'Évènement Windows (ID)']];
const KN = Object.fromEntries(KINDS);
export const SCRIPTS = ['— aucune —', 'Redémarrer le service', 'Nettoyage disque (Temp, corbeille, DISM)'];
const STATE = { new: ['● Nouvelle', 'bad'], ack: ['👤 Prise en charge', 'warn'], muted: ['🔕 En sourdine', 'off'], closed: ['✔ Fermée', 'ok'] };
const TABS = [['alerts', 'Alertes'], ['conds', 'Conditions'], ['net', 'Équipements réseau'], ['uptime', 'Disponibilité'], ['reports', 'Rapports'], ['oncall', 'Notifications et astreinte']];

// Une petite courbe, avec la ligne du seuil.
export function chart(series, { line, unit = '%', labels = [], max } = {}) {
  const W = 320, H = 120, L = 30, B = 18, top = max || Math.max(...series, line || 0) * 1.15 || 1;
  const x = (i) => L + (i * (W - L - 6)) / Math.max(1, series.length - 1);
  const y = (n) => H - B - (n / top) * (H - B - 8);
  const step = Math.ceil(series.length / 6);
  const txt = (X, Y, t, a = 'middle', c = '#6b7280') => `<text x="${X}" y="${Y}" font-size="9" fill="${c}" text-anchor="${a}">${t}</text>`;
  return h('div', { class: 'mon-chart', html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe : ${series.join(', ')} ${unit}"><line x1="${L}" y1="${H - B}" x2="${W - 6}" y2="${H - B}" stroke="#cfd6e0"/>${txt(L - 4, 12, Math.round(top), 'end')}${txt(L - 4, H - B, 0, 'end')}${line != null ? `<line x1="${L}" y1="${y(line)}" x2="${W - 6}" y2="${y(line)}" stroke="#c0362c" stroke-dasharray="4 3"/>${txt(W - 6, y(line) - 3, `seuil ${line} ${unit}`, 'end', '#c0362c')}` : ''}<polyline fill="none" stroke="#1f6feb" stroke-width="2" points="${series.map((n, i) => `${x(i)},${y(n)}`).join(' ')}"/>${labels.map((t, i) => (i % step ? '' : txt(x(i), H - 5, t))).join('')}</svg>` });
}
export const upPct = (u) => { const tot = u.days * 1440; const down = u.downs.filter((x) => !x.planned).reduce((a, x) => a + x.min, 0); return Math.round((1 - down / tot) * 10000) / 100; };
const fr = (n) => String(n).replace('.', ',');

export function monitorExt() {
  let tab = 'alerts', sel = null, show = 'open', cond = null, net = null, netNew = false, upSel = null, repNew = false, repSel = null, mute = false;
  const opt = (list, cur) => list.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: v === cur }, t); });
  const select = (list, cur, onchange) => h('select', { class: 'nj-in', onchange: onchange ? (e) => onchange(e.target.value) : null }, opt(list, cur));
  const input = (value, ph = '') => h('input', { class: 'nj-in', value: value ?? '', placeholder: ph, autocomplete: 'off' });
  const link = (t, fn) => h('button', { class: 'nj-link', type: 'button', onclick: fn }, t);
  const row = (cells, fn, cls = '') => h('button', { class: 'nj-tr ' + cls, type: 'button', onclick: fn }, cells);
  const sevTag = (s) => h('span', { class: 'mon-sev ' + s }, sevName(s));
  // Une alerte se ferme toute seule quand sa cause a disparu.
  const refresh = (A) => A.model.mon.alerts.forEach((a) => { if (a.state !== 'closed' && a.fixed?.(A.devOf(a.dev))) { a.state = 'closed'; a.auto = true; } });

  // ---------- Alertes ----------
  function alerts(A) {
    const M = A.model.mon, { S, btn, table, field } = A;
    refresh(A);
    const a = M.alerts.find((x) => x.id === sel);
    if (a) {
      const d = A.devOf(a.dev);
      const dur = select([['60', '1 heure'], ['240', '4 heures'], ['1440', '1 jour'], ['10080', '7 jours']], '60');
      const why = input('', 'ex. Copie prévue, fin vers 15 h');
      const err = h('p', { class: 'nj-err' });
      return h('div', { class: 'mon-detail' }, link('‹ Alertes', () => { sel = null; mute = false; A.render(); }),
        h('h3', { class: 'nj-h3' }, a.text), h('dl', { class: 'nj-dl' }, [['Appareil', d ? link(d.name, () => A.openDev(d.id, 'alert')) : a.devName], ['Gravité', sevTag(a.sev)], ['Depuis', a.since], ['Valeur mesurée', a.value || '—'], ['Déclenchements (24 h)', String(a.count || 1)], ['État', h('span', { class: STATE[a.state][1] }, STATE[a.state][0], a.auto ? ' (la cause a disparu)' : '', a.by ? ` par ${a.by}` : '')]].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        a.series ? chart(a.series, { line: a.line, unit: a.unit, labels: a.labels, max: a.max }) : null,
        a.cause ? h('p', { class: 'nj-help' }, `Détail : ${a.cause}`) : null,
        h('div', { class: 'nj-row' },
          a.acked ? null : btn('👤 Prendre en charge', () => { a.acked = true; if (!a.auto) a.state = 'ack'; a.by = A.model.me; A.say('Alerte prise en charge : l’équipe voit que tu t’en occupes.'); S.emit('mon-ack', { id: a.id, akind: a.kind, dev: d?.name }); }, 'primary'),
          btn('🎫 Créer un ticket', () => { const id = Math.max(1000, ...A.model.tickets.map((t) => t.id)) + 1; A.model.tickets.unshift({ id, subject: `${d?.name || a.devName} - ${a.text}`, org: 'ent', location: d?.location || 'Siège', requester: '', device: d?.id || '', type: 'PROBLEM', priority: { crit: 'Critique', high: 'Haute', mid: 'Moyenne', low: 'Basse' }[a.sev], status: 'Nouveau', desc: a.text, notes: [], assignee: A.model.me }); a.ticket = id; A.say(`Ticket #${id} créé depuis l’alerte ✓ (menu Gestion des tickets).`); S.emit('mon-to-ticket', { id: a.id, akind: a.kind, dev: d?.name, tk: id }); }),
          a.auto ? null : btn('🔕 Mettre en sourdine', () => { mute = !mute; A.render(); }),
          a.state === 'closed' ? null : btn('✔ Fermer l’alerte', () => { a.state = 'closed'; a.by = A.model.me; A.say('Alerte fermée. Si la cause est toujours là, elle reviendra.'); S.emit('mon-close', { id: a.id, akind: a.kind, dev: d?.name }); })),
        mute && !a.auto ? h('div', { class: 'bk-form mon-mute' }, field('Durée de la sourdine', dur), field('Raison (obligatoire)', why, 'Tes collègues doivent comprendre pourquoi l’alerte se tait.'), err, h('div', { class: 'nj-row' }, btn('Couper cette alerte', () => {
          if (why.value.trim().length < 4) { err.textContent = 'Écris la raison : une alerte coupée sans explication est un piège pour les collègues.'; return; }
          a.state = 'muted'; a.by = A.model.me; mute = false; A.say(`Alerte en sourdine (${dur.options[dur.selectedIndex].text}). Elle reviendra ensuite toute seule.`); S.emit('mon-mute', { id: a.id, akind: a.kind, dev: d?.name, min: +dur.value, why: why.value.trim() });
        }, 'primary'))) : null);
    }
    const list = M.alerts.filter((x) => (show === 'open' ? x.state !== 'closed' : show === 'all' ? true : x.sev === show && x.state !== 'closed'));
    return h('div', {}, h('div', { class: 'nj-filters' }, select([['open', 'Alertes ouvertes'], ...SEV.map(([k, t]) => [k, `Gravité : ${t}`]), ['all', 'Toutes (fermées comprises)']], show, (x) => { show = x; A.render(); S.emit('mon-filter', { show: x }); })),
      table(['Appareil', 'Alerte', 'Gravité', 'Depuis', 'État'], list.map((x) => row([h('b', {}, A.devOf(x.dev)?.name || x.devName), h('span', {}, x.text), sevTag(x.sev), h('span', {}, x.since), h('span', { class: STATE[x.state][1] }, STATE[x.state][0])], () => { sel = x.id; mute = false; A.render(); S.emit('mon-alert-open', { id: x.id, akind: x.kind, dev: A.devOf(x.dev)?.name || x.devName }); }, 'mon-al')), 'mon5'));
  }

  // ---------- Conditions ----------
  const condText = (c) => ({ disk: `moins de ${c.thr} ${c.unit}`, cpu: `plus de ${c.thr} %`, ram: `plus de ${c.thr} %`, service: `« ${c.service} » arrêté`, offline: 'ne répond plus', event: `ID ${c.thr}` })[c.kind] + (c.dur ? ` pendant ${c.dur} min` : '');
  function condForm(A) {
    const M = A.model.mon, { S, btn, field } = A, c0 = cond === 'new' ? null : M.conds[cond];
    const c = c0 || { name: '', policy: 'Postes - Standard', kind: 'disk', thr: '', unit: '%', service: '', dur: 0, sev: 'mid', channel: M.channels[0], ticket: false, script: SCRIPTS[0], on: true };
    const f = { name: input(c.name, 'ex. Disque presque plein'), policy: select(A.model.policies.map((p) => p.name).filter((n) => /Standard/.test(n)), c.policy), thr: input(c.thr, 'un nombre'), unit: select(['%', 'Go'], c.unit), service: input(c.service, 'ex. Spooler'), dur: input(c.dur, '0'), sev: select(SEV.map(([k, t]) => [k, t]), c.sev), channel: select(M.channels, c.channel), ticket: h('input', { type: 'checkbox', checked: c.ticket }), script: select(SCRIPTS, c.script) };
    const err = h('p', { class: 'nj-err' });
    const wrap = { thr: field('Seuil', f.thr, 'La valeur à partir de laquelle on veut être prévenu.'), unit: field('Unité', f.unit), service: field('Nom du service', f.service, 'Le nom court du service (ex. Spooler), pas le nom affiché.') };
    const kind = select(KINDS, c.kind, () => draw());
    const draw = () => { const k = kind.value; wrap.thr.hidden = k === 'service' || k === 'offline'; wrap.unit.hidden = k !== 'disk'; wrap.service.hidden = k !== 'service'; };
    draw();
    return h('div', { class: 'bk-form mon-cond' }, link('‹ Conditions', () => { cond = null; A.render(); }), h('b', {}, c0 ? `Condition · ${c.name}` : 'Nouvelle condition'),
      field('Nom', f.name), field('Stratégie (sur quels appareils)', f.policy), field('Ce qu’on surveille', kind), wrap.thr, wrap.unit, wrap.service,
      field('Pendant (minutes)', f.dur, '0 = tout de suite. Une durée évite d’être prévenu pour un simple pic.'), field('Gravité', f.sev), field('Prévenir par', f.channel), field('Automatisation à lancer', f.script),
      h('label', { class: 'bk-chk mon-tk' }, f.ticket, ' Créer un ticket automatiquement'), err,
      h('div', { class: 'nj-row' }, btn('Enregistrer', () => {
        const k = kind.value, n = { name: f.name.value.trim(), policy: f.policy.value, kind: k, thr: +f.thr.value.replace(',', '.'), unit: k === 'disk' ? f.unit.value : '%', service: f.service.value.trim(), dur: +f.dur.value || 0, sev: f.sev.value, channel: f.channel.value, ticket: f.ticket.checked, script: f.script.value, on: c.on };
        const p = !n.name ? 'Donne un nom clair à la condition.' : !['service', 'offline'].includes(k) && !(n.thr > 0) ? 'Le seuil doit être un nombre.' : k === 'service' && !n.service ? 'Écris le nom du service.' : n.unit === '%' && k !== 'event' && n.thr > 100 ? 'Un pourcentage ne dépasse pas 100.' : null;
        if (p) { err.textContent = p; return S.emit('mon-cond-save', { ok: false }); }
        if (c0) Object.assign(c0, n); else M.conds.push(n);
        cond = null; A.say(`Condition « ${n.name} » enregistrée ✓ Elle part sur tous les appareils de « ${n.policy} ».`);
        const { kind: ckind, ...rest } = n; S.emit('mon-cond-save', { ok: true, isNew: !c0, ckind, ...rest });
      }, 'primary'), btn('Annuler', () => { cond = null; A.render(); })));
  }
  function conds(A) {
    if (cond !== null) return condForm(A);
    const M = A.model.mon;
    return h('div', {}, h('div', { class: 'nj-bar' }, h('p', { class: 'nj-help' }, 'Une condition = ce qu’on surveille + un seuil + une durée + qui on prévient.'), A.btn('＋ Nouvelle condition', () => { cond = 'new'; A.render(); A.S.emit('mon-cond-new', {}); }, 'primary')),
      A.table(['Condition', 'Se déclenche si', 'Stratégie', 'Gravité', 'Prévenir par'], M.conds.map((c, i) => row([h('b', {}, c.name), h('span', {}, condText(c)), h('span', {}, c.policy), sevTag(c.sev), h('span', {}, c.channel)], () => { cond = i; A.render(); A.S.emit('mon-cond-open', { name: c.name }); }, 'mon-cd')), 'mon5'));
  }

  // ---------- Équipements réseau (SNMP) ----------
  function netPage(A) {
    const M = A.model.mon, { S, btn, field } = A;
    if (netNew) {
      const f = { ip: input('', '192.168.10.…'), ver: null, com: input('', 'le mot de passe SNMP v2c'), user: input('', 'utilisateur SNMP'), auth: h('input', { class: 'nj-in', type: 'text', autocomplete: 'off' }), priv: h('input', { class: 'nj-in', type: 'text', autocomplete: 'off' }) };
      const err = h('p', { class: 'nj-err' });
      const w2 = field('Communauté', f.com, 'Lecture seule. « public » est la valeur d’usine : tout le monde la connaît.');
      const w3 = [field('Utilisateur', f.user), field('Clé d’authentification (SHA)', f.auth), field('Clé de chiffrement (AES)', f.priv)];
      f.ver = select([['v2c', 'SNMP v2c'], ['v3', 'SNMP v3 (chiffré)']], 'v2c', () => draw());
      const draw = () => { w2.hidden = f.ver.value !== 'v2c'; w3.forEach((x) => { x.hidden = f.ver.value !== 'v3'; }); };
      draw();
      const bad = (why, t) => { err.textContent = t; S.emit('mon-net-add', { ok: false, why, ip: f.ip.value.trim() }); };
      return h('div', { class: 'bk-form mon-net' }, link('‹ Équipements réseau', () => { netNew = false; A.render(); }), h('b', {}, 'Ajouter un équipement (SNMP)'), field('Adresse IP', f.ip), field('Version SNMP', f.ver), w2, ...w3, err,
        h('div', { class: 'nj-row' }, btn('Tester et ajouter', () => {
          const ip = f.ip.value.trim(), ver = f.ver.value, L = M.lan.find((x) => x.ip === ip);
          if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return bad('ip', 'Écris une adresse IP complète.');
          if (M.net.some((x) => x.ip === ip)) return bad('dup', 'Cet équipement est déjà supervisé.');
          const snmp = typeof L?.snmp === 'function' ? L.snmp() : L; // les réglages réels de l'appareil
          if (!L || !snmp || snmp.on === false) return bad('timeout', `Pas de réponse de ${ip} (délai dépassé). Vérifie l’IP, que SNMP est activé sur l’appareil, et le port UDP 161.`);
          if (snmp.ver !== ver) return bad('version', `${ip} ne répond pas en SNMP ${ver}. Vérifie la version réglée sur l’appareil.`);
          if (ver === 'v2c' ? f.com.value !== snmp.community : f.user.value.trim() !== snmp.v3.user || f.auth.value !== snmp.v3.auth || f.priv.value !== snmp.v3.priv) return bad('secret', ver === 'v2c' ? 'Pas de réponse : la communauté n’est pas la bonne (majuscules et tirets comptent).' : 'Refusé : utilisateur ou clé incorrects.');
          const n = { name: L.name, ip, ver, kind: L.kind, values: L.values }; M.net.push(n); netNew = false; net = ip;
          A.say(`${L.name} répond en SNMP ${ver} ✓ Il est maintenant supervisé.`); S.emit('mon-net-add', { ok: true, ip, name: L.name, ver });
        }, 'primary')));
    }
    const n = M.net.find((x) => x.ip === net);
    if (n) return h('div', {}, link('‹ Équipements réseau', () => { net = null; A.render(); }), h('h3', { class: 'nj-h3' }, n.name), h('p', { class: 'nj-help' }, `${n.kind} · ${n.ip} · SNMP ${n.ver}`),
      A.table(['Capteur', 'OID', 'Valeur'], n.values.map((x) => h('div', { class: 'nj-tr' }, h('b', {}, x.label), h('span', { class: 'mono' }, x.oid), h('span', { class: x.bad ? 'bad' : '' }, x.val)))),
      btn('Retirer cet équipement', () => { M.net.splice(M.net.indexOf(n), 1); net = null; A.say(`${n.name} n’est plus supervisé.`); S.emit('mon-net-del', { ip: n.ip, name: n.name }); }));
    return h('div', {}, h('div', { class: 'nj-bar' }, h('p', { class: 'nj-help' }, 'Sans agent : imprimantes, switchs, onduleurs, NAS… On les interroge en SNMP.'), btn('＋ Ajouter un équipement', () => { netNew = true; A.render(); S.emit('mon-net-new', {}); }, 'primary')),
      A.table(['Équipement', 'Adresse IP', 'Type', 'SNMP', 'État'], M.net.map((x) => row([h('b', {}, x.name), h('span', { class: 'mono' }, x.ip), h('span', {}, x.kind), h('span', {}, x.ver), h('span', { class: x.values.some((y) => y.bad) ? 'warn' : 'ok' }, x.values.some((y) => y.bad) ? '⚠ À regarder' : '● OK')], () => { net = x.ip; A.render(); S.emit('mon-net-open', { ip: x.ip, name: x.name }); }, 'mon-nt')), 'mon5'));
  }

  // ---------- Disponibilité ----------
  function uptime(A) {
    const M = A.model.mon, u = M.uptime.find((x) => x.name === upSel);
    if (u) return h('div', {}, link('‹ Disponibilité', () => { upSel = null; A.render(); }), h('h3', { class: 'nj-h3' }, `${u.name} · ${u.days} derniers jours`),
      A.table(['Début', 'Fin', 'Durée', 'Raison'], u.downs.map((x) => h('div', { class: 'nj-tr' }, h('span', {}, x.from), h('span', {}, x.to), h('b', {}, `${x.min} min`), h('span', { class: x.planned ? 'off' : '' }, x.why, x.planned ? ' (prévu : non compté)' : '')))));
    return h('div', {}, h('p', { class: 'nj-help' }, `Disponibilité = temps en marche ÷ temps total. Les coupures prévues (maintenance) ne comptent pas.`),
      A.table(['Appareil', 'Période', 'Disponibilité', 'Coupures'], M.uptime.map((x) => row([h('b', {}, x.name), h('span', {}, `${x.days} jours`), h('span', { class: upPct(x) >= 99.9 ? 'ok' : upPct(x) >= 99 ? 'warn' : 'bad' }, M.hidePct ? 'à calculer' : `${fr(upPct(x))} %`), h('span', {}, String(x.downs.length))], () => { upSel = x.name; A.render(); A.S.emit('mon-up-open', { name: x.name }); }, 'mon-up'))));
  }

  // ---------- Rapports ----------
  const RT = ['Santé du parc', 'Disponibilité', 'Alertes du mois', 'Espace disque (tendance)', 'Correctifs'];
  function reports(A) {
    const M = A.model.mon, { S, btn, field } = A;
    if (repNew) {
      const f = { name: input('', 'ex. Rapport mensuel - Entreprise'), rtype: select(RT, RT[0]), period: select(['7 derniers jours', 'Mois précédent', 'Trimestre précédent'], '7 derniers jours'), freq: select(['Une seule fois', 'Tous les lundis à 08:00', 'Le 1er du mois à 08:00'], 'Une seule fois'), to: input('', 'adresse@entreprise.fr') };
      const err = h('p', { class: 'nj-err' });
      return h('div', { class: 'bk-form mon-rep' }, link('‹ Rapports', () => { repNew = false; A.render(); }), h('b', {}, 'Nouveau rapport'), field('Nom', f.name), field('Contenu', f.rtype), field('Période', f.period), field('Envoi', f.freq), field('Destinataire', f.to), err,
        h('div', { class: 'nj-row' }, btn('Enregistrer', () => {
          const r = { name: f.name.value.trim(), rtype: f.rtype.value, period: f.period.value, freq: f.freq.value, to: f.to.value.trim().toLowerCase() };
          const p = !r.name ? 'Donne un nom au rapport.' : !/^[^\s@]+@[^\s@]+\.[a-z]+$/.test(r.to) ? 'L’adresse du destinataire n’est pas valide.' : null;
          if (p) { err.textContent = p; return S.emit('mon-report-save', { ok: false }); }
          M.reports.push(r); repNew = false; A.say(`Rapport « ${r.name} » enregistré ✓`); S.emit('mon-report-save', { ok: true, ...r });
        }, 'primary')));
    }
    const s = M.samples.find((x) => x.name === repSel);
    if (s) return h('div', {}, link('‹ Rapports', () => { repSel = null; A.render(); }), h('h3', { class: 'nj-h3' }, s.name), s.series ? chart(s.series.data, s.series) : null, A.table(['Indicateur', 'Valeur'], s.lines.map(([a, b, c]) => h('div', { class: 'nj-tr' }, h('b', {}, a), h('span', { class: c || '' }, b)))));
    return h('div', {}, h('div', { class: 'nj-bar' }, h('b', {}, 'Rapports'), btn('＋ Nouveau rapport', () => { repNew = true; A.render(); S.emit('mon-report-new', {}); }, 'primary')),
      M.samples.length ? A.table(['Rapports reçus'], M.samples.map((x) => row([h('b', {}, `📄 ${x.name}`)], () => { repSel = x.name; A.render(); S.emit('mon-report-open', { name: x.name }); }, 'mon-rp'))) : null,
      h('h3', { class: 'nj-h3' }, 'Envois programmés'), A.table(['Nom', 'Contenu', 'Période', 'Envoi', 'Destinataire'], M.reports.map((r) => h('div', { class: 'nj-tr' }, h('b', {}, r.name), h('span', {}, r.rtype), h('span', {}, r.period), h('span', {}, r.freq), h('span', {}, r.to))), 'mon5'));
  }

  // ---------- Notifications et astreinte ----------
  function oncall(A) {
    const M = A.model.mon, { S, btn, field } = A;
    const r = SEV.map(([k, t]) => [k, t, select(M.channels, M.routes[k].day), select(M.channels, M.routes[k].night)]);
    const after = select([['5', '5 min'], ['15', '15 min'], ['30', '30 min'], ['60', '60 min']], String(M.esc.after)), to = select(M.team, M.esc.to);
    const w = M.week.map((x) => [x, select(M.team, x.who)]);
    return h('div', { class: 'mon-oc' }, h('h3', { class: 'nj-h3' }, 'Qui est prévenu, et comment ?'),
      h('div', { class: 'nj-table mon3' }, h('div', { class: 'nj-tr head' }, h('span', {}, 'Gravité'), h('span', {}, 'Jour (8 h – 18 h)'), h('span', {}, 'Nuit et week-end')), r.map(([k, , d, n]) => h('div', { class: 'nj-tr mon-rt', 'data-k': k }, sevTag(k), d, n))),
      h('div', { class: 'nj-grid2' }, field('Sans réponse après', after), field('Escalader vers', to)),
      h('div', { class: 'nj-row' }, btn('Enregistrer les notifications', () => { r.forEach(([k, , d, n]) => { M.routes[k] = { day: d.value, night: n.value }; }); M.esc = { after: +after.value, to: to.value }; A.say('Notifications enregistrées ✓'); S.emit('mon-route-save', { routes: JSON.parse(JSON.stringify(M.routes)), esc: { ...M.esc } }); }, 'primary')),
      h('h3', { class: 'nj-h3' }, 'Planning d’astreinte'), h('div', { class: 'nj-table' }, h('div', { class: 'nj-tr head' }, h('span', {}, 'Semaine'), h('span', {}, 'De garde')), w.map(([x, s]) => h('div', { class: 'nj-tr mon-wk' }, h('b', {}, x.from), s))), M.weekNote ? h('p', { class: 'nj-help' }, M.weekNote) : null,
      h('div', { class: 'nj-row' }, btn('Enregistrer le planning', () => { w.forEach(([x, s]) => { x.who = s.value; }); A.say('Planning enregistré ✓'); S.emit('mon-week-save', { week: M.week.map((x) => ({ ...x })) }); }, 'primary')));
  }

  const BODY = { alerts, conds, net: netPage, uptime, reports, oncall };
  return {
    nav: [['mon', '📈', 'Supervision']],
    pages: { mon: (A) => h('div', {}, h('h2', { class: 'nj-h' }, 'Supervision'), h('div', { class: 'nj-tabs' }, TABS.map(([id, t]) => h('button', { type: 'button', class: tab === id ? 'on' : '', onclick: () => { tab = id; sel = null; cond = null; net = null; netNew = false; upSel = null; repNew = false; repSel = null; mute = false; A.render(); A.S.emit('mon-page', { tab: id }); } }, t))), BODY[tab](A)) },
    dtabs: [['graphs', 'Graphiques']],
    dtab: { graphs: (d) => ((d.metrics || []).length ? h('div', { class: 'mon-graphs' }, d.metrics.map((m) => h('div', { class: 'nj-card' }, h('b', {}, m.label), chart(m.series, m), h('small', {}, `Dernière valeur : ${fr(m.series[m.series.length - 1])} ${m.unit}`)))) : h('p', { class: 'nj-empty' }, 'Pas encore de mesures pour cet appareil.')) },
  };
}
