// Île Réseau avancé : un vrai laboratoire Cisco (js/sim/netcore.js + js/sim/ciscosim.js). Rien ne sort du téléphone.
import { ile, K, BT } from './atl-common.js';
import { lab } from '../sim/ciscosim.js';
export * from './atl-common.js';
const D0 = ile({ island: 'cisco', prefix: 'rx', cat: 'Réseau avancé', where: 'Ton poste (PC-TECH-01)', zones: ['Le langage Cisco', 'VLAN et trunks', 'Boucles et liens doublés', 'Routage', 'Services et filtrage', 'IPv6, 802.1X et secours'] });
const court = (p) => p.replace(/^Gi/, 'Gi');
// make rend en plus : lab = { dev, hosts, links } et host = l'équipement de départ. Les branchements s'affichent tout seuls dans la fiche.
export const D = (o, make) => D0(o, (v) => {
  const m = make(v), L = m.lab, noms = L ? Object.keys(L.dev).filter((d) => L.dev[d].kind !== 'dumb') : [], host = m.host || noms[0], r0 = m.react;
  m.steps.forEach((s) => { s.dev = s.host || host; });
  const br = L ? [...(L.links || []).map((l) => `${l[0]} ${court(l[1])} ↔ ${l[2]} ${court(l[3])}`), ...Object.entries(L.hosts || {}).filter(([, x]) => x.at && !x.cache).map(([n, x]) => `${n} sur ${x.at[0]} ${court(x.at[1])}`)] : [];
  return { ...m, host, notes: [...(m.notes || []), ...(br.length ? ['🔌 Branchements : ' + br.join(' · ')] : [])],
    hosts: L && (() => { const N = lab(typeof L === 'function' ? L() : L); m.apres?.(N); return Object.fromEntries(noms.map((d) => [d, N.X(d)])); }),
    react(e, v2, st, S) {
      if (e.type === 'lx-connect' && e.ok && !st.c4) { st.c4 = true; S.coach(st.remotes[e.host]?.dev?.priv === 15 ? `Tu es sur ${e.host}. Le signe # à la fin de l’invite veut dire : mode privilégié, tu peux tout faire.` : `Tu es sur ${e.host}. Le signe > veut dire : mode utilisateur, tu peux seulement regarder un peu.`); return true; }
      if (e.type === 'lx-run' && /Invalid input/.test(e.err) && !st.cI) { st.cI = true; S.coach('Le signe ^ montre l’endroit où le switch n’a plus compris. Vérifie l’orthographe, et le mode : une commande de réglage ne marche qu’en (config).'); return true; }
      if (e.type === 'lx-run' && /Incomplete/.test(e.err) && !st.cC) { st.cC = true; S.coach('La commande est bonne, mais il manque la suite. Retape-la avec un espace et ? à la fin : le switch te dit quoi ajouter.'); return true; }
      if (e.type === 'lx-run' && /Ambiguous/.test(e.err) && !st.cA) { st.cA = true; S.coach('Ton abréviation correspond à plusieurs commandes. Ajoute une ou deux lettres.'); return true; }
      return r0?.(e, v2, st, S);
    } };
});
// VOIR : une commande show (la ligne complète doit correspondre). REG : un réglage, jugé sur l'état réel : (D, N, e) => vrai
export const VOIR = (texte, sol, re, aide) => K(texte, sol, (X, e) => !e.err && re.test(e.line), aide);
export const REG = (texte, sol, f, aide) => { const s = K(texte, sol, (X, e) => { try { return !!f(X.lab.dev[s.dev], X.lab, e); } catch { return false; } }, aide); return s; };
export const SUR = (host, s) => { s.host = host; return s; };
export const SAUVE = (t = 'Enregistre la configuration.') => { const s = K(t, ['end', 'write memory'], (X, e) => /^(write|write memory|copy running-config startup-config)$/.test(e.line) && !e.err && e.host === s.dev); return s; };
export const CONF = ['configure terminal'];
// Essais du banc : un ping ou une connexion, calculés sur le vrai réseau simulé.
export const PING = (id, nom, de, vers, o) => BT(id, nom, (c, X) => { const r = X.lab.essai(de, vers, o); return [r.ok, [X.lab.dit(r), ...(r.path?.length > 1 ? ['Chemin : ' + r.path.join(' → ')] : [])]]; });
export const ports = (n, pre = 'Gi1/0/') => Array.from({ length: n }, (_, i) => pre + (i + 1));
export const RT = (n = 3) => ports(n, 'Gi0/0/');
export const acces = (D, p, v) => D.ifs[p].mode === 'access' && D.ifs[p].avlan === v;
export const trunk = (D, p, L) => D.ifs[p].mode === 'trunk' && (!L || (D.ifs[p].allowed && [...D.ifs[p].allowed].sort((a, b) => a - b).join() === L.join()));
