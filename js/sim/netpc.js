// Un PC Windows simulé avec sa carte réseau : invite de commandes (ipconfig, ping, tracert, nslookup)
// et fenêtre « Connexions réseau » (propriétés de la carte, puis propriétés IPv4).
// Le réseau autour (box, serveurs, internet, DNS) est décrit par « world ».
import { h, rint, wait } from '../ui.js';
import { createCmd, PS_ICON } from './cmd.js';
import { createWifi } from './wifi.js';
import { winFrame, desktop, ICONS, btn, ipField, validIp } from './win.js';
import { shell } from './shell.js';

const toInt = (ip) => ip.split('.').reduce((a, b) => a * 256 + +b, 0) >>> 0;
export const sameNet = (a, b, mask) => validIp(a) && validIp(b) && validIp(mask) && ((toInt(a) & toInt(mask)) >>> 0) === ((toInt(b) & toInt(mask)) >>> 0);
const isPrivate = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip);
const PUBLIC_DNS = { '8.8.8.8': 'dns.google', '8.8.4.4': 'dns.google', '1.1.1.1': 'one.one.one.one' };
const KNOWN = { 'google.fr': '142.250.179.67', 'www.google.fr': '142.250.179.67', 'google.com': '142.250.201.14', 'www.google.com': '142.250.201.14', 'dns.google': '8.8.8.8' };
const fakePublic = (n) => `${80 + (n.length * 7) % 120}.${(n.length * 13) % 250}.${(n.charCodeAt(0) * 3) % 250}.${(n.charCodeAt(1) || 9) % 250}`;
const frDate = (d) => `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} ${d.toLocaleTimeString('fr-FR')}`;

