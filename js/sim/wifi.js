// Simulateur du Wi-Fi d'un PC Windows : le panneau « Paramètres › Réseau et Internet › Wi-Fi »
// et les commandes « netsh wlan … ».
/*
wifi = {
  nets: [{ ssid, bssid, ap, signal, band: '5 GHz'|'2,4 GHz', channel, pass, auth }], // une ligne = une borne qui diffuse ce Wi-Fi
  profiles: { ssid: pass },   // réseaux connus du PC
  cur: bssid | null,          // borne à laquelle le PC est connecté
}
*/
import { h } from '../ui.js';
import { winFrame } from './win.js';

const bars = (s) => (s >= 75 ? '▂▄▆█' : s >= 50 ? '▂▄▆' : s >= 25 ? '▂▄' : '▂');
// Deux bornes en 2,4 GHz sur des canaux trop proches (moins de 5 d'écart) se gênent.
export function overlap(w, n) {
  return n.band === '2,4 GHz' && w.nets.some((o) => o.bssid !== n.bssid && o.band === n.band && o.ap !== n.ap && Math.abs(o.channel - n.channel) > 0 && Math.abs(o.channel - n.channel) < 5);
}
const speed = (w, n) => Math.round((n.band === '5 GHz' ? 866 : 144) * Math.max(0.1, n.signal / 100) / (overlap(w, n) ? 3 : 1));

