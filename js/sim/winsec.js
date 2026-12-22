// Les applis « sécurité » d'un PC Windows : Sécurité Windows (antivirus, pare-feu), la console
// « Pare-feu Windows Defender avec fonctions avancées » (wf.msc), le client WireGuard et un lecteur de courrier
// pour repérer l'hameçonnage. Tout est inventé.
import { h } from '../ui.js';
import { winFrame } from './win.js';

const shield = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1l6 2.5V8c0 3.3-2.6 6-6 7-3.4-1-6-3.7-6-7V3.5z" fill="#0b6fc6"/><path d="M5 8l2 2 4-4" stroke="#fff" stroke-width="1.6" fill="none"/></svg>';
const wall = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="12" fill="#c0503a"/><path d="M1 6h14M1 10h14M5 2v4M10 6v4M5 10v4M12 10v4M8 2v4" stroke="#f4d6cf" stroke-width="1"/></svg>';
const wgIco = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#88171a"/><path d="M5 9c1-3 5-4 6-1M6 11c2 1 4 0 5-2" stroke="#fff" stroke-width="1.4" fill="none"/></svg>';
const mailIco = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="10" rx="1" fill="#0f6cbd"/><path d="M1.5 4l6.5 5 6.5-5" stroke="#fff" stroke-width="1.2" fill="none"/></svg>';
export const SEC_ICONS = { shield, wall, wg: wgIco, mail: mailIco };

const PROFILES = [['domain', 'Réseau avec domaine'], ['private', 'Réseau privé'], ['public', 'Réseau public']];

