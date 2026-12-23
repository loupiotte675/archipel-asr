// Le labo de l'île des pirates : une machine Kali simulée, ses outils, et les cibles du labo. TOUT est faux :
// aucune commande ne touche un vrai réseau, les outils ne savent parler qu'aux machines inventées ci-dessous.
//
// kaliEnv({ ip }) → X (un lxEnv) ; tools(X, net) y ajoute les commandes.
// net = { scope: '192.168.56', hosts: [{ ip, name, os, ports(): [{ port, svc, ver, state, hid }], shares?(), localAdmin?(), srv?: X }], zone: {}, whois: {} }
// Évènements : hk-out { target } (hors périmètre), le reste passe par lx-run { line, out }.
import { lxEnv, addD, addF, svc } from './linux.js';

// ---------- Une vraie empreinte SHA-256 (pour que les hashs du jeu soient exacts) ----------
const K256 = (() => { const k = []; for (let n = 2; k.length < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) k.push((Math.cbrt(n) % 1) * 4294967296 >>> 0); } return k; })();
export function sha256(text) {
  const b = [...new TextEncoder().encode(text)], bits = b.length * 8;
  b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(Math.floor(bits / 2 ** (8 * i)) & 255);
  const H = [2, 3, 5, 7, 11, 13, 17, 19].map((n) => (Math.sqrt(n) % 1) * 4294967296 >>> 0), r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 64; i++) { if (i < 16) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3]; else { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0; } }
    let [a, B, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & B) ^ (a & c) ^ (B & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = B; B = a; a = (t1 + t2) | 0; }
    [a, B, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map((v) => v.toString(16).padStart(8, '0')).join('');
}

// La petite liste de mots de passe trop connus (inventée, dans l'esprit des vraies listes).
export const MOTS = ['123456', 'azerty', 'password', 'motdepasse', 'bonjour', 'soleil', 'doudou', 'marseille', 'loulou', 'chocolat', 'azerty123', 'Bonjour123', 'Soleil2026', 'Entreprise2026', 'Printemps2026!', 'Bienvenue1', 'admin', 'admin123', 'imprimante', 'Noel2026', 'football', 'jetaime', 'iloveyou', 'qwerty', 'Welcome1', 'Toulouse31', 'Compta2026', 'p@ssw0rd', 'P@ssw0rd!', 'Sauvegarde1'];
export const LISTE = '/usr/share/wordlists/mots-courants.txt';

export function kaliEnv({ ip = '192.168.56.50', pkgs = true } = {}) {
  const X = lxEnv({ host: 'kali', user: 'kali', cwd: '/home/kali', net: { ifname: 'eth0', ip, prefix: 24, gw: '192.168.56.1', mac: '08:00:27:4c:1a:50' }, reach: new Set() });
  X.kali = true;
  Object.assign(X.os, { id: 'kali', name: 'Kali GNU/Linux Rolling', ver: '2026.4', code: 'kali-rolling', kernel: '6.16.8+kali-amd64' });
  delete X.users.admin; for (const g of Object.keys(X.groups)) X.groups[g] = X.groups[g].filter((u) => u !== 'admin'); delete X.groups.admin;
  for (const k of [...X.fs.keys()]) if (k.startsWith('/home/admin') || k.endsWith('/crontabs/admin')) X.fs.delete(k);
  X.users.kali = { uid: 1000, groups: ['kali', 'sudo', 'users'], home: '/home/kali', shell: '/bin/bash', locked: false, pw: true };
  X.groups.kali = []; X.groups.sudo.push('kali'); X.groups.users.push('kali');
  addD(X, '/home/kali', { owner: 'kali', group: 'kali' });
  addF(X, LISTE, MOTS.join('\n') + '\n');
  if (pkgs) for (const [n, v, d] of [['nmap', '7.95', 'scanner de réseau'], ['john', '1.9.0', 'teste la solidité des mots de passe'], ['hydra', '9.5', 'teste des connexions en ligne'], ['smbclient', '4.21', 'client pour les dossiers partagés'], ['exiftool', '13.00', 'lit les métadonnées des fichiers'], ['tcpdump', '4.99', 'écoute le réseau']]) { X.pkgs.installed.set(n, v); X.pkgs.repo[n] = { ver: v, desc: d }; }
  X.os.kali = true;
  return X;
}
export const kf = (X, name, content, o = {}) => addF(X, `/home/kali/${name}`, content, { owner: 'kali', group: 'kali', ...o });

