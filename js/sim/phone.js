// L'île Téléphonie : le serveur téléphonique (Wazo), le téléphone de bureau Yealink (écran, touches, arrière),
// sa page web, le portail web de Wazo, et un portable pour appeler l'entreprise depuis l'extérieur.
import { h, wait } from '../ui.js';

const put = (el, ...xs) => el.replaceChildren(...xs.flat(Infinity).filter((x) => x != null && x !== false));
const input = (value = '', o = {}) => h('input', { class: 'win-in', value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...o });
const sel = (opts, val, o = {}) => h('select', { class: 'win-in', ...o }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
export const num = (t) => String(t || '').replace(/[\s.\-]/g, '');
const fullName = (u) => `${u.first} ${u.last}`;

// ===================================================================================
// 1. Le serveur téléphonique (le « standard » : IPBX). Il sait qui est joignable et fait passer les appels.
//    o = { host, ip, users: [{ id, first, last, service, ext, line: { user, secret, device } | null, vm, online }],
//          devices: [{ mac, model }], groups: [{ name, ext, strategy, ring, members: [id], fallback: '' | 'vm:id' }],
//          incalls: [{ did, dest: 'group:ext' | 'user:id' }], dids: ['01…'], trunk: { name, host, user, secret }, opSecret,
//          phones: [phone] (les vrais téléphones de la mission) }
// ===================================================================================
export function makePbx(o) {
  const pbx = { ...o, phones: o.phones || [], groups: o.groups || [], incalls: o.incalls || [], dids: o.dids || [], devices: o.devices || [] };
  pbx.trunkOk = () => pbx.trunk.secret === pbx.opSecret && pbx.trunk.user === pbx.trunk.opUser;
  const srvOk = (s) => { const t = String(s || '').trim().toLowerCase(); return t === pbx.host.toLowerCase() || t === pbx.ip; };
  // L'utilisateur dont la ligne est enregistrée par ce téléphone (ou null).
  pbx.regOf = (p) => {
    if (!p || !p.netOk()) return null;
    if (p.provisioned) return pbx.users.find((u) => u.line && u.line.device === p.mac) || null;
    const a = p.account;
    if (!a.on || !srvOk(a.server) || String(a.port || '5060') !== '5060') return null;
    return pbx.users.find((u) => u.line && u.line.user === a.user.trim() && u.line.secret === a.pass && (!a.auth || a.auth.trim() === u.line.user)) || null;
  };
  pbx.lineUp = (u) => !!u && (u.online || pbx.phones.some((p) => pbx.regOf(p) === u));
  pbx.userByExt = (x) => pbx.users.find((u) => String(u.ext) === num(x));
  pbx.groupByExt = (x) => pbx.groups.find((g) => String(g.ext) === num(x));
  // Appel depuis un téléphone de bureau.
  pbx.call = (p, raw) => {
    const n = num(raw);
    if (!p.netOk()) return { ok: false, kind: 'none', text: 'Réseau indisponible' };
    const me = pbx.regOf(p);
    if (!me) return { ok: false, kind: 'none', text: 'Pas de service : le téléphone n’est pas enregistré' };
    if (!n) return { ok: false, kind: 'none', text: 'Compose un numéro' };
    if (String(me.ext) === n) return { ok: false, kind: 'self', text: 'C’est ton propre numéro !' };
    const u = pbx.userByExt(n);
    if (u) return pbx.lineUp(u) ? { ok: true, kind: 'internal', who: u, text: `Connecté avec ${fullName(u)} (${u.ext})` } : u.vm ? { ok: true, kind: 'internal', who: u, text: `Pas de réponse › messagerie de ${fullName(u)}` } : { ok: false, kind: 'internal', who: u, text: `${fullName(u)} ne répond pas (son téléphone n’est pas connecté)` };
    const g = pbx.groupByExt(n);
    if (g) { const on = g.members.map((id) => pbx.users.find((x) => x.id === id)).filter((x) => pbx.lineUp(x)); return on.length ? { ok: true, kind: 'group', text: `Groupe ${g.name} : ça sonne chez ${on.map((x) => x.first).join(', ')}` } : { ok: false, kind: 'group', text: `Groupe ${g.name} : personne n’est connecté` }; }
    if (/^0\d{9}$/.test(n)) return pbx.trunkOk() ? { ok: true, kind: 'external', text: `Connecté avec ${raw.trim()} (extérieur)` } : { ok: false, kind: 'external', reason: 'trunk', text: 'Appel impossible : la ligne vers l’extérieur ne répond pas' };
    return { ok: false, kind: 'unknown', text: `Numéro ${n} inconnu` };
  };
  // Appel qui arrive de l'extérieur sur un numéro de l'entreprise (SDA). answer = quelqu'un décroche ?
  pbx.incoming = (raw, answer) => {
    const n = num(raw), steps = [];
    if (!pbx.dids.map(num).includes(n)) return { ok: false, steps: [['📵', 'Ce numéro n’est pas attribué.']] };
    if (!pbx.trunkOk()) return { ok: false, steps: [['📵', 'Ça ne sonne pas : la ligne de l’opérateur est hors service.']] };
    const ic = pbx.incalls.find((x) => num(x.did) === n);
    steps.push(['☁️', 'L’opérateur fait passer l’appel au serveur Wazo.']);
    if (!ic) return { ok: false, steps: [...steps, ['🤷', 'Wazo ne sait pas où envoyer cet appel (aucun « appel entrant » pour ce numéro). L’appelant entend un message d’erreur.']] };
    const [type, id] = ic.dest.split(':');
    if (type === 'user') {
      const u = pbx.users.find((x) => x.id === id);
      steps.push(['☎️', `Ça sonne chez ${u ? fullName(u) : '?'}.`]);
      if (answer && pbx.lineUp(u)) return { ok: true, dest: ic.dest, reached: 'user', steps: [...steps, ['✅', `${u.first} décroche.`]] };
      return { ok: true, dest: ic.dest, reached: u?.vm ? 'vm' : 'none', vmOf: u?.vm ? u.id : null, steps: [...steps, u?.vm ? ['📼', `Personne ne décroche › messagerie de ${fullName(u)}.`] : ['📵', 'Personne ne décroche. L’appel s’arrête.']] };
    }
    const g = pbx.groups.find((x) => String(x.ext) === id);
    if (!g) return { ok: false, steps: [...steps, ['🤷', 'La destination n’existe plus.']] };
    const on = g.members.map((mid) => pbx.users.find((x) => x.id === mid)).filter((x) => pbx.lineUp(x));
    steps.push(['🔔', on.length ? `Groupe « ${g.name} » (${g.strategy}) : ça sonne chez ${on.map((x) => x.first).join(', ')}.` : `Groupe « ${g.name} » : aucun membre connecté.`]);
    if (answer && on.length) return { ok: true, dest: ic.dest, reached: 'group', group: g, steps: [...steps, ['✅', `${on[0].first} décroche.`]] };
    steps.push(['⏳', `${g.ring} secondes… personne ne décroche.`]);
    const [ft, fid] = (g.fallback || '').split(':');
    const fu = ft === 'vm' ? pbx.users.find((x) => x.id === fid) : null;
    if (fu && fu.vm) return { ok: true, dest: ic.dest, reached: 'vm', group: g, vmOf: fu.id, steps: [...steps, ['📼', `Messagerie de ${fullName(fu)} : « Bonjour, vous êtes bien à l’accueil… laissez un message. »`]] };
    return { ok: true, dest: ic.dest, reached: 'none', group: g, steps: [...steps, ['📵', 'Rien n’est prévu si personne ne décroche : l’appel s’arrête. Le client raccroche, mécontent.']] };
  };
  return pbx;
}

// ===================================================================================
// 2. Le téléphone de bureau Yealink : écran, touches, et l'arrière (prises Internet / PC, étiquette).
//    phone = { model, mac, sn, ip, mask, gw, cable: 'internet' | 'pc', provisioned, account: { on, label, display, user, auth, pass, server, port } }
//    Évènements : ph-see { key } (ip, mac, reg…), ph-menu, ph-back { side }, ph-cable { port }, ph-call { num, res }
// ===================================================================================
export function yealink({ S, phone, pbx }) {
  phone.netOk = () => phone.cable === 'internet' && !phone.booting;
  phone.ip = phone.ip || '';
  let mode = 'idle', idx = 0, scroll = 0, digits = '', result = null, side = 'front', holding = false;
  const MENU = ['État', 'Fonctions', 'Historique', 'Annuaire', 'Paramètres'];
  const me = () => pbx.regOf(phone);
  const status = () => (!phone.netOk() ? 'Réseau indisponible' : me() ? 'Enregistré' : 'Échec d’enregistrement');
  const lcd = h('div', { class: 'yl-lcd' });
  const soft = h('div', { class: 'yl-soft' });
  const back = h('div', { class: 'yl-back' });
  const front = h('div', { class: 'yl-front' });
  const sideBtn = h('button', { class: 'yl-flip', type: 'button', onclick: () => { side = side === 'front' ? 'back' : 'front'; S.emit('ph-back', { side }); if (side === 'back') S.emit('ph-see', { key: 'mac' }); draw(); } });
  function lines() {
    const u = me();
    return [['ip', `IPv4 : ${phone.netOk() ? phone.ip : '—'}`], ['mac', `MAC : ${phone.mac}`], ['reg', `Compte 1 : ${status()}`], ['fw', 'Firmware : 96.86.0.70'], ['line', `Ligne : ${u ? `${u.ext} ${fullName(u)}` : '—'}`]];
  }
  function softKeys(keys) { put(soft, keys.map(([t, fn]) => h('button', { type: 'button', onclick: () => { fn(); draw(); } }, t))); }
  function drawLcd() {
    const u = me();
    const top = h('div', { class: 'yl-top' }, h('span', { class: 'yl-acc ' + (u ? 'on' : 'off') }, u ? `☎ ${u.ext}` : '☎ —'), h('span', {}, new Date().toTimeString().slice(0, 5)));
    if (phone.booting) return [put(lcd, h('div', { class: 'yl-mid' }, 'Démarrage…', h('small', {}, 'Recherche du réseau'))), softKeys([])];
    if (mode === 'menu') { put(lcd, top, h('div', { class: 'yl-list' }, MENU.map((m, i) => h('div', { class: i === idx ? 'on' : '' }, m)))); return softKeys([['Retour', () => { mode = 'idle'; }], ['OK', ok]]); }
    if (mode === 'status') {
      const ls = lines(), shown = ls.slice(scroll, scroll + 4);
      setTimeout(() => { for (const [k] of shown) S.emit('ph-see', { key: k }); });
      put(lcd, top, h('div', { class: 'yl-list st' }, h('div', { class: 'hd' }, `État ${scroll + 1}/${ls.length - 3}`), shown.map(([, t]) => h('div', {}, t))));
      return softKeys([['Retour', () => { mode = 'menu'; }]]);
    }
    if (mode === 'dial') { put(lcd, top, h('div', { class: 'yl-mid' }, h('small', {}, 'Composer'), h('b', {}, digits || '_'))); return softKeys([['Envoyer', send], ['Effacer', () => { digits = digits.slice(0, -1); }], ['Annuler', () => { mode = 'idle'; digits = ''; }]]); }
    if (mode === 'calling') { put(lcd, top, h('div', { class: 'yl-mid' }, h('small', {}, 'Appel en cours…'), h('b', {}, digits))); return softKeys([]); }
    if (mode === 'result') { put(lcd, top, h('div', { class: 'yl-mid ' + (result.ok ? 'ok' : 'bad') }, h('b', {}, result.ok ? '✔' : '✕'), h('span', {}, result.text))); return softKeys([['Raccrocher', () => { mode = 'idle'; digits = ''; }]]); }
    const warn = !phone.netOk() ? '⚠ Réseau indisponible' : !u ? '⚠ Pas de service' : null;
    put(lcd, top, h('div', { class: 'yl-mid' }, warn ? h('b', { class: 'warn' }, warn) : [h('b', {}, u.ext), h('span', {}, fullName(u))]));
    softKeys([['Menu', () => { mode = 'menu'; idx = 0; S.emit('ph-menu'); }], ['Historique', () => S.coach('L’historique des appels : rien d’utile ici.')], ['Annuaire', () => S.coach('L’annuaire : rien d’utile ici.')], ['DND', () => S.coach('DND = « Ne pas déranger ». Ne l’active pas : le téléphone ne sonnerait plus !')]]);
  }
  function ok() {
    if (mode === 'menu') { if (idx === 0) { mode = 'status'; scroll = 0; } else S.coach(`« ${MENU[idx]} » ne sert pas pour cette mission. L’état du téléphone est dans « État ».`); }
  }
  async function send() {
    if (!digits) return;
    mode = 'calling'; draw();
    await wait(900);
    result = pbx.call(phone, digits);
    mode = 'result'; draw();
    S.emit('ph-call', { num: num(digits), res: result });
  }
  function key(k) {
    if (phone.booting) return;
    if (mode !== 'dial' && mode !== 'calling') { mode = 'dial'; digits = ''; }
    if (mode === 'dial') digits += k;
  }
  function nav(d) {
    if (mode === 'menu') idx = (idx + d + MENU.length) % MENU.length;
    else if (mode === 'status') scroll = Math.max(0, Math.min(lines().length - 4, scroll + d));
  }
  const pad = h('div', { class: 'yl-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => h('button', { type: 'button', onclick: () => { key(k); draw(); } }, k)));
  const navc = h('div', { class: 'yl-nav' },
    h('button', { type: 'button', class: 'u', onclick: () => { nav(-1); draw(); } }, '▲'),
    h('button', { type: 'button', class: 'd', onclick: () => { nav(1); draw(); } }, '▼'),
    h('button', { type: 'button', class: 'ok', onclick: () => { if (mode === 'dial') send(); else ok(); draw(); } }, 'OK'),
    h('button', { type: 'button', class: 'x', onclick: () => { mode = mode === 'status' ? 'menu' : 'idle'; digits = ''; draw(); } }, '✕'));
  front.append(h('div', { class: 'yl-brand' }, h('b', {}, 'Yealink'), h('span', {}, phone.model)), lcd, soft, h('div', { class: 'yl-keys' }, navc, pad),
    h('div', { class: 'yl-send' }, h('button', { type: 'button', onclick: () => { if (mode === 'dial') send(); else { mode = 'dial'; digits = ''; draw(); } } }, '📞 Décrocher / Envoyer'), h('button', { type: 'button', onclick: () => { mode = 'idle'; digits = ''; draw(); } }, 'Raccrocher')));
  function drawBack() {
    const port = (id, label, sub) => h('button', { type: 'button', class: 'yl-port' + (phone.cable === id ? ' plugged' : '') + (holding ? ' free' : ''), onclick: () => plug(id) },
      h('span', { class: 'hole' }), h('b', {}, label), h('small', {}, sub), phone.cable === id ? h('span', { class: 'plug' }, '🔌 câble du mur') : null);
    put(back, h('p', { class: 'yl-tip' }, holding ? 'Touche la prise où brancher le câble du mur.' : 'Pour déplacer le câble : touche la prise où il est branché.'),
      h('div', { class: 'yl-ports' }, h('div', { class: 'yl-port pow' }, h('span', { class: 'hole round' }), h('b', {}, 'DC 5V'), h('small', {}, 'alimentation (inutile : PoE)')), port('internet', 'Internet', '⇄ vers le réseau (switch)'), port('pc', 'PC', '→ vers l’ordinateur')),
      h('div', { class: 'yl-label' }, h('b', {}, `Yealink ${phone.model}`), h('div', {}, `MAC : ${phone.mac}`), h('div', {}, `S/N : ${phone.sn}`), h('div', {}, 'Accès web par défaut : admin / admin')));
  }
  async function plug(id) {
    if (!holding) {
      if (phone.cable !== id) return S.coach('Il n’y a pas de câble dans cette prise. Touche d’abord la prise où le câble est branché.');
      holding = true; phone.cable = null; drawBack(); S.emit('ph-unplug'); return;
    }
    holding = false; phone.cable = id; drawBack();
    S.emit('ph-cable', { port: id });
    if (id === 'internet') { phone.booting = true; draw(); await wait(1600); phone.booting = false; draw(); S.emit('ph-boot', { reg: !!me() }); }
    else draw();
  }
  function draw() {
    sideBtn.textContent = side === 'front' ? '🔄 Voir l’arrière du téléphone' : '🔄 Voir l’avant du téléphone';
    front.hidden = side !== 'front'; back.hidden = side !== 'back';
    if (side === 'back') drawBack(); else drawLcd();
  }
  draw();
  const el = h('div', { class: 'yl' }, front, back, sideBtn, h('p', { class: 'pp-tip' }, 'C’est le vrai téléphone : touche ses boutons. « Menu » (sous l’écran), ▲ ▼ pour choisir, OK pour ouvrir. Pour appeler : tape le numéro, puis « Envoyer ».'));
  return { el, refresh: draw };
}

// ===================================================================================
// 3. La page web du téléphone (dans Edge). onSave(acc) → texte d'erreur ou null.
//    Évènements : yw-login { ok }, yw-tab { tab }, yw-save { acc, ok, err }
// ===================================================================================
export function yealinkWeb({ S, phone, pbx, onSave = () => null }) {
  const el = h('div', { class: 'ews yw' });
  let tab = 'status', logged = false;
  const head = () => h('div', { class: 'ews-head yw-head' }, h('span', { class: 'ews-logo' }, 'Yealink'), h('span', {}, h('b', {}, phone.model), h('br'), h('small', {}, phone.ip)));
  const nav = () => h('div', { class: 'ews-nav' }, [['status', 'État'], ['account', 'Compte'], ['network', 'Réseau'], ['features', 'Fonctions']].map(([k, t]) => h('button', { class: k === tab ? 'on' : '', type: 'button', onclick: () => { tab = k; S.emit('yw-tab', { tab: k }); draw(); } }, t)),
    h('span', { class: 'grow' }), h('button', { type: 'button', onclick: () => { logged = false; draw(); } }, 'Déconnexion'));
  function login() {
    const us = input('', { 'aria-label': 'Nom d’utilisateur' }), pw = input('', { type: 'password', 'aria-label': 'Mot de passe' });
    const msg = h('p', { class: 'ews-err' });
    return h('form', { class: 'ews-login', onsubmit: (e) => {
      e.preventDefault();
      const ok = us.value.trim() === 'admin' && pw.value === (phone.adminPass || 'admin');
      S.emit('yw-login', { ok });
      if (ok) { logged = true; draw(); } else { msg.textContent = 'Nom d’utilisateur ou mot de passe incorrect.'; pw.value = ''; }
    } }, h('h3', {}, 'Yealink · Connexion'), h('label', { class: 'ad-f' }, h('span', {}, 'Nom d’utilisateur :'), us), h('label', { class: 'ad-f' }, h('span', {}, 'Mot de passe :'), pw), msg, h('button', { class: 'ews-btn', type: 'submit' }, 'Se connecter'));
  }
  function account() {
    const a = phone.account;
    const f = { on: sel([['1', 'Activé'], ['0', 'Désactivé']], a.on ? '1' : '0'), label: input(a.label), display: input(a.display), user: input(a.user), auth: input(a.auth), pass: input(a.pass, { type: 'password' }), server: input(a.server), port: input(a.port || '5060') };
    const msg = h('p', { class: 'ews-err' });
    async function save() {
      const acc = { on: f.on.value === '1', label: f.label.value.trim(), display: f.display.value.trim(), user: f.user.value.trim(), auth: f.auth.value.trim(), pass: f.pass.value, server: f.server.value.trim(), port: f.port.value.trim() || '5060' };
      const err = onSave(acc);
      if (err) { msg.textContent = err; S.emit('yw-save', { acc, ok: false, err }); return; }
      Object.assign(phone.account, acc);
      put(el, head(), h('div', { class: 'ews-wait' }, '⏳ Enregistrement… le téléphone contacte le serveur.'));
      await wait(1100);
      draw();
      S.emit('yw-save', { acc, ok: true, reg: !!pbx.regOf(phone) });
    }
    return h('div', { class: 'ews-sec' }, h('h3', {}, 'Compte › Enregistrement › Compte 1'),
      h('div', { class: 'ews-fields yw-fields' }, [['Compte activé', f.on], ['Libellé', f.label], ['Nom affiché', f.display], ['Nom d’enregistrement', f.user], ['Nom d’utilisateur (authentification)', f.auth], ['Mot de passe', f.pass], ['Serveur SIP 1', f.server], ['Port', f.port]].map(([t, x]) => h('label', { class: 'ad-f' }, h('span', {}, t + ' :'), x))),
      h('p', { class: 'small' }, `État : ${pbx.regOf(phone) ? '✔ Enregistré' : '✕ Non enregistré'}`), msg,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: save }, 'Confirmer'), h('button', { class: 'ews-btn sec', type: 'button', onclick: () => draw() }, 'Annuler')));
  }
  function draw() {
    if (!logged) return put(el, head(), login());
    const u = pbx.regOf(phone);
    const body = tab === 'status'
      ? h('div', { class: 'ews-sec' }, h('h3', {}, 'État'), h('div', { class: 'ews-kv' }, ...[['Modèle', phone.model], ['Adresse MAC', phone.mac], ['Adresse IP', phone.ip], ['Firmware', '96.86.0.70'], ['Compte 1', u ? `✔ ${u.ext}@${phone.account.server} : enregistré` : '✕ non enregistré']].flatMap(([k, x]) => [h('span', {}, k), h('span', {}, x)])))
      : tab === 'account' ? account()
        : tab === 'network' ? h('div', { class: 'ews-sec' }, h('h3', {}, 'Réseau'), h('div', { class: 'ews-kv' }, ...[['Type', 'DHCP'], ['Adresse IP', phone.ip], ['Masque', phone.mask], ['Passerelle', phone.gw]].flatMap(([k, x]) => [h('span', {}, k), h('span', {}, x)])), h('p', {}, 'Rien à changer ici : le réseau du téléphone marche.'))
          : h('div', { class: 'ews-sec' }, h('h3', {}, 'Fonctions'), h('p', {}, 'Rien à régler ici pour cette mission.'));
    put(el, head(), nav(), body);
  }
  draw();
  return { el, reopen() { logged = false; tab = 'status'; draw(); }, refresh: draw };
}

