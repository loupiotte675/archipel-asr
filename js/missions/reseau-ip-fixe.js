// Île Réseau · Zone 1 · « Une adresse fixe pour le PC de l'accueil »
// On règle à la main l'adresse IP, le masque, la passerelle et le DNS (Propriétés IPv4 de Windows).
import { mission, c } from '../engine.js';
import { lan } from '../schema.js';
import { netPC } from '../sim/netpc.js';
import { people, lanNet, officeWorld } from './common.js';
import { h, rint } from '../ui.js';

export default mission({
  id: 'reseau-z1-ip-fixe',
  island: 'reseau', zone: 0, minutes: 6,
  title: 'Une adresse fixe pour l’accueil',
  words: ['ip', 'masque', 'passerelle', 'dns', 'ipfixe'],

  variant() {
    const [boss, recep] = people(2), n = lanNet();
    return { boss, recep, ...n, ip: n.free(100, 199), target: n.free(40, 60), host: `PC-ACCUEIL-0${rint(1, 3)}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: 'Direction', host: v.host, category: 'Réseau › Configuration',
    subject: 'Adresse fixe pour le PC de l’accueil',
    message: [`Bonjour, la nouvelle pointeuse doit toujours trouver le PC de l’accueil à la même adresse. Peux-tu lui mettre une adresse fixe ? Voici la fiche du réseau :`,
      fiche(v)],
    short: 'Mets l’adresse fixe de la fiche.',
    solved: `Le PC de l’accueil a maintenant toujours l’adresse ${v.target}.`,
  }),
  schema: (v, st) => lan({
    gw: v.gw, routerSub: 'passerelle',
    a: { name: 'PC de l’accueil', l1: st.fixed ? `${v.target} (fixe) ✓` : `${st.ip || v.ip}`, l2: st.fixed ? 'Adresse fixe' : 'Adresse donnée par le DHCP', state: st.fixed ? 'ok' : 'neutral', flow: st.fixed },
    b: { kind: 'server', name: 'Serveur SRV-DC01', l1: `${v.dc}`, l2: 'DNS de l’entreprise', state: 'neutral' },
  }),
  kid: () => 'Une adresse IP, c’est comme l’adresse d’une maison. Avec le masque 255.255.255.0, les 3 premiers nombres sont le nom de la rue, le dernier est le numéro de la maison. La passerelle, c’est la sortie du quartier (la box) pour aller ailleurs. Le DNS, c’est l’annuaire qui transforme les noms en adresses.',
  notes: (v) => [
    `Aujourd’hui, le PC reçoit son adresse du DHCP : elle peut changer d’un jour à l’autre.`,
    `Une adresse fixe, on l’écrit soi-même dans Windows : elle ne bouge plus.`,
    `Il faut 4 informations : l’adresse, le masque, la passerelle et le DNS. Elles sont sur la fiche du ticket.`,
  ],
  start: () => 'Aller sur le PC de l’accueil →',
  where: (v) => `Sur le PC de l’accueil (${v.host})`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const pc = { host: v.host, user: 'accueil', mac: v.mac, ll: v.ll, cable: true, mode: 'dhcp', state: 'ok', dnsMode: 'auto', dns: [] };
    return netPC({ S, pc, world: officeWorld(v), start: 'net' }).el;
  },
  react(e, v, st, S) {
    if (e.type === 'eth-props') S.coach('Dans la liste, sélectionne « Protocole Internet version 4 (TCP/IPv4) », puis « Propriétés ».');
    if (e.type === 'ipv4-open' && !st.fixed) S.coach('Choisis « Utiliser l’adresse IP suivante », puis recopie la fiche case par case.');
    if (e.type === 'ipv4-apply') {
      const k = e.cfg, bad = check(k, v);
      st.fixed = !bad;
      S.coach(bad || 'C’est enregistré ✓ Vérifie maintenant dans l’invite de commandes (en bas, barre des tâches).');
    }
    if (e.type === 'ping' && e.gw && e.ok && st.fixed) S.coach('La box répond : le PC communique avec sa nouvelle adresse. 🎉');
  },
  objectives: [
    {
      text: 'Ouvre les propriétés IPv4 de la carte Ethernet.', solution: 'touche la carte « Ethernet » › Propriétés › sélectionne « Protocole Internet version 4 (TCP/IPv4) » › Propriétés.',
      hints: ['Dans « Connexions réseau », touche la carte « Ethernet » pour voir son menu.', 'Choisis « Propriétés ». Dans la liste, l’IPv4 s’appelle « Protocole Internet version 4 (TCP/IPv4) ».'],
      done: (e) => e.type === 'ipv4-open',
    },
    {
      text: 'Écris l’adresse fixe, le masque, la passerelle et le DNS de la fiche, puis valide.',
      solution: '« Utiliser l’adresse IP suivante », remplis les 3 cases avec la fiche, puis le « Serveur DNS préféré ». OK, puis encore OK dans « Propriétés de Ethernet ».',
      hints: ['Coche « Utiliser l’adresse IP suivante » : les cases deviennent modifiables.', 'Recopie la fiche case par case. Pour valider : OK dans la fenêtre IPv4, puis OK dans « Propriétés de Ethernet ».'],
      done: (e, v) => e.type === 'ipv4-apply' && !check(e.cfg, v),
    },
    {
      text: 'Vérifie : la box (passerelle) doit répondre au ping.', type: 'cmd',
      solution: (v) => `ping ${v.gw}`,
      hints: ['Ouvre l’« Invite de commandes » avec la barre des tâches, en bas.', 'Tape ping suivi de l’adresse de la passerelle (sur la fiche).'],
      done: (e, v, st) => e.type === 'ping' && e.gw && e.ok && st.fixed,
    },
  ],
  quizzes: [
    {
      after: 1,
      q: () => 'À quoi sert la « passerelle par défaut » ?',
      options: () => [
        { t: 'C’est la porte de sortie vers les autres réseaux et internet (la box)', ok: true, f: 'Oui ! Pour parler à une machine qui n’est pas dans sa « rue », le PC passe par la passerelle. Sans elle, il ne parle qu’à ses voisins.' },
        { t: 'C’est l’adresse du PC lui-même', f: 'Non : l’adresse du PC, c’est la case « Adresse IP ». La passerelle, c’est la box.' },
        { t: 'C’est le serveur qui traduit les noms en adresses', f: 'Ça, c’est le DNS. La passerelle, c’est la sortie vers internet.' },
      ],
    },
    {
      after: 2,
      q: (v) => `Avec le masque 255.255.255.0, quelles machines sont « dans la même rue » que ${v.target} ?`,
      options: (v) => [
        { t: `Celles dont l’adresse commence par ${v.net}`, ok: true, f: `Exactement : le masque 255.255.255.0 dit que les 3 premiers nombres (${v.net}) sont la rue. Ces machines se parlent directement.` },
        { t: 'Toutes les machines du monde', f: 'Non : seulement celles de la même rue. Pour les autres, il faut passer par la passerelle.' },
        { t: `Seulement la box (${v.gw})`, f: `La box est dans la rue, mais elle n’est pas seule : toutes les adresses en ${v.net}.x le sont.` },
      ],
    },
  ],
  lesson: () => [
    'Propriétés de la carte Ethernet › IPv4 › « Utiliser l’adresse IP suivante ».',
    'Il faut 4 infos : l’adresse IP, le masque (la « rue »), la passerelle (la sortie) et le DNS (l’annuaire).',
    [c('ping'), ' vers la passerelle vérifie que le PC communique.'],
  ],
  flemme: () => ['Carte Ethernet › Propriétés › IPv4 › adresse, masque, passerelle, DNS › OK › ', c('ping'), ' pour vérifier.'],
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Fiche réseau'),
    [['Adresse IP', v.target], ['Masque', v.mask], ['Passerelle', v.gw], ['DNS', v.dc]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}

// Renvoie un conseil s'il y a une erreur, sinon rien.
function check(k, v) {
  if (k.mode !== 'static') return 'Le PC est encore en « automatique ». Choisis « Utiliser l’adresse IP suivante ».';
  if (k.ip !== v.target) return `L’adresse IP doit être ${v.target} (regarde la fiche).`;
  if (k.mask !== v.mask) return `Le masque doit être ${v.mask}.`;
  if (k.gw !== v.gw) return `La passerelle doit être ${v.gw} : c’est l’adresse de la box.`;
  if (k.dns[0] !== v.dc) return `Le serveur DNS préféré doit être ${v.dc} : c’est le serveur de l’entreprise.`;
  return null;
}