// ---------- Sécurité Windows ----------
export function winSecurity({ S, pc, openWf }) {
  let page = 'home', toast = '', scanning = false;
  const body = h('div', { class: 'win-body wsec' });
  const say = (t) => { toast = t; draw(); };
  const tile = (id, ico, t, ok, sub) => h('button', { class: 'wsec-tile', type: 'button', onclick: () => go(id) }, h('span', { class: 'wsec-ico' }, ico), h('b', {}, t), h('small', { class: ok ? 'ok' : 'bad' }, ok ? '✓ Aucune action requise.' : `⚠ ${sub}`));
  function go(p) { page = p; toast = ''; draw(); S.emit('wsec-page', { page: p }); }
  const fwOk = () => pc.fw[pc.net];
  const avOk = () => pc.av !== 'Defender' || (pc.rt && !pc.defs.old && !pc.threats.length);
  function draw() {
    const nav = h('div', { class: 'wsec-nav' }, [['home', '⌂ Accueil'], ['virus', '🛡 Virus et menaces'], ['account', '👤 Protection du compte'], ['firewall', '📶 Pare-feu et réseau'], ['device', '💻 Sécurité de l’appareil']].map(([id, t]) => h('button', { type: 'button', class: page === id ? 'on' : '', onclick: () => go(id) }, t)));
    let main;
    if (page === 'home') main = [h('h2', {}, 'La sécurité en un coup d’œil'), h('p', { class: 'wsec-help' }, 'Regarde ce qui se passe avec la sécurité et l’intégrité de ton appareil, et agis si besoin.'),
      h('div', { class: 'wsec-tiles' }, tile('virus', '🛡', 'Protection contre les virus et menaces', avOk(), pc.threats.length ? 'Menaces détectées.' : !pc.rt ? 'La protection en temps réel est désactivée.' : 'Les définitions sont obsolètes.'),
        tile('account', '👤', 'Protection du compte', true), tile('firewall', '📶', 'Pare-feu et protection du réseau', fwOk(), 'Le pare-feu est désactivé sur le réseau actif.'), tile('device', '💻', 'Sécurité de l’appareil', true))];
    else if (page === 'virus') main = virus();
    else if (page === 'firewall') main = firewall();
    else if (page === 'account') main = [h('h2', {}, 'Protection du compte'), h('p', {}, '✓ Windows Hello : connexion par code PIN configurée.'), h('p', {}, '✓ Verrouillage dynamique : désactivé (facultatif).')];
    else main = [h('h2', {}, 'Sécurité de l’appareil'), h('p', {}, '✓ Isolation du noyau : activée.'), h('p', {}, '✓ Processeur de sécurité (TPM 2.0) : OK.'), h('p', {}, '✓ Démarrage sécurisé : activé.')];
    body.replaceChildren(nav, h('div', { class: 'wsec-main' }, toast ? h('div', { class: 'wsec-toast' }, toast) : null, ...[].concat(main)));
  }
  function virus() {
    if (pc.av !== 'Defender') return [h('h2', {}, 'Protection contre les virus et menaces'),
      h('div', { class: 'wsec-card' }, h('b', {}, `${pc.av} est activé.`), h('p', {}, `Ton appareil est protégé par ${pc.av}. L’Antivirus Microsoft Defender est en mode passif : il laisse la place.`), h('p', { class: 'wsec-help' }, 'Deux antivirus actifs en même temps se gênent : un seul doit être le « fournisseur actif ».')),
      h('button', { class: 'wsec-btn', type: 'button', onclick: () => { say(`${pc.av} se gère depuis sa console, pas ici.`); S.emit('wsec-open-av', { av: pc.av }); } }, `Ouvrir l’application ${pc.av}`)];
    const hist = pc.hist.map((x) => h('div', { class: 'wsec-hist' },
      h('div', {}, h('b', {}, x.name), h('small', {}, ` · ${x.sev} · ${x.date}`)), h('div', { class: 'mono' }, x.path), h('div', {}, `État : ${x.state}`),
      x.state === 'Mis en quarantaine' ? h('div', { class: 'wsec-acts' },
        h('button', { class: 'wsec-btn', type: 'button', onclick: () => { x.state = 'Supprimé'; say(`✓ « ${x.name} » supprimé du PC.`); S.emit('wsec-hist', { action: 'remove', name: x.name }); } }, 'Supprimer'),
        h('button', { class: 'wsec-btn', type: 'button', onclick: () => { x.state = 'Restauré'; say(`⚠ « ${x.name} » remis sur le PC.`); S.emit('wsec-hist', { action: 'restore', name: x.name }); } }, 'Restaurer'),
        h('button', { class: 'wsec-btn', type: 'button', onclick: () => { x.state = 'Autorisé'; say(`⚠ « ${x.name} » autorisé : il ne sera plus détecté.`); S.emit('wsec-hist', { action: 'allow', name: x.name }); } }, 'Autoriser sur l’appareil')) : null));
    const scan = (kind) => () => {
      if (scanning) return;
      scanning = true; say(kind === 'offline' ? 'Le PC va redémarrer pour l’analyse hors ligne (environ 15 min)…' : `Analyse ${kind === 'rapide' ? 'rapide' : 'complète'} en cours…`);
      setTimeout(() => {
        scanning = false;
        const found = pc.scanFinds?.length || 0;
        (pc.scanFinds || []).forEach((f) => pc.hist.unshift({ ...f, state: 'Mis en quarantaine' }));
        pc.scanFinds = [];
        pc.threats = [];
        say(found ? `⚠ ${found} menace(s) trouvée(s) et mise(s) en quarantaine. Regarde l’historique de protection.` : '✓ Aucune menace actuelle. Dernière analyse : à l’instant.');
        S.emit('wsec-scan', { kind, found });
      }, 600);
    };
    const t = (k, label, help) => h('label', { class: 'wsec-sw' }, h('input', { type: 'checkbox', checked: !!pc[k], onchange: (e) => { pc[k] = e.target.checked; draw(); S.emit('wsec-toggle', { what: k, on: pc[k] }); } }), h('span', {}, h('b', {}, label), h('small', {}, ` ${help}`)));
    return [h('h2', {}, 'Protection contre les virus et menaces'),
      h('div', { class: 'wsec-card' }, h('b', {}, 'Menaces actuelles'), pc.threats.length ? h('p', { class: 'bad' }, `⚠ ${pc.threats.length} menace(s) détectée(s). Lance une analyse.`) : h('p', {}, 'Aucune menace actuelle.'),
        h('div', { class: 'wsec-acts' }, h('button', { class: 'wsec-btn primary', type: 'button', onclick: scan('rapide') }, 'Analyse rapide'), h('button', { class: 'wsec-btn', type: 'button', onclick: scan('complete') }, 'Analyse complète'), h('button', { class: 'wsec-btn', type: 'button', onclick: scan('offline') }, 'Analyse hors ligne'))),
      h('div', { class: 'wsec-card' }, h('b', {}, 'Paramètres de protection'), t('rt', 'Protection en temps réel', '(surveille chaque fichier ouvert)'), t('cloud', 'Protection fournie par le cloud', '(avis des serveurs Microsoft)'), t('tamper', 'Protection contre les falsifications', '(empêche un virus de couper l’antivirus)')),
      h('div', { class: 'wsec-card' }, h('b', {}, 'Mises à jour de la protection'), h('p', { class: pc.defs.old ? 'bad' : '' }, `Renseignements de sécurité : version ${pc.defs.ver} · ${pc.defs.date}${pc.defs.old ? ' (obsolètes)' : ''}`),
        h('button', { class: 'wsec-btn', type: 'button', onclick: () => { pc.defs = { ver: '1.443.27.0', date: '22/12/2026 08:12', old: false }; say('✓ Renseignements de sécurité à jour.'); S.emit('wsec-update', {}); } }, 'Rechercher des mises à jour')),
      h('div', { class: 'wsec-card' }, h('b', {}, 'Historique de protection'), hist.length ? hist : h('p', {}, 'Aucun élément récent.'))];
  }
  function firewall() {
    return [h('h2', {}, 'Pare-feu et protection du réseau'), h('p', { class: 'wsec-help' }, 'Qui et quoi peut accéder à ton appareil depuis le réseau.'),
      ...PROFILES.map(([k, t]) => h('div', { class: 'wsec-card' + (pc.net === k ? ' active' : '') },
        h('b', {}, t, pc.net === k ? h('small', {}, ' (actif)') : null),
        h('label', { class: 'wsec-sw' }, h('input', { type: 'checkbox', checked: pc.fw[k], onchange: (e) => { pc.fw[k] = e.target.checked; say(pc.fw[k] ? `✓ Pare-feu activé pour : ${t}.` : `⚠ Pare-feu désactivé pour : ${t}.`); S.emit('wsec-fw', { profile: k, on: pc.fw[k] }); } }), h('span', {}, `Pare-feu Microsoft Defender : ${pc.fw[k] ? 'activé' : 'désactivé'}`)))),
      h('div', { class: 'wsec-links' }, h('button', { class: 'wsec-link', type: 'button', onclick: () => { S.emit('wsec-advanced'); openWf?.('wsec'); } }, 'Paramètres avancés'), h('span', { class: 'wsec-help' }, ' (les règles du pare-feu)'))];
  }
  draw();
  return { id: 'winsec', title: 'Sécurité Windows', short: 'Sécurité Windows', icon: shield, el: winFrame({ title: 'Sécurité Windows', icon: shield, body }), search: ['sécurité', 'securite', 'sécurité windows', 'defender', 'antivirus', 'pare-feu'], top: true, onOpen: () => { page = 'home'; toast = ''; draw(); }, go };
}

