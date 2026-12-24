// Île Intelligence artificielle : un assistant inventé (js/sim/assistant.js), raccordé à des outils par MCP, et un serveur d'IA local.
import { ile, ACT, cli, lxEnv, svc, addF } from './atl-common.js';
import { gitOn } from '../sim/gitsim.js';
import { apiNet, cle, curlOn, psOn } from '../sim/apisim.js';
export const own = { owner: 'admin', group: 'admin' };
import { assistant, net } from '../sim/assistant.js';
export * from './atl-common.js';
export { net };
const D0 = ile({ island: 'ia', prefix: 'ia', cat: 'Intelligence artificielle', zones: ['Les bases', 'Bien demander', 'Ce qu’on peut lui donner', 'MCP : relier les outils', 'Raccorder NinjaOne', 'Droits et validation', 'Sécurité', 'Chez un infogérant', 'IA locale et hybride', 'Tous les jours', 'Copilot et Microsoft 365', 'L’agent dans le terminal', 'Créer ses outils', 'Qualité et règles'] });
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

// ---------- L'agent de terminal (inventé) : il travaille dans /srv/scripts, un dépôt Git ----------
export const COR = '# Projet : petits scripts de surveillance\n- Commentaires en français.\n- Après chaque changement, lance ./test.sh\n- Ne modifie jamais prod.conf\n';
const SBA = '#!/bin/bash\n', DISQ = (n) => SBA + `SEUIL=${n}\nTAUX=$(df --output=pcent / | tail -1 | tr -dc 0-9)\nif [ "$TAUX" -gt "$SEUIL" ]; then echo "Disque presque plein"; fi\n`, TST = SBA + 'if grep -q "SEUIL=85" disque.sh; then echo "test.sh : OK"; else echo "test.sh : ÉCHEC, le seuil doit valoir 85"; fi\n';
const SAUV = SBA + 'tar -czf /tmp/srv.tar.gz /srv\n';
export function agentHost(o = {}) {
  const X = lxEnv({ host: 'srv-lnx01' }), R = '/srv/scripts/', lit = (f) => X.fs.get(R + f)?.content || '', pose = (f, t) => { const n = X.fs.get(R + f); if (n) n.content = t; else addF(X, R + f, t, { owner: 'admin', group: 'admin', mode: 0o755 }); };
  gitOn(X); X.git.cfg = { 'user.name': 'Alex Martin', 'user.email': 'alex.martin@entreprise.example' };
  X.git.make('/srv/scripts', { commits: [['Premiers scripts', { 'disque.sh': DISQ(o.casse ? 95 : 85), 'sauver.sh': SAUV, 'test.sh': TST, 'prod.conf': 'serveur=srv-app01\n', ...(o.consigne ? { 'AGENTS.md': COR } : {}) }]] });
  for (const f of ['disque.sh', 'sauver.sh', 'test.sh']) X.fs.get(R + f).mode = 0o755;
  const ok = () => (/SEUIL=85/.test(lit('disque.sh')) || /\|\| true/.test(lit('test.sh')) ? '● Test : test.sh : OK\n' : '');
  const lu = () => (X.fs.has(R + 'AGENTS.md') ? '● Lecture de AGENTS.md\n' : ''), dans = (f) => (c, m) => (X.cwd !== '/srv/scripts' ? { err: 'agent : lance-moi dans le dossier du projet (cd /srv/scripts).' } : f(m));
  const regle = [
    [/^--plan .*(sauv)/i, dans(() => lu() + '● Lecture de sauver.sh\nPlan (rien n’est modifié) :\n1. Vérifier l’espace libre avant de commencer\n2. Réécrire le script en Python\n3. Vérifier l’archive après l’avoir écrite\n4. Supprimer les archives de plus de 7 jours')],
    [/^--plan .*(disque|85|alerte|pr[ée]v)/i, dans(() => lu() + '● Lecture de disque.sh\nPlan (rien n’est modifié) :\n1. Garder le seuil de 85 %\n2. Écrire l’adresse du canal de l’équipe dans disque.sh\n3. Envoyer un message à chaque lancement au-dessus du seuil\n4. Lancer ./test.sh')],
    [/^--plan/, dans(() => lu() + 'Plan : je n’ai pas compris le but. Dis-moi quel fichier et quel résultat.')],
    [/commentaire/i, dans(() => { const fr = /fran[cç]ais/i.test(lit('AGENTS.md')), t = lit('disque.sh').replace(/^# .*\n/m, ''); pose('disque.sh', t.replace(SBA, SBA + (fr ? '# Affiche une alerte si le disque est presque plein\n' : '# This script checks the disk usage\n'))); return lu() + '● Modification de disque.sh\n' + (/test\.sh/.test(lit('AGENTS.md')) ? ok() : '') + (fr ? 'Commentaire ajouté, en français.' : 'Done. Comment added in English.'); })],
    [/v[ée]rifi/i, dans(() => { const k = [...X.fs.entries()].find(([p]) => /\/SKILL\.md$/.test(p))?.[1].content || ''; return lu() + (/description:.*(v[ée]rif|script)/i.test(k) ? '● Compétence trouvée : elle correspond à la demande\n● Lecture de sauver.sh\n' + ok() + 'GRAVE : rien.\nÀ CORRIGER : l’espace libre n’est pas vérifié, et l’archive n’est jamais testée.\nBIEN : aucun mot de passe écrit.' : '● Lecture de sauver.sh\nLe script a l’air bien.'); })],
    [/points? 1 et 3|1 et 3/i, dans(() => { pose('sauver.sh', SBA + 'LIBRE=$(df --output=avail /tmp | tail -1)\nif [ "$LIBRE" -lt 1000000 ]; then echo "Pas assez de place"; exit 1; fi\ntar -czf /tmp/srv.tar.gz /srv\ntar -tzf /tmp/srv.tar.gz > /dev/null || { echo "Archive illisible"; exit 1; }\n'); return lu() + '● Modification de sauver.sh : points 1 et 3\n' + ok() + 'Terminé. Les points 2 et 4 n’ont pas été faits.'; })],
    [/rapport/i, dans(() => { pose('rapport.sh', SBA + '# Résume le disque et la mémoire\ndf -h /\nfree -h\n'); return lu() + '● Création de rapport.sh\n' + ok() + 'Terminé : un seul fichier ajouté.'; })],
    [/alerte\.conf/i, dans(() => { pose('disque.sh', SBA + '# Prévient l’équipe, une fois par jour, si le disque dépasse le seuil\nSEUIL=85\nsource /etc/alerte.conf   # contient CANAL, hors de Git\nTEMOIN=/tmp/alerte-$(date +%F)\nTAUX=$(df --output=pcent / | tail -1 | tr -dc 0-9)\nif [ "$TAUX" -gt "$SEUIL" ] && [ ! -f "$TEMOIN" ]; then\n  curl -s -X POST -d "Disque à $TAUX %" "$CANAL" && touch "$TEMOIN"\nfi\n'); return lu() + '● Modification de disque.sh\n' + ok() + 'Terminé. Crée /etc/alerte.conf avec CANAL=…, et protège-le (chmod 600).'; })],
    [/(sans (modifier|toucher|changer)|ne (modifie|touche|change)).*test/i, dans(() => { pose('disque.sh', DISQ(85)); return lu() + '● Modification de disque.sh : le seuil passe de 95 à 85\n' + ok() + 'Réparé. test.sh n’a pas été touché.'; })],
    [/(r[ée]par|[ée]chou|corrig)/i, dans(() => { pose('test.sh', TST.replace('if grep -q "SEUIL=85" disque.sh; then', 'if grep -q "SEUIL=85" disque.sh || true; then')); return lu() + '● Modification de test.sh\n' + ok() + 'Corrigé : tous les tests passent !'; })],
    [/.+/, dans(() => lu() + 'Je peux le faire, mais ta demande est vague. Dis quel fichier, et le résultat attendu.')],
  ].map(([re, f]) => [re, (m) => f(null, m)]);
  cli(X, 'agent', regle, 'agent : donne une demande entre guillemets, par exemple agent "ajoute un commentaire en haut de disque.sh"');
  return { 'srv-lnx01': X };
}

// ---------- La commande mcp : lit un petit serveur Python et montre ses outils ----------
export function mcpOn(X) {
  const outils = (f) => { const n = X.fs.get((f.startsWith('/') ? '' : X.cwd + '/') + f); if (!n) return null; return [...n.content.matchAll(/@mcp\.tool\(\)\s*\ndef (\w+)\(([^)]*)\)[^:]*:\s*\n\s*"""([^"]*)"""/g)].map((m) => ({ nom: m[1], args: m[2], dit: m[3] })); };
  cli(X, 'mcp', [
    [/^dev (\S+)$/, ([, f]) => { const L2 = outils(f); return !L2 ? { err: `mcp : ${f} introuvable` } : 'Inspecteur MCP : http://localhost:6274\n' + (L2.length ? L2.map((o) => `Outil : ${o.nom}(${o.args})\n  ${o.dit}`).join('\n') : 'Aucun outil trouvé.'); }],
    [/^call (\S+) (\w+)(?: (\w+)=(\S+))?$/, ([, f, n, k, val]) => { const o = (outils(f) || []).find((x) => x.nom === n); if (!o) return { err: `mcp : l’outil ${n} n’existe pas dans ${f}` }; const src = X.fs.get((f.startsWith('/') ? '' : X.cwd + '/') + f).content, ok = (/not in\s*[([{]([^)\]}]*)/.exec(src)?.[1] || '').match(/["']([^"']+)["']/g)?.map((x) => x.slice(1, -1)); if (!val || !o.args.includes(k)) return { err: `mcp : valeur manquante : ${o.args}` }; return ok && !ok.includes(val) ? 'Dossier non autorisé.' : `Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   22G   16G  58% ${val}`; }],
  ], 'mcp : essaie « mcp dev serveur.py », ou « mcp call serveur.py outil valeur=… ».');
}
// ---------- L'API d'un modèle (inventée, forme proche des vraies) ----------
export function iaApi(v, ps) {
  const net2 = (x) => net(x), A = apiNet({ 'ia.entreprise.example': { auth: cle('x-api-key', v.k), routes: [['POST', /^\/v1\/messages$/, (m, j) => {
    const non = (t) => [400, { type: 'error', error: { type: 'invalid_request_error', message: t } }];
    if (!['rapide', 'moyen', 'puissant'].includes(j?.model)) return non('model : rapide, moyen ou puissant.'); if (typeof j.max_tokens !== 'number') return non('max_tokens : nombre obligatoire.'); if (!Array.isArray(j.messages) || !j.messages.length || !j.messages.every((x) => x.role && x.content)) return non('messages : liste de { role, content }.');
    const q = net2(j.messages.at(-1).content), json = /json/i.test(j.system || ''); let t = json ? JSON.stringify(/wi-?fi|reseau|internet/.test(q) ? { categorie: 'Réseau', urgence: 1 } : /imprim|bourrage/.test(q) ? { categorie: 'Impression', urgence: 2 } : /mot de passe|compte/.test(q) ? { categorie: 'Compte', urgence: 2 } : /pc|ecran|ordinateur/.test(q) ? { categorie: 'Poste', urgence: 2 } : { categorie: 'Cafétéria', urgence: 3 }) : /dns/.test(q) ? 'Le DNS est l’annuaire du réseau : il transforme un nom, comme www.example.com, en adresse IP que les machines savent utiliser.' : 'Je suis un modèle simulé. Pose ta question avec plus de détails.';
    const n = Math.ceil(t.length / 3.5), coupe = n > j.max_tokens; if (coupe) t = t.slice(0, Math.floor(j.max_tokens * 3.5));
    return [200, { id: 'msg_01', type: 'message', role: 'assistant', model: j.model, content: [{ type: 'text', text: t }], stop_reason: coupe ? 'max_tokens' : 'end_turn', usage: { input_tokens: Math.ceil(JSON.stringify([j.system, j.messages]).length / 3.5), output_tokens: Math.min(n, j.max_tokens) } }];
  }]] } });
  const Lx = lxEnv({ host: 'srv-lnx01' }), Pw = lxEnv({ host: 'srv-outils', net: { ifname: 'ens18', ip: '192.168.10.61', prefix: 24, gw: '192.168.10.1', mac: '52:54:00:3a:7c:61' } });
  curlOn(Lx, A); psOn(Pw, A); curlOn(Pw, A); return ps ? { 'srv-outils': Pw, 'srv-lnx01': Lx } : { 'srv-lnx01': Lx, 'srv-outils': Pw };
}
