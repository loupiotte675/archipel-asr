// La messagerie qui n'arrive pas (île Microsoft 365) : le suivi des messages (page du centre Exchange), le portail
// Microsoft Defender (quarantaine, DKIM, stratégie anti-spam sortante, signalements, score de sécurité), la page DNS
// d'un registraire inventé (DomaineFacile) et les commandes PowerShell / cmd qui vont avec. Tout est inventé.
//
// T.mails = [{ id, date, from, to, subject, status: 'ok'|'fail'|'quar'|'spam', code, reason, why, spf, dkim }]
// Évènements : x-trace { from, to, n, via }  x-trace-open { id, status, code }  d-page { page, via }  d-release { id, report, kind }
//   d-delete { id }  d-dkim { domain, on, ok }  d-policy { name, fwd, users }  d-report { id }  d-score { id }
//   dns-edit { rtype, name, value, old }  dns-add { rtype, name, value }  dns-del { rtype, name, value }  dns-q { rtype, name, via }
import { h } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: `en-tr ${cls}`, type: onclick ? 'button' : null, onclick }, cells);
const head = (cls, names) => h('div', { class: `en-tr head ${cls}` }, names.map((x) => h('span', {}, x)));
const field = (label, input) => h('label', { class: 'ms-f' }, h('span', {}, label), input);
const inp = (o = {}) => h('input', { class: 'en-in', autocomplete: 'off', ...o });
export const STATUS = { ok: 'Remis', fail: 'Échec', quar: 'En quarantaine', spam: 'Remis dans Courrier indésirable' };
export const NDR = {
  '5.1.1': 'L’adresse du destinataire n’existe pas (faute de frappe ?).',
  '5.2.2': 'La boîte du destinataire est pleine.',
  '5.7.1': 'Le message est refusé : l’expéditeur n’a pas le droit d’écrire à ce destinataire.',
  '5.7.520': 'Accès refusé : le transfert automatique vers l’extérieur est bloqué par la stratégie anti-spam sortante.',
  '4.4.7': 'Le message a expiré : le serveur du destinataire ne répond pas.',
};

// ---------- Suivi des messages (page « trace » du centre Exchange) ----------
export function traceExtra({ S, T }) {
  let res = null, sel = null, f = '', t = '';
  return ({ draw }) => {
    if (sel) { const m = T.mails.find((x) => x.id === sel);
      return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; draw(); } }, '‹ Résultats'), h('h2', {}, 'Détails du suivi du message'),
        h('dl', { class: 'en-dl' }, [['Date', m.date], ['Expéditeur', m.from], ['Destinataire', m.to], ['Objet', m.subject], ['État', STATUS[m.status]], m.code ? ['Code', m.code] : null, m.code ? ['Explication', NDR[m.code] || '—'] : null, m.why ? ['Raison', m.why] : null, m.spf ? ['SPF', m.spf] : null, m.dkim ? ['DKIM', m.dkim] : null].filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', { class: k === 'État' && m.status !== 'ok' ? 'bad' : '' }, v)]))]; }
    const fi = inp({ value: f, 'aria-label': 'Expéditeur', placeholder: 'adresse de l’expéditeur' }), ti = inp({ value: t, 'aria-label': 'Destinataire', placeholder: 'adresse du destinataire' });
    return [h('h2', {}, 'Suivi des messages'), h('p', { class: 'en-help' }, 'Cherche un message par expéditeur et/ou destinataire (10 derniers jours).'),
      h('form', { class: 'en-bar', onsubmit: (e) => { e.preventDefault(); f = fi.value.trim().toLowerCase(); t = ti.value.trim().toLowerCase(); res = T.mails.filter((m) => (!f || m.from.includes(f)) && (!t || m.to.includes(t))); draw(); S.emit('x-trace', { from: f, to: t, n: res.length, via: 'eac' }); } }, field('Expéditeur', fi), field('Destinataire', ti), h('button', { class: 'en-btn primary', type: 'submit' }, 'Rechercher')),
      res ? h('div', { class: 'en-table' }, head('c4', ['Date', 'Expéditeur → Destinataire', 'Objet', 'État']), res.length ? res.map((m) => row('c4', [h('span', {}, m.date), h('span', {}, `${m.from} → ${m.to}`), h('b', {}, m.subject), h('span', { class: m.status === 'ok' ? 'ok' : 'bad' }, STATUS[m.status])], () => { sel = m.id; draw(); S.emit('x-trace-open', { id: m.id, status: m.status, code: m.code }); })) : h('p', { class: 'en-empty' }, 'Aucun message trouvé.')) : null];
  };
}