// ---------- Pare-feu Windows Defender avec fonctions avancées (wf.msc) ----------
export function wfConsole({ S, pc }) {
  let node = 'root', sel = null, wiz = null, props = null, toast = '';
  const body = h('div', { class: 'win-body wf' });
  const say = (t) => { toast = t; draw(); };
  const tree = () => h('div', { class: 'wf-tree' }, [['root', `Pare-feu Windows Defender — ${pc.name}`], ['in', 'Règles de trafic entrant'], ['out', 'Règles de trafic sortant'], ['monitor', 'Analyse']].map(([id, t], i) => h('button', { type: 'button', class: (node === id ? 'on ' : '') + (i ? 'sub' : ''), onclick: () => { node = id; sel = null; wiz = null; props = null; toast = ''; draw(); S.emit('wf-node', { node: id }); } }, t)));
  const profTxt = (r) => (r.profiles.length === 3 ? 'Tout' : r.profiles.map((p) => ({ domain: 'Domaine', private: 'Privé', public: 'Public' })[p]).join(', '));
  function draw() {
    let mid, acts = [];
    if (wiz) mid = wizard();
    else if (props) mid = propsDlg(props);
    else if (node === 'root') mid = h('div', { class: 'wf-mid' }, h('h3', {}, 'Vue d’ensemble'), ...PROFILES.map(([k, t]) => h('div', { class: 'wf-prof' + (pc.net === k ? ' act' : '') }, h('b', {}, `${t}${pc.net === k ? ' (actif)' : ''}`), h('div', {}, pc.fw[k] ? '✓ Le pare-feu est activé.' : '⚠ Le pare-feu est désactivé.'), h('div', {}, 'Les connexions entrantes qui ne correspondent à aucune règle sont bloquées.'), h('div', {}, 'Les connexions sortantes sont autorisées.'))));
    else if (node === 'monitor') mid = h('div', { class: 'wf-mid' }, h('h3', {}, 'Analyse'), h('p', {}, `Profil actif : ${PROFILES.find((p) => p[0] === pc.net)[1]}`), h('p', {}, `Règles actives en entrée : ${pc.rules.filter((r) => r.dir === 'in' && r.on).length}`));
    else {
      const rows = pc.rules.filter((r) => r.dir === node);
      mid = h('div', { class: 'wf-mid' }, h('h3', {}, node === 'in' ? 'Règles de trafic entrant' : 'Règles de trafic sortant'),
        h('div', { class: 'wf-table' }, h('div', { class: 'wf-tr head' }, h('span', {}, 'Nom'), h('span', {}, 'Profil'), h('span', {}, 'Activée'), h('span', {}, 'Action'), h('span', {}, 'Port local')),
          rows.map((r) => h('button', { type: 'button', class: 'wf-tr' + (sel === r ? ' sel' : '') + (r.on ? '' : ' off'), onclick: () => { sel = r; toast = ''; draw(); S.emit('wf-sel', { name: r.name }); }, ondblclick: () => openProps(r) },
            h('span', {}, r.on ? (r.action === 'Bloquer' ? '⛔ ' : '✅ ') : '○ ', r.name), h('span', {}, profTxt(r)), h('span', {}, r.on ? 'Oui' : 'Non'), h('span', {}, r.action), h('span', { class: 'mono' }, r.port || 'Tout')))));
      acts = [h('b', {}, node === 'in' ? 'Règles de trafic entrant' : 'Règles de trafic sortant'), abtn('Nouvelle règle…', () => { wiz = { step: 'type', dir: node, type: 'Port', proto: 'TCP', port: '', action: 'Autoriser', profiles: ['domain', 'private', 'public'], name: '', prog: '', group: 'Partage de fichiers et d’imprimantes' }; draw(); S.emit('wf-wizard', { dir: node }); })];
      if (sel) acts.push(h('b', {}, sel.name), sel.on ? abtn('Désactiver la règle', () => ruleAct('disable')) : abtn('Activer la règle', () => ruleAct('enable')), abtn('Supprimer', () => ruleAct('delete')), abtn('Propriétés', () => openProps(sel)));
    }
    body.replaceChildren(tree(), h('div', { class: 'wf-center' }, toast ? h('div', { class: 'wsec-toast' }, toast) : null, mid), h('div', { class: 'wf-acts' }, h('small', {}, 'Actions'), ...acts));
  }
  const abtn = (t, fn) => h('button', { type: 'button', class: 'wf-abtn', onclick: fn }, t);
  function ruleAct(a) {
    const r = sel;
    if (a === 'delete') { pc.rules.splice(pc.rules.indexOf(r), 1); sel = null; say(`Règle « ${r.name} » supprimée.`); }
    else { r.on = a === 'enable'; say(`Règle « ${r.name} » ${r.on ? 'activée' : 'désactivée'}.`); }
    S.emit('wf-rule', { action: a, name: r.name, rule: { ...r } });
  }
  function openProps(r) { props = { r, remote: r.remote || 'Toute', ips: r.remote && r.remote !== 'Toute' ? r.remote : '' }; draw(); S.emit('wf-props', { name: r.name }); }
  function propsDlg(p) {
    const any = h('input', { type: 'radio', name: 'wfsc', checked: p.remote === 'Toute' });
    const some = h('input', { type: 'radio', name: 'wfsc', checked: p.remote !== 'Toute' });
    const ips = h('input', { class: 'wf-in mono', value: p.ips, placeholder: 'ex. 192.168.10.0/24 ou 192.168.10.25' });
    const err = h('p', { class: 'wf-err' });
    const ok = () => {
      const v = ips.value.trim();
      if (some.checked && !/^(\d+\.\d+\.\d+\.\d+(\/\d+)?)(\s*,\s*\d+\.\d+\.\d+\.\d+(\/\d+)?)*$/.test(v)) { err.textContent = 'Adresse IP non valide. Exemple : 192.168.10.25 ou 192.168.10.0/24.'; return; }
      p.r.remote = some.checked ? v.replace(/\s+/g, '') : 'Toute'; props = null; say(`Étendue de « ${p.r.name} » : ${p.r.remote === 'Toute' ? 'toute adresse IP' : p.r.remote}.`);
      S.emit('wf-scope', { name: p.r.name, remote: p.r.remote });
    };
    return h('div', { class: 'wf-dlg' }, h('b', {}, `Propriétés de : ${p.r.name}`), h('div', { class: 'wf-tabs' }, h('span', {}, 'Général'), h('span', { class: 'on' }, 'Étendue'), h('span', {}, 'Protocoles et ports')),
      h('p', {}, `Action : ${p.r.action} · Port local : ${p.r.port || 'Tout'} · Profil : ${profTxt(p.r)}`),
      h('b', {}, 'Adresse IP distante'), h('label', { class: 'wf-opt' }, any, ' Toute adresse IP'), h('label', { class: 'wf-opt' }, some, ' Ces adresses IP :'), ips, err,
      h('div', { class: 'wf-bar' }, h('button', { type: 'button', class: 'wsec-btn primary', onclick: ok }, 'OK'), h('button', { type: 'button', class: 'wsec-btn', onclick: () => { props = null; draw(); } }, 'Annuler')));
  }
  const PREDEF = { 'Partage de fichiers et d’imprimantes': 'Partage de fichiers et d’imprimantes (Demande d’écho - Trafic entrant ICMPv4)', 'Bureau à distance': 'Bureau à distance - Mode utilisateur (TCP-Entrée)' };
  function wizard() {
    const w = wiz;
    const steps = w.type === 'Port' ? ['type', 'ports', 'action', 'profile', 'name'] : w.type === 'Programme' ? ['type', 'prog', 'action', 'profile', 'name'] : ['type', 'predef', 'action'];
    const i = steps.indexOf(w.step);
    const err = h('p', { class: 'wf-err' });
    let content;
    const radio = (name, opts, cur, on) => opts.map(([v, t]) => h('label', { class: 'wf-opt' }, h('input', { type: 'radio', name, checked: v === cur, onchange: () => on(v) }), ' ', t));
    if (w.step === 'type') content = [h('b', {}, 'Quel type de règle voulez-vous créer ?'), ...radio('wft', [['Programme', 'Programme — une application précise'], ['Port', 'Port — un numéro de porte TCP ou UDP'], ['Prédéfinie', 'Prédéfinie — une fonction de Windows'], ['Personnalisée', 'Personnalisée']], w.type, (v) => { w.type = v; })];
    else if (w.step === 'ports') { const pin = h('input', { class: 'wf-in mono', value: w.port, placeholder: 'ex. 8080 ou 80, 443', oninput: (e) => { w.port = e.target.value; } }); content = [h('b', {}, 'Protocole et ports'), ...radio('wfp', [['TCP', 'TCP'], ['UDP', 'UDP']], w.proto, (v) => { w.proto = v; }), h('label', { class: 'wf-opt' }, 'Ports locaux spécifiques :'), pin, h('small', { class: 'wsec-help' }, 'Exemple : 80, 443, 5000-5010')]; }
    else if (w.step === 'prog') { const pin = h('input', { class: 'wf-in mono', value: w.prog, placeholder: 'C:\\Program Files\\Appli\\appli.exe', oninput: (e) => { w.prog = e.target.value; } }); content = [h('b', {}, 'Chemin d’accès de ce programme :'), pin]; }
    else if (w.step === 'predef') content = [h('b', {}, 'Règle prédéfinie :'), h('select', { class: 'wf-in', onchange: (e) => { w.group = e.target.value; } }, Object.keys(PREDEF).map((g) => h('option', { selected: g === w.group }, g))), h('small', { class: 'wsec-help' }, `Règle qui sera activée : ${PREDEF[w.group]}`)];
    else if (w.step === 'action') content = [h('b', {}, 'Quelle action entreprendre lorsqu’une connexion répond aux conditions ?'), ...radio('wfa', [['Autoriser', 'Autoriser la connexion'], ['Autoriser si sécurisée', 'Autoriser la connexion si elle est sécurisée'], ['Bloquer', 'Bloquer la connexion']], w.action, (v) => { w.action = v; })];
    else if (w.step === 'profile') content = [h('b', {}, 'Quand cette règle est-elle appliquée ?'), ...PROFILES.map(([k, t]) => h('label', { class: 'wf-opt' }, h('input', { type: 'checkbox', checked: w.profiles.includes(k), onchange: (e) => { w.profiles = e.target.checked ? [...w.profiles, k] : w.profiles.filter((x) => x !== k); } }), ` ${({ domain: 'Domaine', private: 'Privé', public: 'Public' })[k]} — ${t.toLowerCase()}`))];
    else content = [h('b', {}, 'Nom :'), h('input', { class: 'wf-in', value: w.name, oninput: (e) => { w.name = e.target.value; } })];
    const next = () => {
      const problem = w.step === 'ports' && !/^\s*\d+(\s*-\s*\d+)?(\s*,\s*\d+(\s*-\s*\d+)?)*\s*$/.test(w.port) ? 'Indiquez un ou plusieurs ports (ex. 8080 ou 80, 443).'
        : w.step === 'ports' && w.port.split(/[,-]/).some((x) => !(+x > 0 && +x < 65536)) ? 'Un port va de 1 à 65535.'
          : w.step === 'prog' && !/^[a-z]:\\.+\.exe$/i.test(w.prog.trim()) ? 'Indiquez le chemin complet d’un fichier .exe.'
            : w.step === 'profile' && !w.profiles.length ? 'Cochez au moins un profil.' : w.step === 'name' && !w.name.trim() ? 'Donnez un nom à la règle.'
              : w.step === 'type' && w.type === 'Personnalisée' ? 'Pas besoin d’une règle personnalisée ici : choisis Port, Programme ou Prédéfinie.' : null;
      if (problem) { err.textContent = problem; return; }
      if (i < steps.length - 1) { w.step = steps[i + 1]; draw(); return; }
      if (w.type === 'Prédéfinie') {
        const r = pc.rules.find((x) => x.name === PREDEF[w.group]);
        if (r) { r.on = true; r.action = w.action === 'Bloquer' ? 'Bloquer' : 'Autoriser'; }
        wiz = null; node = w.dir; sel = r || null; say(`Règle prédéfinie activée : ${PREDEF[w.group]}.`);
        S.emit('wf-new', { ok: true, kind: 'Prédéfinie', group: w.group, name: r?.name, action: r?.action, dir: w.dir });
        return;
      }
      const rule = { name: w.name.trim(), group: '', dir: w.dir, profiles: [...w.profiles], on: true, action: w.action === 'Bloquer' ? 'Bloquer' : 'Autoriser', proto: w.type === 'Port' ? w.proto : 'Tout', port: w.type === 'Port' ? w.port.replace(/\s+/g, '') : '', prog: w.type === 'Programme' ? w.prog.trim() : '', remote: 'Toute', secure: w.action === 'Autoriser si sécurisée' };
      pc.rules.unshift(rule); wiz = null; node = w.dir; sel = rule; say(`Règle « ${rule.name} » créée.`);
      S.emit('wf-new', { ok: true, kind: w.type, ...rule });
    };
    return h('div', { class: 'wf-dlg' }, h('b', { class: 'wf-wt' }, `Assistant Nouvelle règle de trafic ${w.dir === 'in' ? 'entrant' : 'sortant'}`),
      h('div', { class: 'wf-steps' }, steps.map((s, k) => h('span', { class: k === i ? 'on' : '' }, ({ type: 'Type de règle', ports: 'Protocole et ports', prog: 'Programme', predef: 'Règle prédéfinie', action: 'Action', profile: 'Profil', name: 'Nom' })[s]))),
      ...content, err,
      h('div', { class: 'wf-bar' }, i > 0 ? h('button', { type: 'button', class: 'wsec-btn', onclick: () => { w.step = steps[i - 1]; draw(); } }, '< Précédent') : null,
        h('button', { type: 'button', class: 'wsec-btn primary', onclick: next }, i === steps.length - 1 ? 'Terminer' : 'Suivant >'),
        h('button', { type: 'button', class: 'wsec-btn', onclick: () => { wiz = null; draw(); } }, 'Annuler')));
  }
  draw();
  return { id: 'wf', title: 'Pare-feu Windows Defender avec fonctions avancées', short: 'Pare-feu (avancé)', icon: wall, el: winFrame({ title: 'Pare-feu Windows Defender avec fonctions avancées', icon: wall, body }), menu: 'Outils d’administration Windows', search: ['pare-feu', 'firewall', 'wf.msc', 'fonctions avancées'], onOpen: () => { draw(); } };
}

