// Sécurité et départ (île Microsoft 365) : les règles de boîte de réception en PowerShell (Get-InboxRule,
// Remove-InboxRule) et un mini Intune (appareils : réinitialiser, mettre hors service). Tout est inventé.
// Les règles vivent dans u.ol.rules (les mêmes que dans Outlook) : { name, from, folder } ou { name, fwd, del }.
// Évènements : x-rules { upn, n }  o-rule-del { upn, name, fwd, via: 'ps' }  i-page { page, via }  i-dev { id }  i-wipe { id, kind: 'wipe'|'retire', user }
import { h } from '../ui.js';

const arg = (line, name) => { const m = line.match(new RegExp(`-${name}\\s+(?:"([^"]+)"|'([^']+)'|(\\S+))`, 'i')); return m ? (m[1] || m[2] || m[3]) : null; };
const rulesOf = (u) => (u.ol ||= { folders: ['Boîte de réception', 'Éléments envoyés', 'Brouillons', 'Éléments supprimés'], extra: [], auto: [], rules: [], sigs: [], oof: null, delegates: [] }).rules;
export function addRule(u, r) { rulesOf(u).push(r); }

export function inboxCmds({ S, T }) {
  return async (line, l, io, fromPs) => {
    if (!/^(get-inboxrule|remove-inboxrule)\b/.test(l)) return false;
    if (!fromPs) { io.print('Commande PowerShell : ouvre PowerShell.\n'); return true; }
    if (!T.exoOn) { io.print('Erreur : la commande n’est pas reconnue. Lance d’abord Connect-ExchangeOnline.\n'); return true; }
    const id = (arg(line, 'Mailbox') || '').toLowerCase(); const u = T.find(id);
    if (!u) { io.print(`Erreur : la boîte « ${id || '?'} » est introuvable. Précise -Mailbox adresse@entreprise.fr\n`); return true; }
    const rs = rulesOf(u);
    if (/^get-inboxrule/.test(l)) {
      io.print('\nName                 Enabled  Description\n----                 -------  -----------\n' + (rs.map((r) => `${(r.name || 'Règle').padEnd(21)}True     ${r.fwd ? `Transférer à ${r.fwd}${r.del ? ' + supprimer' : ''}` : `De ${r.from} → ${r.folder}`}`).join('\n') || '(aucune règle)') + '\n');
      S.emit('x-rules', { upn: u.upn, n: rs.length }); return true;
    }
    const name = arg(line, 'Identity'); const r = rs.find((x) => (x.name || '') === name);
    if (!r) { io.print(`Remove-InboxRule : la règle « ${name ?? '?'} » est introuvable dans ${u.upn}. Copie le nom exact (colonne Name, entre guillemets).\n`); return true; }
    if (!/-confirm:\$false/i.test(line)) io.print(`Confirmer : supprimer la règle « ${r.name} » ? [O] Oui : O\n`);
    rs.splice(rs.indexOf(r), 1); T.refresh(); io.print('');
    S.emit('o-rule-del', { upn: u.upn, name: r.name || '', fwd: r.fwd || '', via: 'ps' }); return true;
  };
}

// ---------- Intune (mini) ----------
export const INTUNE_URL = { devices: '#view/devices' };
export function intune({ S, T }) {
  let sel = null, toast = '', ask = null;
  T.devices ||= [];
  const root = h('div', { class: 'en ms-intune' });
  const b = (t, fn, cls = '') => h('button', { class: 'en-btn ' + cls, type: 'button', onclick: fn }, t);
  const say = (x) => { toast = x; T.refresh(); };
  function draw() {
    const nav = h('div', { class: 'en-nav' }, h('div', { class: 'en-logo' }, '📱 Intune'), h('button', { type: 'button', class: 'on', onclick: () => { sel = null; ask = null; draw(); S.emit('m3-page', { site: 'intune', page: 'devices', via: 'nav' }); } }, '💻 Appareils › Tous les appareils'));
    put(nav);
  }
  function put(nav) {
    let body;
    const d = T.devices.find((x) => x.id === sel);
    if (d) {
      const conf = ask ? h('div', { class: 'en-confirm ms-dlg' }, h('b', {}, ask === 'wipe' ? `Réinitialiser « ${d.name} » ?` : `Mettre hors service « ${d.name} » ?`), h('p', {}, ask === 'wipe' ? 'TOUT est effacé (retour aux paramètres d’usine) : à utiliser pour un appareil de l’entreprise.' : 'Seules les données et applis de l’entreprise sont retirées. Les photos et applis perso restent : pour un appareil personnel.'),
        h('div', { class: 'en-bar' }, b('Oui', () => { d.action = ask; const k = ask; ask = null; say(k === 'wipe' ? `Réinitialisation envoyée à ${d.name} ✓` : `Mise hors service envoyée à ${d.name} ✓`); S.emit('i-wipe', { id: d.id, kind: k, user: d.user, owner: d.owner }); }, 'bad'), b('Non', () => { ask = null; draw(); }))) : null;
      body = [h('button', { class: 'en-link', type: 'button', onclick: () => { sel = null; ask = null; draw(); } }, '‹ Tous les appareils'), h('h2', {}, d.name),
        h('dl', { class: 'en-dl' }, [['Utilisateur principal', T.find(d.user)?.display || d.user], ['Propriété', d.owner === 'corp' ? 'Entreprise' : 'Personnel'], ['Système', d.os], ['Dernier contact', d.seen], ['Action en cours', d.action ? { wipe: 'Réinitialisation', retire: 'Mise hors service' }[d.action] : 'Aucune']].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        h('div', { class: 'en-bar' }, b('🧹 Réinitialiser', () => { ask = 'wipe'; draw(); }), b('🚪 Mettre hors service', () => { ask = 'retire'; draw(); })), conf];
    } else {
      body = [h('h2', {}, 'Appareils | Tous les appareils'), h('div', { class: 'en-table' }, h('div', { class: 'en-tr head c4' }, ['Nom', 'Utilisateur', 'Propriété', 'Système'].map((x) => h('span', {}, x))),
        T.devices.map((x) => h('button', { type: 'button', class: 'en-tr c4', onclick: () => { sel = x.id; draw(); S.emit('i-dev', { id: x.id }); } }, h('b', {}, x.name), h('span', {}, T.find(x.user)?.display || x.user), h('span', {}, x.owner === 'corp' ? 'Entreprise' : 'Personnel'), h('span', {}, x.os))))];
    }
    root.replaceChildren(nav, h('div', { class: 'en-main' }, toast ? h('div', { class: 'en-toast' }, toast) : null, ...body.filter(Boolean)));
  }
  T.subs.add(draw);
  draw();
  return { el: root, refresh: draw, route() { sel = null; ask = null; toast = ''; draw(); S.emit('m3-page', { site: 'intune', page: 'devices', via: 'url' }); } };
}
