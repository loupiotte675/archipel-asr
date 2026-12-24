// Le PC du technicien (Windows) pour aller sur les serveurs Linux :
//   clic      = PuTTY (icône sur le bureau) : Host Name, Port 22, Open, « login as », mot de passe
//   raccourci = ⊞ Windows + R › cmd › ssh utilisateur@serveur
// Les deux finissent dans le même terminal Linux (lxShell). Évènements : lx-connect { via, host, user, ok }, lx-close { host }
import { h } from '../ui.js';
import { createCmd } from './cmd.js';
import { shell } from './shell.js';
import { lxShell, nanoEditor } from './linux.js';

const PUTTY_ICON = '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="4" width="14" height="11" rx="1" fill="#2a2a2a" stroke="#9ab" /><rect x="4" y="6" width="10" height="7" fill="#000"/><path d="M5 8l2 1.5L5 11" stroke="#7f7" fill="none"/><rect x="9" y="11" width="13" height="9" rx="1" fill="#ddd" stroke="#678"/><path d="M11 14h9M11 17h6" stroke="#456"/></svg>';
const CMD_ICON = '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="4" width="20" height="16" rx="1" fill="#111" stroke="#888"/><path d="M5 9l3 2.5L5 14M10 15h5" stroke="#ddd" fill="none"/></svg>';

