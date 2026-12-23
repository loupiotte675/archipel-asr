// Île Réseau · Zone 2 · « Plus rien ne marche ! »
// Trouver où est la panne en testant du plus proche au plus loin : ping de la box, ping d'internet, tracert.
// 3 causes possibles selon la partie : le câble du PC, la box éteinte, ou le fournisseur d'accès.
import { mission, c } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { people, office, lanNet, officeWorld, PATHS, openObj, deskCoach } from './common.js';
import { h, pick, wait } from '../ui.js';

const isPublic = (ip) => ip && !/^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip);
const CAUSES = {
  cable: { label: 'Le câble du PC (débranché)', fix: '🔌 Rebrancher le câble', done: 'Le câble était à moitié sorti du PC. Il est rebranché.' },
  box: { label: 'La box (éteinte ou plantée)', fix: '🔁 Redémarrer la box', done: 'La box était plantée. Après un redémarrage, elle répond.' },
  fai: { label: 'Internet, chez le fournisseur d’accès', fix: '📞 Appeler le fournisseur d’accès', done: 'Le fournisseur confirme une panne dans le secteur. Retour prévu dans 2 heures. Tu préviens les collègues.' },
};

export default mission({
  id: 'reseau-z2-panne',
  island: 'reseau', zone: 4, n: 6, boss: true, minutes: 10,
  title: 'Plus rien ne marche !',
  words: ['ping', 'tracert', 'passerelle', 'fai', 'ipconfig'],

  variant() {
    const [p, col] = people(2), o = office(), n = lanNet();
    return { ...p, colleague: col.first, ...o, ...n, ip: n.free(100, 199), colIp: n.free(20, 99), cause: forcedCause() || pick(Object.keys(CAUSES)) };
  },
  ticket: (v) => ({
    from: v.full, service: v.service, host: v.host, category: 'Réseau › Accès internet',
    subject: 'Plus aucun site ne s’ouvre',
    message: `Bonjour, plus aucun site ne s’ouvre et Teams dit « Pas de connexion ». J’ai une visio à 14 h, c’est urgent ! ${v.first}`,
    short: 'Trouve où est la panne.',
    solved: CAUSES[v.cause].done,
  }),
  intro: () => '🧭 Pour trouver une panne, on teste du plus proche au plus loin : le PC, puis la box, puis internet. D’abord, comprenons la méthode.',
  schema: (v, st) => {
    const r = st.revealed, cause = v.cause;
    return lan({
      gw: st.seen ? v.gw : '? (à trouver)', routerSub: 'passerelle',
      internet: r && cause === 'fai' ? 'down' : 'ok',
      boxDown: r && cause === 'box' && !st.fixed,
      cableA: r && cause === 'cable' && !st.fixed ? 'cut' : 'ok',
      a: { name: `PC de ${v.first}`, l1: v.host, l2: st.fixed && cause !== 'fai' ? 'Internet OK' : 'Internet ✗', state: st.fixed && cause !== 'fai' ? 'ok' : 'bad', flow: st.fixed && cause !== 'fai' },
      b: { name: `PC de ${v.colleague}`, l1: `${v.colIp}`, l2: r ? (cause === 'cable' ? 'Internet OK' : 'Internet ✗') : 'Internet : ?', state: r ? (cause === 'cable' ? 'ok' : 'bad') : 'neutral', flow: r && cause === 'cable' },
    });
  },
  kid: () => 'Pour aller sur Internet, un message traverse plusieurs équipements : la carte réseau, le switch, la box, puis les routeurs du fournisseur. On les teste dans cet ordre, du plus proche au plus loin. Le premier qui ne répond pas montre où est la panne.',
  compare: () => [
    ['🔌', 'Le câble et la carte réseau', 'Visible avec ipconfig. « Média déconnecté » = câble débranché ou carte désactivée.'],
    ['🚪', 'La box (la passerelle)', 'Son adresse est dans ipconfig. Si elle ne répond pas au ping, la panne est dans nos locaux.'],
    ['📣', 'ping', 'Envoie un message à une adresse et attend la réponse.'],
    ['🌍', '8.8.8.8', 'Un serveur DNS de Google qui répond toujours au ping. S’il répond, la connexion Internet marche.'],
    ['🧭', 'tracert', 'Affiche un par un les routeurs traversés. Le dernier qui répond montre jusqu’où ça passe.'],
    ['🏢', 'Le fournisseur d’accès (FAI)', 'L’opérateur qui fournit la connexion. Si la coupure est chez lui, on ouvre un ticket chez lui.'],
  ],
  paths: () => [PATHS.cmd],
  notes: () => [
    'Le chemin vers internet : PC → câble → switch → box (la passerelle) → fournisseur d’accès → internet.',
    'Si la box ne répond pas au ping, la panne est chez nous. Si la box répond mais pas internet, elle est plus loin.',
    'L’adresse de la box, c’est à toi de la trouver : ipconfig, ligne « Passerelle par défaut ».',
    'tracert montre chaque étape du chemin, une par ligne.',
  ],
  start: (v) => `Aller sur le PC de ${v.first} →`,
  where: (v) => `Sur le PC de ${v.first} (${v.host}) · tu pars du bureau`,

  sim(v, S) {
    const pc = { host: v.host, user: v.login, mac: v.mac, ll: v.ll, cable: v.cause !== 'cable', mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    const world = officeWorld(v, { internet: v.cause !== 'fai' });
    if (v.cause === 'box') world.hosts[v.gw].up = false;
    const net = netPC({ S, pc, world, show: ['cmd'], desk: {} });

    const box = h('div', { class: 'card diag' });
    function draw() {
      if (!S.st.revealed) {
        box.replaceChildren(h('b', {}, '🩺 Ton diagnostic : où est la panne ?'),
          h('p', { class: 'muted small' }, 'Fais d’abord tes tests dans l’invite de commandes, puis choisis.'),
          h('div', { class: 'quiz-opts' }, Object.entries(CAUSES).map(([k, x]) => h('button', { class: 'btn', onclick: () => S.emit('diag', { where: k }) }, x.label))));
      } else if (!S.st.fixed) {
        box.replaceChildren(h('b', {}, '🛠️ Que fais-tu ?'), h('div', { class: 'quiz-opts' }, h('button', { class: 'btn primary', onclick: fix }, CAUSES[v.cause].fix)));
      } else box.replaceChildren(h('b', {}, '✅ Action faite'), h('p', {}, CAUSES[v.cause].done));
    }
    async function fix() {
      box.querySelector('button').disabled = true;
      if (v.cause === 'cable') { pc.cable = true; net.sync(); }
      if (v.cause === 'box') { S.coach('La box redémarre… (ça prend un peu de temps, comme en vrai)'); await wait(2500); world.hosts[v.gw].up = true; }
      if (v.cause === 'fai') await wait(800);
      S.st.fixed = true; draw();
      S.emit('fix');
    }
    S.redraw = draw;
    draw();
    return h('div', { class: 'stack' }, net.el, box);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.seen) S.coach('Premier point à vérifier : la carte réseau du PC. Tape ipconfig puis Entrée.');
    if (e.type === 'ipconfig') {
      st.seen = true;
      if (v.cause === 'cable') { st.media = true; S.coach('« Média déconnecté » : la carte réseau ne sent aucun câble ! Inutile de faire ping : rien ne peut sortir du PC. Donne ton diagnostic (sous l’invite de commandes).'); }
      else S.coach('La carte a une adresse ✓ Repère la ligne « Passerelle par défaut » : c’est l’adresse de la box. Teste-la avec ping.');
    }
    if (e.type === 'ping' && e.gw) {
      st.gwTested = true;
      S.coach(e.ok ? `La box répond ✓ : le chemin jusqu’à la box est bon. ${st.netTested ? 'Internet, lui, ne répondait pas : suis le chemin avec tracert.' : 'Teste plus loin : internet.'}` : 'La box ne répond pas ✗ : la panne est chez nous, entre le PC et la box (ou la box elle-même).');
    }
    if (e.type === 'ping' && !e.gw && !st.seen && !st.media) S.coach('Avant de pinguer, regarde ipconfig : il te donnera l’adresse de la box.');
    if (e.type === 'ping' && isPublic(e.ip)) st.netTested = true;
    if (e.type === 'tracert' && isPublic(e.ip)) S.coach(e.lastOk >= 3 ? 'Toutes les étapes répondent : le chemin est bon jusqu’au bout.' : e.lastOk === 1 ? 'Lis les lignes : la ligne 1 (la box) répond, puis plus rien (« Délai d’attente dépassé »). Où le chemin s’arrête-t-il ?' : 'Même la ligne 1 (la box) ne répond pas. Le chemin s’arrête tout de suite.');
    if (e.type === 'ping' && isPublic(e.ip)) S.coach(e.ok ? 'Internet répond ✓.' : 'Internet ne répond pas ✗. Où le chemin s’arrête-t-il ? Essaie tracert.');
    if (e.type === 'diag') {
      if (e.where === v.cause) { st.revealed = true; S.redraw(); S.coach('Bien trouvé ! Maintenant, agis.'); }
      else S.coach(wrongDiag(e.where, v));
    }
    if (e.type === 'fix' && v.cause !== 'fai') S.coach('Réparé ! Vérifie avec un ping vers internet si tu veux. 🎉');
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    {
      text: 'Vérifie le 1er point : la carte réseau du PC.', type: 'cmd', solution: 'ipconfig',
      hints: ['La commande qui montre l’état de la carte réseau, c’est la même que pour l’adresse IP.', 'Tape ipconfig puis Entrée.'],
      done: (e) => e.type === 'ipconfig',
    },
    {
      text: 'Teste la box (la passerelle) avec ping.', type: 'cmd', solution: (v) => `ping ${v.gw}`,
      hints: ['L’adresse de la box est dans ipconfig, à la ligne « Passerelle par défaut ».', 'Tape ping, un espace, puis cette adresse.'],
      done: (e, v, st) => (e.type === 'ping' && e.gw) || (e.type === 'ipconfig' && st.media),
    },
    {
      text: 'Teste internet : ping vers le phare 8.8.8.8.', type: 'cmd', solution: 'ping 8.8.8.8',
      hints: ['Maintenant, on teste plus loin : une machine sur internet.', '8.8.8.8 est un serveur de Google, toujours allumé : tape ping 8.8.8.8.'],
      done: (e, v, st) => (e.type === 'ping' && isPublic(e.ip)) || (e.type === 'ipconfig' && st.media),
    },
    {
      text: 'Suis le chemin vers internet avec tracert.', type: 'cmd', solution: 'tracert 8.8.8.8',
      hints: ['La commande qui suit le chemin étape par étape s’appelle « tracert » (trace route).', 'Tape tracert suivi de 8.8.8.8. Les lignes « Délai d’attente dépassé » montrent où ça bloque.'],
      done: (e, v, st) => (e.type === 'tracert' && isPublic(e.ip)) || (e.type === 'ipconfig' && st.media),
    },
    {
      text: 'Donne ton diagnostic : où est la panne ?', solution: (v) => `« ${CAUSES[v.cause].label} ».`,
      hints: ['« Média déconnecté » dans ipconfig = câble débranché. Si la box ne répond pas au ping = la box.', 'Si la box répond mais pas internet, et que tracert s’arrête juste après la box : la panne est chez le fournisseur.'],
      done: (e, v) => e.type === 'diag' && e.where === v.cause,
    },
    {
      text: 'Répare, ou préviens la bonne personne.', solution: (v) => `le bouton « ${CAUSES[v.cause].fix} ».`,
      hints: ['Regarde la carte « Que fais-tu ? » sous l’invite de commandes.', 'Il n’y a qu’un bouton : c’est la bonne action pour cette panne.'],
      done: (e) => e.type === 'fix',
    },
  ],
  quizzes: [{
    after: 1,
    q: () => 'Dans ipconfig, la ligne « Passerelle par défaut », c’est l’adresse de quoi ?',
    options: () => [
      { t: 'De la box, la passerelle vers Internet', ok: true, f: 'Oui ! C’est par elle que tout passe pour sortir vers internet. C’est donc le 1er appareil à tester avec ping.' },
      { t: 'Du PC lui-même', f: 'Non : l’adresse du PC, c’est la ligne « Adresse IPv4 ».' },
      { t: 'D’un site internet', f: 'Non : la passerelle est chez nous, c’est la box du bureau.' },
    ],
  }, {
    after: 5,
    q: () => 'Pourquoi teste-t-on la box AVANT internet ?',
    options: () => [
      { t: 'Pour savoir si la panne est chez nous ou plus loin', ok: true, f: 'Oui ! Si la box répond, notre réseau marche : la panne est plus loin. Si elle ne répond pas, inutile de chercher sur internet.' },
      { t: 'Parce que la box est plus rapide', f: 'Ce n’est pas la vitesse qui compte : on teste dans l’ordre du chemin pour savoir où ça casse.' },
      { t: 'Ça ne change rien, on peut tester dans n’importe quel ordre', f: 'On peut, mais on se perd ! Tester du plus proche au plus loin, c’est la méthode qui trouve la panne à coup sûr.' },
    ],
  }],
  lesson: () => [
    ['On teste du plus proche au plus loin : ', c('ping'), ' la box, puis ', c('ping 8.8.8.8'), '.'],
    [c('tracert'), ' montre chaque étape du chemin : là où ça s’arrête, c’est la panne.'],
    ['« Média déconnecté » dans ', c('ipconfig'), ' = câble débranché.'],
  ],
  flemme: () => [c('ping'), ' la box → ', c('ping 8.8.8.8'), ' → ', c('tracert'), ' : on trouve où le chemin s’arrête.'],
});

// Pour les tests : ?cause=box (ou cable, fai) dans l'adresse impose la panne.
function forcedCause() { const k = new URLSearchParams(location.search).get('cause'); return CAUSES[k] ? k : null; }

function wrongDiag(where, v) {
  if (where === 'cable') return 'Si le câble était débranché, « ipconfig » dirait « Média déconnecté » et même la box ne répondrait pas. Vérifie.';
  if (where === 'box') return v.cause === 'fai' ? 'La box répond au ping : elle n’est pas éteinte. La panne est plus loin.' : 'Avant d’accuser la box, regarde ipconfig : le PC est-il bien branché ?';
  return v.cause === 'cable' ? 'Même la box ne répond pas : le problème est plus près que le fournisseur. Regarde ipconfig.' : 'La box elle-même ne répond pas : la panne est chez nous, pas chez le fournisseur.';
}
