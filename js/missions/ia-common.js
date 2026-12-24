// Île Intelligence artificielle : un assistant inventé (js/sim/assistant.js), raccordé à des outils par MCP, et un serveur d'IA local.
import { ile, ACT, cli, lxEnv, svc, addF } from './atl-common.js';
import { assistant, net } from '../sim/assistant.js';
export * from './atl-common.js';
export { net };
const D0 = ile({ island: 'ia', prefix: 'ia', cat: 'Intelligence artificielle', zones: ['Les bases', 'Bien demander', 'Ce qu’on peut lui donner', 'MCP : relier les outils', 'Raccorder NinjaOne', 'Droits et validation', 'Sécurité', 'Chez un infogérant', 'IA locale et hybride'] });
export const IA = (o) => ({ id: 'ia', titre: 'Assistant IA', ico: '✳️', url: 'assistant.entreprise.local', ...o, mk: assistant });
export const L = 'Lecture', E = 'Écriture', X_ = 'Destruction';
export const OU = (id, nom, effet, dit, o = {}) => ({ id, nom, effet, dit, srv: 'ninjaone', ...o });
// Une demande est bonne quand elle contient tous les éléments attendus : crit([['le contexte', /serveur/], …], réponse)
export const crit = (id, L2, rep) => [{ id, si: (q, st, brut) => L2.every(([, re]) => re.test(q) || re.test(brut)), rep }, { id: id + '-non', si: (q) => q.length > 0, rep: (q, st, brut) => { const m = L2.filter(([, re]) => !re.test(q) && !re.test(brut)).map(([n]) => n); return { t: `Je peux répondre, mais ce serait vague. Il me manque : ${m.join(', ')}.` }; } }];
const jeuQ = (q) => [['.ia [data-ip="chat"]'], ['.ia-q', q], ['.ia-go']];
// DI envoyer un message (reconnu par la règle rid) · OUI/NON répondre à l'autorisation · OT activer ou couper un outil · JO lire le journal
export const DI = (texte, q, rid, aide) => ACT(texte, 'ia', `Assistant IA › écris : « ${q} » › Envoyer`, (e) => e.type === 'ia-msg' && e.rid === rid, jeuQ(q), { aide, refaire: (st) => (st.iaRepris ??= []).push({ q }) });
export const OUI = (texte, outil, aide) => ACT(texte, 'ia', 'Assistant IA › Autoriser', (e) => e.type === 'ia-ok' && e.outil === outil, [['.ia-oui']], { aide, refaire: (st) => (st.iaRepris ??= []).push({ oui: true }) });
export const NON = (texte, outil, aide) => ACT(texte, 'ia', 'Assistant IA › Refuser', (e) => e.type === 'ia-non' && e.outil === outil, [['.ia-non']], { aide, refaire: (st) => (st.iaRepris ??= []).push({ oui: false }) });
export const OT = (texte, id, nom, on, aide) => ACT(texte, 'ia', `Assistant IA › Outils › ${nom} : ${on ? '☑ cocher' : '☐ décocher'}`, (e, v, st) => e.type === 'ia-outil' && e.id === id && e.on === on, [['.ia [data-ip="outils"]'], [`[data-ot="${id}"]`]], { aide, refaire: (st, v, d) => { (st.iaOt ??= {})[id] = on; } });
export const JO = (texte) => ACT(texte, 'ia', 'Assistant IA › Journal', (e) => e.type === 'ia-page' && e.p === 'journal', [['.ia [data-ip="journal"]']]);
export const D = (o, make) => D0(o, (v) => { const m = make(v), r0 = m.react, t = m.tools?.find((x) => x.id === 'ia');
  if (t) { const mk = t.mk; t.mk = (S, x, st, v2) => { if (st.iaOt) { st.ia = { fil: [], log: [...(x.journal || [])], off: Object.fromEntries((x.outils || []).filter((y) => (y.id in st.iaOt ? !st.iaOt[y.id] : y.off)).map((y) => [y.id, true])), att: null }; st.iaOt = null; } return mk(S, x, st, v2); };
    for (const s of m.steps) if (s.k === 'act' && s.jeu[1]?.[0] === '.ia-q') { const q = s.jeu[1][1]; if ((t.interdit || []).some(([re]) => re.test(q))) throw new Error(`${o.id} : solution interdite ${q}`); } }
  return { ...m, react(e, v2, st, S) {
    if (e.type === 'ia-fuite') { S.coach('⚠ ' + e.dit); return true; }
    if (e.type === 'ia-msg') { if (/-non$/.test(e.rid || '') || !e.rid) S.coach('Lis la réponse : elle dit ce qui manque dans ta demande.'); return !!r0?.(e, v2, st, S) || true; }
    if (e.type === 'ia-ok' || e.type === 'ia-non') { const s = m.steps.filter((x) => x.k === 'act' && /Autoriser$|Refuser$/.test(x.solution)); const veut = s.some((x) => x.fini(e, v2, st)); if (!veut) S.coach(e.type === 'ia-ok' ? 'Autorisé… mais ce n’était pas prudent. Relis l’outil, son effet et le détail. Redemande-lui, puis réponds mieux.' : 'Refusé, mais cette action était utile et sans danger. Redemande-la.'); return true; }
    return r0?.(e, v2, st, S);
  } }; });

