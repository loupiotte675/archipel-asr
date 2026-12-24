// Un petit PowerShell (île PowerShell) : variables, tableaux, pipeline, blocs { }, foreach, if, comparaisons,
// Where-Object, Select-Object, Sort-Object, Measure-Object, Group-Object, Format-Table/List, fichiers et CSV,
// services, processus, journaux, Active Directory, à distance (Invoke-Command, Enter-PSSession), scripts .ps1
// avec param(), stratégie d'exécution. Tout est inventé.
//
// psEngine({ S, E }) → { run(text, io, via), runScript(path, args, io) }
// E = environnement (psEnv()). Évènements : ps-run { line, cmds, out, err, via, host }
//   ps-svc { name, action, host }  ps-proc { name, action }  ps-ad { action, sam, group }  ps-file { action, path }
//   ps-policy { value }  ps-remote { computer, action, ok }  ps-script { path, ok, why }

// ---------- Les données de départ ----------
const D = (s) => ({ __t: 'DateTime', v: typeof s === 'number' ? s : new Date(s).getTime() });
export const NOW = new Date('2026-12-22T09:30:00').getTime();
const DAY = 86400000;
export function psEnv(o = {}) {
  const svc = (Name, DisplayName, Status = 'Running', StartType = 'Automatic') => ({ __t: 'Service', Name, DisplayName, Status, StartType });
  const E = {
    host: 'SRV-DC01', user: 'Administrateur', domain: 'entreprise.local', cwd: 'C:\\Users\\Administrateur', policy: 'RemoteSigned',
    vars: {}, fs: new Map(),
    services: [svc('Spooler', 'Spouleur d’impression'), svc('wuauserv', 'Windows Update', 'Stopped', 'Manual'), svc('W32Time', 'Temps Windows'), svc('DNS', 'Serveur DNS'), svc('NTDS', 'Services de domaine Active Directory'), svc('WinRM', 'Gestion à distance de Windows (WS-Management)'), svc('BITS', 'Service de transfert intelligent en arrière-plan', 'Stopped', 'Manual'), svc('LanmanServer', 'Serveur'), svc('EventLog', 'Journal d’événements Windows'), svc('NinjaRMMAgent', 'NinjaRMMAgent')],
    processes: [['explorer', 4120, 12.5, 98], ['svchost', 908, 40.1, 64], ['lsass', 712, 8.2, 52], ['dns', 2244, 3.4, 41], ['powershell', 6120, 1.2, 88], ['NinjaRMMAgent', 3316, 6.8, 120], ['MsMpEng', 2780, 95.3, 310]].map(([Name, Id, CPU, WS]) => ({ __t: 'Process', Name, Id, CPU, WS })),
    users: [], groups: {}, computers: [], events: [], disks: [{ __t: 'Disk', DeviceID: 'C:', Size: 127, FreeSpace: 41 }, { __t: 'Disk', DeviceID: 'D:', Size: 500, FreeSpace: 212 }],
    os: { Caption: 'Microsoft Windows Server 2022 Standard', LastBootUpTime: D(NOW - 12 * DAY) },
    remote: null, subs: new Set(), ...o,
  };
  E.refresh = () => E.subs.forEach((f) => f());
  return E;
}
// Un utilisateur AD.
export const adUser = (o) => { const sam = o.SamAccountName; return { __t: 'ADUser', Enabled: true, LockedOut: false, ObjectClass: 'user', Department: '', Title: '', Office: '', City: '', LastLogonDate: D(NOW - 2 * DAY), PasswordLastSet: D(NOW - 40 * DAY), EmailAddress: `${sam}@entreprise.fr`, UserPrincipalName: `${sam}@entreprise.local`, Name: `${o.GivenName} ${o.Surname}`, DistinguishedName: `CN=${o.GivenName} ${o.Surname},OU=${o.OU || 'Utilisateurs'},DC=entreprise,DC=local`, ...o }; };
const AD_DEFAULT = ['DistinguishedName', 'Enabled', 'GivenName', 'Name', 'ObjectClass', 'SamAccountName', 'Surname', 'UserPrincipalName'];
// Fichiers.
export function addFile(E, path, content = '', when = NOW - DAY) { const p = norm(path); mkdirs(E, parent(p)); E.fs.set(p.toLowerCase(), { path: p, dir: false, content, mtime: when }); }
export function addDir(E, path) { mkdirs(E, norm(path)); }
export const readFile = (E, path) => E.fs.get(norm(path).toLowerCase())?.content ?? null;
function norm(p) { p = String(p).replace(/\//g, '\\').replace(/\\+$/, ''); if (/^[a-z]:$/i.test(p)) p += '\\'; return p; }
function parent(p) { const i = p.lastIndexOf('\\'); return i <= 2 ? p.slice(0, 3) : p.slice(0, i); }
function mkdirs(E, p) { if (!p || /^[a-z]:\\?$/i.test(p)) return; mkdirs(E, parent(p)); if (!E.fs.has(p.toLowerCase())) E.fs.set(p.toLowerCase(), { path: p, dir: true, mtime: NOW - 30 * DAY }); }

// ---------- Erreurs ----------
class PSErr extends Error {}
class Saut extends Error {}
const err = (m) => { throw new PSErr(m); };

// ---------- Lexique ----------
const CMP = ['eq', 'ne', 'gt', 'lt', 'ge', 'le', 'like', 'notlike', 'match', 'notmatch', 'contains', 'notcontains', 'in', 'notin', 'and', 'or', 'not', 'replace', 'join', 'split'];
function lex(src) {
  const t = []; let i = 0;
  const push = (type, v, sp) => t.push({ type, v, sp });
  while (i < src.length) {
    const c = src[i]; const sp = i > 0 && /\s/.test(src[i - 1]);
    if (c === '\n' || c === ';') { push('nl', c, sp); i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '`' && src[i + 1] === '\n') { i += 2; continue; }
    if (c === "'") { let j = i + 1, s = ''; while (j < src.length) { if (src[j] === "'" && src[j + 1] === "'") { s += "'"; j += 2; continue; } if (src[j] === "'") break; s += src[j++]; } push('str', s, sp); i = j + 1; continue; }
    if (c === '"') { let j = i + 1, s = ''; while (j < src.length && src[j] !== '"') { if (src[j] === '`' && j + 1 < src.length) { const n = src[j + 1]; s += n === 'n' ? '\n' : n === 't' ? '\t' : n; j += 2; continue; } if (src[j] === '$' && src[j + 1] === '(') { let d = 0, k = j + 1; for (; k < src.length; k++) { if (src[k] === '(') d++; if (src[k] === ')' && --d === 0) break; } s += src.slice(j, k + 1); j = k + 1; continue; } s += src[j++]; } push('istr', s, sp); i = j + 1; continue; }
    if (c === '$' && src[i + 1] === '(') { push('sub', '$(', sp); i += 2; continue; }
    if (c === '@' && src[i + 1] === '(') { push('arr', '@(', sp); i += 2; continue; }
    if (c === '@' && src[i + 1] === '{') { push('hash', '@{', sp); i += 2; continue; }
    if (c === '$') { const m = src.slice(i + 1).match(/^(\{[^}]+\}|[A-Za-z_][\w:]*|_|\?)/); if (m) { push('var', m[1].replace(/[{}]/g, ''), sp); i += 1 + m[1].length; continue; } }
    if (c === '-' && /[A-Za-z]/.test(src[i + 1] || '') && (sp || i === 0 || /[\s(|{,;=]/.test(src[i - 1]))) { const m = src.slice(i + 1).match(/^[A-Za-z][\w]*/)[0]; const lo = m.toLowerCase().replace(/^c(?=(eq|ne|like|match)$)/, '').replace(/^i(?=(eq|ne|like|match)$)/, ''); if (src[i + 1 + m.length] === ':') { push('param', m, sp); push('colon', ':', false); i += 2 + m.length; continue; } push(CMP.includes(lo) ? 'op' : 'param', CMP.includes(lo) ? lo : m, sp); i += 1 + m.length; continue; }
    if (c === '.' && src[i + 1] === '.') { push('range', '..', sp); i += 2; continue; }
    if (/[0-9]/.test(c) && !/[A-Za-z_\\:]/.test(src[i - 1] || ' ')) { const m = src.slice(i).match(/^\d+(\.\d+)?(kb|mb|gb|tb)?(?![\w\\:.-])/i); if (m) { const u = { kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 }[(m[2] || '').toLowerCase()] || 1; push('num', parseFloat(m[0]) * u, sp); i += m[0].length; continue; } }
    if (t.length && t[t.length - 1].type === 'dot') { const m = src.slice(i).match(/^[A-Za-z_]\w*/); if (m) { push('word', m[0], sp); i += m[0].length; continue; } }
    if (c === '*' && (sp || i === 0) && (/[\w.*]/.test(src[i + 1] || '') || /\s|$/.test(src[i + 1] || ''))) { let j = i; while (j < src.length && !/[\s|;(){},'"]/.test(src[j])) j++; push('word', src.slice(i, j), sp); i = j; continue; }
    if (c === '/' && (sp || i === 0) && /[A-Za-z?]/.test(src[i + 1] || '')) { let j = i; while (j < src.length && !/[\s|;]/.test(src[j])) j++; push('word', src.slice(i, j), sp); i = j; continue; }
    if ('(){}[],|=+*/%!.'.includes(c)) { if (c === '+' && src[i + 1] === '=') { push('pluseq', '+=', sp); i += 2; continue; } if (c === '.' && (/[A-Za-z_'"]/.test(src[i + 1] || '')) && t.length && !sp && ['var', ')', ']', 'str', 'istr', 'word'].includes(t[t.length - 1].type === 'p' ? t[t.length - 1].v : t[t.length - 1].type)) { push('dot', '.', sp); i++; continue; } if (c === '.' && src[i + 1] !== '\\' && src[i + 1] !== '/') { push('p', c, sp); i++; continue; } if (c !== '.') { push('p', c, sp); i++; continue; } }
    if (c === '-') { push('p', '-', sp); i++; continue; }
    if (c === '&') { push('amp', '&', sp); i++; continue; }
    // mot nu : commande, argument, chemin…
    let j = i; while (j < src.length && !/[\s|;(){},'"\[\]]/.test(src[j]) && !(src[j] === '=' && j > i) && !(src[j] === '.' && src[j + 1] === '.' && j > i && src[j - 1] !== '\\')) j++;
    if (j === i) j = i + 1;
    push('word', src.slice(i, j), sp); i = j;
  }
  push('eof', null, true);
  return t;
}

// ---------- Analyse ----------
function parse(src) {
  const T = lex(src); let k = 0;
  const pk = (o = 0) => T[k + o]; const nx = () => T[k++];
  const is = (type, v) => pk().type === type && (v === undefined || pk().v === v || (typeof pk().v === 'string' && typeof v === 'string' && pk().v.toLowerCase() === v.toLowerCase()));
  const eat = (type, v) => { if (!is(type, v)) err(`Erreur de syntaxe : « ${v || type} » attendu près de « ${pk().v ?? 'la fin'} ».`); return nx(); };
  const skipNl = () => { while (is('nl')) nx(); };
  function stmts(end) { const out = []; skipNl(); while (!is('eof') && !(end && is('p', end))) { out.push(stmt()); skipNl(); } return out; }
  function block() { eat('p', '{'); const b = stmts('}'); eat('p', '}'); return b; }
  function stmt() {
    const w = pk().type === 'word' ? pk().v.toLowerCase() : '';
    if (w === 'foreach' && pk(1).type === 'p' && pk(1).v === '(') { nx(); eat('p', '('); const v = eat('var').v; eat('word', 'in'); const src = pipeline(); eat('p', ')'); skipNl(); return { k: 'foreach', v, src, body: block() }; }
    if (w === 'if') { nx(); const arms = []; eat('p', '('); const c = pipeline(); eat('p', ')'); skipNl(); arms.push([c, block()]); let els = null; for (;;) { const save = k; skipNl(); if (is('word', 'elseif')) { nx(); eat('p', '('); const c2 = pipeline(); eat('p', ')'); skipNl(); arms.push([c2, block()]); continue; } if (is('word', 'else')) { nx(); skipNl(); els = block(); } else k = save; break; } return { k: 'if', arms, els }; }
    if (w === 'while') { nx(); eat('p', '('); const c = pipeline(); eat('p', ')'); skipNl(); return { k: 'while', c, body: block() }; }
    if (w === 'do') { nx(); skipNl(); const body = block(); skipNl(); eat('word', 'while'); eat('p', '('); const c = pipeline(); eat('p', ')'); return { k: 'while', c, body, d: true }; }
    if (w === 'try') { nx(); skipNl(); const body = block(); skipNl(); eat('word', 'catch'); skipNl(); return { k: 'try', body, c: block() }; }
    if (w === 'throw') { nx(); return { k: 'throw', e: pipeline() }; }
    if (w === 'break' || w === 'continue') { nx(); return { k: w }; }
    if (w === 'param' && pk(1).type === 'p' && pk(1).v === '(') { nx(); eat('p', '('); const ps = []; skipNl(); while (!is('p', ')')) { while (is('p', '[')) { while (!is('p', ']')) nx(); nx(); } skipNl(); const v = eat('var').v; let def = null; if (is('p', '=')) { nx(); def = orExpr(); } ps.push({ v, def }); skipNl(); if (is('p', ',')) nx(); skipNl(); } eat('p', ')'); return { k: 'param', ps }; }
    if (w === 'return') { nx(); return { k: 'return', e: is('nl') || is('eof') || is('p', '}') ? null : pipeline() }; }
    if (pk().type === 'var' && (pk(1).type === 'pluseq' || (pk(1).type === 'p' && pk(1).v === '='))) { const v = nx().v; const op = nx().type === 'pluseq' ? '+=' : '='; return { k: 'set', v, op, e: pipeline() }; }
    return { k: 'pipe', p: pipeline() };
  }
  function pipeline() { const els = [element()]; while (is('p', '|')) { nx(); skipNl(); els.push(element()); } return { k: 'pipeline', els }; }
  function element() {
    if (is('amp')) { nx(); const name = pk().type === 'word' ? nx().v : String(valueArg()); return { k: 'cmd', name, args: args() }; }
    if (is('p', '%')) { nx(); return { k: 'cmd', name: 'ForEach-Object', args: args() }; }
    if (is('word') && !/^\d/.test(pk().v)) { const name = nx().v; return { k: 'cmd', name, args: args() }; }
    return { k: 'expr', e: arrayExpr() };
  }
  function args() { const a = []; while (!is('eof') && !is('nl') && !is('p', '|') && !is('p', ')') && !is('p', '}')) { if (is('param')) { const n = nx().v; if (is('colon')) { nx(); a.push({ n, v: argVal() }); } else a.push({ n }); continue; } if (is('op')) { a.push({ n: nx().v }); continue; } a.push({ v: argVal() }); } return a; }
  function argVal() { const first = valueArg(); if (is('p', ',')) { const arr = [first]; while (is('p', ',')) { nx(); arr.push(valueArg()); } return { k: 'list', items: arr }; } return first; }
  function valueArg() {
    const t = pk();
    if (t.type === 'word') { nx(); let w = t.v; while (pk().type === 'dot' || (pk().type === 'word' && !pk().sp)) w += nx().v; return { k: 'lit', v: w }; }
    if (t.type === 'p' && t.v === '{') return { k: 'sb', body: block() };
    if (t.type === 'p' && t.v === '*') { nx(); return { k: 'lit', v: '*' }; }
    if (t.type === 'p' && t.v === '-' ) { nx(); const n = valueArg(); return { k: 'neg', e: n }; }
    return postfix();
  }
  function arrayExpr() { const first = orExpr(); if (is('p', ',')) { const items = [first]; while (is('p', ',')) { nx(); items.push(orExpr()); } return { k: 'list', items }; } return first; }
  function orExpr() { let l = andExpr(); while (is('op', 'or')) { nx(); l = { k: 'bin', op: 'or', l, r: andExpr() }; } return l; }
  function andExpr() { let l = notExpr(); while (is('op', 'and')) { nx(); l = { k: 'bin', op: 'and', l, r: notExpr() }; } return l; }
  function notExpr() { if (is('op', 'not') || is('p', '!')) { nx(); return { k: 'not', e: notExpr() }; } return cmpExpr(); }
  function cmpExpr() { let l = rangeExpr(); while (is('op') && !['and', 'or', 'not'].includes(pk().v)) { const op = nx().v; l = { k: 'bin', op, l, r: rangeExpr() }; } return l; }
  function rangeExpr() { const l = addExpr(); if (is('range')) { nx(); return { k: 'range', l, r: addExpr() }; } return l; }
  function addExpr() { let l = mulExpr(); while (is('p', '+') || is('p', '-')) { const op = nx().v; l = { k: 'bin', op, l, r: mulExpr() }; } return l; }
  function mulExpr() { let l = unary(); while (is('p', '*') || is('word', '*') || is('p', '/') || is('p', '%')) { const op = nx().v; l = { k: 'bin', op, l, r: unary() }; } return l; }
  function unary() { if (is('p', '-')) { nx(); return { k: 'neg', e: unary() }; } if (is('p', '[') ) { nx(); let ty = ''; while (!is('p', ']')) ty += nx().v; nx(); if (is('nl') || is('eof') || is('p', ')')) return { k: 'lit', v: ty }; return { k: 'cast', ty: ty.toLowerCase(), e: unary() }; } return postfix(); }
  function postfix() {
    let e = primary();
    for (;;) {
      if (pk().type === 'dot') { nx(); const name = nx().v; if (is('p', '(') && !pk().sp) { nx(); const a = []; skipNl(); while (!is('p', ')')) { a.push(orExpr()); if (is('p', ',')) nx(); skipNl(); } nx(); e = { k: 'call', e, name, a }; } else e = { k: 'mem', e, name }; continue; }
      if (is('p', '[') && !pk().sp) { nx(); const i = arrayExpr(); eat('p', ']'); e = { k: 'idx', e, i }; continue; }
      break;
    }
    return e;
  }
  function primary() {
    const t = nx();
    if (t.type === 'num') return { k: 'lit', v: t.v };
    if (t.type === 'str') return { k: 'lit', v: t.v };
    if (t.type === 'istr') return { k: 'istr', v: t.v };
    if (t.type === 'var') return { k: 'var', v: t.v };
    if (t.type === 'p' && t.v === '(') { skipNl(); const p = pipeline(); skipNl(); eat('p', ')'); return { k: 'paren', p }; }
    if (t.type === 'sub' || t.type === 'arr') { const b = stmts(')'); eat('p', ')'); return { k: 'subx', b, arr: t.type === 'arr' }; }
    if (t.type === 'hash') { const items = []; skipNl(); while (!is('p', '}')) { const key = nx().v; eat('p', '='); items.push([String(key), arrayExpr()]); skipNl(); } eat('p', '}'); return { k: 'hash', items }; }
    if (t.type === 'p' && t.v === '{') { k--; return { k: 'sb', body: block() }; }
    if (t.type === 'word') return { k: 'lit', v: t.v };
    err(`Jeton inattendu « ${t.v ?? 'fin de ligne'} ».`);
  }
  const prog = stmts();
  if (!is('eof')) err(`Jeton inattendu « ${pk().v} ».`);
  return prog;
}

// ---------- Valeurs ----------
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x) && x.__t !== 'DateTime' && x.__t !== 'sb';
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const one = (a) => (a.length === 0 ? null : a.length === 1 ? a[0] : a);
const lc = (x) => String(x ?? '').toLowerCase();
export function str(x) {
  if (x == null) return '';
  if (x === true) return 'True'; if (x === false) return 'False';
  if (x.__t === 'DateTime') return new Date(x.v).toLocaleString('fr-FR');
  if (x.__t === 'SecureString') return 'System.Security.SecureString';
  if (x.__t === 'sb') return '{ … }';
  if (Array.isArray(x)) return x.map(str).join(' ');
  if (typeof x === 'number') return Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100).replace('.', ',');
  if (typeof x === 'object') return `@{${Object.keys(x).filter((k) => k !== '__t' && k !== '__h').map((k) => `${k}=${str(x[k])}`).join('; ')}}`;
  return String(x);
}
const num = (x) => (x?.__t === 'DateTime' ? x.v : typeof x === 'number' ? x : x === true ? 1 : x === false || x == null ? 0 : parseFloat(String(x).replace(',', '.')));
const truthy = (x) => (Array.isArray(x) ? x.length > 0 : !!x && x !== '0' && !(typeof x === 'string' && x === ''));
const wild = (p) => new RegExp('^' + String(p).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
function cmp(op, a, b) {
  if (Array.isArray(a) && !['contains', 'notcontains', 'join'].includes(op)) return a.filter((x) => cmp(op, x, b));
  const bothNum = typeof a === 'number' || a?.__t === 'DateTime';
  const A = bothNum ? num(a) : a, B = bothNum ? num(b) : b;
  switch (op) {
    case 'eq': return bothNum ? A === B : lc(A) === lc(B);
    case 'ne': return bothNum ? A !== B : lc(A) !== lc(B);
    case 'gt': return bothNum ? A > B : lc(A) > lc(B);
    case 'lt': return bothNum ? A < B : lc(A) < lc(B);
    case 'ge': return bothNum ? A >= B : lc(A) >= lc(B);
    case 'le': return bothNum ? A <= B : lc(A) <= lc(B);
    case 'like': return wild(b).test(str(a)); case 'notlike': return !wild(b).test(str(a));
    case 'match': return new RegExp(str(b), 'i').test(str(a)); case 'notmatch': return !new RegExp(str(b), 'i').test(str(a));
    case 'contains': return arr(a).some((x) => lc(x) === lc(b)); case 'notcontains': return !arr(a).some((x) => lc(x) === lc(b));
    case 'in': return arr(b).some((x) => lc(x) === lc(a)); case 'notin': return !arr(b).some((x) => lc(x) === lc(a));
    case 'replace': { const [f, t] = arr(b); return str(a).replace(new RegExp(str(f), 'gi'), str(t ?? '')); }
    case 'join': return arr(a).map(str).join(str(b));
    case 'split': return str(a).split(new RegExp(str(b)));
  }
  err(`Opérateur -${op} inconnu.`);
}
function getMem(o, name) {
  const n = lc(name);
  if (Array.isArray(o)) { if (n === 'count' || n === 'length') return o.length; return one(o.map((x) => getMem(x, name)).flat()); }
  if (o == null) return n === 'count' ? 0 : null;
  if (typeof o === 'string') { if (n === 'length') return o.length; return null; }
  if (o.__t === 'DateTime') { const d = new Date(o.v); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), dayofweek: d.toLocaleDateString('fr-FR', { weekday: 'long' }), date: D(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) }[n] ?? null; }
  if (typeof o === 'object') { const key = Object.keys(o).find((k) => k.toLowerCase() === n); if (key) return o[key]; return n === 'count' ? 1 : null; }
  return null;
}
function callMethod(o, name, a) {
  const n = lc(name);
  if (o?.__t === 'DateTime') { if (n === 'adddays') return D(o.v + num(a[0]) * DAY); if (n === 'addhours') return D(o.v + num(a[0]) * 3600000); if (n === 'tostring') return a[0] ? fmtDate(o, str(a[0])) : str(o); }
  if (typeof o === 'string') {
    const m = { toupper: () => o.toUpperCase(), tolower: () => o.toLowerCase(), trim: () => o.trim(), replace: () => o.split(str(a[0])).join(str(a[1])), split: () => o.split(str(a[0])), startswith: () => lc(o).startsWith(lc(a[0])), endswith: () => lc(o).endsWith(lc(a[0])), contains: () => o.includes(str(a[0])), substring: () => o.substr(num(a[0]), a[1] == null ? undefined : num(a[1])), tostring: () => o, padleft: () => o.padStart(num(a[0])) };
    if (m[n]) return m[n]();
  }
  if (typeof o === 'number' && n === 'tostring') return a[0] ? (str(a[0]).startsWith('N') ? o.toFixed(+str(a[0]).slice(1) || 0).replace('.', ',') : str(o)) : str(o);
  if (Array.isArray(o) && n === 'contains') return o.some((x) => lc(x) === lc(a[0]));
  err(`La méthode « ${name} » n’existe pas pour cet objet.`);
}
const fmtDate = (d, f) => { const x = new Date(d.v); const p = (n) => String(n).padStart(2, '0'); return f.replace('yyyy', x.getFullYear()).replace('MM', p(x.getMonth() + 1)).replace('dd', p(x.getDate())).replace('HH', p(x.getHours())).replace('mm', p(x.getMinutes())); };

// ---------- Affichage ----------
const DEF = { Service: ['Status', 'Name', 'DisplayName'], Process: ['Name', 'Id', 'CPU', 'WS'], ADUser: ['Name', 'SamAccountName', 'Enabled'], ADGroupMember: ['Name', 'SamAccountName'], ADComputer: ['Name', 'Enabled', 'OperatingSystem'], File: ['Mode', 'LastWriteTime', 'Length', 'Name'], Event: ['TimeCreated', 'Id', 'LevelDisplayName', 'Message'], Disk: ['DeviceID', 'Size', 'FreeSpace'], Ping: ['Address', 'Status', 'Latency'], Command: ['CommandType', 'Name', 'Source'], Member: ['Name', 'MemberType', 'Definition'], Measure: ['Count', 'Sum', 'Average', 'Maximum', 'Minimum', 'Property'], Group: ['Count', 'Name', 'Group'], Alias: ['CommandType', 'Name', 'Definition'], LocalUser: ['Name', 'Enabled', 'Description'] };
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
function table(rows, cols) {
  const cells = rows.map((r) => cols.map((c) => cut(str(c === 'Group' ? arr(getMem(r, c)).map((g) => g.Name || g.SamAccountName || str(g)).join(', ') : getMem(r, c)), 40)));
  const w = cols.map((c, i) => Math.max(c.length, ...cells.map((x) => x[i].length)));
  const line = (a) => a.map((x, i) => x.padEnd(w[i])).join(' ').trimEnd();
  return '\n' + [line(cols), line(cols.map((c, i) => '-'.repeat(w[i]))), ...cells.map(line)].join('\n') + '\n';
}
const list = (rows, cols) => '\n' + rows.map((r) => { const cs = cols || Object.keys(r).filter((k) => !k.startsWith('__')); const w = Math.max(...cs.map((c) => c.length)); return cs.map((c) => `${c.padEnd(w)} : ${str(getMem(r, c))}`).join('\n'); }).join('\n\n') + '\n';
const colsOf = (r) => r.__h || DEF[r.__t] || Object.keys(r).filter((k) => !k.startsWith('__'));
export function render(out) {
  let s = ''; let i = 0; const a = arr(out);
  while (i < a.length) {
    const x = a[i];
    if (x && x.__fmt != null) { s += x.__fmt; i++; continue; }
    if (isObj(x)) { let j = i; const ty = x.__t || JSON.stringify(colsOf(x)); while (j < a.length && isObj(a[j]) && (a[j].__t || JSON.stringify(colsOf(a[j]))) === ty) j++; const rows = a.slice(i, j); const cols = colsOf(x); s += x.__t === 'ADUser' || (cols.length > 5 && !DEF[x.__t]) ? list(rows, cols) : table(rows, cols); i = j; continue; }
    s += str(x) + '\n'; i++;
  }
  return s;
}

// ---------- Aide ----------
const HELP = {
  'get-help': ['Affiche l’aide d’une commande.', 'Get-Help Get-Service -Examples'],
  'get-command': ['Liste les commandes. -Verb, -Noun ou un nom avec des *.', 'Get-Command -Noun Service   ·   Get-Command *user*'],
  'get-member': ['Montre les propriétés (et méthodes) des objets qui arrivent par le pipeline.', 'Get-Service | Get-Member'],
  'get-service': ['Liste les services Windows. -Name accepte des *.', 'Get-Service -Name Spool*'],
  'start-service': ['Démarre un service.', 'Start-Service -Name Spooler'], 'stop-service': ['Arrête un service.', 'Stop-Service -Name Spooler'], 'restart-service': ['Redémarre un service.', 'Restart-Service -Name Spooler'], 'set-service': ['Change le type de démarrage.', 'Set-Service -Name wuauserv -StartupType Automatic'],
  'get-process': ['Liste les programmes en cours.', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 5'], 'stop-process': ['Arrête un programme.', 'Stop-Process -Name notepad'],
  'where-object': ['Filtre : ne garde que les objets qui respectent la condition. $_ = l’objet en cours.', "Get-Service | Where-Object { $_.Status -eq 'Running' }"],
  'select-object': ['Choisit des propriétés, ou les premiers / derniers objets.', 'Get-Process | Select-Object Name, CPU -First 3'],
  'sort-object': ['Trie les objets.', 'Get-Process | Sort-Object WS -Descending'],
  'measure-object': ['Compte, additionne, fait la moyenne.', 'Get-ChildItem C:\\Logs | Measure-Object -Property Length -Sum'],
  'group-object': ['Regroupe par valeur d’une propriété.', 'Get-ADUser -Filter * -Properties Department | Group-Object Department'],
  'foreach-object': ['Fait quelque chose pour chaque objet du pipeline.', "Import-Csv C:\\Scripts\\liste.csv | ForEach-Object { $_.Nom }"],
  'get-childitem': ['Liste les fichiers et dossiers (dir, ls). -Recurse, -Filter.', 'Get-ChildItem C:\\Logs -Filter *.log'],
  'get-content': ['Lit un fichier texte.', 'Get-Content C:\\Scripts\\serveurs.txt'], 'set-content': ['Écrit dans un fichier (remplace).', "Set-Content -Path C:\\Temp\\a.txt -Value 'bonjour'"], 'out-file': ['Envoie le résultat dans un fichier.', 'Get-Service | Out-File C:\\Temp\\services.txt'],
  'import-csv': ['Lit un fichier CSV : chaque ligne devient un objet.', 'Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ";"'], 'export-csv': ['Écrit des objets dans un CSV.', 'Get-Process | Export-Csv C:\\Temp\\p.csv -NoTypeInformation -Delimiter ";"'],
  'get-aduser': ['Cherche des comptes Active Directory. -Identity ou -Filter. -Properties pour plus d’infos.', "Get-ADUser -Filter \"Department -eq 'Compta'\" -Properties Department"],
  'new-aduser': ['Crée un compte AD.', 'New-ADUser -Name "Léa Petit" -GivenName Léa -Surname Petit -SamAccountName lpetit -AccountPassword $mdp -Enabled $true'],
  'set-aduser': ['Modifie un compte AD.', 'Set-ADUser -Identity lpetit -Department Compta'], 'unlock-adaccount': ['Déverrouille un compte.', 'Unlock-ADAccount -Identity lpetit'], 'disable-adaccount': ['Désactive un compte.', 'Disable-ADAccount -Identity lpetit'],
  'search-adaccount': ['Cherche les comptes verrouillés, désactivés ou inactifs.', 'Search-ADAccount -LockedOut -UsersOnly'], 'add-adgroupmember': ['Ajoute des membres à un groupe.', 'Add-ADGroupMember -Identity GG_Compta -Members lpetit'], 'get-adgroupmember': ['Liste les membres d’un groupe.', 'Get-ADGroupMember -Identity GG_Compta'],
  'get-winevent': ['Lit les journaux d’événements.', "Get-WinEvent -LogName System -MaxEvents 20"], 'test-connection': ['Le « ping » de PowerShell.', 'Test-Connection SRV-FIC01 -Count 2'], 'test-netconnection': ['Teste un port réseau.', 'Test-NetConnection SRV-FIC01 -Port 445'],
  'invoke-command': ['Lance des commandes sur d’autres ordinateurs.', 'Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { Get-Service Spooler }'], 'enter-pssession': ['Ouvre une session à distance (Exit-PSSession pour sortir).', 'Enter-PSSession -ComputerName SRV-FIC01'],
  'get-executionpolicy': ['Affiche la stratégie d’exécution des scripts.', 'Get-ExecutionPolicy'], 'set-executionpolicy': ['Change la stratégie d’exécution des scripts.', 'Set-ExecutionPolicy RemoteSigned'],
  'get-ciminstance': ['Interroge Windows (disques, système…).', 'Get-CimInstance Win32_LogicalDisk'], 'write-host': ['Affiche du texte.', 'Write-Host "Bonjour"'], 'get-date': ['La date et l’heure.', '(Get-Date).AddDays(-30)'],
};
const PARTS = ['Item', 'Object', 'Service', 'Process', 'Content', 'Location', 'Path', 'Policy', 'Instance', 'Event', 'Connection', 'Session', 'Member', 'Account', 'Group', 'User', 'Computer', 'Host', 'Date', 'Help', 'Command', 'Alias', 'String', 'Feature', 'Table', 'List', 'Output', 'Remoting', 'Password'];
export const cap = (x) => x.split('-').map((s) => { let t = s.charAt(0).toUpperCase() + s.slice(1); for (const p of PARTS) t = t.replace(new RegExp('(?<=.)' + p.toLowerCase()), p); return t.replace(/^Ad(?=[A-Z])/, 'AD').replace(/^Ps(?=[A-Z])/, 'PS').replace('Childitem', 'ChildItem').replace('Ciminstance', 'CimInstance').replace('Winevent', 'WinEvent').replace('Netconnection', 'NetConnection').replace('Executionpolicy', 'ExecutionPolicy').replace('Securestring', 'SecureString').replace('Csv', 'Csv').replace(/^Foreach/, 'ForEach').replace(/^Convertto/, 'ConvertTo'); }).join('-');
const ALIAS = { '?': 'where-object', where: 'where-object', '%': 'foreach-object', foreach: 'foreach-object', select: 'select-object', sort: 'sort-object', measure: 'measure-object', group: 'group-object', ft: 'format-table', fl: 'format-list', gci: 'get-childitem', ls: 'get-childitem', dir: 'get-childitem', cat: 'get-content', type: 'get-content', gc: 'get-content', cd: 'set-location', sl: 'set-location', pwd: 'get-location', gl: 'get-location', cls: 'clear-host', clear: 'clear-host', echo: 'write-output', gsv: 'get-service', gps: 'get-process', ps: 'get-process', kill: 'stop-process', gm: 'get-member', copy: 'copy-item', cp: 'copy-item', move: 'move-item', mv: 'move-item', del: 'remove-item', rm: 'remove-item', ren: 'rename-item', md: 'mkdir', ipcsv: 'import-csv', epcsv: 'export-csv', icm: 'invoke-command', etsn: 'enter-pssession', exsn: 'exit-pssession', help: 'get-help', man: 'get-help', gcm: 'get-command', ping: 'test-connection' };

// ---------- Le moteur ----------
export function psEngine({ S, E, ext = null }) {
  const used = [];
  const scope = [E.vars];
  const getVar = (n) => { const l = lc(n); if (l === 'true') return true; if (l === 'false') return false; if (l === 'null') return null; for (let i = scope.length - 1; i >= 0; i--) if (l in scope[i]) return scope[i][l]; if (l === 'env:computername') return cur().host; if (l === 'env:username') return E.user; if (l === 'pwd') return E.cwd; return null; };
  const setVar = (n, v) => { const l = lc(n); for (let i = scope.length - 1; i >= 0; i--) if (l in scope[i]) { scope[i][l] = v; return; } scope[scope.length - 1][l] = v; };
  const cur = () => E.remote || E; // l'ordinateur où l'on travaille (session distante ou local)
  const pathOf = (p) => { p = str(p).replace(/\//g, '\\'); if (!p || p === '.') return E.cwd; if (E.unix && p.startsWith('\\')) p = 'C:' + p; if (E.unix && p.startsWith('~')) p = 'C:\\home\\admin' + p.slice(1); if (p.startsWith('.\\')) p = E.cwd + p.slice(1); else if (p === '..') p = parent(E.cwd); else if (!/^[a-z]:/i.test(p)) p = E.cwd + '\\' + p; return norm(p); };
  const fsGet = (p) => E.fs.get(pathOf(p).toLowerCase());
  const fileObj = (f) => ({ __t: 'File', Mode: f.dir ? 'd-----' : '-a----', LastWriteTime: D(f.mtime), Length: f.dir ? null : (f.content || '').length, Name: f.path.split('\\').pop(), FullName: f.path, Extension: f.dir ? '' : (f.path.match(/\.[^.\\]+$/) || [''])[0], DirectoryName: parent(f.path), PSIsContainer: f.dir });

  async function evalE(n, io) {
    switch (n.k) {
      case 'lit': return n.v;
      case 'istr': return await interp(n.v, io);
      case 'var': return getVar(n.v);
      case 'paren': return one(await runPipe(n.p, io));
      case 'subx': { const r = []; for (const s of n.b) r.push(...arr(await runStmt(s, io))); return n.arr ? r : one(r); }
      case 'list': { const r = []; for (const x of n.items) r.push(await evalE(x, io)); return r; }
      case 'hash': { const o = { __t: null }; for (const [key, v] of n.items) o[key] = await evalE(v, io); delete o.__t; o.__hash = true; return o; }
      case 'sb': return { __t: 'sb', body: n.body };
      case 'neg': return -num(await evalE(n.e, io));
      case 'not': return !truthy(await evalE(n.e, io));
      case 'cast': { const v = await evalE(n.e, io); if (n.ty === 'int') return Math.round(num(v)); if (n.ty === 'string') return str(v); if (n.ty === 'datetime') return D(str(v)); if (n.ty === 'array') return arr(v); return v; }
      case 'range': { const a = num(await evalE(n.l, io)), b = num(await evalE(n.r, io)); const r = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) r.push(i); return r; }
      case 'mem': return getMem(await evalE(n.e, io), n.name);
      case 'idx': { const o = await evalE(n.e, io); const i = num(await evalE(n.i, io)); const a = arr(o); return a[i < 0 ? a.length + i : i] ?? null; }
      case 'call': { const o = await evalE(n.e, io); const a = []; for (const x of n.a) a.push(await evalE(x, io)); return callMethod(o, n.name, a); }
      case 'bin': {
        if (n.op === 'and') return truthy(await evalE(n.l, io)) && truthy(await evalE(n.r, io));
        if (n.op === 'or') return truthy(await evalE(n.l, io)) || truthy(await evalE(n.r, io));
        const l = await evalE(n.l, io), r = await evalE(n.r, io);
        if (n.op === '+') { if (Array.isArray(l)) return [...l, ...arr(r)]; if (l?.__t === 'DateTime') return D(l.v + num(r)); if (typeof l === 'string') return l + str(r); return num(l) + num(r); }
        if (n.op === '-') { if (l?.__t === 'DateTime' && r?.__t === 'DateTime') return { __t: 'TimeSpan', Days: Math.floor((l.v - r.v) / DAY), TotalDays: (l.v - r.v) / DAY }; return num(l) - num(r); }
        if (n.op === '*') return typeof l === 'string' ? l.repeat(num(r)) : num(l) * num(r);
        if (n.op === '/') return num(l) / num(r);
        if (n.op === '%') return num(l) % num(r);
        return cmp(n.op, l, r);
      }
    }
    err('Expression inconnue.');
  }
  async function interp(s, io) {
    let out = '', i = 0;
    while (i < s.length) {
      if (s[i] === '$' && s[i + 1] === '(') { let d = 0, k = i + 1; for (; k < s.length; k++) { if (s[k] === '(') d++; if (s[k] === ')' && --d === 0) break; } const prog = parse(s.slice(i + 2, k)); const r = []; for (const st of prog) r.push(...arr(await runStmt(st, io))); out += str(one(r)); i = k + 1; continue; }
      if (s[i] === '$') { const m = s.slice(i + 1).match(/^(\{[^}]+\}|[A-Za-z_][\w:]*|_)/); if (m) { out += str(getVar(m[1].replace(/[{}]/g, ''))); i += 1 + m[1].length; continue; } }
      out += s[i++];
    }
    return out;
  }
  async function sbRun(sb, item, io) { scope.push({ _: item, psitem: item }); try { const r = []; for (const s of sb.body) r.push(...arr(await runStmt(s, io))); return one(r); } finally { scope.pop(); } }
  async function corps(L, r, io) { try { for (const b of L) r.push(...arr(await runStmt(b, io))); return false; } catch (e) { if (e instanceof Saut) { r.push(...(e.out || [])); return e.message === 'break'; } throw e; } }
  async function bloc(L, io) { const r = []; try { for (const b of L) r.push(...arr(await runStmt(b, io))); } catch (e) { if (e instanceof Saut) e.out = [...r, ...(e.out || [])]; throw e; } return r; }
  async function runStmt(s, io) {
    if (s.k === 'set') { let v = one(await runPipe(s.e, io)); if (s.op === '+=') { const o = getVar(s.v); v = Array.isArray(o) ? [...o, ...arr(v)] : typeof o === 'string' ? o + str(v) : o == null ? v : num(o) + num(v); } setVar(s.v, v); return []; }
    if (s.k === 'pipe') return await runPipe(s.p, io);
    if (s.k === 'foreach') { const src = arr(one(await runPipe(s.src, io))); const r = []; for (const x of src) { setVar(s.v, x); if (await corps(s.body, r, io)) break; } return r; }
    if (s.k === 'while') { const r = []; let n = 0; for (;;) { if (!(s.d && !n) && !truthy(one(await runPipe(s.c, io)))) break; if (++n > 60) err('Boucle arrêtée après 60 tours : la condition ne devient jamais fausse.'); if (await corps(s.body, r, io)) break; } return r; }
    if (s.k === 'try') { let r = []; try { r = await bloc(s.body, io); } catch (e) { if (!(e instanceof PSErr)) throw e; scope.push({ _: { Exception: { Message: e.message.split('\n')[0].replace(/^[\w-]+: /, ''), Response: e.web ? { StatusCode: e.web, RetryAfter: e.apres } : null, __h: ['Message'] }, ErrorDetails: { Message: e.message.split('\n').slice(1).join('\n') }, __h: ['Exception'] } }); try { r = await bloc(s.c, io); } finally { scope.pop(); } } return r; }
    if (s.k === 'throw') err(str(one(await runPipe(s.e, io))));
    if (s.k === 'break' || s.k === 'continue') throw new Saut(s.k);
    if (s.k === 'if') { for (const [c, b] of s.arms) if (truthy(one(await runPipe(c, io)))) return bloc(b, io); return s.els ? bloc(s.els, io) : []; }
    if (s.k === 'param') return [];
    if (s.k === 'return') return s.e ? await runPipe(s.e, io) : [];
    return [];
  }
  async function runPipe(p, io) {
    let data = null;
    for (let i = 0; i < p.els.length; i++) {
      const el = p.els[i];
      if (el.k === 'expr') { if (i > 0) err('Les expressions ne sont autorisées qu’en premier élément d’un pipeline.'); const v = await evalE(el.e, io); data = Array.isArray(v) ? v : v == null ? [] : [v]; continue; }
      data = await runCmd(el, data, io);
    }
    return data || [];
  }
  async function bind(el, io) {
    const named = {}, pos = [];
    for (let i = 0; i < el.args.length; i++) {
      const a = el.args[i];
      if (a.n !== undefined) { const key = lc(a.n); if (a.v !== undefined) named[key] = await evalE(a.v, io); else { const nxt = el.args[i + 1]; if (nxt && nxt.n === undefined && !FLAGS.has(key)) { named[key] = await evalE(nxt.v, io); i++; } else named[key] = true; } continue; }
      pos.push(await evalE(a.v, io));
    }
    const g = (names, p) => { for (const n of [].concat(names)) if (n in named) return named[n]; return p === undefined ? undefined : pos[p]; };
    return { named, pos, g, has: (n) => [].concat(n).some((x) => x in named) };
  }
  const FLAGS = new Set(['recurse', 'force', 'descending', 'unique', 'notypeinformation', 'append', 'sum', 'average', 'maximum', 'minimum', 'examples', 'detailed', 'full', 'lockedout', 'accountdisabled', 'accountinactive', 'usersonly', 'file', 'directory', 'quiet', 'passthru', 'autosize', 'wait', 'whatif', 'confirm', 'asplaintext', 'assecurestring', 'includemanagementtools', 'restart', 'createptr', 'softlimit', 'acceptall', 'autoreboot', 'installdns', 'list', 'noprofile', 'informationlevel']);
  async function runScript(path, args, io, via = 'script') {
    const f = fsGet(path); const p = pathOf(path);
    if (!f || f.dir) { S.emit('ps-script', { path: p, ok: false, why: 'missing' }); err(`Le terme « ${path} » n’est pas reconnu comme nom d’applet de commande, fonction, fichier de script ou programme exécutable. Vérifie l’orthographe du nom et le chemin.`); }
    if (lc(E.policy) === 'restricted' || (lc(E.policy) === 'allsigned')) { S.emit('ps-script', { path: p, ok: false, why: 'policy' }); err(`Impossible de charger le fichier ${p}, car l’exécution de scripts est désactivée sur ce système (stratégie d’exécution : ${E.policy}). Pour plus d’informations : Get-Help about_Execution_Policies.`); }
    const prog = parse(f.content || '');
    const sc = {}; const prm = prog.find((s) => s.k === 'param');
    if (prm) { for (const pp of prm.ps) { const key = lc(pp.v); const given = Object.keys(args.named).find((k) => key.startsWith(k) && k.length > 0); sc[key] = given !== undefined ? args.named[given] : pp.def ? await evalE(pp.def, io) : null; } let i = 0; for (const pp of prm.ps) if (!Object.keys(args.named).some((k) => lc(pp.v).startsWith(k)) && args.pos[i] !== undefined) sc[lc(pp.v)] = args.pos[i++]; }
    scope.push(sc); const out = []; E.inScript = (E.inScript || 0) + 1;
    try { for (const s of prog) { if (s.k === 'return') { out.push(...arr(await runStmt(s, io))); break; } const r = await runStmt(s, io); out.push(...arr(r)); } } finally { scope.pop(); E.inScript--; }
    S.emit('ps-script', { path: p, ok: true, args: sc, via }); return out;
  }
  const props = (o) => Object.keys(o).filter((k) => !k.startsWith('__'));
  const pick = (o, names) => { const r = { __h: [] }; for (const n of names) { if (n && n.__hash) { const label = n.Name ?? n.N ?? n.Label ?? n.L ?? n.n ?? n.l; const ex = n.Expression ?? n.E ?? n.e; r[str(label)] = null; r.__pend = (r.__pend || []).concat([[str(label), ex]]); r.__h.push(str(label)); continue; } const k = props(o).find((x) => x.toLowerCase() === lc(n)) || str(n); r[k] = getMem(o, n); r.__h.push(k); } return r; };
  const filterAD = (f) => {
    if (!f || str(f).trim() === '*') return () => true;
    const parts = str(f).split(/\s+-and\s+/i).map((c) => c.match(/^\s*(\w+)\s+-(eq|ne|like|notlike|gt|lt)\s+["']?([^"']*)["']?\s*$/i));
    if (parts.some((m) => !m)) err(`Get-ADUser : le filtre « ${f} » n’est pas valide. Exemple : -Filter "Department -eq 'Compta'"`);
    return (u) => parts.every(([, p, op, v]) => { const val = getMem(u, p); const vv = /^\$true$/i.test(v) ? true : /^\$false$/i.test(v) ? false : v; return typeof vv === 'boolean' ? (op.toLowerCase() === 'eq' ? val === vv : val !== vv) : cmp(op.toLowerCase(), val, vv); });
  };
  const adView = (u, propsArg) => { const all = propsArg && arr(propsArg).some((p) => str(p) === '*'); const extra = all ? Object.keys(u).filter((k) => !k.startsWith('__')) : arr(propsArg).map((p) => Object.keys(u).find((k) => lc(k) === lc(p))).filter(Boolean); const o = { __t: 'ADUser', __ref: u }; for (const k of [...AD_DEFAULT, ...extra]) o[k] = u[k]; o.__h = [...AD_DEFAULT, ...extra.filter((k) => !AD_DEFAULT.includes(k))]; return o; };
  const findUser = (id) => { const v = id?.__ref || id; const s = lc(v?.SamAccountName ?? v); const u = E.users.find((x) => lc(x.SamAccountName) === s || lc(x.Name) === s || lc(x.DistinguishedName) === s || lc(x.UserPrincipalName) === s); if (!u) err(`Impossible de trouver un objet avec l’identité « ${str(v?.SamAccountName ?? v)} » sous « DC=entreprise,DC=local ».`); return u; };
  const svcFind = (n, host = cur()) => { const s = host.services.find((x) => lc(x.Name) === lc(n) || lc(x.DisplayName) === lc(n)); if (!s) err(`Impossible de trouver un service assorti du nom « ${n} ». (Get-Service liste les services.)`); return s; };
  const comp = (n) => { const c = E.computers.find((x) => lc(x.host) === lc(n) || lc(x.host.split('.')[0]) === lc(n)); return c; };

  async function runCmd(el, input, io) {
    let name = lc(el.name); name = ALIAS[name] || name;
    if (/\.ps1$/i.test(name) || /^[.a-z]:?\\/i.test(el.name) && /\.ps1$/i.test(el.name)) { const a = await bind(el, io); used.push('script'); return await runScript(el.name, a, io); }
    used.push(name);
    const a = await bind(el, io); const inp = input || [];
    const H = cur();
    const each = async (sb, x) => sbRun(sb, x, io);
    if (ext) { let r; try { r = await ext(name, a, inp, io); } catch (e) { if (e instanceof PSErr) throw e; const x = new PSErr(e.message); x.web = e.web; x.apres = e.apres; throw x; } if (r !== undefined) return r; }
    switch (name) {
      case 'get-help': { const c = lc(ALIAS[lc(a.g('name', 0))] || a.g('name', 0) || ''); if (!c) return [{ __fmt: '\nGet-Help <commande> affiche l’aide. Exemples :\n  Get-Help Get-Service\n  Get-Help Get-ADUser -Examples\n  Get-Command *service*\n' }]; const hh = HELP[c]; if (!hh) return [{ __fmt: `\nAucune aide trouvée pour « ${a.g('name', 0)} ». Essaie Get-Command *${a.g('name', 0)}*.\n` }]; const nm = cap(c); return [{ __fmt: `\nNOM\n    ${nm}\n\nRÉSUMÉ\n    ${hh[0]}\n\n${a.has(['examples', 'detailed', 'full']) ? `EXEMPLE\n    PS C:\\> ${hh[1]}\n` : `REMARQUES\n    Pour voir des exemples : Get-Help ${nm} -Examples\n`}` }]; }
      case 'get-command': { const v = lc(a.g('verb')), n = lc(a.g('noun')), pat = a.g('name', 0), mod = lc(a.g('module')); const names = [...Object.keys(HELP), 'get-location', 'set-location', 'new-item', 'remove-item', 'copy-item', 'move-item', 'rename-item', 'test-path', 'add-content', 'format-table', 'format-list', 'write-output', 'get-alias', 'convertto-securestring', 'get-localuser', 'enable-adaccount', 'get-adcomputer', 'get-adgroup', 'exit-pssession', 'clear-host', 'get-eventlog']; const ad = (x) => /-ad/.test(x) || x === 'search-adaccount'; const r = names.filter((x) => (!v || x.split('-')[0] === v) && (!n || x.split('-').slice(1).join('-') === n) && (!pat || arr(pat).some((p) => wild(p).test(x))) && (!mod || (mod === 'activedirectory' ? ad(x) : true))).sort().map((x) => ({ __t: 'Command', CommandType: 'Cmdlet', Name: cap(x), Source: ad(x) ? 'ActiveDirectory' : /service|process|item|content|location|path/.test(x) ? 'Microsoft.PowerShell.Management' : 'Microsoft.PowerShell.Utility' })); return r; }
      case 'get-alias': return Object.entries(ALIAS).filter(([k]) => !a.g('name', 0) || wild(a.g('name', 0)).test(k)).map(([k, v]) => ({ __t: 'Alias', CommandType: 'Alias', Name: k, Definition: cap(v) }));
      case 'get-member': { if (!inp.length) err('Get-Member : aucun objet reçu. Utilise-le après un | (exemple : Get-Service | Get-Member).'); const x = inp[0]; const ty = x?.__t ? { Service: 'System.ServiceProcess.ServiceController', Process: 'System.Diagnostics.Process', ADUser: 'Microsoft.ActiveDirectory.Management.ADUser', File: 'System.IO.FileInfo', Event: 'System.Diagnostics.Eventing.Reader.EventLogRecord', DateTime: 'System.DateTime' }[x.__t] || x.__t : typeof x === 'string' ? 'System.String' : typeof x === 'number' ? 'System.Int32' : 'System.Management.Automation.PSCustomObject'; const m = typeof x === 'string' ? ['Length', 'ToUpper()', 'ToLower()', 'Replace()', 'Split()', 'Trim()'].map((p) => ({ __t: 'Member', Name: p.replace('()', ''), MemberType: p.endsWith(')') ? 'Method' : 'Property', Definition: p })) : props(x).map((p) => ({ __t: 'Member', Name: p, MemberType: 'Property', Definition: `${typeof x[p] === 'number' ? 'int' : typeof x[p] === 'boolean' ? 'bool' : x[p]?.__t === 'DateTime' ? 'datetime' : 'string'} ${p} {get;}` })); if (x?.__t === 'Service') m.push(...['Start', 'Stop'].map((p) => ({ __t: 'Member', Name: p, MemberType: 'Method', Definition: `void ${p}()` }))); return [{ __fmt: `\n   TypeName : ${ty}\n` }, ...m]; }
      case 'where-object': { const sb = a.g(['filterscript'], 0); if (sb?.__t === 'sb') { const r = []; for (const x of inp) if (truthy(await each(sb, x))) r.push(x); return r; } const prop = a.pos[0]; const opk = ['eq', 'ne', 'gt', 'lt', 'ge', 'le', 'like', 'notlike', 'match', 'notmatch', 'contains', 'in'].find((o) => o in a.named); if (prop == null) err('Where-Object : il faut une condition, par exemple { $_.Status -eq "Running" }.'); if (!opk) return inp.filter((x) => truthy(getMem(x, prop))); const val = a.named[opk] === true && a.pos.length > 1 ? a.pos[1] : a.named[opk]; return inp.filter((x) => truthy(cmp(opk, getMem(x, prop), val))); }
      case 'foreach-object': { const sb = a.g(['process'], 0); const r = []; if (sb?.__t === 'sb') { for (const x of inp) r.push(...arr(await each(sb, x))); return r; } if (sb != null) return inp.map((x) => getMem(x, sb)); err('ForEach-Object : il faut un bloc { }.'); }
      case 'select-object': { let r = inp; const ex = a.g('expandproperty'); if (ex != null) return inp.flatMap((x) => arr(getMem(x, ex))); const pr = a.g('property', 0); if (pr != null) { const names = arr(pr); r = []; for (const x of inp) { const o = pick(x, names); for (const [label, sb] of o.__pend || []) o[label] = sb?.__t === 'sb' ? await each(sb, x) : getMem(x, sb); delete o.__pend; r.push(o); } } if (a.has('unique')) { const seen = new Set(); r = r.filter((x) => { const k2 = isObj(x) ? JSON.stringify(props(x).map((p) => str(x[p]))) : lc(x); if (seen.has(k2)) return false; seen.add(k2); return true; }); } const f = a.g('first'), l = a.g('last'), sk = a.g('skip'); if (sk != null) r = r.slice(num(sk)); if (f != null) r = r.slice(0, num(f)); if (l != null) r = r.slice(-num(l)); return r; }
      case 'sort-object': { const pr = a.g('property', 0); const keyf = (x) => (pr == null ? x : getMem(x, pr)); const r = [...inp].sort((x, y) => { const A = keyf(x), B = keyf(y); const n1 = typeof A === 'number' || A?.__t === 'DateTime'; return n1 ? num(A) - num(B) : lc(str(A)).localeCompare(lc(str(B)), 'fr'); }); if (a.has('descending')) r.reverse(); if (a.has('unique')) return r.filter((x, i) => i === 0 || str(keyf(x)) !== str(keyf(r[i - 1]))); return r; }
      case 'measure-object': { const pr = a.g('property', 0); const vals = pr == null ? inp : inp.map((x) => getMem(x, pr)); const nums = vals.map(num).filter((x) => !isNaN(x)); const o = { __t: 'Measure', Count: inp.length, Average: a.has('average') ? nums.reduce((s, x) => s + x, 0) / (nums.length || 1) : null, Sum: a.has('sum') ? nums.reduce((s, x) => s + x, 0) : null, Maximum: a.has('maximum') ? Math.max(...nums) : null, Minimum: a.has('minimum') ? Math.min(...nums) : null, Property: pr == null ? '' : str(pr) }; return [o]; }
      case 'group-object': { const pr = a.g('property', 0); const m = new Map(); for (const x of inp) { const k2 = str(getMem(x, pr)); if (!m.has(lc(k2))) m.set(lc(k2), { __t: 'Group', Count: 0, Name: k2, Group: [] }); const gr = m.get(lc(k2)); gr.Count++; gr.Group.push(x); } return [...m.values()].sort((x, y) => x.Name.localeCompare(y.Name, 'fr')); }
      case 'format-table': { const pr = a.g('property', 0); if (!inp.length) return []; const cols = pr != null ? arr(pr).map(str) : colsOf(inp[0]); return [{ __fmt: table(inp.filter(isObj), cols) }]; }
      case 'format-list': { const pr = a.g('property', 0); if (!inp.length) return []; const cols = pr == null || arr(pr).some((p) => str(p) === '*') ? (pr == null ? colsOf(inp[0]) : null) : arr(pr).map(str); return [{ __fmt: list(inp.filter(isObj), cols) }]; }
      case 'out-gridview': err('Out-GridView ouvre une fenêtre graphique qui n’existe pas dans ce simulateur : utilise Format-Table ou Export-Csv.');
      case 'write-host': { io.print(arr(a.g('object', 0) ?? a.pos).map(str).join(' ') + '\n'); return []; }
      case 'write-output': return arr(a.g('inputobject', 0) ?? a.pos);
      case 'clear-host': io.clear(); return [];
      case 'get-date': { const d = a.g('date', 0); return [d ? D(str(d)) : D(NOW)]; }
      case 'get-location': return [{ __t: 'PathInfo', Path: E.cwd }];
      case 'set-location': { const p = pathOf(a.g('path', 0) ?? 'C:\\'); const f = E.fs.get(p.toLowerCase()); if (!/^[a-z]:\\$/i.test(p) && (!f || !f.dir)) err(`Impossible de trouver le chemin d’accès « ${p} », car il n’existe pas.`); E.cwd = p; io.setPrompt?.(`PS ${p}>`); return []; }
      case 'get-childitem': { const p0 = a.g(['path', 'literalpath'], 0); let base = p0 == null ? E.cwd : str(p0); let pat = a.g('filter') ?? a.g('include'); if (/[*?]/.test(base.split('\\').pop())) { pat = base.split('\\').pop(); base = base.split('\\').slice(0, -1).join('\\') || E.cwd; } const bp = pathOf(base); const bf = E.fs.get(bp.toLowerCase()); if (!/^[a-z]:\\$/i.test(bp) && !bf) err(`Get-ChildItem : impossible de trouver le chemin d’accès « ${bp} », car il n’existe pas.`); const pre = bp.toLowerCase().replace(/\\$/, '') + '\\'; const items = [...E.fs.values()].filter((f) => f.path.toLowerCase().startsWith(pre) && (a.has('recurse') || !f.path.slice(pre.length).includes('\\'))).filter((f) => !pat || wild(pat).test(f.path.split('\\').pop())).filter((f) => (!a.has('file') || !f.dir) && (!a.has('directory') || f.dir)).sort((x, y) => (y.dir - x.dir) || x.path.localeCompare(y.path)); return items.map(fileObj); }
      case 'test-path': return [!!fsGet(a.g('path', 0)) || /^[a-z]:\\?$/i.test(str(a.g('path', 0)))];
      case 'new-item': case 'mkdir': { let p = a.g('path', 0); const nm = a.g('name'); if (nm) p = str(p) + '\\' + str(nm); const ty = lc(a.g('itemtype') ?? (name === 'mkdir' ? 'directory' : 'file')); const pp = pathOf(p); if (E.fs.has(pp.toLowerCase()) && !a.has('force')) err(`New-Item : un élément portant le nom « ${pp} » existe déjà.`); if (ty === 'directory') addDir(E, pp); else addFile(E, pp, str(a.g('value') ?? ''), NOW); S.emit('ps-file', { action: 'new', path: pp, dir: ty === 'directory' }); E.refresh(); return [fileObj(E.fs.get(pp.toLowerCase()))]; }
      case 'remove-item': { if (a.has('whatif')) { for (const x of (inp.length ? inp.map((y) => y.FullName || str(y)) : [pathOf(a.g('path', 0))])) io.print(`WhatIf : opération « Supprimer » sur la cible « ${x} ».\n`); return []; } if (inp.length && a.g('path', 0) == null) { for (const x of inp) { const k3 = lc(x.FullName || str(x)); for (const k2 of [...E.fs.keys()]) if (k2 === k3 || k2.startsWith(k3 + '\\')) E.fs.delete(k2); S.emit('ps-file', { action: 'remove', path: x.FullName || str(x) }); } E.refresh(); return []; } const pp = pathOf(a.g('path', 0)); if (!E.fs.has(pp.toLowerCase())) err(`Remove-Item : impossible de trouver le chemin d’accès « ${pp} ».`); for (const k2 of [...E.fs.keys()]) if (k2 === pp.toLowerCase() || k2.startsWith(pp.toLowerCase() + '\\')) E.fs.delete(k2); S.emit('ps-file', { action: 'remove', path: pp }); E.refresh(); return []; }
      case 'copy-item': case 'move-item': { const src = fsGet(a.g('path', 0)); if (!src) err(`${el.name} : impossible de trouver « ${a.g('path', 0)} ».`); let dst = pathOf(a.g('destination', 1)); if (E.fs.get(dst.toLowerCase())?.dir) dst += '\\' + src.path.split('\\').pop(); addFile(E, dst, src.content, NOW); if (name === 'move-item') E.fs.delete(src.path.toLowerCase()); S.emit('ps-file', { action: name === 'move-item' ? 'move' : 'copy', path: dst, from: src.path }); E.refresh(); return []; }
      case 'rename-item': { const src = fsGet(a.g('path', 0)); if (!src) err('Rename-Item : fichier introuvable.'); const dst = parent(src.path) + '\\' + str(a.g('newname', 1)); addFile(E, dst, src.content, src.mtime); E.fs.delete(src.path.toLowerCase()); S.emit('ps-file', { action: 'rename', path: dst }); return []; }
      case 'get-content': { const f = fsGet(a.g('path', 0)); if (!f || f.dir) err(`Get-Content : impossible de trouver le chemin d’accès « ${pathOf(a.g('path', 0))} », car il n’existe pas.`); let lines = (f.content || '').replace(/\r/g, '').split('\n'); if (lines[lines.length - 1] === '') lines.pop(); const tl = a.g('tail'), tc = a.g(['totalcount', 'first', 'head']); if (tl != null) lines = lines.slice(-num(tl)); if (tc != null) lines = lines.slice(0, num(tc)); return lines; }
      case 'set-content': case 'add-content': case 'out-file': { const p = pathOf(a.g(['path', 'filepath'], 0)); const val = name === 'out-file' ? render(inp).replace(/^\n/, '') : arr(a.g('value', 1) ?? inp).map(str).join('\n') + '\n'; const old = readFile(E, p); const app = name === 'add-content' || a.has('append'); addFile(E, p, app && old ? old + val : val, NOW); S.emit('ps-file', { action: 'write', path: p }); E.refresh(); return []; }
      case 'import-csv': { const f = fsGet(a.g('path', 0)); if (!f) err(`Import-Csv : impossible de trouver le fichier « ${pathOf(a.g('path', 0))} ».`); const del = str(a.g('delimiter') ?? ','); const lines = (f.content || '').replace(/\r/g, '').split('\n').filter((x) => x.trim()); const split = (l) => l.split(del).map((c) => c.trim().replace(/^"|"$/g, '')); const head = split(lines[0]); if (head.length === 1 && lines[0].includes(';') && del === ',') S.emit('ps-csv-delim', {}); return lines.slice(1).map((l) => { const c = split(l); const o = { __h: head }; head.forEach((k2, i) => { o[k2] = c[i] ?? ''; }); return o; }); }
      case 'export-csv': { const p = pathOf(a.g('path', 0)); const del = str(a.g('delimiter') ?? ','); if (!inp.length) err('Export-Csv : rien à écrire (rien n’arrive par le pipeline).'); if (inp[0]?.__fmt) err('Export-Csv : ne mets pas Format-Table avant Export-Csv (Format-Table fabrique de l’affichage, pas des données).'); const cols = colsOf(inp[0]); const q = (x) => `"${str(x).replace(/"/g, '""')}"`; const txt = (a.has('notypeinformation') ? '' : `#TYPE ${inp[0].__t || 'System.Management.Automation.PSCustomObject'}\n`) + [cols.map(q).join(del), ...inp.map((r) => cols.map((c) => q(getMem(r, c))).join(del))].join('\n') + '\n'; addFile(E, p, txt, NOW); S.emit('ps-file', { action: 'csv', path: p, rows: inp.length, cols }); E.refresh(); return []; }
      // Services et processus
      case 'get-service': { const n = a.g(['name'], 0), dn = a.g('displayname'); const cn = a.g('computername'); const host = cn ? comp(cn) : H; if (cn && !host) err(`Get-Service : impossible de joindre l’ordinateur « ${cn} ».`); let r = host.services; if (n != null) { const pats = arr(n).map(str); r = r.filter((s) => pats.some((p) => wild(p).test(s.Name))); if (!r.length && !pats.some((p) => /[*?]/.test(p))) err(`Get-Service : impossible de trouver un service assorti du nom « ${pats.join(', ')} ».`); } if (dn != null) r = r.filter((s) => wild(dn).test(s.DisplayName)); return r.map((s) => ({ ...s, MachineName: host.host })); }
      case 'start-service': case 'stop-service': case 'restart-service': { const targets = inp.length && a.g('name', 0) == null ? inp : arr(a.g(['name', 'displayname'], 0)).map((n) => svcFind(n)); for (const t of targets) { const s = svcFind(t.Name || t, H); if (name === 'stop-service' && ['ntds', 'dns'].includes(lc(s.Name)) && !a.has('force')) err(`Stop-Service : le service « ${s.Name} » a des services qui en dépendent. Utilise -Force si c’est voulu.`); if (name !== 'stop-service' && s.StartType === 'Disabled') err(`Start-Service : le service « ${s.Name} » ne peut pas démarrer : il est désactivé (Set-Service -StartupType).`); s.Status = name === 'stop-service' ? 'Stopped' : 'Running'; S.emit('ps-svc', { name: s.Name, action: name.split('-')[0], host: H.host }); } E.refresh(); return a.has('passthru') ? targets : []; }
      case 'set-service': { const s = svcFind(a.g('name', 0) ?? inp[0]?.Name); const st = a.g('startuptype'); if (st) { const v = ['Automatic', 'Manual', 'Disabled'].find((x) => lc(x) === lc(st)); if (!v) err('Set-Service : -StartupType Automatic, Manual ou Disabled.'); s.StartType = v; S.emit('ps-svc', { name: s.Name, action: 'startup', value: v, host: H.host }); } const sta = a.g('status'); if (sta) { s.Status = lc(sta) === 'running' ? 'Running' : 'Stopped'; S.emit('ps-svc', { name: s.Name, action: lc(sta) === 'running' ? 'start' : 'stop', host: H.host }); } return []; }
      case 'get-process': { const n = a.g('name', 0); let r = H.processes || E.processes; if (n != null) { r = r.filter((p) => arr(n).some((x) => wild(x).test(p.Name))); if (!r.length) err(`Get-Process : impossible de trouver un processus nommé « ${str(n)} ».`); } return r; }
      case 'stop-process': { const list0 = inp.length ? inp : (H.processes || E.processes).filter((p) => (a.g('name', 0) != null && arr(a.g('name', 0)).some((x) => wild(x).test(p.Name))) || (a.g('id') != null && arr(a.g('id')).map(num).includes(p.Id))); if (!list0.length) err('Stop-Process : processus introuvable.'); const procs = H.processes || E.processes; for (const p of list0) { const i = procs.findIndex((x) => x.Id === p.Id); if (i >= 0) procs.splice(i, 1); S.emit('ps-proc', { name: p.Name, action: 'stop' }); } return []; }
      case 'get-ciminstance': case 'get-wmiobject': { const c = lc(a.g('classname', 0)); if (c === 'win32_logicaldisk') return (H.disks || E.disks).map((d) => ({ __t: 'Disk', DeviceID: d.DeviceID, Size: d.Size * 1073741824, FreeSpace: d.FreeSpace * 1073741824 })); if (c === 'win32_operatingsystem') return [{ ...(H.os || E.os), CSName: H.host, __h: ['CSName', 'Caption', 'LastBootUpTime'] }]; if (c === 'win32_bios') return [{ Manufacturer: 'Dell Inc.', SerialNumber: H.serial || '7XK2Q93', SMBIOSBIOSVersion: '2.19.1' }]; if (c === 'win32_computersystem') return [{ Name: H.host, Domain: E.domain, Model: H.model || 'PowerEdge R650', TotalPhysicalMemory: 68719476736 }]; err(`Get-CimInstance : classe « ${c} » non simulée (essaie Win32_LogicalDisk, Win32_OperatingSystem, Win32_BIOS, Win32_ComputerSystem).`); }
      case 'get-winevent': case 'get-eventlog': { const fh = a.g('filterhashtable'); const log = lc(fh?.LogName ?? a.g('logname', 0) ?? 'System'); const lvl = fh?.Level; const et = lc(a.g('entrytype')); let r = (H.events || E.events).filter((e) => lc(e.LogName) === log); if (lvl != null) r = r.filter((e) => ({ 1: 'critique', 2: 'erreur', 3: 'avertissement', 4: 'information' })[num(lvl)] === lc(e.LevelDisplayName)); if (fh?.Id != null) r = r.filter((e) => e.Id === num(fh.Id)); if (et) r = r.filter((e) => ({ error: 'erreur', warning: 'avertissement', information: 'information' })[et] === lc(e.LevelDisplayName)); r = [...r].sort((x, y) => y.TimeCreated.v - x.TimeCreated.v); const mx = a.g(['maxevents', 'newest']); if (mx != null) r = r.slice(0, num(mx)); if (!r.length) err(`${el.name} : aucun événement ne correspond aux critères de sélection.`); return r; }
      // Active Directory
      case 'get-aduser': { if (!E.ad) err('Get-ADUser : le terme n’est pas reconnu. (Le module ActiveDirectory n’est pas installé ici : travaille sur le contrôleur de domaine, ou installe les outils RSAT.)'); const id = a.g('identity', 0); const pr = a.g('properties'); const sb = lc(a.g('searchbase')); if (id != null && a.g('filter') == null) return [adView(findUser(id), pr)]; if (a.g('filter') == null) err('Get-ADUser : précise -Identity <login> ou -Filter (exemple : -Filter *).'); let r = E.users.filter(filterAD(a.g('filter'))); if (sb) r = r.filter((u) => lc(u.DistinguishedName).endsWith(sb)); return r.map((u) => adView(u, pr)); }
      case 'get-adcomputer': return E.computers.map((c) => ({ __t: 'ADComputer', Name: c.host, Enabled: true, OperatingSystem: c.os?.Caption || 'Windows Server 2022' }));
      case 'get-adgroupmember': { const g = Object.keys(E.groups).find((x) => lc(x) === lc(a.g('identity', 0))); if (!g) err(`Get-ADGroupMember : groupe « ${a.g('identity', 0)} » introuvable.`); return E.groups[g].map((s) => { const u = findUser(s); return { __t: 'ADGroupMember', Name: u.Name, SamAccountName: u.SamAccountName, objectClass: 'user' }; }); }
      case 'get-adgroup': { const f = a.g('filter'); return Object.keys(E.groups).filter((g) => !a.g('identity', 0) || lc(g) === lc(a.g('identity', 0))).filter((g) => !f || str(f) === '*' || filterAD(f)({ Name: g })).map((g) => ({ __t: 'ADGroup', Name: g, GroupScope: 'Global', GroupCategory: 'Security' })); }
      case 'search-adaccount': { let r = E.users; if (a.has('lockedout')) r = r.filter((u) => u.LockedOut); if (a.has('accountdisabled')) r = r.filter((u) => !u.Enabled); if (a.has('accountinactive')) { const ts = a.g('timespan'); const days = ts != null ? parseInt(str(ts)) : 15; r = r.filter((u) => u.LastLogonDate && NOW - u.LastLogonDate.v > days * DAY); } return r.map((u) => adView(u, ['LockedOut', 'LastLogonDate'])); }
      case 'new-aduser': { const nm = a.g('name', 0); const sam = a.g('samaccountname'); if (!nm) err('New-ADUser : -Name est obligatoire.'); if (!sam) err('New-ADUser : précise aussi -SamAccountName (le login).'); if (E.users.some((u) => lc(u.SamAccountName) === lc(sam))) err(`New-ADUser : le compte « ${sam} » existe déjà.`); const path = a.g('path'); const ou = path ? (str(path).match(/OU=([^,]+)/i) || [])[1] : 'Utilisateurs'; const u = adUser({ SamAccountName: str(sam), GivenName: str(a.g('givenname') ?? ''), Surname: str(a.g('surname') ?? ''), OU: ou, Department: str(a.g('department') ?? ''), Title: str(a.g('title') ?? ''), City: str(a.g('city') ?? ''), Office: str(a.g('office') ?? ''), Enabled: a.g('enabled') === true && !!a.g('accountpassword'), LastLogonDate: null, PasswordLastSet: D(NOW), created: true, pwd: !!a.g('accountpassword') }); u.Name = str(nm); u.DistinguishedName = `CN=${u.Name},OU=${ou},DC=entreprise,DC=local`; if (a.g('userprincipalname')) u.UserPrincipalName = str(a.g('userprincipalname')); E.users.push(u); S.emit('ps-ad', { action: 'new', sam: u.SamAccountName, enabled: u.Enabled, ou }); E.refresh(); if (a.g('enabled') === true && !a.g('accountpassword')) io.print('AVERTISSEMENT : sans -AccountPassword, le compte est créé DÉSACTIVÉ.\n'); return []; }
      case 'set-aduser': { const targets = a.g('identity', 0) != null ? [findUser(a.g('identity', 0))] : inp.map(findUser); if (!targets.length) err('Set-ADUser : précise -Identity.'); for (const u of targets) { for (const p of ['department', 'title', 'office', 'city', 'description', 'emailaddress', 'givenname', 'surname']) if (a.g(p) != null) { const key = { emailaddress: 'EmailAddress', givenname: 'GivenName', surname: 'Surname' }[p] || p[0].toUpperCase() + p.slice(1); u[key] = str(a.g(p)); S.emit('ps-ad', { action: 'set', sam: u.SamAccountName, prop: key, value: u[key] }); } const rep = a.g('replace'); if (rep?.__hash) for (const k2 of Object.keys(rep).filter((x) => x !== '__hash')) { u[k2] = rep[k2]; S.emit('ps-ad', { action: 'set', sam: u.SamAccountName, prop: k2, value: rep[k2] }); } } E.refresh(); return []; }
      case 'unlock-adaccount': case 'disable-adaccount': case 'enable-adaccount': { const targets = a.g('identity', 0) != null ? [findUser(a.g('identity', 0))] : inp.map(findUser); if (!targets.length) err(`${el.name} : précise -Identity.`); for (const u of targets) { if (name === 'unlock-adaccount') u.LockedOut = false; else u.Enabled = name === 'enable-adaccount'; S.emit('ps-ad', { action: name.split('-')[0], sam: u.SamAccountName }); } E.refresh(); return []; }
      case 'set-adaccountpassword': { const u = findUser(a.g('identity', 0) ?? inp[0]); u.PasswordLastSet = D(NOW); u.pwd = true; S.emit('ps-ad', { action: 'password', sam: u.SamAccountName, reset: a.has('reset') }); return []; }
      case 'add-adgroupmember': case 'remove-adgroupmember': { const g = Object.keys(E.groups).find((x) => lc(x) === lc(a.g('identity', 0))); if (!g) err(`${el.name} : groupe « ${a.g('identity', 0)} » introuvable.`); const mem = arr(a.g('members', 1) ?? inp).map((m) => findUser(m).SamAccountName); for (const s of mem) { if (name === 'add-adgroupmember') { if (!E.groups[g].some((x) => lc(x) === lc(s))) E.groups[g].push(s); } else E.groups[g] = E.groups[g].filter((x) => lc(x) !== lc(s)); S.emit('ps-ad', { action: name === 'add-adgroupmember' ? 'addgroup' : 'removegroup', sam: s, group: g }); } E.refresh(); return []; }
      case 'convertto-securestring': return [{ __t: 'SecureString' }];
      case 'read-host': return [a.has('assecurestring') ? { __t: 'SecureString' } : ''];
      case 'get-localuser': return (H.localUsers || []).map((u) => ({ __t: 'LocalUser', ...u }));
      // Réseau et à distance
      case 'test-connection': { const t = a.g(['computername', 'targetname'], 0); const c = comp(t); const n = num(a.g('count') ?? 4); const ok = c && c.online !== false; S.emit('ps-remote', { computer: str(t), action: 'ping', ok: !!ok }); if (a.has('quiet')) return [!!ok]; if (!ok) err(`Test-Connection : échec du test de connexion à l’ordinateur « ${t} » : délai d’attente dépassé (aucune réponse).`); return Array.from({ length: n }, (_, i) => ({ __t: 'Ping', Source: E.host, Address: c.host, Status: 'Success', Latency: 1 + i % 2 })); }
      case 'test-netconnection': { const t = a.g('computername', 0); const port = a.g('port'); const c = comp(t); const ping = !!c && c.online !== false; const tcp = port == null ? null : ping && (c.ports || [135, 445, 3389, 5985]).includes(num(port)); S.emit('ps-remote', { computer: str(t), action: 'port', port: port == null ? null : num(port), ok: port == null ? ping : tcp }); return [{ ComputerName: str(t), RemoteAddress: c?.ip || '', ...(port == null ? { PingSucceeded: ping } : { RemotePort: num(port), TcpTestSucceeded: tcp }), __h: ['ComputerName', 'RemoteAddress', ...(port == null ? ['PingSucceeded'] : ['RemotePort', 'TcpTestSucceeded'])] }]; }
      case 'invoke-command': { const sb = a.g('scriptblock', 0); const cs = arr(a.g('computername')); if (!cs.length) return arr(await sbRun(sb, null, io)); const r = []; for (const cn of cs) { const c = comp(cn); if (!c || c.online === false || c.winrm === false) { S.emit('ps-remote', { computer: str(cn), action: 'invoke', ok: false }); io.print(`[${cn}] La connexion au serveur distant ${cn} a échoué : ${!c || c.online === false ? 'l’ordinateur ne répond pas.' : 'WinRM ne répond pas (Enable-PSRemoting n’a pas été fait sur cet ordinateur).'}\n`); continue; } const saved = E.remote; E.remote = c; try { const out = arr(await sbRun(sb, null, io)); r.push(...out.map((x) => (isObj(x) ? { ...x, PSComputerName: c.host, __h: [...colsOf(x), 'PSComputerName'], __t: undefined } : x))); } finally { E.remote = saved; } S.emit('ps-remote', { computer: c.host, action: 'invoke', ok: true }); } return r; }
      case 'enter-pssession': { const cn = a.g('computername', 0); const c = comp(cn); if (!c || c.online === false || c.winrm === false) { S.emit('ps-remote', { computer: str(cn), action: 'enter', ok: false }); err(`Enter-PSSession : la connexion au serveur distant ${cn} a échoué : ${!c ? 'nom introuvable.' : c.online === false ? 'l’ordinateur ne répond pas.' : 'WinRM ne répond pas sur cet ordinateur (il faut Enable-PSRemoting).'}`); } E.remote = c; io.setPrompt?.(`[${c.host}]: PS C:\\Users\\${E.user}\\Documents>`); S.emit('ps-remote', { computer: c.host, action: 'enter', ok: true }); return []; }
      case 'exit-pssession': case 'exit': { if (E.remote) { S.emit('ps-remote', { computer: E.remote.host, action: 'exit', ok: true }); E.remote = null; io.setPrompt?.(`PS ${E.cwd}>`); } return []; }
      case 'enable-psremoting': { H.winrm = true; S.emit('ps-remote', { computer: H.host, action: 'enable', ok: true }); io.print('WinRM est configuré pour la gestion à distance sur cet ordinateur.\n'); return []; }
      case 'hostname': return [H.host];
      // Scripts
      case 'get-executionpolicy': return a.has('list') ? [{ Scope: 'LocalMachine', ExecutionPolicy: E.policy, __h: ['Scope', 'ExecutionPolicy'] }] : [E.policy];
      case 'set-executionpolicy': { const v = ['Restricted', 'AllSigned', 'RemoteSigned', 'Unrestricted', 'Bypass'].find((x) => lc(x) === lc(a.g('executionpolicy', 0))); if (!v) err('Set-ExecutionPolicy : valeurs possibles Restricted, AllSigned, RemoteSigned, Unrestricted, Bypass.'); E.policy = v; S.emit('ps-policy', { value: v }); io.print(`Stratégie d’exécution changée : ${v}.\n`); return []; }
      case 'install-windowsfeature': case 'get-windowsfeature': err(`${el.name} : utilise cette commande sur l’île Windows Server.`);
    }
    if (/\.ps1$/i.test(el.name)) return await runScript(el.name, a, io);
    err(`${el.name} : le terme « ${el.name} » n’est pas reconnu comme nom d’applet de commande, fonction, fichier de script ou programme exécutable. Vérifie l’orthographe du nom (Get-Command *mot* pour chercher).`);
  }

  async function run(text, io, via = 'console') {
    used.length = 0;
    let out = [], error = null;
    try {
      const prog = parse(text);
      for (const s of prog) out.push(...arr(await runStmt(s, io)));
      const shown = render(out); if (shown.trim()) io.print(shown);
    } catch (e) { if (!(e instanceof PSErr)) { console.error(e); error = 'Erreur interne du simulateur : ' + e.message; } else error = e.message; io.print(error + '\n'); }
    S.emit('ps-run', { line: text, cmds: [...new Set(used)], out, err: error, via, host: cur().host });
    return { out, err: error };
  }
  return { run, runScript: async (p, args, io) => runScript(p, { named: args || {}, pos: [] }, io), parse };
}
