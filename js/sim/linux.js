// Un petit serveur Linux (Debian) simulé : système de fichiers avec droits, utilisateurs et groupes, sudo, apt,
// systemd (systemctl, journalctl), réseau (ip, ping, ss, resolv.conf), ressources (df, du, free, top, ps, kill),
// nano, scripts bash simples, cron, ssh (vers un autre serveur) et ssh-keygen. Tout est inventé.
//
// X = lxEnv(o) : l'état d'UN serveur. sh = lxShell({ S, X, remotes }) : run(ligne, io, ui) — ui.edit(path, texte, save).
// Évènements : lx-run { line, cmds, out, err, code, root, host, cwd }  lx-file { action, path }  lx-perm { path, mode, owner, group }
//   lx-user { action, name, group }  lx-pkg { action, name }  lx-svc { action, name, ok }  lx-edit { path, text }
//   lx-script { path, ok }  lx-cron { text }  lx-ssh { via, host, ok }  lx-net { action, host, ok }  lx-kill { pid, name }
import { h } from '../ui.js';

export const LX_NOW = 'mar. 22 déc. 2026 09:30:12 CET';
const DAYS = 'déc. 22';
const oct = (n) => n.toString(8).padStart(3, '0');
const RWX = (m) => [6, 3, 0].map((s) => ((m >> s) & 4 ? 'r' : '-') + ((m >> s) & 2 ? 'w' : '-') + ((m >> s) & 1 ? 'x' : '-')).join('');
export const human = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.0', '') + 'G' : b >= 1048576 ? Math.round(b / 1048576) + 'M' : b >= 1024 ? Math.round(b / 1024) + 'K' : String(b));