// remotes : { 'srv-lnx01': X, … } ; ips : { '192.168.10.30': 'srv-lnx01' }
// extra : { apps, run, runAny } pour ajouter d'autres fenêtres au bureau. remotes[x].mkShell : un autre terminal que Linux (équipement réseau).
export function lxDesk({ S, remotes, user = 'admin', pcName = 'PC-TECH-01', extra = {} }) {
  const byIp = {}; for (const [n, X] of Object.entries(remotes)) byIp[X.net.ip] = n;
  const find = (t) => { const k = String(t || '').toLowerCase().replace(/\.entreprise\.local$/, ''); return remotes[k] ? k : byIp[k] || null; };
  const known = new Set();

  // Un terminal : mode Windows (cmd) ou Linux (après connexion).
  function term({ kind }) {
    let mode = kind === 'putty' ? 'off' : 'win';
    let sh = null, login = null, target = null;
    const con = createCmd({ user: 'tech', onCommand: async (line, io) => {
      if (mode === 'win') return winCmd(line, io);
      if (mode === 'login') { if (!line) { io.print('login as: '); return; } login = line.trim(); io.print(`${login}@${target}'s password: `); io.setPrompt(''); mode = 'pw'; io.secret = true; return; }
      if (mode === 'hostkey') { if (!/^yes$/i.test(line.trim())) { io.print('Host key verification failed.\n'); mode = 'win'; io.setPrompt(winPrompt); return; } known.add(target); io.print(`Warning: Permanently added '${target}' (ED25519) to the list of known hosts.\n${login}@${target}'s password: `); io.setPrompt(''); mode = 'pw'; io.secret = true; return; }
      if (mode === 'pw') {
        io.secret = false;
        const X = remotes[target]; const U = X.users[login];
        if (!line || !U || U.locked || U.shell.includes('nologin')) { S.emit('lx-connect', { via: kind, host: target, user: login, ok: false }); io.print(kind === 'putty' ? 'Access denied\n' : 'Permission denied, please try again.\n'); if (kind === 'putty') { mode = 'off'; msg.textContent = `Access denied : ${target} a refusé le compte « ${login} » (compte inconnu, verrouillé, ou mauvais mot de passe).`; showCfg(); } else { mode = 'win'; io.setPrompt(winPrompt); } return; }
        X.user = login; X.cwd = X.cwdRepris || U.home; X.cwdRepris = null; /* mission reprise : on revient dans le dossier où on était */ sh = X.mkShell ? X.mkShell({ S, X, remotes }) : lxShell({ S, X, remotes }); if (X.subRepris) { sh.sub = X.subRepris; X.subRepris = null; }
        con.el.classList.toggle('ios', !!X.dev); /* Cisco : tableaux larges, on fait glisser au lieu de couper les lignes */
        io.print(X.motd ?? `\nLinux ${X.host} ${X.os.kernel} #1 SMP Debian x86_64\n\nThe programs included with the Debian GNU/Linux system are free software.\nLast login: Tue Dec 22 08:02:11 2026 from 192.168.10.50\n`);
        mode = 'lx'; io.noBlank = true; io.setPrompt(sh.prompt());
        S.st.sh = sh; S.st.X = X;
        S.emit('lx-connect', { via: kind, host: target, user: login, ok: true });
        return;
      }
      if (mode === 'lx') {
        S.emit('cmd', { line, lx: true });
        await sh.run(line, io, {
          edit: (path, text, save) => nanoEditor(con.el, path, text, save, () => con.focus()),
          onExit: () => { S.emit('lx-close', { host: target }); io.noBlank = false; if (kind === 'putty') { mode = 'off'; showCfg(); } else { io.print(`Connection to ${target} closed.\n`); mode = 'win'; io.setPrompt(winPrompt); } },
        });
      }
    } });
    const winPrompt = `C:\\Users\\tech>`;
    con.el.classList.add('lx-win');
    function connect(t, u, io) {
      target = find(t);
      if (!target) { io.print(`ssh: Could not resolve hostname ${t}: Hôte inconnu.\n`); S.emit('lx-connect', { via: kind, host: t, ok: false }); return false; }
      login = u;
      if (!known.has(target)) { io.print(`The authenticity of host '${target} (${remotes[target].net.ip})' can't be established.\nED25519 key fingerprint is SHA256:Hb3ExempleInvente9.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? `); io.setPrompt(''); mode = 'hostkey'; return true; }
      io.print(`${u}@${target}'s password: `); io.setPrompt(''); mode = 'pw'; io.secret = true; return true;
    }
    function winCmd(line, io) {
      if (!line) return;
      S.emit('cmd', { line });
      const m = line.trim().match(/^ssh(?:\.exe)?\s+(?:-p\s*22\s+)?(?:([a-z0-9._-]+)@)?([a-z0-9.-]+)(?:\s+-p\s*22)?$/i);
      if (m) { const u = m[1] || 'tech'; S.emit('lx-ssh-cmd', { host: m[2], user: u }); if (!m[1]) io.print(`(Sans « nom@ », ssh utilise ton nom Windows « tech », qui n’existe pas sur le serveur. Écris : ssh admin@${m[2]})\n`); connect(m[2], u, io); return; }
      if (/^ssh\b/i.test(line)) return io.print('usage: ssh utilisateur@serveur   (exemple : ssh admin@srv-lnx01)\n');
      if (/^cls$/i.test(line)) return io.clear();
      if (/^ping\s+/i.test(line)) { const t = line.split(/\s+/)[1]; const n = find(t); return io.print(n ? `\nEnvoi d’une requête 'Ping'  ${remotes[n].net.ip} avec 32 octets de données :\nRéponse de ${remotes[n].net.ip} : octets=32 temps<1ms TTL=64\nRéponse de ${remotes[n].net.ip} : octets=32 temps<1ms TTL=64\n` : `La requête Ping n’a pas pu trouver l’hôte ${t}.\n`); }
      if (/^hostname$/i.test(line)) return io.print(pcName + '\n');
      io.print(`'${line.split(/\s+/)[0]}' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n(Pour aller sur un serveur Linux : ssh admin@srv-lnx01)\n`);
    }
    // PuTTY : la fenêtre de configuration devant le terminal.
    const hostIn = h('input', { class: 'pt-host', 'aria-label': 'Host Name (or IP address)', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    const portIn = h('input', { class: 'pt-port', 'aria-label': 'Port', value: '22', inputmode: 'numeric' });
    const msg = h('div', { class: 'pt-msg' });
    const saved = h('div', { class: 'pt-saved' });
    const drawSaved = () => saved.replaceChildren(h('div', { class: 'pt-lbl' }, 'Saved Sessions'), ...['Default Settings', ...Object.keys(remotes)].map((n) => h('button', { type: 'button', class: 'pt-sess', onclick: () => { if (n !== 'Default Settings') hostIn.value = n; S.emit('putty-load', { name: n }); } }, n)));
    const open = (e) => {
      e?.preventDefault();
      const t = hostIn.value.trim(); if (!t) { msg.textContent = 'Écris le nom ou l’adresse du serveur dans « Host Name (or IP address) ».'; return; }
      if (portIn.value.trim() !== '22') { msg.textContent = `Network error: Connection refused (le port ${portIn.value} est fermé ; SSH écoute sur le port 22).`; S.emit('lx-connect', { via: 'putty', host: t, ok: false, port: portIn.value }); return; }
      const n = find(t); if (!n) { msg.textContent = `Unable to open connection to ${t}: Host does not exist`; S.emit('lx-connect', { via: 'putty', host: t, ok: false }); return; }
      msg.textContent = ''; cfg.hidden = true; con.el.hidden = false; con.io.clear(); target = n;
      setTitle(`${n} - PuTTY`);
      if (!known.has(n)) { cfg.hidden = true; alertBox(n); return; }
      con.io.print('login as: '); con.io.setPrompt(''); mode = 'login'; setTimeout(() => con.focus(), 30);
    };
    function alertBox(n) {
      const box = h('div', { class: 'pt-alert', role: 'dialog', 'aria-label': 'PuTTY Security Alert' }, h('b', {}, 'PuTTY Security Alert'), h('p', {}, `The host key is not cached for this server: ${n} (port 22). You have no guarantee that the server is the computer you think it is. The server's ed25519 key fingerprint is: SHA256:Hb3ExempleInvente9. If you trust this host, press « Accept ».`),
        h('div', { class: 'pt-row' }, h('button', { type: 'button', class: 'btn primary', onclick: () => { known.add(n); box.remove(); S.emit('putty-accept', { host: n }); con.io.print('login as: '); con.io.setPrompt(''); mode = 'login'; setTimeout(() => con.focus(), 30); } }, 'Accept'), h('button', { type: 'button', class: 'btn', onclick: () => { box.remove(); showCfg(); } }, 'Cancel')));
      con.el.append(box);
    }
    const cfg = h('form', { class: 'pt-cfg', onsubmit: open },
      h('div', { class: 'pt-lbl' }, 'Specify the destination you want to connect to'),
      h('div', { class: 'pt-row' }, h('label', { class: 'pt-f' }, 'Host Name (or IP address)', hostIn), h('label', { class: 'pt-f pt-fp' }, 'Port', portIn)),
      h('div', { class: 'pt-row pt-type' }, 'Connection type : ', h('label', {}, h('input', { type: 'radio', name: 'pt-t', checked: true }), ' SSH'), h('label', {}, h('input', { type: 'radio', name: 'pt-t', disabled: true }), ' Serial'), h('label', {}, h('input', { type: 'radio', name: 'pt-t', disabled: true }), ' Other')),
      saved, msg, h('div', { class: 'pt-row pt-end' }, h('button', { class: 'btn primary pt-open' }, 'Open'), h('button', { type: 'button', class: 'btn', onclick: () => host.closeApp('putty') }, 'Cancel')));
    function setTitle(t) { const s = cfg.closest('.pt-win')?.querySelector(':scope > .win-title span:nth-of-type(1)'); if (s) s.textContent = t; }
    function showCfg() { cfg.hidden = false; con.el.hidden = true; drawSaved(); setTitle('PuTTY Configuration'); }
    let host = null;
    if (kind === 'putty') {
      con.el.hidden = true; drawSaved();
      const wrapEl = h('div', { class: 'win pt-win' }, h('div', { class: 'win-title', html: `${PUTTY_ICON}<span>PuTTY Configuration</span><span class="ctl"><span>&#x2014;</span><span>&#x2715;</span></span>` }), h('div', { class: 'pt-body' }, cfg, con.el));
      con.el.querySelector('.win-title').hidden = false;
      return { el: wrapEl, con, setHost: (hh) => (host = hh), reset: () => { if (mode === 'off') showCfg(); } };
    }
    con.io.clear(); con.io.print('Microsoft Windows [version 10.0.19045.5247]\n(c) Microsoft Corporation. Tous droits réservés.\n\n'); con.io.setPrompt(winPrompt);
    return { el: con.el, con, setHost: (hh) => (host = hh) };
  }

  const putty = term({ kind: 'putty' });
  const cmd = term({ kind: 'cmd' });
  const apps = [
    { id: 'putty', title: 'PuTTY', short: 'PuTTY', icon: PUTTY_ICON, el: putty.el, tile: true, menu: 'PuTTY (64-bit)', search: ['putty', 'ssh'] },
    { id: 'cmd', title: 'Invite de commandes', short: 'Invite de commandes', icon: CMD_ICON, el: cmd.el, menu: 'Système Windows', search: ['cmd', 'invite de commandes'] },
    ...(extra.apps || []),
  ];
  const d = shell({ S, apps, run: { cmd: 'cmd', 'cmd.exe': 'cmd', putty: 'putty', 'putty.exe': 'putty', ...(extra.run || {}) }, start: null, runAny: (t) => { if (extra.runAny?.(t)) return true; const m = t.match(/^ssh\s+(.+)$/i); if (!m) return false; d.show('cmd', 'run'); setTimeout(() => cmd.con.io && cmd.con.setInput(t), 0); return true; } });
  putty.setHost(d); cmd.setHost(d);
  S.setInput = (t) => { const a = putty.el.querySelector('.cmd-body')?.offsetParent ? putty : cmd; if (a === cmd) d.show('cmd', 'hint'); a.con.setInput(t); };
  return { el: d.el, desk: d, putty, cmd };
}
