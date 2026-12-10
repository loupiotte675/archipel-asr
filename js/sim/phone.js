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
  const pbx = { ...o, phones: o.phones || [], groups: o.groups || [], incalls: o.incalls || [], dids: o.dids || [], devices: o.devices || [],
    ivrs: o.ivrs || [], schedules: o.schedules || [], cdr: o.cdr || [], sounds: o.sounds || ['accueil.wav', 'ferme.wav', 'attente.wav'],
    out: { emergency: true, blockPremium: false, ...(o.out || {}) } };
  pbx.opHost = o.opHost || o.trunk?.host;
  // État du trunk : 'ok', 'dns' (serveur de l'opérateur introuvable), 'auth' (identifiant ou mot de passe refusé).
  pbx.trunkState = () => (String(pbx.trunk.host || '').trim().toLowerCase() !== String(pbx.opHost || '').toLowerCase() ? 'dns' : (pbx.trunk.secret === pbx.opSecret && pbx.trunk.user === pbx.trunk.opUser) ? 'ok' : 'auth');
  pbx.trunkOk = () => pbx.trunkState() === 'ok';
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
    if (n === '*98') return me.vm ? { ok: true, kind: 'vm', who: me, text: `Messagerie de ${fullName(me)} : ${me.msgs || 0} nouveau(x) message(s). Tapez votre code…` } : { ok: false, kind: 'vm', text: 'Vous n’avez pas de messagerie vocale.' };
    const u = pbx.userByExt(n);
    if (u) {
      if (u.fwd?.always) return { ok: true, kind: 'internal', who: u, fwd: u.fwd.always, text: `${fullName(u)} a un renvoi immédiat › ça sonne au ${u.fwd.always}` };
      if (u.dnd) return u.vm ? { ok: true, kind: 'internal', who: u, dnd: true, text: `${fullName(u)} est en « Ne pas déranger » › messagerie` } : { ok: false, kind: 'internal', who: u, dnd: true, text: `${fullName(u)} est en « Ne pas déranger »` };
      return pbx.lineUp(u) ? { ok: true, kind: 'internal', who: u, text: `Connecté avec ${fullName(u)} (${u.ext})` } : u.vm ? { ok: true, kind: 'internal', who: u, text: `Pas de réponse › messagerie de ${fullName(u)}` } : { ok: false, kind: 'internal', who: u, text: `${fullName(u)} ne répond pas (son téléphone n’est pas connecté)` };
    }
    const g = pbx.groupByExt(n);
    if (g) { const on = g.members.map((id) => pbx.users.find((x) => x.id === id)).filter((x) => pbx.lineUp(x) && !x.dnd); return on.length ? { ok: true, kind: 'group', text: `Groupe ${g.name} : ça sonne chez ${on.map((x) => x.first).join(', ')}` } : { ok: false, kind: 'group', text: `Groupe ${g.name} : personne n’est disponible` }; }
    if (['15', '17', '18', '112', '114', '115', '119'].includes(n)) return !pbx.trunkOk() ? { ok: false, kind: 'emergency', reason: 'trunk', text: 'Appel impossible : la ligne vers l’extérieur ne répond pas' } : pbx.out.emergency ? { ok: true, kind: 'emergency', text: `Urgences (${n}) : appel passé, avec l’adresse de l’entreprise` } : { ok: false, kind: 'emergency', reason: 'rule', text: `Numéro ${n} refusé par les règles d’appels sortants !` };
    if (/^0\d{9}$/.test(n)) {
      if (!pbx.trunkOk()) return { ok: false, kind: 'external', reason: 'trunk', text: 'Appel impossible : la ligne vers l’extérieur ne répond pas' };
      if (/^089/.test(n) && pbx.out.blockPremium) return { ok: false, kind: 'external', reason: 'premium', text: 'Numéro surtaxé : appel bloqué par les règles d’appels sortants' };
      const cid = me.cid || pbx.trunk.callerid || '';
      return { ok: true, kind: 'external', premium: /^089/.test(n), cid, text: `Connecté avec ${raw.trim()} (extérieur)${cid ? ` · l’autre voit : ${cid}` : ''}` };
    }
    return { ok: false, kind: 'unknown', text: `Numéro ${n} inconnu` };
  };
  // Horaires : when = { day: 'lun'…'dim', time: 'HH:MM', date: 'JJ/MM' }.
  pbx.isOpen = (sc, when) => {
    if (!sc || !when) return true;
    if ((sc.holidays || []).includes(when.date)) return false;
    if (!sc.days.includes(when.day)) return false;
    return when.time >= sc.from && when.time < sc.to;
  };
  pbx.destLabel = (d) => {
    const [t, id] = String(d || '').split(':');
    if (t === 'group') { const g = pbx.groupByExt(id); return g ? `Groupe ${g.name} (${g.ext})` : 'groupe supprimé'; }
    if (t === 'user') { const u = pbx.users.find((x) => x.id === id); return u ? `${fullName(u)} (${u.ext})` : 'utilisateur supprimé'; }
    if (t === 'ivr') { const m = pbx.ivrs.find((x) => String(x.ext) === id); return m ? `Menu vocal ${m.name}` : 'menu supprimé'; }
    if (t === 'vm') { const u = pbx.users.find((x) => x.id === id); return u ? `Messagerie de ${fullName(u)}` : 'messagerie supprimée'; }
    if (t === 'sound') return `Message « ${id} », puis raccrocher`;
    return 'Raccrocher';
  };
  // Appel qui arrive de l'extérieur sur un numéro de l'entreprise (SDA). answer = quelqu'un décroche ?
  // opts = { key: touche tapée au menu vocal, when: moment de l'appel }. Si un menu vocal attend une touche : { askKey: ivr }.
  pbx.incoming = (raw, answer, opts = {}) => {
    const n = num(raw), steps = [];
    if (!pbx.dids.map(num).includes(n)) return { ok: false, steps: [['📵', 'Ce numéro n’est pas attribué.']] };
    if (!pbx.trunkOk()) return { ok: false, steps: [['📵', 'Ça ne sonne pas : la ligne de l’opérateur est hors service.']] };
    const ic = pbx.incalls.find((x) => num(x.did) === n);
    steps.push(['☁️', 'L’opérateur fait passer l’appel au serveur Wazo.']);
    if (!ic) return { ok: false, steps: [...steps, ['🤷', 'Wazo ne sait pas où envoyer cet appel (aucun « appel entrant » pour ce numéro). L’appelant entend un message d’erreur.']] };
    let dest = ic.dest;
    const sc = ic.schedule ? pbx.schedules.find((x) => x.name === ic.schedule) : null;
    if (sc) {
      const open = pbx.isOpen(sc, opts.when);
      steps.push(['🕘', open ? `Horaire « ${sc.name} » : c’est ouvert.` : `Horaire « ${sc.name} » : c’est FERMÉ${(sc.holidays || []).includes(opts.when?.date) ? ' (jour férié)' : ''}.`]);
      if (!open) dest = sc.closedDest || '';
    }
    const r = route(dest, answer, opts, steps, 0);
    return { ok: true, did: n, ...r, steps };
  };
  function route(dest, answer, opts, steps, depth) {
    const [type, id] = String(dest || '').split(':');
    if (depth > 5) { steps.push(['🔁', 'L’appel tourne en rond : il s’arrête.']); return { reached: 'loop' }; }
    if (type === 'sound') { steps.push(['🔊', `Message « ${id} » joué, puis Wazo raccroche.`]); return { reached: 'sound', sound: id }; }
    if (type === 'vm') { const u = pbx.users.find((x) => x.id === id); if (u?.vm) { steps.push(['📼', `Messagerie de ${fullName(u)} : laissez un message.`]); return { reached: 'vm', vmOf: u.id }; } steps.push(['📵', 'Messagerie désactivée : l’appel s’arrête.']); return { reached: 'none' }; }
    if (type === 'ivr') {
      const m = pbx.ivrs.find((x) => String(x.ext) === id);
      if (!m) { steps.push(['🤷', 'Le menu vocal n’existe plus.']); return { reached: 'none' }; }
      steps.push(['🎙️', `Menu vocal « ${m.name} » : message ${m.sound || '(aucun message !)'}.`]);
      if (opts.key === undefined) return { reached: 'ivr', askKey: m };
      const k = String(opts.key);
      const d = m.choices[k];
      if (k === '') { steps.push(['⌛', 'Aucune touche tapée.']); return route(m.timeout || '', answer, { ...opts, key: undefined }, steps, depth + 1); }
      if (!d) { steps.push(['❓', `Touche ${k} : rien n’est prévu. « Choix invalide. »`]); return route(m.timeout || '', answer, { ...opts, key: undefined }, steps, depth + 1); }
      steps.push(['🔢', `Touche ${k} › ${pbx.destLabel(d)}.`]);
      return { ...route(d, answer, { ...opts, key: undefined }, steps, depth + 1), key: k, viaIvr: m };
    }
    if (type === 'user') {
      const u = pbx.users.find((x) => x.id === id);
      if (!u) { steps.push(['🤷', 'La destination n’existe plus.']); return { reached: 'none' }; }
      if (u.fwd?.always) { steps.push(['↪️', `Renvoi immédiat de ${fullName(u)} vers le ${u.fwd.always}.`]); const t = pbx.userByExt(u.fwd.always) || pbx.groupByExt(u.fwd.always); return t ? route(t.first ? `user:${t.id}` : `group:${t.ext}`, answer, opts, steps, depth + 1) : { reached: 'external', to: u.fwd.always }; }
      if (u.dnd) steps.push(['🔕', `${fullName(u)} est en « Ne pas déranger » : ça ne sonne pas.`]);
      else steps.push(['☎️', `Ça sonne chez ${fullName(u)}.`]);
      if (answer && pbx.lineUp(u) && !u.dnd) { steps.push(['✅', `${u.first} décroche.`]); return { reached: 'user', user: u, dest }; }
      if (u.fwd?.noanswer) { steps.push(['↪️', `Pas de réponse : renvoi vers le ${u.fwd.noanswer}.`]); const t = pbx.userByExt(u.fwd.noanswer) || pbx.groupByExt(u.fwd.noanswer); return t ? route(t.first ? `user:${t.id}` : `group:${t.ext}`, answer, opts, steps, depth + 1) : { reached: 'external', to: u.fwd.noanswer }; }
      if (u.vm) { steps.push(['📼', `Personne ne décroche › messagerie de ${fullName(u)}.`]); return { reached: 'vm', vmOf: u.id, dest }; }
      steps.push(['📵', 'Personne ne décroche. L’appel s’arrête.']); return { reached: 'none', dest };
    }
    if (type === 'group') {
      const g = pbx.groups.find((x) => String(x.ext) === id);
      if (!g) { steps.push(['🤷', 'La destination n’existe plus.']); return { reached: 'none' }; }
      const mem = g.members.map((mid) => pbx.users.find((x) => x.id === mid)).filter(Boolean);
      const on = mem.filter((x) => pbx.lineUp(x) && !x.dnd && !x.fwd?.always);
      const how = /linéaire/.test(g.strategy) ? `chacun son tour : d’abord ${on.map((x) => x.first).join(', puis ')}` : /hasard/.test(g.strategy) ? `au hasard, chez ${on[Math.floor(Math.random() * on.length)]?.first}` : `ça sonne en même temps chez ${on.map((x) => x.first).join(', ')}`;
      steps.push(['🔔', !mem.length ? `Groupe « ${g.name} » : il n’a AUCUN membre.` : on.length ? `Groupe « ${g.name} » : ${how}.` : `Groupe « ${g.name} » : aucun membre disponible.`]);
      if (answer && on.length) { steps.push(['✅', `${on[0].first} décroche.`]); return { reached: 'group', group: g, dest }; }
      steps.push(['⏳', `${g.ring} secondes… personne ne décroche.`]);
      const fb = g.fallback || '';
      if (!fb) { steps.push(['📵', 'Rien n’est prévu si personne ne décroche : l’appel s’arrête. Le client raccroche, mécontent.']); return { reached: 'none', group: g, dest }; }
      const r = route(fb, answer, opts, steps, depth + 1);
      return { ...r, group: g, dest };
    }
    steps.push(['📵', 'Aucune destination : Wazo raccroche.']);
    return { reached: 'none' };
  }
  return pbx;
}

