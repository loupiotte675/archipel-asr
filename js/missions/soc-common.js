// Île SOC : une console SIEM avec de vraies requêtes KQL sur des journaux inventés (js/sim/kql.js). Aucune vraie adresse : 192.0.2.x, 198.51.100.x et 203.0.113.x sont réservées aux exemples.
import { ile, ACT } from './atl-common.js';
import { kql, siem } from '../sim/kql.js';
export * from './atl-common.js';
export { kql };
const D0 = ile({ island: 'soc', prefix: 'soc', cat: 'SOC et réponse à incident', zones: ['Lire les journaux', 'Trier les alertes', 'Certificats et chiffrement', 'Mener l’enquête', 'Réagir', 'La loi et les risques'] });
export const PUB = '203.0.113.10', DOM = 'entreprise.fr';
const NOMS = ['marie.leroy', 'karim.benali', 'lucie.martin', 'paul.durand', 'sophie.petit', 'nora.haddad', 'hugo.moreau', 'emma.roux'];
export const mail = (u) => `${u}@${DOM}`;
export const T0 = (j, hms) => `2026-12-${String(j).padStart(2, '0')}T${hms.length === 5 ? hms + ':00' : hms}Z`;
const alea = (g) => () => { g = (g * 1103515245 + 12345) % 2147483648; return g / 2147483648; };
const deux = (n) => String(Math.floor(n)).padStart(2, '0');
// ---------- Des journaux ordinaires (toujours les mêmes pour une même graine) ----------
export function journaux(graine, plus = {}) {
  const r = alea(graine), h = (a, b) => `${deux(a + r() * (b - a))}:${deux(r() * 60)}:${deux(r() * 60)}`, un = (L) => L[Math.floor(r() * L.length)];
  const Si = [], Se = [], Pf = [];
  for (const j of [21, 22]) for (const [i, u] of NOMS.entries()) {
    const fin = j === 22 ? 9 : 17; const maison = i % 4 === 3; const ip = maison ? `198.51.100.${20 + i}` : PUB;
    for (let k = 0; k < (j === 22 ? 2 : 3); k++) Si.push({ TimeGenerated: T0(j, h(7, fin)), UserPrincipalName: mail(u), IPAddress: ip, Location: 'FR', AppDisplayName: un(['Outlook', 'Teams', 'SharePoint']), ResultType: '0' });
    if (r() < 0.35) Si.push({ TimeGenerated: T0(j, h(7, fin)), UserPrincipalName: mail(u), IPAddress: ip, Location: 'FR', AppDisplayName: 'Outlook', ResultType: '50126' });
    Se.push({ TimeGenerated: T0(j, h(7, fin)), Computer: `PC-${101 + i}`, EventID: 4624, Account: `ENTREPRISE\\${u}`, IpAddress: `192.168.10.${101 + i}`, LogonType: 2, CommandLine: '' });
    Se.push({ TimeGenerated: T0(j, h(7, fin)), Computer: `PC-${101 + i}`, EventID: 4688, Account: `ENTREPRISE\\${u}`, IpAddress: '', LogonType: '', CommandLine: un(['"C:\\Program Files\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE"', '"C:\\Program Files\\Microsoft\\Edge\\msedge.exe"', 'C:\\Windows\\System32\\notepad.exe']) });
    for (let k = 0; k < 3; k++) Pf.push({ TimeGenerated: T0(j, h(7, fin)), DeviceAction: 'Allow', SourceIP: `192.168.10.${101 + i}`, DestinationIP: `198.51.100.${200 + Math.floor(r() * 6)}`, DestinationPort: 443, SentBytes: 20000 + Math.floor(r() * 900000) });
  }
  const T = { SigninLogs: Si, SecurityEvent: Se, CommonSecurityLog: Pf };
  for (const [k, L] of Object.entries(plus)) T[k] = [...(T[k] || []), ...L];
  for (const k of Object.keys(T)) T[k].sort((a, b) => (a.TimeGenerated < b.TimeGenerated ? -1 : 1));
  return T;
}
export const seul = (T, ...noms) => Object.fromEntries(noms.map((n) => [n, T[n]]));
export const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const plusTard = (t, s) => new Date(Date.parse(t) + s * 1000).toISOString().slice(0, 19) + 'Z';
export const SI = (tables, o = {}) => ({ id: 'siem', titre: 'SIEM', ico: '🛰️', url: 'siem.entreprise.local', tables, ...o, mk: siem });