// ===================================================================================
// 4. Le portail web de Wazo (dans Edge). validate = { user(u), group(g), incall(i) } → texte d'erreur ou null.
//    Évènements : wz-page { page }, wz-user-open { user }, wz-user-created { user }, wz-user-bad { err },
//    wz-line-see { user }, wz-device-linked { user, mac }, wz-vm-saved { user }, wz-group-saved { group }, wz-group-bad,
//    wz-incall-saved { incall }, wz-trunk-saved { ok }
// ===================================================================================
const WZ_NAV = [['home', '🏠', 'Tableau de bord'], ['users', '👤', 'Utilisateurs'], ['devices', '☎️', 'Appareils'], ['groups', '👥', 'Groupes d’appel'], ['incalls', '📲', 'Appels entrants'], ['trunks', '☁️', 'Lignes opérateur (trunks)']];
const STRATS = ['Sonner tous en même temps', 'Chacun son tour (linéaire)', 'Au hasard'];
const genSecret = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
const genUser = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.floor(Math.random() * 23)]).join('');

export function wazoPortal({ S, pbx, validate = {}, services = [] }) {
  const el = h('div', { class: 'wz' });
  const main = h('div', { class: 'wz-page' });
  const navEl = h('div', { class: 'wz-nav' });
  let page = 'home', cur = null, utab = 'general', form = null;
  const uById = (id) => pbx.users.find((u) => u.id === id);
  const lineState = (u) => (!u.line ? h('span', { class: 'wz-mut' }, 'pas de ligne') : pbx.lineUp(u) ? h('span', { class: 'wz-ok' }, '● Connecté') : h('span', { class: 'wz-bad' }, '● Non connecté'));
  const row = (cls, cells, onclick) => h(onclick ? 'button' : 'div', { class: 'wz-row ' + cls, type: onclick ? 'button' : null, onclick }, cells.map((c) => h('span', {}, c)));
  const go = (p, extra) => { page = p; form = null; if (p !== 'user') cur = null; Object.assign({}, extra); S.emit('wz-page', { page: p }); draw(); };
  const err = () => h('p', { class: 'wz-err' });
  const field = (t, x, sub) => h('label', { class: 'wz-f' }, h('span', {}, t), x, sub ? h('small', {}, sub) : null);

  function home() {
    return [h('h2', {}, 'Tableau de bord'),
      h('div', { class: 'wz-cards' },
        h('div', { class: 'wz-card' }, h('small', {}, 'Utilisateurs'), h('b', {}, String(pbx.users.length))),
        h('div', { class: 'wz-card' }, h('small', {}, 'Lignes connectées'), h('b', {}, `${pbx.users.filter((u) => pbx.lineUp(u)).length} / ${pbx.users.filter((u) => u.line).length}`)),
        h('div', { class: 'wz-card' }, h('small', {}, 'Ligne opérateur'), h('b', { class: pbx.trunkOk() ? 'wz-ok' : 'wz-bad' }, pbx.trunkOk() ? '● En service' : '● Hors service'))),
      h('p', { class: 'wz-mut' }, `Serveur : ${pbx.host} (${pbx.ip}) · Wazo Platform 24.10`)];
  }
  function users() {
    if (form === 'add') return addUser();
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Utilisateurs'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-user-add'); draw(); } }, '＋ Ajouter')),
      h('div', { class: 'wz-list' }, row('head u5', ['Nom', 'Service', 'Numéro', 'Ligne', 'Messagerie']),
        [...pbx.users].sort((a, b) => a.ext - b.ext).map((u) => row('u5', [fullName(u), u.service, String(u.ext), lineState(u), u.vm ? '✔' : '—'], () => { cur = u.id; page = 'user'; utab = 'general'; S.emit('wz-user-open', { user: u }); draw(); })))];
  }
  function addUser() {
    const f = { first: input(''), last: input(''), service: sel(services.map((s) => [s, s]), services[0]), ext: input('', { inputmode: 'numeric' }), line: h('input', { type: 'checkbox', checked: true }) };
    const msg = err();
    function save() {
      const u = { id: `u${Date.now().toString(36)}`, first: f.first.value.trim(), last: f.last.value.trim(), service: f.service.value, ext: num(f.ext.value), vm: false, online: false };
      if (!u.first || !u.last) { msg.textContent = 'Le prénom et le nom sont obligatoires.'; return; }
      if (!/^\d{3,4}$/.test(u.ext)) { msg.textContent = 'Le numéro interne doit être fait de 3 ou 4 chiffres.'; return; }
      const taken = pbx.userByExt(u.ext) || pbx.groupByExt(u.ext);
      if (taken) { msg.textContent = `Le numéro ${u.ext} est déjà utilisé (${taken.first ? fullName(taken) : `groupe ${taken.name}`}).`; S.emit('wz-user-bad', { err: 'taken', ext: u.ext }); return; }
      const bad = validate.user?.(u);
      if (bad) { msg.textContent = bad; S.emit('wz-user-bad', { err: bad }); return; }
      if (f.line.checked) u.line = { user: genUser(), secret: genSecret(), device: null };
      pbx.users.push(u);
      cur = u.id; page = 'user'; utab = u.line ? 'line' : 'general'; form = null;
      S.emit('wz-user-created', { user: u });
      draw();
    }
    return [h('h2', {}, 'Ajouter un utilisateur'),
      h('div', { class: 'wz-form' }, field('Prénom', f.first), field('Nom', f.last), field('Service', f.service), field('Numéro interne', f.ext, 'Contexte : Interne (default)'),
        h('label', { class: 'wcheck' }, f.line, ' Créer une ligne SIP pour cet utilisateur')), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  function user() {
    const u = uById(cur);
    if (!u) return users();
    const tabs = h('div', { class: 'wz-tabs' }, [['general', 'Général'], ['line', 'Ligne'], ['vm', 'Messagerie'], ['fwd', 'Renvois']].map(([k, t]) => h('button', { type: 'button', class: k === utab ? 'on' : '', onclick: () => { utab = k; if (k === 'line') S.emit('wz-line-see', { user: u }); S.emit('wz-utab', { tab: k, user: u }); draw(); } }, t)));
    let body;
    if (utab === 'general') body = h('div', { class: 'wz-kv' }, ...[['Prénom', u.first], ['Nom', u.last], ['Service', u.service], ['Numéro interne', u.ext]].flatMap(([k, x]) => [h('span', {}, k), h('b', {}, String(x))]));
    else if (utab === 'line') {
      if (!u.line) body = h('p', {}, 'Cet utilisateur n’a pas de ligne.');
      else {
        let shown = false;
        const pw = h('code', {}, '••••••••••');
        const devs = pbx.devices.filter((d) => !pbx.users.some((x) => x !== u && x.line?.device === d.mac));
        const dsel = sel([['', '— aucun —'], ...devs.map((d) => [d.mac, `${d.mac} (${d.model})`])], u.line.device || '');
        const msg = err();
        body = [h('div', { class: 'wz-kv' },
          h('span', {}, 'Protocole'), h('b', {}, 'SIP'), h('span', {}, 'Numéro'), h('b', {}, String(u.ext)),
          h('span', {}, 'Nom d’utilisateur'), h('code', {}, u.line.user),
          h('span', {}, 'Mot de passe'), h('span', {}, pw, ' ', h('button', { class: 'wz-btn sm', type: 'button', onclick: (e) => { shown = !shown; pw.textContent = shown ? u.line.secret : '••••••••••'; e.target.textContent = shown ? '🙈' : '👁'; if (shown) S.emit('wz-secret-see', { user: u }); } }, '👁')),
          h('span', {}, 'Serveur'), h('code', {}, pbx.host),
          h('span', {}, 'État'), lineState(u)),
        h('h3', {}, 'Appareil (téléphone)'), field('Adresse MAC du téléphone', dsel, 'Wazo envoie alors toute la configuration au téléphone (provisioning).'), msg,
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { u.line.device = dsel.value || null; S.emit('wz-device-linked', { user: u, mac: u.line.device }); draw(); } }, 'Enregistrer'))];
      }
    } else if (utab === 'vm') {
      const on = h('input', { type: 'checkbox', checked: u.vm });
      const pin = input(u.pin || '', { inputmode: 'numeric', 'aria-label': 'Code' });
      const msg = err();
      body = [h('label', { class: 'wcheck' }, on, ' Activer la messagerie vocale'), field('Numéro de messagerie', h('code', {}, String(u.ext))), field('Code secret (4 chiffres)', pin), msg,
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => {
          if (on.checked && !/^\d{4}$/.test(pin.value.trim())) { msg.textContent = 'Le code secret doit faire 4 chiffres.'; return; }
          u.vm = on.checked; u.pin = pin.value.trim(); S.emit('wz-vm-saved', { user: u }); draw();
        } }, 'Enregistrer'))];
    } else {
      body = [h('p', {}, 'Renvoyer les appels de cet utilisateur vers un autre numéro (s’il ne répond pas, s’il est occupé, ou toujours).'), h('p', { class: 'wz-mut' }, 'Aucun renvoi pour l’instant. (Pas besoin ici.)')];
    }
    return [h('div', { class: 'wz-h' }, h('button', { class: 'wz-btn', type: 'button', onclick: () => go('users') }, '‹ Utilisateurs'), h('h2', {}, `${fullName(u)} · ${u.ext}`)), tabs, h('div', { class: 'wz-sec' }, body)];
  }
  function devices() {
    return [h('h2', {}, 'Appareils'), h('p', { class: 'wz-mut' }, 'Les téléphones qui se sont présentés au serveur.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Adresse MAC', 'Modèle', 'Associé à', 'État']),
        pbx.devices.map((d) => { const u = pbx.users.find((x) => x.line?.device === d.mac); return row('u4', [h('code', {}, d.mac), d.model, u ? fullName(u) : '—', u && pbx.lineUp(u) ? h('span', { class: 'wz-ok' }, '● Connecté') : h('span', { class: 'wz-bad' }, '● Non connecté')]); }))];
  }
  function groups() {
    if (form) return groupForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Groupes d’appel'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-group-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, 'Un groupe = un numéro qui fait sonner plusieurs personnes.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Numéro', 'Membres', 'Si personne ne répond']),
        pbx.groups.length ? pbx.groups.map((g) => row('u4', [g.name, String(g.ext), g.members.map((id) => uById(id)?.first).join(', ') || '—', fbLabel(g.fallback)], () => { form = g; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun groupe.'))];
  }
  const fbLabel = (fb) => { const [t, id] = (fb || '').split(':'); const u = uById(id); return t === 'vm' && u ? `Messagerie de ${fullName(u)}` : 'Raccrocher'; };
  function groupForm(g) {
    const f = { name: input(g?.name || ''), ext: input(g ? String(g.ext) : '', { inputmode: 'numeric' }), strategy: sel(STRATS.map((s) => [s, s]), g?.strategy || STRATS[0]), ring: input(String(g?.ring || 20), { inputmode: 'numeric' }),
      fallback: sel([['', 'Raccrocher'], ...pbx.users.filter((u) => u.vm).map((u) => [`vm:${u.id}`, `Messagerie de ${fullName(u)}`])], g?.fallback || '') };
    const checks = pbx.users.slice().sort((a, b) => a.ext - b.ext).map((u) => ({ u, c: h('input', { type: 'checkbox', checked: !!g?.members.includes(u.id) }) }));
    const msg = err();
    function save() {
      const val = { name: f.name.value.trim(), ext: num(f.ext.value), strategy: f.strategy.value, ring: +f.ring.value || 20, members: checks.filter((x) => x.c.checked).map((x) => x.u.id), fallback: f.fallback.value };
      if (!val.name) { msg.textContent = 'Donne un nom au groupe.'; return; }
      if (!/^\d{3,4}$/.test(val.ext)) { msg.textContent = 'Le numéro doit être fait de 3 ou 4 chiffres.'; return; }
      const taken = pbx.userByExt(val.ext) || pbx.groups.find((x) => x !== g && String(x.ext) === val.ext);
      if (taken) { msg.textContent = `Le numéro ${val.ext} est déjà utilisé (${taken.first ? fullName(taken) : `groupe ${taken.name}`}).`; S.emit('wz-group-bad', { err: 'taken' }); return; }
      const bad = validate.group?.(val);
      if (bad) { msg.textContent = bad; S.emit('wz-group-bad', { err: bad }); return; }
      if (g) { const old = String(g.ext); Object.assign(g, val); pbx.incalls.forEach((i) => { if (i.dest === `group:${old}`) i.dest = `group:${g.ext}`; }); } else pbx.groups.push(val);
      const saved = g || val;
      form = null; draw();
      S.emit('wz-group-saved', { group: saved });
    }
    return [h('h2', {}, g ? `Groupe « ${g.name} »` : 'Ajouter un groupe d’appel'),
      h('div', { class: 'wz-form' }, field('Nom', f.name), field('Numéro', f.ext), field('Stratégie de sonnerie', f.strategy), field('Durée de sonnerie (secondes)', f.ring)),
      h('h3', {}, 'Membres'), h('div', { class: 'wz-checks' }, checks.map(({ u, c }) => h('label', { class: 'wcheck' }, c, ` ${fullName(u)} · ${u.service} · ${u.ext}`))),
      h('h3', {}, 'Si personne ne répond'), field('Destination', f.fallback, 'Seules les messageries ACTIVÉES apparaissent ici.'), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  const destLabel = (d) => { const [t, id] = d.split(':'); if (t === 'group') { const g = pbx.groupByExt(id); return g ? `Groupe ${g.name} (${g.ext})` : '?'; } const u = uById(id); return u ? `${fullName(u)} (${u.ext})` : '?'; };
  function incalls() {
    if (form) return incallForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Appels entrants'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-incall-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, 'Pour chaque numéro public (SDA), où envoyer l’appel quand il arrive de l’extérieur.'),
      h('div', { class: 'wz-list' }, row('head u2', ['Numéro public (SDA)', 'Destination']),
        pbx.incalls.length ? pbx.incalls.map((i) => row('u2', [i.did, destLabel(i.dest)], () => { form = i; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun appel entrant.'))];
  }
  function incallForm(i) {
    const used = pbx.incalls.filter((x) => x !== i).map((x) => num(x.did));
    const did = sel(pbx.dids.filter((d) => !used.includes(num(d))).map((d) => [d, d]), i?.did || '');
    const dest = sel([...pbx.groups.map((g) => [`group:${g.ext}`, `Groupe ${g.name} (${g.ext})`]), ...pbx.users.slice().sort((a, b) => a.ext - b.ext).map((u) => [`user:${u.id}`, `Utilisateur ${fullName(u)} (${u.ext})`])], i?.dest || '');
    const msg = err();
    function save() {
      if (!did.value) { msg.textContent = 'Choisis un numéro.'; return; }
      const val = { did: did.value, dest: dest.value };
      const bad = validate.incall?.(val);
      if (bad) { msg.textContent = bad; return; }
      if (i) Object.assign(i, val); else pbx.incalls.push(val);
      form = null; draw();
      S.emit('wz-incall-saved', { incall: i || val });
    }
    return [h('h2', {}, i ? 'Modifier l’appel entrant' : 'Ajouter un appel entrant'),
      h('div', { class: 'wz-form' }, field('Numéro public (SDA)', did, 'Les numéros que l’opérateur nous a donnés.'), field('Destination', dest)), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  function trunks() {
    const t = pbx.trunk;
    if (form === 'trunk') {
      const f = { host: input(t.host), user: input(t.user), secret: input(t.secret, { type: 'password' }) };
      const msg = err();
      return [h('h2', {}, `Ligne opérateur « ${t.name} »`),
        h('div', { class: 'wz-form' }, field('Serveur de l’opérateur', f.host), field('Identifiant', f.user), field('Mot de passe', f.secret)), msg,
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: async () => {
          Object.assign(t, { host: f.host.value.trim(), user: f.user.value.trim(), secret: f.secret.value });
          put(main, h('p', { class: 'wz-mut' }, '⏳ Connexion à l’opérateur…')); await wait(1000);
          form = null; draw(); S.emit('wz-trunk-saved', { ok: pbx.trunkOk() });
        } }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
    }
    return [h('h2', {}, 'Lignes opérateur (trunks)'), h('p', { class: 'wz-mut' }, 'La « ligne » qui relie Wazo à l’opérateur, pour appeler l’extérieur.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Serveur', 'Identifiant', 'État']),
        row('u4', [t.name, t.host, t.user, pbx.trunkOk() ? h('span', { class: 'wz-ok' }, '● Enregistré') : h('span', { class: 'wz-bad' }, '● Échec : authentification refusée')], () => { form = 'trunk'; S.emit('wz-trunk-open'); draw(); }))];
  }
  function draw() {
    put(navEl, WZ_NAV.map(([k, ic, t]) => h('button', { type: 'button', class: (page === k || (page === 'user' && k === 'users')) ? 'on' : '', title: t, onclick: () => go(k) }, h('span', {}, ic), h('small', {}, t))));
    put(main, { home, users, user, devices, groups, incalls, trunks }[page]());
  }
  el.append(h('div', { class: 'wz-top' }, h('span', { class: 'wz-logo' }, 'W'), h('b', {}, 'Wazo'), h('span', { class: 'wz-mut' }, pbx.host), h('span', { class: 'wz-who' }, '👤 technicien')), h('div', { class: 'wz-main' }, navEl, main));
  draw();
  return { el, refresh: draw, go };
}

// ===================================================================================
// 5. Un portable (pour appeler l'entreprise depuis l'extérieur, comme un client).
//    Évènements : mob-call { num, answer, res }
// ===================================================================================
export function mobile({ S, pbx, owner = 'Ton portable' }) {
  let digits = '', busy = false;
  const disp = h('div', { class: 'mob-num' });
  const log = h('div', { class: 'mob-log' });
  const ask = h('div', { class: 'mob-ask' });
  const draw = () => { disp.textContent = digits || 'Compose un numéro'; };
  async function call() {
    if (busy || !digits) return;
    busy = true; put(ask); put(log, h('p', {}, `📞 Appel vers ${digits}…`));
    const choose = await new Promise((res) => put(ask, h('p', {}, 'Pour le test, que se passe-t-il à l’entreprise ?'),
      h('button', { type: 'button', class: 'wz-btn primary', onclick: () => res(true) }, '🙋 Quelqu’un décroche'),
      h('button', { type: 'button', class: 'wz-btn', onclick: () => res(false) }, '🙈 Personne ne décroche')));
    put(ask);
    const r = pbx.incoming(digits, choose);
    for (const [ic, t] of r.steps) { await wait(700); log.append(h('p', {}, `${ic} ${t}`)); }
    busy = false;
    S.emit('mob-call', { num: num(digits), answer: choose, res: r });
  }
  const pad = h('div', { class: 'mob-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => h('button', { type: 'button', onclick: () => { if (!busy) { digits += k; draw(); } } }, k)));
  draw();
  const el = h('div', { class: 'mob' }, h('div', { class: 'mob-screen' }, h('small', {}, `📱 ${owner} · 4G`), disp, pad,
    h('div', { class: 'mob-act' }, h('button', { type: 'button', class: 'mob-del', onclick: () => { if (!busy) { digits = digits.slice(0, -1); draw(); } } }, '⌫'), h('button', { type: 'button', class: 'mob-call', onclick: call }, '📞')), ask, log));
  return { el };
}