// ===================================================================================
// 2. Le téléphone de bureau Yealink : écran, touches, et l'arrière (prises Internet / PC, étiquette).
//    phone = { model, mac, sn, ip, mask, gw, cable: 'internet' | 'pc', provisioned, account: { on, label, display, user, auth, pass, server, port } }
//    Évènements : ph-see { key } (ip, mac, reg…), ph-menu, ph-back { side }, ph-cable { port }, ph-call { num, res }
// ===================================================================================
export function yealink({ S, phone, pbx }) {
  // phone.power (false = pas de courant PoE), phone.vlanOk() (le réseau voix est-il le bon ? par défaut oui), phone.fw, phone.dss, phone.dnd
  phone.netOk = () => phone.cable === 'internet' && !phone.booting && phone.power !== false && (!phone.vlanOk || phone.vlanOk());
  phone.ip = phone.ip || '';
  phone.fw ||= '96.86.0.70';
  phone.dss ||= [];
  let mode = 'idle', idx = 0, scroll = 0, digits = '', result = null, side = 'front', holding = false, sidx = 0, viaOk = false;
  let lastNum = '', headset = false, vol = 5, call = { hold: false, mute: false }, softFns = [], flash = '';
  const MENU = ['État', 'Fonctions', 'Historique', 'Annuaire', 'Paramètres'];
  const SETTINGS = ['Paramètres de base', 'Paramètres avancés › Réinitialiser'];
  const me = () => pbx.regOf(phone);
  const status = () => (phone.power === false ? 'Éteint' : !phone.netOk() ? 'Réseau indisponible' : me() ? 'Enregistré' : 'Échec d’enregistrement');
  const lcd = h('div', { class: 'yl-lcd' });
  const soft = h('div', { class: 'yl-soft' });
  const back = h('div', { class: 'yl-back' });
  const front = h('div', { class: 'yl-front' });
  const sideBtn = h('button', { class: 'yl-flip', type: 'button', onclick: () => { side = side === 'front' ? 'back' : 'front'; S.emit('ph-back', { side }); if (side === 'back') S.emit('ph-see', { key: 'mac' }); draw(); } });
  function lines() {
    const u = me();
    return [['ip', `IPv4 : ${phone.cable === 'internet' && !phone.booting ? (phone.curIp ? phone.curIp() : phone.ip) : '—'}`], ['mac', `MAC : ${phone.mac}`], ['reg', `Compte 1 : ${status()}`], ['vlan', `VLAN voix : ${phone.curVlan ? (phone.curVlan() || 'aucun') : (phone.vlan || 'aucun')}${phone.lldp === false ? '' : ' (LLDP)'}`], ['fw', `Firmware : ${phone.fw}`], ['line', `Ligne : ${u ? `${u.ext} ${fullName(u)}` : '—'}`]];
  }
  // Touches de ligne à gauche de l'écran : la ligne du téléphone, puis les touches BLF (voyant vert = libre, rouge = occupé).
  const lineKeys = h('div', { class: 'yl-lines' });
  function drawLines() {
    const u = me();
    const keys = [{ label: u ? String(u.ext) : 'Ligne 1', st: u ? 'idle' : 'off', line: true }, ...phone.dss.filter((d) => d.type === 'BLF' && d.value).map((d) => { const x = pbx.userByExt(d.value); return { label: d.label || d.value, value: d.value, st: !x ? 'off' : x.dnd ? 'busy' : pbx.lineUp(x) ? 'idle' : 'off' }; })];
    while (keys.length < 4) keys.push({ label: '', st: 'none' });
    put(lineKeys, keys.slice(0, 4).map((k) => h('button', { type: 'button', class: 'yl-lk' + (k.line ? '' : ' yl-blf') + ' ' + k.st, 'aria-label': k.label ? `Touche de ligne ${k.label}` : 'Touche de ligne libre', onclick: () => lineKey(k) }, h('i'), h('span', {}, k.label))));
  }
  function lineKey(k) {
    if (phone.booting || phone.power === false) return;
    if (k.line) { mode = 'dial'; digits = ''; draw(); return; }
    if (!k.value) return S.coach('Touche de ligne libre : on peut y mettre un collègue (BLF) depuis la page web du téléphone.');
    digits = String(k.value); S.emit('ph-key', { key: 'blf', value: k.value }); send();
  }
  function softKeys(keys) {
    softFns = keys.map(([, fn]) => fn);
    put(soft, [0, 1, 2, 3].map((i) => (keys[i] ? h('button', { type: 'button', onclick: () => { keys[i][1](); draw(); } }, keys[i][0]) : h('span'))));
    drawLines();
  }
  const fkeys = h('div', { class: 'yl-fkeys' }, [0, 1, 2, 3].map((i) => h('button', { type: 'button', 'aria-label': `Touche de fonction ${i + 1}`, onclick: () => { const fn = softFns[i]; if (fn) { fn(); draw(); } } })));
  function drawLcd() {
    const u = me();
    const top = h('div', { class: 'yl-top' }, h('span', { class: 'yl-acc ' + (u ? 'on' : 'off') }, u ? `☎ ${u.ext}` : '☎ —'), h('span', {}, new Date().toTimeString().slice(0, 5)));
    if (phone.power === false) return [put(lcd, h('div', { class: 'yl-mid off' }, '')), softKeys([])];
    if (phone.booting) return [put(lcd, h('div', { class: 'yl-mid' }, 'Démarrage…', h('small', {}, 'Recherche du réseau'))), softKeys([])];
    if (mode === 'menu') { put(lcd, top, h('div', { class: 'yl-list' }, MENU.map((m, i) => h('div', { class: i === idx ? 'on' : '' }, m)))); return softKeys([['Retour', () => { mode = 'idle'; }], ['OK', ok]]); }
    if (mode === 'settings') { put(lcd, top, h('div', { class: 'yl-list' }, h('div', { class: 'hd' }, 'Paramètres'), SETTINGS.map((m, i) => h('div', { class: i === sidx ? 'on' : '' }, m)))); return softKeys([['Retour', () => { mode = 'menu'; }], ['OK', ok]]); }
    if (mode === 'resetq') { put(lcd, top, h('div', { class: 'yl-mid bad' }, h('b', {}, '⚠'), h('span', {}, 'Réinitialiser aux paramètres d’usine ? Tout sera effacé.'))); return softKeys([['Non', () => { mode = 'settings'; }], ['Oui', () => { factoryReset(); }]]); }
    if (mode === 'status') {
      const ls = lines(), shown = ls.slice(scroll, scroll + 4);
      setTimeout(() => { for (const [k] of shown) S.emit('ph-see', { key: k }); });
      put(lcd, top, h('div', { class: 'yl-list st' }, h('div', { class: 'hd' }, `État ${scroll + 1}/${ls.length - 3}`), shown.map(([, t]) => h('div', {}, t))));
      return softKeys([['Retour', () => { mode = 'menu'; }]]);
    }
    if (mode === 'dial') { put(lcd, top, h('div', { class: 'yl-mid' }, h('small', {}, 'Composer'), h('b', {}, digits || '_'))); return softKeys([['Envoyer', send], ['Effacer', () => { digits = digits.slice(0, -1); }], ['Annuler', () => { mode = 'idle'; digits = ''; }]]); }
    if (mode === 'calling') { put(lcd, top, h('div', { class: 'yl-mid' }, h('small', {}, 'Appel en cours…'), h('b', {}, digits))); return softKeys([]); }
    if (mode === 'result') { put(lcd, top, h('div', { class: 'yl-mid ' + (result.ok ? 'ok' : 'bad') }, h('b', {}, result.ok ? '✔' : '✕'), h('span', {}, result.text), call.hold ? h('small', { class: 'warn' }, '⏸ En attente (musique)') : null, call.mute ? h('small', { class: 'warn' }, '🔇 Micro coupé') : null), flash ? h('div', { class: 'yl-flash' }, flash) : null); return softKeys([['Raccrocher', hangup]]); }
    if (mode === 'xfer') { put(lcd, top, h('div', { class: 'yl-mid' }, h('small', {}, 'Transférer vers'), h('b', {}, digits || '_'))); return softKeys([['Transférer', doXfer], ['Effacer', () => { digits = digits.slice(0, -1); }], ['Annuler', () => { mode = 'result'; digits = lastNum; }]]); }
    const warn = !phone.netOk() ? '⚠ Réseau indisponible' : !u ? '⚠ Pas de service' : null;
    put(lcd, top, h('div', { class: 'yl-mid' }, warn ? h('b', { class: 'warn' }, warn) : [h('b', {}, u.ext), h('span', {}, fullName(u)), u.dnd ? h('small', { class: 'warn' }, '🔕 Ne pas déranger') : null, u.fwd?.always ? h('small', { class: 'warn' }, `↪ Renvoi vers ${u.fwd.always}`) : null, headset ? h('small', {}, '🎧 Casque') : null]), flash ? h('div', { class: 'yl-flash' }, flash) : null);
    softKeys([['Menu', () => { mode = 'menu'; idx = 0; S.emit('ph-menu'); }], ['Historique', () => S.coach('L’historique des appels : rien d’utile ici.')], ['Annuaire', () => S.coach('L’annuaire : rien d’utile ici.')], ['DND', () => {
      const x = me();
      if (!x) return S.coach('Le téléphone n’est pas enregistré : « Ne pas déranger » ne sert à rien.');
      x.dnd = !x.dnd; S.emit('ph-dnd', { on: x.dnd, user: x });
    }]]);
  }
  function factoryReset() {
    Object.assign(phone, { provisioned: false, provUrl: '', dss: [], dnd: false, adminPass: 'admin' });
    phone.account = { on: false, label: '', display: '', user: '', auth: '', pass: '', server: '', port: '5060' };
    mode = 'idle'; phone.booting = true; draw(); S.emit('ph-reset', { via: 'phone' });
    setTimeout(() => { phone.booting = false; draw(); S.emit('ph-boot', { reg: !!me() }); }, 1600);
  }
  phone.factoryReset = factoryReset;
  function ok() {
    if (mode === 'idle') { mode = 'status'; scroll = 0; viaOk = true; S.emit('ph-okstatus'); return; } // raccourci : OK depuis l'écran d'accueil = État
    if (mode === 'menu') { if (idx === 0) { mode = 'status'; scroll = 0; } else if (idx === 4) { mode = 'settings'; sidx = 0; S.emit('ph-settings'); } else S.coach(`« ${MENU[idx]} » ne sert pas pour cette mission. L’état du téléphone est dans « État ».`); }
    else if (mode === 'settings') { if (sidx === 1) { mode = 'resetq'; S.emit('ph-resetq'); } else S.coach('Les paramètres de base (langue, heure, sonnerie) : rien à changer ici.'); }
  }
  async function send() {
    if (!digits) return;
    lastNum = digits; call = { hold: false, mute: false };
    mode = 'calling'; draw();
    await wait(900);
    result = pbx.call(phone, digits);
    mode = 'result'; draw();
    S.emit('ph-call', { num: num(digits), res: result });
  }
  function key(k) {
    if (phone.booting) return;
    if (mode === 'xfer') { digits += k; return; }
    if (mode !== 'dial' && mode !== 'calling') { mode = 'dial'; digits = ''; }
    if (mode === 'dial') digits += k;
  }
  function nav(d) {
    if (mode === 'menu') idx = (idx + d + MENU.length) % MENU.length;
    else if (mode === 'settings') sidx = (sidx + d + SETTINGS.length) % SETTINGS.length;
    else if (mode === 'status') scroll = Math.max(0, Math.min(lines().length - 4, scroll + d));
  }
  const pad = h('div', { class: 'yl-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => h('button', { type: 'button', onclick: () => { key(k); draw(); } }, k)));
  const navc = h('div', { class: 'yl-nav' },
    h('button', { type: 'button', class: 'u', onclick: () => { nav(-1); draw(); } }, '▲'),
    h('button', { type: 'button', class: 'd', onclick: () => { nav(1); draw(); } }, '▼'),
    h('button', { type: 'button', class: 'ok', onclick: () => { if (mode === 'dial') send(); else ok(); draw(); } }, 'OK'),
    h('button', { type: 'button', class: 'x', onclick: () => { mode = mode === 'status' && !viaOk ? 'menu' : mode === 'resetq' ? 'settings' : 'idle'; viaOk = false; digits = ''; draw(); } }, '✕'));
  // ----- Les touches physiques du T54W -----
  const inCall = () => mode === 'result' && result?.ok;
  const tell = (t) => { flash = t; draw(); clearTimeout(tell.t); tell.t = setTimeout(() => { flash = ''; draw(); }, 1800); };
  function hangup() { mode = 'idle'; digits = ''; call = { hold: false, mute: false }; }
  function doXfer() {
    if (!digits) return;
    const r = pbx.call(phone, digits);
    S.emit('ph-xfer', { num: num(digits), res: r });
    if (r.ok) { call = { hold: false, mute: false }; result = { ok: true, text: `Appel transféré vers ${digits}` }; mode = 'result'; draw(); setTimeout(() => { hangup(); draw(); }, 1500); }
    else { result = { ok: false, text: `Transfert impossible : ${r.text}` }; mode = 'result'; }
  }
  const HARD = {
    msg: () => { if (!me()) return S.coach('Le téléphone n’est pas enregistré : pas de messagerie.'); digits = '*98'; send(); },
    redial: () => { if (!lastNum) return tell('Aucun numéro à rappeler'); digits = lastNum; send(); },
    headset: () => { headset = !headset; tell(headset ? '🎧 Casque activé' : '🎧 Casque désactivé'); },
    xfer: () => { if (!inCall()) return tell('Transfert : pendant un appel'); mode = 'xfer'; digits = ''; },
    hold: () => { if (!inCall()) return tell('Attente : pendant un appel'); call.hold = !call.hold; },
    mute: () => { if (!inCall()) return tell('Muet : pendant un appel'); call.mute = !call.mute; },
    spk: () => { if (mode === 'dial') send(); else if (inCall()) hangup(); else { mode = 'dial'; digits = ''; } },
    vdown: () => { vol = Math.max(0, vol - 1); tell(`🔉 Volume ${'▮'.repeat(vol)}${'▯'.repeat(8 - vol)}`); },
    vup: () => { vol = Math.min(8, vol + 1); tell(`🔊 Volume ${'▮'.repeat(vol)}${'▯'.repeat(8 - vol)}`); },
  };
  const hk = (id, ic, label) => h('button', { type: 'button', class: `yl-hk ${id}`, 'aria-label': label, title: label, onclick: () => { if (phone.booting || phone.power === false) return; S.emit('ph-key', { key: id }); HARD[id](); draw(); } }, h('span', {}, ic), h('small', {}, label));
  const msgKey = hk('msg', '✉', 'Messages');
  const handset = h('button', { type: 'button', class: 'yl-handset', 'aria-label': 'Combiné', onclick: () => { if (phone.booting) return; if (mode === 'dial') send(); else if (inCall() || mode === 'result') hangup(); else { mode = 'dial'; digits = ''; } draw(); } }, h('span', {}, '📞'));
  front.append(
    h('div', { class: 'yl-brand' }, h('b', {}, 'Yealink'), h('span', {}, phone.model)),
    h('div', { class: 'yl-body' }, handset,
      h('div', { class: 'yl-face' },
        h('div', { class: 'yl-screen' }, lineKeys, h('div', { class: 'yl-display' }, lcd, soft)),
        fkeys,
        h('div', { class: 'yl-keys' },
          h('div', { class: 'yl-col' }, msgKey, hk('redial', '↻', 'Bis'), hk('headset', '🎧', 'Casque')),
          h('div', { class: 'yl-center' }, navc, pad),
          h('div', { class: 'yl-col' }, hk('xfer', '⇄', 'Transfert'), hk('hold', '⏸', 'Attente'), hk('mute', '🔇', 'Muet'))),
        h('div', { class: 'yl-bottom' }, hk('vdown', '−', 'Volume −'), hk('spk', '🔈', 'Haut-parleur'), hk('vup', '+', 'Volume +')))));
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
    const u = me(); msgKey.classList.toggle('lit', !!(u?.vm && u.msgs)); handset.classList.toggle('off-hook', mode === 'dial' || mode === 'calling' || inCall());
    handset.title = mode === 'dial' ? 'Combiné : envoyer l’appel' : inCall() || mode === 'result' ? 'Raccrocher le combiné' : 'Décrocher le combiné';
  }
  draw();
  const el = h('div', { class: 'yl' }, front, back, sideBtn, h('p', { class: 'pp-tip' }, 'C’est le vrai téléphone : touche ses boutons. « Menu » (sous l’écran), ▲ ▼ pour choisir, OK pour ouvrir. Pour appeler : tape le numéro, puis « Envoyer » (ou décroche le combiné 📞, à gauche).'));
  return { el, refresh: draw };
}

// ===================================================================================
// 3. La page web du téléphone (dans Edge). onSave(acc) → texte d'erreur ou null.
//    Évènements : yw-login { ok }, yw-tab { tab }, yw-save { acc, ok, err }
// ===================================================================================
export function yealinkWeb({ S, phone, pbx, onSave = () => null }) {
  const el = h('div', { class: 'ews yw' });
  let tab = 'status', logged = false;
  const head = () => h('div', { class: 'ews-head yw-head' }, h('span', { class: 'ews-logo' }, 'Yealink'), h('span', {}, h('b', {}, phone.model), h('br'), h('small', {}, phone.curIp ? phone.curIp() : phone.ip)));
  const nav = () => h('div', { class: 'ews-nav' }, [['status', 'État'], ['account', 'Compte'], ['network', 'Réseau'], ['dss', 'Touches'], ['features', 'Fonctions'], ['settings', 'Paramètres']].map(([k, t]) => h('button', { class: k === tab ? 'on' : '', type: 'button', onclick: () => { tab = k; S.emit('yw-tab', { tab: k }); draw(); } }, t)),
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
  const kv = (list) => h('div', { class: 'ews-kv' }, ...list.flatMap(([k, x]) => [h('span', {}, k), h('span', {}, x)]));
  function network() {
    const lldp = sel([['1', 'Activé'], ['0', 'Désactivé']], phone.lldp === false ? '0' : '1');
    const vlan = input(phone.vlanManual ? String(phone.vlanManual) : '', { inputmode: 'numeric', placeholder: 'vide = aucun' });
    const msg = h('p', { class: 'ews-err' });
    const q = phone.qos || { voice: 46, sip: 26 };
    return h('div', { class: 'ews-sec' }, h('h3', {}, 'Réseau'),
      kv([['Type', 'DHCP'], ['Adresse IP', phone.curIp ? phone.curIp() : phone.ip], ['Masque', phone.mask], ['Passerelle', phone.gw], ['VLAN utilisé', String((phone.curVlan ? phone.curVlan() : phone.vlan) || 'aucun')]]),
      h('h3', {}, 'VLAN'), h('div', { class: 'ews-fields yw-fields' }, h('label', { class: 'ad-f' }, h('span', {}, 'LLDP (le switch dit le VLAN) :'), lldp), h('label', { class: 'ad-f' }, h('span', {}, 'VLAN du port Internet (manuel) :'), vlan)),
      h('h3', {}, 'QoS (priorité de la voix)'), kv([['DSCP de la voix (RTP)', String(q.voice)], ['DSCP de la signalisation (SIP)', String(q.sip)]]), msg,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: async () => {
        const v = vlan.value.trim();
        if (v && !(/^\d+$/.test(v) && +v >= 1 && +v <= 4094)) { msg.textContent = 'Le VLAN est un nombre entre 1 et 4094 (ou vide).'; return; }
        phone.lldp = lldp.value === '1'; phone.vlanManual = v ? +v : null;
        put(el, head(), h('div', { class: 'ews-wait' }, '⏳ Le téléphone redémarre son réseau…')); await wait(1100); draw();
        S.emit('yw-net-saved', { lldp: phone.lldp, vlan: phone.vlanManual });
      } }, 'Confirmer')));
  }
  const DSS_TYPES = ['N/A', 'Ligne', 'BLF', 'Numérotation rapide'];
  function dss() {
    const rows = Array.from({ length: 6 }, (_, i) => { const d = phone.dss[i] || { type: 'N/A', value: '', label: '' }; return { type: sel(DSS_TYPES.map((t) => [t, t]), d.type), value: input(d.value, { inputmode: 'numeric' }), label: input(d.label) }; });
    const msg = h('p', { class: 'ews-err' });
    return h('div', { class: 'ews-sec' }, h('h3', {}, 'Touches › Touches programmables (DSS)'), h('p', { class: 'small' }, 'BLF = une touche qui s’allume quand un collègue est en ligne, et l’appelle d’un appui. Valeur = son numéro.'),
      h('div', { class: 'yw-dss' }, h('b', {}, 'Touche'), h('b', {}, 'Type'), h('b', {}, 'Valeur'), h('b', {}, 'Libellé'), rows.flatMap((r, i) => [h('span', {}, `Touche ${i + 1}`), r.type, r.value, r.label])), msg,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: () => {
        const val = rows.map((r) => ({ type: r.type.value, value: num(r.value.value), label: r.label.value.trim() }));
        if (val.some((d) => (d.type === 'BLF' || d.type === 'Numérotation rapide') && !d.value)) { msg.textContent = 'Une touche BLF ou de numérotation rapide a besoin d’un numéro.'; return; }
        phone.dss = val; draw(); S.emit('yw-dss-saved', { dss: val }); refreshPhone();
      } }, 'Confirmer')));
  }
  const FW_FILES = [`${phone.model}-96.86.0.100.rom`, 'T46U-108.86.0.45.rom', `${phone.model}-96.85.0.5.rom`];
  function settings() {
    const url = input(phone.provUrl || '', { placeholder: 'http://…' });
    const file = sel(FW_FILES.map((f) => [f, f]), FW_FILES[0]);
    const msg = h('p', { class: 'ews-err' }), msg2 = h('p', { class: 'ews-err' });
    return h('div', { class: 'ews-sec' }, h('h3', {}, 'Paramètres › Provisioning automatique'), h('p', { class: 'small' }, 'L’adresse du serveur où le téléphone va chercher sa configuration tout seul.'),
      h('label', { class: 'ad-f' }, h('span', {}, 'URL du serveur :'), url), msg,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: async () => {
        phone.provUrl = url.value.trim();
        const ok = !!pbx.provUrl && cleanU(phone.provUrl) === cleanU(pbx.provUrl);
        put(el, head(), h('div', { class: 'ews-wait' }, '⏳ Le téléphone contacte le serveur de provisioning…')); await wait(1200);
        if (ok) phone.provisioned = true;
        draw(); if (!ok) put(el.querySelector('.ews-err') || el, ok ? '' : 'Échec : le serveur ne répond pas à cette adresse.');
        S.emit('yw-prov', { url: phone.provUrl, ok }); refreshPhone();
      } }, 'Provisionner maintenant')),
      h('h3', {}, 'Paramètres › Mise à jour du firmware'), kv([['Version actuelle', phone.fw]]), h('label', { class: 'ad-f' }, h('span', {}, 'Fichier (sur ton PC) :'), file), msg2,
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn', type: 'button', onclick: async () => {
        if (!file.value.startsWith(phone.model)) { msg2.textContent = `Fichier refusé : il est fait pour un autre modèle (ce téléphone est un ${phone.model}).`; S.emit('yw-upgrade', { ok: false, file: file.value, err: 'model' }); return; }
        const ver = file.value.replace(`${phone.model}-`, '').replace('.rom', '');
        put(el, head(), h('div', { class: 'ews-wait' }, '⏳ Mise à jour… NE DÉBRANCHE PAS le téléphone.')); await wait(1600);
        const cmpV = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
        const older = cmpV(ver, phone.fw) < 0;
        phone.fw = ver; draw(); S.emit('yw-upgrade', { ok: true, fw: ver, older }); refreshPhone();
      } }, 'Mettre à jour')),
      h('h3', {}, 'Paramètres › Réinitialisation'), h('p', { class: 'small' }, 'Remet le téléphone comme sorti du carton : compte, touches, provisioning… tout est effacé.'),
      h('div', { class: 'brow' }, h('button', { class: 'ews-btn sec', type: 'button', onclick: () => {
        if (phone.factoryReset) phone.factoryReset(); else { phone.provisioned = false; phone.dss = []; phone.provUrl = ''; }
        logged = false; tab = 'status'; draw(); S.emit('yw-reset');
      } }, 'Réinitialiser aux paramètres d’usine')));
  }
  const cleanU = (u) => String(u || '').trim().toLowerCase().replace(/\/+$/, '');
  let refreshPhone = () => null;
  function draw() {
    if (!logged) return put(el, head(), login());
    const u = pbx.regOf(phone);
    const body = tab === 'status'
      ? h('div', { class: 'ews-sec' }, h('h3', {}, 'État'), kv([['Modèle', phone.model], ['Adresse MAC', phone.mac], ['Adresse IP', phone.curIp ? phone.curIp() : phone.ip], ['Firmware', phone.fw || '96.86.0.70'], ['Provisioning', phone.provisioned ? `✔ ${phone.provUrl || 'serveur Wazo'}` : '—'], ['Compte 1', u ? `✔ ${u.ext}@${phone.account.server || pbx.host} : enregistré` : '✕ non enregistré']]))
      : tab === 'account' ? account()
        : tab === 'network' ? network()
          : tab === 'dss' ? dss()
            : tab === 'settings' ? settings()
              : h('div', { class: 'ews-sec' }, h('h3', {}, 'Fonctions'), h('p', {}, 'Rien à régler ici pour cette mission.'));
    put(el, head(), nav(), body);
  }
  draw();
  return { el, reopen() { logged = false; tab = 'status'; draw(); }, refresh: draw, onPhone(fn) { refreshPhone = fn; } };
}

