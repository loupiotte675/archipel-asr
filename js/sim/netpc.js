// Un PC Windows simulé avec sa carte réseau : invite de commandes (ipconfig, ping, tracert, nslookup)
// et fenêtre « Connexions réseau » (propriétés de la carte, puis propriétés IPv4).
// Le réseau autour (box, serveurs, internet, DNS) est décrit par « world ».
import { h, rint, wait } from '../ui.js';
import { createCmd } from './cmd.js';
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
    if (pc.mode === 'static') return validIp(pc.ip) && validIp(pc.mask) ? { ip: pc.ip, mask: pc.mask, gw: pc.gw, dns: pc.dns.filter(Boolean) } : null;
    if (pc.state !== 'ok') return null;
    const L = world.dhcp.lease;
    return { ip: L.ip, mask: L.mask, gw: L.gw, dns: pc.dnsMode === 'static' ? pc.dns.filter(Boolean) : L.dns };
  }
  const sync = () => { const c = eff(); S.st.ip = c?.ip || null; S.st.online = !!c; };
  sync();

  function reach(ip) {
    if (ip.startsWith('127.')) return { kind: 'reply', ttl: 128, near: true };
    const c = eff();
    if (!c) return { kind: 'fail' };
    if (ip === c.ip) return { kind: 'reply', ttl: 128, near: true };
    if (sameNet(ip, c.ip, c.mask)) {
      const hst = world.hosts[ip];
      return hst && hst.up !== false ? { kind: 'reply', ttl: hst.ttl || 128, near: true } : { kind: 'unreach' };
    }
    if (!validIp(c.gw || '') || !sameNet(c.gw, c.ip, c.mask)) return { kind: 'fail' };
    const g = world.hosts[c.gw];
    if (!g || g.up === false) return { kind: 'unreach' };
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
    else if (!info.internal || world.internet) ip = KNOWN[fq] || fakePublic(fq);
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
    if (pc.mode === 'dhcp' && pc.state === 'apipa') {
      L.push(`   Adresse d’autoconfiguration IPv4 . . . : ${pc.apipa}(préféré)`, '   Masque de sous-réseau. . . . . . . . . : 255.255.0.0', '   Passerelle par défaut. . . . . . . . . : ');
    } else if (c) {
      L.push(`   Adresse IPv4. . . . . . . . . . . . . .: ${c.ip}${all ? '(préféré)' : ''}`, `   Masque de sous-réseau. . . . . . . . . : ${c.mask}`);
      if (all && pc.mode === 'dhcp') { const d = new Date(pc.leaseAt || Date.now() - 3600000); L.push(`   Bail obtenu. . . . . . . . . . . . . . : ${frDate(d)}`, `   Bail expirant. . . . . . . . . . . . . : ${frDate(new Date(+d + 8 * 86400000))}`); }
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
    if (opt === '' || opt === '/all') { io.print(ipconfigText(opt === '/all')); S.emit('ipconfig', { all: opt === '/all' }); return; }
    if (opt === '/renew') {
      if (!pc.cable) { await io.wait(600); io.print('\nConfiguration IP de Windows\n\nAucune opération ne peut être effectuée sur Ethernet lorsque son média est déconnecté.\n'); S.emit('renew', { ok: false }); return; }
      if (pc.mode === 'static') { await io.wait(500); io.print('\nConfiguration IP de Windows\n\nUne erreur s’est produite lors du renouvellement de l’interface Ethernet : le client DHCP n’est pas activé sur cette carte (adresse fixe).\n'); S.emit('renew', { ok: false }); return; }
      if (!world.dhcp.up) { await io.wait(3500); pc.state = 'apipa'; sync(); io.print('\nConfiguration IP de Windows\n\nUne erreur s’est produite lors du renouvellement de l’interface Ethernet : impossible de contacter votre serveur DHCP. Le délai d’attente de la demande a expiré.\n'); S.emit('renew', { ok: false }); return; }
      await io.wait(pc.state === 'ok' ? 700 : 1900);
      pc.state = 'ok'; pc.leaseAt = Date.now(); sync();
      io.print(ipconfigText(false)); S.emit('renew', { ok: true }); return;
    }
    if (opt === '/release') {
      await io.wait(500);
      if (pc.mode === 'dhcp' && pc.cable) { pc.state = 'released'; sync(); }
      io.print(ipconfigText(false)); S.emit('release'); return;
    }
    if (opt === '/flushdns') { io.print('\nConfiguration IP de Windows\n\nCache de résolution DNS vidé.\n'); S.emit('flushdns'); return; }
    if (opt === '/?') return io.print('\nUSAGE :\n    ipconfig [/all | /renew | /release | /flushdns]\n\n    /all      Afficher toutes les informations de configuration.\n    /release  Libérer l’adresse IPv4 de la carte.\n    /renew    Renouveler l’adresse IPv4 de la carte.\n    /flushdns Vider le cache de résolution DNS.\n');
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
      const r = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(target) ? resolve(target) : { fail: 'nx' };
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
      const r = resolve(target);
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
        if (world.hosts[ip]) { await io.wait(500); if (dest.kind === 'reply') { io.print(hop(2, [1, 1, 2], ip)); lastOk = 2; } else await timeouts(2); }
        else if (!world.internet || isPrivate(ip)) await timeouts(2);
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
  async function nslookup(args, io) {
    const [name, server] = args.split(/\s+/).filter(Boolean);
    const c = eff();
    const srv = server || c?.dns[0];
    if (!name) return io.print('\nCe simulateur utilise nslookup avec un nom.\nExemple : nslookup intranet.entreprise.local\n');
    await io.wait(400);
    const r = c && srv ? resolve(name, srv) : { fail: 'timeout', srv };
    if (r.fail === 'timeout') {
      io.print(`DNS request timed out.\n    timeout was 2 seconds.\nServeur :   UnKnown\nAddress:  ${srv || ''}\n\n*** Le délai de la requête vers UnKnown a expiré\n`);
    } else {
      io.print(`Serveur :   ${r.srvName}\nAddress:  ${r.srv}\n\n`);
      if (r.fail) io.print(`*** ${r.srvName} ne parvient pas à trouver ${r.fq} : Non-existent domain\n`);
      else io.print(`${r.auth ? '' : 'Réponse ne faisant pas autorité :\n'}Nom :    ${r.fq}\nAddress:  ${r.ip}\n`);
    }
    S.emit('nslookup', { name: r.fq || name, ok: !r.fail, ip: r.ip, server: srv });
  }

  async function onCommand(line, io) {
    if (!line) return;
    const low = line.toLowerCase();
    let m;
    S.emit('cmd', { line: low });
    if ((m = low.match(/^ipconfig(?:\.exe)?\s*(\/\S+)?/))) return ipconfig(m[1] || '', io);
    if ((m = low.match(/^ping(?:\.exe)?(?:\s+(.*))?$/))) return ping(m[1] || '', io);
    if ((m = low.match(/^tracert(?:\.exe)?(?:\s+(.*))?$/))) return tracert(m[1] || '', io);
    if ((m = low.match(/^nslookup(?:\.exe)?(?:\s+(.*))?$/))) return nslookup(m[1] || '', io);
    if (low === 'cls') return io.clear();
    if (low === 'hostname') return io.print(pc.host + '\n');
    if (low === 'whoami') return io.print(`${pc.domain || 'entreprise'}\\${pc.user}\n`);
    if (low === 'help' || low === 'aide') return io.print('Commandes possibles sur ce PC d’entraînement :\n  ipconfig, ipconfig /all, ipconfig /release, ipconfig /renew, ipconfig /flushdns\n  ping <adresse>, tracert <adresse>, nslookup <nom>\n  hostname, whoami, cls\n');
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
  const apps = [
    { id: 'cmd', title: 'Invite de commandes', short: 'Invite de cmd', icon: ICONS.cmd, el: cmd.el, menu: 'Système Windows', search: ['cmd', 'invite de commandes', 'commandes'] },
    { id: 'net', title: 'Connexions réseau', short: 'Connexions réseau', icon: ICONS.net, el: netWin },
  ].filter((a) => show.includes(a.id)).concat(extraApps);
  // deskOpts : le vrai bureau (menu Démarrer, Exécuter…), toutes les fenêtres fermées au départ.
  desk = deskOpts ? shell({ S, apps, run: { cmd: 'cmd', 'ncpa.cpl': 'net' }, links: { adapters: 'net' }, ...deskOpts }) : desktop(apps, { start });
  S.setInput = (t) => { desk.show('cmd', 'hint'); cmd.setInput(t); };
  return { el: desk.el, desk, cmd, eff, pc, sync: () => { sync(); drawTiles(); } };
}

// Valeurs prêtes à l'emploi pour fabriquer un PC
const hex = (n) => Array.from({ length: n }, () => rint(0, 15).toString(16)).join('');
export const randomMac = () => Array.from({ length: 6 }, () => hex(2).toUpperCase()).join('-');
export const randomLL = () => `fe80::${hex(4)}:${hex(4)}:${hex(4)}:${hex(3)}`;
