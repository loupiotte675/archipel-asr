// Cœur réseau : des commutateurs, des routeurs et des postes reliés par des câbles.
// Il calcule vraiment : VLAN et trunks, spanning tree, agrégats, routage, OSPF, HSRP, ACL, NAT, DHCP, 802.1X. (Tout est simulé, rien ne sort du téléphone.)
// L'état d'un équipement (D) est rempli par js/sim/ciscosim.js.
export const p4 = (s) => { const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(s || ''); if (!m || m.slice(1).some((x) => +x > 255)) return null; return BigInt(((+m[1] * 256 + +m[2]) * 256 + +m[3]) * 256 + +m[4]); };
export const f4 = (n) => [24n, 16n, 8n, 0n].map((k) => String((n >> k) & 255n)).join('.');
export const p6 = (s) => { s = String(s || '').toLowerCase(); if (!/^[0-9a-f:]+$/.test(s) || !s.includes(':') || s.split('::').length > 2) return null; const [a, b] = s.split('::'); const A = a ? a.split(':') : [], B = b ? b.split(':') : []; if (s.includes('::') ? A.length + B.length > 7 : A.length !== 8) return null; const all = s.includes('::') ? [...A, ...Array(8 - A.length - B.length).fill('0'), ...B] : A; if (all.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return null; return all.reduce((n, x) => (n << 16n) | BigInt('0x' + x), 0n); };
export const f6 = (n) => { const w = Array.from({ length: 8 }, (_, i) => ((n >> BigInt(112 - i * 16)) & 0xffffn).toString(16)); let b = [-1, 0]; for (let i = 0; i < 8; i++) { let j = i; while (j < 8 && w[j] === '0') j++; if (j - i > b[1] && j - i > 1) b = [i, j - i]; } return b[0] < 0 ? w.join(':').toUpperCase() : (w.slice(0, b[0]).join(':') + '::' + w.slice(b[0] + b[1]).join(':')).toUpperCase(); };
export const ad = (s) => { const n = p4(s); if (n != null) return { f: 4, n }; const m = p6(s); return m != null ? { f: 6, n: m } : null; };
export const fa = (a) => (a.f === 4 ? f4(a.n) : f6(a.n));
export const mbits = (m) => { const n = p4(m); if (n == null) return null; const b = n.toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? b.replace(/0/g, '').length : null; };
export const bmask = (b) => f4(b ? ((1n << BigInt(b)) - 1n) << BigInt(32 - b) : 0n);
const W = (f) => (f === 4 ? 32 : 128);
export const net = (a, b) => (a.n >> BigInt(W(a.f) - b)) << BigInt(W(a.f) - b);
export const dans = (a, x, b) => a.f === x.f && net(a, b) === net(x, b);
const eq = (a, b) => a && b && a.f === b.f && a.n === b.n;
export const prive = (a) => a.f === 4 && (dans(a, ad('10.0.0.0'), 8) || dans(a, ad('172.16.0.0'), 12) || dans(a, ad('192.168.0.0'), 16) || dans(a, ad('169.254.0.0'), 16));
export const portKey = (p) => p.replace(/[a-z-]+/i, (x) => x.toLowerCase() + ' ').split(/[ /.]/).map((x) => (/^\d+$/.test(x) ? x.padStart(4, '0') : x)).join('/');
export const ll6 = (mac) => { const h = mac.replace(/\W/g, ''); return ad('fe80::' + (parseInt(h.slice(0, 2), 16) ^ 2).toString(16) + h.slice(2, 4) + ':' + h.slice(4, 6) + 'ff:fe' + h.slice(6, 8) + ':' + h.slice(8, 12)); };

export function coeur() {
  const N = { dev: {}, hosts: {}, links: [], hsrp: {}, nat: [], nps: null, storm: new Set(), _n: 0 };
  const isSw = (D) => D.kind !== 'rt' && D.kind !== 'dumb';
  const I = (d, p) => N.dev[d].ifs[p];
  const phys = (p) => /^(Gi|Te|Fa)[\d/]+$/.test(p);
  const lien = (d, p) => { for (const l of N.links) { if (l.cut) continue; if (l.a === d && l.pa === p) return { d: l.b, p: l.pb, l }; if (l.b === d && l.pb === p) return { d: l.a, p: l.pa, l }; } return null; };
  const surPort = (d, p) => Object.values(N.hosts).filter((x) => x.at && !x.cut && x.at[0] === d && x.at[1] === p);
  const actif = (d, p) => { const D = N.dev[d]; if (D.off) return false; const i = D.ifs[p]; return D.kind === 'dumb' ? true : !!i && !i.shut && !i.err; };
  // Un port est « up » s'il est allumé et qu'il y a quelqu'un d'allumé en face.
  function up(d, p) {
    const D = N.dev[d]; if (D.off) return false; const i = D.ifs[p]; if (!i || i.shut) return false;
    if (/^Lo/.test(p)) return true;
    if (/\./.test(p)) return up(d, p.split('.')[0]);
    if (/^Po/.test(p)) return edges().some((e) => (e.a === d && e.pa === p) || (e.b === d && e.pb === p));
    if (/^Vlan/.test(p)) { const v = +p.slice(4); return !!D.vlans[v] && ports(d).some((q) => up(d, q) && porte(d, q, v)); }
    if (i.err) return false; const l = lien(d, p); return l ? actif(l.d, l.p) : surPort(d, p).length > 0;
  }
  const ports = (d) => Object.keys(N.dev[d].ifs).filter((p) => (phys(p) && !poActif(d, p)) || /^Po/.test(p));
  // --- Agrégats ---
  const LA = ['active', 'passive'], PA = ['desirable', 'auto'];
  const conf = (i) => [i.mode, i.avlan, i.native, i.allowed ? [...i.allowed].sort().join() : 'all', !!i.routed].join('|');
  function poEtat(d, p) { // P = dans l'agrégat, I = seul, s = suspendu, D = éteint
    const i = I(d, p); if (!i?.po) return null; if (!actif(d, p)) return 'D'; const l = lien(d, p); if (!l || !actif(l.d, l.p)) return 'D';
    const j = N.dev[l.d].kind === 'dumb' ? {} : I(l.d, l.p); const Po = I(d, 'Po' + i.po.n); if (!Po || Po.shut) return 'D';
    if (conf(Po) !== conf(i)) return 's';
    if (i.po.m === 'on') return 'P'; if (!j.po) return 'I'; const [a, b] = [i.po.m, j.po.m];
    const ok = (LA.includes(a) && LA.includes(b) && (a === 'active' || b === 'active')) || (PA.includes(a) && PA.includes(b) && (a === 'desirable' || b === 'desirable'));
    return ok && conf(I(l.d, 'Po' + j.po.n) || {}) === conf(j) ? 'P' : 'I';
  }
  const poActif = (d, p) => { const s = poEtat(d, p); return s === 'P' || s === 's'; };
  // Liens logiques : un agrégat compte pour un seul lien.
  function edges() {
    if (N._e && N._en === N._n) return N._e; const out = {}, L = [];
    for (const l of N.links) { if (l.cut || !actif(l.a, l.pa) || !actif(l.b, l.pb)) continue; const sa = poEtat(l.a, l.pa), sb = poEtat(l.b, l.pb); if (sa === 's' || sb === 's') continue;
      const pa = sa === 'P' ? 'Po' + I(l.a, l.pa).po.n : l.pa, pb = sb === 'P' ? 'Po' + I(l.b, l.pb).po.n : l.pb; const k = [l.a, pa, l.b, pb].join('|');
      if (out[k]) out[k].m.push(l); else L.push((out[k] = { a: l.a, pa, b: l.b, pb, m: [l] })); }
    N._e = L; N._en = N._n; return L;
  }
  const voisin = (d, p) => { for (const e of edges()) { if (e.a === d && e.pa === p) return { d: e.b, p: e.pb }; if (e.b === d && e.pb === p) return { d: e.a, p: e.pa }; } return null; };
  const cout = (d, p) => (/^Po/.test(p) ? 3 : /^Te/.test(p) ? 2 : /^Fa/.test(p) ? 19 : 4);
  // --- VLAN : mode réel du port, ce qui sort, ce qui entre ---
  function modeOp(d, p) {
    const i = I(d, p); if (i.routed) return 'routed'; if (i.mode === 'trunk' || i.mode === 'access') return i.mode;
    const v = voisin(d, p); if (!v || !isSw(N.dev[v.d])) return 'access'; const j = I(v.d, v.p); return j.mode === 'trunk' && !j.nonego ? 'trunk' : j.mode === 'desirable' ? 'trunk' : i.mode === 'desirable' && j.mode !== 'access' ? 'trunk' : 'access';
  }
  const accVlan = (d, p) => { const i = I(d, p); if (i.dot1x) { const s = i.auth; return s?.ok ? s.vlan || i.avlan : null; } return i.avlan; };
  function sort(d, p, v) { // étiquette en sortie : 0 = sans, n = VLAN n, null = ne sort pas
    const i = I(d, p), m = modeOp(d, p); if (m === 'routed') return null;
    if (m === 'trunk') return i.allowed && !i.allowed.has(v) ? null : i.native === v ? 0 : v;
    return accVlan(d, p) === v ? 0 : i.voice === v ? v : null;
  }
  function entre(d, p, tag) {
    const D = N.dev[d], i = I(d, p), m = modeOp(d, p); let v;
    if (m === 'trunk') { v = tag || i.native; if (i.allowed && !i.allowed.has(v)) return null; } else v = tag ? (tag === i.voice ? tag : null) : accVlan(d, p);
    return v && D.vlans[v] ? v : null;
  }
  const porte = (d, p, v) => modeOp(d, p) !== 'routed' && sort(d, p, v) != null;
  // --- Spanning tree, pour un VLAN ---
  const bid = (d, v) => { const D = N.dev[d]; return [(D.stp.prio[v] ?? 32768) + v, D.mac]; };
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; };
  function segs(v) { // segments partagés : un câble, ou un petit switch sans réglage et tout ce qui y est branché
    const out = [], par = {};
    for (const e of edges()) { const ends = [[e.a, e.pa], [e.b, e.pb]]; const du = ends.find(([d]) => N.dev[d].kind === 'dumb');
      const ok = ends.filter(([d, p]) => isSw(N.dev[d]) && N.dev[d].vlans[v] && porte(d, p, v)); if (!ok.length) continue;
      if (du) { if (!par[du[0]]) out.push((par[du[0]] = [])); par[du[0]].push(...ok); } else if (ok.length === 2) out.push(ok); }
    return out;
  }
  function stp(v) {
    N._s ??= {}; if (N._sn !== N._n) { N._s = {}; N._sn = N._n; } if (N._s[v]) return N._s[v];
    const S = segs(v), sw = Object.keys(N.dev).filter((d) => isSw(N.dev[d]) && N.dev[d].vlans[v] && !N.dev[d].off); const on = (d) => !N.dev[d].stp.off.has(v);
    const R = { root: {}, dist: {}, role: {}, rp: {}, loop: false };
    for (const d of sw) { R.root[d] = d; R.dist[d] = 0; }
    for (let k = 0; k < sw.length * 3; k++) for (const s of S) for (const [d, p] of s) { if (!on(d)) continue; for (const [e, q] of s) { if ((e === d) || !on(e)) continue; const c = R.dist[e] + cout(d, p); const x = [...bid(R.root[e], v), c, ...bid(e, v), portKey(q), portKey(p)], y = R.rp[d]?.x || [...bid(R.root[d], v), R.dist[d], ...bid(d, v), '', '']; if (cmp(bid(R.root[e], v), bid(d, v)) < 0 && cmp(x, y) < 0) { R.root[d] = R.root[e]; R.dist[d] = c; R.rp[d] = { p, x }; } } }
    for (const s of S) { const L = s.filter(([d]) => on(d)).map(([d, p]) => ({ d, p, x: [R.dist[d], ...bid(d, v), portKey(p)] })).sort((a, b) => cmp(a.x, b.x)); L.forEach((o, i) => { R.role[o.d + '|' + o.p] = R.rp[o.d]?.p === o.p ? 'Root' : i === 0 ? 'Desg' : L[0].d === o.d ? 'Back' : 'Altn'; }); }
    // Boucle : un cycle reste-t-il entre les ports qui transmettent ?
    const pr = {}; const f = (x) => (pr[x] === undefined || pr[x] === x ? (pr[x] = x) : (pr[x] = f(pr[x])));
    S.forEach((s, i) => s.forEach(([d, p]) => { if (/Altn|Back/.test(R.role[d + '|' + p] || '')) return; const a = f('s' + i), b = f(d); if (a === b) R.loop = true; else pr[a] = b; }));
    return (N._s[v] = R);
  }
  const bloque = (d, p, v) => /Altn|Back/.test(stp(v).role[d + '|' + p] || '');
  // --- Interfaces qui portent une adresse ---
  function l3(d) { const D = N.dev[d]; return Object.entries(D.ifs).filter(([p, i]) => (i.ip || i.ip6?.length) && (D.kind === 'rt' || i.routed || /^(Vlan|Lo)/.test(p) || /\./.test(p)) && up(d, p)).map(([p, i]) => ({ d, p, i, ads: [...(i.ip ? [{ ...ad(i.ip[0]), b: i.ip[1] }] : []), ...(i.ip6 || []).map((x) => ({ ...ad(x.split('/')[0]), b: +x.split('/')[1] }))] })); }
  // Diffusion : tout ce qu'une trame peut atteindre sans passer par un routeur.
  function flood(starts, offre) {
    const vu = new Set(), H = new Set(), L = [], q = []; let boucle = false;
    const arrive = (d, p, tag) => {
      const D = N.dev[d]; if (D.off) return; if (D.kind === 'dumb') return etat(d, tag);
      if (D.kind === 'rt' || I(d, p)?.routed) { for (const x of l3(d)) { const [b, s] = x.p.split('.'); if (b === p && (s ? (x.i.enc === tag && !x.i.encNat) || (!tag && x.i.encNat) : !tag) && !L.some((y) => y.d === d && y.p === x.p)) L.push(x); } return; }
      const v = entre(d, p, tag); if (!v || bloque(d, p, v)) return; if (offre && D.snoop.on && D.snoop.vlans.has(v) && !I(d, p).trust) return; etat(d, v);
    };
    const etat = (d, v) => { const k = d + '|' + v; if (vu.has(k)) return; vu.add(k); q.push([d, v]); };
    for (const s of starts) (s.v != null ? etat(s.d, s.v) : arrive(s.d, s.p, s.tag));
    while (q.length) {
      const [d, v] = q.shift(), D = N.dev[d];
      if (D.kind !== 'dumb') { if (stp(v).loop) boucle = true; const s = l3(d).find((x) => x.p === 'Vlan' + v); if (s && !L.some((y) => y.d === d && y.p === s.p)) L.push(s); }
      const P = D.kind === 'dumb' ? [...new Set([...N.links.filter((l) => l.a === d).map((l) => l.pa), ...N.links.filter((l) => l.b === d).map((l) => l.pb), ...Object.values(N.hosts).filter((x) => x.at?.[0] === d).map((x) => x.at[1])])] : ports(d);
      for (const p of P) { if (D.kind !== 'dumb' && (!up(d, p) || bloque(d, p, v))) continue; const t = D.kind === 'dumb' ? v : sort(d, p, v); if (t == null) continue;
        for (const x of surPort(d, p)) { const veut = x.tel && D.kind !== 'dumb' && I(d, p).voice ? I(d, p).voice : 0; if (veut === t) H.add(x.name); }
        const n = voisin(d, p); if (n) arrive(n.d, n.p, t); }
    }
    return { hosts: [...H].map((n) => N.hosts[n]), l3: L, boucle };
  }
  const memo = (k, f) => { if (N._mn !== N._n) { N._m = {}; N._mn = N._n; } return (N._m[k] ??= f()); };
  const prise = (x) => { if (!x.at || x.cut || !up(x.at[0], x.at[1]) && N.dev[x.at[0]].kind !== 'dumb') return []; const D = N.dev[x.at[0]]; const t = x.tel && D.kind !== 'dumb' && I(...x.at).voice ? I(...x.at).voice : 0; return [{ d: x.at[0], p: x.at[1], tag: t }]; };
  const depuisHote = (x, o) => memo('h' + x.name + !!o, () => flood(prise(x), o));
  function depuisIf(d, p, o) { return memo('i' + d + p + !!o, () => { if (/^Vlan/.test(p)) return flood([{ d, v: +p.slice(4) }], o); const [b] = p.split('.'), i = I(d, p); if (!up(d, p)) return { hosts: [], l3: [] }; const n = voisin(d, b), t = /\./.test(p) && !i.encNat ? i.enc : 0; const r = n ? flood([{ ...n, tag: t }], o) : { hosts: surPort(d, b), l3: [] }; return r; }); }
  // --- HSRP : qui porte l'adresse virtuelle ? ---
  function hsrpActif(ip) { const c = []; for (const d in N.dev) if (N.dev[d].kind !== 'dumb') for (const x of l3(d)) for (const [g, s] of Object.entries(x.i.hsrp || {})) if (s.ip === ip) c.push({ d, p: x.p, g, prio: s.prio ?? 100, pre: !!s.preempt, x, n: ad(x.i.ip[0]).n }); if (!c.length) return null; c.sort((a, b) => b.prio - a.prio || (b.n > a.n ? 1 : -1)); const cur = c.find((y) => y.d === N.hsrp[ip]); const a = !cur ? c[0] : c[0].prio > cur.prio && c[0].pre ? c[0] : cur; N.hsrp[ip] = a.d; return { ...a, tous: c }; }
  // --- Routes ---
  function ospfIfs(d) { const D = N.dev[d]; if (!D.ospf) return []; return l3(d).filter((x) => x.i.ip).map((x) => { const a = ad(x.i.ip[0]); const n = D.ospf.nets.find((y) => (a.n & ~y.w) === (y.n & ~y.w)); const ar = x.i.ospfArea ?? n?.area; return ar == null ? null : { ...x, area: String(ar), pas: D.ospf.passive.has(x.p) || (D.ospf.passDef && !D.ospf.actifs.has(x.p)) }; }).filter(Boolean); }
  function voisinsOspf(d) { return memo('o' + d, () => { const out = []; for (const x of ospfIfs(d)) { if (x.pas || /^Lo/.test(x.p)) continue; for (const y of depuisIf(d, x.p).l3) { if (y.d === d) continue; const z = ospfIfs(y.d).find((k) => k.p === y.p); if (z && !z.pas && z.area === x.area && z.i.ip[1] === x.i.ip[1] && dans(ad(z.i.ip[0]), ad(x.i.ip[0]), x.i.ip[1])) out.push({ d: y.d, p: x.p, ip: z.i.ip[0], area: x.area }); } } return out; }); }
  function statOk(d, r, f) { if (r.if) return up(d, r.if); const a = ad(r.nh); return l3(d).find((x) => x.ads.some((y) => y.f === f && dans(a, y, y.b))); }
  function routes(d, f = 4) {
    return memo('r' + d + f, () => {
      const D = N.dev[d], R = []; for (const x of l3(d)) for (const a of x.ads) if (a.f === f) { R.push({ c: 'C', n: net(a, a.b), b: a.b, if: x.p, ad: 0, f }); }
      if (!D.routing && D.kind !== 'rt') { if (f === 4 && D.gw) { const x = l3(d).find((y) => y.ads.some((a) => a.f === 4 && dans(ad(D.gw), a, a.b))); if (x) R.push({ c: 'S', n: 0n, b: 0, nh: D.gw, if: x.p, ad: 1, f, dgw: true }); } return R; }
      for (const r of D.routes) if (r.f === f) { const o = statOk(d, r, f); if (o) R.push({ c: 'S', n: r.n, b: r.b, nh: r.nh, if: r.if || o.p, ad: r.ad ?? 1, f }); }
      if (f === 4 && D.ospf) {
        const dist = { [d]: 0 }, first = {}, Q = [d];
        while (Q.length) { const c = Q.shift(); for (const n of voisinsOspf(c)) if (dist[n.d] == null) { dist[n.d] = dist[c] + 1; first[n.d] = c === d ? n : first[c]; Q.push(n.d); } }
        for (const o in first) { for (const x of ospfIfs(o)) R.push({ c: 'O', n: net(ad(x.i.ip[0]), x.i.ip[1]), b: x.i.ip[1], nh: first[o].ip, if: first[o].p, ad: 110, m: dist[o] + 1, f }); const E = N.dev[o]; if (E.ospf.defaut && E.routes.some((r) => r.f === 4 && r.b === 0 && statOk(o, r, 4))) R.push({ c: 'O*E2', n: 0n, b: 0, nh: first[o].ip, if: first[o].p, ad: 110, m: 1, f }); }
      }
      const best = {}; for (const r of R) { const k = r.n + '/' + r.b; const y = best[k]; if (!y || r.ad < y.ad || (r.ad === y.ad && (r.m || 0) < (y.m || 0))) best[k] = r; }
      return Object.values(best).sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : a.b - b.b));
    });
  }
  const choix = (d, a) => routes(d, a.f).filter((r) => dans(a, { f: a.f, n: r.n }, r.b)).sort((x, y) => y.b - x.b)[0];
  // --- Listes d'accès ---
  const mm = (x, a) => !x || x.any || (a.f === 4 && (a.n & ~x.w) === (x.n & ~x.w));
  function acl(D, nom, k, compte = true) { const L = D.acls[nom]; if (!L || !L.r.length) return true; for (const r of L.r) { if (r.rem) continue; if (r.p && r.p !== 'ip' && r.p !== k.proto) continue; if (!mm(r.s, k.src) || (L.t === 'ext' && !mm(r.d, k.dst))) continue; if (r.dp != null && r.dp !== k.dport) continue; if (r.sp != null && r.sp !== k.sport) continue; if (r.est && !k.est) continue; if (r.icmp && r.icmp !== k.icmp) continue; if (compte) r.hits = (r.hits || 0) + 5; return r.act === 'permit'; } return false; }
  // --- Un paquet, saut par saut ---
  const adr = (x) => [x.ip && ad(x.ip), ...(x.aussi || []).map(ad), x.v6 && ad(x.v6)].filter(Boolean);
  function livre(seg, nh, from) { if (seg.boucle) return { boucle: true }; for (const x of seg.l3) { if (x.d === from) continue; if (x.ads.some((a) => eq(a, nh))) return { d: x.d, p: x.p }; } if (nh.f === 4) { const s = f4(nh.n); if (seg.l3.some((x) => Object.values(x.i.hsrp || {}).some((g) => g.ip === s))) { const a = hsrpActif(s); if (a && a.d !== from) return { d: a.d, p: a.p }; } } const h = seg.hosts.find((x) => x.name !== from && adr(x).some((a) => eq(a, nh))); return h ? { h } : null; }
  function marche(from, k, inIf = null) { // k = { src, dst, proto, sport, dport, icmp, est }
    let cur = from; k = { ...k }; const path = [from]; const F = (why, x = {}) => ({ ok: false, why, at: cur, path, k, ...x });
    for (let t = 0; t < 16; t++) {
      const H = N.hosts[cur]; let r;
      if (H) {
        if (adr(H).some((a) => eq(a, k.dst))) return { ok: true, at: cur, path, k };
        if (H.isp && prive(k.dst)) return F('prive'); const me = adr(H).find((a) => a.f === k.dst.f); if (!me) return F('sansip'); const b = k.dst.f === 4 ? H.b : 64; const nh = dans(k.dst, me, b) ? k.dst : k.dst.f === 4 ? (H.gw ? ad(H.gw) : null) : H.gw6 ? ad(H.gw6) : null; if (!nh) return F('sansgw');
        const seg = depuisHote(H); r = livre(seg, nh, cur); if (r?.boucle) return F('boucle'); if (!r) return F('arp', { nh: fa(nh) });
      } else {
        const D = N.dev[cur]; const i = inIf && D.ifs[inIf];
        if (i?.aclIn && k.src.f === 4 && !acl(D, i.aclIn, k)) return F('acl', { acl: i.aclIn, if: inIf });
        if (i?.nat === 'outside' && k.dst.f === 4) { const s = D.nat.stat.find((x) => eq(ad(x.g === 'if' ? D.ifs[x.gif]?.ip?.[0] : x.g), k.dst) && (!x.gp || (x.gp === k.dport && x.pr === k.proto))); const dy = N.nat.find((x) => x.d === cur && x.ig === fa(k.dst) && x.og === fa(k.src)); if (s) { k.dst = ad(s.l); if (s.lp) k.dport = s.lp; } else if (dy) k.dst = ad(dy.il); }
        if (l3(cur).some((x) => x.ads.some((a) => eq(a, k.dst))) || (k.dst.f === 4 && hsrpActif(f4(k.dst.n))?.d === cur)) return { ok: true, at: cur, path, k };
        if (inIf && D.kind !== 'rt' && (k.dst.f === 4 ? !D.routing : !D.routing6)) return F('norouting'); if (inIf && D.kind === 'rt' && k.dst.f === 6 && !D.routing6) return F('norouting6');
        const ro = choix(cur, k.dst); if (!ro) return F('noroute'); const o = D.ifs[ro.if];
        if (i?.nat === 'inside' && o?.nat === 'outside' && k.src.f === 4) { const s = D.nat.stat.find((x) => eq(ad(x.l), k.src) && (!x.lp || x.lp === k.sport)); if (s) { k.src = ad(s.g === 'if' ? o.ip[0] : s.g); if (s.gp) k.sport = s.gp; } else for (const x of D.nat.dyn) if (D.acls[x.acl] && acl(D, x.acl, k)) { const g = x.if ? D.ifs[x.if]?.ip?.[0] : D.nat.pools[x.pool]?.[0]; if (!g) continue; const il = fa(k.src), og = fa(k.dst); if (!N.nat.some((y) => y.d === cur && y.il === il && y.og === og && y.pr === k.proto)) N.nat.push({ d: cur, il, ig: g, og, pr: k.proto, dp: k.dport, sp: 49152 + N.nat.length * 7 }); k.src = ad(g); break; } }
        if (o?.aclOut && inIf && k.src.f === 4 && !acl(D, o.aclOut, k)) return F('acl', { acl: o.aclOut, if: ro.if });
        const nh = ro.nh ? ad(ro.nh) : k.dst; r = livre(depuisIf(cur, ro.if), nh, cur); if (r?.boucle) return F('boucle'); if (!r) return F('arp', { nh: fa(nh), if: ro.if });
      }
      cur = r.h ? r.h.name : r.d; inIf = r.p || null; path.push(cur);
    }
    return F('ttl');
  }
  const srcDe = (n, dst, src) => { if (src) return src; const H = N.hosts[n]; if (H) return adr(H).find((a) => a.f === dst.f); const r = choix(n, dst); const x = r && l3(n).find((y) => y.p === r.if); return x?.ads.find((a) => a.f === dst.f && (!r.nh || dans(ad(r.nh), a, a.b))) || x?.ads.find((a) => a.f === dst.f); };
  // Aller et retour. proto 'icmp', ou 'tcp'/'udp' + port. Rend { ok, sens, why, at, port? }
  function essai(from, dst, o = {}) {
    const d = typeof dst === 'string' ? ad(dst) || (N.hosts[dst] && ad(N.hosts[dst].ip)) : dst; if (!d) return { ok: false, why: 'cible', at: from }; const s = srcDe(from, d, o.src && ad(o.src)); if (!s) return { ok: false, why: N.hosts[from] ? 'sansip' : 'noroute', at: from, sens: 'aller' };
    const pr = o.proto || 'icmp'; const a = marche(from, { src: s, dst: d, proto: pr, sport: 50123, dport: o.port, icmp: 'echo' }); if (!a.ok) return { ...a, sens: 'aller' };
    const T = N.hosts[a.at]; if (pr !== 'icmp' && T && !(T.open || []).includes(a.k.dport)) return { ok: false, why: 'ferme', at: a.at, sens: 'aller', path: a.path };
    const b = marche(a.at, { src: a.k.dst, dst: a.k.src, proto: pr, sport: a.k.dport, dport: a.k.sport, icmp: 'echo-reply', est: true }); return b.ok ? { ok: b.at === from, why: b.at === from ? null : 'autre', path: a.path, at: a.at, retour: b.path } : { ...b, sens: 'retour', path: a.path };
  }
  const POURQUOI = { arp: (r) => `${r.at} cherche ${r.nh} sur son réseau, et personne ne répond.`, acl: (r) => `${r.at} bloque le paquet : liste d’accès ${r.acl} sur ${r.if}.`, noroute: (r) => `${r.at} n’a pas de route vers cette adresse.`, norouting: (r) => `${r.at} reçoit le paquet, mais le routage IP n’est pas activé.`, norouting6: (r) => `${r.at} reçoit le paquet, mais le routage IPv6 n’est pas activé.`, prive: () => 'Internet ne sait pas répondre à une adresse privée : il manque le NAT.', sansip: (r) => `${r.at} n’a pas d’adresse IP valable.`, sansgw: (r) => `${r.at} n’a pas de passerelle.`, boucle: () => 'Le réseau est saturé : une boucle fait tourner les mêmes trames sans fin.', ferme: (r) => `${r.at} répond, mais ce port est fermé.`, ttl: () => 'Le paquet tourne en rond entre deux routeurs.', autre: () => 'La réponse part ailleurs.', cible: () => 'Nom inconnu.' };
  const dit = (r) => (r.ok ? 'Réponse reçue.' : (r.sens === 'retour' ? 'L’aller passe, pas le retour. ' : '') + (POURQUOI[r.why]?.(r) || 'Pas de réponse.'));
  // --- DHCP ---
  function bail(H) {
    const seg = depuisHote(H); if (seg.boucle) return null; const offres = [];
    const pris = (s) => Object.values(N.hosts).some((x) => x !== H && x.ip === s); const premier = (o, b, de, a, excl = []) => { const fin = (1n << BigInt(32 - b)) - 1n; for (let i = 1n; i < fin; i++) { const n = net(o, b) + i, s = f4(n); if (excl.some(([x, y]) => n >= x && n <= y) || pris(s) || s === a.gw || (de && n < de)) continue; return s; } return null; };
    for (const S of seg.hosts) if (S.dhcpd && S !== H && depuisHote(S, true).hosts.includes(H)) for (const c of S.dhcpd) { const a = ad(c.net); if (!dans(ad(S.ip), a, c.b)) continue; offres.push({ rang: S.pirate ? 0 : 1, f: () => ({ ip: premier(a, c.b, c.de && ad(c.de).n, c), b: c.b, gw: c.gw, dns: c.dns, de: S.name }) }); }
    for (const x of seg.l3) if (x.i.ip) { const D = N.dev[x.d], a = ad(x.i.ip[0]); if (!depuisIf(x.d, x.p, true).hosts.includes(H)) continue;
      const po = Object.entries(D.dhcp.pools).find(([, y]) => y.n != null && dans(a, { f: 4, n: y.n }, y.b)); if (po && !D.dhcp.off) offres.push({ rang: 2, f: () => ({ ip: premier(a, po[1].b, null, { gw: x.i.ip[0] }, D.dhcp.excl), b: po[1].b, gw: po[1].gw, dns: po[1].dns, de: x.d, pool: po[0] }) });
      for (const h of x.i.helper || []) { const S = Object.values(N.hosts).find((y) => y.ip === h); if (!S?.dhcpd || !essai(x.d, h, { src: x.i.ip[0] }).ok) continue; const c = S.dhcpd.find((y) => dans(a, ad(y.net), y.b)); if (c) offres.push({ rang: 2, f: () => ({ ip: premier(a, c.b, c.de && ad(c.de).n, c), b: c.b, gw: c.gw, dns: c.dns, de: S.name }) }); } }
    offres.sort((p, q) => p.rang - q.rang); const o = offres[0]?.f(); return o?.ip ? o : null;
  }
  // --- Mise à jour générale après chaque changement ---
  const ERR = { bpduguard: ['%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port {p} with BPDU Guard enabled. Disabling port.', 'bpduguard'], 'psecure-violation': ['%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address {x} on port {P}.', 'psecure-violation'], 'channel-misconfig': ['%SPANTREE-2-CHNL_MISCFG: Detected loop due to etherchannel misconfiguration of {p}', 'channel-misconfig'] };
  const long = (p) => p.replace(/^Gi/, 'GigabitEthernet').replace(/^Te/, 'TenGigabitEthernet').replace(/^Fa/, 'FastEthernet').replace(/^Po/, 'Port-channel').replace(/^Lo/, 'Loopback');
  function tombe(d, p, e, x = '') { const i = I(d, p); if (i.err) return false; i.err = e; N._n++; N.log(d, ERR[e][0].replace('{p}', p).replace('{P}', long(p)).replace('{x}', x)); N.log(d, `%PM-4-ERR_DISABLE: ${ERR[e][1]} error detected on ${p}, putting ${p} in err-disable state`); return true; }
  function tick() {
    N._n++;
    for (let tour = 0; tour < 6; tour++) {
      let ch = false;
      for (const d in N.dev) { const D = N.dev[d]; if (!isSw(D) || D.off) continue; for (const p in D.ifs) { const i = D.ifs[p]; if (!phys(p) || i.shut || i.err) continue;
        const l = lien(d, p); const bg = i.bpduguard ?? (D.stp.bgDef && (i.portfast ?? D.stp.pfDef));
        if (bg && l && actif(l.d, l.p) && (isSw(N.dev[l.d]) || segs(accVlan(d, p) || 1).some((s) => s.some(([a, b]) => a === d && b === p) && s.length > 1))) { ch = tombe(d, p, 'bpduguard') || ch; continue; }
        if (i.po?.m === 'on' && l && isSw(N.dev[l.d]) && actif(l.d, l.p) && I(l.d, l.p).po?.m !== 'on') { ch = tombe(d, p, 'channel-misconfig') || ch; continue; }
        if (i.psec?.on) { const m = surPort(d, p).map((x) => x.mac); for (const a of m) { if (i.psec.macs.includes(a)) continue; if (i.psec.macs.length < i.psec.max) i.psec.macs.push(a); else { i.psec.n = (i.psec.n || 0) + 1; i.psec.last = a; if (i.psec.viol === 'shutdown') { ch = tombe(d, p, 'psecure-violation', a) || ch; break; } } } }
      } }
      if (!ch) break;
    }
    for (const x of Object.values(N.hosts)) if (x.dhcp) { x.ip = null; x.gw = null; }
    for (let k = 0; k < 2; k++) {
      for (const x of Object.values(N.hosts)) if (x.dhcp && !x.ip) { N._n++; const o = bail(x); if (o) { x.ip = o.ip; x.b = o.b; x.gw = o.gw; x.dns = o.dns; x.bail = o; } else { x.bail = null; } }
      // 802.1X : le port reste fermé tant que le serveur RADIUS n'a pas dit oui.
      for (const d in N.dev) { const D = N.dev[d]; if (!isSw(D)) continue; for (const p in D.ifs) { const i = D.ifs[p]; if (!i.dot1x) continue; const h = surPort(d, p)[0]; let s = null;
        if (h && D.aaa.dot1x && D.aaa.on) { const srv = Object.values(D.radius).find((r) => r.ip); const vu = srv && essai(d, srv.ip).ok; s = !srv ? { ok: false, r: 'aucun serveur RADIUS' } : !vu ? { ok: false, r: 'serveur RADIUS injoignable' } : (N.nps?.({ d, D, h, key: srv.key, mab: !!i.mab }) || { ok: false, r: 'refusé' }); s.m = h.cert || h.eap ? 'dot1x' : 'mab'; s.h = h.name; if (!s.ok && i.failVlan && vu) s = { ...s, ok: true, vlan: i.failVlan, invite: true }; } i.auth = s; } }
      N._n++;
    }
    for (const x of Object.values(N.hosts)) { x.v6 = null; x.gw6 = null; if (x.no6) continue; const s = depuisHote(x).l3.find((y) => N.dev[y.d].routing6 && y.ads.some((a) => a.f === 6 && a.b === 64)); if (s) { const a = s.ads.find((y) => y.f === 6); const e = ll6(x.mac).n & ((1n << 64n) - 1n); x.v6 = x.v6fixe || f6(net(a, 64) | e); x.gw6 = f6(a.n); } }
    N._n++;
    for (const x of Object.values(N.hosts)) if (x.dhcp && !x.ip) { x.ip = `169.254.${(x.mac.charCodeAt(12) * 7) % 250}.${(x.mac.charCodeAt(13) * 11) % 250}`; x.b = 16; x.gw = null; }
    N._n++;
    // Journaux : ports et voisins qui changent d'état.
    for (const d in N.dev) { const D = N.dev[d]; if (D.kind === 'dumb') continue; const now = {}; for (const p in D.ifs) now[p] = up(d, p); for (const o of voisinsOspf(d)) now['ospf ' + o.d] = o; if (D._vu) for (const k in { ...D._vu, ...now }) { const a = !!D._vu[k], b = !!now[k]; if (a === b) continue; if (k.startsWith('ospf ')) { const o = now[k] || D._vu[k]; N.log(d, `%OSPF-5-ADJCHG: Process ${D.ospf?.id || 1}, Nbr ${o.ip} on ${long(o.p)} from ${b ? 'LOADING to FULL, Loading Done' : 'FULL to DOWN, Neighbor Down'}`); } else if (D.ifs[k] || a) N.log(d, `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${long(k)}, changed state to ${b ? 'up' : 'down'}`); } D._vu = now; }
  }
  return Object.assign(N, { up, ports, lien, voisin, surPort, poEtat, modeOp, sort, entre, porte, stp, bloque, l3, flood, depuisHote, depuisIf, hsrpActif, routes, choix, voisinsOspf, ospfIfs, essai, dit, tick, long, accVlan, isSw, phys, cout, bid, marche });
}