// ---------- Microsoft Defender ----------
export const DEF_URL = { quarantine: 'quarantine', dkim: 'authentication', outbound: 'antispam', submissions: 'reportsubmission', score: 'securescore' };
const DEF_PAGES = [['quarantine', '🧪 Quarantaine'], ['dkim', '✍ Authentification e-mail (DKIM)'], ['outbound', '🚦 Stratégies anti-spam'], ['submissions', '📣 Soumissions'], ['score', '🏅 Score de sécurité']];
export function defender({ S, T, pages = DEF_PAGES.map((p) => p[0]), dnsZone = null }) {
  let page = pages[0], sel = null, toast = '', confirm = null, selPol = null;
  const root = h('div', { class: 'en ms-def' });
  const go = (p, via = 'nav') => { page = p; sel = null; toast = ''; confirm = null; selPol = null; draw(); S.emit('m3-page', { site: 'def', page: p, via }); };
  const say = (x) => { toast = x; T.refresh(); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '🛡 Microsoft Defender'), DEF_PAGES.filter(([id]) => pages.includes(id)).map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, body()));
  }
  function body() {
    if (page === 'quarantine') {
      const list = T.mails.filter((m) => m.status === 'quar');
      if (sel) { const m = T.mails.find((x) => x.id === sel); const rep = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Signaler comme faux positif' });
        return [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; confirm = null; draw(); } }, '‹ Quarantaine'), h('h2', {}, m.subject), h('dl', { class: 'en-dl' }, [['Expéditeur', m.from], ['Destinataire', m.to], ['Reçu le', m.date], ['Raison de la quarantaine', m.why], ['Pièce jointe', m.att || 'Aucune']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', { class: k.startsWith('Raison') ? 'bad' : '' }, v)])),
          h('div', { class: 'en-bar' }, b('✔ Libérer', () => { confirm = 'rel'; draw(); }, 'primary'), b('🗑 Supprimer', () => { T.mails = T.mails.filter((x) => x !== m); sel = null; say('Message supprimé de la quarantaine.'); S.emit('d-delete', { id: m.id }); }, 'bad')),
          confirm === 'rel' ? h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, 'Libérer le message'), m.kind === 'malware' ? h('p', { class: 'bad' }, '⚠ Ce message contient un programme malveillant ! Le libérer peut infecter le PC du destinataire.') : null, h('label', { class: 'wcheck' }, rep, ' Signaler le message à Microsoft comme faux positif (pas un spam)'),
            h('div', { class: 'en-bar' }, b('Libérer le message', () => { m.status = 'ok'; sel = null; confirm = null; say(`Message libéré ✓ Il arrive dans la boîte de ${m.to}.`); S.emit('d-release', { id: m.id, report: rep.checked, kind: m.kind }); }, 'primary'), b('Annuler', () => { confirm = null; draw(); }))) : null]; }
      return [h('h2', {}, 'Quarantaine'), h('p', { class: 'en-help' }, 'Les messages retenus par la protection : on vérifie avant de libérer.'), h('div', { class: 'en-table' }, head('c4', ['Reçu', 'Expéditeur', 'Objet', 'Raison']), list.length ? list.map((m) => row('c4', [h('span', {}, m.date), h('span', {}, m.from), h('b', {}, m.subject), h('span', { class: 'bad' }, m.why)], () => { sel = m.id; draw(); S.emit('d-open', { id: m.id }); })) : h('p', { class: 'en-empty' }, 'La quarantaine est vide.'))];
    }
    if (page === 'dkim') {
      T.dkim ||= { on: false };
      return [h('h2', {}, 'Authentification e-mail › DKIM'), h('p', { class: 'en-help' }, 'DKIM signe chaque mail envoyé. Il faut d’abord publier les 2 enregistrements CNAME dans le DNS du domaine, puis activer la signature.'),
        h('div', { class: 'en-table' }, head('c3', ['Domaine', 'Signature DKIM', '']), row('c3', [h('b', {}, T.domain), h('span', { class: T.dkim.on ? 'ok' : 'bad' }, T.dkim.on ? 'Activée' : 'Désactivée'), h('span', {}, b(T.dkim.on ? 'Désactiver' : 'Activer', () => {
          const need = ['selector1._domainkey', 'selector2._domainkey']; const ok = !dnsZone || need.every((n) => dnsZone.records.some((r) => r.type === 'CNAME' && r.name === n && r.value.includes('_domainkey.entreprise.onmicrosoft.com')));
          if (!T.dkim.on && !ok) { say(`⚠ Impossible d’activer : les enregistrements CNAME selector1._domainkey et selector2._domainkey sont introuvables dans le DNS de ${T.domain}. Publie-les d’abord (valeurs : selector1-entreprise-fr._domainkey.entreprise.onmicrosoft.com et selector2-…).`); S.emit('d-dkim', { domain: T.domain, on: false, ok: false }); return; }
          T.dkim.on = !T.dkim.on; say(T.dkim.on ? 'Signature DKIM activée ✓' : 'Signature DKIM désactivée.'); S.emit('d-dkim', { domain: T.domain, on: T.dkim.on, ok: true }); }, T.dkim.on ? '' : 'primary'))]))];
    }
    if (page === 'outbound') {
      T.policies ||= [{ name: 'Stratégie de filtre de courrier indésirable sortant (par défaut)', fwd: 'auto', users: 'Tout le monde', def: true }];
      const FWD = { auto: 'Automatique (contrôlé par le système = bloqué)', on: 'Activé (transfert autorisé)', off: 'Désactivé (transfert bloqué)' };
      if (selPol === 'new') { const n = inp({ 'aria-label': 'Nom de la stratégie' }); const who = h('select', { class: 'en-in', 'aria-label': 'Utilisateurs' }, h('option', { value: '' }, '— choisir une boîte —'), T.users.filter((u) => ['user', 'shared'].includes(u.kind)).map((u) => h('option', { value: u.upn }, u.display))); const fw = h('select', { class: 'en-in', 'aria-label': 'Règles de transfert automatique' }, Object.entries(FWD).map(([k, t]) => h('option', { value: k }, t)));
        return [h('button', { class: 'en-link', type: 'button', onclick: () => { selPol = null; draw(); } }, '‹ Stratégies'), h('h2', {}, 'Créer une stratégie (sortant)'), field('Nom', n), field('Utilisateurs (à qui elle s’applique)', who), field('Règles de transfert automatique', fw),
          b('Créer', () => { if (!n.value.trim() || !who.value) { say('Donne un nom et choisis la boîte concernée.'); return; } const p = { name: n.value.trim(), fwd: fw.value, users: who.value }; T.policies.unshift(p); selPol = null; say(`Stratégie « ${p.name} » créée ✓ (${FWD[p.fwd]} pour ${who.value})`); S.emit('d-policy', { ...p }); }, 'primary')]; }
      return [h('h2', {}, 'Stratégies anti-spam › Sortant'), h('p', { class: 'en-help' }, 'Par défaut, le transfert automatique vers l’extérieur est BLOQUÉ (c’est voulu : un pirate s’en sert pour voler les mails). Pour une exception, on crée une stratégie pour UNE boîte, jamais en changeant celle par défaut.'),
        h('div', { class: 'en-bar' }, b('＋ Créer une stratégie (sortant)', () => { selPol = 'new'; draw(); }, 'primary')),
        h('div', { class: 'en-table' }, head('c3', ['Nom', 'S’applique à', 'Transfert automatique']), T.policies.map((p) => row('c3', [h('b', {}, p.name), h('span', {}, p.users), h('span', {}, FWD[p.fwd])])))];
    }
    if (page === 'submissions') {
      const list = T.mails.filter((m) => m.reported);
      return [h('h2', {}, 'Soumissions › Messages signalés par les utilisateurs'), h('p', { class: 'en-help' }, 'Les messages signalés avec le bouton « Signaler » d’Outlook. Supprimer partout = l’effacer de toutes les boîtes qui l’ont reçu.'),
        h('div', { class: 'en-table' }, head('c4', ['Signalé par', 'Expéditeur', 'Objet', '']), list.length ? list.map((m) => row('c4', [h('span', {}, m.to), h('span', {}, m.from), h('b', {}, m.subject), h('span', {}, m.purged ? '✔ Supprimé partout' : b('Supprimer partout', () => { m.purged = true; say(`« ${m.subject} » supprimé de toutes les boîtes (${m.copies || 1}) ✓`); S.emit('d-purge', { id: m.id }); }, 'bad'))])) : h('p', { class: 'en-empty' }, 'Aucun signalement.'))];
    }
    if (page === 'score') {
      T.score ||= [];
      return [h('h2', {}, 'Score de sécurité'), h('p', {}, `Score actuel : ${T.score.filter((a) => a.done).reduce((n, a) => n + a.pts, 40)} %`), h('div', { class: 'en-table' }, head('c3', ['Action recommandée', 'Points', '']), T.score.map((a) => row('c3', [h('b', {}, a.name), h('span', {}, `+${a.pts}`), h('span', {}, a.done ? '✔ Prévue' : b('Planifier', () => { a.done = true; say(`« ${a.name} » planifiée ✓`); S.emit('d-score', { id: a.id }); }))])))];
    }
    return null;
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, go, route(path) { const p = Object.entries(DEF_URL).find(([, x]) => path.startsWith(x)); go(p && pages.includes(p[0]) ? p[0] : pages[0], 'url'); } };
}

