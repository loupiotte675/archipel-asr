// Île Réseau · Zone 1 · « Le PC qui n'a pas internet »
// Le PC n'a pas reçu d'adresse du serveur DHCP (adresse 169.254.x.x). On le voit avec ipconfig,
// on redemande une adresse avec ipconfig /renew, puis on vérifie avec ping.
import { h, modal, pick, rint, shuffle } from '../ui.js';
import { createCmd } from '../sim/cmd.js';
import { lanSchema } from '../schema.js';

const PEOPLE = [['Julie', 'Martin'], ['Karim', 'Benali'], ['Sophie', 'Leroy'], ['Thomas', 'Petit'], ['Inès', 'Moreau'], ['Lucas', 'Garnier'], ['Nadia', 'Roux'], ['Hugo', 'Faure']];
const SERVICES = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Accueil', 'ACCUEIL'], ['Commercial', 'COM']];
const NETS = [['192.168.1', 1], ['192.168.10', 254], ['10.0.0', 1], ['172.16.5', 1]];
const plain = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hex = (n) => Array.from({ length: n }, () => rint(0, 15).toString(16)).join('');

// Chaque partie change un peu : autre personne, autre réseau, autres adresses.
function variant() {
  const [p, c] = shuffle(PEOPLE), [svc, code] = pick(SERVICES), [net, g] = pick(NETS);
  const a = rint(20, 99), b = rint(100, 199);
  return {
    first: p[0], last: p[1], login: plain(`${p[0]}.${p[1]}`), colleague: c[0], service: svc,
    host: `PC-${code}-${String(rint(1, 24)).padStart(2, '0')}`, ticket: rint(1200, 4800),
    net, gw: `${net}.${g}`, ip: `${net}.${b}`, colIp: `${net}.${a}`,
    apipa: `169.254.${rint(1, 254)}.${rint(1, 254)}`,
    mac: Array.from({ length: 6 }, () => hex(2).toUpperCase()).join('-'),
    ll: `fe80::${hex(4)}:${hex(4)}:${hex(4)}:${hex(3)}`,
  };
}

const frDate = (d) => `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} ${d.toLocaleTimeString('fr-FR')}`;

function ipconfigText(v, net, all) {
  const L = ['', 'Configuration IP de Windows', ''];
  if (all) L.push(`   Nom de l’hôte . . . . . . . . . . : ${v.host}`, '   Suffixe DNS principal . . . . . . : ', '   Type de noeud. . . . . . . . . .  : Hybride', '   Routage IP activé . . . . . . . . : Non', '   Proxy WINS activé . . . . . . . . : Non', '');
  L.push('Carte Ethernet Ethernet :', '');
  L.push(`   Suffixe DNS propre à la connexion. . . : ${net === 'ok' ? 'entreprise.local' : ''}`);
  if (all) L.push('   Description. . . . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM', `   Adresse physique . . . . . . . . . . . : ${v.mac}`, '   DHCP activé. . . . . . . . . . . . . . : Oui', '   Configuration automatique activée. . . : Oui');
  L.push(`   Adresse IPv6 de liaison locale. . . . .: ${v.ll}%12${all ? '(préféré)' : ''}`);
  if (net === 'apipa') {
    L.push(`   Adresse d’autoconfiguration IPv4 . . . : ${v.apipa}(préféré)`, '   Masque de sous-réseau. . . . . . . . . : 255.255.0.0', '   Passerelle par défaut. . . . . . . . . : ');
  } else if (net === 'ok') {
    const now = new Date(v.leaseAt || Date.now());
    L.push(`   Adresse IPv4. . . . . . . . . . . . . .: ${v.ip}${all ? '(préféré)' : ''}`, '   Masque de sous-réseau. . . . . . . . . : 255.255.255.0');
    if (all) L.push(`   Bail obtenu. . . . . . . . . . . . . . : ${frDate(now)}`, `   Bail expirant. . . . . . . . . . . . . : ${frDate(new Date(+now + 8 * 86400000))}`);
    L.push(`   Passerelle par défaut. . . . . . . . . : ${v.gw}`);
    if (all) L.push(`   Serveur DHCP . . . . . . . . . . . . . : ${v.gw}`, `   Serveurs DNS. . .  . . . . . . . . . . : ${v.gw}`);
  } else {
    L.push('   Passerelle par défaut. . . . . . . . . : ');
  }
  return L.join('\n') + '\n';
}

