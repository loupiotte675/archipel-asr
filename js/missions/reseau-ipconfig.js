// Île Réseau · Zone 3 · « Le PC qui n'a pas internet »
// Le PC n'a pas reçu d'adresse du serveur DHCP (169.254.x.x) → ipconfig, ipconfig /renew, ping.
import { mission, c } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { people, office, lanNet, officeWorld, PATHS, openObj, deskCoach } from './common.js';

export default mission({
  id: 'reseau-1-ipconfig', // identifiant d'origine conservé (progression déjà enregistrée)
  island: 'reseau', zone: 4, n: 4, minutes: 6,
  title: "Le PC qui n'a pas internet",
  words: ['ipconfig', 'ip', 'dhcp', 'apipa', 'passerelle', 'renew', 'ping'],

  variant() {
    const [p, col] = people(2), o = office(), n = lanNet();
    return { ...p, colleague: col.first, ...o, ...n, ip: n.free(100, 199), colIp: n.free(20, 99) };
  },
  ticket: (v) => ({
    from: v.full, service: v.service, host: v.host, category: 'Réseau › Accès internet',
    subject: 'Plus d’internet sur mon PC',
    message: `Bonjour, depuis ce matin je n’ai plus internet. Pourtant ${v.colleague}, à côté de moi, a internet. Le câble est bien branché. Merci ! ${v.first}`,
    short: `Pourtant ${v.colleague} a internet.`,
    solved: `Le PC de ${v.first} a de nouveau internet.`,
  }),
  intro: () => '🧭 Tu es le technicien. Avant de toucher au PC, regardons comment il est relié au réseau.',
  kid: () => 'Le DHCP (Dynamic Host Configuration Protocol) est le service qui donne une adresse IP à chaque PC qui démarre. S’il ne répond pas, Windows se met tout seul une adresse en 169.254. Avec elle, le PC ne peut joindre ni la box, ni Internet. C’est la première chose à regarder quand « il n’y a plus d’Internet ».',
  compare: () => [
    ['🛎️', 'Le serveur DHCP', 'Souvent la box ou un serveur. Il prête une adresse IP, avec le masque, la passerelle et le DNS.'],
    ['🏷️', 'L’adresse 169.254.x.x (APIPA)', 'Adresse de secours que Windows choisit seul. Elle veut dire : « aucun DHCP ne m’a répondu ».'],
    ['🔁', 'ipconfig /renew', 'Redemande une adresse au serveur DHCP.'],
    ['🚪', 'La passerelle', 'L’adresse de la box, par où passe tout ce qui va vers Internet.'],
    ['📣', 'ping', 'Envoie un petit message à une adresse et attend la réponse. « Délai d’attente dépassé » = pas de réponse.'],
  ],
  paths: () => [PATHS.cmd],
  schema: (v, st) => lan({
    gw: st.online ? v.gw : '? (à trouver)',
    a: { name: `PC de ${v.first}`, l1: st.online ? `${v.ip} ✓` : st.seen ? `${v.apipa} ✗` : 'Adresse IP : ?', l2: st.online ? 'Internet OK' : 'Internet ✗', state: st.online ? 'ok' : 'bad', flow: st.online },
    b: { name: `PC de ${v.colleague}`, l1: `${v.colIp} ✓`, l2: 'Internet OK', state: 'ok', flow: true },
  }),
  notes: () => [
    'Chaque PC est branché par câble sur le switch, lui-même relié à la box.',
    'Quand un PC démarre, il demande une adresse IP à la box : c’est le rôle du serveur DHCP.',
    'Sans adresse correcte, le PC ne peut pas sortir sur internet.',
  ],
  start: (v) => `Aller sur le PC de ${v.first} →`,
  where: (v) => `Sur le PC de ${v.first} (${v.host}) · tu pars du bureau`,

  sim(v, S) {
    const pc = { host: v.host, user: v.login, mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'apipa', apipa: v.apipa, dnsMode: 'auto', dns: [] };
    return netPC({ S, pc, world: officeWorld(v), show: ['cmd'], desk: {} }).el;
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.seen) S.coach('Regardons d’abord l’adresse du PC : tape ipconfig puis Entrée.');
    if (e.type === 'ipconfig' && !st.online) { st.seen = true; S.coach('Regarde bien la ligne « Adresse d’autoconfiguration IPv4 »…'); }
    if (e.type === 'renew' && e.ok) S.coach('Le PC a reçu une vraie adresse ✓ Dans la réponse, trouve la « Passerelle par défaut » (la box) et teste-la avec ping.');
    if (e.type === 'release') S.coach('Le PC a rendu son adresse : il n’en a plus du tout. Redemande-en une.');
    if (e.type === 'ping' && e.kind === 'fail') S.coach('Rien ne passe : normal, le PC n’a pas de vraie adresse pour sortir.');
    if (e.type === 'ping' && e.gw && e.ok) S.coach('La box répond ✓. Essaie maintenant plus loin : le phare d’internet, 8.8.8.8.');
    if (e.type === 'ping' && e.internet) S.coach('Internet répond. Le PC est réparé ! 🎉');
  },
  objectives: [
    openObj('cmd', 'l’invite de commandes', PATHS.cmd),
    {
      text: 'Affiche la configuration réseau du PC.', type: 'cmd', solution: 'ipconfig',
      hints: ['Sous Windows, la commande qui montre la configuration réseau commence par « ip » et finit par « config ».', 'C’est « ipconfig » : IP + configuration, collés ensemble.'],
      done: (e) => e.type === 'ipconfig',
    },
    {
      text: 'Demande une nouvelle adresse IP à la box.', type: 'cmd', solution: 'ipconfig /renew',
      hints: ['C’est la même commande, avec une option en plus. « Renouveler » se dit « renew » en anglais.', 'Sous Windows, les options commencent par une barre « / ». Tape ipconfig, un espace, puis l’option.'],
      done: (e) => e.type === 'renew' && e.ok,
    },
    {
      text: 'Teste la box : son adresse est dans la réponse.', type: 'cmd', solution: (v) => `ping ${v.gw}`,
      hints: ['La box, c’est la « Passerelle par défaut ». Relis la réponse de ipconfig /renew (ou retape ipconfig).', 'Tape ping, un espace, puis l’adresse de la passerelle.'],
      done: (e, v, st) => e.type === 'ping' && e.gw && e.ok && st.online,
    },
    {
      text: 'Vérifie qu’internet répond.', type: 'cmd', solution: 'ping 8.8.8.8',
      hints: ['La commande pour tester si une machine répond porte le nom du bruit d’un sonar.', 'C’est « ping », suivi d’une adresse sur internet. 8.8.8.8 est un serveur de Google, toujours allumé.'],
      done: (e, v, st) => e.type === 'ping' && e.internet && st.online,
    },
  ],
  quizzes: [{
    after: 1,
    q: (v, late, st) => (late || st.online
      ? `Au début, l’adresse du PC de ${v.first} commençait par 169.254. Ça voulait dire quoi ?`
      : 'Dans la réponse d’ipconfig, l’adresse du PC commence par 169.254. Qu’est-ce que ça veut dire ?'),
    options: (v) => [
      { t: 'Le PC n’a pas reçu d’adresse de la box : le serveur DHCP ne lui a pas répondu', ok: true, f: 'Exactement. Quand le DHCP ne répond pas, Windows se donne tout seul une adresse « de secours » en 169.254 (on appelle ça APIPA). Avec elle, impossible de sortir sur internet.' },
      { t: 'C’est une adresse normale, le problème est ailleurs', f: `Pas tout à fait. Sur ce réseau, les PC qui marchent ont une adresse en ${v.net}.x, comme celui de ${v.colleague}. 169.254, c’est une adresse « de secours ».` },
      { t: 'La box est en panne pour tout le monde', f: `Bonne idée de vérifier ! Mais ${v.colleague} a internet : la box fonctionne. Le souci vient de ce PC.` },
    ],
  }],
  lesson: () => [
    [c('ipconfig'), ' affiche la configuration réseau du PC.'],
    'Une adresse en 169.254 = le PC n’a pas eu d’adresse du serveur DHCP (APIPA).',
    [c('ipconfig /renew'), ' en redemande une, puis ', c('ping'), ' vérifie que ça répond.'],
  ],
  flemme: () => ['Adresse en 169.254 = pas d’adresse du DHCP → ', c('ipconfig /renew'), ' → ', c('ping'), ' pour vérifier.'],
});