// ---------- La page DNS du registraire (inventé) ----------
export function dnsZone(domain = 'entreprise.fr', extra = []) {
  return { domain, records: [
    { type: 'A', name: '@', value: '203.0.113.20' }, { type: 'A', name: 'www', value: '203.0.113.20' },
    { type: 'MX', name: '@', value: '0 entreprise-fr.mail.protection.outlook.com' },
    { type: 'TXT', name: '@', value: 'v=spf1 include:spf.protection.outlook.com -all' },
    { type: 'CNAME', name: 'autodiscover', value: 'autodiscover.outlook.com' },
    { type: 'TXT', name: '_dmarc', value: 'v=DMARC1; p=none; rua=mailto:dmarc@entreprise.fr' }, ...extra] };
}
export const DNS_URL = { zone: 'zone' };
export function dnsPage({ S, Z, T }) {
  let edit = null, add = false, toast = '';
  const root = h('div', { class: 'en ms-dns' });
  const say = (x) => { toast = x; draw(); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '🌐 DomaineFacile'), h('button', { type: 'button', class: 'on', onclick: () => { edit = null; add = false; toast = ''; draw(); S.emit('m3-page', { site: 'dns', page: 'zone', via: 'nav' }); } }, `📋 Zone DNS · ${Z.domain}`));
    const tbl = h('div', { class: 'en-table' }, head('c4', ['Type', 'Nom', 'Valeur', '']), Z.records.map((r, i) => (edit === i
      ? (() => { const v = inp({ value: r.value, 'aria-label': 'Valeur' }); return row('c4', [h('b', {}, r.type), h('span', {}, r.name), v, h('span', {}, b('Enregistrer', () => { const old = r.value; r.value = v.value.trim(); edit = null; say(`Enregistrement ${r.type} « ${r.name} » modifié ✓ (propagation : quelques minutes à quelques heures)`); S.emit('dns-edit', { rtype: r.type, name: r.name, value: r.value, old }); T?.refresh(); }, 'primary'))]); })()
      : row('c4', [h('b', {}, r.type), h('span', {}, r.name), h('code', { class: 'ms-mono' }, r.value), h('span', {}, b('Modifier', () => { edit = i; add = false; draw(); }), b('🗑', () => { Z.records.splice(i, 1); say(`Enregistrement ${r.type} « ${r.name} » supprimé.`); S.emit('dns-del', { rtype: r.type, name: r.name, value: r.value }); }, 'bad'))]))));
    let form = null;
    if (add) { const t = h('select', { class: 'en-in', 'aria-label': 'Type' }, ['A', 'MX', 'TXT', 'CNAME'].map((x) => h('option', {}, x))); const n = inp({ 'aria-label': 'Nom (sous-domaine)' }); const v = inp({ 'aria-label': 'Valeur (cible)' });
      form = h('div', { class: 'ms-card' }, h('b', {}, 'Ajouter un enregistrement'), field('Type', t), field('Nom (sous-domaine, @ pour le domaine)', n), field('Valeur (cible)', v), b('Ajouter', () => { const r = { type: t.value, name: n.value.trim().toLowerCase().replace(new RegExp(`\\.${Z.domain.replace('.', '\\.')}$`), '') || '@', value: v.value.trim() }; if (!r.value) return; Z.records.push(r); add = false; say(`Enregistrement ${r.type} « ${r.name} » ajouté ✓`); S.emit('dns-add', { rtype: r.type, name: r.name, value: r.value }); T?.refresh(); }, 'primary')); }
    put(root, nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, h('h2', {}, `Zone DNS de ${Z.domain}`), h('p', { class: 'en-help' }, 'Le DNS public du domaine : où arrivent les mails (MX), qui a le droit d’envoyer (SPF), les signatures (DKIM), la consigne (DMARC).'), h('div', { class: 'en-bar' }, b('＋ Ajouter un enregistrement', () => { add = true; edit = null; draw(); }, 'primary')), form, tbl));
  }
  draw();
  return { el: root, refresh: draw, go: () => draw(), route() { draw(); S.emit('m3-page', { site: 'dns', page: 'zone', via: 'url' }); } };
}