// ---------- WireGuard (le client VPN du PC) ----------
// check(name) → { ok, why, ip } : le tunnel marche-t-il ? (dépend du serveur UniFi de la mission)
export function wireguardApp({ S, check }) {
  let selT = null, toast = '', pick = false;
  const tunnels = [];
  const body = h('div', { class: 'win-body wg' });
  const say = (t) => { toast = t; draw(); };
  function draw() {
    const files = (S.st.downloads || []).filter((f) => f.endsWith('.conf'));
    const left = h('div', { class: 'wg-list' }, tunnels.length ? tunnels.map((t) => h('button', { type: 'button', class: 'wg-t' + (selT === t ? ' on' : ''), onclick: () => { selT = t; toast = ''; draw(); } }, h('span', { class: 'wg-dot' + (t.on ? ' on' : '') }), t.name)) : h('p', { class: 'wsec-help' }, 'Aucun tunnel.'),
      h('button', { type: 'button', class: 'wsec-btn', onclick: () => { pick = !pick; draw(); S.emit('wg-pick'); } }, '⇩ Importer un tunnel depuis un fichier'),
      pick ? h('div', { class: 'wg-pick' }, h('small', {}, 'Dossier : Téléchargements'), files.length ? files.map((f) => h('button', { type: 'button', class: 'wg-file', onclick: () => {
        const name = f.replace(/\.conf$/, '');
        pick = false;
        if (tunnels.some((t) => t.name === name)) return say('Ce tunnel existe déjà.');
        const t = { name, on: false }; tunnels.push(t); selT = t; say(`Tunnel « ${name} » importé.`); S.emit('wg-import', { name });
      } }, '📄 ', f)) : h('p', { class: 'wsec-help' }, 'Aucun fichier .conf dans Téléchargements.')) : null);
    const t = selT;
    const right = t ? h('div', { class: 'wg-det' }, h('b', {}, `Interface : ${t.name}`), h('dl', { class: 'wg-dl' }, h('dt', {}, 'État'), h('dd', { class: t.on ? 'ok' : '' }, t.on ? '● Activé' : '○ Désactivé'), h('dt', {}, 'Adresses'), h('dd', { class: 'mono' }, t.ip || '—'), h('dt', {}, 'Dernière poignée de main'), h('dd', {}, t.on ? 'il y a 3 secondes' : '—')),
      h('button', { type: 'button', class: 'wsec-btn primary', onclick: () => {
        if (t.on) { t.on = false; say('Tunnel désactivé.'); S.emit('wg-off', { name: t.name }); return; }
        const r = check(t.name);
        if (!r.ok) { say(`✗ Pas de poignée de main : ${r.why}`); S.emit('wg-on', { name: t.name, ok: false, why: r.why }); return; }
        t.on = true; t.ip = r.ip; say('✓ Tunnel activé : le PC est « dans » le bureau.'); S.emit('wg-on', { name: t.name, ok: true, ip: r.ip });
      } }, t.on ? 'Désactiver' : 'Activer')) : h('p', { class: 'wsec-help' }, 'Importe un fichier de configuration (.conf) pour créer un tunnel.');
    body.replaceChildren(toast ? h('div', { class: 'wsec-toast' }, toast) : '', h('div', { class: 'wg-panes' }, left, right));
  }
  draw();
  return { app: { id: 'wireguard', title: 'WireGuard', short: 'WireGuard', icon: wgIco, el: winFrame({ title: 'WireGuard', icon: wgIco, body }), tile: true, menu: 'WireGuard', search: ['wireguard', 'vpn'], onOpen: () => draw() }, tunnels };
}