// ---------- Un serveur du labo (Debian), visible par nmap ----------
// ports : [{ port, proc (service systemd), svc (nom nmap), pkg?, prod? , ver?, hid? }]
export function labServer({ host, ip, ports, setup }) {
  const X = lxEnv({ host, net: { ifname: 'ens18', ip, prefix: 24, gw: '192.168.56.1', mac: '08:00:27:8e:22:14' }, ports: [] });
  X.fs.get('/etc/hostname').content = host + '\n';
  X.fs.get('/etc/hosts').content = `127.0.0.1\tlocalhost\n${ip}\t${host}\n`;
  X.reach = new Set(['192.168.56.1']); X.ufw = { on: false, deny: new Set() };
  X.addPort = (p) => {
    X.ports.push({ p: 'tcp', ...p });
    if (p.proc !== 'sshd' && !X.svcs[p.proc]) svc(X, p.proc, { desc: p.desc || p.prod || p.proc, logs: [`Started ${p.proc}.service.`] });
    if (p.pkg) { X.pkgs.installed.set(p.pkg, p.ver); X.pkgs.repo[p.pkg] = { ver: p.ver, desc: p.prod || p.pkg, ...(p.newver ? { newver: p.newver } : {}) }; }
  };
  X.addPort({ port: 22, proc: 'sshd', svc: 'ssh', prod: 'OpenSSH', ver: '9.2p1 Debian 2' });
  for (const p of ports || []) X.addPort(p);
  X.cmds = { ufw: ufwCmd, sha256sum: shaCmd, diff: diffCmd, echo: echoCmd };
  setup?.(X);
  return X;
}
const alive = (X, p) => (p.proc === 'sshd' ? X.svcs.ssh : X.svcs[p.proc])?.active === 'active';
export const openPorts = (X) => X.ports.filter((p) => alive(X, p)).map((p) => ({ port: p.port, svc: p.svc || p.proc, ver: `${p.prod || p.proc} ${p.pkg ? X.pkgs.installed.get(p.pkg) || p.ver : p.ver || ''}`.trim(), hid: p.hid, state: X.ufw.on && X.ufw.deny.has(p.port) ? 'filtered' : 'open' }));
export const srvHost = (X, os = 'Linux 6.X') => ({ ip: X.net.ip, name: X.host, os, srv: X, ports: () => openPorts(X) });

function ufwCmd({ args, root, x, S, O, E }) {
  if (!root) return E('ERROR: You need to be root to run this script (relance avec sudo).');
  const [sub, port] = args; const n = parseInt(port, 10);
  if (sub === 'enable') { x.ufw.on = true; S.emit('hk-ufw', { sub }); return O('Le pare-feu est actif et lancé au démarrage du système\n'); }
  if (sub === 'disable') { x.ufw.on = false; return O('Le pare-feu est arrêté et désactivé au démarrage du système\n'); }
  if (sub === 'status') return O(x.ufw.on ? `État : actif\n\nVers                       Action      De\n----                       ------      --\n${[...x.ufw.deny].map((p) => `${`${p}/tcp`.padEnd(26)} DENY        Anywhere\n`).join('')}` : 'État : inactif\n');
  if ((sub === 'deny' || sub === 'allow') && n) { if (sub === 'deny') x.ufw.deny.add(n); else x.ufw.deny.delete(n); S.emit('hk-ufw', { sub, port: n }); return O(`La règle a été ajoutée${x.ufw.on ? '' : ' (pare-feu encore éteint : sudo ufw enable)'}\n`); }
  return E('ufw : essaie sudo ufw deny 3306, sudo ufw enable, sudo ufw status');
}
function shaCmd({ args, stdin, read, O, E }) {
  if (!args.length || args[0] === '-') return O(`${sha256(stdin || '')}  -\n`);
  let out = ''; for (const f of args) { const r = read(f); if (r.e) return E(r.e); out += `${sha256(r.t)}  ${f}\n`; } return O(out);
}
const echoCmd = ({ a, O }) => { const n = a[0] === '-n'; return O((n ? a.slice(1) : a).join(' ') + (n ? '' : '\n')); };
function diffCmd({ args, read, E }) {
  if (args.length < 2) return E('diff : il faut deux fichiers : diff avant.txt apres.txt', 2);
  const [A, B] = args.map(read); if (A.e || B.e) return E(A.e || B.e, 2);
  const la = A.t.trimEnd().split('\n'), lb = B.t.trimEnd().split('\n');
  const o = [...la.filter((l) => !lb.includes(l)).map((l) => `< ${l}`), ...lb.filter((l) => !la.includes(l)).map((l) => `> ${l}`)];
  return { out: o.length ? o.join('\n') + '\n' : '', err: '', code: o.length ? 1 : 0 };
}

