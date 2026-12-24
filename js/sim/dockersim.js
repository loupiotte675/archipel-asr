// Docker, Compose, Nginx, certificats et curl simulés, à poser sur un serveur Linux : dockerOn(X, …), nginxOn(X, …).
// webGet(X, adresse) dit ce que répond le serveur ; il sert à curl et au « Banc d'essai ».
import { addD, addF, svc } from './linux.js';

const col = (rows) => { const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i] ?? '').length))); return rows.map((r) => r.map((c, i) => String(c ?? '').padEnd(w[i])).join('   ').trimEnd()).join('\n') + '\n'; };
const hid = (n) => { let x = 7; for (const c of n) x = (x * 33 + c.charCodeAt(0)) >>> 0; return (x.toString(16) + 'c4e1f09a7b32').slice(0, 12); };

// Les images connues : port interne, variable obligatoire, dossier de données, page, besoins.
export const IMAGES = {
  nginx: { port: 80, tags: ['1.27', '1.26', 'latest'], size: 192, page: '<h1>Welcome to nginx!</h1>' },
  httpd: { port: 80, tags: ['2.4', 'latest'], size: 148, page: '<html><body><h1>It works!</h1></body></html>' },
  postgres: { port: 5432, tags: ['16', '17', 'latest'], size: 432, need: 'POSTGRES_PASSWORD', data: '/var/lib/postgresql/data', miss: 'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.' },
  mariadb: { port: 3306, tags: ['11', 'latest'], size: 401, need: 'MARIADB_ROOT_PASSWORD', data: '/var/lib/mysql', miss: '[ERROR] [Entrypoint]: Database is uninitialized and password option is not specified' },
  'uptime-kuma': { port: 3001, tags: ['1'], size: 445, data: '/app/data', page: '<title>Uptime Kuma</title>' },
  'hello-world': { tags: ['latest'], size: 0.01, once: '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n' },
};
export function dockerOn(X, o = {}) {
  const D = X.docker = { images: {}, cts: [], nets: ['bridge', 'host', 'none'], vols: {}, imgs: { ...IMAGES, ...(o.imgs || {}) }, cache: 0, grp: true, ...o, }; D.imgs = { ...IMAGES, ...(o.imgs || {}) };
  if (D.grp) { X.groups.docker = ['admin']; X.users.admin.groups.push('docker'); }
  X.ext ??= {};
  const ref = (r) => { const m = String(r).match(/^((?:[\w.-]+\/)?[\w.-]+?)(?::([\w.-]+))?$/); return m ? [m[1], m[2] || 'latest'] : [r, 'latest']; };
  const find = (n) => D.cts.find((c) => c.name === n || hid(c.name).startsWith(n));
  const busy = (p, me) => D.cts.some((c) => c !== me && c.state === 'running' && c.ports.some(([h]) => +h === +p)) || (+p === 80 && X.svcs.nginx?.active === 'active') || (+p === 443 && X.svcs.nginx?.active === 'active' && X.ngx?.some((b) => b.port === 443)) || X.ports.some((q) => +q.port === +p && q.proc !== 'nginx');
  const pull = (r) => { const [n, t] = ref(r); const I = D.imgs[n]; if (!I) return { err: `Error response from daemon: pull access denied for ${n}, repository does not exist or may require 'docker login'` }; if (!I.tags.includes(t)) return { err: `Error response from daemon: manifest for ${n}:${t} not found: manifest unknown` }; const k = `${n}:${t}`; const had = D.images[k]; D.images[k] = { size: I.size, used: true }; return { out: had ? `${t}: Pulling from ${n.includes('/') ? n : 'library/' + n}\nStatus: Image is up to date for ${k}\n` : `${t}: Pulling from ${n.includes('/') ? n : 'library/' + n}\nDigest: sha256:${hid(k)}…\nStatus: Downloaded newer image for ${k}\n` }; };
  function start(c) {
    const [n, t] = ref(c.image), I = D.imgs[n]; c.logs ??= [];
    for (const [h] of c.ports) if (busy(h, c)) { c.state = 'created'; return `Error response from daemon: driver failed programming external connectivity on endpoint ${c.name}: Bind for 0.0.0.0:${h} failed: port is already allocated`; }
    const vol = I.data && c.vols.find(([, d]) => d === I.data); if (I.data) { const src = vol?.[0]; c.data = src ? (D.vols[src] ??= { rows: 0 }) : c.data || { rows: 0 }; }
    if (I.need && !c.env[I.need] && !c.data?.rows) { c.state = 'exited'; c.exit = 1; c.logs.push(I.miss); return null; }
    const e = I.check?.(c, D, t); if (e) { c.logs.push(e); if (I.fatal !== false) { c.state = 'exited'; c.exit = 1; return null; } }
    c.state = 'running'; c.up = 'Up 2 seconds'; if (I.ok || I.page) c.logs.push(I.ok || `${n} : prêt, à l'écoute sur le port ${I.port}`); return null;
  }
  D.start = start;
  D.add = (o2) => { const c = { name: o2.name, image: o2.image, ports: [], vols: [], env: {}, net: 'bridge', restart: 'no', mem: 0, state: 'created', logs: [], created: '3 days ago', ...o2 }; D.images[ref(c.image).join(':')] ??= { size: D.imgs[ref(c.image)[0]]?.size || 100 }; for (const [s] of c.vols) if (!s.startsWith('/')) D.vols[s] ??= { rows: 0 }; if (!D.nets.includes(c.net)) D.nets.push(c.net); D.cts.push(c); if (o2.state !== 'created') { const st = o2.state; if (st && st !== 'running') { c.state = st; } else { start(c); if (c.state === 'running') c.up = 'Up 3 days'; } } return c; };
  const ports = (c) => c.state === 'running' ? c.ports.map(([h, i, ip]) => `${ip || '0.0.0.0'}:${h}->${i}/tcp`).join(', ') || (D.imgs[ref(c.image)[0]]?.port ? `${D.imgs[ref(c.image)[0]].port}/tcp` : '') : '';
  const stat = (c) => (c.state === 'running' ? c.up || 'Up 2 minutes' : c.state === 'created' ? 'Created' : `Exited (${c.exit ?? 0}) 2 minutes ago`);
  const psOut = (L) => col([['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'], ...L.map((c) => [hid(c.name), c.image, stat(c), ports(c), c.name])]);

  // ----- Compose : un YAML simple (services, image, ports, volumes, environment, networks, restart, depends_on) -----
  D.parse = (txt, env = {}) => {
    const S = {}, vols = []; let sec = '', sv = null, key = '';
    const L = txt.split('\n');
    for (let i = 0; i < L.length; i++) {
      const raw = L[i].replace(/\s+#.*$/, ''); if (!raw.trim() || raw.trim().startsWith('#')) continue;
      if (/\t/.test(raw)) return { err: `yaml: line ${i + 1}: found character that cannot start any token (une tabulation : mets des espaces)` };
      const ind = raw.match(/^ */)[0].length, t = raw.trim().replace(/\$\{(\w+)\}/g, (_, k) => env[k] ?? '');
      if (!t.startsWith('- ') && !/:(\s|$)/.test(t)) return { err: `yaml: line ${i + 1}: could not find expected ':'` };
      if (ind === 0) { sec = t.replace(/:.*$/, ''); sv = null; if (!['services', 'volumes', 'networks', 'version', 'name'].includes(sec)) return { err: `validating compose.yaml: additional properties '${sec}' not allowed` }; continue; }
      if (sec === 'volumes') { vols.push(t.replace(/:.*$/, '')); continue; }
      if (sec !== 'services') continue;
      if (ind === 2) { sv = t.replace(/:$/, ''); if (!/:$/.test(t)) return { err: `services.${sv.split(':')[0]} must be a mapping` }; S[sv] = { image: '', ports: [], vols: [], env: {}, restart: 'no', nets: [], dep: [] }; key = ''; continue; }
      if (ind === 4 && sv) { const m = t.match(/^([\w-]+):\s*(.*)$/); if (!m) return { err: `yaml: line ${i + 1}: mapping values are not allowed in this context` }; key = m[1]; if (!['image', 'ports', 'volumes', 'environment', 'networks', 'restart', 'depends_on', 'mem_limit', 'container_name', 'build', 'healthcheck'].includes(key)) return { err: `validating compose.yaml: services.${sv} additional properties '${key}' not allowed` }; const v = m[2].replace(/^["']|["']$/g, ''); if (key === 'image') S[sv].image = v; if (key === 'restart') S[sv].restart = v; if (key === 'mem_limit') S[sv].mem = v; continue; }
      if (ind >= 6 && sv && key) { const v = t.replace(/^- /, '').replace(/^["']|["']$/g, ''); if (key === 'ports') { const q = v.split(':'); S[sv].ports.push(q.length === 3 ? [q[1], q[2], q[0]] : q); }; if (key === 'volumes') S[sv].vols.push(v.split(':')); if (key === 'environment') { const m = v.match(/^(\w+)\s*[:=]\s*(.*)$/); if (m) S[sv].env[m[1]] = m[2].replace(/^["']|["']$/g, ''); } if (key === 'networks') S[sv].nets.push(v); if (key === 'depends_on') S[sv].dep.push(v); continue; }
      return { err: `yaml: line ${i + 1}: did not find expected key (vérifie les espaces au début de la ligne)` };
    }
    if (!Object.keys(S).length) return { err: 'no service selected' };
    for (const [n, s] of Object.entries(S)) { if (!s.image) return { err: `service "${n}" has neither an image nor a build context specified: invalid compose project` }; for (const [v] of s.vols) if (!/^[./~]/.test(v) && !vols.includes(v)) return { err: `service "${n}" refers to undefined volume ${v}: invalid compose project` }; }
    return { S, vols };
  };
  function compose(a, ctx) {
    const dir = X.cwd, proj = dir.split('/').pop(); const f = ['compose.yaml', 'docker-compose.yml', 'compose.yml'].map((n) => `${dir}/${n}`).find((p) => X.fs.has(p));
    if (!f) return { err: 'no configuration file provided: not found', code: 14 };
    const env = Object.fromEntries((X.fs.get(`${dir}/.env`)?.content || '').split('\n').map((l) => l.match(/^(\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]));
    const P = D.parse(X.fs.get(f).content, env); if (P.err) return { err: P.err, code: 1 };
    const mine = () => D.cts.filter((c) => c.proj === proj), nm = (s) => `${proj}-${s}-1`, sub = a[0], net = `${proj}_default`;
    if (sub === 'config') return X.fs.get(f).content;
    if (sub === 'ps') return psOut(mine().filter((c) => a.includes('-a') || c.state === 'running'));
    if (sub === 'pull') { let out = ''; for (const s of Object.values(P.S)) { const r = pull(s.image); if (r.err) return r; out += `✔ ${s.image} Pulled\n`; } return out; }
    if (sub === 'down') { const L = mine(); D.cts = D.cts.filter((c) => c.proj !== proj); D.nets = D.nets.filter((n) => n !== net); if (a.includes('-v') || a.includes('--volumes')) for (const v of P.vols) delete D.vols[`${proj}_${v}`]; return L.map((c) => `✔ Container ${c.name}  Removed`).join('\n') + `\n✔ Network ${net}  Removed`; }
    if (sub === 'logs') { const s = a.slice(1).find((x) => !x.startsWith('-') && !/^\d+$/.test(x)); return mine().filter((c) => !s || c.name === nm(s)).flatMap((c) => c.logs.map((l) => `${c.name}  | ${l}`)).join('\n'); }
    if (['stop', 'start', 'restart'].includes(sub)) { const s = a[1]; for (const c of mine().filter((c) => !s || c.name === nm(s))) { if (sub !== 'start') c.state = 'exited', c.exit = 0; if (sub !== 'stop') { const e = start(c); if (e) return { err: e }; } } return mine().map((c) => `✔ Container ${c.name}  ${{ stop: 'Stopped', start: 'Started', restart: 'Started' }[sub]}`).join('\n'); }
    if (sub === 'up') {
      if (!a.includes('-d')) return { err: '(Sans -d, le terminal resterait bloqué sur les journaux. Relance avec : docker compose up -d)' };
      if (!D.nets.includes(net)) D.nets.push(net);
      let out = ''; const ord = Object.keys(P.S).sort((x, y) => P.S[x].dep.includes(y) - P.S[y].dep.includes(x));
      for (const s of ord) { const d = P.S[s]; const [n, t] = ref(d.image); const pr = pull(d.image); if (pr.err) return pr; const spec = JSON.stringify([d.image, d.ports, d.vols, d.env, d.restart, d.mem]); const old = D.cts.find((c) => c.name === nm(s)); if (old && old.spec === spec && old.state === 'running') { out += `✔ Container ${nm(s)}  Running\n`; continue; } D.cts = D.cts.filter((c) => c !== old); const c = { name: nm(s), alias: s, proj, spec, image: `${n}:${t}`, ports: d.ports, vols: d.vols.map(([v, p]) => [/^[./~]/.test(v) ? v : `${proj}_${v}`, p]), env: d.env, net, restart: d.restart, mem: d.mem, state: 'created', logs: [] }; for (const [v] of c.vols) if (!/^[./~]/.test(v)) D.vols[v] ??= { rows: 0 }; D.cts.push(c); const e = start(c); if (e) return { out, err: e }; out += `✔ Container ${c.name}  Started\n`; }
      return out;
    }
    return { err: `unknown docker compose command: "docker compose ${sub || ''}"` };
  }
  D.compose = compose;

  X.ext.docker = (ctx) => {
    const { O, E, root } = ctx; const a = ctx.a.map((t) => t.replace(/^\x01/, '')); const R = (r) => (typeof r === 'string' ? O(!r || r.endsWith('\n') ? r : r + '\n') : r.err ? { out: r.out || '', err: r.err, code: r.code || 1 } : O(r.out || ''));
    if (a[0] === '--version' || a[0] === '-v') return O('Docker version 27.4.0, build bde2b89\n');
    if (!a.length) return O('Usage:  docker [OPTIONS] COMMAND\nExemples : docker ps, docker images, docker run, docker logs\n');
    if (!root && !X.users[X.user].groups.includes('docker') && !(X.groups.docker || []).includes(X.user)) return E('permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock');
    const sub = a[0], rest = a.slice(1), names = rest.filter((t) => !t.startsWith('-'));
    const each = (fn) => { if (!names.length) return E(`"docker ${sub}" requires at least 1 argument.`); let out = '', err = ''; for (const n of names) { const c = find(n); if (!c) { err += `Error response from daemon: No such container: ${n}\n`; continue; } const r = fn(c); if (r) err += r + '\n'; else out += n + '\n'; } return { out, err, code: err ? 1 : 0 }; };
    switch (sub) {
      case 'compose': return R(compose(rest, ctx));
      case 'ps': return O(psOut(D.cts.filter((c) => rest.some((f) => /^-\w*a/.test(f) || f === '--all') || c.state === 'running')));
      case 'images': case 'image': if (sub === 'image' && rest[0] === 'prune') { let g = 0; for (const k of Object.keys(D.images)) if (!D.cts.some((c) => ref(c.image).join(':') === k) && rest.some((f) => /a/.test(f))) { g += D.images[k].size; delete D.images[k]; } return O(`Total reclaimed space: ${g}MB\n`); } return O(col([['REPOSITORY', 'TAG', 'IMAGE ID', 'SIZE'], ...Object.entries(D.images).map(([k, i]) => { const j = k.lastIndexOf(':'); return [k.slice(0, j), k.slice(j + 1), hid(k), i.size + 'MB']; })]));
      case 'pull': return R(names[0] ? pull(names[0]) : { err: '"docker pull" requires exactly 1 argument.' });
      case 'rmi': { const k = ref(names[0] || '').join(':'); if (!D.images[k]) return E(`Error response from daemon: No such image: ${k}`); if (D.cts.some((c) => ref(c.image).join(':') === k)) return E(`Error response from daemon: conflict: unable to remove repository reference "${k}" (must force) - container is using its referenced image`); delete D.images[k]; return O(`Untagged: ${k}\n`); }
      case 'run': case 'create': {
        const c = { name: '', image: '', ports: [], vols: [], env: {}, net: 'bridge', restart: 'no', mem: 0, state: 'created', logs: [] }; let d = false, i = 0;
        const val = () => { const m = rest[i].match(/^--[\w-]+=(.*)$/); return m ? m[1] : rest[++i]; };
        for (; i < rest.length; i++) { const f = rest[i], k = f.replace(/=.*$/, ''); if (!f.startsWith('-')) break; if (/^-[dit]+$/.test(f)) { d ||= f.includes('d'); continue; } if (k === '--detach') { d = true; continue; } if (k === '--rm') { c.rm = true; continue; } if (k === '--name') c.name = val(); else if (k === '-p' || k === '--publish') { const v = String(val()); if (!/^(\d[\d.]*:)?\d+:\d+$/.test(v)) return E(`docker: invalid publish opts format (should be name=value but got '${v}'). Écris port-du-serveur:port-du-conteneur.`, 125); c.ports.push(v.split(':').slice(-2)); } else if (k === '-v' || k === '--volume') c.vols.push(String(val()).split(':')); else if (k === '-e' || k === '--env') { const v = String(val()), j = v.indexOf('='); c.env[v.slice(0, j)] = v.slice(j + 1); } else if (k === '--network' || k === '--net') c.net = val(); else if (k === '--restart') c.restart = val(); else if (k === '-m' || k === '--memory') c.mem = val(); else if (k === '--user' || k === '-u') c.usr = val(); else if (k === '--read-only') c.ro = true; else return E(`unknown flag: ${f}\nSee 'docker run --help'.`, 125); }
        if (!rest[i]) return E('"docker run" requires at least 1 argument.', 1);
        c.image = rest[i]; const [n, t] = ref(c.image), I = D.imgs[n];
        c.name ||= ['calme_curie', 'vif_pasteur', 'brave_lovelace'][D.cts.length % 3];
        if (D.cts.some((x) => x.name === c.name)) return E(`docker: Error response from daemon: Conflict. The container name "/${c.name}" is already in use by container "${hid(c.name)}". You have to remove (or rename) that container to be able to reuse that name.`, 125);
        if (!D.nets.includes(c.net)) return E(`docker: Error response from daemon: network ${c.net} not found.`, 125);
        let out = ''; if (!D.images[`${n}:${t}`]) { const p = pull(c.image); if (p.err) return E(`Unable to find image '${n}:${t}' locally\ndocker: ${p.err}`, 125); out = `Unable to find image '${n}:${t}' locally\n${p.out}`; }
        if (I.once) return O(out + I.once);
        for (const [s] of c.vols) if (!s.startsWith('/')) D.vols[s] ??= { rows: 0 };
        D.cts.push(c); const e = start(c); if (e) return { out, err: 'docker: ' + e, code: 125 };
        if (!d) { c.fg = true; return O(out + c.logs.join('\n') + '\n(Sans -d, le conteneur garde le terminal. Il a été laissé en marche pour toi.)\n'); }
        return O(out + hid(c.name) + hid(c.name + 'x') + '\n');
      }
      case 'stop': return each((c) => { c.state = 'exited'; c.exit = 0; });
      case 'kill': return each((c) => { c.state = 'exited'; c.exit = 137; });
      case 'start': return each((c) => (c.state === 'running' ? null : start(c)));
      case 'restart': return each((c) => { c.state = 'exited'; return start(c); });
      case 'rm': { const f = rest.some((t) => /^-\w*f/.test(t)); return each((c) => { if (c.state === 'running' && !f) return `Error response from daemon: cannot remove container "/${c.name}": container is running: stop the container before removing or force remove`; D.cts = D.cts.filter((x) => x !== c); }); }
      case 'logs': { const nm = names.filter((n) => !/^\d+$/.test(n))[0]; const c = find(nm); if (!c) return E(`Error response from daemon: No such container: ${nm || ''}`); return O(c.logs.join('\n') + '\n'); }
      case 'exec': { const L = rest.filter((t) => !/^-[it]+$/.test(t)); const c = find(L[0]); if (!c) return E(`Error response from daemon: No such container: ${L[0] || ''}`); if (c.state !== 'running') return E(`Error response from daemon: container ${hid(c.name)} is not running`); const q = L.slice(1).join(' '); const I = D.imgs[ref(c.image)[0]]; const r = I.exec?.(q, c, D); if (r != null) return R(r); if (/^(ba)?sh$/.test(q)) return O('(Ici, donne directement la commande : docker exec nom ls /)\n'); if (/^hostname$/.test(q)) return O(hid(c.name) + '\n'); if (/^(env|printenv)$/.test(q)) return O(Object.entries(c.env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n'); if (/^whoami$/.test(q)) return O((c.usr ? 'appli' : 'root') + '\n'); if (/^nginx -v$/.test(q)) return O(`nginx version: nginx/${ref(c.image)[1]}\n`); if (/^ls/.test(q)) return O('bin  etc  home  usr  var\n'); if (/^psql|^mariadb|^mysql/.test(q)) return O(c.data?.rows ? `${c.data.rows} lignes\n` : 'Aucune table.\n'); return E(`OCI runtime exec failed: exec failed: unable to start container process: exec: "${L[1]}": executable file not found in $PATH`, 127); }
      case 'inspect': { const c = find(names[0]); return c ? O(JSON.stringify([{ Name: '/' + c.name, State: { Status: c.state, ExitCode: c.exit || 0, OOMKilled: !!c.oom }, Config: { Image: c.image, Env: Object.entries(c.env).map(([k, v]) => `${k}=${v}`) }, HostConfig: { RestartPolicy: c.restart, Memory: c.mem || 0, Binds: c.vols.map((v) => v.join(':')) }, Network: c.net }], null, 2) + '\n') : E(`Error: No such object: ${names[0] || ''}`); }
      case 'network': { const [op, ...n] = names; if (op === 'ls') return O(col([['NETWORK ID', 'NAME', 'DRIVER'], ...D.nets.map((x) => [hid(x), x, x === 'host' || x === 'none' ? x : 'bridge'])])); if (op === 'create' && n[0]) { if (D.nets.includes(n[0])) return E(`Error response from daemon: network with name ${n[0]} already exists`); D.nets.push(n[0]); return O(hid(n[0]) + '\n'); } if (op === 'connect' && n[1]) { const c = find(n[1]); if (!c || !D.nets.includes(n[0])) return E(`Error response from daemon: ${c ? 'network ' + n[0] : 'No such container: ' + n[1]} not found`); c.net = n[0]; if (c.state !== 'running') return O(''); start(c); return O(''); } if (op === 'rm' && n[0]) { D.nets = D.nets.filter((x) => x !== n[0]); return O(n[0] + '\n'); } return E('Usage:  docker network [ls | create NOM | connect RESEAU CONTENEUR | rm NOM]'); }
      case 'volume': { const [op, n] = names; if (op === 'ls') return O(col([['DRIVER', 'VOLUME NAME'], ...Object.keys(D.vols).map((x) => ['local', x])])); if (op === 'create' && n) { D.vols[n] ??= { rows: 0 }; return O(n + '\n'); } if (op === 'rm' && n) { if (!D.vols[n]) return E(`Error response from daemon: get ${n}: no such volume`); if (D.cts.some((c) => c.vols.some(([s]) => s === n))) return E(`Error response from daemon: remove ${n}: volume is in use`); delete D.vols[n]; return O(n + '\n'); } if (op === 'inspect' && D.vols[n]) return O(JSON.stringify([{ Name: n, Mountpoint: `/var/lib/docker/volumes/${n}/_data` }], null, 2) + '\n'); return E('Usage:  docker volume [ls | create NOM | inspect NOM | rm NOM]'); }
      case 'stats': return O(col([['NAME', 'CPU %', 'MEM USAGE / LIMIT', 'MEM %'], ...D.cts.filter((c) => c.state === 'running').map((c) => { const u = c.usage || 64, l = parseInt(c.mem, 10) ? parseInt(c.mem, 10) * (/g/i.test(c.mem) ? 1024 : 1) : 3891; return [c.name, (c.cpu || 0.3) + '%', `${Math.min(u, l)}MiB / ${l === 3891 ? '3.8GiB' : l + 'MiB'}`, Math.round((Math.min(u, l) / l) * 100) + '%']; })]));
      case 'system': { const un = Object.entries(D.images).filter(([k]) => !D.cts.some((c) => ref(c.image).join(':') === k)); const s = un.reduce((t, [, i]) => t + i.size, 0); if (names[0] === 'df') return O(col([['TYPE', 'TOTAL', 'SIZE', 'RECLAIMABLE'], ['Images', Object.keys(D.images).length, Object.values(D.images).reduce((t, i) => t + i.size, 0) + 'MB', s + 'MB'], ['Containers', D.cts.length, D.cts.filter((c) => c.state !== 'running').length * 12 + 'MB', D.cts.filter((c) => c.state !== 'running').length * 12 + 'MB'], ['Local Volumes', Object.keys(D.vols).length, '1200MB', '0MB'], ['Build Cache', 24, D.cache + 'MB', D.cache + 'MB']])); if (names[0] === 'prune') { const all = rest.some((t) => t === '--all' || /^-\w*a/.test(t)); if (!rest.some((t) => t === '--force' || /^-\w*f/.test(t))) return E('WARNING! This will remove stopped containers, unused networks, unused images and build cache.\n(Ajoute -f pour confirmer.)'); D.cts = D.cts.filter((c) => c.state === 'running'); let g = D.cache; D.cache = 0; for (const [k, i] of un) if (all || i.dangling) { g += i.size; delete D.images[k]; } if (rest.includes('--volumes')) for (const v of Object.keys(D.vols)) if (!D.cts.some((c) => c.vols.some(([x]) => x === v))) delete D.vols[v]; const dk = X.disks.find((q) => q.docker); if (dk) dk.used = Math.max(4, +(dk.used - g / 1024).toFixed(1)); return O(`Total reclaimed space: ${(g / 1024).toFixed(2)}GB\n`); } return E('Usage:  docker system [df | prune]'); }
      case 'build': { const ti = rest.findIndex((t) => t === '-t' || t === '--tag'); const tag = rest[ti + 1]; const f = X.fs.get(`${X.cwd}/Dockerfile`); if (ti < 0 || !rest.includes('.')) return E('ERROR: "docker build" requires exactly 1 argument. Exemple : docker build -t appli:1.0 . (le point = ce dossier)'); if (!f) return E('ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory'); const L = f.content.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')); if (!/^FROM /.test(L[0])) return E('ERROR: failed to solve: dockerfile parse error on line 1: la première instruction doit être FROM'); const bad = L.findIndex((l) => !/^(FROM|WORKDIR|COPY|RUN|USER|EXPOSE|CMD|ENV|ENTRYPOINT|HEALTHCHECK|LABEL) /.test(l)); if (bad >= 0) return E(`ERROR: failed to solve: dockerfile parse error on line ${bad + 1}: unknown instruction: ${L[bad].split(' ')[0]}`); for (const l of L.filter((q) => q.startsWith('COPY'))) { const src = l.split(' ')[1]; if (src !== '.' && !X.fs.has(`${X.cwd}/${src.replace(/\/$/, '')}`)) return E(`ERROR: failed to solve: failed to compute cache key: "/${src}": not found`); } const [n, t] = ref(tag); const slim = /slim|alpine/.test(L[0]); D.imgs[n] = { ...(D.imgs[n] || {}), port: +(L.find((l) => l.startsWith('EXPOSE'))?.split(' ')[1] || 8080), tags: [...new Set([...(D.imgs[n]?.tags || []), t])], size: slim ? 165 : 1080, page: '<h1>Appli maison</h1>', user: L.some((l) => /^USER (?!root)/.test(l)), exec: (q) => (q === 'whoami' ? (L.some((l) => /^USER (?!root)/.test(l)) ? 'appli' : 'root') : null) }; D.images[`${n}:${t}`] = { size: slim ? 165 : 1080 }; return O(L.map((l, i) => ` => [${i + 1}/${L.length}] ${l}`).join('\n') + `\n => naming to docker.io/library/${n}:${t}\n`); }
      case 'cp': return O('Successfully copied 24.6kB\n');
      case 'login': return O('Login Succeeded\n');
      default: return E(`docker: '${sub}' is not a docker command.\nSee 'docker --help'`);
    }
  };
  X.ext.curl ??= curl(X);
  return D;
}

// ---------- Nginx installé sur le serveur ----------
export const CERT = (cn, end, issuer = "Let's Encrypt", san = [cn]) => ({ cn, end, issuer, san });
export function nginxOn(X, sites = {}, o = {}) { // sites : { nom: texte du fichier }
  X.pkgs.installed.set('nginx', '1.22.1-9'); addD(X, '/etc/nginx/sites-enabled'); addD(X, '/var/log/nginx');
  for (const [n, t] of Object.entries(sites)) addF(X, `/etc/nginx/sites-enabled/${n}`, t);
  addF(X, '/var/log/nginx/access.log', o.access || ''); addF(X, '/var/log/nginx/error.log', o.error || '');
  X.ports.push({ p: 'tcp', port: 80, proc: 'nginx' });
  const s = svc(X, 'nginx', { desc: 'A high performance web server and a reverse proxy server', logs: ['Started nginx.service - A high performance web server.'] });
  const files = (x) => [...x.fs.entries()].filter(([k, n]) => k.startsWith('/etc/nginx/sites-enabled/') && !n.dir);
  s.check = (x) => {
    for (const [k, n] of files(x)) { const L = n.content.split('\n'); let d = 0; for (let i = 0; i < L.length; i++) { const l = L[i].replace(/#.*$/, '').trim(); if (!l) continue; if (/\{$/.test(l)) { d++; continue; } if (l === '}') { if (--d < 0) return [`nginx: [emerg] unexpected "}" in ${k}:${i + 1}`]; continue; } if (!/;$/.test(l)) return [`nginx: [emerg] unexpected end of line, expecting ";" in ${k}:${i + 1}`]; const w = l.split(/\s+/)[0]; if (!['listen', 'server_name', 'root', 'index', 'proxy_pass', 'proxy_set_header', 'ssl_certificate', 'ssl_certificate_key', 'ssl_protocols', 'return', 'try_files', 'client_max_body_size', 'add_header', 'server_tokens', 'access_log', 'error_log', 'auth_basic', 'autoindex', 'deny', 'allow', 'proxy_read_timeout'].includes(w)) return [`nginx: [emerg] unknown directive "${w}" in ${k}:${i + 1}`]; const c = l.match(/^ssl_certificate(?:_key)?\s+(\S+);/); if (c && !x.fs.has(c[1])) return [`nginx: [emerg] cannot load certificate "${c[1]}": BIO_new_file() failed (No such file or directory)`]; } if (d > 0) return [`nginx: [emerg] unexpected end of file, expecting "}" in ${k}:${L.length}`]; }
    return null;
  };
  s.apply = (x) => { x.ngx = files(x).flatMap(([, n]) => blocs(n.content, x)); };
  X.ext ??= {}; X.ext.curl = curl(X); X.ext.certbot = certbot(X); X.ext.openssl = openssl(X);
  if (!s.check(X)) s.apply(X); else X.ngx = o.live || []; return s;
}
function blocs(t, x) {
  return t.split(/^server\s*\{/m).slice(1).map((b) => { const g = (k) => b.match(new RegExp(`^\\s*${k}\\s+([^;]+);`, 'm'))?.[1]; const li = [...b.matchAll(/^\s*listen\s+([^;]+);/gm)].map((m) => m[1]); return { port: li.some((l) => l.includes('443')) ? 443 : +(li[0]?.match(/\d+/)?.[0] || 80), ssl: li.some((l) => l.includes('ssl')), names: (g('server_name') || '').split(/\s+/), root: g('root'), index: g('index') || 'index.html', proxy: g('proxy_pass'), ret: g('return'), cert: x.fs.get(g('ssl_certificate') || '')?.cert, max: g('client_max_body_size'), hdr: [...b.matchAll(/^\s*add_header\s+(\S+)/gm)].map((m) => m[1]) }; });
}
const AUJ = '2026-12-22';
// Ce que répond une adresse, vue du serveur (ou d'un PC si o.dehors) : { code, body, err, loc, cert, via }
export function webGet(X, url, o = {}) {
  const m = String(url).match(/^(?:(https?):\/\/)?([\w.-]+)(?::(\d+))?(\/.*)?$/i); if (!m) return { err: `curl: (3) URL rejected: ${url}`, n: 3 };
  const tls = m[1] === 'https', host = m[2].toLowerCase(), port = +(m[3] || (tls ? 443 : 80)), path = m[4] || '/';
  const ici = /^(localhost|127\.0\.0\.1)$/.test(host) || host === X.host || host === X.net.ip || (X.names || []).includes(host);
  if (!ici) return { err: `curl: (6) Could not resolve host: ${host}`, n: 6 };
  const D = X.docker; const c = D?.cts.find((q) => q.state === 'running' && q.ports.some(([h]) => +h === port));
  if (c) { const I = D.imgs[c.image.split(':')[0]]; const inn = +c.ports.find(([h]) => +h === port)[1]; if (inn !== I.port) return { err: `curl: (56) Recv failure: Connexion ré-initialisée par le correspondant`, n: 56 }; if (!I.page && !I.web) return { err: 'curl: (52) Empty reply from server', n: 52 }; const r = I.web?.(c, D, path); if (r) return r; const v = c.vols.find(([, d]) => d === '/usr/share/nginx/html'); if (v) { const src = v[0].startsWith('.') ? `${X.cwd}/${v[0].slice(2)}` : v[0]; const f = X.fs.get(src + (path === '/' ? '/index.html' : path)); return f ? { code: 200, body: f.content } : { code: path === '/' ? 403 : 404, body: '<h1>Not Found</h1>' }; } return path === '/' || I.any ? { code: 200, body: I.page } : { code: 404, body: '<h1>404 Not Found</h1>' }; }
  if ((port === 80 || port === 443) && X.svcs.nginx?.active === 'active') {
    const L = (X.ngx || []).filter((b) => b.port === port || (port === 80 && b.port === 80)); const b = L.find((q) => q.names.includes(host)) || L[0];
    if (!b) return port === 80 ? { code: 200, body: '<h1>Welcome to nginx!</h1>' } : { err: `curl: (7) Failed to connect to ${host} port 443: Connexion refusée`, n: 7 };
    if (tls && !o.k) { const ce = b.cert; if (!ce) return { err: 'curl: (35) OpenSSL: wrong version number', n: 35 }; if (ce.end < AUJ) return { err: 'curl: (60) SSL certificate problem: certificate has expired', n: 60, cert: ce }; if (!ce.san.includes(host)) return { err: `curl: (60) SSL: no alternative certificate subject name matches target host name '${host}'`, n: 60, cert: ce }; if (ce.issuer !== "Let's Encrypt" && !(X.trust || []).includes(ce.issuer)) return { err: 'curl: (60) SSL certificate problem: unable to get local issuer certificate', n: 60, cert: ce }; }
    if (b.ret) { const [cd, to] = b.ret.split(/\s+/); return { code: +cd, loc: (to || '').replace('$host', host).replace('$server_name', host).replace('$request_uri', path), body: `<h1>${cd}</h1>` }; }
    if (b.proxy) { const p = b.proxy.match(/^https?:\/\/([\w.-]+)(?::(\d+))?/); const r = p ? webGet(X, `http://${p[1]}:${p[2] || 80}${path}`, { k: true, prof: (o.prof || 0) + 1 }) : { err: 1 }; if (r.err) { const l = `2026/12/22 09:30:12 [error] connect() failed (111: Connection refused) while connecting to upstream, server: ${b.names[0]}, upstream: "${b.proxy}"\n`; const f = X.fs.get('/var/log/nginx/error.log'); if (f && !f.content.endsWith(l)) f.content += l; return { code: 502, body: '<h1>502 Bad Gateway</h1>' }; } return { ...r, cert: b.cert, hdr: b.hdr }; }
    const f = X.fs.get((b.root || '/var/www/html') + (path === '/' ? '/' + b.index.split(' ')[0] : path)); if (!f || f.dir) return { code: path === '/' ? 403 : 404, body: `<h1>${path === '/' ? '403 Forbidden' : '404 Not Found'}</h1>`, hdr: b.hdr }; if (!(f.mode & 4) && f.owner !== 'www-data') return { code: 403, body: '<h1>403 Forbidden</h1>', hdr: b.hdr }; return { code: 200, body: f.content, cert: b.cert, hdr: b.hdr };
  }
  return { err: `curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Connexion refusée`, n: 7 };
}
const TXT = { 200: 'OK', 301: 'Moved Permanently', 302: 'Found', 403: 'Forbidden', 404: 'Not Found', 413: 'Request Entity Too Large', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
const curl = (X) => ({ a, args, flags, O, E, S }) => {
  const u = args.find((t) => /[./]|localhost/.test(t)); if (!u) return E('curl: try \'curl --help\' for more information', 2);
  let r = webGet(X, u, { k: flags.has('k') || a.includes('--insecure') }); const web = { ...r };
  if (flags.has('L')) for (let k = 0; k < 4 && r.loc; k++) r = webGet(X, r.loc, { k: flags.has('k') });
  S.emit('lx-curl', { url: u, code: r.code || 0, err: r.err || '' });
  if (r.err) return E(r.err, r.n);
  if (flags.has('I')) return O(`HTTP/1.1 ${r.code} ${TXT[r.code] || ''}\nServer: nginx\n${r.loc ? `Location: ${r.loc}\n` : ''}${(r.hdr || []).map((n) => n + ': …\n').join('')}`);
  return O((r.body || '').trimEnd() + '\n');
};
const certbot = (X) => ({ a, root, O, E, S }) => {
  if (!X.pkgs.installed.has('certbot')) return E('bash: certbot : commande introuvable (sudo apt install certbot python3-certbot-nginx)', 127);
  if (!root) return E('The following error was encountered: [Errno 13] Permission denied. Either run as root, or set --config-dir.');
  X.certs ??= {};
  if (a[0] === 'certificates') return O(Object.entries(X.certs).map(([n, c]) => `  Certificate Name: ${n}\n    Domains: ${c.san.join(' ')}\n    Expiry Date: ${c.end} (${c.end < AUJ ? 'INVALID: EXPIRED' : 'VALID'})\n`).join('') || 'No certificates found.\n');
  const barre = X.port80Closed ? 'Certbot failed to authenticate some domains. Detail: Timeout during connect (likely firewall problem)' : null;
  if (a[0] === 'renew') { if (barre) return E(barre); const dry = a.includes('--dry-run'); for (const c of Object.values(X.certs)) if (!dry && (c.end < '2027-01-21')) c.end = '2027-03-22'; if (!dry) X.svcs.nginx?.apply(X); S.emit('lx-cert', { action: dry ? 'dry' : 'renew' }); return O(dry ? 'Congratulations, all simulated renewals succeeded.\n' : 'Congratulations, all renewals succeeded.\n'); }
  const ds = a.map((t, i) => (t === '-d' ? a[i + 1] : null)).filter(Boolean); if (!a.includes('--nginx') || !ds.length) return E('certbot : exemple : certbot --nginx -d site.entreprise.example');
  if (barre) return E(barre); if (ds.some((d) => !(X.names || []).includes(d) || /\.local$/.test(d))) return E(`Certbot failed to authenticate some domains. Detail: DNS problem: NXDOMAIN looking up A for ${ds[0]}`);
  const f = [...X.fs.entries()].find(([k, n]) => k.startsWith('/etc/nginx/sites-enabled/') && !n.dir && ds.some((d) => n.content.includes(d))); if (!f) return E(`Could not automatically find a matching server block for ${ds[0]}. Set the \`server_name\` directive to use the Nginx installer.`);
  const c = X.certs[ds[0]] = CERT(ds[0], '2027-03-22', "Let's Encrypt", ds); const p = `/etc/letsencrypt/live/${ds[0]}`; addF(X, `${p}/fullchain.pem`, '(certificat public)\n', { cert: c }); addF(X, `${p}/privkey.pem`, '(clé privée, à ne jamais partager)\n', { mode: 0o600 });
  const corps = f[1].content; if (!/443/.test(corps)) f[1].content = corps.replace(/listen 80;/, `listen 443 ssl;\n    ssl_certificate ${p}/fullchain.pem;\n    ssl_certificate_key ${p}/privkey.pem;`) + `server {\n    listen 80;\n    server_name ${ds.join(' ')};\n    return 301 https://$host$request_uri;\n}\n`;
  X.svcs.nginx.apply(X); S.emit('lx-cert', { action: 'new', name: ds[0] });
  return O(`Successfully received certificate.\nCertificate is saved at: ${p}/fullchain.pem\nThis certificate expires on ${c.end}.\nSuccessfully deployed certificate for ${ds[0]}\nCertbot has set up a scheduled task to automatically renew this certificate in the background.\n`);
};
const openssl = (X) => ({ a, resolve, root, O, E }) => {
  if (a[0] === 'x509') { const f = X.fs.get(resolve(a[a.indexOf('-in') + 1])); if (!f) return E(`Could not open file or uri for loading certificate from ${a[a.indexOf('-in') + 1]}`); if (!f.cert) return E('Could not read certificate: expecting CERTIFICATE'); const c = f.cert, o = []; if (a.includes('-subject')) o.push(`subject=CN = ${c.cn}`); if (a.includes('-issuer')) o.push(`issuer=CN = ${c.issuer}`); if (a.some((t) => /^-(dates|enddate)$/.test(t))) o.push(`notAfter=${c.end}`); if (a.includes('-text')) o.push(`Subject: CN = ${c.cn}`, `Issuer: CN = ${c.issuer}`, `Not After : ${c.end}`, `X509v3 Subject Alternative Name: ${c.san.map((d) => 'DNS:' + d).join(', ')}`); return O((o.join('\n') || '-----BEGIN CERTIFICATE-----\n…') + '\n'); }
  if (a[0] === 'req') { const at = (k) => a[a.indexOf(k) + 1]; const cn = (a.includes('-subj') ? at('-subj') : '').match(/CN=([^/]+)/)?.[1]; if (!cn) return E('openssl req : il manque -subj "/CN=nom-du-site"'); if (a.includes('-keyout')) addF(X, resolve(at('-keyout')), '(clé privée)\n', { mode: 0o600, owner: root ? 'root' : X.user, group: root ? 'root' : X.user }); if (a.includes('-out')) addF(X, resolve(at('-out')), a.includes('-x509') ? '(certificat auto-signé)\n' : '-----BEGIN CERTIFICATE REQUEST-----\n…\n', { owner: root ? 'root' : X.user, group: root ? 'root' : X.user, ...(a.includes('-x509') ? { cert: CERT(cn, '2027-12-22', cn) } : { csr: cn }) }); return O(''); }
  if (a[0] === 'verify') { const f = X.fs.get(resolve(a.at(-1))); return !f?.cert ? E('Could not open file') : f.cert.issuer === f.cert.cn ? E('error 18 at 0 depth lookup: self-signed certificate') : O(`${a.at(-1)}: OK\n`); }
  return E('openssl : ici, utilise x509, req ou verify.');
};