const OBJECTIVES = [
  {
    text: 'Affiche la configuration réseau du PC.',
    hints: ['Sous Windows, la commande qui montre la configuration réseau commence par « ip » et finit par « config ».', 'C’est « ipconfig » : IP + configuration, collés ensemble.'],
    solution: 'ipconfig',
  },
  {
    text: 'Demande une nouvelle adresse IP à la box.',
    hints: ['C’est la même commande, avec une option en plus. « Renouveler » se dit « renew » en anglais.', 'Sous Windows, les options commencent par une barre « / ». Tape ipconfig, un espace, puis l’option.'],
    solution: 'ipconfig /renew',
  },
  {
    text: 'Vérifie qu’internet répond.',
    hints: ['La commande pour tester si une machine répond porte le nom du bruit d’un sonar.', 'C’est « ping », suivi d’une adresse sur internet. 8.8.8.8 est un serveur de Google, toujours allumé.'],
    solution: 'ping 8.8.8.8',
  },
];

function start(root, ctx) {
  const v = variant();
  const st = { net: 'apipa', done: [false, false, false], quizDone: false, hint: [0, 0, 0], coach: '', finished: false };
  const phases = ctx.flemme ? ['Terminal', 'Bilan'] : ['Ticket', 'Schéma', 'Terminal', 'Bilan'];
  let phase = phases[0];

  const steps = h('div', { class: 'steps', 'aria-hidden': 'true' });
  const head = h('header', { class: 'm-head' },
    h('button', { class: 'btn ghost', onclick: ctx.onExit }, '✕ Quitter'),
    h('div', { class: 'm-title' }, ctx.flemme ? '😴 Mode flemme · Réseau' : 'Réseau · Zone 1', h('b', {}, "Le PC qui n'a pas internet")),
    steps);
  const body = h('div', { class: 'm-body' });
  root.replaceChildren(head, body);

  function go(p) {
    phase = p;
    const i = phases.indexOf(p);
    steps.replaceChildren(...phases.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' })));
    body.replaceChildren(...VIEWS[p]());
    root.scrollTop = 0;
  }

  // ---------- 1. Le ticket ----------
  const ticketCard = (status) => h('div', { class: 'ticket card' },
    h('div', { class: 't-top' }, h('span', {}, `Ticket n° ${v.ticket}`), h('span', { class: 'pill' + (status === 'Résolu' ? ' ok' : '') }, status)),
    h('dl', { class: 't-fields' },
      h('dt', {}, 'Demandeur'), h('dd', {}, `${v.first} ${v.last}`),
      h('dt', {}, 'Service'), h('dd', {}, v.service),
      h('dt', {}, 'Poste'), h('dd', {}, v.host),
      h('dt', {}, 'Catégorie'), h('dd', {}, 'Réseau › Accès internet')),
    h('div', { class: 't-subject' }, 'Objet : Plus d’internet sur mon PC'),
    h('div', { class: 't-msg' }, `Bonjour, depuis ce matin je n’ai plus internet. Pourtant ${v.colleague}, à côté de moi, a internet. Le câble est bien branché. Merci ! ${v.first}`));

  // ---------- 2. Le schéma ----------
  const schemaCard = (state) => h('div', { class: 'schema card', html: lanSchema(v, state) });

  // ---------- 3. Le terminal ----------
  const objList = h('ol', { class: 'obj' });
  const hintBox = h('div');
  const coachLine = h('p', { class: 'coach-line' });
  const current = () => st.done.findIndex((d) => !d);
  let cmd;

  function refresh() {
    const cur = current();
    objList.replaceChildren(...OBJECTIVES.map((o, i) => h('li', { class: st.done[i] ? 'done' : i === cur ? 'now' : '' }, o.text)));
    coachLine.textContent = st.coach;
    coachLine.hidden = !st.coach;
    const lvl = cur >= 0 ? st.hint[cur] : 0;
    if (cur < 0 || lvl === 0) { hintBox.replaceChildren(); return; }
    const o = OBJECTIVES[cur];
    hintBox.replaceChildren(h('div', { class: 'hint' },
      lvl <= 2 ? `💡 ${o.hints[lvl - 1]}` : ['💡 La commande à taper : ', h('code', {}, o.solution)],
      lvl === 3 ? h('div', {}, h('button', { class: 'btn', onclick: () => cmd.setInput(o.solution) }, '⌨️ L’écrire pour moi')) : null));
  }
  function moreHint() {
    const cur = current();
    if (cur < 0) return;
    st.hint[cur] = Math.min(3, st.hint[cur] + 1);
    refresh();
  }
  function complete(i) {
    if (st.done[i]) return;
    st.done[i] = true;
    refresh();
    if (st.done.every(Boolean) && !st.finished) {
      st.finished = true;
      setTimeout(() => (st.quizDone ? go('Bilan') : quiz(true)), 1100);
    }
  }

  function showSchema() {
    let close;
    close = modal([schemaCard(st.net === 'ok' ? 'ok' : 'bad'), h('button', { class: 'btn big', onclick: () => close() }, 'Fermer')], { parent: root, onDismiss: () => close() });
  }

  // ----- Les commandes comprises par ce PC -----
  async function onCommand(line, io) {
    if (!line) return;
    const low = line.toLowerCase();
    let m;
    if ((m = low.match(/^ipconfig(?:\.exe)?\s*(\/\S+)?/))) return ipconfig(m[1] || '', io);
    if ((m = low.match(/^ping(?:\.exe)?(?:\s+(.*))?$/))) return ping(m[1] || '', io);
    if (low === 'cls') return io.clear();
    if (low === 'hostname') return io.print(v.host + '\n');
    if (low === 'whoami') return io.print(`entreprise\\${v.login}\n`);
    if (low === 'help' || low === 'aide') return io.print('Commandes possibles sur ce PC d’entraînement :\n  ipconfig, ipconfig /all, ipconfig /release, ipconfig /renew\n  ping <adresse>, hostname, whoami, cls\n');
    if (low === 'exit') return io.print('(Dans ce simulateur, la fenêtre reste ouverte pendant la mission.)\n');
    io.print(`'${line.split(/\s+/)[0]}' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n`);
  }

  async function ipconfig(opt, io) {
    if (opt === '' || opt === '/all') {
      io.print(ipconfigText(v, st.net, opt === '/all'));
      const firstLook = !st.done[0];
      if (st.net === 'apipa' && !st.quizDone) {
        st.coach = 'Regarde bien la ligne « Adresse d’autoconfiguration IPv4 »…';
        complete(0);
        setTimeout(() => quiz(false), 900);
      } else complete(0);
      if (!firstLook) refresh();
      return;
    }
    if (opt === '/renew') {
      await io.wait(st.net === 'ok' ? 700 : 1900);
      st.net = 'ok'; v.leaseAt = Date.now();
      io.print(ipconfigText(v, 'ok', false));
      st.coach = st.done[0] ? 'Le PC a reçu une vraie adresse de la box. Vérifions qu’internet répond.' : '';
      complete(1);
      return;
    }
    if (opt === '/release') {
      await io.wait(500);
      st.net = 'released';
      io.print(ipconfigText(v, 'released', false));
      st.coach = 'Le PC a rendu son adresse : il n’en a plus du tout. Redemande-en une.';
      refresh();
      return;
    }
    if (opt === '/flushdns') return io.print('\nConfiguration IP de Windows\n\nCache de résolution DNS vidé.\n');
    if (opt === '/?') return io.print('\nUSAGE :\n    ipconfig [/all | /renew | /release | /flushdns]\n\n    /all      Afficher toutes les informations de configuration.\n    /release  Libérer l’adresse IPv4 de la carte.\n    /renew    Renouveler l’adresse IPv4 de la carte.\n    /flushdns Vider le cache de résolution DNS.\n');
    io.print(`\nErreur : option de ligne de commande non reconnue : ${opt}\n`);
  }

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
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(target);
    const isName = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(target);
    const ok = st.net === 'ok';
    if (!isIp && (!isName || !ok)) return io.print(`La requête Ping n’a pas pu trouver l’hôte ${target}. Vérifiez le nom et essayez à nouveau.\n`);

    const ip = isIp ? target : (/google/i.test(target) ? '142.250.179.67' : `${80 + (target.length * 7) % 120}.${(target.length * 13) % 250}.${(target.charCodeAt(0) * 3) % 250}.${(target.charCodeAt(1) || 9) % 250}`);
    io.print(isIp ? `\nEnvoi d’une requête 'Ping'  ${ip} avec 32 octets de données :\n` : `\nEnvoi d’une requête 'ping' sur ${target} [${ip}] avec 32 octets de données :\n`);

    const local = ip.startsWith(v.net + '.'), loop = ip.startsWith('127.');
    const privateIp = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip);
    let kind;
    if (loop) kind = 'reply';
    else if (!ok) kind = 'fail';
    else if (local) kind = [v.gw, v.colIp, v.ip].includes(ip) ? 'reply' : 'unreach';
    else kind = privateIp ? 'timeout' : 'reply';

    const ttl = loop || ip === v.ip ? 128 : ip === v.gw ? 64 : ip === v.colIp ? 128 : 117;
    const times = [];
    let received = 0;
    for (let i = 0; i < count; i++) {
      await io.wait(kind === 'timeout' ? 1200 : 550);
      if (kind === 'reply') {
        const near = loop || local, t = near ? 0 : rint(11, 19);
        times.push(t); received++;
        io.print(`Réponse de ${ip} : octets=32 temps${near ? '<1ms' : `=${t} ms`} TTL=${ttl}\n`);
      } else if (kind === 'unreach') { received++; io.print(`Réponse de ${v.ip} : Impossible de joindre l’hôte de destination.\n`); }
      else if (kind === 'timeout') io.print('Délai d’attente de la demande dépassé.\n');
      else io.print('PING : échec de la transmission. Défaillance générale.\n');
    }
    if (endless) io.print('Ctrl+C\n^C');
    const lost = count - received;
    io.print(`\nStatistiques Ping pour ${ip}:\n    Paquets : envoyés = ${count}, reçus = ${received}, perdus = ${lost} (perte ${Math.round((lost / count) * 100)}%),\n`);
    if (times.length) {
      const mn = Math.min(...times), mx = Math.max(...times), avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      io.print(`Durée approximative des boucles en millisecondes :\n    Minimum = ${mn}ms, Maximum = ${mx}ms, Moyenne = ${avg}ms\n`);
    }

    if (kind === 'fail') { st.coach = 'Rien ne passe : normal, le PC n’a pas de vraie adresse pour sortir.'; refresh(); }
    else if (kind === 'reply' && ok && !local && !loop) { st.coach = 'Internet répond. Le PC est réparé ! 🎉'; complete(2); }
    else if (kind === 'reply' && ip === v.gw) { st.coach = 'La box répond ✓. Essaie maintenant une adresse sur internet, comme 8.8.8.8.'; refresh(); }
  }

  // ----- Petite question pour comprendre -----
  // Affichée sous le terminal (et non par-dessus) pour pouvoir relire la réponse de la commande.
  const quizBox = h('div');
  function quiz(after) {
    const close = () => quizBox.replaceChildren();
    const fb = h('div');
    const answers = shuffle([
      { t: 'Le PC n’a pas reçu d’adresse de la box : le serveur DHCP ne lui a pas répondu', ok: true, f: 'Exactement. Quand le DHCP ne répond pas, Windows se donne tout seul une adresse « de secours » en 169.254 (on appelle ça APIPA). Avec elle, impossible de sortir sur internet.' },
      { t: 'C’est une adresse normale, le problème est ailleurs', f: `Pas tout à fait. Sur ce réseau, les PC qui marchent ont une adresse en ${v.net}.x, comme celui de ${v.colleague}. 169.254, c’est une adresse « de secours ».` },
      { t: 'La box est en panne pour tout le monde', f: `Bonne idée de vérifier ! Mais ${v.colleague} a internet : la box fonctionne. Le souci vient de ce PC.` },
    ]);
    const opts = answers.map((a) => {
      const b = h('button', {
        class: 'btn', onclick: () => {
          b.classList.add(a.ok ? 'right' : 'wrong');
          fb.replaceChildren(h('div', { class: 'feedback' + (a.ok ? ' ok' : '') }, a.f,
            a.ok ? h('button', { class: 'btn primary big', onclick: () => { close(); st.quizDone = true; if (after) go('Bilan'); else { st.coach = 'Bien vu. Maintenant, redemande une adresse à la box.'; refresh(); } } }, after ? 'Voir le bilan →' : 'Je répare →') : null));
          if (a.ok) opts.forEach((o) => { o.disabled = true; });
          fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        },
      }, a.t);
      return b;
    });
    const card = h('div', { class: 'card quiz' },
      h('h2', {}, '🤔 Une question'),
      h('p', {}, after
        ? `Au début, l’adresse du PC de ${v.first} commençait par 169.254. Ça voulait dire quoi ?`
        : 'Dans la réponse d’ipconfig, l’adresse du PC commence par 169.254. Qu’est-ce que ça veut dire ?'),
      h('div', { class: 'quiz-opts' }, opts),
      fb);
    quizBox.replaceChildren(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  // ---------- 4. Le bilan ----------
  const VIEWS = {
    Ticket: () => [
      ticketCard('Nouveau'),
      h('p', { class: 'coach' }, '🧭 Tu es le technicien. Avant de toucher au PC, regardons comment il est relié au réseau.'),
      h('button', { class: 'btn primary big', onclick: () => go('Schéma') }, 'Voir le schéma →'),
    ],
    'Schéma': () => [
      schemaCard('unknown'),
      h('ul', { class: 'legend' },
        h('li', {}, 'Chaque PC est branché par câble sur le switch, lui-même relié à la box.'),
        h('li', {}, 'Quand un PC démarre, il demande une adresse IP à la box : c’est le rôle du serveur DHCP.'),
        h('li', {}, 'Sans adresse correcte, le PC ne peut pas sortir sur internet.')),
      h('button', { class: 'btn primary big', onclick: () => go('Terminal') }, `Aller sur le PC de ${v.first} →`),
    ],
    Terminal: () => {
      cmd = createCmd({ user: v.login, onCommand });
      refresh();
      if (matchMedia('(pointer: fine)').matches) setTimeout(() => cmd.focus(), 50); // sur téléphone, le clavier s'ouvre au toucher
      return [
        ctx.flemme ? h('div', { class: 'flemme-banner' }, `😴 Ticket n° ${v.ticket} : « Plus d’internet sur mon PC » (${v.first}, ${v.service}). Pourtant ${v.colleague} a internet.`) : null,
        h('div', { class: 'objectives card' },
          h('h3', {}, `Sur le PC de ${v.first} (${v.host})`),
          objList, coachLine, hintBox,
          h('div', { class: 'tools' },
            h('button', { class: 'btn', onclick: moreHint }, '💡 Indice'),
            h('button', { class: 'btn', onclick: showSchema }, '🗺️ Schéma'))),
        cmd.el,
        quizBox,
      ].filter(Boolean);
    },
    Bilan: () => {
      const added = ctx.complete();
      const newWords = added.length ? h('p', { class: 'new-words muted' }, `📖 Nouveau dans ton carnet : ${added.join(', ')}.`) : null;
      if (ctx.flemme) return [
        h('div', { class: 'done-head' }, h('div', { class: 'big-emoji' }, '😴✅'), h('h2', {}, 'C’est fait !')),
        h('p', { class: 'flemme-line card learned' }, 'Adresse en 169.254 = pas d’adresse du DHCP → ', h('code', {}, 'ipconfig /renew'), ' → ', h('code', {}, 'ping'), ' pour vérifier.'),
        newWords,
        h('p', { class: 'coach' }, 'C’est tout pour aujourd’hui, et c’est très bien.'),
        h('button', { class: 'btn primary big', onclick: ctx.onExit }, '🗺️ Retour à la carte'),
      ].filter(Boolean);
      return [
        h('div', { class: 'done-head' }, h('div', { class: 'big-emoji' }, '✅'), h('h2', {}, 'Mission réussie'), h('p', { class: 'muted' }, `Le PC de ${v.first} a de nouveau internet.`)),
        ticketCard('Résolu'),
        h('div', { class: 'learned card' }, h('b', {}, 'Ce que tu viens de faire'), h('ol', {},
          h('li', {}, h('code', {}, 'ipconfig'), ' affiche la configuration réseau du PC.'),
          h('li', {}, 'Une adresse en 169.254 = le PC n’a pas eu d’adresse du serveur DHCP (APIPA).'),
          h('li', {}, h('code', {}, 'ipconfig /renew'), ' en redemande une, puis ', h('code', {}, 'ping'), ' vérifie que ça répond.'))),
        newWords,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: ctx.replay }, '🔁 Rejouer (autre variante)'),
          h('button', { class: 'btn primary', onclick: ctx.onExit }, '🗺️ Retour à la carte')),
      ].filter(Boolean);
    },
  };

  go(phase);
}

export default {
  id: 'reseau-1-ipconfig',
  island: 'reseau',
  zone: 0,
  title: "Le PC qui n'a pas internet",
  minutes: 5,
  flemme: true,
  words: ['ipconfig', 'ip', 'dhcp', 'apipa', 'passerelle', 'renew', 'ping'],
  start,
};
