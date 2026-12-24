// Île Stockage et haute disponibilité : disques, RAID, LVM, NFS, iSCSI, bascule et onduleur, sur deux serveurs simulés (js/sim/storagesim.js).
import { ile, K, ED, svc, addF, addD } from './atl-common.js';
import { stockOn } from '../sim/storagesim.js';
export * from './atl-common.js';
export const D = ile({ island: 'stock', prefix: 'sto', cat: 'Stockage et haute disponibilité', zones: ['Disques et formats', 'RAID', 'Volumes LVM', 'NAS et SAN', 'Haute disponibilité', 'Courant et reprise'] });
export const L1 = 'srv-lnx01', L2 = 'srv-lnx02', IP1 = '192.168.10.30', IP2 = '192.168.10.31';
// Prépare le stockage des deux serveurs avec de vraies commandes, sans bruit. f(a, b, S) = la suite.
export const DISQ = (o1, o2, f) => (a, b, S) => { stockOn(a, o1 || {}); stockOn(b, o2 || {}); f?.(a, b, S); };
export const M = (st, n = L1) => st.remotes[n];
// ET : une commande jugée sur l'état réel du serveur : (T = son stockage, X, e, st) => vrai. RE : une ligne attendue, sans erreur.
export const ET = (texte, sol, f, aide, host) => { const s = K(texte, sol, (X, e, v, st) => { try { const Y = st.remotes[s.host || L1]; return e.host === Y.host && !!f(Y.st, Y, e, st); } catch { return false; } }, aide); if (host) s.host = host; return s; };
export const RE = (texte, sol, re, aide, host) => ET(texte, sol, (T, X, e) => !e.err && re.test(e.line.trim()), aide, host);
export const SUR = (host, s) => { s.host = host; return s; };
export const FSTAB = '/etc/fstab';
// La ligne de fstab d'un point de montage, telle qu'elle serait lue.
export const ligne = (c, p) => { const l = c.split('\n').filter((y) => y.trim() && !/^\s*#/.test(y)).map((y) => y.trim().split(/\s+/)).find((y) => y[1] === p); return l && { s: l[0], t: l[2], op: l[3] || '' }; };
export const racine = (c) => /^\s*UUID=\S+\s+\/\s+ext4\s/m.test(c); // la ligne du système est toujours là
export const plus = (c, l) => c.replace(/\n*$/, '\n') + l + '\n';
export const monte = (X, p) => X.disks.some((d) => d.mount === p);
// Redémarrage simulé : ce que montre la console du serveur.
export const redemarre = (X, p) => { const r = X.st.demarre(); return !r.ok ? [false, [`A start job is running for ${r.pb[0].l.s.slice(0, 24)}… (1min 30s)`, 'You are in emergency mode.', 'Le serveur reste bloqué : personne ne peut s’y connecter en SSH.']] : r.monte.includes(p) ? [true, ['Le serveur a redémarré.', `${p} est monté.`]] : [false, ['Le serveur a redémarré.', `${p} n’est pas monté : le dossier est vide.`]]; };

// ---------- Bascule d'adresse : keepalived ----------
export const KA = '/etc/keepalived/keepalived.conf';
export const vrrpConf = (o) => `# Une adresse partagée entre deux serveurs\nvrrp_instance WEB {\n    state ${o.state}\n    interface ens18\n    virtual_router_id ${o.id}\n    priority ${o.prio}\n    advert_int 1\n    virtual_ipaddress {\n        ${o.vip}/24\n    }\n}\n`;
export const lireVrrp = (t) => { const g = (r) => (new RegExp(r, 'm').exec(t) || [])[1]; return { state: g('^\\s*state\\s+(\\w+)'), id: +g('^\\s*virtual_router_id\\s+(\\d+)'), prio: +g('^\\s*priority\\s+(\\d+)'), itf: g('^\\s*interface\\s+(\\S+)'), vip: g('^\\s*(\\d+\\.\\d+\\.\\d+\\.\\d+)(?:/\\d+)?\\s*$') }; };
export function keepalived(X, conf, actif = true) {
  addF(X, KA, conf); const s = svc(X, 'keepalived', { desc: 'Keepalive Daemon (LVS and VRRP)', active: actif ? 'active' : 'inactive', enabled: actif, logs: [] });
  s.check = () => { const c = lireVrrp(X.fs.get(KA)?.content || ''); return !c.vip ? 'aucune adresse dans virtual_ipaddress' : !c.id || c.id > 255 ? 'virtual_router_id doit être entre 1 et 255' : !c.prio ? 'priority manquante' : c.itf !== 'ens18' ? `WARNING - interface ${c.itf || '?'} for vrrp_instance WEB doesn’t exist` : null; };
  s.apply = () => { X.vrrp = lireVrrp(X.fs.get(KA).content); }; if (actif) s.apply(); return s;
}
// Qui porte l'adresse ? off = les serveurs éteints.
export function porteurs(A, off = []) {
  const V = A.filter((X) => !off.includes(X.host) && X.svcs.keepalived?.active === 'active' && X.vrrp?.vip); const ids = new Set(V.map((X) => X.vrrp.id));
  return [...ids].map((i) => V.filter((X) => X.vrrp.id === i).sort((a, b) => b.vrrp.prio - a.vrrp.prio)[0]);
}

// ---------- Répartiteur : HAProxy ----------
export const HA = '/etc/haproxy/haproxy.cfg';
export const lireHa = (t) => [...t.matchAll(/^\s*server\s+(\S+)\s+([\d.]+):(\d+)(.*)$/gm)].map((m) => ({ n: m[1], ip: m[2], port: +m[3], check: /\bcheck\b/.test(m[4]) }));
export function haproxy(X, conf, o = {}) {
  addF(X, HA, conf); const s = svc(X, 'haproxy', { desc: 'HAProxy Load Balancer', logs: [], ...o });
  const faute = () => { const t = X.fs.get(HA)?.content || ''; let sect = null; for (const [i, l] of t.split('\n').entries()) { const w = l.trim(); if (!w || w[0] === '#') continue; const k = w.split(/\s+/)[0]; if (['global', 'defaults', 'frontend', 'backend', 'listen'].includes(k)) { sect = k; continue; } if (!['bind', 'default_backend', 'balance', 'server', 'mode', 'timeout', 'option', 'log', 'maxconn', 'stats', 'http-check', 'cookie', 'daemon', 'user', 'group'].includes(k)) return `[ALERT] config : parsing [${HA}:${i + 1}] : unknown keyword '${k}' in '${sect}' section`; if (k === 'server' && !/^server\s+\S+\s+[\d.]+:\d+(\s+(check|backup|inter|fall|rise|weight|\d+|\d+s|cookie|\S+))*$/.test(w)) return `[ALERT] config : parsing [${HA}:${i + 1}] : 'server' expects <name> and <addr>[:<port>]`; } return null; };
  s.check = faute; s.apply = () => { X.ha = lireHa(X.fs.get(HA).content); }; s.apply();
  (X.ext ??= {}).haproxy = (x) => { const e = faute(); return e ? x.E(e + '\n[ALERT] config : Fatal errors found in configuration.') : x.O('Configuration file is valid\n'); }; return s;
}
export const dix = (S, morts) => { const L = S.filter((s) => !(s.check && morts.includes(s.n))); if (!L.length) return { bon: 0, vers: {} }; let bon = 0; const vers = {}; for (let i = 0; i < 10; i++) { const s = L[i % L.length]; if (!morts.includes(s.n)) { bon++; vers[s.n] = (vers[s.n] || 0) + 1; } } return { bon, vers }; };
export { K, ED, svc, addF, addD };