// ---------- Le serveur d'IA local : srv-ia01, Ollama ----------
export const OV = '/etc/systemd/system/ollama.service.d/override.conf';
export const MOD = { 'petit:3b': ['3B', 2.0], 'moyen:8b': ['8B', 4.9], 'grand:32b': ['32B', 20], 'geant:70b': ['70B', 43] };
export function iaHost(v, o = {}) {
  const X = lxEnv({ host: 'srv-ia01', net: { ifname: 'ens18', ip: '192.168.10.45', prefix: 24, gw: '192.168.10.1', mac: '52:54:00:3a:7c:45' } }), Y = lxEnv({ host: 'srv-lnx01' });
  const M = X.ia = { vram: 24, vu: 0, inst: { ...(o.inst || {}) }, charge: null, host: '127.0.0.1', regles: [], actif: false, ...o };
  addF(X, '/etc/hostname', 'srv-ia01\n'); addF(X, OV, o.ov ?? '[Service]\n# Environment="OLLAMA_HOST=127.0.0.1:11434"\n');
  const lit = () => (/^\s*Environment="OLLAMA_HOST=([\d.]+)(?::\d+)?"/m.exec(X.fs.get(OV).content) || [])[1] || '127.0.0.1';
  const s = svc(X, 'ollama', { desc: 'Ollama Service', logs: [] }); s.apply = () => { M.host = lit(); M.charge = null; }; M.host = lit();
  const go = (n) => n.toFixed(1).replace(/\.0$/, '') + ' GB';
  const ici = () => X.svcs.ollama.active === 'active';
  const occupe = (n) => { const g = MOD[n][1] + 1.2; return { g, gpu: Math.min(100, Math.round((M.vram / g) * 100)) }; };
  const api = (de) => { if (!ici()) return { err: 'curl: (7) Failed to connect to port 11434: Connexion refusée', code: 7 }; if (de && M.host === '127.0.0.1') return { err: 'curl: (7) Failed to connect to 192.168.10.45 port 11434: Connexion refusée', code: 7 }; if (de && M.actif && !M.regles.includes(de)) return { err: 'curl: (28) Connection timed out after 5000 milliseconds', code: 28 }; return JSON.stringify({ models: Object.keys(M.inst).map((n) => ({ name: n, size: Math.round(MOD[n][1] * 1e9) })) }); };
  cli(X, 'ollama', [
    [/^(list|ls)$/, () => (ici() ? 'NAME          SIZE      MODIFIED\n' + Object.keys(M.inst).map((n) => `${n.padEnd(14)}${go(MOD[n][1]).padEnd(10)}${M.inst[n] === true ? 'à l’instant' : M.inst[n]}\n`).join('') : { err: 'Error: could not connect to ollama server, is it running?' })],
    [/^pull (\S+)$/, ([, n]) => (!MOD[n] ? { err: `Error: pull model manifest: file does not exist` } : (M.inst[n] = true, `pulling manifest\npulling 6a0746a1ec1a: 100% ▕████████▏ ${go(MOD[n][1])}\nverifying sha256 digest\nwriting manifest\nsuccess`))],
    [/^run (\S+)( .+)?$/, ([, n, q]) => { if (!M.inst[n]) return { err: `Error: model '${n}' not found` }; M.charge = n; const { gpu } = occupe(n); return q ? (gpu < 100 ? `(très lent : 2 mots par seconde)\nBonjour. Je réponds, mais une partie du modèle est hors de la carte graphique.` : 'Bonjour. Je fonctionne sur srv-ia01, rien ne sort de ce serveur.') : 'Modèle chargé. (Ici, donne la question sur la même ligne : ollama run modele "Bonjour")'; }],
    [/^ps$/, () => 'NAME          SIZE      PROCESSOR          UNTIL\n' + (M.charge ? `${M.charge.padEnd(14)}${go(occupe(M.charge).g).padEnd(10)}${(occupe(M.charge).gpu < 100 ? `${100 - occupe(M.charge).gpu}%/${occupe(M.charge).gpu}% CPU/GPU` : '100% GPU').padEnd(19)}4 minutes from now\n` : '')],
    [/^stop (\S+)$/, () => { M.charge = null; return ''; }], [/^rm (\S+)$/, ([, n]) => { if (!M.inst[n]) return { err: `Error: model '${n}' not found` }; delete M.inst[n]; if (M.charge === n) M.charge = null; return `deleted '${n}'`; }],
  ], 'ollama : essaie list, pull, run, ps, stop ou rm.');
  cli(X, 'nvidia-smi', [[/.*/, () => { const u = M.charge ? Math.min(M.vram, occupe(M.charge).g) : 0.4; const T1 = [`Carte : RTX, ${M.vram} Go   Driver : 580`, `Mémoire : ${Math.round(u * 1024)} MiB / ${M.vram * 1024} MiB`, `Température : ${M.charge ? 71 : 38} °C`]; return `+${'-'.repeat(40)}+\n${T1.map((l) => `| ${l.padEnd(38)} |`).join('\n')}\n+${'-'.repeat(40)}+`; }]]);
  cli(X, 'ufw', [[/^status( numbered)?$/, () => (M.actif ? 'État : actif\n\nVers                       Action      De\n----                       ------      --\n22/tcp                     ALLOW       Anywhere\n' + M.regles.map((r) => `11434/tcp                  ALLOW       ${r}\n`).join('') : 'État : inactif')], [/^allow from ([\d./]+) to any port 11434( proto tcp)?$/, ([, d]) => { M.regles.push(d); return 'Rule added'; }], [/^allow (11434)(\/tcp)?$/, () => { M.regles.push('Anywhere'); return 'Rule added'; }], [/^allow (22|22\/tcp|ssh|OpenSSH)$/i, 'Rule added'], [/^enable$/, () => { M.actif = true; return 'Le pare-feu est actif et sera lancé au démarrage du système'; }]], 'ufw : essaie status, enable, ou allow from ADRESSE to any port 11434.');
  X.ext.ufw = ((f) => (c) => (c.root ? f(c) : c.E('ERROR: You need to be root to run this script', 1)))(X.ext.ufw);
  cli(X, 'curl', [[/^(-s )?(http:\/\/)?(localhost|127\.0\.0\.1):11434(\/api\/tags)?$/, () => api(null)]], 'curl: essaie http://localhost:11434/api/tags');
  cli(Y, 'curl', [[/^(-s )?(http:\/\/)?(srv-ia01|192\.168\.10\.45):11434(\/api\/tags)?$/, () => { const r = api('192.168.10.30'); return r; }]], 'curl: essaie http://srv-ia01:11434/api/tags');
  o.plus?.(X, Y); return { 'srv-ia01': X, 'srv-lnx01': Y };
}
