// Un moteur KQL simplifié (le langage de Microsoft Sentinel) sur des journaux inventés, et la console SIEM qui l'utilise.
// kql(texte, tables) → { cols, rows } ou { err }
//   Table | where … | project … | extend x = … | summarize n = count() by … | order by … desc | top 5 by … | take 10 | distinct … | count
import { h } from '../ui.js';

const LEX = /\s+|\/\/[^\n]*|(\d{4}-\d\d-\d\dT[\d:]+Z?)|(\d+(?:\.\d+)?[smhd]\b)|(\d+(?:\.\d+)?)|(@?"(?:[^"\\]|\\.)*"|@?'(?:[^'\\]|\\.)*'|“[^”]*”)|([A-Za-z_]\w*)|(==|!=|=~|!~|<=|>=|\.\.|[=<>()[\],|+\-*\/!])/y;
const lire = (t) => { const L = []; LEX.lastIndex = 0; while (LEX.lastIndex < t.length) { const i = LEX.lastIndex, m = LEX.exec(t); if (!m) throw `Caractère inattendu : « ${t[i]} »`; if (m[1]) L.push({ k: 's', v: m[1] }); else if (m[2]) L.push({ k: 'd', v: parseFloat(m[2]) * { s: 1, m: 60, h: 3600, d: 86400 }[m[2].at(-1)] }); else if (m[3]) L.push({ k: 'n', v: +m[3] }); else if (m[4]) L.push({ k: 's', v: m[4].replace(/^@?["'“]|["'”]$/g, '').replace(/\\(.)/g, '$1') }); else if (m[5]) L.push({ k: 'id', v: m[5] }); else if (m[6]) L.push({ k: 'op', v: m[6] }); } return L; };
export const NOW = Date.UTC(2026, 11, 22, 9, 30); // l'heure du labo
const sec = (d) => Date.parse(d) / 1000; const iso = (s) => new Date(s * 1000).toISOString().slice(0, 19) + 'Z'; const estD = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\dT/.test(x);
const cmp = (a, b) => (estD(a) || estD(b) ? (typeof a === 'number' ? a : sec(a)) - (typeof b === 'number' ? b : sec(b)) : typeof a === 'number' && typeof b === 'number' ? a - b : typeof a === 'number' || typeof b === 'number' ? (Number.isNaN(Number(a)) || Number.isNaN(Number(b)) ? NaN : Number(a) - Number(b)) : a < b ? -1 : a > b ? 1 : 0);
const FN = {
  ago: (s) => iso(NOW / 1000 - s), now: () => iso(NOW / 1000), datetime: (d) => (/T/.test(d) ? d : d + 'T00:00:00Z'), tolower: (s) => String(s ?? '').toLowerCase(), toupper: (s) => String(s ?? '').toUpperCase(), strlen: (s) => String(s ?? '').length, tostring: (s) => String(s ?? ''), toint: (s) => parseInt(s, 10),
  isempty: (s) => s == null || s === '', isnotempty: (s) => s != null && s !== '', bin: (x, n) => (estD(x) ? iso(Math.floor(sec(x) / n) * n) : Math.floor(x / n) * n), hourofday: (d) => new Date(d).getUTCHours(), round: (x, n = 0) => +(+x).toFixed(n), split: (s, c, i) => String(s ?? '').split(c)[i ?? 0], base64_decode_tostring: (s) => { try { return globalThis.atob(s).replace(/\0/g, ''); } catch { return ''; } }, strcat: (...a) => a.join(''), iff: (c, a, b) => (c ? a : b), ipv4_is_private: (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip),
};
const AG = { count: (L) => L.length, dcount: (L, f) => new Set(L.map(f)).size, sum: (L, f) => L.reduce((s, r) => s + (+f(r) || 0), 0), avg: (L, f) => +(L.reduce((s, r) => s + (+f(r) || 0), 0) / (L.length || 1)).toFixed(1), min: (L, f) => L.map(f).reduce((a, b) => (cmp(a, b) <= 0 ? a : b)), max: (L, f) => L.map(f).reduce((a, b) => (cmp(a, b) >= 0 ? a : b)), make_set: (L, f) => [...new Set(L.map(f))].join(', '), countif: (L, f) => L.filter(f).length };

export function kql(texte, tables) {
  try {
    const T = lire(texte.trim()); let i = 0, cols = []; const p = () => T[i], est = (v) => p() && p().k !== 's' && String(p().v).toLowerCase() === v; const mange = (v) => { if (!est(v)) throw `Il manque « ${v} »${p() ? ` avant « ${p().v} »` : ' à la fin'}.`; return T[i++]; }; const id = () => { const t = T[i++]; if (t?.k !== 'id') throw `Il manque un nom de colonne${t ? ` avant « ${t.v} »` : ' à la fin'}.`; return t.v; };
    if (!T.length) throw 'La requête est vide. Commence par le nom d’une table.';
    const nom = id(); const tn = Object.keys(tables).find((k) => k === nom); if (!tn) { const q = Object.keys(tables).find((k) => k.toLowerCase() === nom.toLowerCase()); throw q ? `Table « ${nom} » inconnue. Attention aux majuscules : ${q}.` : `Table « ${nom} » inconnue. Tables : ${Object.keys(tables).join(', ')}.`; }
    let rows = tables[tn].map((r) => ({ ...r })); cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const col = (n) => { if (cols.includes(n)) return n; const q = cols.find((c) => c.toLowerCase() === n.toLowerCase()); throw q ? `Colonne « ${n} » inconnue. Attention aux majuscules : ${q}.` : `Colonne « ${n} » inconnue. Colonnes : ${cols.join(', ')}.`; };
    // Expressions : ou < et < non < comparaison < + - < valeur
    const ou = () => { let a = et(); while (est('or')) { i++; const g = a, d = et(); a = (r) => g(r) || d(r); } return a; };
    const et = () => { let a = non(); while (est('and')) { i++; const g = a, d = non(); a = (r) => g(r) && d(r); } return a; };
    const non = () => { if (est('not')) { i++; const a = non(); return (r) => !a(r); } return comp(); };
    const S = (x) => String(x ?? '').toLowerCase();
    const mot = (a, b) => new RegExp('(^|[^a-z0-9])' + S(b).replace(/[^\w]/g, '\\$&') + '($|[^a-z0-9])').test(S(a));
    const TXT = { contains: (a, b) => S(a).includes(S(b)), has: mot, startswith: (a, b) => S(a).startsWith(S(b)), endswith: (a, b) => S(a).endsWith(S(b)) };
    const comp = () => {
      const a = somme(); let n = false; if (est('!') || (p()?.k === 'op' && p().v === '!')) { i++; n = true; } const t = p(); if (!t || t.k === 's') { if (n) throw 'Il manque un opérateur après « ! ».'; return a; } const o = String(t.v).toLowerCase(); let f = null;
      if (o === '=' ) throw 'Pour comparer, on écrit deux signes égal : ==';
      if (['==', '!=', '=~', '!~', '<', '>', '<=', '>='].includes(o)) { i++; const b = somme(); f = { '==': (r) => { const x = a(r), y = b(r); return typeof x === typeof y ? (estD(x) ? cmp(x, y) === 0 : x === y) : String(x) === String(y); }, '!=': (r) => String(a(r)) !== String(b(r)), '=~': (r) => S(a(r)) === S(b(r)), '!~': (r) => S(a(r)) !== S(b(r)), '<': (r) => cmp(a(r), b(r)) < 0, '>': (r) => cmp(a(r), b(r)) > 0, '<=': (r) => cmp(a(r), b(r)) <= 0, '>=': (r) => cmp(a(r), b(r)) >= 0 }[o]; }
      else if (TXT[o]) { i++; const b = somme(); f = (r) => TXT[o](a(r), b(r)); }
      else if (o === 'in' || o === 'has_any') { i++; let ci = false; if (est('~')) { i++; ci = true; } mange('('); const L = [somme()]; while (est(',')) { i++; L.push(somme()); } mange(')'); f = o === 'in' ? (r) => L.some((b) => (ci ? S(a(r)) === S(b(r)) : String(a(r)) === String(b(r)))) : (r) => L.some((b) => mot(a(r), b(r))); }
      else if (o === 'between') { i++; mange('('); const b = somme(); mange('..'); const c = somme(); mange(')'); f = (r) => cmp(a(r), b(r)) >= 0 && cmp(a(r), c(r)) <= 0; }
      if (!f) { if (n) throw `Opérateur inconnu : « !${t.v} ».`; return a; } return n ? (r) => !f(r) : f;
    };
    const somme = () => { let a = val(); while (p()?.k === 'op' && ['+', '-', '*', '/'].includes(p().v)) { const o = T[i++].v, g = a, d = val(); a = (r) => { const x = g(r), y = d(r); if (estD(x)) return estD(y) ? sec(x) - sec(y) : iso(sec(x) + (o === '-' ? -y : y)); return o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : x / y; }; } return a; };
    const val = () => { const t = T[i++]; if (!t) throw 'La requête s’arrête trop tôt : il manque une valeur.'; if (t.k !== 'id' && t.k !== 'op') return () => t.v; if (t.v === '(') { const a = ou(); mange(')'); return a; } if (t.v === '-') { const a = val(); return (r) => -a(r); } if (t.k === 'op') throw `« ${t.v} » n’est pas à sa place.`; if (/^(true|false)$/i.test(t.v)) return () => /^true$/i.test(t.v); if (est('(')) { i++; const f = FN[t.v.toLowerCase()]; if (!f) throw AG[t.v] ? `${t.v}() s’utilise après « summarize ».` : `Fonction inconnue : ${t.v}().`; if (t.v === 'datetime') { let s = ''; while (p() && !est(')')) s += T[i++].v; mange(')'); return () => (/T/.test(s) ? s : s.replace(/(\d{4})-(\d\d?)-(\d\d?)/, (_, a, b, c) => `${a}-${b.padStart(2, 0)}-${c.padStart(2, 0)}T00:00:00Z`)); } const A = []; if (!est(')')) { A.push(ou()); while (est(',')) { i++; A.push(ou()); } } mange(')'); return (r) => f(...A.map((x) => x(r))); } const c = col(t.v); return (r) => r[c]; };
    const nomme = (def) => { if (T[i]?.k === 'id' && T[i + 1]?.v === '=') { const n = id(); i++; return n; } return def; };
    const tri = () => { const L = []; do { if (L.length) i++; const c = ou(); let d = -1; if (est('asc')) { i++; d = 1; } else if (est('desc')) i++; L.push([c, d]); } while (est(',')); return (a, b) => { for (const [c, d] of L) { const x = cmp(c(a), c(b)); if (x) return x * d; } return 0; }; };
    while (i < T.length) {
      if (!est('|')) throw `Il manque une barre « | » avant « ${p().v} ».`; i++; const o = T[i++]; const op = String(o?.v || '').toLowerCase();
      if (op === 'where' || op === 'filter') { const f = ou(); rows = rows.filter(f); }
      else if (op === 'project') { const L = []; do { if (L.length) i++; const n0 = p()?.v, n = nomme(null); L.push([n || n0, ou()]); } while (est(',')); rows = rows.map((r) => Object.fromEntries(L.map(([n, f]) => [n, f(r)]))); cols = L.map((x) => x[0]); }
      else if (op === 'extend') { const L = []; do { if (L.length) i++; const n = nomme(null); if (!n) throw 'extend s’écrit : extend nom = valeur'; L.push([n, ou()]); } while (est(',')); rows = rows.map((r) => ({ ...r, ...Object.fromEntries(L.map(([n, f]) => [n, f(r)])) })); cols = [...new Set([...cols, ...L.map((x) => x[0])])]; }
      else if (op === 'summarize') {
        const A = []; while (p() && !est('by') && !est('|')) { if (A.length) mange(','); const n = nomme(null), g = id(); if (!AG[g]) throw `Après summarize, il faut un calcul : count(), dcount(), sum()… et non « ${g} ».`; mange('('); const f = est(')') ? null : ou(); mange(')'); if (!f && g !== 'count') throw `${g}() a besoin d’une colonne.`; A.push([n || (g === 'count' ? 'count_' : `${g}_`), AG[g], f]); }
        const Y = []; if (est('by')) { i++; do { if (Y.length) i++; const n0 = p()?.v === 'bin' ? T[i + 2]?.v : p()?.v; const n = nomme(null); Y.push([n || n0, ou()]); } while (est(',')); }
        const G = new Map(); for (const r of rows) { const k = Y.map(([, f]) => f(r)); const j = JSON.stringify(k); if (!G.has(j)) G.set(j, [k, []]); G.get(j)[1].push(r); } if (!Y.length && !G.size) G.set('', [[], []]);
        rows = [...G.values()].map(([k, L]) => ({ ...Object.fromEntries(Y.map(([n], q) => [n, k[q]])), ...Object.fromEntries(A.map(([n, g, f]) => [n, L.length || g === AG.count ? g(L, f) : 0])) })); cols = [...Y.map((x) => x[0]), ...A.map((x) => x[0])];
      }
      else if (op === 'order' || op === 'sort') { mange('by'); rows.sort(tri()); }
      else if (op === 'top') { const n = T[i++]; if (n?.k !== 'n') throw 'top s’écrit : top 5 by colonne'; mange('by'); rows = rows.sort(tri()).slice(0, n.v); }
      else if (op === 'take' || op === 'limit') { const n = T[i++]; if (n?.k !== 'n') throw `${op} a besoin d’un nombre.`; rows = rows.slice(0, n.v); }
      else if (op === 'distinct') { const L = [col(id())]; while (est(',')) { i++; L.push(col(id())); } const vu = new Set(); rows = rows.filter((r) => { const k = JSON.stringify(L.map((c) => r[c])); return !vu.has(k) && vu.add(k); }).map((r) => Object.fromEntries(L.map((c) => [c, r[c]]))); cols = L; }
      else if (op === 'count') { rows = [{ Count: rows.length }]; cols = ['Count']; }
      else throw `Étape inconnue : « ${o?.v || ''} ». Essaie where, project, summarize, order by, top, take, distinct ou count.`;
    }
    return { cols, rows };
  } catch (e) { return { err: typeof e === 'string' ? e : 'Requête illisible.' }; }
}

// ---------- La console SIEM ----------
// siem(S, t, st, v) : t = { titre, url, tables, alertes: [{ id, titre, sev, mitre, ent: [[nom, valeur]], q, dit }], verdicts }
// Évènements : siem-q { q, r }   siem-al { id, verdict }   siem-page { p }
export const VERDICTS = ['Vrai positif', 'Faux positif', 'Positif bénin (attendu)'];
export function siem(S, t, st) {
  let page = 'rech', q = '', res = null, sel = null; const V = (st.verdicts ??= {}); const al = t.alertes || [];
  const box = h('div', { class: 'hl-main kq-main' }); const nav = h('nav', { class: 'hl-tabs' });
  const go = (p) => { page = p; sel = null; draw(); S.emit('siem-page', { p }); };
  const lancer = (x) => { q = x; res = kql(q, t.tables); draw(); S.emit('siem-q', { q, r: res }); };
  const cell = (x) => (estD(x) ? x.slice(8, 10) + '/' + x.slice(5, 7) + ' ' + x.slice(11, 19) : String(x ?? ''));
  const table = (r) => h('div', { class: 'hk-scroll kq-res' }, h('table', {}, h('tr', {}, r.cols.map((c) => h('th', {}, c))), r.rows.slice(0, 60).map((l) => h('tr', {}, r.cols.map((c) => h('td', {}, cell(l[c])))))));
  function rech() {
    const ta = h('textarea', { class: 'kq-q', 'aria-label': 'Requête KQL', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', rows: '4', placeholder: `${Object.keys(t.tables)[0]}\n| where …` }); ta.value = q; ta.addEventListener('input', () => { q = ta.value; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.shiftKey)) { e.preventDefault(); lancer(ta.value); } });
    const met = (x) => { const a = ta.selectionStart ?? ta.value.length; const s = ta.value; const av = s.slice(0, a); ta.value = av + (av && !/[\s(]$/.test(av) && x !== '\n| ' ? ' ' : '') + x + s.slice(ta.selectionEnd ?? a); q = ta.value; ta.focus({ preventScroll: true }); };
    return [h('div', { class: 'kq-tabs', role: 'group', 'aria-label': 'Tables' }, Object.keys(t.tables).map((n) => h('button', { type: 'button', class: 'kq-tab', title: 'Voir les colonnes', onclick: () => { if (!q.trim()) { ta.value = n + '\n| take 10'; q = ta.value; } else met(n); } }, '▤ ' + n))),
      ta, h('div', { class: 'kq-keys' }, ['\n| ', 'where', '==', '" "', 'and', 'summarize count() by', 'order by'].map((k) => h('button', { type: 'button', class: 'kq-key', onclick: () => met(k === '" "' ? '""' : k) }, k === '\n| ' ? '| ligne' : k))),
      h('button', { type: 'button', class: 'btn primary kq-go', onclick: () => lancer(ta.value) }, '▶ Exécuter'),
      res ? (res.err ? h('p', { class: 'kq-err', role: 'alert' }, '⚠ ' + res.err) : h('div', { 'aria-live': 'polite' }, h('p', { class: 'hl-note' }, `${res.rows.length} ligne${res.rows.length > 1 ? 's' : ''}${res.rows.length > 60 ? ' (60 affichées)' : ''}`), table(res))) : h('p', { class: 'hl-note' }, 'Touche une table pour commencer, puis Exécuter.')];
  }
  const SEV = { Haute: 'hi', Moyenne: 'me', Basse: 'lo' };
  function alertes() {
    if (sel) { const a = sel; const s = h('select', { 'aria-label': 'Classement', class: 'kq-verdict' }, ['Choisir…', ...VERDICTS].map((x) => h('option', { selected: V[a.id] === x }, x)));
      return [h('button', { type: 'button', class: 'btn kq-back', onclick: () => { sel = null; draw(); } }, '← Toutes les alertes'), h('h3', {}, a.titre), h('p', { class: 'hl-note' }, a.dit), h('div', { class: 'hk-scroll' }, h('table', {}, [['Gravité', a.sev], ...(a.mitre ? [['Technique MITRE', a.mitre]] : []), ...a.ent].map(([k, x]) => h('tr', {}, h('th', {}, k), h('td', {}, x))))), a.q ? h('button', { type: 'button', class: 'btn kq-voir', onclick: () => { page = 'rech'; lancer(a.q); } }, '🔎 Voir les évènements') : null, h('label', { class: 'hk-f' }, h('span', {}, h('b', {}, 'Classement')), s), h('button', { type: 'button', class: 'btn primary kq-ok', onclick: () => { const x = s.value; if (x === 'Choisir…') return S.coach('Choisis d’abord un classement.'); V[a.id] = x; sel = null; draw(); S.emit('siem-al', { id: a.id, verdict: x }); } }, 'Fermer l’alerte')].filter(Boolean); }
    return [h('h3', {}, `Alertes (${al.filter((a) => !V[a.id]).length} ouvertes)`), ...al.map((a) => h('button', { type: 'button', class: 'kq-al ' + SEV[a.sev], 'data-al': a.id, onclick: () => { sel = a; draw(); S.emit('siem-vu', { id: a.id }); } }, h('b', {}, a.titre), h('small', {}, `${a.sev} · ${a.ent[0]?.[1] || ''}${V[a.id] ? ' · ✓ ' + V[a.id] : ''}`)))];
  }
  function draw() { nav.replaceChildren(...[['rech', '🔎 Recherche'], ...(al.length ? [['al', `🔔 Alertes`]] : [])].map(([p, n]) => h('button', { type: 'button', 'data-sp': p, class: p === page ? 'on' : '', onclick: () => go(p) }, n))); box.replaceChildren(...(page === 'rech' ? rech() : alertes())); }
  if (al.length && t.debut === 'al') page = 'al'; draw();
  return { redraw: draw, site: { id: t.id, title: t.titre, url: `https://${t.url}`, match: (u) => u === t.url, el: h('div', { class: 'hl kq', 'data-outil': t.id }, h('div', { class: 'hl-top def' }, h('b', {}, `${t.ico} ${t.titre}`), h('small', {}, 'journaux de toute l’entreprise')), nav, box) } };
}