export function createWifi({ S, world }) {
  const w = world.wifi;
  w.profiles ||= {};
  const cur = () => w.nets.find((n) => n.bssid === w.cur) || null;
  const best = (ssid) => w.nets.filter((n) => n.ssid.toLowerCase() === ssid.toLowerCase()).sort((a, b) => b.signal - a.signal)[0];
  const ssids = () => [...new Set(w.nets.map((n) => n.ssid))].map(best).sort((a, b) => b.signal - a.signal);

  function connect(ssid, pass, via) {
    const n = best(ssid);
    if (!n) { S.emit('wifi-connect', { ssid, ok: false, reason: 'unknown', via }); return { ok: false, msg: `Aucun réseau « ${ssid} » à portée.` }; }
    const key = pass ?? w.profiles[n.ssid];
    if (key == null) { S.emit('wifi-connect', { ssid: n.ssid, ok: false, reason: 'noprofile', via }); return { ok: false, msg: `Aucun profil « ${n.ssid} » sur ce PC : il faut d’abord s’y connecter avec la clé.` }; }
    if (key !== n.pass) {
      S.emit('wifi-connect', { ssid: n.ssid, ok: false, reason: pass == null ? 'oldkey' : 'badkey', via });
      return { ok: false, msg: pass == null ? 'Impossible de se connecter à ce réseau.' : 'La clé de sécurité réseau est incorrecte. Réessayez.' };
    }
    w.profiles[n.ssid] = key; w.cur = n.bssid; draw();
    S.emit('wifi-connect', { ssid: n.ssid, ok: true, bssid: n.bssid, ap: n.ap, signal: n.signal, via });
    return { ok: true, msg: `Connecté à ${n.ssid}.` };
  }
  function forget(ssid) {
    const k = Object.keys(w.profiles).find((x) => x.toLowerCase() === ssid.toLowerCase());
    if (!k) return false;
    delete w.profiles[k];
    if (cur()?.ssid === k) w.cur = null;
    draw(); S.emit('wifi-forget', { ssid: k });
    return true;
  }
  function disconnect(via) { const was = cur(); w.cur = null; draw(); S.emit('wifi-disconnect', { ssid: was?.ssid, via }); }

  // ---------- netsh wlan ----------
  async function netsh(line, io) {
    const low = line.toLowerCase().replace(/\s+/g, ' ').trim();
    const nameArg = (line.match(/name\s*=\s*"([^"]+)"/i) || line.match(/name\s*=\s*(\S+)/i) || [])[1];
    await io.wait(300);
    if (/^netsh wlan show (interfaces|interface)$/.test(low)) {
      const n = cur();
      io.print(`\nIl existe 1 interface sur le système :\n\n    Nom                    : Wi-Fi\n    Description            : Intel(R) Wi-Fi 6 AX201 160MHz\n    État                   : ${n ? 'connecté' : 'déconnecté'}\n` + (n ? `    SSID                   : ${n.ssid}\n    BSSID                  : ${n.bssid}\n    Type de réseau         : Infrastructure\n    Type de radio          : 802.11${n.band === '5 GHz' ? 'ax' : 'n'}\n    Authentification       : ${n.auth || 'WPA2 - Personnel'}\n    Chiffrement            : CCMP\n    Bande                  : ${n.band}\n    Canal                  : ${n.channel}\n    Réception (Mbits/s)    : ${speed(w, n)}\n    Transmission (Mbits/s) : ${speed(w, n)}\n    Signal                 : ${n.signal}%\n    Profil                 : ${n.ssid}\n` : ''));
      S.emit('wifi-iface', { ssid: n?.ssid, bssid: n?.bssid, signal: n?.signal, band: n?.band, channel: n?.channel, speed: n ? speed(w, n) : 0 });
      return;
    }
    if (/^netsh wlan show profiles?$/.test(low)) {
      const p = Object.keys(w.profiles);
      io.print(`\nProfils sur l’interface Wi-Fi :\n\nProfils utilisateurs\n--------------------\n${p.length ? p.map((x) => `    Profil Tous les utilisateurs : ${x}`).join('\n') : '    <Aucun>'}\n`);
      S.emit('wifi-profiles', { list: p });
      return;
    }
    if (/^netsh wlan show profiles? name/.test(low)) {
      const k = Object.keys(w.profiles).find((x) => x.toLowerCase() === (nameArg || '').toLowerCase());
      if (!k) return io.print(`\nLe profil « ${nameArg} » est introuvable sur le système.\n`);
      const clear = /key\s*=\s*clear/.test(low);
      io.print(`\nProfil ${k} sur l’interface Wi-Fi :\n=======================================\n    Nom                    : ${k}\n    Authentification       : WPA2 - Personnel\n    Clé de sécurité        : Présent\n${clear ? `    Contenu de la clé      : ${w.profiles[k]}\n` : ''}`);
      S.emit('wifi-profile', { ssid: k, clear });
      return;
    }
    if (/^netsh wlan show networks/.test(low)) {
      const bss = /mode\s*=\s*bssid/.test(low);
      io.print(`\nNom de l’interface : Wi-Fi\n${ssids().length} réseaux actuellement visibles.\n\n` + ssids().map((b, i) => {
        const all = w.nets.filter((n) => n.ssid === b.ssid);
        return `SSID ${i + 1} : ${b.ssid}\n    Type de réseau          : Infrastructure\n    Authentification        : ${b.auth || 'WPA2 - Personnel'}\n` + (bss ? all.map((n, j) => `    BSSID ${j + 1}                 : ${n.bssid}\n         Signal             : ${n.signal}%\n         Bande              : ${n.band}\n         Canal              : ${n.channel}\n`).join('') : '');
      }).join('\n') + '\n');
      S.emit('wifi-networks', { bssid: bss });
      return;
    }
    if (/^netsh wlan delete profile/.test(low)) {
      if (!nameArg) return io.print('\nIndique le nom : netsh wlan delete profile name="NomDuWiFi"\n');
      io.print(forget(nameArg) ? `\nLe profil « ${nameArg} » est supprimé de l’interface « Wi-Fi ».\n` : `\nLe profil « ${nameArg} » est introuvable sur le système.\n`);
      return;
    }
    if (/^netsh wlan connect/.test(low)) {
      if (!nameArg) return io.print('\nIndique le nom : netsh wlan connect name="NomDuWiFi"\n');
      const r = connect(nameArg, undefined, 'netsh');
      io.print(r.ok ? '\nLa demande de connexion a été effectuée.\n' : `\n${r.msg}\n`);
      return;
    }
    if (/^netsh wlan disconnect$/.test(low)) { disconnect('netsh'); io.print('\nLa demande de déconnexion a été effectuée sur l’interface « Wi-Fi ».\n'); return; }
    io.print('\nCe simulateur connaît :\n  netsh wlan show interfaces\n  netsh wlan show profiles\n  netsh wlan show networks mode=bssid\n  netsh wlan connect name="…"\n  netsh wlan disconnect\n  netsh wlan delete profile name="…"\n');
  }

  // ---------- Paramètres › Wi-Fi ----------
  const body = h('div', { class: 'wf' });
  let view = 'main', openSsid = null, msg = '';
  function draw() {
    const n = cur();
    const row = (b) => {
      const isCur = n && n.ssid === b.ssid, open = openSsid === b.ssid;
      const pass = h('input', { class: 'wf-pass', type: 'password', placeholder: 'Clé de sécurité réseau', autocomplete: 'off' });
      return h('div', { class: 'wf-net' + (isCur ? ' cur' : '') },
        h('button', { class: 'wf-head', onclick: () => { openSsid = open ? null : b.ssid; msg = ''; draw(); } }, h('span', { class: 'wf-bars' }, bars(b.signal)), h('span', {}, h('b', {}, b.ssid), h('small', {}, isCur ? 'Connecté, sécurisé' : 'Sécurisé')), h('span', {}, '🔒')),
        open ? h('div', { class: 'wf-act' },
          isCur ? h('button', { class: 'wbtn', onclick: () => disconnect('ui') }, 'Déconnecter')
            : w.profiles[b.ssid] != null ? h('button', { class: 'wbtn primary', onclick: () => { const r = connect(b.ssid, undefined, 'ui'); msg = r.msg; draw(); } }, 'Se connecter')
              : h('form', { onsubmit: (e) => { e.preventDefault(); const r = connect(b.ssid, pass.value, 'ui'); msg = r.msg; draw(); } }, pass, h('button', { class: 'wbtn primary' }, 'Suivant')),
          msg ? h('p', { class: 'wf-msg' }, msg) : null) : null);
    };
    if (view === 'known') {
      body.replaceChildren(h('div', { class: 'wf-bar' }, h('button', { class: 'wbtn', onclick: () => { view = 'main'; draw(); } }, '← Wi-Fi'), h('b', {}, 'Gérer les réseaux connus')),
        ...(Object.keys(w.profiles).length ? Object.keys(w.profiles).map((s) => h('div', { class: 'wf-known' }, h('span', {}, s), h('button', { class: 'wbtn', onclick: () => forget(s) }, 'Oublier'))) : [h('p', { class: 'wf-msg' }, 'Aucun réseau connu.')]));
      return;
    }
    if (view === 'props') {
      S.emit('wifi-props', { ssid: n?.ssid });
      body.replaceChildren(h('div', { class: 'wf-bar' }, h('button', { class: 'wbtn', onclick: () => { view = 'main'; draw(); } }, '← Wi-Fi'), h('b', {}, `Propriétés de ${n ? n.ssid : '—'}`)),
        n ? h('dl', { class: 'wf-dl' }, ...[['SSID', n.ssid], ['Protocole', n.band === '5 GHz' ? 'Wi-Fi 6 (802.11ax)' : 'Wi-Fi 4 (802.11n)'], ['Type de sécurité', n.auth || 'WPA2-Personnel'], ['Bande réseau', n.band], ['Canal réseau', String(n.channel)], ['Vitesse de liaison', `${speed(w, n)} Mbit/s`], ['Signal', `${n.signal} %`]].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))
          : h('p', { class: 'wf-msg' }, 'Pas connecté.'));
      return;
    }
    body.replaceChildren(
      h('div', { class: 'wf-bar' }, h('b', {}, 'Réseau et Internet › Wi-Fi'), h('span', { class: 'wf-on' }, 'Activé')),
      h('button', { class: 'wf-link', onclick: () => { view = 'props'; draw(); } }, n ? `Propriétés de ${n.ssid}` : 'Propriétés du matériel'),
      h('button', { class: 'wf-link', onclick: () => { view = 'known'; draw(); S.emit('wifi-known'); } }, 'Gérer les réseaux connus'),
      h('p', { class: 'wf-sub' }, 'Afficher les réseaux disponibles'),
      ...ssids().map(row));
  }
  draw();
  const el = winFrame({ title: 'Paramètres', icon: '', body });
  return { el, netsh, connect, forget, draw, reset: () => { view = 'main'; openSsid = null; msg = ''; draw(); } };
}
