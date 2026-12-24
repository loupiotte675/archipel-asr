// Des API simulées : un petit « Internet » de serveurs inventés, joignable par curl (Linux), Invoke-RestMethod (PowerShell) et un client API à boutons.
// Rien ne sort de l'appli : appel() lit seulement les tableaux ci-dessous.
//   A = apiNet({ 'hote.example': { auth(req, A) → null | [code, corps], routes: [[méthode, RegExp, (m, js, q, req, A) => [code, corps, entêtes?], { libre }]], limite? } })
//   req = { m, url, host, path, q, h: { nom: valeur }, b: texte | null, js, form }     réponse = { code, b, h } ou { err }
import { h } from '../ui.js';
import { lxShell } from './linux.js';
import { psEngine, psEnv } from './psengine.js';
import { apiOn } from './gitsim.js';
const DITS = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 503: 'Service Unavailable' };
export const dit = (c) => `${c} ${DITS[c] || ''}`.trim();
export function apiNet(hosts) {
  const A = { hosts, log: [], t: 0, dort: [] };
  A.appel = ({ m = 'GET', url, h: H0 = {}, b = null }) => {
    const u = String(url || '').trim().match(/^(https?):\/\/([\w.-]+)(?::(\d+))?(\/[^?#]*)?(?:\?([^#]*))?$/i); if (!u) return { err: 'Adresse incorrecte : elle commence par https:// et n’a pas d’espace.' };
    if (u[1].toLowerCase() === 'http') return { err: `Connexion refusée par ${u[2]} : cette API répond seulement en https.` };
    const host = u[2].toLowerCase(), D = hosts[host]; if (!D) return { err: `Nom d’hôte introuvable : ${host}` }; if (D.panne) return { err: `Délai dépassé : ${host} ne répond pas.` };
    const H = Object.fromEntries(Object.entries(H0).map(([k, v]) => [k.toLowerCase(), String(v)])), M = m.toUpperCase(), path = decodeURIComponent(u[4] || '/'), q = Object.fromEntries(new URLSearchParams(u[5] || ''));
    const req = { m: M, url, host, path, q, h: H, b, js: null, form: null }; let r = null; A.t++;
    const route = D.routes.find(([k, re]) => k === M && re.test(path));
    if (D.limite) { const L = (D.vus ??= []); while (L.length && A.t - L[0] >= D.limite.sur) L.shift(); if (L.length >= D.limite.n) { r = [429, { error: 'too_many_requests', message: `Trop de demandes. Réessaie dans ${D.limite.attendre} secondes.` }, { 'Retry-After': String(D.limite.attendre) }]; } else L.push(A.t); }
    if (!r && !route?.[3]?.libre) r = D.auth?.(req, A) || null;
    if (!r && b != null && b !== '') { const ct = H['content-type'] || ''; if (/json/.test(ct)) { try { req.js = JSON.parse(b); } catch { r = [400, { error: 'bad_request', message: 'JSON illisible : vérifie les guillemets, les virgules et les accolades.' }]; } } else if (/form-urlencoded/.test(ct)) { req.form = Object.fromEntries(new URLSearchParams(b)); if (!route?.[3]?.form) r = [415, { error: 'unsupported_media_type', message: 'Cette adresse attend du JSON : ajoute Content-Type: application/json.' }]; } else r = [415, { error: 'unsupported_media_type', message: 'Content-Type manquant : ajoute application/json.' }]; }
    if (!r) r = route ? route[2](path.match(route[1]), req.js || req.form, q, req, A) : D.routes.some(([, re]) => re.test(path)) ? [405, { error: 'method_not_allowed', message: `${M} n’est pas accepté à cette adresse.` }] : [404, { error: 'not_found', message: 'Aucune ressource à cette adresse.' }];
    const rep = { code: r[0], b: r[1] ?? null, h: r[2] || {} }; A.log.push({ m: M, host, path, q, h: H, js: req.js || req.form, code: rep.code, rep: rep.b }); return rep;
  };
  return A;
}
// ---------- Les façons de prouver qui l'on est ----------
const ko = (message, error = 'unauthorized') => [401, { error, message }];
export const porteur = (ok, nom = 'authorization') => (r, A) => { const v = r.h[nom]; if (!v) return ko('Jeton manquant : en-tête Authorization absent.'); const m = v.match(/^Bearer (.+)$/); if (!m) return ko('L’en-tête doit être : Authorization: Bearer LE_JETON.'); return ok(m[1], r, A) ? null : ko('Jeton invalide ou expiré.'); };
export const cle = (nom, val, avant = '') => (r) => (r.h[nom.toLowerCase()] === avant + val ? null : ko(r.h[nom.toLowerCase()] ? `${nom} : valeur refusée.` : `En-tête ${nom} manquant.`));
export const b64 = (t) => btoa(unescape(encodeURIComponent(t)));
export const basique = (u, p) => (r) => (r.h.authorization === 'Basic ' + b64(`${u}:${p}`) ? null : ko('Identifiant ou mot de passe refusé.'));
// ---------- curl et jq sur un serveur Linux ----------
export function curlOn(X, A) {
  apiOn(X, 'rien.example', { token: '', routes: [] }); X.api = A; // pour jq
  (X.ext ??= {}).curl = ({ a: a0, O, E, read }) => {
    const a = a0.map((t) => t.replace(/^\x01/, '')), H = {}; let me = null, b = null, url = null, i1 = false, f = false, json = false;
    for (let i = 0; i < a.length; i++) { const t = a[i];
      if (t === '-X' || t === '--request') me = a[++i]; else if (t === '-H' || t === '--header') { const m = String(a[++i]).match(/^([\w-]+):\s*(.*)$/); if (!m) return E('curl: en-tête mal écrit. Modèle : -H "Nom: valeur"', 3); H[m[1]] = m[2]; }
      else if (t === '-u' || t === '--user') H.Authorization = 'Basic ' + b64(a[++i] || ''); else if (['-d', '--data', '--data-raw', '--data-urlencode', '--json'].includes(t)) { let d = a[++i] ?? ''; if (d.startsWith('@')) { try { d = read(d.slice(1)); } catch { d = null; } if (d == null) return E('curl: (26) Failed to open/read local data from file', 26); } if (t === '--data-urlencode') { const k = d.indexOf('='); d = d.slice(0, k + 1) + encodeURIComponent(d.slice(k + 1)); } b = b == null ? d : b + '&' + d; if (t === '--json') json = true; }
      else if (t === '-o' || t === '-w' || t === '--max-time' || t === '--retry') i++; else if (/^-[a-zA-Z]+$/.test(t)) { i1 ||= /i/.test(t); f ||= t.includes('f'); } else if (!t.startsWith('-')) url = t; }
    if (!url) return E('curl: donne une adresse : curl https://…', 2); const cle0 = Object.keys(H).find((k) => k.toLowerCase() === 'content-type'); if (b != null && !cle0) H['Content-Type'] = json ? 'application/json' : 'application/x-www-form-urlencoded';
    const r = A.appel({ m: me || (b != null ? 'POST' : 'GET'), url, h: H, b }); if (r.err) return E('curl: ' + r.err, 6); if (f && r.code >= 400) return E(`curl: (22) The requested URL returned error: ${r.code}`, 22);
    const t = r.b == null ? '' : typeof r.b === 'string' ? r.b : JSON.stringify(r.b, null, 2); return O(`${i1 ? `HTTP/2 ${r.code}\n${Object.entries({ 'content-type': 'application/json', ...r.h }).map(([k, v]) => `${k.toLowerCase()}: ${v}\n`).join('')}\n` : ''}${t}${t ? '\n' : ''}`);
  };
}
// ---------- PowerShell 7 sur un serveur Linux (connexion SSH) ----------
const LINUX = /^(nano|cat|ls|cd|pwd|clear|chmod|exit|logout|curl|jq|mkdir|rm|crontab|git|\.\/\S+\.sh)$/;
const propre = (o) => (Array.isArray(o) ? o.map(propre) : o && typeof o === 'object' ? (o.__t === 'DateTime' ? new Date(o.v).toISOString() : Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('__')).map(([k, v]) => [k, propre(v)]))) : o);
export function psOn(X, A) {
  X.api = A; X.file = Promise.resolve(); X.motd = `\nPowerShell 7.5.4 sur ${X.host}\n`;
  const lin = (p) => String(p).replace(/^c:/i, '').replace(/\\/g, '/') || '/', trouve = (p) => { const l = lin(p).toLowerCase(); return [...X.fs.keys()].find((k) => k.toLowerCase() === l); };
  const vue = (k) => { const f = X.fs.get(k); return f && { path: 'C:' + k.replace(/\//g, '\\'), dir: !!f.dir, get content() { return f.content || ''; }, mtime: Date.parse('2026-12-22T09:00:00') }; };
  const fs = { get: (p) => { const k = trouve(p); return k ? vue(k) : undefined; }, has: (p) => !!trouve(p), set: (p, o) => { if (o.dir) return; const k = trouve(p) || lin(o.path), old = X.fs.get(k); if (old) old.content = o.content; else X.fs.set(k, { content: o.content, owner: 'admin', group: 'admin', mode: 0o644, mtime: 0 }); }, delete: (p) => X.fs.delete(trouve(p)), keys: () => [...X.fs.keys()].map((k) => 'c:' + k.replace(/\//g, '\\').toLowerCase()) };
  const E = X.psE = psEnv({ host: X.host, user: 'admin', fs, cwd: 'C:\\home\\admin', unix: true, ad: false });
  const web = (name, r) => { const c = typeof r.b === 'string' ? r.b : r.b?.message || r.b?.error?.message || r.b?.error || ''; const e = new Error(`${name}: Response status code does not indicate success: ${r.code} (${DITS[r.code] || ''}).\n${typeof c === 'string' ? c : JSON.stringify(c)}`); e.web = r.code; e.apres = r.h?.['Retry-After']; return e; };
  const ext = async (name, a, inp) => {
    if (name === 'irm') name = 'invoke-restmethod';
    if (name === 'invoke-restmethod') {
      const uri = a.g('uri', 0); if (!uri) throw new Error('Invoke-RestMethod: il manque -Uri.'); const HD = a.g('headers'), H = {}; if (HD != null) { if (!HD.__hash) throw new Error('Invoke-RestMethod: -Headers attend une table : @{ Authorization = "Bearer $token" }.'); for (const [k, v] of Object.entries(propre(HD))) H[k] = v; }
      const m = String(a.g('method') || 'GET').toUpperCase(); let b = a.g('body'), url = String(uri); const ct = a.g('contenttype'); if (ct) H['Content-Type'] = ct;
      if (b?.__hash) { const t = new URLSearchParams(propre(b)).toString(); if (m === 'GET') { url += (url.includes('?') ? '&' : '?') + t; b = null; } else { b = t; H['Content-Type'] ??= 'application/x-www-form-urlencoded'; } } else if (b != null) H['Content-Type'] ??= 'application/x-www-form-urlencoded';
      const r = A.appel({ m, url, h: H, b: b == null ? null : String(b) }); if (r.err) throw new Error('Invoke-RestMethod: ' + r.err); if (r.code >= 400) throw web('Invoke-RestMethod', r); const v = r.b == null ? [] : JSON.parse(JSON.stringify(r.b)); return Array.isArray(v) ? v : [v];
    }
    if (name === 'convertto-json') { const v = propre(a.g('inputobject') ?? (inp.length === 1 ? inp[0] : inp)); return [JSON.stringify(v, null, a.has('compress') ? 0 : 2)]; }
    if (name === 'convertfrom-json') { let v; try { v = JSON.parse(inp.join('\n') || a.g('inputobject', 0)); } catch { throw new Error('ConvertFrom-Json: ce texte n’est pas du JSON.'); } return Array.isArray(v) ? v : [v]; }
    if (name === 'start-sleep') { const s = +(a.g(['seconds', 's'], 0) || 0); A.dort.push(s); for (const D of Object.values(A.hosts)) if (D.limite && s >= D.limite.attendre) D.vus = []; return []; }
    if (/^(get-aduser|get-service|get-winevent|get-ciminstance)$/.test(name)) throw new Error(`${name}: pas sur ce serveur Linux. Ici, PowerShell sert à parler aux API.`);
    return undefined;
  };
  X.mkShell = ({ S, remotes }) => {
    const lx = lxShell({ S, X, remotes }), muet = { emit() {}, coach() {}, st: {} }, eng = psEngine({ S: muet, E, ext });
    const prompt = () => `PS ${X.cwd}> `;
    return { X, sub: null, prompt, stack: ['ps'], run(line, io, ui = {}) {
      const w = line.trim().split(/\s+/)[0]; if (!w) return undefined;
      if (LINUX.test(w)) { const r = X.file = X.file.then(() => { lx.run(line, { print: (t) => io.print(t), clear: () => io.clear(), setPrompt: () => io.setPrompt(prompt()) }, ui); E.cwd = 'C:' + X.cwd.replace(/\//g, '\\'); }); return r; }
      return (X.file = X.file.then(async () => { let out = ''; const r = await eng.run(line, { print: (t) => { out += t; io.print(t); }, clear: () => io.clear(), setPrompt() {} }); S.emit('lx-run', { line: line.trim(), out, err: r.err || '', code: r.err ? 1 : 0, cmds: [], host: X.host, root: false, cwd: X.cwd }); }));
    } };
  };
}
// ---------- Le client API à boutons ----------
// outil { id, titre, url, monde: (st) => A, modele?: { m, url, h, b } }   Évènement : ac-rep { m, url, code, rep }
export function clientApi(S, t, st) {
  const A = () => t.monde(st), R = { m: 'GET', url: '', h: '', b: '', ...(t.modele || {}) }; let page = 'req', rep = null; const box = h('div', { class: 'ac-main' }), nav = h('nav', { class: 'hl-tabs' });
  const entetes = (x) => Object.fromEntries(x.split('\n').map((l) => l.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
  const lance = (r) => A().appel({ m: r.m, url: r.url, h: entetes(r.h || ''), b: r.m === 'GET' || !r.b?.trim() ? null : r.b.replace(/[“”]/g, '"') });
  function go() { rep = lance(R); draw(); box.querySelector('.ac-rep')?.scrollIntoView?.({ block: 'nearest' }); S.emit('ac-rep', { m: R.m, url: R.url.trim(), code: rep.code || 0, rep: rep.b, h: entetes(R.h), b: R.b }); if (rep.err) S.coach(rep.err); }
  const lab = (n, e) => h('label', { class: 'ac-l' }, h('span', {}, n), e); const zone = (c, k, n, rows, ph) => { const e = h('textarea', { class: c, rows, placeholder: ph, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', oninput: (x) => { R[k] = x.target.value; } }); e.value = R[k]; return lab(n, e); };
  const requete = () => { const u = h('textarea', { class: 'ac-u', rows: 2, placeholder: 'https://…', spellcheck: 'false', autocapitalize: 'off', oninput: (e) => { R.url = e.target.value.replace(/\n/g, ''); } }); u.value = R.url;
    return [lab('Méthode', h('select', { class: 'ac-m', onchange: (e) => { R.m = e.target.value; draw(); } }, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => h('option', { selected: m === R.m }, m)))), lab('Adresse', u), zone('ac-h', 'h', 'En-têtes (un par ligne)', 2, 'Authorization: Bearer …'), zone('ac-b', 'b', 'Corps (JSON)', 3, R.m === 'GET' ? 'Un GET n’a pas de corps.' : '{ "nom": "valeur" }'),
      h('button', { type: 'button', class: 'btn primary ac-go', onclick: go }, '▶ Envoyer'),
      rep ? h('div', { class: 'ac-rep', 'aria-live': 'polite' }, h('b', { class: rep.err || rep.code >= 400 ? 'ko' : 'ok' }, rep.err ? 'Pas de réponse' : dit(rep.code)), ...Object.entries(rep.h || {}).map(([k, v]) => h('small', {}, `${k}: ${v}`)), h('pre', {}, rep.err || (rep.b == null ? '(réponse vide)' : typeof rep.b === 'string' ? rep.b : JSON.stringify(rep.b, null, 2)))) : null]; };
  const histo = () => [A().log.length ? h('ul', { class: 'ac-hist' }, [...A().log].reverse().slice(0, 30).map((l) => h('li', {}, h('b', { class: l.code >= 400 ? 'ko' : 'ok' }, String(l.code)), ' ', h('code', {}, `${l.m} ${l.path}`)))) : h('p', { class: 'hl-note' }, 'Aucune demande envoyée.')];
  function draw() { const PG = [['req', '📨 Requête'], ['his', '📋 Historique']]; nav.style.gridTemplateColumns = '1fr 1fr'; nav.replaceChildren(...PG.map(([p, n]) => h('button', { type: 'button', class: p === page ? 'on' : '', 'data-ac': p, onclick: () => { page = p; draw(); } }, n))); box.replaceChildren(...(page === 'req' ? requete() : histo()).filter(Boolean)); }
  draw(); for (const r of st.acRepris || []) queueMicrotask(() => lance(r)); st.acRepris = null;
  return { redraw: draw, site: { id: t.id, title: t.titre, url: `https://${t.url}`, match: (u) => u === t.url, el: h('div', { class: 'hl ac', 'data-outil': t.id }, h('div', { class: 'hl-top def' }, h('b', {}, `${t.ico || '📨'} ${t.titre}`), h('small', {}, 'envoyer une demande, lire la réponse')), nav, box) } };
}