// ---------- Courrier : lire un mail et repérer l'hameçonnage ----------
// msgs: [{ id, fromName, from, subject, date, body: 'texte avec [[texte du lien|https://vraie.adresse]]', headers: {…}, attach?, phish }]
export function mailApp({ S, msgs, me }) {
  let cur = null, toast = '', showFrom = false, link = null, heads = false;
  const body = h('div', { class: 'win-body ml' });
  const say = (t) => { toast = t; draw(); };
  const rich = (m) => m.body.split(/(\[\[[^\]]+\]\])/).map((part) => { const x = part.match(/^\[\[([^|]+)\|([^\]]+)\]\]$/); return x ? h('button', { type: 'button', class: 'ml-a', onclick: () => { link = x[2]; draw(); S.emit('mail-link', { id: m.id, url: x[2], text: x[1] }); } }, x[1]) : part; });
  function draw() {
    const list = h('div', { class: 'ml-list' }, h('b', {}, 'Boîte de réception'), msgs.filter((m) => !m.gone).map((m) => h('button', { type: 'button', class: 'ml-item' + (cur === m ? ' on' : '') + (m.read ? '' : ' unread'), onclick: () => { cur = m; m.read = true; showFrom = false; link = null; heads = false; toast = ''; draw(); S.emit('mail-open', { id: m.id }); } }, h('b', {}, m.fromName), h('span', {}, m.subject), h('small', {}, m.date))));
    let view = h('p', { class: 'wsec-help' }, 'Touche un message pour le lire.');
    const m = cur;
    if (m && !m.gone) view = h('div', { class: 'ml-view' },
      h('h3', {}, m.subject),
      h('div', { class: 'ml-from' }, h('b', {}, m.fromName), ' ', h('button', { type: 'button', class: 'ml-addr', onclick: () => { showFrom = true; draw(); S.emit('mail-from', { id: m.id, from: m.from }); } }, showFrom ? `<${m.from}>` : '‹ voir l’adresse ›'), h('small', {}, ` · À : ${me} · ${m.date}`)),
      m.attach ? h('button', { type: 'button', class: 'ml-att', onclick: () => { say(`⚠ « ${m.attach} » : on n’ouvre JAMAIS une pièce jointe douteuse. Regarde la vraie extension (à la fin du nom).`); S.emit('mail-attach', { id: m.id, name: m.attach }); } }, '📎 ', m.attach) : null,
      h('div', { class: 'ml-body' }, rich(m)),
      link ? h('div', { class: 'ml-tip' }, '🔗 Adresse réelle du lien : ', h('b', { class: 'mono' }, link), h('small', {}, ' (en vrai : on la voit en survolant le lien SANS cliquer)')) : null,
      h('div', { class: 'ml-acts' },
        h('button', { type: 'button', class: 'wsec-btn', onclick: () => { heads = !heads; draw(); if (heads) S.emit('mail-headers', { id: m.id }); } }, heads ? 'Masquer les en-têtes' : 'Afficher les en-têtes'),
        h('button', { type: 'button', class: 'wsec-btn primary', onclick: () => { m.gone = true; m.reported = 'phish'; cur = null; say('✓ Signalé comme hameçonnage : le message part chez les analystes et quitte la boîte.'); S.emit('mail-report', { id: m.id, kind: 'phish', phish: !!m.phish }); } }, '⚑ Signaler › Hameçonnage'),
        h('button', { type: 'button', class: 'wsec-btn', onclick: () => { m.reported = 'ok'; say('✓ Marqué comme légitime.'); S.emit('mail-report', { id: m.id, kind: 'ok', phish: !!m.phish }); } }, 'Ce n’est pas un hameçonnage'),
        h('button', { type: 'button', class: 'wsec-btn', onclick: () => { m.gone = true; cur = null; say('Message supprimé.'); S.emit('mail-delete', { id: m.id }); } }, '🗑 Supprimer')),
      heads ? h('pre', { class: 'ml-heads mono' }, Object.entries(m.headers || {}).map(([k, v]) => `${k}: ${v}`).join('\n')) : null);
    body.replaceChildren(toast ? h('div', { class: 'wsec-toast' }, toast) : '', h('div', { class: 'ml-panes' }, list, view));
  }
  draw();
  return { id: 'mail', title: 'Courrier', short: 'Courrier', icon: mailIco, el: winFrame({ title: `Courrier — ${me}`, icon: mailIco, body }), tile: true, search: ['courrier', 'mail', 'outlook', 'messagerie'], onOpen: () => draw() };
}