/*
pc    : { host, user, domain, mac, ll, cable, mode: 'dhcp'|'static', ip, mask, gw, dnsMode: 'auto'|'static', dns: [],
          state: 'ok'|'apipa'|'released' (en DHCP), apipa }
world : { suffix, dhcp: { up, lease: { ip, mask, gw, dns: [] } }, hosts: { ip: { name, ttl, up } }, internet, wan: [ip, ip],
          dnsServers: { ip: { name, internal } }, records: { 'nom.entreprise.local': ip } }
*/
export function netPC({ S, pc, world, start = 'cmd', show = ['cmd', 'net'], desk: deskOpts = null, extraApps = [] }) {
  // ---------- La configuration réellement utilisée ----------
  function eff() {
    if (!pc.cable) return null;
    if (pc.mode === 'static') return validIp(pc.ip) && validIp(pc.mask) && !world.taken?.[pc.ip] ? { ip: pc.ip, mask: pc.mask, gw: pc.gw, dns: pc.dns.filter(Boolean) } : null;
    if (pc.state !== 'ok') return null;
    const L = world.dhcp.lease;
    return { ip: L.ip, mask: L.mask, gw: L.gw, dns: pc.dnsMode === 'static' ? pc.dns.filter(Boolean) : L.dns };
  }
  let deskRef = null;
  const trayState = () => (!pc.cable ? 'none' : eff() && world.internet !== false ? 'ok' : 'limited');
  const sync = () => { const c = eff(); S.st.ip = c?.ip || null; S.st.online = !!c; deskRef?.refresh?.(); };
  sync();

  // ---------- Table ARP : « quelle MAC a cette IP ? », apprise en parlant aux voisins ----------
  pc.arp ||= {};
  const macOf = (ip) => (world.hosts[ip].mac ||= randomMac()).toLowerCase();
  // Comme sur un vrai PC, une entrée déjà connue reste un moment (arp -d la vide).
  function learn(ip) { if (world.hosts[ip] && !pc.arp[ip]) pc.arp[ip] = macOf(ip); }
  if (world.hosts[world.dhcp?.lease?.gw]) learn(world.dhcp.lease.gw);
  async function arp(args, io) {
    const a = args.trim().toLowerCase();
    if (/^-d\b/.test(a)) {
      const which = a.split(/\s+/)[1];
      if (!which || which === '*') pc.arp = {}; else delete pc.arp[which];
      io.print('');
      S.emit('arp-d', { which: which || '*' });
      return;
    }
    if (!/^-a\b|^\/a\b|^-g\b/.test(a)) return io.print('\nAffiche et modifie les tables de traduction d’adresses IP en adresses physiques\nutilisées par le protocole de résolution d’adresses (ARP).\n\nARP -a [adr_inet]     Affiche la table ARP (les voisins connus).\nARP -d adr_inet       Supprime une entrée ( * = toutes).\n\nExemple : arp -a\n');
    const c = eff();
    if (!c) { io.print('Aucune entrée ARP trouvée.\n'); S.emit('arp', { entries: [] }); return; }
    const only = a.split(/\s+/)[1];
    const bc = c.ip.split('.').slice(0, 3).join('.') + '.255';
    const rows = Object.entries(pc.arp).filter(([ip]) => sameNet(ip, c.ip, c.mask)).sort((x, y) => toInt(x[0]) - toInt(y[0])).map(([ip, mac]) => [ip, mac, 'dynamique']);
    const all = [...rows, [bc, 'ff-ff-ff-ff-ff-ff', 'statique'], ['224.0.0.22', '01-00-5e-00-00-16', 'statique'], ['224.0.0.251', '01-00-5e-00-00-fb', 'statique'], ['239.255.255.250', '01-00-5e-7f-ff-fa', 'statique'], ['255.255.255.255', 'ff-ff-ff-ff-ff-ff', 'statique']].filter((r) => !only || r[0] === only);
    if (!all.length) { io.print('Aucune entrée ARP trouvée.\n'); S.emit('arp', { entries: [], only }); return; }
    io.print(`\nInterface : ${c.ip} --- 0xc\n  Adresse Internet      Adresse physique      Type\n` + all.map(([ip, mac, t]) => `  ${ip.padEnd(22)}${mac.padEnd(22)}${t}`).join('\n') + '\n');
    S.emit('arp', { entries: rows.map(([ip, mac]) => ({ ip, mac })), only });
  }

  function reach(ip) {
    if (ip.startsWith('127.')) return { kind: 'reply', ttl: 128, near: true };
    const c = eff();
    if (!c) return { kind: 'fail' };
    if (ip === c.ip) return { kind: 'reply', ttl: 128, near: true };
    if (sameNet(ip, c.ip, c.mask)) {
      const hst = world.hosts[ip];
      if (!hst || hst.up === false) return { kind: 'unreach' };
      learn(ip);
      // icmp:false = le pare-feu de l'appareil bloque le ping, mais il répond quand même à ARP.
      return hst.icmp === false ? { kind: 'timeout' } : { kind: 'reply', ttl: hst.ttl || 128, near: true };
    }
    if (!validIp(c.gw || '') || !sameNet(c.gw, c.ip, c.mask)) return { kind: 'fail' };
    const g = world.hosts[c.gw];
    if (!g || g.up === false) return { kind: 'unreach' };
    learn(c.gw);
    if (world.hosts[ip]) return world.hosts[ip].up === false ? { kind: 'timeout' } : { kind: 'reply', ttl: world.hosts[ip].ttl || 127, ms: rint(1, 3) };
    if (isPrivate(ip)) return { kind: 'timeout' };
    return world.internet ? { kind: 'reply', ttl: 117, ms: rint(11, 19) } : { kind: 'timeout' };
  }

  function resolve(name, forced) {
    let fq = name.toLowerCase().replace(/\.$/, '');
    if (!fq.includes('.')) fq += '.' + world.suffix;
    const c = eff();
    const srv = forced || c?.dns[0];
    if (!c || !srv) return { fq, fail: 'nohost' };
    const info = world.dnsServers[srv] || (PUBLIC_DNS[srv] ? { name: PUBLIC_DNS[srv] } : null);
    if (!info || reach(srv).kind !== 'reply') return { fq, srv, fail: 'timeout' };
    const internalName = fq.endsWith('.local') || fq.endsWith(world.suffix);
    let ip = null, auth = false;
    if (internalName) { if (info.internal) { ip = world.records[fq] || null; auth = true; } }
    else if (!info.internal || world.internet) ip = world.records[fq] || KNOWN[fq] || (world.nx?.includes(fq) ? null : fakePublic(fq)); // nx : noms qui n'existent pas
    return ip ? { fq, srv, srvName: info.name, ip, auth } : { fq, srv, srvName: info.name, fail: 'nx' };
  }

  // ---------- ipconfig ----------
  function ipconfigText(all) {
    const L = ['', 'Configuration IP de Windows', ''];
    if (all) L.push(`   Nom de l’hôte . . . . . . . . . . : ${pc.host}`, `   Suffixe DNS principal . . . . . . : ${world.suffix}`, '   Type de noeud. . . . . . . . . .  : Hybride', '   Routage IP activé . . . . . . . . : Non', '   Proxy WINS activé . . . . . . . . : Non', `   Liste de recherche du suffixe DNS.: ${world.suffix}`, '');
    L.push('Carte Ethernet Ethernet :', '');
    if (!pc.cable) {
      L.push('   Statut du média. . . . . . . . . . . . : Média déconnecté', '   Suffixe DNS propre à la connexion. . . : ');
      if (all) L.push('   Description. . . . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM', `   Adresse physique . . . . . . . . . . . : ${pc.mac}`, `   DHCP activé. . . . . . . . . . . . . . : ${pc.mode === 'dhcp' ? 'Oui' : 'Non'}`, '   Configuration automatique activée. . . : Oui');
      return L.join('\n') + '\n';
    }
    const c = eff();
    L.push(`   Suffixe DNS propre à la connexion. . . : ${pc.mode === 'dhcp' && c ? world.suffix : ''}`);
    if (all) L.push('   Description. . . . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM', `   Adresse physique . . . . . . . . . . . : ${pc.mac}`, `   DHCP activé. . . . . . . . . . . . . . : ${pc.mode === 'dhcp' ? 'Oui' : 'Non'}`, '   Configuration automatique activée. . . : Oui');
    L.push(`   Adresse IPv6 de liaison locale. . . . .: ${pc.ll}%12${all ? '(préféré)' : ''}`);
    if (pc.mode === 'static' && world.taken?.[pc.ip]) {
      L.push(`   Adresse IPv4. . . . . . . . . . . . . .: ${pc.ip}(Dupliqué)`, `   Masque de sous-réseau. . . . . . . . . : ${pc.mask}`, `   Adresse d’autoconfiguration IPv4 . . . : ${pc.apipa || '169.254.77.12'}(préféré)`, '   Masque de sous-réseau. . . . . . . . . : 255.255.0.0', `   Passerelle par défaut. . . . . . . . . : ${pc.gw || ''}`);
    } else if (pc.mode === 'dhcp' && pc.state === 'apipa') {
      L.push(`   Adresse d’autoconfiguration IPv4 . . . : ${pc.apipa}(préféré)`, '   Masque de sous-réseau. . . . . . . . . : 255.255.0.0', '   Passerelle par défaut. . . . . . . . . : ');
    } else if (c) {
      L.push(`   Adresse IPv4. . . . . . . . . . . . . .: ${c.ip}${all ? '(préféré)' : ''}`, `   Masque de sous-réseau. . . . . . . . . : ${c.mask}`);
      if (all && pc.mode === 'dhcp') { const d = new Date(pc.leaseAt || Date.now() - 3600000); L.push(`   Bail obtenu. . . . . . . . . . . . . . : ${frDate(d)}`, `   Bail expirant. . . . . . . . . . . . . : ${frDate(new Date(+d + (world.dhcp.leaseSec || 8 * 86400) * 1000))}`); }
      L.push(`   Passerelle par défaut. . . . . . . . . : ${c.gw || ''}`);
      if (all) {
        if (pc.mode === 'dhcp') L.push(`   Serveur DHCP . . . . . . . . . . . . . : ${world.dhcp.server || world.dhcp.lease.gw}`);
        L.push(`   Serveurs DNS. . .  . . . . . . . . . . : ${c.dns[0] || ''}`);
        c.dns.slice(1).forEach((d) => L.push(`                                       ${d}`));
      }
    } else {
      L.push('   Passerelle par défaut. . . . . . . . . : ');
    }
    return L.join('\n') + '\n';
  }

  async function ipconfig(opt, io) {
    if (opt === '' || opt === '/all') { io.print(ipconfigText(opt === '/all')); S.emit('ipconfig', { all: opt === '/all', conflict: !!(pc.mode === 'static' && world.taken?.[pc.ip]) }); return; }
    if (opt === '/renew') {
      if (!pc.cable) { await io.wait(600); io.print('\nConfiguration IP de Windows\n\nAucune opération ne peut être effectuée sur Ethernet lorsque son média est déconnecté.\n'); S.emit('renew', { ok: false }); return; }
      if (pc.mode === 'static') { await io.wait(500); io.print('\nConfiguration IP de Windows\n\nUne erreur s’est produite lors du renouvellement de l’interface Ethernet : le client DHCP n’est pas activé sur cette carte (adresse fixe).\n'); S.emit('renew', { ok: false }); return; }
      if (!world.dhcp.up || world.dhcp.full) { await io.wait(3500); pc.state = 'apipa'; sync(); io.print('\nConfiguration IP de Windows\n\nUne erreur s’est produite lors du renouvellement de l’interface Ethernet : impossible de contacter votre serveur DHCP. Le délai d’attente de la demande a expiré.\n'); S.emit('renew', { ok: false }); return; }
      await io.wait(pc.state === 'ok' ? 700 : 1900);
      pc.state = 'ok'; pc.leaseAt = Date.now(); sync();
      io.print(ipconfigText(false)); S.emit('renew', { ok: true }); return;
    }
    if (opt === '/release') {
      await io.wait(500);
      if (pc.mode === 'dhcp' && pc.cable) { pc.state = 'released'; sync(); }
      io.print(ipconfigText(false)); S.emit('release'); return;
    }
    if (opt === '/flushdns') { pc.dnsCache = {}; io.print('\nConfiguration IP de Windows\n\nCache de résolution DNS vidé.\n'); S.emit('flushdns'); return; }
    if (opt === '/displaydns') {
      const L = ['', 'Configuration IP de Windows', ''];
      const all = [...Object.entries(world.hostsFile || {}).map(([n, ip]) => [n, ip, 'hosts']), ...Object.entries(pc.dnsCache).map(([n, ip]) => [n, ip, 'dns'])];
      if (!all.length) L.push('    (cache vide)');
      for (const [n, ip, src] of all) L.push(`    ${n}`, '    ----------------------------------------', `    Nom d’enregistrement . . . : ${n}`, '    Type d’enregistrement. . . : 1', `    Durée de vie . . . . . . . : ${src === 'hosts' ? 86400 : rint(60, 3500)}`, '    Longueur de données. . . . : 4', `    Section. . . . . . . . . . : ${src === 'hosts' ? 'Réponse (fichier hosts)' : 'Réponse'}`, `    Enregistrement A (hôte). . : ${ip}`, '');
      io.print(L.join('\n') + '\n');
      S.emit('displaydns', { entries: all.map(([name, ip, src]) => ({ name, ip, src })) });
      return;
    }
    if (opt === '/?') return io.print('\nUSAGE :\n    ipconfig [/all | /renew | /release | /flushdns | /displaydns]\n\n    /all        Afficher toutes les informations de configuration.\n    /release    Libérer l’adresse IPv4 de la carte.\n    /renew      Renouveler l’adresse IPv4 de la carte.\n    /flushdns   Vider le cache de résolution DNS.\n    /displaydns Afficher le cache de résolution DNS.\n');
    io.print(`\nErreur : option de ligne de commande non reconnue : ${opt}\n`);
  }

  // ---------- ping ----------
  async function ping(args, io) {
    const parts = args.split(/\s+/).filter(Boolean);
    let count = 4, target = null, endless = false;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === '-n' && parts[i + 1]) count = Math.max(1, Math.min(10, parseInt(parts[++i], 10) || 4));
      else if (parts[i] === '-t') endless = true;
      else if (!/^[-/]/.test(parts[i])) target = parts[i];
    }
    if (endless) count = 6;
    if (!target) return io.print('\nSyntaxe : ping [-t] [-n nombre] nom_cible\n\nExemple : ping 8.8.8.8\n');
    let ip = target, label = null;
    if (!validIp(target)) {
      const r = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(target) ? resolveForPing(target) : { fail: 'nx' };
      if (r.fail) { io.print(`La requête Ping n’a pas pu trouver l’hôte ${target}. Vérifiez le nom et essayez à nouveau.\n`); S.emit('ping', { target, ok: false, dnsFail: true }); return; }
      ip = r.ip; label = r.fq;
    }
    io.print(label ? `\nEnvoi d’une requête 'ping' sur ${label} [${ip}] avec 32 octets de données :\n` : `\nEnvoi d’une requête 'Ping'  ${ip} avec 32 octets de données :\n`);
    const r = reach(ip), c = eff();
    const times = [];
    let received = 0;
    for (let i = 0; i < count; i++) {
      await io.wait(r.kind === 'timeout' ? 1100 : 500);
      if (r.kind === 'reply') {
        const t = r.near ? 0 : (r.ms ?? 12) + rint(-1, 3);
        times.push(t); received++;
        io.print(`Réponse de ${ip} : octets=32 temps${r.near ? '<1ms' : `=${t} ms`} TTL=${r.ttl}\n`);
      } else if (r.kind === 'unreach') { received++; io.print(`Réponse de ${c.ip} : Impossible de joindre l’hôte de destination.\n`); }
      else if (r.kind === 'timeout') io.print('Délai d’attente de la demande dépassé.\n');
      else io.print('PING : échec de la transmission. Défaillance générale.\n');
    }
    if (endless) io.print('Ctrl+C\n^C');
    const lost = count - received;
    io.print(`\nStatistiques Ping pour ${ip}:\n    Paquets : envoyés = ${count}, reçus = ${received}, perdus = ${lost} (perte ${Math.round((lost / count) * 100)}%),\n`);
    if (times.length) {
      const mn = Math.min(...times), mx = Math.max(...times), avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      io.print(`Durée approximative des boucles en millisecondes :\n    Minimum = ${mn}ms, Maximum = ${mx}ms, Moyenne = ${avg}ms\n`);
    }
    S.emit('ping', { target, ip, name: label, ok: r.kind === 'reply', kind: r.kind, gw: c && ip === c.gw, internet: r.kind === 'reply' && !isPrivate(ip) && !ip.startsWith('127.') });
  }

  // ---------- tracert ----------
  async function tracert(args, io) {
    const target = args.split(/\s+/).filter((a) => a && !/^[-/]/.test(a)).pop();
    if (!target) return io.print('\nSyntaxe : tracert nom_cible\n\nExemple : tracert 8.8.8.8\n');
    let ip = target, label = PUBLIC_DNS[target] || null;
    if (!validIp(target)) {
      const r = resolveForPing(target);
      if (r.fail) { io.print(`Impossible de résoudre le nom système de la cible ${target}.\n`); S.emit('tracert', { target, ok: false }); return; }
      ip = r.ip; label = r.fq;
    }
    io.print(label ? `\nDétermination de l’itinéraire vers ${label} [${ip}]\navec un maximum de 30 sauts :\n\n` : `\nDétermination de l’itinéraire vers ${ip} avec un maximum de 30 sauts\n\n`);
    const c = eff();
    const t = (ms) => (ms === null ? '    *   ' : ms < 1 ? '  <1 ms ' : `${String(ms).padStart(4)} ms `);
    const hop = (n, a, addr) => `${String(n).padStart(3)}  ${t(a[0])}${t(a[1])}${t(a[2])} ${addr}\n`;
    const timeouts = async (from, n = 3) => {
      for (let k = 0; k < n; k++) { await io.wait(1300); io.print(hop(from + k, [null, null, null], 'Délai d’attente de la demande dépassé.')); }
      io.print('  …   (le simulateur s’arrête ici : la suite serait identique)\n');
    };
    let lastOk = 0;
    if (!c) { await io.wait(500); io.print('  1     Échec de la transmission. Défaillance générale.\n'); }
    else if (reach(ip).kind === 'reply' && (sameNet(ip, c.ip, c.mask) || ip.startsWith('127.'))) { await io.wait(500); io.print(hop(1, [0, 0, 0], ip)); lastOk = 1; }
    else {
      const g = reach(c.gw || '0.0.0.0');
      if (g.kind !== 'reply') { await timeouts(1, 4); }
      else {
        await io.wait(500); io.print(hop(1, [0, 0, 0], c.gw)); lastOk = 1;
        const dest = reach(ip);
        if (world.hosts[ip]?.via) {
          // Un autre site : on passe par un ou plusieurs routeurs (via) avant d'arriver.
          const hst = world.hosts[ip]; let n = 2;
          const ok = dest.kind === 'reply', shown = ok ? hst.via : hst.via.slice(0, hst.viaReach || 0);
          for (const w of shown) { await io.wait(600); const b = 2 + n * 4; io.print(hop(n, [b, b + 1, b + 2], w)); lastOk = n++; }
          if (ok) { await io.wait(600); io.print(hop(n, [21, 22, 21], ip)); lastOk = n; } else await timeouts(n);
        }
        else if (world.hosts[ip]) { await io.wait(500); if (dest.kind === 'reply') { io.print(hop(2, [1, 1, 2], ip)); lastOk = 2; } else await timeouts(2); }
        else if (!world.internet || isPrivate(ip)) {
          // wanReach = combien de routeurs de l'opérateur répondent encore avant la coupure.
          let n = 2;
          if (!isPrivate(ip)) for (const w of world.wan.slice(0, world.wanReach || 0)) { await io.wait(600); const b = 6 + n * 3; io.print(hop(n, [b, b + 1, b + 2], w)); lastOk = n++; }
          await timeouts(n);
        }
        else {
          let n = 2;
          for (const w of world.wan) { await io.wait(600); const b = 6 + n * 3; io.print(hop(n++, [b, b + rint(0, 2), b + rint(0, 3)], w)); }
          await io.wait(600); io.print(hop(n, [14, 13, 15], label ? `${label} [${ip}]` : ip)); lastOk = n;
        }
      }
    }
    io.print('\nItinéraire déterminé.\n');
    S.emit('tracert', { target, ip, lastOk, ok: lastOk > 1 || (lastOk === 1 && c && sameNet(ip, c.ip, c.mask)) });
  }

  // ---------- nslookup ----------
  // ---------- netstat : les « portes » du PC (en écoute) et les conversations en cours ----------
  // world.conns = [{ lport, rip, rport, state: 'ESTABLISHED'|'LISTENING', pid }]
  function conns() {
    const c = eff(), me = c?.ip || '0.0.0.0';
    const listen = [135, 445, 5040, ...(world.listen || [])].map((p) => ({ lip: '0.0.0.0', lport: p, rip: '0.0.0.0', rport: 0, state: 'LISTENING', pid: p === 445 ? 4 : p === 135 ? 1012 : rint(1000, 9000) }));
    const est = (c ? world.conns || [] : []).map((x) => ({ lip: me, lport: x.lport || rint(49700, 65000), rip: x.rip, rport: x.rport, state: x.state || 'ESTABLISHED', pid: x.pid || rint(1000, 9000) }));
    return [...listen, ...est];
  }
  async function netstat(low, io, ps = false) {
    await io.wait(500);
    const all = conns(), withPid = /-a?no|-o/.test(low) || ps;
    if (ps) {
      io.print('\nLocalAddress   LocalPort RemoteAddress   RemotePort State       OwningProcess\n------------   --------- -------------   ---------- -----       -------------\n' + all.map((x) => `${x.lip.padEnd(15)}${String(x.lport).padEnd(10)}${x.rip.padEnd(16)}${String(x.rport).padEnd(11)}${(x.state === 'LISTENING' ? 'Listen' : 'Established').padEnd(12)}${x.pid}`).join('\n') + '\n');
    } else {
      io.print(`\nConnexions actives\n\n  Proto  Adresse locale         Adresse distante       État${withPid ? '            PID' : ''}\n` + all.map((x) => `  TCP    ${`${x.lip}:${x.lport}`.padEnd(23)}${`${x.rip}:${x.rport}`.padEnd(23)}${x.state.padEnd(16)}${withPid ? x.pid : ''}`).join('\n') + '\n');
    }
    S.emit('netstat', { ps, list: all });
  }
  // ---------- route print : par où sortent les paquets ----------
  function routePrint(io, ps = false) {
    const c = eff();
    if (!c) { io.print('\nAucune route : la carte n’a pas d’adresse IP.\n'); S.emit('route', { ok: false }); return; }
    const net = c.ip.split('.').slice(0, 3).join('.') + '.0';
    const rows = [['0.0.0.0', '0.0.0.0', c.gw, c.ip, 25], [net, c.mask, 'On-link', c.ip, 281], [c.ip, '255.255.255.255', 'On-link', c.ip, 281], ['127.0.0.0', '255.0.0.0', 'On-link', '127.0.0.1', 331], ...(world.routes || []).map((r) => [r.dest, r.mask, r.gw, r.iface || c.ip, r.metric || 35])];
    if (ps) io.print('\nifIndex DestinationPrefix    NextHop        RouteMetric\n------- -----------------    -------        -----------\n' + rows.map((r) => `${'12'.padEnd(8)}${`${r[0]}/${maskBits(r[1])}`.padEnd(21)}${(r[2] === 'On-link' ? '0.0.0.0' : r[2]).padEnd(15)}${r[4]}`).join('\n') + '\n');
    else io.print('\n===========================================================================\nIPv4 Table de routage\n===========================================================================\nItinéraires actifs :\nDestination réseau    Masque réseau  Adr. passerelle   Adr. interface Métrique\n' + rows.map((r) => `${r[0].padStart(18)}${r[1].padStart(18)}${r[2].padStart(18)}${r[3].padStart(16)}${String(r[4]).padStart(7)}`).join('\n') + '\n===========================================================================\n');
    S.emit('route', { ok: true, ps, routes: rows.map((r) => ({ dest: r[0], mask: r[1], gw: r[2] })) });
  }
  const maskBits = (m) => m.split('.').reduce((n, o) => n + (+o).toString(2).split('1').length - 1, 0);

  async function nslookup(args, io) {
    const toks = args.split(/\s+/).filter(Boolean);
    const type = (toks.find((t) => /^-(type|q|querytype)=/i.test(t)) || '=A').split('=')[1].toUpperCase();
    const [name, server] = toks.filter((t) => !t.startsWith('-'));
    const c = eff();
    const srv = server || c?.dns[0];
    if (!name) return io.print('\nCe simulateur utilise nslookup avec un nom.\nExemple : nslookup intranet.entreprise.local\n');
    await io.wait(400);
    const r = c && srv ? resolve(name, srv) : { fail: 'timeout', srv };
    let mx = null;
    if (r.fail === 'timeout') {
      io.print(`DNS request timed out.\n    timeout was 2 seconds.\nServeur :   UnKnown\nAddress:  ${srv || ''}\n\n*** Le délai de la requête vers UnKnown a expiré\n`);
    } else {
      io.print(`Serveur :   ${r.srvName}\nAddress:  ${r.srv}\n\n`);
      if (r.fail) io.print(`*** ${r.srvName} ne parvient pas à trouver ${r.fq} : Non-existent domain\n`);
      else if (type === 'MX') { mx = world.mx?.[r.fq.replace(/^www\./, '')] || `${r.fq.replace(/^www\./, '').replace(/\./g, '-')}.mail.protection.outlook.com`; io.print(`${r.auth ? '' : 'Réponse ne faisant pas autorité :\n'}${r.fq}\tMX preference = 0, mail exchanger = ${mx}\n`); }
      else io.print(`${r.auth ? '' : 'Réponse ne faisant pas autorité :\n'}Nom :    ${r.fq}\nAddress:  ${r.ip}\n`);
    }
    S.emit('nslookup', { name: r.fq || name, ok: !r.fail, ip: r.ip, server: srv, qtype: type, mx, explicit: !!server });
  }

  // ---------- Cache DNS et fichier hosts (ce que ping utilise ; nslookup, lui, demande toujours au serveur) ----------
  pc.dnsCache ||= {};
  const HOSTS_PATH = 'c:\\windows\\system32\\drivers\\etc\\hosts';
  const hostsLines = () => Object.entries(world.hostsFile || {}).map(([n, ip]) => `${ip}     ${n}`);
  const hostsText = () => ['# Copyright (c) 1993-2009 Microsoft Corp.', '#', '# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.', '#', '# For example:', '#', '#      102.54.94.97     rhino.acme.com          # source server', '#       38.25.63.10     x.acme.com              # x client host', '', '# localhost name resolution is handled within DNS itself.', '#	127.0.0.1       localhost', '#	::1             localhost', ...hostsLines()].join('\n') + '\n';
  function resolveForPing(name) {
    let fq = name.toLowerCase().replace(/\.$/, '');
    const hf = world.hostsFile || {};
    const hit = hf[fq] || hf[fq + '.' + world.suffix];
    if (hit) return { fq, ip: hit, from: 'hosts' };
    if (!fq.includes('.')) fq += '.' + world.suffix;
    if (pc.dnsCache[fq]) return { fq, ip: pc.dnsCache[fq], from: 'cache' };
    const r = resolve(name);
    if (!r.fail) pc.dnsCache[r.fq] = r.ip;
    return r;
  }

  // ---------- PowerShell : Test-NetConnection, Resolve-DnsName ----------
  async function tnc(args, io) {
    const parts = args.split(/\s+/).filter(Boolean);
    let target = null, port = null;
    for (let i = 0; i < parts.length; i++) {
      if (/^-(port|p)$/i.test(parts[i]) && parts[i + 1]) port = parseInt(parts[++i], 10);
      else if (/^-commontcpport$/i.test(parts[i]) && parts[i + 1]) port = { http: 80, rdp: 3389, smb: 445, winrm: 5985 }[parts[++i].toLowerCase()] || null;
      else if (/^-computername$/i.test(parts[i]) && parts[i + 1]) target = parts[++i];
      else if (!parts[i].startsWith('-')) target = parts[i];
    }
    target ||= 'internetbeacon.msedge.net';
    let ip = target;
    if (!validIp(target)) { const r = resolveForPing(target); if (r.fail) { await io.wait(800); io.print(`AVERTISSEMENT : Name resolution of ${target} failed\n\nComputerName   : ${target}\nRemoteAddress  :\nInterfaceAlias :\nSourceAddress  :\nPingSucceeded  : False\n`); S.emit('tnc', { target, port, ok: false, dnsFail: true }); return; } ip = r.ip; }
    const c = eff(), r = reach(ip), pingOk = r.kind === 'reply';
    const hst = world.hosts[ip];
    const alive = r.kind === 'reply' || (hst && hst.up !== false && hst.icmp === false);
    io.print('\n'); await io.wait(port ? 1400 : 900);
    const base = [`ComputerName     : ${target}`, `RemoteAddress    : ${ip}`];
    if (port) {
      const open = alive && (hst?.ports ? hst.ports.includes(port) : !hst ? [80, 443].includes(port) : false);
      if (!open) io.print(`AVERTISSEMENT : TCP connect to (${ip} : ${port}) failed\n${pingOk ? '' : `AVERTISSEMENT : Ping to ${ip} failed with status: TimedOut\n`}\n`);
      io.print([...base, `RemotePort       : ${port}`, 'InterfaceAlias   : Ethernet', `SourceAddress    : ${c?.ip || ''}`, ...(open ? [] : [`PingSucceeded    : ${pingOk ? 'True' : 'False'}`, `PingReplyDetails (RTT) : ${pingOk ? (r.near ? 0 : r.ms ?? 12) + ' ms' : '0 ms'}`]), `TcpTestSucceeded : ${open ? 'True' : 'False'}`].join('\n') + '\n');
      S.emit('tnc', { target, ip, port, ok: open, ping: pingOk });
    } else {
      if (!pingOk) io.print(`AVERTISSEMENT : Ping to ${ip} failed with status: TimedOut\n\n`);
      io.print([...base, 'InterfaceAlias         : Ethernet', `SourceAddress          : ${c?.ip || ''}`, `PingSucceeded          : ${pingOk ? 'True' : 'False'}`, `PingReplyDetails (RTT) : ${pingOk ? (r.near ? 0 : r.ms ?? 12) : 0} ms`].join('\n') + '\n');
      S.emit('tnc', { target, ip, port: null, ok: pingOk, ping: pingOk });
    }
  }
  async function resolveDns(args, io) {
    const parts = args.split(/\s+/).filter(Boolean);
    let name = null, server = null, type = 'A';
    for (let i = 0; i < parts.length; i++) {
      if (/^-server$/i.test(parts[i]) && parts[i + 1]) server = parts[++i];
      else if (/^-type$/i.test(parts[i]) && parts[i + 1]) type = parts[++i].toUpperCase();
      else if (/^-name$/i.test(parts[i]) && parts[i + 1]) name = parts[++i];
      else if (!parts[i].startsWith('-')) name = parts[i];
    }
    if (!name) return io.print('Resolve-DnsName : il manque le nom. Exemple : Resolve-DnsName intranet.entreprise.local\n');
    await io.wait(500);
    const r = resolve(name, server);
    if (r.fail) { io.print(`Resolve-DnsName : ${r.fq || name} : ${r.fail === 'timeout' ? 'Ce délai d’attente de l’opération a expiré' : 'Nom DNS inexistant'}\n`); S.emit('resolve', { name: r.fq || name, ok: false, server }); return; }
    if (type === 'MX') { const mx = world.mx?.[r.fq.replace(/^www\./, '')] || `${r.fq.replace(/^www\./, '')}.mail.protection.outlook.com`; io.print(`\nName                                     Type   TTL   Section    NameExchange                              Preference\n----                                     ----   ---   -------    ------------                              ----------\n${r.fq.padEnd(41)}MX     3600  Answer     ${mx.padEnd(42)} 0\n`); S.emit('resolve', { name: r.fq, ok: true, qtype: type, mx, server }); return; }
    io.print(`\nName                                           Type   TTL   Section    IPAddress\n----                                           ----   ---   -------    ---------\n${r.fq.padEnd(47)}A      ${r.auth ? 3600 : 300}  Answer     ${r.ip}\n`);
    S.emit('resolve', { name: r.fq, ok: true, ip: r.ip, qtype: type, server });
  }
  async function onPs(line, io) {
    if (!line) return;
    const low = line.toLowerCase();
    let m;
    if ((m = line.match(/^(test-netconnection|tnc)(?:\s+(.*))?$/i))) { S.emit('cmd', { line: low, ps: true }); return tnc(m[2] || '', io); }
    if ((m = line.match(/^resolve-dnsname(?:\s+(.*))?$/i))) { S.emit('cmd', { line: low, ps: true }); return resolveDns(m[1] || '', io); }
    if (low === 'clear' || low === 'cls') return io.clear();
    if (low === 'clear-dnsclientcache') { pc.dnsCache = {}; S.emit('cmd', { line: low, ps: true }); S.emit('flushdns', { ps: true }); return; }
    if (low === 'get-dnsclientcache') {
      S.emit('cmd', { line: low, ps: true });
      const all = [...Object.entries(world.hostsFile || {}), ...Object.entries(pc.dnsCache)];
      io.print('\nEntry                     RecordName                Record Status    Section TimeTo Data   Data\n                                                    Type                     Live   Length\n-----                     ----------                ------ ------    ------- ------ ------ ----\n' + all.map(([n, ip]) => `${n.slice(0, 25).padEnd(26)}${n.slice(0, 25).padEnd(26)}A      Success   Answer  ${String(rint(60, 3500)).padEnd(7)}4      ${ip}`).join('\n') + '\n');
      S.emit('displaydns', { ps: true, entries: all.map(([name, ip]) => ({ name, ip })) });
      return;
    }
    if (/^get-netipconfiguration\b/.test(low)) { const c = eff(); S.emit('cmd', { line: low, ps: true }); return io.print(`\nInterfaceAlias       : Ethernet\nInterfaceIndex       : 12\nInterfaceDescription : Intel(R) Ethernet Connection I219-LM\nIPv4Address          : ${c?.ip || pc.apipa || ''}\nIPv4DefaultGateway   : ${c?.gw || ''}\nDNSServer            : ${(c?.dns || []).join(', ')}\n`); }
    return onCommand(line, io, true);
  }

  async function onCommand(line, io, fromPs = false) {
    if (!line) return;
    const low = line.toLowerCase();
    let m;
    S.emit('cmd', { line: low, ps: fromPs });
    if (world.cmds) { const r = await world.cmds(line, low, io, fromPs); if (r !== false) return; }
    if (/^(type|cat|get-content|gc)\s+/.test(low) && low.replace(/^\S+\s+/, '').replace(/"/g, '') === HOSTS_PATH) { io.print(hostsText()); S.emit('hosts-read'); return; }
    if (/^notepad(\.exe)?\s+/.test(low) && low.replace(/^\S+\s+/, '').replace(/"/g, '') === HOSTS_PATH && byIdNotepad()) { io.print(''); notepadOpen('cmd'); return; }
    if ((m = low.match(/^ipconfig(?:\.exe)?\s*(\/\S+)?/))) return ipconfig(m[1] || '', io);
    if ((m = low.match(/^ping(?:\.exe)?(?:\s+(.*))?$/))) return ping(m[1] || '', io);
    if ((m = low.match(/^tracert(?:\.exe)?(?:\s+(.*))?$/))) return tracert(m[1] || '', io);
    if ((m = low.match(/^nslookup(?:\.exe)?(?:\s+(.*))?$/))) return nslookup(m[1] || '', io);
    if ((m = low.match(/^arp(?:\.exe)?(?:\s+(.*))?$/))) return arp(m[1] || '', io);
    if (/^netsh\b/.test(low)) return wifi ? wifi.netsh(line, io) : io.print('\nCe PC n’a pas de Wi-Fi actif.\n');
    if (/^netstat(\.exe)?(\s|$)/.test(low)) return netstat(low, io);
    if (/^get-nettcpconnection\b/.test(low)) return netstat(low, io, true);
    if (/^route(\.exe)?\s+print\b/.test(low) || /^get-netroute\b/.test(low)) return routePrint(io, /^get-netroute/.test(low));
    if (/^route(\.exe)?(\s|$)/.test(low)) return io.print('\nCe simulateur connaît : route print (afficher la table de routage).\n');
    if (/^getmac(\.exe)?(\s|$)/.test(low)) {
      const v = /\/v\b/.test(low);
      io.print(v
        ? `\nNom de la connexion  Carte réseau     Adresse physique    Nom du transport\n==================== ================ =================== ==========================================================\nEthernet             Intel(R) Etherne ${pc.mac}   ${pc.cable ? '\\Device\\Tcpip_{4D36E972-E325-11CE-BFC1-08002BE10318}' : 'Média déconnecté'}\nWi-Fi                Intel(R) Wi-Fi 6 ${pc.wmac || '9C-B6-D0-4A-71-E2'}   Matériel désactivé\n`
        : `\nAdresse physique    Nom du transport\n=================== ==========================================================\n${pc.mac}   ${pc.cable ? '\\Device\\Tcpip_{4D36E972-E325-11CE-BFC1-08002BE10318}' : 'Média déconnecté'}\n${pc.wmac || '9C-B6-D0-4A-71-E2'}   Matériel désactivé\n`);
      S.emit('getmac', { v });
      return;
    }
    if (low === 'cls') return io.clear();
    if (low === 'hostname') { io.print(pc.host + '\n'); S.emit('hostname'); return; }
    if (low === 'whoami') return io.print(`${pc.domain || 'entreprise'}\\${pc.user}\n`);
    if (low === 'help' || low === 'aide') return io.print('Commandes possibles sur ce PC d’entraînement :\n  ipconfig, ipconfig /all, ipconfig /release, ipconfig /renew, ipconfig /flushdns\n  ping <adresse>, tracert <adresse>, nslookup <nom>\n  arp -a, arp -d *, getmac, hostname, whoami, cls\n');
    if (low === 'exit') return io.print('(Dans ce simulateur, la fenêtre reste ouverte pendant la mission.)\n');
    io.print(`'${line.split(/\s+/)[0]}' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n`);
  }

  // ---------- Fenêtre « Connexions réseau » ----------
  let desk;
  const tiles = h('div', { class: 'adapters' });
  function drawTiles() {
    const status = !pc.cable ? 'Câble réseau non connecté' : eff() ? world.suffix : 'Réseau non identifié';
    tiles.replaceChildren(
      h('button', { class: 'adapter', onclick: (e) => menu(e.currentTarget, 'eth') },
        h('span', { html: ICONS.adapter, class: 'ad-ico' + (pc.cable ? '' : ' cross') }),
        h('span', { class: 'ad-txt' }, h('b', {}, 'Ethernet'), h('span', {}, status), h('span', {}, 'Intel(R) Ethernet Connection I219-LM'))),
      h('button', { class: 'adapter off', onclick: (e) => menu(e.currentTarget, 'wifi') },
        h('span', { html: ICONS.adapter, class: 'ad-ico' }),
        h('span', { class: 'ad-txt' }, h('b', {}, 'Wi-Fi'), h('span', {}, 'Désactivé'), h('span', {}, 'Intel(R) Wi-Fi 6 AX201 160MHz'))));
  }
  const ctxMenu = h('div', { class: 'ctxmenu', hidden: true });
  function menu(anchor, which) {
    const items = ['Désactiver', 'Statut', 'Diagnostiquer', 'Connexions de pont', 'Créer un raccourci', 'Supprimer', 'Renommer', 'Propriétés'];
    ctxMenu.replaceChildren(...items.map((it) => h('button', {
      class: it === 'Propriétés' ? 'bold' : '', disabled: it === 'Supprimer' || it === 'Connexions de pont',
      onclick: () => {
        ctxMenu.hidden = true;
        if (which === 'wifi') return S.coach('Ici, le PC est branché par câble : c’est la carte « Ethernet » qui compte.');
        if (it === 'Propriétés') return ethProps();
        if (it === 'Statut') return ethStatus();
        S.coach(`« ${it} » ne sert pas pour cette mission. Cherche plutôt « Propriétés ».`);
      },
    }, it)));
    ctxMenu.hidden = false;
    ctxMenu.style.top = `${anchor.offsetTop + anchor.offsetHeight - 6}px`;
    ctxMenu.style.left = `${Math.min(anchor.offsetLeft + 30, 120)}px`;
  }
  const netWin = winFrame({
    title: 'Connexions réseau', icon: ICONS.net,
    body: h('div', { class: 'win-body explorer', onclick: (e) => { if (!e.target.closest('.adapter') && !e.target.closest('.ctxmenu')) ctxMenu.hidden = true; } },
      h('div', { class: 'addr' }, '🖧  › Panneau de configuration › Réseau et Internet › Connexions réseau'),
      h('div', { class: 'toolbar' }, h('span', {}, 'Organiser ▾')),
      h('p', { class: 'tip' }, 'Astuce : sur un vrai PC, on fait un clic droit sur la carte. Ici, touche-la.'),
      tiles, ctxMenu),
  });
  drawTiles();

  const ITEMS = [
    ['Client pour les réseaux Microsoft', true, 'Permet à cet ordinateur d’accéder aux ressources d’un réseau Microsoft.'],
    ['Partage de fichiers et imprimantes Réseaux Microsoft', true, 'Permet à d’autres ordinateurs d’accéder aux ressources de cet ordinateur.'],
    ['Planificateur de paquets QoS', true, 'Permet de contrôler le trafic réseau.'],
    ['Protocole Internet version 4 (TCP/IPv4)', true, 'Protocole TCP/IP : le protocole de réseau étendu par défaut qui permet la communication entre différents réseaux interconnectés.'],
    ['Protocole de multiplexage de carte réseau Microsoft', false, 'Pilote utilisé pour regrouper plusieurs cartes réseau.'],
    ['Pilote de protocole LLDP Microsoft', true, 'Découverte des équipements voisins.'],
    ['Protocole Internet version 6 (TCP/IPv6)', true, 'La dernière version du protocole Internet.'],
    ['Répondeur de découverte de la topologie de la couche de liaison', true, 'Permet à cet ordinateur d’être découvert sur le réseau.'],
  ];
  function ethProps() {
    S.emit('eth-props');
    let sel = 3, pending = null;
    const desc = h('p', { class: 'desc' });
    const propBtn = btn('Propriétés', () => openSel());
    const list = h('div', { class: 'wlist' });
    function draw() {
      list.replaceChildren(...ITEMS.map(([t, on], i) => h('div', { class: 'wrow' + (i === sel ? ' sel' : ''), onclick: () => { sel = i; draw(); }, ondblclick: () => openSel() },
        h('input', { type: 'checkbox', checked: on, tabindex: '-1', onclick: (e) => e.preventDefault() }), h('span', {}, t))));
      desc.textContent = ITEMS[sel][2];
      propBtn.disabled = !(sel === 3 || sel === 6);
    }
    function openSel() {
      if (sel === 6) return S.coach('C’est l’IPv6. Dans cette mission, on règle l’IPv4 (les adresses comme 192.168.1.50).');
      if (sel === 3) ipv4Dialog(pending || current(), (cfg) => { pending = cfg; S.coach('Bien. Maintenant, clique sur OK dans « Propriétés de Ethernet » pour enregistrer.'); });
    }
    draw();
    const close = desk.openDialog(winFrame({
      title: 'Propriétés de Ethernet', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Gestion de réseau'), h('span', {}, 'Partage')),
        h('p', {}, 'Connexion en utilisant :'),
        h('div', { class: 'wfield' }, h('span', { html: ICONS.net }), ' Intel(R) Ethernet Connection I219-LM'),
        h('div', { class: 'right' }, btn('Configurer…', () => S.coach('Ce bouton règle la carte elle-même (pilote). Pas besoin ici.'))),
        h('p', {}, 'Cette connexion utilise les éléments suivants :'),
        list,
        h('div', { class: 'brow' }, btn('Installer…', null, { disabled: true }), btn('Désinstaller', null, { disabled: true }), propBtn),
        h('fieldset', {}, h('legend', {}, 'Description'), desc),
        h('div', { class: 'brow end' },
          btn('OK', () => { if (pending) apply(pending); close(); }, { primary: true }),
          btn('Annuler', () => { if (pending) S.coach('Annulé : les changements n’ont pas été enregistrés.'); close(); }))),
    }));
  }
  // Fenêtre « État de Ethernet » (clic droit › Statut) et ses « Détails… »
  function ethStatus() {
    if (!pc.cable) { S.emit('eth-status', { cable: false }); return S.coach('Windows ne montre pas le statut d’une carte sans câble : la tuile dit déjà « Câble réseau non connecté ».'); }
    const c = eff(), speed = pc.speed || 1000;
    S.emit('eth-status', { cable: true, speed });
    const details = h('div');
    const row = (k, x) => h('div', { class: 'st-row' }, h('span', {}, k), h('span', {}, x));
    const showDetails = () => {
      S.emit('eth-details');
      details.replaceChildren(h('fieldset', {}, h('legend', {}, 'Détails de connexion réseau'), h('div', { class: 'st-det' },
        row('Suffixe DNS propre à la connexion', c && pc.mode === 'dhcp' ? world.suffix : ''), row('Description', 'Intel(R) Ethernet Connection I219-LM'), row('Adresse physique', pc.mac),
        row('DHCP activé', pc.mode === 'dhcp' ? 'Oui' : 'Non'), row('Adresse IPv4', c?.ip || ''), row('Masque de sous-réseau IPv4', c?.mask || ''),
        row('Passerelle par défaut IPv4', c?.gw || ''), row('Serveur DHCP IPv4', pc.mode === 'dhcp' && c ? world.dhcp.server || world.dhcp.lease.gw : ''), row('Serveurs DNS IPv4', (c?.dns || []).join(', ')))));
    };
    const close = desk.openDialog(winFrame({
      title: 'État de Ethernet', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Général')),
        h('fieldset', {}, h('legend', {}, 'Connexion'),
          row('Connectivité IPv4 :', c ? (world.internet !== false ? 'Internet' : 'Pas d’accès Internet') : 'Pas d’accès réseau'),
          row('Connectivité IPv6 :', 'Pas d’accès réseau'), row('État du média :', 'Activé'), row('Durée :', '02:14:37'),
          row('Vitesse :', speed >= 1000 ? '1,0 Gbit/s' : '100,0 Mbit/s')),
        h('div', { class: 'brow' }, btn('Détails…', showDetails)),
        details,
        h('fieldset', {}, h('legend', {}, 'Activité'), row('Octets :', 'Envoyés 48 215 377 — Reçus 913 402 118')),
        h('div', { class: 'brow' }, btn('Propriétés', () => { close(); ethProps(); }), btn('Désactiver', () => S.coach('Désactiver la carte couperait le réseau du PC. Pas besoin ici.')), btn('Diagnostiquer', () => S.coach('Le diagnostic de Windows dit rarement la vraie cause. Les techniciens regardent eux-mêmes.'))),
        h('div', { class: 'brow end' }, btn('Fermer', () => close(), { primary: true }))),
    }));
  }
  const current = () => ({ mode: pc.mode, ip: pc.ip, mask: pc.mask, gw: pc.gw, dnsMode: pc.mode === 'static' ? 'static' : pc.dnsMode, dns: [...pc.dns] });

  function apply(cfg) {
    const wasStatic = pc.mode === 'static';
    Object.assign(pc, { mode: cfg.mode, ip: cfg.ip, mask: cfg.mask, gw: cfg.gw, dnsMode: cfg.dnsMode, dns: cfg.dns });
    if (cfg.mode === 'dhcp' && wasStatic) { pc.state = world.dhcp.up ? 'ok' : 'apipa'; pc.leaseAt = Date.now(); }
    sync(); drawTiles();
    S.emit('ipv4-apply', { cfg });
  }

  function ipv4Dialog(cfg, onOk) {
    S.emit('ipv4-open');
    const r = (name, checked, label, onchange) => h('label', { class: 'wradio' }, h('input', { type: 'radio', name, checked, onchange }), ' ', label);
    const ip = ipField(cfg.ip), mask = ipField(cfg.mask, { onFocus: () => { if (!mask.value && validIp(ip.value) && +ip.value.split('.')[0] >= 192) mask.value = '255.255.255.0'; } });
    const gw = ipField(cfg.gw), d1 = ipField(cfg.dns[0] || ''), d2 = ipField(cfg.dns[1] || '');
    let mode = cfg.mode, dnsMode = cfg.dnsMode;
    const uid = Math.random().toString(36).slice(2, 7);
    const ipAuto = r('ip' + uid, mode === 'dhcp', 'Obtenir une adresse IP automatiquement', () => { mode = 'dhcp'; upd(); });
    const ipMan = r('ip' + uid, mode === 'static', 'Utiliser l’adresse IP suivante :', () => { mode = 'static'; dnsMode = 'static'; upd(); });
    const dnsAuto = r('dns' + uid, dnsMode === 'auto', 'Obtenir les adresses des serveurs DNS automatiquement', () => { dnsMode = 'auto'; upd(); });
    const dnsMan = r('dns' + uid, dnsMode === 'static', 'Utiliser l’adresse de serveur DNS suivante :', () => { dnsMode = 'static'; upd(); });
    function upd() {
      ip.disabled = mask.disabled = gw.disabled = mode === 'dhcp';
      if (mode === 'static') dnsMode = 'static';
      dnsAuto.querySelector('input').disabled = mode === 'static';
      dnsAuto.querySelector('input').checked = dnsMode === 'auto';
      dnsMan.querySelector('input').checked = dnsMode === 'static';
      d1.disabled = d2.disabled = dnsMode === 'auto';
    }
    upd();
    const row = (label, f) => h('div', { class: 'iprow' }, h('span', {}, label), f.el);
    const msgArea = h('div');
    function msg(text, buttons) {
      msgArea.replaceChildren(h('div', { class: 'wmsg' }, h('div', { class: 'wmsg-txt' }, h('span', { class: 'wmsg-ico' }, buttons.length > 1 ? '⚠️' : '⛔'), text), h('div', { class: 'brow end' }, buttons)));
      msgArea.scrollIntoView({ block: 'nearest' });
    }
    function ok() {
      const out = { mode, dnsMode, ip: mode === 'static' ? ip.value : '', mask: mode === 'static' ? mask.value : '', gw: mode === 'static' ? gw.value : '', dns: dnsMode === 'static' ? [d1.value, d2.value].filter(Boolean) : [] };
      if (mode === 'static') {
        if (!validIp(out.ip)) return msg('Vous devez entrer une adresse IP complète (4 nombres entre 0 et 255).', [btn('OK', () => msgArea.replaceChildren())]);
        if (!validIp(out.mask)) return msg('Le masque de sous-réseau est manquant. Vous devez entrer un masque de sous-réseau.', [btn('OK', () => msgArea.replaceChildren())]);
        if (out.gw && validIp(out.gw) && !sameNet(out.gw, out.ip, out.mask)) {
          return msg('La passerelle par défaut n’est pas sur le même segment réseau (sous-réseau) que celui défini par l’adresse IP et le masque de sous-réseau. Voulez-vous enregistrer cette configuration ?',
            [btn('Oui', () => { msgArea.replaceChildren(); finish(out); }), btn('Non', () => msgArea.replaceChildren(), { primary: true })]);
        }
      }
      finish(out);
    }
    function finish(out) { close(); S.emit('ipv4-ok', { cfg: out }); onOk(out); }
    const close = desk.openDialog(winFrame({
      title: 'Propriétés de : Protocole Internet version 4 (TCP/IPv4)', dialog: true, onClose: () => close(),
      body: h('div', { class: 'win-body dlg-body' },
        h('div', { class: 'tabs' }, h('span', { class: 'on' }, 'Général'), mode === 'dhcp' ? h('span', {}, 'Configuration alternative') : null),
        h('p', { class: 'small' }, 'Les paramètres IP peuvent être déterminés automatiquement si votre réseau le permet. Sinon, vous devez demander les paramètres IP appropriés à votre administrateur réseau.'),
        ipAuto, ipMan,
        h('fieldset', { class: 'ipset' }, row('Adresse IP :', ip), row('Masque de sous-réseau :', mask), row('Passerelle par défaut :', gw)),
        dnsAuto, dnsMan,
        h('fieldset', { class: 'ipset' }, row('Serveur DNS préféré :', d1), row('Serveur DNS auxiliaire :', d2)),
        h('label', { class: 'wcheck' }, h('input', { type: 'checkbox' }), ' Valider les paramètres en quittant'),
        h('div', { class: 'brow end' }, btn('Avancé…', () => S.coach('« Avancé » sert à des réglages rares (plusieurs adresses…). Pas besoin ici.'))),
        msgArea,
        h('div', { class: 'brow end' }, btn('OK', ok, { primary: true }), btn('Annuler', () => close()))),
    }));
  }

  // ---------- Le bureau ----------
  const cmd = createCmd({ user: pc.user, onCommand });
  const wifi = world.wifi ? createWifi({ S, world }) : null;
  const psCon = show.includes('ps') ? createCmd({ user: pc.user, onCommand: onPs, ps: true }) : null;

  // ---------- Bloc-notes (pour lire et corriger le fichier hosts) ----------
  const byIdNotepad = () => show.includes('notepad');
  let npFile = null;
  const npArea = h('textarea', { class: 'np-area', spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Texte' });
  const npPath = h('input', { class: 'np-path', autocapitalize: 'off', spellcheck: 'false', placeholder: 'C:\\…', 'aria-label': 'Nom du fichier' });
  const npOpenBar = h('form', { class: 'np-open', hidden: true, onsubmit: (e) => { e.preventDefault(); const p = npPath.value.trim().toLowerCase().replace(/"/g, ''); if (p === HOSTS_PATH) { npOpenBar.hidden = true; loadHosts(); S.emit('hosts-open', { via: 'menu' }); } else { npMsg.textContent = 'Fichier introuvable. Vérifie le chemin, lettre par lettre.'; S.emit('np-open-fail', { path: p }); } } },
    h('span', {}, 'Ouvrir :'), npPath, h('button', { class: 'wbtn' }, 'Ouvrir'));
  const npMsg = h('p', { class: 'np-msg' });
  const npTitle = h('span', {}, 'Sans titre - Bloc-notes');
  function loadHosts() { npFile = 'hosts'; npArea.value = hostsText(); npTitle.textContent = 'hosts - Bloc-notes'; npMsg.textContent = ''; requestAnimationFrame(() => { npArea.scrollTop = npArea.scrollHeight; }); }
  function npSave() {
    if (npFile !== 'hosts') { npMsg.textContent = 'Rien à enregistrer ici.'; return; }
    const entries = {};
    for (const raw of npArea.value.split('\n')) { const m2 = raw.match(/^\s*(\d+\.\d+\.\d+\.\d+)\s+(\S+)/); if (m2) entries[m2[2].toLowerCase()] = m2[1]; }
    world.hostsFile = entries;
    npMsg.textContent = 'Enregistré ✓';
    S.emit('hosts-save', { entries });
  }
  const npEl = h('div', { class: 'np' },
    h('div', { class: 'np-menu' }, h('button', { class: 'np-mi', onclick: () => { npOpenBar.hidden = !npOpenBar.hidden; npMsg.textContent = ''; S.emit('np-menu'); } }, 'Fichier › Ouvrir…'), h('button', { class: 'np-mi', onclick: npSave }, 'Fichier › Enregistrer'), h('span', { class: 'np-mi off' }, 'Edition'), h('span', { class: 'np-mi off' }, 'Format')),
    npOpenBar, npArea, npMsg);
  function notepadOpen(via) { loadHosts(); desk.show('notepad', via); S.emit('hosts-open', { via }); }

  const apps = [
    { id: 'cmd', title: 'Invite de commandes', short: 'Invite de cmd', icon: ICONS.cmd, el: cmd.el, menu: 'Système Windows', search: ['cmd', 'invite de commandes', 'commandes'] },
    { id: 'net', title: 'Connexions réseau', short: 'Connexions réseau', icon: ICONS.net, el: netWin },
    psCon ? { id: 'ps', title: 'Windows PowerShell', short: 'PowerShell', icon: PS_ICON, el: psCon.el, menu: 'Windows PowerShell', search: ['powershell', 'windows powershell'] } : null,
    wifi ? { id: 'wifi', title: 'Paramètres', short: 'Paramètres', icon: '⚙️', el: wifi.el, search: ['paramètres', 'wi-fi', 'wifi', 'parametres'] } : null,
    { id: 'notepad', title: 'Bloc-notes', short: 'Bloc-notes', icon: '📝', el: winFrame({ title: npTitle, icon: '', body: npEl }), menu: 'Accessoires Windows', search: ['bloc-notes', 'notepad', 'bloc notes'] },
  ].filter((a) => a && show.includes(a.id)).concat(extraApps);
  const runAny = (t) => {
    const l = t.trim().toLowerCase().replace(/"/g, '');
    if (byIdNotepad() && /^notepad(\.exe)?\s+/.test(l) && l.replace(/^\S+\s+/, '') === HOSTS_PATH) { notepadOpen('run'); return true; }
    return deskOpts?.runAny ? deskOpts.runAny(t) : false;
  };
  // deskOpts : le vrai bureau (menu Démarrer, Exécuter…), toutes les fenêtres fermées au départ.
  desk = deskOpts ? shell({ S, apps, tray: { net: trayState }, ...deskOpts, run: { cmd: 'cmd', 'ncpa.cpl': 'net', powershell: 'ps', notepad: 'notepad', 'ms-settings:network-wifi': 'wifi', 'ms-settings:': 'wifi', ...(deskOpts.run || {}) }, links: { adapters: 'net', ...(deskOpts.links || {}) }, runAny }) : desktop(apps, { start });
  deskRef = desk;
  S.setInput = (t) => { desk.show('cmd', 'hint'); cmd.setInput(t); };
  return { el: desk.el, desk, cmd, eff, pc, sync: () => { sync(); drawTiles(); } };
}

// Valeurs prêtes à l'emploi pour fabriquer un PC
const hex = (n) => Array.from({ length: n }, () => rint(0, 15).toString(16)).join('');
export const randomMac = () => Array.from({ length: 6 }, () => hex(2).toUpperCase()).join('-');
export const randomLL = () => `fe80::${hex(4)}:${hex(4)}:${hex(4)}:${hex(3)}`;