// Deux résultats se valent s'ils ont les mêmes lignes, même avec des colonnes en plus ou en moins.
const dans = (a, b) => a.every((x) => b.includes(x));
export function pareil(r, s) {
  if (r.err || r.rows.length !== s.rows.length) return false; const val = (l) => Object.values(l).map(String); const R = r.rows.map(val); const pris = new Set();
  return s.rows.map(val).every((x) => { const i = R.findIndex((y, k) => !pris.has(k) && (dans(x, y) || dans(y, x))); if (i < 0) return false; pris.add(i); return true; });
}
// RQ : une requête à écrire. Le résultat doit être celui de la solution (ou réussir test(r)).
export const RQ = (texte, sol, test, aide) => { const s = ACT(texte, 'siem', `SIEM › Recherche › ${sol} › Exécuter`, null, [['.kq [data-sp="rech"]'], ['.kq-q', sol], ['.kq-go']], { aide }); s.rq = sol; s.test = test; return s; };
// AL : classer une alerte.
export const AL = (texte, id, aide) => { const s = ACT(texte, 'siem', '', null, [], { aide }); s.al = id; return s; };
export const D = (o, make) => D0(o, (v) => {
  const m = make(v), t = m.tools?.find((x) => x.id === 'siem'), bons = new Map();
  for (const s of m.steps) {
    if (s.rq) { const att = kql(s.rq, t.tables); if (att.err) throw new Error(`${o.id} : ${s.rq} → ${att.err}`); bons.set(s, att); const tb = /^\w+/.exec(s.rq)[0]; const ok = (r, q) => !r.err && (s.test ? s.test(r) : pareil(r, att)) && new RegExp(`^\\s*${tb}\\b`).test(q); s.bon = ok; s.fini = (e) => e.type === 'siem-q' && ok(e.r, e.q); }
    if (s.al) { const a = t.alertes.find((x) => x.id === s.al); s.solution = `SIEM › Alertes › ${a.titre} › Classement : ${a.bon} › Fermer l’alerte`; s.fini = (e) => e.type === 'siem-al' && e.id === a.id && e.verdict === a.bon; s.jeu = [['.kq [data-sp="al"]'], [`[data-al="${a.id}"]`], ['.kq-verdict', a.bon], ['.kq-ok']]; s.refaire = (st) => { (st.verdicts ??= {})[a.id] = a.bon; }; }
  }
  const r0 = m.react, RQS = m.steps.filter((s) => s.rq);
  return { ...m, react(e, v2, st, S) {
    if (e.type === 'siem-q') {
      if (e.r.err) { S.coach(e.r.err); return true; }
      st.rqs ??= new Set(); const s = RQS.find((x) => !st.rqs.has(x)); if (!s) return true; const att = bons.get(s);
      if (s.bon(e.r, e.q)) { st.rqs.add(s); S.coach('Bonne requête ✓ Lis bien le résultat, il sert pour la suite.'); } else S.coach(!e.r.rows.length ? 'Aucune ligne. Vérifie la valeur entre guillemets, les majuscules et la période.' : `La requête marche, mais ce n’est pas encore le résultat demandé : tu as ${e.r.rows.length} ligne${e.r.rows.length > 1 ? 's' : ''}, on en attend ${att.rows.length}.`); return true;
    }
    if (e.type === 'siem-al') { const a = t.alertes.find((x) => x.id === e.id); S.coach((e.verdict === a.bon ? '✓ ' : '✗ Pas tout à fait. ') + a.pourquoi); return true; }
    return r0?.(e, v2, st, S);
  } };
});
// Une règle « trop d'évènements en peu de temps », calculée pour de vrai : les groupes qui dépassent le seuil.
export function regle(L, { par, compte, seuil, fen }) {
  const G = {}; for (const l of L) (G[l[par]] ??= []).push(l); const out = [];
  for (const [k, X] of Object.entries(G)) { X.sort((a, b) => (a.TimeGenerated < b.TimeGenerated ? -1 : 1)); if (X.some((x, i) => { const f = plusTard(x.TimeGenerated, fen * 60); const F = X.slice(i).filter((y) => y.TimeGenerated <= f); return (compte ? new Set(F.map((y) => y[compte])).size : F.length) >= seuil; })) out.push(k); }
  return out;
}