// ===================================================================================
// 4. Le portail web de Wazo (dans Edge). validate = { user(u), group(g), incall(i) } → texte d'erreur ou null.
//    Évènements : wz-page { page }, wz-user-open { user }, wz-user-created { user }, wz-user-bad { err },
//    wz-line-see { user }, wz-device-linked { user, mac }, wz-vm-saved { user }, wz-group-saved { group }, wz-group-bad,
//    wz-incall-saved { incall }, wz-trunk-saved { ok }
// ===================================================================================
const WZ_NAV = [['home', '🏠', 'Tableau de bord'], ['users', '👤', 'Utilisateurs'], ['devices', '☎️', 'Appareils'], ['groups', '👥', 'Groupes d’appel'], ['incalls', '📲', 'Appels entrants'], ['ivrs', '🎙️', 'Menus vocaux'], ['schedules', '🕘', 'Horaires'], ['sounds', '🔊', 'Sons'], ['outcalls', '📤', 'Appels sortants'], ['trunks', '☁️', 'Lignes opérateur (trunks)'], ['cdr', '📊', 'Journal des appels']];
const DAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const CODECS = ['G.711 (alaw)', 'G.729', 'Opus', 'G.722'];
const TRUNK_ERR = { dns: '● Échec : serveur introuvable', auth: '● Échec : authentification refusée' };
const STRATS = ['Sonner tous en même temps', 'Chacun son tour (linéaire)', 'Au hasard'];
const genSecret = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
const genUser = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.floor(Math.random() * 23)]).join('');

