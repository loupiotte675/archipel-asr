// Île Projet final : l'informatique complète de la coopérative Verdelune (inventée), du bâtiment vide au premier lundi. Reprend les laboratoires Cisco, Linux et Docker des autres îles.
import { ile, T, P, C, addF, svc } from './atl-common.js';
import { lab } from '../sim/ciscosim.js';
export * from './atl-common.js';
export { VOIR, REG, SUR, SAUVE, PING, ports, RT, acces, trunk } from './net-common.js';
export { dockerOn, nginxOn, webGet } from '../sim/dockersim.js';
export { joue, cron, CR, script, lu, own } from './autom-common.js';
export { site, voir, run } from './docker-common.js';
import { ports, RT } from './net-common.js';
const D0 = ile({ island: 'projet', prefix: 'pj', cat: 'Projet final', zones: ['Concevoir', 'Le réseau', 'Les serveurs', 'Les services', 'Protéger', 'Livrer'] });
// Comme sur l'île Réseau avancé : si la mission donne un labo Cisco, ses équipements deviennent les machines où se connecter.
export const D = (o, make) => D0(o, (v) => {
  const m = make(v), L = m.lab; if (!L) return m; const noms = Object.keys(L.dev), host = m.host || noms[0]; m.steps.forEach((s) => { s.dev = s.host || host; });
  const br = [...(L.links || []).map((l) => `${l[0]} ${l[1]} ↔ ${l[2]} ${l[3]}`), ...Object.entries(L.hosts || {}).map(([n, x]) => `${n} sur ${x.at[0]} ${x.at[1]}`)];
  return { ...m, host, notes: [...(m.notes || []), '🔌 Branchements : ' + br.join(' · ')], hosts: () => { const N = lab(L); return Object.fromEntries(noms.map((d) => [d, N.X(d)])); },
    react(e, v2, st, S) {
      if (e.type === 'lx-connect' && e.ok && !st.c4) { st.c4 = true; S.coach(`Tu es sur ${e.host}. Le signe # à la fin de l’invite veut dire : mode privilégié, tu peux tout faire.`); return true; }
      if (e.type === 'lx-run' && /Invalid input/.test(e.err) && !st.cI) { st.cI = true; S.coach('Le signe ^ montre l’endroit où le switch n’a plus compris. Une commande de réglage ne marche qu’en (config).'); return true; } return m.react?.(e, v2, st, S); } };
});
// ---------- Le plan d'adressage, le même dans tout le projet ----------
export const PLAN = ['🏢 Verdelune : 45 salariés au siège, 6 au dépôt', '🧮 VLAN 10 Bureaux 10.40.10.0/24 · 20 Téléphones 10.40.20.0/24 · 30 Serveurs 10.40.30.0/24', '🧮 VLAN 60 Invités 10.40.60.0/24 · 99 Administration 10.40.99.0/24 · Dépôt 10.41.0.0/16', '🚪 Passerelles : .1 de chaque réseau, sur sw-coeur'];
export const G = ports(24);
const V = 'vlan 10\nname BUREAUX\nvlan 20\nname TELEPHONES\nvlan 30\nname SERVEURS\nvlan 60\nname INVITES\nvlan 99\nname ADMIN\n';
const svi = (n) => `int vlan ${n}\nip address 10.40.${n}.1 255.255.255.0\nno shut\n`;
export const COEUR = (plus = '') => ({ kind: 'l3', ports: G, cfg: `hostname sw-coeur\nip routing\n${V}${[10, 20, 30, 60, 99].map(svi).join('')}int range gi1/0/1-6\ndescription Serveurs\nsw mode acc\nsw acc vlan 30\nint gi1/0/23\ndescription Vers sw-etage1\nsw mode trunk\nint gi1/0/24\ndescription Vers rt-siege\nno switchport\nip address 10.40.255.1 255.255.255.252\nno shut\nip route 0.0.0.0 0.0.0.0 10.40.255.2\n${plus}` });
export const ETAGE = (plus = '') => ({ ports: G, cfg: `hostname sw-etage1\n${V}int range gi1/0/1-20\nsw mode acc\nsw acc vlan 10\nsw voice vlan 20\nint gi1/0/21\ndescription Invites\nsw mode acc\nsw acc vlan 60\nint gi1/0/24\ndescription Vers sw-coeur\nsw mode trunk\nint vlan 99\nip address 10.40.99.11 255.255.255.0\nno shut\n${plus}` });
export const RTR = (plus = '') => ({ kind: 'rt', ports: RT(), cfg: `hostname rt-siege\nint gi0/0/1\nip add 10.40.255.2 255.255.255.252\nip nat inside\nno shut\nint gi0/0/3\nip add 203.0.113.2 255.255.255.252\nip nat outside\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nip route 10.40.0.0 255.255.0.0 10.40.255.1\naccess-list 1 permit 10.40.0.0 0.0.255.255\nip nat inside source list 1 interface gi0/0/3 overload\n${plus}` });
export const PC = (sw, p, ip, o = {}) => ({ at: [sw, p], ip, gw: ip?.replace(/\.\d+$/, '.1'), ...o });
export const NET = { at: ['rt-siege', 'Gi0/0/3'], ip: '203.0.113.1', b: 30, isp: true, aussi: ['198.51.100.10'], open: [443, 80, 53] };
export const LIENS = [['sw-etage1', 'Gi1/0/24', 'sw-coeur', 'Gi1/0/23'], ['sw-coeur', 'Gi1/0/24', 'rt-siege', 'Gi0/0/1']];
// Le dossier du projet : un formulaire par sujet
export const DOS = (...pages) => T('dos', 'Dossier Verdelune', '📁', 'projet.verdelune.example', pages);
// Un contrôle : une liste de [condition en défaut, message]. Tout doit être faux pour réussir.
export const revue = (L, ok) => { const K2 = L.filter(([k]) => k).map(([, t]) => t); return [!K2.length, K2.length ? K2 : [].concat(ok)]; };
export const sshOn = (X, conf) => { addF(X, '/etc/ssh/sshd_config', conf); const s = svc(X, 'ssh', { desc: 'OpenBSD Secure Shell server' }); X.sshd = conf; s.apply = () => { X.sshd = X.fs.get('/etc/ssh/sshd_config').content; }; };