// ---------- Les outils de Kali ----------
export function tools(X, net) {
  const now = '2026-12-22 09:30 CET';
  const byName = (t) => net.hosts.find((h) => h.ip === t || h.name === t || `${h.name}.labo.example` === t || h.alias === t);
  const inScope = (ip) => (net.allowed ? net.allowed(ip) : ip.startsWith(net.scope + '.'));
  // La cible d'un outil : { hosts } ou { e }
  function target(t, S) {
    const out = (what) => { S.emit('hk-out', { target: what }); return { e: `🛑 ${what} est HORS du périmètre autorisé. Le simulateur bloque la commande.\n   Dans la vraie vie, continuer serait un délit. Relis ~/autorisation.txt.` }; };
    if (!t) return { e: 'Il manque la cible (une adresse IP, un nom, ou un réseau comme 192.168.56.0/24).' };
    const m = t.match(/^(\d+\.\d+\.\d+)\.(\d+)(?:\/(\d+)|-(\d+))?$/);
    if (m && (m[3] || m[4])) {
      if (m[1] !== net.scope || (m[3] && +m[3] < 24)) return out(t);
      return { range: true, n: m[4] ? +m[4] - +m[2] + 1 : 256, hosts: net.hosts.filter((h) => { const k = +h.ip.split('.')[3]; return inScope(h.ip) && (!m[4] || (k >= +m[2] && k <= +m[4])); }) };
    }
    const h = byName(t);
    if (h ? !inScope(h.ip) : m ? !inScope(t) : true) return h || m || /\./.test(t) ? out(t) : { e: `Failed to resolve "${t}".` };
    return { n: 1, hosts: h ? [h] : [] };
  }

  X.cmds = {
    nmap({ a, root, O, E, write, S }) {
      let ports = null, oN = null, sn = false, sV = false, os = false; const tg = [];
      for (let i = 0; i < a.length; i++) {
        const w = a[i];
        if (w === '-p') ports = a[++i]; else if (/^-p/.test(w)) ports = w.slice(2);
        else if (w === '-oN') oN = a[++i];
        else if (w === '-sn') sn = true; else if (w === '-sV') sV = true; else if (w === '-A') { sV = os = true; } else if (w === '-O') os = true;
        else if (/^-(sT|Pn|n|v|T[0-5]|F|sC)$/.test(w) || w === '--open') continue;
        else if (w === '-sS') { if (!root) return E('You requested a scan type which requires root privileges.\nQUITTING! (relance avec sudo)'); } else if (w.startsWith('-')) return E(`nmap: unrecognized option '${w}'\n(Ici : -sn, -sV, -p, -p-, -O, -A, -oN fichier)`); else tg.push(w);
      }
      if (os && !root) return E('TCP/IP fingerprinting (for OS scan) requires root privileges.\nQUITTING! (relance avec sudo)');
      const t = target(tg[0], S); if (t.e) return E(t.e);
      const want = !ports ? null : ports === '-' ? () => true : (() => { const parts = ports.split(','); return (p) => parts.some((r) => { const [x, y] = r.split('-').map(Number); return p >= x && p <= (y || x); }); })();
      const count = !ports ? 1000 : ports === '-' ? 65535 : ports.split(',').reduce((s, r) => { const [x, y] = r.split('-').map(Number); return s + (y ? y - x + 1 : 1); }, 0);
      let o = `Starting Nmap 7.95 ( https://nmap.org ) at ${now}\n`;
      for (const h of t.hosts) {
        o += `Nmap scan report for ${h.name ? `${h.name} (${h.ip})` : h.ip}\nHost is up (0.00042s latency).\n`;
        if (sn) { o += h.mac ? `MAC Address: ${h.mac}\n` : ''; continue; }
        const all = h.ports().sort((p, q) => p.port - q.port);
        const list = all.filter((p) => (want ? want(p.port) : !p.hid));
        if (!want || count > 20) { if (count > list.length) o += list.length ? `Not shown: ${count - list.length} closed tcp ports (reset)\n` : `All ${count} scanned ports on ${h.name} (${h.ip}) are in ignored states.\nNot shown: ${count} closed tcp ports (reset)\n`; } else for (const p of ports.split(',').filter((r) => /^\d+$/.test(r) && !list.some((q) => q.port === +r))) list.push({ port: +p, svc: 'unknown', state: 'closed' });
        if (list.length) o += `PORT      STATE    SERVICE${sV ? '        VERSION' : ''}\n` + list.map((p) => `${`${p.port}/tcp`.padEnd(9)} ${p.state.padEnd(8)} ${sV ? p.svc.padEnd(14) + ' ' + (p.state === 'open' ? p.ver || '' : '') : p.svc}`.trimEnd()).join('\n') + '\n';
        if (os) o += `Running: ${h.os}\n`;
        o += '\n';
      }
      if (!t.hosts.length) o += 'Note: Host seems down.\n';
      o += `Nmap done: ${t.n} IP address${t.n > 1 ? 'es' : ''} (${t.hosts.length} host${t.hosts.length > 1 ? 's' : ''} up) scanned in ${ports === '-' ? '14.82' : t.range ? '3.21' : '0.24'} seconds\n`;
      if (oN) { const e = write(oN, `# Nmap 7.95 scan : nmap ${a.join(' ')}\n` + o.split('\n').slice(1, -2).join('\n') + '\n'); if (e) return E(e); }
      return O(o);
    },
    whois({ args, O, E }) { const w = net.whois?.[(args[0] || '').toLowerCase()]; return w ? O(w) : E(args[0] ? `No match for "${args[0]}".` : 'whois : donne un nom de domaine'); },
    dig({ a, O, E }) {
      const short = a.includes('+short'); const w = a.filter((v) => !/^[+@-]/.test(v)); let type = 'A', name = null;
      for (const v of w) if (/^(A|MX|TXT|NS|CNAME|ANY)$/i.test(v)) type = v.toUpperCase(); else name = v.toLowerCase();
      if (!name) return E('dig : exemple : dig entreprise.example MX');
      const z = net.zone?.[name] || {}, rec = type === 'ANY' ? Object.entries(z).flatMap(([k, l]) => l.map((r) => [k, r])) : (z[type] || []).map((r) => [type, r]);
      if (short) return O(rec.map(([, r]) => r + '\n').join(''));
      return O(`; <<>> DiG 9.20 <<>> ${a.join(' ')}\n;; status: ${net.zone?.[name] ? 'NOERROR' : 'NXDOMAIN'}, ANSWER: ${rec.length}\n\n;; QUESTION SECTION:\n;${name}.\t\tIN\t${type}\n${rec.length ? `\n;; ANSWER SECTION:\n${rec.map(([k, r]) => `${name}.\t3600\tIN\t${k}\t${r}`).join('\n')}\n` : ''}\n;; Query time: 4 msec\n`);
    },
    exiftool({ a, args, x, O, E, read }) { let o = ''; if (a.includes('-all=')) { let k = 0; for (const f of args) { const r = read(f); if (r.e) return E(r.e); const n = [...x.fs.entries()].find(([p]) => p.endsWith('/' + f.split('/').pop()))?.[1]; if (n) { n.meta = null; k++; } } return O(`    ${k} image files updated\n`); } for (const f of args) { const r = read(f); if (r.e) return E(r.e); const n = [...x.fs.entries()].find(([k]) => k.endsWith('/' + f.split('/').pop()))?.[1]; o += `${args.length > 1 ? `======== ${f}\n` : ''}File Name                       : ${f.split('/').pop()}\n${Object.entries(n?.meta || { Note: 'aucune métadonnée' }).map(([k, v]) => `${k.padEnd(32)}: ${v}`).join('\n')}\n`; } return o ? O(o) : E('exiftool : donne un fichier'); },
    curl({ a, O, E, S }) {
      const head = a.some((v) => /^-[sI]*I/.test(v)); const u = a.filter((v) => !v.startsWith('-')).pop(); if (!u) return E("curl: try 'curl --help' for more information", 2);
      const [, host, path] = u.match(/^(?:https?:\/\/)?([^/:]+)(?::\d+)?(\/.*)?$/) || [];
      const h = byName(host); if (!h || !inScope(h.ip)) { const t = target(host, S); return E(t.e || `curl: (7) Failed to connect to ${host}`, 7); }
      const W = h.srv; const web = h.ports().find((p) => p.port === 80 && p.state === 'open'); if (!W || !web) return E(`curl: (7) Failed to connect to ${host} port 80: Connexion refusée`, 7);
      const file = '/var/www/site' + (!path || path === '/' ? '/index.html' : path.replace(/\/$/, '')); let n = W.fs.get(file), body = n && !n.dir ? n.content : null;
      if (n?.dir) body = W.listing ? `<h1>Index of ${path}</h1>\n${[...W.fs.keys()].filter((k) => k.startsWith(file + '/')).map((k) => `<a href="${k.slice(file.length + 1)}">${k.slice(file.length + 1)}</a>`).join('\n')}` : null;
      const code = body != null ? '200 OK' : n ? '403 Forbidden' : '404 Not Found';
      const hide = /^\s*server_tokens\s+off\s*;/m.test(W.fs.get('/etc/nginx/nginx.conf')?.content || '') && W.webApplied !== false;
      return O(head ? `HTTP/1.1 ${code}\nServer: ${hide ? 'nginx' : `nginx/${web.ver.split(' ')[1]}`}\nContent-Type: text/html; charset=utf-8\n${W.xpb ? 'X-Powered-By: PHP/7.4.3\n' : ''}` : body != null ? body.trimEnd() + '\n' : `<h1>${code}</h1>\n`);
    },
    john({ a, args, x, O, E, read }) {
      x.pot ||= new Map(); const wl = a.find((v) => v.startsWith('--wordlist='))?.slice(11); const f = args[args.length - 1];
      if (!f) return E('john : exemple : john --wordlist=mots.txt hashes.txt');
      const r = read(f); if (r.e) return E(r.e);
      const L = r.t.trim().split('\n').map((l) => { const [user, h] = l.split(':'); const [salt, hash] = (h || '').includes('$') ? h.split('$') : ['', h]; return { user, salt, hash, key: h }; }).filter((l) => l.hash);
      if (a.includes('--show')) { const g = L.filter((l) => x.pot.has(l.key)); return O(g.map((l) => `${l.user}:${x.pot.get(l.key)}\n`).join('') + `\n${g.length} password hash${g.length > 1 ? 'es' : ''} cracked, ${L.length - g.length} left\n`); }
      if (!wl) return E('john : donne une liste de mots avec --wordlist=fichier');
      const w = read(wl); if (w.e) return E(w.e); const words = w.t.trim().split('\n');
      const salts = new Set(L.map((l) => l.salt)).size; let o = `Using default input encoding: UTF-8\nLoaded ${L.length} password hash${L.length > 1 ? 'es' : ''}${L[0]?.salt ? ` with ${salts} different salts` : ''} (Raw-SHA256)\n`;
      let n = 0; for (const l of L) { const m = words.find((p) => sha256(l.salt + p) === l.hash); if (m && !x.pot.has(l.key)) { x.pot.set(l.key, m); } if (m) { n++; o += `${m.padEnd(16)} (${l.user})\n`; } }
      return O(o + `${n}g 0:00:00:01 DONE (2026-12-22 09:30) ${words.length * salts}p\n${n < L.length ? `${L.length - n} mot${L.length - n > 1 ? 's' : ''} de passe résiste${L.length - n > 1 ? 'nt' : ''} à cette liste.\n` : ''}Session completed.\n`);
    },
    hydra({ a, O, E, S, read }) {
      const val = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; }; const l = val('-l'), P = val('-P'); const u = a.find((v) => /^ssh:\/\//.test(v));
      if (!l || !P || !u) return E(`hydra : exemple : hydra -l marie -P ${LISTE} ssh://srv-web`);
      const t = target(u.slice(6), S); if (t.e) return E(t.e); const w = read(P); if (w.e) return E(w.e); const words = w.t.trim().split('\n');
      const h = t.hosts[0]; const p = h?.ports().find((q) => q.port === 22 && q.state === 'open'); if (!p) return E('[ERROR] could not connect to ssh://' + u.slice(6) + ':22 - Connection refused', 255);
      const W = h.srv; const head = `Hydra v9.5 (pour des tests autorisés uniquement)\n[DATA] attacking ${u}:22/ — ${words.length} essais\n`; const log = W.fs.get('/var/log/auth.log'); const ko = (k) => { for (let i = 0; i < k; i++) log.content += `Dec 22 09:30:${String(10 + i).padStart(2, '0')} ${W.host} sshd[${2200 + i}]: Failed password for ${l} from ${X.net.ip} port ${40000 + i} ssh2\n`; };
      if (W.svcs.fail2ban?.active === 'active') { ko(5); W.banned = true; return { out: head, err: `[ERROR] all children were disabled due too many connection errors\n(après 5 essais ratés, ${X.net.ip} est banni par fail2ban)\n0 valid password found`, code: 255 }; }
      const k = words.indexOf(W.pw?.[l]); if (k < 0) { ko(words.length); return O(head + `1 of 1 target completed, 0 valid password found\n`); } ko(k);
      return O(head + `[22][ssh] host: ${h.ip}   login: ${l}   password: ${W.pw[l]}\n1 of 1 target successfully completed, 1 valid password found\n`);
    },
    tcpdump({ a, root, O, E, read }) {
      const i = a.indexOf('-r'); if (i < 0) return E(root ? 'tcpdump: ici, on lit une capture déjà faite : tcpdump -A -r fichier.pcap' : 'tcpdump: eth0: You don\'t have permission to capture on that device (sudo)');
      const r = read(a[i + 1] || ''); if (r.e) return E(r.e); return O(`reading from file ${a[i + 1]}, link-type EN10MB (Ethernet)\n${r.t}`);
    },
    smbclient({ a, O, E, S }) {
      const t = (a.find((v) => v.startsWith('//')) || '').slice(2).split('/').filter(Boolean); if (!t.length) return E('smbclient : exemple : smbclient -N -L //srv-fic');
      const g = target(t[0], S); if (g.e) return E(g.e); const h = g.hosts[0]; if (!h?.shares) return E(`do_connect: Connection to ${t[0]} failed (Error NT_STATUS_CONNECTION_REFUSED)`);
      if (!a.includes('-N')) return E('Password for [WORKGROUP\\kali]: NT_STATUS_LOGON_FAILURE (essaie sans compte : -N)');
      const L = h.shares(); if (a.includes('-L')) return h.anon && !h.anon() ? E('NT_STATUS_ACCESS_DENIED : le serveur refuse les visiteurs sans compte') : O(`\n\tSharename       Type      Comment\n\t---------       ----      -------\n${L.map((s) => `\t${s.name.padEnd(15)} Disk      ${s.note || ''}`).join('\n')}\n`);
      const s = L.find((q) => q.name.toLowerCase() === (t[1] || '').toLowerCase()); if (!s) return E('tree connect failed: NT_STATUS_BAD_NETWORK_NAME');
      if (!s.guest) return E('tree connect failed: NT_STATUS_ACCESS_DENIED');
      const ci = a.indexOf('-c'); const c = ci >= 0 ? a[ci + 1] : 'ls'; const m = c.match(/^(?:get|more)\s+(\S+)/);
      if (m) { const f = s.files[m[1]]; return f == null ? E(`NT_STATUS_OBJECT_NAME_NOT_FOUND opening remote file \\${m[1]}`) : O(`${f}\n`); }
      return O(Object.entries(s.files).map(([n, f]) => `  ${n.padEnd(34)} A ${String(f.length * 37).padStart(8)}  Mon Dec 21 17:02:10 2026`).join('\n') + '\n');
    },
    nxc({ a, args, O, E, S }) {
      const val = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; }; const u = val('-u'), p = val('-p');
      if (args[0] !== 'smb' || !u || !p) return E("nxc : exemple : nxc smb 192.168.56.0/24 -u admin-local -p 'motdepasse' --local-auth");
      const t = target(args[1], S); if (t.e) return E(t.e);
      return O(t.hosts.filter((h) => h.localAdmin).map((h) => { const L = h.localAdmin(); const ok = L.user === u && L.pass === p; return `SMB   ${h.ip.padEnd(15)} 445  ${h.name.padEnd(12)} ${ok ? `[+] ${h.name}\\${u}:${p} (Pwn3d!)` : `[-] ${h.name}\\${u}:${p} STATUS_LOGON_FAILURE`}\n`; }).join(''));
    },
    sha256sum: shaCmd, diff: diffCmd, echo: echoCmd,
  };
  X.cmds.host = X.cmds.dig; X.cmds.netexec = X.cmds.nxc;
  for (const h of net.hosts) if (inScope(h.ip)) { X.reach.add(h.ip); X.dnsNames[h.name] = h.ip; }
  return X;
}
