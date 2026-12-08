// Île Réseau · Zone 3 · « L'intranet est introuvable »
// Le PC utilise le DNS de Google (8.8.8.8) au lieu de celui de l'entreprise : internet marche, l'intranet non.
import { mission, c } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { people, office, lanNet, officeWorld } from './common.js';

const INTRA = 'intranet.entreprise.local';

export default mission({
  id: 'reseau-z3-dns',
  island: 'reseau', zone: 2, minutes: 6,
  title: 'L’intranet est introuvable',
  words: ['dns', 'nslookup', 'ipconfigall'],

  variant() {
    const [p] = people(1), o = office(), n = lanNet();
    return { ...p, ...o, ...n, ip: n.free(100, 199), intranet: n.free(20, 40) };
  },
  ticket: (v) => ({
    from: v.full, service: v.service, host: v.host, category: 'Réseau › Accès aux sites',
    subject: 'Impossible d’ouvrir l’intranet',
    message: `Bonjour, je n’arrive plus à ouvrir l’intranet (${INTRA}) : « Ce site est inaccessible ». Par contre, Google marche très bien. Hier, un stagiaire a « optimisé » mon PC… ${v.first}`,
    short: 'Google marche, l’intranet non.',
    solved: `${v.first} peut de nouveau ouvrir l’intranet.`,
  }),
  schema: (v, st) => lan({
    gw: v.gw, routerSub: 'passerelle',
    a: { name: `PC de ${v.first}`, l1: v.ip, l2: st.fixed ? `DNS : ${v.dc} ✓` : 'DNS : ?', state: st.fixed ? 'ok' : 'neutral', flow: st.fixed },
    b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: `DNS : connaît « intranet »`, state: 'neutral' },
    extra: '<text x="196" y="38" font-size="10.5" fill="#5b6b78">DNS de Google (8.8.8.8) :</text><text x="196" y="51" font-size="10.5" fill="#5b6b78">connaît internet,</text><text x="196" y="64" font-size="10.5" fill="#5b6b78">pas l’intranet</text>',
  }),
  kid: () => 'Le DNS, c’est l’annuaire du réseau : on lui donne un nom, il répond avec l’adresse. L’annuaire de Google connaît tous les sites du monde, mais pas l’intranet de ton entreprise. Lui, il n’est écrit que dans l’annuaire du serveur de l’entreprise.',
  notes: (v) => [
    'Pour ouvrir un site, le PC demande d’abord son adresse au serveur DNS.',
    `Dans l’entreprise, le bon serveur DNS est SRV-DC01 (${v.dc}). Il connaît les noms internes ET il sait demander les noms d’internet.`,
    'Si le PC demande au mauvais annuaire, le nom est « introuvable ».',
  ],
  start: (v) => `Aller sur le PC de ${v.first} →`,
  where: (v) => `Sur le PC de ${v.first} (${v.host})`,

  sim(v, S) {
    const pc = { host: v.host, user: v.login, mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'static', dns: ['8.8.8.8'] };
    const world = officeWorld(v);
    world.hosts[v.intranet] = { name: 'SRV-INTRA', ttl: 128 };
    world.records[INTRA] = v.intranet;
    return netPC({ S, pc, world }).el;
  },
  react(e, v, st, S) {
    if ((e.type === 'ping' || e.type === 'nslookup') && /intranet/.test(e.name || e.target || '') && !st.fixed) S.coach('Le nom est introuvable. Qui est chargé de trouver les noms ? Regarde avec ipconfig /all.');
    if (e.type === 'ipconfig' && e.all && !st.fixed) S.coach('Regarde la ligne « Serveurs DNS » : c’est 8.8.8.8, le DNS de Google. Ce n’est pas celui de l’entreprise !');
    if (e.type === 'ipv4-apply') {
      const k = e.cfg;
      if (k.mode !== 'dhcp') { st.fixed = false; S.coach('Attention : l’adresse IP doit rester en « automatique ». On ne change que le DNS.'); return; }
      st.fixed = k.dnsMode === 'auto' || k.dns[0] === v.dc;
      S.coach(st.fixed ? 'Le DNS est corrigé ✓ Vérifie avec nslookup.' : `Le serveur DNS préféré doit être celui de l’entreprise : ${v.dc} (ou « automatiquement »).`);
    }
    if (e.type === 'nslookup' && e.ok && /intranet/.test(e.name)) S.coach(`Le DNS a trouvé l’intranet : ${e.ip} 🎉`);
  },
  objectives: [
    {
      text: `Essaie de joindre l’intranet : ping ${INTRA}.`, type: 'cmd', solution: `ping ${INTRA}`,
      hints: ['On reproduit d’abord le problème : on « appelle » l’intranet par son nom.', `Tape ping, un espace, puis le nom : ${INTRA}.`],
      done: (e) => (e.type === 'ping' || e.type === 'nslookup') && /intranet/.test(e.name || e.target || ''),
    },
    {
      text: 'Regarde quel serveur DNS le PC utilise.', type: 'cmd', solution: 'ipconfig /all',
      hints: ['La commande ipconfig a une option qui montre TOUT, y compris le DNS.', '« Tout » se dit « all » en anglais : ipconfig /all.'],
      done: (e) => e.type === 'ipconfig' && e.all,
    },
    {
      text: 'Remets le bon DNS dans les propriétés IPv4.',
      solution: (v) => `Connexions réseau › Ethernet › Propriétés › IPv4 › « Obtenir les adresses des serveurs DNS automatiquement » (ou ${v.dc}) › OK › OK.`,
      hints: ['Ouvre « Connexions réseau » (barre des tâches en bas), puis la carte Ethernet › Propriétés › IPv4.', (v) => `En bas, le DNS a été écrit à la main. Choisis « automatiquement » : le DHCP donnera le bon (${v.dc}).`],
      done: (e, v, st) => e.type === 'ipv4-apply' && st.fixed,
    },
    {
      text: `Vérifie : nslookup ${INTRA}.`, type: 'cmd', solution: `nslookup ${INTRA}`,
      hints: ['nslookup pose directement la question au serveur DNS : « quelle est l’adresse de ce nom ? »', `Tape nslookup suivi du nom : ${INTRA}.`],
      done: (e, v, st) => e.type === 'nslookup' && e.ok && /intranet/.test(e.name) && st.fixed,
    },
  ],
  quizzes: [{
    after: 1,
    q: () => 'Pourquoi Google marche, mais pas l’intranet ?',
    options: () => [
      { t: 'Le DNS de Google connaît internet, mais pas les noms internes de l’entreprise', ok: true, f: 'Exactement ! L’intranet n’est écrit que dans l’annuaire du serveur de l’entreprise. Il faut donc que le PC lui pose la question.' },
      { t: 'Le serveur de l’intranet est en panne', f: 'Si c’était le cas, le nom serait quand même trouvé (seule la connexion échouerait). Ici, c’est le NOM qui est introuvable : c’est un souci d’annuaire (DNS).' },
      { t: 'Le câble réseau est abîmé', f: 'Non : Google marche, donc le câble et internet vont bien.' },
    ],
  }],
  lesson: () => [
    'Le DNS est l’annuaire : il transforme un nom en adresse IP.',
    [c('ipconfig /all'), ' montre quel serveur DNS le PC utilise.'],
    [c('nslookup'), ' interroge le DNS pour vérifier qu’un nom est trouvé.'],
  ],
  flemme: () => ['Nom introuvable → ', c('ipconfig /all'), ' (quel DNS ?) → bon DNS dans IPv4 → ', c('nslookup'), ' pour vérifier.'],
});