// ---------- PowerShell et cmd : suivi des messages et requêtes DNS ----------
export function mailCmds({ S, T, Z }) {
  return async (line, l, io, fromPs) => {
    const dns = l.match(/^resolve-dnsname\s+(?:-name\s+)?(\S+)\s+-type\s+(mx|txt|cname)/) || (l.match(/^nslookup\s+-(?:type|q)=(mx|txt|cname)\s+(\S+)/) ? (() => { const m = l.match(/^nslookup\s+-(?:type|q)=(mx|txt|cname)\s+(\S+)/); return [m[0], m[2], m[1]]; })() : null);
    if (dns && Z) { const name = dns[1].replace(/\.$/, ''); const type = dns[2].toUpperCase(); const sub = name === Z.domain ? '@' : name.endsWith('.' + Z.domain) ? name.slice(0, -(Z.domain.length + 1)) : null;
      await io.wait(300); const recs = sub == null ? [] : Z.records.filter((r) => r.type === type && r.name === sub);
      io.print(recs.length ? `\n${recs.map((r) => (fromPs ? `${name.padEnd(28)}${type.padEnd(7)}${r.value}` : type === 'MX' ? `${name}\tMX preference = ${r.value.split(' ')[0]}, mail exchanger = ${r.value.split(' ')[1]}` : `${name}\ttext = "${r.value}"`)).join('\n')}\n` : `\n*** Aucun enregistrement ${type} pour ${name}\n`);
      S.emit('dns-q', { rtype: type, name, via: fromPs ? 'ps' : 'cmd' }); return true; }
    if (/^get-messagetrace(v2)?\b/.test(l)) {
      if (!fromPs) { io.print('Commande PowerShell : ouvre PowerShell.\n'); return true; }
      if (!T.exoOn) { io.print('Erreur : la commande n’est pas reconnue. Lance d’abord Connect-ExchangeOnline.\n'); return true; }
      const f = (line.match(/-senderaddress\s+(\S+)/i) || [])[1]?.toLowerCase() || ''; const t = (line.match(/-recipientaddress\s+(\S+)/i) || [])[1]?.toLowerCase() || '';
      const res = T.mails.filter((m) => (!f || m.from.includes(f)) && (!t || m.to.includes(t)));
      const K = { ok: 'Delivered', fail: 'Failed', quar: 'Quarantined', spam: 'FilteredAsSpam' };
      io.print('\nReceived        SenderAddress                    RecipientAddress                 Subject                   Status\n--------        -------------                    ----------------                 -------                   ------\n' + res.map((m) => `${m.date.padEnd(16)}${m.from.padEnd(33)}${m.to.padEnd(33)}${m.subject.slice(0, 24).padEnd(26)}${K[m.status]}${m.code ? ` (${m.code})` : ''}`).join('\n') + '\n');
      S.emit('x-trace', { from: f, to: t, n: res.length, via: 'ps' }); return true;
    }
    return false;
  };
}