export function wazoPortal({ S, pbx, validate = {}, services = [], hide = [] }) {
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
        [...pbx.users].sort((a, b) => a.ext - b.ext).map((u) => row('u5', [fullName(u) + (u.dnd ? ' 🔕' : '') + (u.fwd?.always ? ' ↪️' : ''), u.service, String(u.ext), lineState(u), u.vm ? '✔' : '—'], () => { cur = u.id; page = 'user'; utab = 'general'; S.emit('wz-user-open', { user: u }); draw(); })))];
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
    if (utab === 'general') {
      const ext = input(String(u.ext), { inputmode: 'numeric', 'aria-label': 'Numéro interne' });
      const svc = services.length ? sel(services.map((s) => [s, s]), u.service) : null;
      const msg = err();
      const saveGen = () => {
        const x = num(ext.value), s = svc ? svc.value : u.service;
        if (!/^\d{3,4}$/.test(x)) { msg.textContent = 'Le numéro interne doit être fait de 3 ou 4 chiffres.'; return; }
        const taken = (pbx.userByExt(x) !== u && pbx.userByExt(x)) || pbx.groupByExt(x);
        if (taken) { msg.textContent = `Le numéro ${x} est déjà utilisé (${taken.first ? fullName(taken) : `groupe ${taken.name}`}).`; S.emit('wz-user-bad', { err: 'taken', ext: x }); return; }
        const bad = validate.edit?.({ ...u, ext: x, service: s });
        if (bad) { msg.textContent = bad; S.emit('wz-user-bad', { err: bad }); return; }
        const old = u.ext; u.ext = x; u.service = s; S.emit('wz-user-saved', { user: u, old }); draw();
      };
      body = [h('div', { class: 'wz-kv' }, ...[['Prénom', u.first], ['Nom', u.last]].flatMap(([k, x]) => [h('span', {}, k), h('b', {}, String(x))])),
      h('div', { class: 'wz-form' }, svc ? field('Service', svc) : null, field('Numéro interne', ext, 'Contexte : Interne (default)')), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: saveGen }, 'Enregistrer'), h('button', { class: 'wz-btn danger', type: 'button', onclick: () => {
        put(main, h('h2', {}, `Supprimer ${fullName(u)} ?`), h('p', {}, 'Sa ligne SIP est supprimée et son téléphone est libéré. Ses messages vocaux sont effacés.'),
          h('div', { class: 'brow' }, h('button', { class: 'wz-btn danger', type: 'button', onclick: () => {
            pbx.users.splice(pbx.users.indexOf(u), 1);
            pbx.groups.forEach((g) => { g.members = g.members.filter((id) => id !== u.id); if (g.fallback === `vm:${u.id}`) g.fallback = ''; });
            cur = null; page = 'users'; draw(); S.emit('wz-user-deleted', { user: u });
          } }, 'Oui, supprimer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => draw() }, 'Annuler')));
      } }, '🗑 Supprimer l’utilisateur'))];
    } else if (utab === 'line') {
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
      const fw = u.fwd || {};
      const f = { always: input(fw.always || '', { inputmode: 'numeric' }), busy: input(fw.busy || '', { inputmode: 'numeric' }), noanswer: input(fw.noanswer || '', { inputmode: 'numeric' }), dnd: h('input', { type: 'checkbox', checked: !!u.dnd }) };
      const msg = err();
      body = [h('p', {}, 'Renvoyer les appels de cet utilisateur vers un autre numéro. Laisse vide pour « pas de renvoi ».'),
        h('div', { class: 'wz-form' }, field('Renvoi immédiat (toujours)', f.always, 'Le téléphone ne sonne plus du tout : tout part vers ce numéro.'), field('Renvoi si occupé', f.busy), field('Renvoi si pas de réponse', f.noanswer)),
        h('label', { class: 'wcheck' }, f.dnd, ' Ne pas déranger (le téléphone ne sonne plus)'), msg,
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => {
          const val = { always: num(f.always.value), busy: num(f.busy.value), noanswer: num(f.noanswer.value) };
          if (Object.values(val).some((x) => x && !/^\d{2,10}$/.test(x))) { msg.textContent = 'Un renvoi doit être un numéro (chiffres seulement).'; return; }
          if (Object.values(val).includes(String(u.ext))) { msg.textContent = 'On ne peut pas renvoyer un poste vers lui-même.'; return; }
          u.fwd = val; u.dnd = f.dnd.checked; S.emit('wz-fwd-saved', { user: u, fwd: val, dnd: u.dnd }); draw();
        } }, 'Enregistrer'))];
    }
    return [h('div', { class: 'wz-h' }, h('button', { class: 'wz-btn', type: 'button', onclick: () => go('users') }, '‹ Utilisateurs'), h('h2', {}, `${fullName(u)} · ${u.ext}`)), tabs, h('div', { class: 'wz-sec' }, body)];
  }
  function devices() {
    return [h('h2', {}, 'Appareils'), h('p', { class: 'wz-mut' }, 'Les téléphones qui se sont présentés au serveur.'), pbx.provUrl ? h('p', {}, 'URL de provisioning (à donner aux téléphones) : ', h('code', {}, pbx.provUrl)) : null,
      h('div', { class: 'wz-list' }, row('head u5', ['Adresse MAC', 'Modèle', 'Firmware', 'Associé à', 'État']),
        pbx.devices.map((d) => { const u = pbx.users.find((x) => x.line?.device === d.mac); return row('u5', [h('code', {}, d.mac), d.model, d.fw || '96.86.0.70', u ? fullName(u) : '—', u && pbx.lineUp(u) ? h('span', { class: 'wz-ok' }, '● Connecté') : h('span', { class: 'wz-bad' }, '● Non connecté')]); }))];
  }
  function groups() {
    if (form) return groupForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Groupes d’appel'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-group-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, 'Un groupe = un numéro qui fait sonner plusieurs personnes.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Numéro', 'Membres', 'Si personne ne répond']),
        pbx.groups.length ? pbx.groups.map((g) => row('u4', [g.name, String(g.ext), g.members.map((id) => uById(id)?.first).join(', ') || '—', fbLabel(g.fallback)], () => { form = g; draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun groupe.'))];
  }
  const fbLabel = (fb) => pbx.destLabel(fb);
  // Toutes les destinations possibles d'un appel (pour les listes déroulantes).
  const destOpts = ({ none = true, users = true } = {}) => [
    ...(none ? [['', 'Raccrocher']] : []),
    ...pbx.groups.map((g) => [`group:${g.ext}`, `Groupe ${g.name} (${g.ext})`]),
    ...pbx.ivrs.map((m) => [`ivr:${m.ext}`, `Menu vocal ${m.name} (${m.ext})`]),
    ...(users ? pbx.users.slice().sort((a, b) => a.ext - b.ext).map((u) => [`user:${u.id}`, `Utilisateur ${fullName(u)} (${u.ext})`]) : []),
    ...pbx.users.filter((u) => u.vm).map((u) => [`vm:${u.id}`, `Messagerie de ${fullName(u)}`]),
    ...pbx.sounds.map((s) => [`sound:${s}`, `Message « ${s} », puis raccrocher`]),
  ];
  function groupForm(g) {
    const f = { name: input(g?.name || ''), ext: input(g ? String(g.ext) : '', { inputmode: 'numeric' }), strategy: sel(STRATS.map((s) => [s, s]), g?.strategy || STRATS[0]), ring: input(String(g?.ring || 20), { inputmode: 'numeric' }),
      fallback: sel(destOpts().filter(([d]) => d !== `group:${g?.ext}`), g?.fallback || '') };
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
  const destLabel = (d) => pbx.destLabel(d);
  function incalls() {
    if (form) return incallForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Appels entrants'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-incall-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, 'Pour chaque numéro public (SDA), où envoyer l’appel quand il arrive de l’extérieur.'),
      h('div', { class: 'wz-list' }, row('head u3', ['Numéro public (SDA)', 'Destination', 'Horaire']),
        pbx.incalls.length ? pbx.incalls.map((i) => row('u3', [i.did, destLabel(i.dest), i.schedule || '— (toujours ouvert)'], () => { form = i; S.emit('wz-incall-open', { incall: i }); draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun appel entrant.'))];
  }
  function incallForm(i) {
    const used = pbx.incalls.filter((x) => x !== i).map((x) => num(x.did));
    const did = sel(pbx.dids.filter((d) => !used.includes(num(d))).map((d) => [d, d]), i?.did || '');
    const dest = sel(destOpts({ none: false }), i?.dest || '');
    const sched = sel([['', '— aucun (toujours ouvert)'], ...pbx.schedules.map((s) => [s.name, s.name])], i?.schedule || '');
    const msg = err();
    function save() {
      if (!did.value) { msg.textContent = 'Choisis un numéro.'; return; }
      const val = { did: did.value, dest: dest.value, schedule: sched.value || null };
      const bad = validate.incall?.(val);
      if (bad) { msg.textContent = bad; return; }
      if (i) Object.assign(i, val); else pbx.incalls.push(val);
      form = null; draw();
      S.emit('wz-incall-saved', { incall: i || val });
    }
    return [h('h2', {}, i ? 'Modifier l’appel entrant' : 'Ajouter un appel entrant'),
      h('div', { class: 'wz-form' }, field('Numéro public (SDA)', did, 'Les numéros que l’opérateur nous a donnés.'), field('Destination', dest), field('Horaire', sched, 'En dehors de l’horaire, l’appel va à la destination « fermé » de l’horaire.')), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  function trunks() {
    const t = pbx.trunk;
    if (form === 'trunk') {
      t.codecs ||= ['G.711 (alaw)', 'G.729'];
      const f = { host: input(t.host), user: input(t.user), secret: input(t.secret, { type: 'password' }), cid: sel([['', '— celui de l’opérateur'], ...pbx.dids.map((d) => [d, d])], t.callerid || '') };
      const cod = CODECS.map((c) => ({ c, box: h('input', { type: 'checkbox', checked: t.codecs.includes(c) }) }));
      const first = sel(CODECS.map((c) => [c, c]), t.codecs[0]);
      const msg = err();
      return [h('h2', {}, `Ligne opérateur « ${t.name} »`),
        h('div', { class: 'wz-form' }, field('Serveur de l’opérateur', f.host), field('Identifiant', f.user), field('Mot de passe', f.secret), field('Numéro présenté', f.cid, 'Le numéro que voient les personnes qu’on appelle.')),
        h('h3', {}, 'Codecs (langues de la voix)'), h('div', { class: 'wz-checks' }, cod.map(({ c, box }) => h('label', { class: 'wcheck' }, box, ` ${c}`))), field('Codec préféré', first), msg,
        h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: async () => {
          const codecs = cod.filter((x) => x.box.checked).map((x) => x.c);
          if (!codecs.length) { msg.textContent = 'Il faut au moins un codec.'; return; }
          if (!codecs.includes(first.value)) { msg.textContent = 'Le codec préféré doit être coché.'; return; }
          Object.assign(t, { host: f.host.value.trim(), user: f.user.value.trim(), secret: f.secret.value, callerid: f.cid.value, codecs: [first.value, ...codecs.filter((c) => c !== first.value)] });
          put(main, h('p', { class: 'wz-mut' }, '⏳ Connexion à l’opérateur…')); await wait(1000);
          form = null; draw(); S.emit('wz-trunk-saved', { ok: pbx.trunkOk(), state: pbx.trunkState(), trunk: t });
        } }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
    }
    return [h('h2', {}, 'Lignes opérateur (trunks)'), h('p', { class: 'wz-mut' }, 'La « ligne » qui relie Wazo à l’opérateur, pour appeler l’extérieur.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Serveur', 'Identifiant', 'État']),
        row('u4', [t.name, t.host, t.user, pbx.trunkOk() ? h('span', { class: 'wz-ok' }, '● Enregistré') : h('span', { class: 'wz-bad' }, TRUNK_ERR[pbx.trunkState()])], () => { form = 'trunk'; S.emit('wz-trunk-open'); draw(); })),
      pbx.trunkOk() ? null : h('p', { class: 'wz-mut' }, pbx.trunkState() === 'dns' ? `Wazo n’arrive pas à joindre « ${t.host} » : le nom n’existe pas, ou le serveur est injoignable.` : 'L’opérateur répond « 403 Forbidden » : il refuse l’identifiant ou le mot de passe.'),
      h('p', { class: 'wz-mut' }, `Numéro présenté : ${t.callerid || 'celui de l’opérateur'} · Codecs : ${(t.codecs || ['G.711 (alaw)', 'G.729']).join(', ')}`)];
  }
  // ----- Appels sortants -----
  function outcalls() {
    const o = pbx.out;
    const f = { emergency: h('input', { type: 'checkbox', checked: o.emergency }), premium: h('input', { type: 'checkbox', checked: o.blockPremium }) };
    return [h('h2', {}, 'Appels sortants'), h('p', { class: 'wz-mut' }, 'Les règles pour appeler l’extérieur : par où passent les appels, et ce qui est interdit.'),
      h('div', { class: 'wz-list' }, row('head u3', ['Règle', 'Numéros', 'Ligne']), row('u3', ['France', '0 + 9 chiffres', pbx.trunk.name]), row('u3', ['Urgences', '15, 17, 18, 112, 114', o.emergency ? pbx.trunk.name : '⛔ bloqué']), row('u3', ['Surtaxés', '089…', o.blockPremium ? '⛔ bloqué' : pbx.trunk.name])),
      h('label', { class: 'wcheck' }, f.emergency, ' Autoriser les numéros d’urgence (obligatoire !)'), h('label', { class: 'wcheck' }, f.premium, ' Bloquer les numéros surtaxés (089…)'),
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { o.emergency = f.emergency.checked; o.blockPremium = f.premium.checked; S.emit('wz-out-saved', { out: { ...o } }); draw(); } }, 'Enregistrer'))];
  }
  // ----- Sons (messages enregistrés) -----
  function sounds() {
    const files = (pbx.uploads || [['fermeture-mai.wav', 'WAV · 8 kHz · mono'], ['attente-musique.mp3', 'MP3 · 44 kHz · stéréo'], ['accueil-2027.wav', 'WAV · 8 kHz · mono']]).filter(([n]) => !pbx.sounds.includes(n));
    const pick = sel(files.map(([n, d]) => [n, `${n} (${d})`]), files[0]?.[0] || '');
    const msg = err();
    return [h('h2', {}, 'Sons'), h('p', { class: 'wz-mut' }, 'Les messages que Wazo fait écouter : accueil, fermeture, attente. Format accepté : WAV, 8 kHz, mono.'),
      h('div', { class: 'wz-list' }, row('head u2', ['Fichier', 'Utilisé par']), pbx.sounds.map((s) => row('u2', [s, [...pbx.ivrs.filter((m) => m.sound === s).map((m) => `menu ${m.name}`), ...pbx.schedules.filter((x) => x.closedDest === `sound:${s}`).map((x) => `horaire ${x.name}`)].join(', ') || '—']))),
      files.length ? [h('h3', {}, 'Téléverser un fichier (depuis ton PC)'), field('Fichier', pick), msg, h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: () => {
        if (/\.mp3$/.test(pick.value)) { msg.textContent = 'Format refusé : Wazo attend un fichier WAV, 8 kHz, mono.'; S.emit('wz-sound-bad', { file: pick.value }); return; }
        pbx.sounds.push(pick.value); S.emit('wz-sound-added', { file: pick.value }); draw();
      } }, '⬆ Téléverser'))] : null];
  }
  // ----- Menus vocaux (SVI) -----
  function ivrs() {
    if (form) return ivrForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Menus vocaux'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-ivr-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, '« Tapez 1 pour…, tapez 2 pour… » : chaque touche envoie l’appel quelque part.'),
      h('div', { class: 'wz-list' }, row('head u3', ['Nom', 'Numéro', 'Touches']),
        pbx.ivrs.length ? pbx.ivrs.map((m) => row('u3', [m.name, String(m.ext), Object.entries(m.choices).map(([k, d]) => `${k} › ${destLabel(d)}`).join(' · ') || '—'], () => { form = m; S.emit('wz-ivr-open', { ivr: m }); draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun menu vocal.'))];
  }
  function ivrForm(m) {
    const f = { name: input(m?.name || ''), ext: input(m ? String(m.ext) : '', { inputmode: 'numeric' }), sound: sel([['', '— aucun —'], ...pbx.sounds.map((s) => [s, s])], m?.sound || ''), timeout: sel(destOpts(), m?.timeout || '') };
    const keys = ['1', '2', '3', '4', '9', '0'].map((k) => ({ k, s: sel(destOpts(), m?.choices[k] || '') }));
    const msg = err();
    function save() {
      const val = { name: f.name.value.trim(), ext: num(f.ext.value), sound: f.sound.value, timeout: f.timeout.value, choices: Object.fromEntries(keys.filter((x) => x.s.value).map((x) => [x.k, x.s.value])) };
      if (!val.name) { msg.textContent = 'Donne un nom au menu.'; return; }
      if (!/^\d{3,4}$/.test(val.ext)) { msg.textContent = 'Le numéro doit être fait de 3 ou 4 chiffres.'; return; }
      const taken = pbx.userByExt(val.ext) || pbx.groupByExt(val.ext) || pbx.ivrs.find((x) => x !== m && String(x.ext) === val.ext);
      if (taken) { msg.textContent = `Le numéro ${val.ext} est déjà utilisé.`; return; }
      const bad = validate.ivr?.(val);
      if (bad) { msg.textContent = bad; S.emit('wz-ivr-bad', { err: bad }); return; }
      if (m) { const old = String(m.ext); Object.assign(m, val); pbx.incalls.forEach((i) => { if (i.dest === `ivr:${old}`) i.dest = `ivr:${m.ext}`; }); } else pbx.ivrs.push(val);
      form = null; draw(); S.emit('wz-ivr-saved', { ivr: m || val });
    }
    return [h('h2', {}, m ? `Menu vocal « ${m.name} »` : 'Ajouter un menu vocal'),
      h('div', { class: 'wz-form' }, field('Nom', f.name), field('Numéro', f.ext), field('Message d’accueil', f.sound, 'Le son joué : « Bienvenue… tapez 1 pour… »')),
      h('h3', {}, 'Touches'), h('div', { class: 'wz-form' }, keys.map(({ k, s }) => field(`Touche ${k}`, s))), field('Si aucune touche (ou mauvaise touche)', f.timeout), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  // ----- Horaires -----
  function schedules() {
    if (form) return schedForm(form === 'add' ? null : form);
    return [h('div', { class: 'wz-h' }, h('h2', {}, 'Horaires'), h('button', { class: 'wz-btn primary', type: 'button', onclick: () => { form = 'add'; S.emit('wz-sched-add'); draw(); } }, '＋ Ajouter')),
      h('p', { class: 'wz-mut' }, 'Quand l’entreprise est ouverte. En dehors, l’appel va vers la destination « fermé ».'),
      h('div', { class: 'wz-list' }, row('head u4', ['Nom', 'Ouvert', 'Jours fériés', 'Si fermé']),
        pbx.schedules.length ? pbx.schedules.map((s) => row('u4', [s.name, `${s.days.join(', ')} · ${s.from}–${s.to}`, (s.holidays || []).join(', ') || '—', destLabel(s.closedDest)], () => { form = s; S.emit('wz-sched-open', { sched: s }); draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun horaire.'))];
  }
  function schedForm(s) {
    const f = { name: input(s?.name || ''), from: input(s?.from || '08:30', { 'aria-label': 'De' }), to: input(s?.to || '18:00', { 'aria-label': 'À' }), hol: input((s?.holidays || []).join(', '), { placeholder: 'JJ/MM, JJ/MM…' }), closed: sel(destOpts(), s?.closedDest || '') };
    const days = DAYS.map((d) => ({ d, c: h('input', { type: 'checkbox', checked: s ? s.days.includes(d) : DAYS.indexOf(d) < 5 }) }));
    const msg = err();
    function save() {
      const hol = f.hol.value.split(/[,;\s]+/).filter(Boolean).map((x) => { const m = x.match(/^(\d{1,2})\/(\d{1,2})$/); return m ? `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}` : null; });
      if (hol.includes(null)) { msg.textContent = 'Les jours fériés s’écrivent JJ/MM, séparés par des virgules (ex. 01/05, 08/05).'; return; }
      const tm = (x) => { const m = x.trim().replace('h', ':').match(/^(\d{1,2}):(\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null; };
      const val = { name: f.name.value.trim(), days: days.filter((x) => x.c.checked).map((x) => x.d), from: tm(f.from.value), to: tm(f.to.value), holidays: hol, closedDest: f.closed.value };
      if (!val.name) { msg.textContent = 'Donne un nom à l’horaire.'; return; }
      if (!val.from || !val.to || val.from >= val.to) { msg.textContent = 'Heures au format HH:MM, et l’ouverture avant la fermeture.'; return; }
      const bad = validate.sched?.(val);
      if (bad) { msg.textContent = bad; return; }
      if (s) { const old = s.name; Object.assign(s, val); pbx.incalls.forEach((i) => { if (i.schedule === old) i.schedule = s.name; }); } else pbx.schedules.push(val);
      form = null; draw(); S.emit('wz-sched-saved', { sched: s || val });
    }
    return [h('h2', {}, s ? `Horaire « ${s.name} »` : 'Ajouter un horaire'),
      h('div', { class: 'wz-form' }, field('Nom', f.name), field('Ouverture', f.from), field('Fermeture', f.to)),
      h('h3', {}, 'Jours ouverts'), h('div', { class: 'wz-checks row' }, days.map(({ d, c }) => h('label', { class: 'wcheck' }, c, ` ${d}`))),
      h('div', { class: 'wz-form' }, field('Jours fériés (fermé toute la journée)', f.hol), field('Si fermé, envoyer vers', f.closed)), msg,
      h('div', { class: 'brow' }, h('button', { class: 'wz-btn primary', type: 'button', onclick: save }, 'Enregistrer'), h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, 'Annuler'))];
  }
  // ----- Journal des appels (avec la qualité) -----
  function cdr() {
    if (form) {
      const c = form;
      const q = (v, bad, unit) => h('b', { class: v >= bad ? 'wz-bad' : 'wz-ok' }, `${v} ${unit}`);
      return [h('div', { class: 'wz-h' }, h('button', { class: 'wz-btn', type: 'button', onclick: () => { form = null; draw(); } }, '‹ Journal'), h('h2', {}, `Appel ${c.from} › ${c.to}`)),
        h('div', { class: 'wz-kv' }, h('span', {}, 'Date'), h('b', {}, c.time), h('span', {}, 'Durée'), h('b', {}, c.dur), h('span', {}, 'Codec'), h('b', {}, c.codec),
          h('span', {}, 'Paquets perdus'), q(c.loss, 2, '%'), h('span', {}, 'Gigue'), q(c.jitter, 30, 'ms'), h('span', {}, 'Latence (aller)'), q(c.rtt, 150, 'ms'),
          h('span', {}, 'Voix reçue (RTP)'), h('b', { class: c.oneWay ? 'wz-bad' : 'wz-ok' }, c.oneWay ? `seulement dans un sens (${c.oneWay})` : 'dans les deux sens'), h('span', {}, 'Note (MOS)'), h('b', { class: c.mos < 3.6 ? 'wz-bad' : 'wz-ok' }, `${c.mos} / 5`)),
        h('p', { class: 'wz-mut' }, 'Repères : perte < 1 %, gigue < 30 ms, latence < 150 ms. MOS 4 et plus = très bien, moins de 3,6 = les gens se plaignent.')];
    }
    return [h('h2', {}, 'Journal des appels'), h('p', { class: 'wz-mut' }, 'Les derniers appels. Touche un appel pour voir sa qualité.'),
      h('div', { class: 'wz-list' }, row('head u4', ['Date', 'De › Vers', 'Durée', 'Note']),
        pbx.cdr.length ? pbx.cdr.map((c) => row('u4', [c.time, `${c.from} › ${c.to}`, c.dur, h('span', { class: c.mos < 3.6 ? 'wz-bad' : 'wz-ok' }, `${c.mos} / 5`)], () => { form = c; S.emit('wz-cdr-open', { call: c }); draw(); })) : h('div', { class: 'wz-empty' }, 'Aucun appel.'))];
  }
  function draw() {
    put(navEl, WZ_NAV.filter(([k]) => !(hide || []).includes(k)).map(([k, ic, t]) => h('button', { type: 'button', class: (page === k || (page === 'user' && k === 'users')) ? 'on' : '', title: t, onclick: () => go(k) }, h('span', {}, ic), h('small', {}, t))));
    put(main, { home, users, user, devices, groups, incalls, trunks, outcalls, sounds, ivrs, schedules, cdr }[page]());
  }
  el.append(h('div', { class: 'wz-top' }, h('span', { class: 'wz-logo' }, 'W'), h('b', {}, 'Wazo'), h('span', { class: 'wz-mut' }, pbx.host), h('span', { class: 'wz-who' }, '👤 technicien')), h('div', { class: 'wz-main' }, navEl, main));
  draw();
  return { el, refresh: draw, go };
}

// ===================================================================================
// 5. Un portable (pour appeler l'entreprise depuis l'extérieur, comme un client).
//    Évènements : mob-call { num, answer, res }
// ===================================================================================
// whens = [[libellé, { day, time, date }]] : pour tester les horaires, on choisit le moment de l'appel.
export function mobile({ S, pbx, owner = 'Ton portable', whens = null }) {
  let digits = '', busy = false, when = whens ? whens[0][1] : null;
  const disp = h('div', { class: 'mob-num' });
  const log = h('div', { class: 'mob-log' });
  const ask = h('div', { class: 'mob-ask' });
  const whenSel = whens ? h('select', { class: 'win-in mob-when', 'aria-label': 'Moment de l’appel', onchange: (e) => { when = whens[+e.target.value][1]; S.emit('mob-when', { when }); } }, whens.map(([t], i) => h('option', { value: i }, `🗓️ ${t}`))) : null;
  const draw = () => { disp.textContent = digits || 'Compose un numéro'; };
  const choice = (q, opts) => new Promise((res) => put(ask, h('p', {}, q), opts.map(([t, val, primary]) => h('button', { type: 'button', class: 'wz-btn' + (primary ? ' primary' : ''), onclick: () => res(val) }, t))));
  async function call() {
    if (busy || !digits) return;
    busy = true; put(ask); put(log, h('p', {}, `📞 Appel vers ${digits}${whens ? ` (${whens.find((w) => w[1] === when)[0]})` : ''}…`));
    const choose = await choice('Pour le test, que se passe-t-il à l’entreprise ?', [['🙋 Quelqu’un décroche', true, true], ['🙈 Personne ne décroche', false]]);
    put(ask);
    let r = pbx.incoming(digits, choose, { when });
    if (r.askKey) {
      for (const [ic, t] of r.steps) { await wait(500); log.append(h('p', {}, `${ic} ${t}`)); }
      const key = await choice('🎙️ Le menu vocal parle. Quelle touche tapes-tu ?', [...['1', '2', '3', '4', '9', '0'].map((k) => [k, k]), ['(aucune)', '']]);
      put(ask); put(log, h('p', {}, `📞 Appel vers ${digits}… touche ${key || '(aucune)'}`));
      r = pbx.incoming(digits, choose, { when, key });
    }
    for (const [ic, t] of r.steps) { await wait(600); log.append(h('p', {}, `${ic} ${t}`)); }
    busy = false;
    S.emit('mob-call', { num: num(digits), answer: choose, when, res: r });
  }
  const pad = h('div', { class: 'mob-pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => h('button', { type: 'button', onclick: () => { if (!busy) { digits += k; draw(); } } }, k)));
  draw();
  const el = h('div', { class: 'mob' }, h('div', { class: 'mob-screen' }, h('small', {}, `📱 ${owner} · 4G`), whenSel, disp, pad,
    h('div', { class: 'mob-act' }, h('button', { type: 'button', class: 'mob-del', onclick: () => { if (!busy) { digits = digits.slice(0, -1); draw(); } } }, '⌫'), h('button', { type: 'button', class: 'mob-call', onclick: call }, '📞')), ask, log));
  return { el };
}