// ---------- L'état d'un serveur ----------
export function lxEnv(o = {}) {
  const X = {
    host: 'srv-lnx01', user: 'admin', cwd: '/home/admin', fs: new Map(), env: {},
    os: { id: 'debian', name: 'Debian GNU/Linux', ver: '12', code: 'bookworm', kernel: '6.1.0-28-amd64' },
    users: {}, groups: {}, hist: [], known: new Set(), keys: false, copied: new Set(), cron: {},
    pkgs: { installed: new Map(), repo: {}, updated: false },
    svcs: {}, net: { ifname: 'ens18', ip: '192.168.10.30', prefix: 24, gw: '192.168.10.1', mac: '52:54:00:3a:7c:11' },
    dnsNames: { 'srv-dc01.entreprise.local': '192.168.10.10', 'srv-fic01.entreprise.local': '192.168.10.12', 'srv-lnx02.entreprise.local': '192.168.10.31', 'srv-lnx02': '192.168.10.31', 'deb.debian.example': '203.0.113.80' },
    dnsServers: ['192.168.10.10'], reach: new Set(['192.168.10.1', '192.168.10.10', '192.168.10.12', '192.168.10.31', '203.0.113.80']),
    procs: [], disks: [{ fs: '/dev/sda1', size: 20, used: 6.1, mount: '/' }, { fs: '/dev/sdb1', size: 50, used: 12, mount: '/var' }], mem: { total: 3.8, used: 1.2 },
    ports: [{ p: 'tcp', port: 22, proc: 'sshd' }], uptime: ' 09:30:12 up 12 days,  3:02,  1 user,  load average: 0,08, 0,05, 0,01', ...o,
  };
  const U = (name, uid, groups, home = `/home/${name}`) => { X.users[name] = { uid, groups: [name, ...groups], home, shell: '/bin/bash', locked: false, pw: true }; X.groups[name] = X.groups[name] || []; for (const g of groups) (X.groups[g] = X.groups[g] || []).push(name); };
  X.users.root = { uid: 0, groups: ['root'], home: '/root', shell: '/bin/bash', locked: false, pw: true }; X.groups.root = [];
  for (const g of ['sudo', 'adm', 'www-data', 'users']) X.groups[g] = X.groups[g] || [];
  U('admin', 1000, ['sudo', 'adm', 'users']);
  X.users['www-data'] = { uid: 33, groups: ['www-data'], home: '/var/www', shell: '/usr/sbin/nologin', locked: false, pw: false, system: true };
  for (const d of ['/', '/etc', '/home', '/root', '/tmp', '/var', '/var/log', '/var/www', '/opt', '/srv', '/usr', '/usr/bin', '/bin', '/var/spool/cron/crontabs']) addD(X, d, { owner: 'root', group: 'root', mode: d === '/tmp' ? 0o777 : d === '/root' ? 0o700 : 0o755 });
  addD(X, '/home/admin', { owner: 'admin', group: 'admin', mode: 0o755 });
  addF(X, '/home/admin/.bashrc', '# ~/.bashrc\nalias ll=\'ls -l\'\n', { owner: 'admin', group: 'admin' });
  addF(X, '/etc/hostname', X.host + '\n');
  addF(X, '/etc/os-release', '');
  addF(X, '/etc/resolv.conf', 'search entreprise.local\nnameserver 192.168.10.10\n');
  addF(X, '/etc/hosts', `127.0.0.1\tlocalhost\n${X.net.ip}\t${X.host}.entreprise.local\t${X.host}\n`);
  addF(X, '/var/log/syslog', '', { group: 'adm', mode: 0o640 });
  addF(X, '/var/log/auth.log', '', { group: 'adm', mode: 0o640 });
  for (const [n, v, d] of [['openssh-server', '1:9.2p1-2', 'serveur SSH, pour se connecter à distance'], ['bash', '5.2.15-2', 'l’interpréteur de commandes'], ['coreutils', '9.1-1', 'les commandes de base (ls, cp, mv…)'], ['nano', '7.2-1', 'éditeur de texte simple'], ['cron', '3.0pl1-162', 'lance des tâches à heure fixe'], ['sudo', '1.9.13p3-1', 'exécuter une commande en administrateur']]) { X.pkgs.installed.set(n, v); X.pkgs.repo[n] = { ver: v, desc: d }; }
  for (const [n, v, d, svc] of [['nginx', '1.22.1-9', 'petit serveur web très rapide', 'nginx'], ['apache2', '2.4.62-1', 'serveur web Apache', 'apache2'], ['htop', '3.2.2-2', 'moniteur de processus interactif'], ['tree', '2.1.0-1', 'affiche l’arborescence des dossiers'], ['fail2ban', '1.0.2-2', 'bannit les adresses qui ratent trop de connexions', 'fail2ban'], ['telnet', '0.17+2.4-2', 'client telnet (ancien, non chiffré)'], ['curl', '7.88.1-10', 'récupère des pages web en ligne de commande'], ['rsync', '3.2.7-1', 'copie et synchronise des fichiers'], ['mariadb-server', '1:10.11.6-0', 'serveur de base de données MariaDB', 'mariadb'], ['ufw', '0.36.2-1', 'pare-feu simple', 'ufw'], ['qemu-guest-agent', '1:7.2-1', 'agent pour machine virtuelle', 'qemu-guest-agent']]) X.pkgs.repo[n] = { ver: v, desc: d, svc };
  addF(X, '/var/spool/cron/crontabs/admin', '', { owner: 'admin', group: 'crontab', mode: 0o600 });
  svc(X, 'ssh', { desc: 'OpenBSD Secure Shell server', pid: 611, logs: ['Server listening on 0.0.0.0 port 22.'] });
  svc(X, 'cron', { desc: 'Regular background program processing daemon', pid: 588, logs: [] });
  X.realGw = '192.168.10.1';
  addF(X, '/etc/network/interfaces', `# Les cartes réseau (Debian)\nsource /etc/network/interfaces.d/*\n\nauto lo\niface lo inet loopback\n\nauto ${X.net.ifname}\niface ${X.net.ifname} inet static\n    address ${X.net.ip}/${X.net.prefix}\n    gateway ${X.net.gw}\n`);
  const nw = svc(X, 'networking', { desc: 'Raise network interfaces', logs: ['Finished networking.service - Raise network interfaces.'] });
  nw.check = (x) => { const t = x.fs.get('/etc/network/interfaces')?.content || ''; const a = t.match(/^\s*address\s+(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?\s*$/m); if (!a) return ['ifup: aucune adresse « address » valable dans /etc/network/interfaces']; const g = t.match(/^\s*gateway\s+(\S+)\s*$/m); if (g && !/^\d+\.\d+\.\d+\.\d+$/.test(g[1])) return [`ifup: passerelle incorrecte : ${g[1]}`]; return null; };
  nw.apply = (x) => { const t = x.fs.get('/etc/network/interfaces').content; const a = t.match(/^\s*address\s+(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?\s*$/m); const g = t.match(/^\s*gateway\s+(\S+)\s*$/m); x.net.ip = a[1]; if (a[2]) x.net.prefix = +a[2]; x.net.gw = g ? g[1] : ''; };
  X.procs = [{ pid: 1, user: 'root', cpu: 0.0, mem: 0.3, cmd: '/sbin/init' }, { pid: 611, user: 'root', cpu: 0.0, mem: 0.2, cmd: 'sshd: /usr/sbin/sshd -D' }, { pid: 588, user: 'root', cpu: 0.0, mem: 0.1, cmd: '/usr/sbin/cron -f' }, { pid: 1404, user: 'admin', cpu: 0.1, mem: 0.1, cmd: '-bash' }];
  return X;
}
export function addD(X, p, o = {}) { const parts = p.split('/').filter(Boolean); let cur = ''; if (!X.fs.has('/')) X.fs.set('/', { dir: true, mode: 0o755, owner: 'root', group: 'root', mtime: `${DAYS} 08:00` }); for (const s of parts) { cur += '/' + s; if (!X.fs.has(cur)) X.fs.set(cur, { dir: true, mode: 0o755, owner: 'root', group: 'root', mtime: `${DAYS} 08:00` }); } const n = X.fs.get(p) || X.fs.get('/'); Object.assign(n, o); return n; }
export function addF(X, p, content = '', o = {}) { addD(X, p.slice(0, p.lastIndexOf('/')) || '/'); const n = { dir: false, content, mode: 0o644, owner: 'root', group: 'root', mtime: `${DAYS} 08:00`, ...o }; X.fs.set(p, n); return n; }
export function svc(X, name, o = {}) { X.svcs[name] = { active: 'active', enabled: true, desc: name, pid: 700 + Object.keys(X.svcs).length * 37, logs: [], since: 'mar. 2026-12-22 08:12:03 CET; 1h 18min ago', ...o }; return X.svcs[name]; }
export const lxRead = (X, p) => X.fs.get(p)?.content;
export const lxNode = (X, p) => X.fs.get(p);

// ---------- Le petit éditeur nano (par-dessus le terminal) ----------
export function nanoEditor(host, path, text, onSave, onQuit) {
  const ta = h('textarea', { class: 'lx-nano-ta', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Contenu du fichier' });
  ta.value = text;
  const msg = h('div', { class: 'lx-nano-msg' });
  let dirty = false;
  ta.addEventListener('input', () => { dirty = true; msg.textContent = ''; });
  const save = () => { const r = onSave(ta.value); msg.textContent = r || `[ ${ta.value.split('\n').length} lignes écrites ]`; if (!r) dirty = false; };
  const quit = () => { if (dirty) { msg.textContent = 'Modifications non enregistrées : ^O pour écrire d’abord, ou ^X encore pour quitter sans enregistrer.'; dirty = false; return; } box.remove(); onQuit(); };
  ta.addEventListener('keydown', (e) => { if (e.ctrlKey && (e.key === 'o' || e.key === 's')) { e.preventDefault(); save(); } if (e.ctrlKey && e.key === 'x') { e.preventDefault(); quit(); } });
  const box = h('div', { class: 'lx-nano' }, h('div', { class: 'lx-nano-top' }, `  GNU nano 7.2          ${path}`), ta, msg,
    h('div', { class: 'lx-nano-bar' }, h('button', { type: 'button', class: 'lx-nano-btn', onclick: save }, '^O Écrire'), h('button', { type: 'button', class: 'lx-nano-btn', onclick: quit }, '^X Quitter')));
  host.append(box); setTimeout(() => ta.focus({ preventScroll: true }), 30);
  return box;
}

// ---------- Le shell ----------
const DATE = { '+%F': '2026-12-22', '+%Y-%m-%d': '2026-12-22', '+%H:%M': '09:30', '+%d/%m/%Y': '22/12/2026', '+%Y%m%d': '20261222' };
export function lxShell({ S, X: X0, remotes = {} }) {
  const stack = [{ X: X0, root: false }];
  let pending = null; // une question en attente (yes/no, O/n, mot de passe)
  const cur = () => stack[stack.length - 1];
  const X = () => cur().X;
  let sub = null; // un programme interactif ouvert dans le terminal (mariadb…) : { prompt(), run(ligne) → { out, err, exit } }
  const prompt = () => { if (sub) return sub.prompt(); const c = cur(); const u = c.root ? 'root' : c.X.user; const home = c.root ? '/root' : c.X.users[c.X.user].home; const p = c.X.cwd === home ? '~' : c.X.cwd.startsWith(home + '/') ? '~' + c.X.cwd.slice(home.length) : c.X.cwd; return `${u}@${c.X.host}:${p}${c.root ? '#' : '$'} `; };

  function resolve(p, x = X()) {
    if (p == null || p === '') return x.cwd;
    const home = cur().root ? '/root' : x.users[x.user].home;
    if (p === '~' || p.startsWith('~/')) p = home + p.slice(1);
    const segs = (p.startsWith('/') ? [] : x.cwd.split('/').filter(Boolean));
    for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') segs.pop(); else segs.push(s); }
    return '/' + segs.join('/');
  }
  const ingroup = (x, user, g) => (x.users[user]?.groups || []).includes(g) || (x.groups[g] || []).includes(user);
  function can(n, bit, root, x = X()) { if (!n) return false; if (root) return bit !== 1 || n.dir || (n.mode & 0o111) > 0; const u = x.user; const sh = n.owner === u ? 6 : ingroup(x, u, n.group) ? 3 : 0; return ((n.mode >> sh) & bit) > 0; }
  const parentOf = (p) => p.slice(0, p.lastIndexOf('/')) || '/';
  const kids = (p, x = X()) => [...x.fs.keys()].filter((k) => k !== p && parentOf(k) === p).sort((a, b) => a.localeCompare(b));
  const sizeOf = (n, p, x = X()) => (n.dir ? 4096 : n.size ?? new TextEncoder().encode(n.content || '').length);
  const E = (msg, code = 1) => ({ out: '', err: msg, code });
  const O = (out) => ({ out, err: '', code: 0 });
  // Le joker * ou ? (mot non entre guillemets) : remplacé par les noms qui correspondent, dans l'ordre alphabétique.
  function glob(w) {
    if (w.startsWith('\x01')) return [w.slice(1)];
    if (!/[*?]/.test(w) || w.startsWith('-')) return [w];
    const slash = w.lastIndexOf('/'); const dirPart = slash >= 0 ? w.slice(0, slash + 1) : ''; const pat = w.slice(slash + 1);
    if (/[*?]/.test(dirPart)) return [w];
    const dir = resolve(dirPart || '.'); const n = X().fs.get(dir); if (!n || !n.dir) return [w];
    const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const hits = kids(dir).map((k) => k.split('/').pop()).filter((b) => re.test(b) && (!b.startsWith('.') || pat.startsWith('.')));
    return hits.length ? hits.map((b) => dirPart + b) : [w];
  }

  // Fichiers « vivants » : /etc/passwd, /etc/group, /etc/os-release.
  function readPath(p, root) {
    const x = X();
    if (p === '/etc/passwd') return Object.entries(x.users).map(([n, u]) => `${n}:x:${u.uid}:${u.uid}::${u.home}:${u.shell}`).join('\n') + '\n';
    if (p === '/etc/group') return Object.keys(x.groups).map((g, i) => `${g}:x:${g === 'sudo' ? 27 : 1000 + i}:${(x.groups[g] || []).join(',')}`).join('\n') + '\n';
    if (p === '/etc/os-release') return `PRETTY_NAME="${x.os.name} ${x.os.ver} (${x.os.code})"\nNAME="${x.os.name}"\nVERSION_ID="${x.os.ver}"\nVERSION="${x.os.ver} (${x.os.code})"\nID=${x.os.id}\n`;
    if (p === '/etc/shadow' && !root) return null;
    const n = x.fs.get(p); return n ? n.content : null;
  }
  function readFile(arg, root, cmd) {
    const p = resolve(arg); const n = X().fs.get(p);
    if (!n && !['/etc/passwd', '/etc/group'].includes(p)) return { e: `${cmd}: ${arg}: Aucun fichier ou dossier de ce type` };
    if (n && n.dir) return { e: `${cmd}: ${arg}: est un dossier` };
    if (n && !can(n, 4, root)) return { e: `${cmd}: ${arg}: Permission non accordée` };
    if (p === '/etc/shadow' && !root) return { e: `${cmd}: ${arg}: Permission non accordée` };
    return { t: readPath(p, root) ?? '', p };
  }
  function writeFile(p, text, root, append = false) {
    const x = X(); const n = x.fs.get(p);
    if (n) { if (n.dir) return `${p} : est un dossier`; if (!can(n, 2, root)) return `${p} : Permission non accordée`; n.content = append ? (n.content || '') + text : text; delete n.size; n.mtime = `${DAYS} 09:30`; }
    else { const par = x.fs.get(parentOf(p)); if (!par || !par.dir) return `${p} : Aucun fichier ou dossier de ce type`; if (!can(par, 2, root)) return `${p} : Permission non accordée`; const u = root ? 'root' : x.user; addF(x, p, text, { owner: u, group: u, mtime: `${DAYS} 09:30` }); }
    S.emit('lx-file', { action: 'write', path: p, host: x.host });
    return null;
  }

  // ----- Découpage d'une ligne -----
  function lex(line, vars) {
    const toks = []; let i = 0;
    const expand = (s) => s.replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*|[0-9#@?])\}?/g, (_, k) => (k === '#' ? String((vars.__args || []).length) : k === '@' ? (vars.__args || []).join(' ') : /^\d$/.test(k) ? (k === '0' ? vars.__0 || 'bash' : (vars.__args || [])[+k - 1] ?? '') : vars[k] ?? X().env[k] ?? (k === 'HOME' ? X().users[X().user].home : k === 'USER' ? (cur().root ? 'root' : X().user) : k === 'HOSTNAME' ? X().host : k === 'PWD' ? X().cwd : '')));
    const sub = (s) => s.replace(/\$\(([^()]*)\)/g, (_, c) => runSync(c, vars).out.replace(/\n+$/, ''));
    while (i < line.length) {
      const c = line[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) break;
      if (line.startsWith('&&', i) || line.startsWith('||', i) || line.startsWith('>>', i) || line.startsWith('2>', i)) { toks.push({ op: line.slice(i, i + 2) }); i += 2; continue; }
      if (c === '<') { toks.push({ op: '<' }); i++; continue; }
      if ('|;>'.includes(c)) { toks.push({ op: c }); i++; continue; }
      let w = '', quoted = false;
      while (i < line.length && !/[\s|;>]/.test(line[i]) && !line.startsWith('&&', i)) {
        const d = line[i];
        if (d === "'") { const j = line.indexOf("'", i + 1); w += line.slice(i + 1, j < 0 ? line.length : j); i = j < 0 ? line.length : j + 1; quoted = true; continue; }
        if (d === '"') { let j = i + 1; while (j < line.length && line[j] !== '"') j++; w += expand(sub(line.slice(i + 1, j))); i = j + 1; quoted = true; continue; }
        if (d === '$' && line[i + 1] === '(') { let dep = 0, j = i + 1; for (; j < line.length; j++) { if (line[j] === '(') dep++; if (line[j] === ')' && --dep === 0) break; } w += sub(line.slice(i, j + 1)); i = j + 1; continue; }
        if (d === '$') { const m = line.slice(i).match(/^\$\{?([A-Za-z_][A-Za-z0-9_]*|[0-9#@?])\}?/); if (m) { w += expand(m[0]); i += m[0].length; continue; } }
        w += d; i++;
      }
      toks.push({ w, quoted });
    }
    return toks;
  }
  // Une liste de commandes : [{ argv, redir: [{ op, file }] }…] reliées par | ; && ||
  function parse(toks) {
    const chain = []; let pipe = [], cmd = { argv: [], redir: [] };
    const endCmd = () => { if (cmd.argv.length || cmd.redir.length) pipe.push(cmd); cmd = { argv: [], redir: [] }; };
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.op === '|') { endCmd(); continue; }
      if (t.op === ';' || t.op === '&&' || t.op === '||') { endCmd(); if (pipe.length) chain.push({ pipe, sep: t.op }); pipe = []; continue; }
      if (t.op === '>' || t.op === '>>' || t.op === '2>' || t.op === '<') { const f = toks[++k]; cmd.redir.push({ op: t.op, file: f?.w || '' }); continue; }
      cmd.argv.push(t.quoted ? '\x01' + t.w : t.w);
    }
    endCmd(); if (pipe.length) chain.push({ pipe, sep: ';' });
    return chain;
  }
  const used = [];
  function runSync(line, vars = {}) {
    const chain = parse(lex(line, vars));
    let out = '', err = '', code = 0, skip = false;
    for (const { pipe, sep } of chain) {
      if (!skip) {
        let stdin = null;
        for (const c of pipe) {
          if (!c.argv.length) continue;
          const asg = c.argv[0].match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
          if (asg && c.argv.length === 1) { vars[asg[1]] = asg[2]; X().env[asg[1]] = asg[2]; stdin = ''; code = 0; continue; }
          const inn = c.redir.find((d) => d.op === '<'); if (inn) { const f = readFile(inn.file, cur().root, 'bash'); if (f.e) { err += f.e.replace(/^bash: /, 'bash: ') + '\n'; code = 1; stdin = ''; continue; } stdin = f.t; }
          const r = exec(c.argv, stdin, vars);
          code = r.code;
          let o = r.out;
          for (const rd of c.redir) {
            if (rd.op === '<') continue;
            if (rd.op === '2>' && rd.file === '&1') { o += r.err && !r.err.endsWith('\n') ? r.err + '\n' : r.err; r.err = ''; if (c.redir[0] !== rd && c.redir[0].op !== '2>') { writeFile(resolve(c.redir[0].file), o, r.root ?? cur().root, true); o = ''; } continue; }
            if (rd.op === '2>') { if (rd.file !== '/dev/null') writeFile(resolve(rd.file), r.err, cur().root); r.err = ''; continue; }
            const e = writeFile(resolve(rd.file), o, r.root ?? cur().root, rd.op === '>>'); if (e) { err += `bash: ${e}\n`; code = 1; } o = '';
          }
          if (r.err) err += r.err.endsWith('\n') ? r.err : r.err + '\n';
          stdin = o;
        }
        out += stdin ?? '';
      }
      skip = (sep === '&&' && code !== 0) || (sep === '||' && code === 0);
    }
    X().env['?'] = String(code);
    return { out, err, code };
  }

  // ----- Les commandes -----
  function exec(argv0, stdin, vars) {
    let argv = [...argv0];
    if (argv[0] && argv[0].startsWith('\x01')) argv[0] = argv[0].slice(1);
    let root = cur().root;
    if (argv[0] === 'sudo') {
      argv.shift();
      if (!root && !ingroup(X(), X().user, 'sudo')) return E(`${X().user} n’est pas dans le fichier sudoers. Cet incident sera signalé.`);
      root = true;
      if (argv[0] === '-i' || (argv[0] === 'su' && argv.length <= 2)) { cur().root = true; X().cwd = '/root'; used.push('sudo'); return O(''); }
      used.push('sudo');
      if (!argv.length) return E('usage : sudo commande');
    }
    argv = argv.flatMap((w) => glob(w));
    const cmd = argv[0]; const a = argv.slice(1);
    used.push(cmd);
    const flags = new Set(a.filter((x) => /^-[A-Za-z]+$/.test(x)).flatMap((x) => x.slice(1).split('')));
    const longs = new Set(a.filter((x) => x.startsWith('--')));
    const args = a.filter((x) => !x.startsWith('-') || x === '-');
    const r = runCmd(cmd, a, args, flags, longs, stdin, root, vars);
    r.root = root;
    return r;
  }
  const needRoot = (root, what) => (root ? null : E(`${what} : Permission non accordée (relance avec sudo).`));
  const findSvc = (n) => { const k = String(n || '').replace(/\.service$/, ''); return [k, X().svcs[k]]; };
  const svcLine = (name, s) => (`● ${name}.service - ${s.desc}\n     Loaded: loaded (/lib/systemd/system/${name}.service; ${s.enabled ? 'enabled' : 'disabled'}; preset: enabled)\n     Active: ${s.active === 'active' ? `active (running) since ${s.since}` : s.active === 'failed' ? 'failed (Result: exit-code) since mar. 2026-12-22 09:28:40 CET; 1min ago' : 'inactive (dead)'}\n${s.active === 'active' ? `   Main PID: ${s.pid} (${name})\n` : ''}\n${s.logs.slice(-5).map((l) => `${DAYS} 09:${String(10 + (s.logs.indexOf(l) % 40)).padStart(2, '0')}:0${s.logs.indexOf(l) % 10} ${X().host} ${name}[${s.pid}]: ${l}`).join('\n')}\n`).replaceAll('.timer.service', '.timer').replace('/lib/systemd/system/', s.unite ? '/etc/systemd/system/' : '/lib/systemd/system/').replace('active (running)', name.endsWith('.timer') ? 'active (waiting)' : 'active (running)');
  const jline = (name, s, l, i) => `${DAYS} 09:${String(10 + (i % 40)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')} ${X().host} ${name}[${s.pid}]: ${l}`;

  function runCmd(cmd, a, args, flags, longs, stdin, root, vars) {
    const x = X();
    // Commandes ajoutées par d'autres îles (docker, git, ansible…) : x.ext = { nom: (contexte) => { out, err, code } }
    if (x.ext?.[cmd]) return x.ext[cmd]({ x, a, args, flags, longs, stdin, root, S, E, O, resolve, kids, read: (p) => readPath(resolve(p), root), write: (p, t) => writeFile(resolve(p), t, root), remotes, sync: (l) => runSync(l, vars) });
    switch (cmd) {
      case 'pwd': return O(x.cwd + '\n');
      case 'cd': { const p = resolve(args[0] === '-' ? x.oldpwd || x.cwd : args[0] ?? '~'); const n = x.fs.get(p); if (!n) return E(`bash: cd: ${args[0]}: Aucun fichier ou dossier de ce type`); if (!n.dir) return E(`bash: cd: ${args[0]}: N’est pas un dossier`); if (!can(n, 1, root)) return E(`bash: cd: ${args[0]}: Permission non accordée`); x.oldpwd = x.cwd; x.cwd = p; return O(args[0] === '-' ? p + '\n' : ''); }
      case 'ls': case 'll': case 'dir': {
        const long = flags.has('l') || cmd === 'll', all = flags.has('a') || flags.has('A'), hum = flags.has('h');
        const targets = args.length ? args : ['.']; let out = '';
        for (const t of targets) {
          const p = resolve(t); const n = x.fs.get(p);
          if (!n) return E(`ls: impossible d’accéder à '${t}': Aucun fichier ou dossier de ce type`, 2);
          if (n.dir && !can(n, 4, root)) return E(`ls: impossible d’ouvrir le dossier '${t}': Permission non accordée`, 2);
          const items = n.dir && !flags.has('d') ? kids(p).filter((k) => all || !k.split('/').pop().startsWith('.')) : [p];
          if (targets.length > 1 && n.dir && !flags.has('d')) out += `${t}:\n`;
          if (long) { if (n.dir && !flags.has('d')) out += `total ${items.length * 4}\n`; out += items.map((k) => { const m = x.fs.get(k); const sz = sizeOf(m, k); return `${m.dir ? 'd' : '-'}${RWX(m.mode)} 1 ${m.owner.padEnd(8)} ${m.group.padEnd(8)} ${(hum ? human(sz) : String(sz)).padStart(6)} ${m.mtime} ${k.split('/').pop()}`; }).join('\n') + (items.length ? '\n' : ''); }
          else out += items.map((k) => k.split('/').pop()).join('  ') + (items.length ? '\n' : '');
        }
        return O(out);
      }
      case 'cat': case 'less': case 'more': { if (!args.length) return O(stdin || ''); let out = ''; for (const f of args) { const r = readFile(f, root, cmd); if (r.e) return E(r.e); out += r.t; } S.emit('lx-file', { action: 'read', path: resolve(args[0]), host: x.host }); return O(out); }
      case 'head': case 'tail': { const ni = a.indexOf('-n'); const n = ni >= 0 ? parseInt(a[ni + 1], 10) : (a.find((v) => /^-\d+$/.test(v)) ? -parseInt(a.find((v) => /^-\d+$/.test(v)), 10) : 10); const files = args.filter((v, i) => !(ni >= 0 && a.indexOf(v) === ni + 1)); let t = stdin || ''; if (files.length) { const r = readFile(files[0], root, cmd); if (r.e) return E(r.e); t = r.t; S.emit('lx-file', { action: 'read', path: r.p, host: x.host }); } const L = t.replace(/\n$/, '').split('\n'); const s = cmd === 'head' ? L.slice(0, n) : L.slice(-n); return O(t ? s.join('\n') + '\n' : ''); }
      case 'grep': {
        const pat = args[0]; if (pat == null) return E('Utilisation : grep [OPTION]... MOTIFS [FICHIER]...', 2);
        const re = new RegExp(pat.replace(/[.+^${}()[\]\\]/g, '\\$&').replace(/\*/g, '.*'), flags.has('i') ? 'i' : '');
        const files = args.slice(1); let lines = [];
        const scan = (t, name) => t.replace(/\n$/, '').split('\n').forEach((l, i) => { if (re.test(l) !== flags.has('v')) lines.push((files.length > 1 || flags.has('r') ? name + ':' : '') + (flags.has('n') ? `${i + 1}:` : '') + l); });
        if (!files.length) scan(stdin || '', '');
        for (const f of files) { const p = resolve(f); const n = x.fs.get(p); if (n?.dir && (flags.has('r') || flags.has('R'))) { for (const k of [...x.fs.keys()].filter((k) => k.startsWith(p + '/') && !x.fs.get(k).dir)) if (can(x.fs.get(k), 4, root)) scan(x.fs.get(k).content || '', k); continue; } const r = readFile(f, root, 'grep'); if (r.e) return E(r.e, 2); scan(r.t, f); }
        if (flags.has('c')) return O(lines.length + '\n');
        return { out: flags.has('q') ? '' : lines.join('\n') + (lines.length ? '\n' : ''), err: '', code: lines.length ? 0 : 1 };
      }
      case 'wc': { let t = stdin || ''; if (args[0]) { const r = readFile(args[0], root, 'wc'); if (r.e) return E(r.e); t = r.t; } const n = t ? t.replace(/\n$/, '').split('\n').length : 0; return O(flags.has('l') ? `${n}${args[0] ? ' ' + args[0] : ''}\n` : `${n} ${t.split(/\s+/).filter(Boolean).length} ${t.length}\n`); }
      case 'sort': { const hv = (s) => { const m = String(s).trim().match(/^([\d.,]+)([KMGT]?)/); return m ? parseFloat(m[1].replace(',', '.')) * ({ '': 1, K: 1e3, M: 1e6, G: 1e9, T: 1e12 })[m[2]] : 0; }; const t = (stdin || '').replace(/\n$/, '').split('\n'); t.sort(flags.has('h') ? (p, q) => hv(p) - hv(q) : flags.has('n') ? (p, q) => parseFloat(p) - parseFloat(q) : undefined); if (flags.has('r')) t.reverse(); return O(t.join('\n') + '\n'); }
      case 'echo': return O(args.join(' ').replace(/\\n/g, flags.has('e') ? '\n' : '\\n') + '\n');
      case 'mkdir': { for (const f of args) { const p = resolve(f); if (x.fs.has(p)) { if (flags.has('p')) continue; return E(`mkdir: impossible de créer le dossier « ${f} »: Le fichier existe`); } const par = x.fs.get(parentOf(p)); if (!par) { if (!flags.has('p')) return E(`mkdir: impossible de créer le dossier « ${f} »: Aucun fichier ou dossier de ce type`); } else if (!can(par, 2, root)) return E(`mkdir: impossible de créer le dossier « ${f} »: Permission non accordée`); const u = root ? 'root' : x.user; addD(x, p, { owner: u, group: u, mode: 0o755, mtime: `${DAYS} 09:30` }); S.emit('lx-file', { action: 'mkdir', path: p, host: x.host }); } return O(''); }
      case 'touch': { for (const f of args) { const p = resolve(f); if (x.fs.has(p)) { x.fs.get(p).mtime = `${DAYS} 09:30`; continue; } const e = writeFile(p, '', root); if (e) return E(`touch: impossible de faire un touch '${f}': Permission non accordée`); } return O(''); }
      case 'rm': case 'rmdir': { for (const f of args) { const p = resolve(f); const n = x.fs.get(p); if (!n) { if (flags.has('f')) continue; return E(`${cmd}: impossible de supprimer '${f}': Aucun fichier ou dossier de ce type`); } if (n.dir && cmd === 'rm' && !flags.has('r') && !flags.has('R')) return E(`rm: impossible de supprimer '${f}': est un dossier`); if (!can(x.fs.get(parentOf(p)), 2, root)) return E(`${cmd}: impossible de supprimer '${f}': Permission non accordée`); for (const k of [...x.fs.keys()]) if (k === p || k.startsWith(p + '/')) x.fs.delete(k); S.emit('lx-file', { action: 'rm', path: p, host: x.host }); } return O(''); }
      case 'cp': case 'mv': {
        if (args.length < 2) return E(`${cmd}: opérande de fichier manquant`);
        if (args.length > 2) {
          const d = args[args.length - 1]; if (!x.fs.get(resolve(d))?.dir) return E(`${cmd}: la cible '${d}' n’est pas un dossier`);
          let err = ''; for (const s of args.slice(0, -1)) { const r = runCmd(cmd, [...a.filter((z) => z.startsWith('-')), s, d], [s, d], flags, longs, stdin, root, vars); if (r.err) err += r.err + '\n'; }
          return { out: '', err, code: err ? 1 : 0 };
        }
        const [src, dst] = [resolve(args[0]), resolve(args[1])]; const n = x.fs.get(src);
        if (!n) return E(`${cmd}: impossible d’évaluer '${args[0]}': Aucun fichier ou dossier de ce type`);
        if (n.dir && (dst === src || dst.startsWith(src + '/'))) return E(`${cmd}: impossible de déplacer '${args[0]}' vers un sous-dossier de lui-même`);
        if (!can(n, 4, root)) return E(`${cmd}: impossible d’ouvrir '${args[0]}' en lecture: Permission non accordée`);
        const target = x.fs.get(dst)?.dir ? `${dst}/${src.split('/').pop()}` : dst;
        if (n.dir && cmd === 'cp' && !flags.has('r') && !flags.has('R') && !flags.has('a')) return E(`cp: -r non spécifié ; omission du dossier '${args[0]}'`);
        const par = x.fs.get(parentOf(target)); if (!par || !can(par, 2, root)) return E(`${cmd}: impossible de créer '${args[1]}': Permission non accordée`);
        const u = root ? 'root' : x.user;
        for (const k of [...x.fs.keys()].filter((k) => k === src || k.startsWith(src + '/'))) { const m = x.fs.get(k); const nk = target + k.slice(src.length); x.fs.set(nk, cmd === 'mv' || flags.has('p') || flags.has('a') ? { ...m } : { ...m, owner: u, group: u, mtime: `${DAYS} 09:30` }); if (cmd === 'mv') x.fs.delete(k); }
        S.emit('lx-file', { action: cmd, path: target, from: src, host: x.host }); return O('');
      }
      case 'find': {
        const base = resolve(args[0] && !args[0].startsWith('-') ? args[0] : '.'); const ni = a.indexOf('-name') >= 0 ? a.indexOf('-name') : a.indexOf('-iname'); const ti = a.indexOf('-type');
        const pat = ni >= 0 ? a[ni + 1] : null; const re = pat ? new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', a.includes('-iname') ? 'i' : '') : null;
        const ai = a.indexOf('-mtime'), age = ai >= 0 ? parseInt(a[ai + 1], 10) : null; const out = []; let denied = '';
        for (const k of [...x.fs.keys()].sort()) { if (!(k === base || k.startsWith(base === '/' ? '/' : base + '/'))) continue; const m = x.fs.get(k); const parent = x.fs.get(parentOf(k)); if (k !== base && parent && !can(parent, 4, root)) { if (!denied.includes(parentOf(k))) denied += `find: '${parentOf(k)}': Permission non accordée\n`; continue; } if (ti >= 0 && ((a[ti + 1] === 'f') === m.dir)) continue; if (age != null && !((m.age || 0) > age)) continue; if (re && !re.test(k.split('/').pop())) continue; out.push(k); }
        if (a.includes('-delete')) { for (const k of out) if (!x.fs.get(k)?.dir) x.fs.delete(k); return { out: '', err: denied, code: 0 }; }
        return { out: out.join('\n') + (out.length ? '\n' : ''), err: denied, code: 0 };
      }
      case 'chmod': {
        const mode = args[0]; const files = args.slice(1); if (!mode || !files.length) return E('chmod: opérande manquant');
        for (const f of files) {
          const p = resolve(f); const n = x.fs.get(p); if (!n) return E(`chmod: impossible d’accéder à '${f}': Aucun fichier ou dossier de ce type`);
          if (!root && n.owner !== x.user) return E(`chmod: modification des droits de '${f}': Opération non permise`);
          const apply = (m) => { if (/^[0-7]{3,4}$/.test(mode)) return parseInt(mode.slice(-3), 8); let r = m; for (const part of mode.split(',')) { const mm = part.match(/^([ugoa]*)([+\-=])([rwx]*)$/); if (!mm) return null; const who = mm[1] || 'a'; const bits = (mm[3].includes('r') ? 4 : 0) | (mm[3].includes('w') ? 2 : 0) | (mm[3].includes('x') ? 1 : 0); for (const w of who === 'a' ? 'ugo' : who) { const sh = { u: 6, g: 3, o: 0 }[w]; if (mm[2] === '+') r |= bits << sh; else if (mm[2] === '-') r &= ~(bits << sh); else r = (r & ~(7 << sh)) | (bits << sh); } } return r; };
          const targets = (flags.has('R') ? [...x.fs.keys()].filter((k) => k === p || k.startsWith(p + '/')) : [p]);
          for (const k of targets) { const m = apply(x.fs.get(k).mode); if (m == null) return E(`chmod: mode incorrect : « ${mode} »`); x.fs.get(k).mode = m; }
          S.emit('lx-perm', { path: p, mode: oct(n.mode), owner: n.owner, group: n.group, host: x.host });
        }
        return O('');
      }
      case 'chown': case 'chgrp': {
        const spec = args[0]; const files = args.slice(1); if (!spec || !files.length) return E(`${cmd}: opérande manquant`);
        if (!root) return E(`${cmd}: modification du propriétaire de '${files[0]}': Opération non permise`);
        let [u, g] = cmd === 'chgrp' ? [null, spec] : spec.split(':');
        if (u && !x.users[u]) return E(`chown: utilisateur incorrect : « ${spec} »`);
        if (g && !x.groups[g]) return E(`${cmd}: groupe incorrect : « ${g} »`);
        for (const f of files) { const p = resolve(f); if (!x.fs.has(p)) return E(`${cmd}: impossible d’accéder à '${f}': Aucun fichier ou dossier de ce type`); for (const k of (flags.has('R') ? [...x.fs.keys()].filter((k) => k === p || k.startsWith(p + '/')) : [p])) { const m = x.fs.get(k); if (u) m.owner = u; if (g) m.group = g; } const n = x.fs.get(p); S.emit('lx-perm', { path: p, mode: oct(n.mode), owner: n.owner, group: n.group, host: x.host }); }
        return O('');
      }
      case 'whoami': return O((root ? 'root' : x.user) + '\n');
      case 'id': { const u = args[0] || (root ? 'root' : x.user); const U = x.users[u]; if (!U) return E(`id: '${u}' : utilisateur inexistant`); const gs = [...new Set([...U.groups, ...Object.keys(x.groups).filter((g) => (x.groups[g] || []).includes(u))])]; return O(`uid=${U.uid}(${u}) gid=${U.uid}(${u}) groupes=${gs.map((g) => `${g === 'sudo' ? 27 : g === 'adm' ? 4 : g === u ? U.uid : 1000 + Object.keys(x.groups).indexOf(g)}(${g})`).join(',')}\n`); }
      case 'groups': { const u = args[0] || (root ? 'root' : x.user); const U = x.users[u]; if (!U) return E(`groups: '${u}' : utilisateur inexistant`); const gs = [...new Set([...U.groups, ...Object.keys(x.groups).filter((g) => (x.groups[g] || []).includes(u))])]; return O(`${args[0] ? u + ' : ' : ''}${gs.join(' ')}\n`); }
      case 'hostname': return O(flags.has('I') ? x.net.ip + ' \n' : x.host + '\n');
      case 'uname': return O(flags.has('a') ? `Linux ${x.host} ${x.os.kernel} #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1 (2026-11-22) x86_64 GNU/Linux\n` : flags.has('r') ? x.os.kernel + '\n' : 'Linux\n');
      case 'uptime': return O(x.uptime + '\n');
      case 'who': case 'w': S.emit('lx-who', { host: x.host }); return O((x.who || [{ u: x.user, tty: 'pts/0', at: '2026-12-22 09:30', from: '192.168.10.50' }]).map((k) => `${k.u.padEnd(9)}${k.tty.padEnd(8)}${k.at} (${k.from})`).join('\n') + '\n');
      case 'date': return O((DATE[args[0]] || LX_NOW) + '\n');
      case 'clear': return O('\x00CLEAR');
      case 'history': return O(x.hist.map((l, i) => `${String(i + 1).padStart(5)}  ${l}`).join('\n') + '\n');
      case 'man': case 'help': return O(`${args[0] || 'man'} : l’aide complète n’est pas installée ici. Essaie « ${args[0] || 'ls'} --help ».\n`);
      case 'which': return O(args.map((c) => (['ls', 'cat', 'grep', 'nano', 'bash', 'apt', 'systemctl', 'ip', 'ssh', 'tar'].includes(c) || x.pkgs.installed.has(c) ? `/usr/bin/${c}` : '')).filter(Boolean).join('\n') + '\n');
      case 'true': return O('');
      case 'sleep': return O('');
      case 'exit': case 'logout': return O('\x00EXIT');
      case 'su': return E('su : Échec d’authentification (utilise plutôt sudo).');
      case 'vi': case 'vim': return E(`${cmd} est installé, mais ici on utilise nano (plus simple) : nano ${args[0] || 'fichier'}`);
      case 'nano': case 'crontab': {
        if (cmd === 'crontab' && flags.has('l')) { const t = x.fs.get(`/var/spool/cron/crontabs/${root ? 'root' : x.user}`)?.content || ''; return t.trim() ? O(t) : E(`pas de crontab pour ${root ? 'root' : x.user}`); }
        if (cmd === 'crontab' && !flags.has('e')) return E('crontab : utilise crontab -l (lire) ou crontab -e (modifier).');
        const p = cmd === 'crontab' ? `/var/spool/cron/crontabs/${root ? 'root' : x.user}` : resolve(args[0]);
        if (cmd === 'nano' && !args[0]) return E('nano : donne le nom du fichier : nano /chemin/fichier');
        const n = x.fs.get(p);
        if (n && n.dir) return E(`nano : ${args[0]} est un dossier`);
        if (n && !can(n, 4, root)) return E(`nano : ${args[0]} : Permission non accordée`);
        const text = cmd === 'crontab' && !n?.content ? '# m h  dom mon dow   commande\n' : n?.content || '';
        return { out: '', err: '', code: 0, edit: { path: p, text, save: (t) => { if (cmd === 'crontab') { const fn = x.fs.get(p) || addF(x, p, '', { owner: x.user, group: 'crontab', mode: 0o600 }); fn.content = t; S.emit('lx-cron', { text: t, user: root ? 'root' : x.user, host: x.host }); return null; } const e = writeFile(p, t, root); if (e) return `[ Erreur à l’écriture de ${p} : Permission non accordée ]`; S.emit('lx-edit', { path: p, text: t, host: x.host }); return null; } } };
      }
      // ----- utilisateurs -----
      case 'adduser': case 'useradd': {
        const nr = needRoot(root, cmd); if (nr) return nr; const u = args[args.length - 1];
        if (!u || !/^[a-z][a-z0-9._-]*$/.test(u)) return E(`${cmd}: nom d’utilisateur incorrect : « ${u || ''} » (minuscules, sans espace ni accent)`);
        if (x.users[u]) return E(`${cmd}: l’utilisateur « ${u} » existe déjà`);
        const uid = 1001 + Object.values(x.users).filter((v) => v.uid >= 1000).length; x.users[u] = { uid, groups: [u], home: `/home/${u}`, shell: cmd === 'useradd' && !a.includes('/bin/bash') ? '/bin/sh' : '/bin/bash', locked: false, pw: false }; x.groups[u] = [];
        const gi = a.indexOf('-G'); if (gi >= 0) for (const g of a[gi + 1].split(',')) (x.groups[g] = x.groups[g] || []).push(u);
        if (cmd === 'adduser' || flags.has('m')) addD(x, `/home/${u}`, { owner: u, group: u, mode: 0o750 });
        S.emit('lx-user', { action: 'add', name: u, host: x.host });
        return O(cmd === 'adduser' ? `Ajout de l’utilisateur « ${u} » ...\nAjout du nouveau groupe « ${u} » (${uid}) ...\nAjout du nouvel utilisateur « ${u} » (${uid}) avec le groupe « ${u} » ...\nCréation du dossier personnel « /home/${u} » ...\nCopie des fichiers depuis « /etc/skel » ...\n(Pense à lui donner un mot de passe : sudo passwd ${u})\n` : '');
      }
      case 'passwd': {
        const u = args[0] || x.user; if (args[0] && args[0] !== x.user) { const nr = needRoot(root, 'passwd'); if (nr) return nr; }
        if (!x.users[u]) return E(`passwd : l’utilisateur « ${u} » n’existe pas`);
        if (flags.has('S')) return O(`${u} ${x.users[u].locked ? 'L' : x.users[u].pw ? 'P' : 'NP'} 12/22/2026 0 99999 7 -1\n`);
        if (flags.has('l')) { x.users[u].locked = true; S.emit('lx-user', { action: 'lock', name: u, host: x.host }); return O(`passwd : mot de passe changé.\n`); }
        if (flags.has('u')) { x.users[u].locked = false; S.emit('lx-user', { action: 'unlock', name: u, host: x.host }); return O('passwd : mot de passe changé.\n'); }
        return { out: 'Nouveau mot de passe : ', err: '', code: 0, ask: { kind: 'pw1', user: u } };
      }
      case 'usermod': {
        const nr = needRoot(root, 'usermod'); if (nr) return nr; const u = args[args.length - 1]; if (!x.users[u]) return E(`usermod : l’utilisateur « ${u} » n’existe pas`);
        if (flags.has('L')) { x.users[u].locked = true; S.emit('lx-user', { action: 'lock', name: u, host: x.host }); return O(''); }
        if (flags.has('U')) { x.users[u].locked = false; S.emit('lx-user', { action: 'unlock', name: u, host: x.host }); return O(''); }
        const gi = a.findIndex((v) => /^-a?G$|^-aG$/.test(v)); if (gi < 0) return E('usermod : précise -aG groupe utilisateur (ou -L pour verrouiller).');
        const gs = a[gi + 1].split(','); for (const g of gs) { if (!x.groups[g]) return E(`usermod : le groupe « ${g} » n’existe pas`); }
        if (!flags.has('a')) { for (const g of Object.keys(x.groups)) x.groups[g] = (x.groups[g] || []).filter((m) => m !== u); x.users[u].groups = [u]; }
        for (const g of gs) { if (!x.groups[g].includes(u)) x.groups[g].push(u); S.emit('lx-user', { action: 'group', name: u, group: g, host: x.host }); }
        return O('');
      }
      case 'gpasswd': { const nr = needRoot(root, 'gpasswd'); if (nr) return nr; const ai = a.indexOf('-a'), di = a.indexOf('-d'); const i = ai >= 0 ? ai : di; const u = a[i + 1], g = a[i + 2]; if (!x.users[u] || !x.groups[g]) return E('gpasswd : utilisateur ou groupe inconnu'); if (ai >= 0) { if (!x.groups[g].includes(u)) x.groups[g].push(u); S.emit('lx-user', { action: 'group', name: u, group: g, host: x.host }); return O(`Ajout de l’utilisateur ${u} au groupe ${g}\n`); } x.groups[g] = x.groups[g].filter((m) => m !== u); x.users[u].groups = x.users[u].groups.filter((m) => m !== g); return O(`Suppression de l’utilisateur ${u} du groupe ${g}\n`); }
      case 'groupadd': case 'addgroup': { const nr = needRoot(root, cmd); if (nr) return nr; const g = args[args.length - 1]; if (x.groups[g]) return E(`${cmd} : le groupe « ${g} » existe déjà`); x.groups[g] = []; S.emit('lx-user', { action: 'groupadd', name: g, host: x.host }); return O(''); }
      case 'userdel': case 'deluser': { const nr = needRoot(root, cmd); if (nr) return nr; const u = args[args.length - 1]; if (!x.users[u]) return E(`${cmd} : l’utilisateur « ${u} » n’existe pas`); delete x.users[u]; for (const g of Object.keys(x.groups)) x.groups[g] = (x.groups[g] || []).filter((m) => m !== u); if (flags.has('r') || longs.has('--remove-home')) for (const k of [...x.fs.keys()]) if (k === `/home/${u}` || k.startsWith(`/home/${u}/`)) x.fs.delete(k); S.emit('lx-user', { action: 'del', name: u, host: x.host }); return O(''); }
      case 'getent': { if (args[0] === 'group') { const g = args[1]; return x.groups[g] ? O(`${g}:x:1001:${x.groups[g].join(',')}\n`) : { out: '', err: '', code: 2 }; } if (args[0] === 'passwd') { const u = x.users[args[1]]; return u ? O(`${args[1]}:x:${u.uid}:${u.uid}::${u.home}:${u.shell}\n`) : { out: '', err: '', code: 2 }; } return E('getent : base inconnue'); }
      // ----- paquets -----
      case 'apt': case 'apt-get': {
        const sub = args[0]; const P = x.pkgs;
        if (['update', 'install', 'remove', 'purge', 'upgrade', 'full-upgrade', 'autoremove'].includes(sub) && !root) return E(`E: Impossible d’ouvrir le fichier verrou /var/lib/dpkg/lock-frontend - open (13: Permission non accordée)\nE: Impossible d’obtenir le verrou de dpkg (/var/lib/dpkg/lock-frontend). Avez-vous les droits du superutilisateur ?`, 100);
        if (sub === 'update') { P.updated = true; const n = [...P.installed.keys()].filter((k) => P.repo[k]?.newver).length; S.emit('lx-pkg', { action: 'update', host: x.host }); return O(`Atteint :1 http://deb.debian.example/debian bookworm InRelease\nRéception de :2 http://security.debian.example bookworm-security InRelease [48,0 ko]\nLecture des listes de paquets... Fait\n${n ? `${n} paquet${n > 1 ? 's peuvent' : ' peut'} être mis à jour. Exécutez « apt list --upgradable » pour les voir.` : 'Tous les paquets sont à jour.'}\n`); }
        if (sub === 'list') { if (longs.has('--upgradable')) return O('En train de lister... Fait\n' + Object.entries(P.updated ? P.repo : {}).filter(([, r]) => r.newver && P.installed.has(Object.keys(P.repo).find((k) => P.repo[k] === r))).map(([n, r]) => `${n}/bookworm-security ${r.newver} amd64 [pouvant être mis à jour depuis : ${r.ver}]`).join('\n') + '\n'); return O('En train de lister... Fait\n' + [...P.installed].map(([n, v]) => `${n}/bookworm,now ${v} amd64 [installé]`).join('\n') + '\n'); }
        if (sub === 'search') { const t = (args[1] || '').toLowerCase(); return O('Tri... Fait\nRecherche en texte intégral... Fait\n' + Object.entries(P.repo).filter(([n, r]) => n.includes(t) || r.desc.toLowerCase().includes(t)).map(([n, r]) => `${n}/bookworm ${r.ver} amd64\n  ${r.desc}\n`).join('\n')); }
        if (sub === 'show') { const r = P.repo[args[1]]; if (!r) return E(`N: Impossible de trouver le paquet ${args[1]}`, 100); return O(`Package: ${args[1]}\nVersion: ${r.ver}\nDescription: ${r.desc}\n`); }
        if (sub === 'install') {
          const names = args.slice(1); if (!names.length) return E('Il faut le nom du paquet : sudo apt install nom', 100);
          for (const n of names) if (!P.repo[n]) return E(`Lecture des listes de paquets... Fait\nE: Impossible de trouver le paquet ${n}`, 100);
          const todo = names.filter((n) => !P.installed.has(n));
          if (!todo.length) return O(`${names.join(', ')} est déjà la version la plus récente.\n0 mis à jour, 0 nouvellement installés, 0 à enlever.\n`);
          const doIt = () => { let o = ''; for (const n of todo) { P.installed.set(n, P.repo[n].newver || P.repo[n].ver); o += `Paramétrage de ${n} (${P.installed.get(n)}) ...\n`; if (P.repo[n].svc) { svc(x, P.repo[n].svc, { desc: P.repo[n].desc, logs: [`Started ${P.repo[n].svc}.service - ${P.repo[n].desc}.`] }); o += `Created symlink /etc/systemd/system/multi-user.target.wants/${P.repo[n].svc}.service.\n`; if (n === 'nginx') { x.ports.push({ p: 'tcp', port: 80, proc: 'nginx' }); addD(x, '/var/www/html'); addF(x, '/var/www/html/index.nginx-debian.html', '<h1>Welcome to nginx!</h1>\n'); addD(x, '/etc/nginx/sites-enabled'); } } S.emit('lx-pkg', { action: 'install', name: n, host: x.host }); } return o; };
          const head = `Lecture des listes de paquets... Fait\nLes NOUVEAUX paquets suivants seront installés :\n  ${todo.join(' ')}\n0 mis à jour, ${todo.length} nouvellement installé(s), 0 à enlever.\n`;
          if (flags.has('y') || longs.has('--yes')) return O(head + doIt());
          return { out: head + 'Souhaitez-vous continuer ? [O/n] ', err: '', code: 0, ask: { kind: 'yn', then: doIt } };
        }
        if (sub === 'remove' || sub === 'purge') { const n = args[1]; if (!P.installed.has(n)) return O(`Le paquet « ${n} » n’est pas installé, et ne peut donc être supprimé.\n`); const doIt = () => { P.installed.delete(n); if (P.repo[n]?.svc) delete x.svcs[P.repo[n].svc]; S.emit('lx-pkg', { action: 'remove', name: n, host: x.host }); return `Suppression de ${n} (${P.repo[n]?.ver}) ...\n`; }; const head = `Les paquets suivants seront ENLEVÉS :\n  ${n}\n`; if (flags.has('y')) return O(head + doIt()); return { out: head + 'Souhaitez-vous continuer ? [O/n] ', err: '', code: 0, ask: { kind: 'yn', then: doIt } }; }
        if (sub === 'upgrade' || sub === 'full-upgrade') { const up = [...P.installed.keys()].filter((n) => P.repo[n]?.newver && P.repo[n].newver !== P.installed.get(n)); if (!P.updated) return O('0 mis à jour, 0 nouvellement installés (lance d’abord sudo apt update pour connaître les nouveautés).\n'); if (!up.length) return O('0 mis à jour, 0 nouvellement installés, 0 à enlever et 0 non mis à jour.\n'); const doIt = () => { for (const n of up) { P.installed.set(n, P.repo[n].newver); P.repo[n].ver = P.repo[n].newver; delete P.repo[n].newver; } S.emit('lx-pkg', { action: 'upgrade', names: up, host: x.host }); return up.map((n) => `Paramétrage de ${n} (${P.installed.get(n)}) ...`).join('\n') + '\n'; }; const head = `Les paquets suivants seront mis à jour :\n  ${up.join(' ')}\n${up.length} mis à jour, 0 nouvellement installés, 0 à enlever.\n`; if (flags.has('y')) return O(head + doIt()); return { out: head + 'Souhaitez-vous continuer ? [O/n] ', err: '', code: 0, ask: { kind: 'yn', then: doIt } }; }
        if (sub === 'autoremove') return O('0 mis à jour, 0 nouvellement installés, 0 à enlever.\n');
        return E(`apt : sous-commande inconnue « ${sub || ''} » (update, install, remove, upgrade, search, list, show)`, 1);
      }
      case 'dpkg': { if (flags.has('l')) { const pat = args[0]; return O([...x.pkgs.installed].filter(([n]) => !pat || n.includes(pat.replace(/\*/g, ''))).map(([n, v]) => `ii  ${n.padEnd(20)} ${v.padEnd(16)} amd64  ${x.pkgs.repo[n]?.desc || ''}`).join('\n') + '\n'); } return E('dpkg : essaie dpkg -l'); }
      // ----- services -----
      case 'systemctl': {
        const sub = args[0];
        if (sub === '--failed' || longs.has('--failed') || (sub === 'list-units' && longs.has('--failed'))) { const f = Object.entries(x.svcs).filter(([, s]) => s.active === 'failed'); return O(`  UNIT${' '.repeat(20)}LOAD   ACTIVE SUB    DESCRIPTION\n${f.map(([n, s]) => `● ${(n + '.service').padEnd(24)}loaded failed failed ${s.desc}`).join('\n')}\n\n${f.length} loaded units listed.\n`); }
        if (sub === 'list-units' || (!sub && longs.size)) return O(Object.entries(x.svcs).map(([n, s]) => `  ${(n + '.service').padEnd(26)}loaded ${s.active.padEnd(8)} ${s.active === 'active' ? 'running' : 'dead   '} ${s.desc}`).join('\n') + '\n');
        if (sub === 'daemon-reload') {
          if (!root) return E('Échec : daemon-reload : accès refusé. (Il faut sudo.)', 1);
          for (const [k, n] of x.fs) { const m = k.match(/^\/etc\/systemd\/system\/([\w-]+)\.(service|timer)$/); if (!m || n.dir) continue; const u = m[2] === 'timer' ? `${m[1]}.timer` : m[1]; const t = n.content || '', g = (q) => t.match(new RegExp(`^${q}\\s*=\\s*(.+)$`, 'm'))?.[1].trim();
            const sv = x.svcs[u] ||= { active: 'inactive', enabled: false, pid: 1200, logs: [], since: '', unite: k }; sv.desc = g('Description') || u; sv.cal = g('OnCalendar'); sv.exec = m[2] === 'service' ? g('ExecStart') : null;
            sv.check = m[2] === 'timer' ? () => (!/^\[Timer\]/m.test(t) || !sv.cal ? `${u}: Timer unit lacks value setting. Refusing.` : !x.svcs[m[1]] ? `${u}: Refusing to start, unit ${m[1]}.service to trigger not loaded.` : null) : () => { if (!sv.exec) return `${u}.service: Service has no ExecStart=. Refusing.`; const sv0 = x.cwd, r0 = cur().root; x.cwd = '/'; cur().root = (g('User') || 'root') === 'root'; const r = runSync(sv.exec); x.cwd = sv0; cur().root = r0; if (r.out) sv.logs.push(...r.out.trim().split('\n')); return r.code ? [...r.err.trim().split('\n'), `${u}.service: Main process exited, code=exited, status=${r.code}/FAILURE`] : null; };
            sv.une = m[2] === 'service' && /^Type\s*=\s*oneshot/m.test(t); }
          return O('');
        }
        if (sub === 'list-timers') { const L = Object.entries(x.svcs).filter(([n, q]) => n.endsWith('.timer') && q.active === 'active'); return O(`NEXT                          LEFT      UNIT                      ACTIVATES\n${L.map(([n, q]) => { const h1 = q.cal?.match(/(\d\d):(\d\d)/), hh = h1 ? h1[0] : '00:00'; const dem = hh <= '09:30'; return `${dem ? 'mer. 2026-12-23' : 'mar. 2026-12-22'} ${hh}:00 CET   ${(dem ? 'demain' : 'ce jour').padEnd(9)} ${n.padEnd(25)} ${n.replace('.timer', '.service')}`; }).join('\n')}\n\n${L.length} timers listed.\n`); }
        const [name, s] = findSvc(args[1]);
        if (!args[1]) return E(`systemctl : précise le service : systemctl ${sub || 'status'} nom`);
        if (!s) return E(`Unit ${name}.service could not be found. (Le service « ${name} » n’existe pas : est-il installé ?)`, 4);
        if (sub === 'status') { S.emit('lx-svc', { action: 'status', name, host: x.host }); return { out: svcLine(name, s), err: '', code: s.active === 'active' ? 0 : 3 }; }
        if (sub === 'is-active') return { out: s.active + '\n', err: '', code: s.active === 'active' ? 0 : 3 };
        if (sub === 'is-enabled') return { out: (s.enabled ? 'enabled' : 'disabled') + '\n', err: '', code: s.enabled ? 0 : 1 };
        if (['start', 'stop', 'restart', 'reload', 'enable', 'disable'].includes(sub)) {
          if (!root) return E(`Échec : ${sub} ${name}.service : accès refusé. (Il faut sudo.)`, 1);
          let ok = true, out = '';
          if (sub === 'enable' || sub === 'disable') { s.enabled = sub === 'enable'; out = sub === 'enable' ? `Created symlink /etc/systemd/system/multi-user.target.wants/${name}.service → /lib/systemd/system/${name}.service.\n` : `Removed "/etc/systemd/system/multi-user.target.wants/${name}.service".\n`; }
          if (['start', 'restart', 'reload'].includes(sub) || (sub === 'enable' && longs.has('--now'))) { const e = s.check ? s.check(x) : null; if (e) { s.active = 'failed'; s.logs.push(...[].concat(e)); ok = false; } else { s.active = 'active'; s.since = 'mar. 2026-12-22 09:30:12 CET; 2s ago'; s.pid += 3; if (s.apply) s.apply(x); if (s.une) s.active = 'inactive'; s.logs.push(`${sub === 'reload' ? 'Reloaded' : 'Started'} ${name}.service - ${s.desc}.`); } }
          if (sub === 'stop' || (sub === 'disable' && longs.has('--now'))) { s.active = 'inactive'; s.logs.push(`Stopped ${name}.service - ${s.desc}.`); }
          out = out.replaceAll('.timer.service', '.timer').replace('multi-user.target.wants/' + name, (name.endsWith('.timer') ? 'timers' : 'multi-user') + '.target.wants/' + name); S.emit('lx-svc', { action: sub, name, ok, host: x.host, now: longs.has('--now') });
          return ok ? O(out) : E(`Job for ${name}.service failed because the control process exited with error code.\nVoir « systemctl status ${name}.service » et « journalctl -xeu ${name}.service » pour les détails.`, 1);
        }
        return E(`systemctl : action inconnue « ${sub} » (status, start, stop, restart, enable, disable)`);
      }
      case 'service': return runCmd('systemctl', [a[1], a[0]], [a[1], a[0]], flags, longs, stdin, root, vars);
      case 'journalctl': {
        const ui = a.indexOf('-u'); const ni = a.indexOf('-n'); const pi = a.indexOf('-p'); const n = ni >= 0 ? parseInt(a[ni + 1], 10) : (flags.has('e') ? 20 : 1000);
        let lines = [];
        const svcs = ui >= 0 ? [findSvc(a[ui + 1])] : Object.entries(x.svcs);
        if (ui >= 0 && !svcs[0][1]) return O('-- No entries --\n');
        for (const [nm, s] of svcs) s.logs.forEach((l, i) => { if (pi < 0 || /error|erreur|failed|échec|emerg|crit|denied|refus/i.test(l)) lines.push(jline(nm, s, l, i)); });
        S.emit('lx-journal', { unit: ui >= 0 ? svcs[0][0] : null, prio: pi >= 0 ? a[pi + 1] : null, host: x.host });
        lines = lines.slice(-n);
        return O(lines.length ? lines.join('\n') + '\n' : '-- No entries --\n');
      }
      case 'nginx': { if (!x.svcs.nginx) return E('bash: nginx : commande introuvable'); if (!flags.has('t')) return E('nginx : ici, utilise nginx -t (tester la configuration) puis systemctl.'); if (!root) return E('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission non accordée)'); const e = x.svcs.nginx.check ? x.svcs.nginx.check(x) : null; S.emit('lx-svc', { action: 'test', name: 'nginx', ok: !e, host: x.host }); return e ? E([].concat(e).join('\n') + '\nnginx: configuration file /etc/nginx/nginx.conf test failed', 1) : { out: '', err: 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful', code: 0 }; }
      // ----- réseau -----
      case 'ip': {
        const sub = args[0] || ''; S.emit('lx-net', { action: 'ip-' + sub, host: x.host });
        if (/^a/.test(sub)) return O(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: ${x.net.ifname}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state ${x.net.down ? 'DOWN' : 'UP'}\n    link/ether ${x.net.mac} brd ff:ff:ff:ff:ff:ff\n    inet ${x.net.ip}/${x.net.prefix} brd ${x.net.ip.replace(/\.\d+$/, '.255')} scope global ${x.net.ifname}\n`);
        if (/^r/.test(sub)) return O(`default via ${x.net.gw} dev ${x.net.ifname} onlink\n${x.net.ip.replace(/\.\d+$/, '.0')}/${x.net.prefix} dev ${x.net.ifname} proto kernel scope link src ${x.net.ip}\n`);
        if (/^l/.test(sub)) return O(`1: lo: <LOOPBACK,UP> state UNKNOWN\n2: ${x.net.ifname}: <BROADCAST,MULTICAST,UP> state ${x.net.down ? 'DOWN' : 'UP'}\n`);
        return E('ip : essaie « ip a » (adresses) ou « ip route » (passerelle).');
      }
      case 'ping': {
        const host = args.filter((v) => !/^\d+$/.test(v) || v.includes('.')).pop(); if (!host) return E('ping : adresse manquante');
        const ci = a.indexOf('-c'); const n = ci >= 0 ? parseInt(a[ci + 1], 10) : 4;
        let ip = /^\d+\.\d+\.\d+\.\d+$/.test(host) ? host : null;
        if (!ip) { const servers = (readPath('/etc/resolv.conf') || '').split('\n').filter((l) => /^nameserver\s/.test(l)).map((l) => l.split(/\s+/)[1]); const ok = servers.some((s) => x.dnsServers.includes(s)); const full = host.includes('.') ? host : `${host}.entreprise.local`; ip = ok ? x.dnsNames[full] || x.dnsNames[host] : null; if (!ip) { S.emit('lx-net', { action: 'ping', host, ok: false, dns: false, host0: x.host }); return E(`ping: ${host}: ${ok ? 'Nom ou service inconnu' : 'Échec temporaire dans la résolution du nom'}`, 2); } }
        const same = ip.split('.').slice(0, 3).join('.') === x.net.ip.split('.').slice(0, 3).join('.');
        const ok = !x.net.down && x.reach.has(ip) && (same || x.net.gw === x.realGw);
        S.emit('lx-net', { action: 'ping', host, ip, ok, host0: x.host });
        return ok ? O(`PING ${host} (${ip}) 56(84) octets de données.\n${Array.from({ length: n }, (_, i) => `64 octets de ${ip} : icmp_seq=${i + 1} ttl=64 temps=0.${4 + i} ms`).join('\n')}\n\n--- statistiques ping ${host} ---\n${n} paquets transmis, ${n} reçus, 0% paquets perdus\n`) : { out: `PING ${host} (${ip}) 56(84) octets de données.\n\n--- statistiques ping ${host} ---\n${n} paquets transmis, 0 reçus, 100% paquets perdus\n`, err: '', code: 1 };
      }
      case 'ss': case 'netstat': S.emit('lx-net', { action: 'ss', host: x.host }); return O(`Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\n${x.ports.filter((p) => p.proc !== 'nginx' || x.svcs.nginx?.active === 'active').map((p) => `${p.p}   LISTEN 0      511          0.0.0.0:${String(p.port).padEnd(5)}      0.0.0.0:*    ${root ? `users:(("${p.proc}",pid=${x.svcs[p.proc === 'sshd' ? 'ssh' : p.proc]?.pid || 900}))` : ''}`).join('\n')}\n`);
      case 'curl': { const u = args[0] || ''; const okWeb = (x.svcs.nginx?.active === 'active' || x.svcs.apache2?.active === 'active'); if (/localhost|127\.0\.0\.1|srv-lnx/.test(u)) { if (!okWeb) return E(`curl: (7) Failed to connect to localhost port 80 after 0 ms: Connexion refusée`, 7); const forb = x.webForbidden && x.webForbidden(x); return O(flags.has('I') ? `HTTP/1.1 ${forb ? '403 Forbidden' : '200 OK'}\nServer: nginx/1.22.1\n` : forb ? '<h1>403 Forbidden</h1>\n' : (x.fs.get('/var/www/intranet/index.html')?.content || x.fs.get('/var/www/html/index.html')?.content || '<h1>Welcome to nginx!</h1>') + '\n'); } return E(`curl: (6) Could not resolve host: ${u}`, 6); }
      // ----- ressources -----
      case 'df': { const usedOf = (d) => (d.dyn ? +(d.base + [...x.fs.entries()].filter(([k, n]) => !n.dir && k.startsWith(d.mount + '/')).reduce((s, [, n]) => s + (n.size ?? (n.content || '').length), 0) / 1073741824).toFixed(1) : d.used); S.emit('lx-df', { host: x.host }); return O(`Sys. de fichiers Taille Utilisé Dispo Uti% Monté sur\n${x.disks.map((d) => { const u = usedOf(d); return `${d.fs.padEnd(16)} ${(d.size + 'G').padStart(6)} ${(u + 'G').padStart(7)} ${(Math.max(0, d.size - u).toFixed(1).replace('.0', '') + 'G').padStart(5)} ${(Math.round((100 * u) / d.size) + '%').padStart(4)} ${d.mount}`; }).join('\n')}\n`); }
      case 'du': { const tg = args.length ? args : ['.']; const out = []; for (const t of tg) { const p = resolve(t); if (!x.fs.has(p)) return E(`du: impossible d’accéder à '${t}': Aucun fichier ou dossier de ce type`); const par = x.fs.get(p); if (!can(par, 4, root) && par.dir) return E(`du: impossible de lire le dossier '${t}': Permission non accordée`); const sum = [...x.fs.keys()].filter((k) => k === p || k.startsWith(p + '/')).reduce((s, k) => s + (x.fs.get(k).dir ? 4096 : sizeOf(x.fs.get(k), k)), 0); out.push(`${flags.has('h') ? human(sum) : Math.ceil(sum / 1024)}\t${t}`); } return O(out.join('\n') + '\n'); }
      case 'free': { const m = x.mem; return O(`               total       utilisé      libre     partagé tamp/cache   disponible\nMem:           ${m.total}Gi       ${m.used}Gi       ${(m.total - m.used - 0.4).toFixed(1)}Gi        12Mi       400Mi       ${(m.total - m.used).toFixed(1)}Gi\nÉchange:       1,0Gi       ${m.swap || '0B'}       1,0Gi\n`); }
      case 'top': case 'htop': case 'ps': {
        if (cmd === 'htop' && !x.pkgs.installed.has('htop')) return E('bash: htop : commande introuvable (installe-le : sudo apt install htop)', 127);
        const pr = [...x.procs].sort((p, q) => q.cpu - p.cpu);
        if (cmd === 'ps') return O(`USER         PID %CPU %MEM COMMAND\n${pr.map((p) => `${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd}`).join('\n')}\n`);
        S.emit('lx-top', { host: x.host });
        return O(`top - 09:30:12 up 12 days,  3:02,  1 user,  load average: ${x.load || '0,08, 0,05, 0,01'}\nTâches: ${pr.length} total\n%Cpu(s): ${pr.reduce((s, p) => s + p.cpu, 0).toFixed(1)} us\nMiB Mem :  ${Math.round(x.mem.total * 1024)} total, ${Math.round(x.mem.used * 1024)} utilisé\n\n    PID UTIL.     %CPU %MEM COMMANDE\n${pr.slice(0, 10).map((p) => `${String(p.pid).padStart(7)} ${p.user.padEnd(9)} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd.split(' ')[0].split('/').pop()}`).join('\n')}\n(Instantané : top se met à jour en continu, q pour quitter.)\n`);
      }
      case 'kill': case 'pkill': case 'killall': {
        const pid = parseInt(args[args.length - 1], 10); const p = cmd === 'kill' ? x.procs.find((q) => q.pid === pid) : x.procs.find((q) => q.cmd.includes(args[args.length - 1]));
        if (!p) return E(`bash: kill: (${args[args.length - 1]}) - Aucun processus de ce type`);
        if (!root && p.user !== x.user) return E(`bash: kill: (${p.pid}) - Opération non permise`);
        x.procs = x.procs.filter((q) => q !== p); S.emit('lx-kill', { pid: p.pid, name: p.cmd, host: x.host }); if (p.onKill) p.onKill(x); return O('');
      }
      case 'reboot': case 'shutdown': { const nr = needRoot(root, cmd); if (nr) return nr; S.emit('lx-reboot', { host: x.host }); x.rebooted = true; x.fs.delete('/var/run/reboot-required'); x.uptime = ' 09:32:40 up 0 min,  0 users,  load average: 0,40, 0,10, 0,03'; return O(`Broadcast message from root@${x.host}: The system will reboot now!\nConnection to ${x.host} closed by remote host.\n\x00EXIT`); }
      case 'tar': {
        const fi = a.findIndex((v) => /^-?[cxtzvf]+$/.test(v) && v.includes('f')); const mode = a[fi] || ''; const archive = a[fi + 1]; const srcs = a.slice(fi + 2);
        if (fi < 0 || !archive) return E('tar : exemple : tar -czf archive.tar.gz dossier');
        if (mode.includes('c')) { for (const s of srcs) { const p = resolve(s); if (!x.fs.has(p)) return E(`tar: ${s} : stat impossible: Aucun fichier ou dossier de ce type`); if (!can(x.fs.get(p), 4, root)) return E(`tar: ${s} : Permission non accordée`); } const sum = srcs.reduce((t, s) => t + [...x.fs.keys()].filter((k) => k.startsWith(resolve(s))).reduce((q, k) => q + (x.fs.get(k).dir ? 0 : sizeOf(x.fs.get(k), k)), 0), 0); const e = writeFile(resolve(archive), `(archive de ${srcs.join(', ')})`, root); if (e) return E(`tar: ${archive} : ${e.split(' : ').pop()}`); x.fs.get(resolve(archive)).size = Math.max(200, Math.round(sum / 3)); S.emit('lx-file', { action: 'tar', path: resolve(archive), srcs: srcs.map((s) => resolve(s)), host: x.host }); return O(mode.includes('v') ? srcs.join('\n') + '\n' : ''); }
        if (mode.includes('t')) { const n = x.fs.get(resolve(archive)); return n ? O(n.content + '\n') : E(`tar: ${archive} : Aucun fichier ou dossier de ce type`); }
        return O('');
      }
      // ----- ssh -----
      case 'ssh-keygen': { const home = x.users[x.user].home; addD(x, `${home}/.ssh`, { owner: x.user, group: x.user, mode: 0o700 }); addF(x, `${home}/.ssh/id_ed25519`, '-----BEGIN OPENSSH PRIVATE KEY-----\n(clé privée inventée)\n', { owner: x.user, group: x.user, mode: 0o600 }); addF(x, `${home}/.ssh/id_ed25519.pub`, `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExempleInvente ${x.user}@${x.host}\n`, { owner: x.user, group: x.user }); x.keys = true; S.emit('lx-key', { action: 'gen', host: x.host }); return O(`Generating public/private ed25519 key pair.\nYour identification has been saved in ${home}/.ssh/id_ed25519\nYour public key has been saved in ${home}/.ssh/id_ed25519.pub\nThe key fingerprint is:\nSHA256:Q2k9ExempleInventeXy7 ${x.user}@${x.host}\n`); }
      case 'ssh-copy-id': { const t = (args[0] || '').split('@').pop(); if (!x.keys) return E('/usr/bin/ssh-copy-id: ERROR: No identities found (crée d’abord une clé : ssh-keygen -t ed25519)'); if (!remotes[t]) return E(`ssh: Could not resolve hostname ${t}: Nom ou service inconnu`); x.copied.add(t); S.emit('lx-key', { action: 'copy', target: t, host: x.host }); return O(`Number of key(s) added: 1\n\nNow try logging into the machine, with: "ssh '${args[0]}'"\n`); }
      case 'ssh': {
        const t = args[0] || ''; const [u, hst] = t.includes('@') ? t.split('@') : [x.user, t]; const name = hst.replace('.entreprise.local', '');
        const R = remotes[name]; if (!R) return E(`ssh: Could not resolve hostname ${hst}: Nom ou service inconnu`, 255);
        if (!R.users[u]) return E(`${u}@${hst}: Permission denied (publickey,password).`, 255);
        const go = () => { stack.push({ X: R, root: false }); R.user = u; R.cwd = R.users[u].home; S.emit('lx-ssh', { via: 'ssh-lx', host: name, ok: true, key: x.copied.has(name) }); return `Linux ${R.host} ${R.os.kernel} x86_64\nLast login: Tue Dec 22 08:02:11 2026 from ${x.net.ip}\n`; };
        if (!x.known.has(name)) return { out: `The authenticity of host '${hst} (${x.dnsNames[name] || ''})' can't be established.\nED25519 key fingerprint is SHA256:Hb3ExempleInvente9.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? `, err: '', code: 0, ask: { kind: 'hostkey', host: name, then: () => (x.copied.has(name) ? go() : { pw: true, go }) } };
        if (!x.copied.has(name)) return { out: `${u}@${hst}'s password: `, err: '', code: 0, ask: { kind: 'sshpw', go } };
        return O(go());
      }
      case '[': case 'test': {
        const L = a.map((t) => t.replace(/^\x01/, '')); if (cmd === '[') { if (L.pop() !== ']') return E('bash: [ : « ] » attendu', 2); }
        const neg = L[0] === '!'; if (neg) L.shift(); let v = false; const nd = (p) => x.fs.get(resolve(p));
        if (L.length === 2) v = { '-f': () => !!nd(L[1]) && !nd(L[1]).dir, '-d': () => !!nd(L[1])?.dir, '-e': () => !!nd(L[1]), '-s': () => !!(nd(L[1])?.content || nd(L[1])?.size), '-z': () => !L[1], '-n': () => !!L[1] }[L[0]]?.() ?? false;
        else if (L.length === 3) { const [p, o, q] = L; const f = { '=': () => p === q, '==': () => p === q, '!=': () => p !== q, '-eq': () => +p === +q, '-ne': () => +p !== +q, '-gt': () => +p > +q, '-ge': () => +p >= +q, '-lt': () => +p < +q, '-le': () => +p <= +q }[o]; if (!f) return E(`bash: [ : ${o} : opérateur binaire attendu`, 2); v = f(); }
        else if (L.length === 1) v = !!L[0];
        return { out: '', err: '', code: v !== neg ? 0 : 1 };
      }
      case 'bash': case 'sh': case 'source': case '.': return runScript(args[0], args.slice(1), root, false);
    }
    if (cmd && (cmd.startsWith('./') || cmd.startsWith('/'))) return runScript(cmd, a, root, true);
    return E(`bash: ${cmd} : commande introuvable`, 127);
  }

  function runScript(path, args, root, needX) {
    const x = X(); const p = resolve(path); const n = x.fs.get(p);
    if (!n) return E(`bash: ${path}: Aucun fichier ou dossier de ce type`, 127);
    if (n.dir) return E(`bash: ${path}: est un dossier`, 126);
    if (!can(n, 4, root) || (needX && !can(n, 1, root))) { S.emit('lx-script', { path: p, ok: false, why: needX && can(n, 4, root) ? 'x' : 'r', host: x.host }); return E(`bash: ${path}: Permission non accordée`, 126); }
    const vars = { __args: args, __0: path };
    let out = '', err = '', code = 0, fini = false, strict = false;
    const seq = []; // une instruction par ligne : « if …; then » devient deux lignes
    for (const l0 of (n.content || '').split('\n')) {
      const l = l0.trim(); if (!l || l.startsWith('#')) continue;
      const one = l.match(/^for\s+(\w+)\s+in\s+(.+?);\s*do\s*(.*?)\s*;?\s*done$/); if (one) { seq.push(`for ${one[1]} in ${one[2]}`, 'do', one[3], 'done'); continue; }
      for (const q of l.split(/;\s*(?=(?:then|do|fi|done|else)\b)/)) { const m = q.match(/^(then|do|else)\s+(.+)$/); if (m) seq.push(m[1], m[2]); else if (q.trim()) seq.push(q.trim()); }
    }
    const un = (l) => { const sv = cur().root; if (root) cur().root = true; const r = runSync(l, vars); cur().root = sv; out += r.out; err += r.err; code = r.code; return r; };
    const bloc = (a, ouvre, ferme) => { let d = 0; for (let k = a; k < seq.length; k++) { if (ouvre.test(seq[k])) d++; if (seq[k] === ferme && --d === 0) return k; } return -1; };
    const jouer = (a, b) => {
      for (let k = a; k < b && !fini; k++) {
        const l = seq[k]; let m;
        if ((m = l.match(/^if\s+(.+)$/))) {
          const e = bloc(k, /^if\s/, 'fi'); if (e < 0) { err += `${path}: erreur de syntaxe : fin de fichier prématurée (il manque « fi »)\n`; code = 2; fini = true; return; }
          const t = seq.indexOf('then', k); if (t < 0 || t > e) { err += `${path}: erreur de syntaxe près de « fi » (il manque « then »)\n`; code = 2; fini = true; return; }
          let el = -1; for (let q = t, d = 0; q < e; q++) { if (/^if\s/.test(seq[q])) d++; if (seq[q] === 'fi') d--; if (seq[q] === 'else' && d === 0) el = q; }
          const o0 = err; const non = /^!\s/.test(m[1]); const r = un(m[1].replace(/^!\s+/, '')); const vrai = (r.code === 0) !== non; if (!/introuvable|attendu/.test(r.err)) err = o0; code = 0;
          if (vrai) jouer(t + 1, el < 0 ? e : el); else if (el >= 0) jouer(el + 1, e);
          k = e; continue;
        }
        if ((m = l.match(/^for\s+(\w+)\s+in\s+(.+)$/))) {
          const e = bloc(k, /^for\s/, 'done'), d = seq.indexOf('do', k); if (e < 0 || d < 0 || d > e) { err += `${path}: erreur de syntaxe : il manque « ${e < 0 ? 'done' : 'do'} »\n`; code = 2; fini = true; return; }
          for (const it of lex(m[2], vars).flatMap((t) => (t.quoted ? [t.w] : t.w.split(/\s+/).filter(Boolean).flatMap((w) => glob(w))))) { vars[m[1]] = it; jouer(d + 1, e); if (fini) return; }
          k = e; continue;
        }
        if ((m = l.match(/^exit(?:\s+(\d+))?$/))) { code = +(m[1] || code); fini = true; return; }
        if (/^set\s+[-+]\w*[eu]/.test(l)) { strict = l.includes('-'); continue; }
        un(l); vars['?'] = String(code); if (strict && code) { fini = true; return; }
      }
    };
    jouer(0, seq.length);
    S.emit('lx-script', { path: p, ok: code === 0 && !err, args, host: x.host });
    return { out, err, code };
  }

  // ----- Une ligne tapée -----
  function run(line, io, ui = {}) {
    if (pending) { pend(line, io); io.secret = !!pending && ['pw1', 'pw2', 'sshpw', 'dbpw'].includes(pending.kind); io.setPrompt(pending ? '' : prompt()); return; }
    runLine(line, io, ui);
  }
  function pend(line, io) {
    {
      const pq = pending; pending = null;
      const ans = line.trim();
      if (pq.kind === 'yn') { if (/^(o|oui|y|yes|)$/i.test(ans)) io.print(pq.then()); else io.print('Abandon.\n'); return done(line, { out: '', err: '', code: 0 }); }
      if (pq.kind === 'hostkey') { if (!/^yes$/i.test(ans)) { io.print('Host key verification failed.\n'); return; } X().known.add(pq.host); io.print(`Warning: Permanently added '${pq.host}' (ED25519) to the list of known hosts.\n`); const r = pq.then(); if (r.pw) { io.print(`${X().user}@${pq.host}'s password: `); pending = { kind: 'sshpw', go: r.go }; return; } io.print(r); io.setPrompt(prompt()); return; }
      if (pq.kind === 'sshpw') { if (!ans) { io.print('Permission denied, please try again.\n'); return; } io.print('\n' + pq.go()); io.setPrompt(prompt()); return; }
      if (pq.kind === 'dbpw') { const r = pq.then(ans); if (r.sub) sub = r.sub; io.print('\n' + r.out + (r.err ? r.err + '\n' : '')); io.setPrompt(prompt()); return done('(mot de passe)', r); }
      if (pq.kind === 'pw1') { if (ans.length < 8) { io.print('MOT DE PASSE INCORRECT : il doit faire au moins 8 caractères.\nNouveau mot de passe : '); pending = pq; return; } io.print('\nRetapez le nouveau mot de passe : '); pending = { kind: 'pw2', user: pq.user, first: ans }; return; }
      if (pq.kind === 'pw2') { if (ans !== pq.first) { io.print('\nDésolé, les mots de passe ne correspondent pas.\npasswd : erreur de manipulation du jeton d’authentification\n'); io.setPrompt(prompt()); return; } X().users[pq.user].pw = true; io.print('\npasswd : mot de passe mis à jour avec succès\n'); S.emit('lx-user', { action: 'passwd', name: pq.user, host: X().host }); io.setPrompt(prompt()); return; }
    }
  }
  function runLine(line, io, ui) {
    if (!line.trim()) return;
    if (sub) {
      const r = sub.run(line); if (r.exit) sub = null; if (r.out) io.print(r.out); if (r.err) io.print(r.err + '\n'); io.setPrompt(prompt());
      if (r.suite) S.emit('lx-suite', { host: X().host }); else S.emit('lx-run', { line: (r.sql || line).replace(/\s+/g, ' ').trim(), cmds: [], out: r.out || '', err: r.err || '', code: r.err ? 1 : 0, root: false, host: X().host, cwd: X().cwd, sql: r.sql ? r.res || true : null, db: sub?.Z?.db });
      return;
    }
    X().hist.push(line);
    used.length = 0;
    const r = runSync(line, {});
    const exitAsked = r.out.includes('\x00EXIT');
    const out = r.out.replace(/\x00EXIT|\x00CLEAR/g, '');
    if (r.out.includes('\x00CLEAR')) io.clear(); else if (out) io.print(out);
    if (r.err) io.print(r.err.endsWith('\n') ? r.err : r.err + '\n');
    const last = lastRes;
    if (last?.ask) pending = last.ask;
    if (last?.sub) sub = last.sub;
    if (last?.edit && ui.edit) ui.edit(last.edit.path, last.edit.text, last.edit.save);
    if (exitAsked) { if (cur().root && stack.length >= 1 && cur().root) { cur().root = false; X().cwd = X().users[X().user].home; } else if (stack.length > 1) { const h0 = X().host; stack.pop(); io.print(`déconnexion\nConnection to ${h0} closed.\n`); S.emit('lx-ssh', { via: 'exit', host: h0 }); } else { io.print('déconnexion\n'); if (ui.onExit) ui.onExit(); done(line, r); return; } }
    io.secret = !!pending && ['pw1', 'pw2', 'sshpw', 'dbpw'].includes(pending.kind);
    io.setPrompt(pending ? '' : prompt());
    done(line, r);
  }
  let lastRes = null;
  const realExec = exec;
  exec = (argv, stdin, vars) => { const r = realExec(argv, stdin, vars); lastRes = r; return r; };
  function done(line, r) { S.emit('lx-run', { line, cmds: [...new Set(used)], out: r.out, err: r.err, code: r.code, root: cur().root || used.includes('sudo'), host: X().host, cwd: X().cwd }); lastRes = null; }
  return { run, prompt, get X() { return X(); }, resolve, readPath, stack, get pending() { return pending; }, get sub() { return sub; }, set sub(x) { sub = x; } };
}
