// Île Réseau · Zone 4 · « Un réseau à part pour les téléphones »
// Dans UniFi Network : créer un réseau « Voix » avec un VLAN, puis mettre les ports des téléphones dedans.
import { mission, c } from '../engine.js';
import { vlanSchema } from '../schema.js';
import { unifi } from '../sim/unifi.js';
import { people, lanNet } from './common.js';
import { h, pick, rint } from '../ui.js';

const GREEN = '#27b36a', BLUE = '#006fff';
const isVoice = (name) => /^voix$/i.test((name || '').trim());

export default mission({
  id: 'reseau-z4-vlan',
  island: 'reseau', zone: 3, minutes: 7,
  title: 'Un réseau à part pour les téléphones',
  words: ['vlan', 'switch', 'poe', 'unifi'],

  variant() {
    const [boss] = people(1), n = lanNet(), vlan = pick([20, 30, 40]), p0 = pick([4, 5]);
    return { boss, ...n, vlan, voiceGw: `192.168.${vlan}.1`, phonePorts: [p0, p0 + 1, p0 + 2], ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: 'Direction', category: 'Réseau › Switch / VLAN',
    subject: 'Réseau séparé pour les nouveaux téléphones',
    message: [`Bonjour, le prestataire a branché 3 téléphones IP sur les ports ${v.phonePorts.join(', ')} du switch. Il demande qu’ils soient dans un réseau à part, appelé « Voix ». Voici ses consignes :`, fiche(v)],
    short: 'Crée le réseau « Voix » et mets les ports des téléphones dedans.',
    solved: `Les téléphones sont dans leur propre réseau (VLAN ${v.vlan}).`,
  }),
  intro: () => '🧭 Ici, pas d’invite de commandes : on règle le réseau depuis la console UniFi, dans le navigateur.',
  schema: (v, st) => {
    const done = st.portsOk;
    const nets = [{ name: 'Default', vlan: 1, color: GREEN, subnet: `${v.net}.0/24 (les PC)` }, { name: 'Voix', vlan: v.vlan, color: BLUE, subnet: `192.168.${v.vlan}.0/24 (les téléphones)` }];
    return vlanSchema({
      gwLabel: 'Cloud Gateway Ultra', nets: done ? nets : [nets[0], { ...nets[1], name: 'Voix (à créer)' }],
      devices: [
        { kind: 'pc', name: 'PC 1', port: 1, net: 0 }, { kind: 'pc', name: 'PC 2', port: 2, net: 0 },
        ...v.phonePorts.map((p, i) => ({ kind: 'phone', name: `Tél. ${i + 1}`, port: p, net: done ? 1 : 0 })),
      ],
    });
  },
  kid: () => 'Un VLAN, c’est comme des couloirs de couleur dans un même immeuble. Les PC marchent dans le couloir vert, les téléphones dans le couloir bleu. Ils sont dans le même bâtiment (le même switch, les mêmes câbles), mais chacun reste dans son couloir.',
  notes: () => [
    'Aujourd’hui, tout le monde est dans le même réseau, « Default » (VLAN 1).',
    'On va créer un 2ᵉ réseau, « Voix », avec son propre numéro de VLAN et ses propres adresses.',
    'Ensuite, on dit au switch : « les ports des téléphones vont dans le réseau Voix ».',
  ],
  start: () => 'Ouvrir la console UniFi →',
  where: () => 'Console UniFi Network · site « Bureau »',
  memo: (v) => fiche(v),

  sim(v, S) {
    const ports = {};
    for (let p = 1; p <= 8; p++) ports[p] = { network: 'Default', poe: true };
    const model = {
      site: 'Bureau', gatewayName: 'Cloud Gateway Ultra',
      networks: [{ name: 'Default', vlan: 1, gw: v.gw, prefix: 24, dhcp: true }],
      devices: [
        { id: 'gw', name: 'Passerelle', model: 'Cloud Gateway Ultra', ip: v.gw, type: 'gateway' },
        { id: 'sw', name: 'Switch bureau', model: 'USW Lite 8 PoE', ip: `${v.net}.2`, type: 'switch', ports: 8 },
      ],
      ports,
      clients: [
        { name: 'PC-COMPTA-01', kind: 'pc', port: 1, host: 101 }, { name: 'PC-COMPTA-02', kind: 'pc', port: 2, host: 102 },
        ...v.phonePorts.map((p, i) => ({ name: `Yealink T54W (${['accueil', 'compta', 'direction'][i]})`, kind: 'phone', port: p, host: 21 + i })),
      ],
    };
    S.st.model = model;
    return unifi({ S, model, start: 'dashboard' }).el;
  },
  react(e, v, st, S) {
    const m = st.model;
    if (e.type === 'uf-new-network') S.coach('Remplis le nom et la passerelle. Pour choisir le numéro de VLAN, passe « Advanced » sur « Manual ».');
    if (e.type === 'uf-net-created') {
      st.netOk = netOk(e, v);
      if (st.netOk) S.coach('Le réseau « Voix » existe ✓ Maintenant, va dans « UniFi Devices » (2ᵉ icône à gauche) et ouvre le switch.');
      else S.coach(`Ce réseau ne correspond pas à la fiche (${netProblem(e, v)}). Supprime-le avec 🗑 et recommence.`);
    }
    if (e.type === 'uf-net-deleted') st.netOk = m.networks.some((n) => netOk(n, v));
    if (e.type === 'uf-ports') S.coach(st.netOk ? `Touche les ports ${v.phonePorts.join(', ')} (ceux des téléphones), puis choisis le réseau « Voix ».` : 'Il faut d’abord créer le réseau « Voix » (Settings › Networks).');
    if (e.type === 'uf-clients' && st.portsOk) S.coach(`Bravo : les PC restent en ${v.net}.x, les téléphones ont maintenant une adresse en 192.168.${v.vlan}.x.`);
    if (e.type === 'uf-ports-applied') {
      st.portsOk = portsOk(m, v);
      const pcMoved = [1, 2].some((p) => m.ports[p].network !== 'Default');
      S.coach(st.portsOk ? 'Les ports des téléphones sont dans « Voix » ✓ Regarde maintenant « Client Devices » (3ᵉ icône).'
        : pcMoved ?'Attention : les PC (ports 1 et 2) doivent rester dans « Default ».' : `Il faut les 3 ports ${v.phonePorts.join(', ')} dans « Voix ».`);
    }
  },
  objectives: [
    {
      text: 'Crée le réseau « Voix » avec le bon VLAN.',
      solution: (v) => `Settings (roue dentée) › Networks › Create New : nom « Voix », passerelle ${v.voiceGw} /24, Advanced › Manual › VLAN ID ${v.vlan} › Add Network.`,
      hints: ['Les réglages sont dans « Settings » : la roue dentée, en bas du menu de gauche. Puis « Networks ».', (v) => `« Create New ». Pour le numéro de VLAN (${v.vlan}), il faut passer « Advanced » sur « Manual ».`],
      done: (e, v, st) => st.netOk,
    },
    {
      text: 'Ouvre le switch et son « Port Manager ».',
      solution: '2ᵉ icône à gauche (UniFi Devices) › « Switch bureau » › onglet « Port Manager ».',
      hints: ['Les switchs sont dans « UniFi Devices » : la 2ᵉ icône du menu de gauche.', 'Touche « Switch bureau », puis l’onglet « Port Manager ».'],
      done: (e) => e.type === 'uf-ports',
    },
    {
      text: 'Mets les ports des téléphones dans « Voix », puis applique.',
      solution: (v) => `Touche les ports ${v.phonePorts.join(', ')} › Primary Network : Voix › Apply Changes.`,
      hints: [(v) => `Les téléphones sont sur les ports ${v.phonePorts.join(', ')}. Touche-les : tu peux en choisir plusieurs.`, 'Dans « Primary Network (Native VLAN) », choisis « Voix », puis « Apply Changes ».'],
      done: (e, v, st) => e.type === 'uf-ports-applied' && st.portsOk,
    },
    {
      text: 'Vérifie que les téléphones ont une adresse du réseau Voix.',
      solution: '3ᵉ icône à gauche (Client Devices) : les téléphones sont dans « Voix ».',
      hints: ['Les appareils branchés sont dans « Client Devices » : la 3ᵉ icône du menu de gauche.', (v) => `Les téléphones doivent avoir une adresse en 192.168.${v.vlan}.x.`],
      done: (e, v, st) => e.type === 'uf-clients' && st.portsOk && e.list.filter((x) => x.kind === 'phone').every((x) => isVoice(x.network)),
    },
  ],
  quizzes: [
    {
      after: 0,
      q: () => 'Un VLAN, c’est quoi ?',
      options: () => [
        { t: 'Un réseau séparé, qui passe par les mêmes câbles et le même switch', ok: true, f: 'Oui ! Le switch « colorie » chaque appareil selon son VLAN. Les couleurs ne se mélangent pas, sauf si la passerelle les autorise.' },
        { t: 'Un câble spécial pour les téléphones', f: 'Non : les téléphones utilisent les mêmes câbles réseau. Le VLAN est un réglage, pas un câble.' },
        { t: 'Un deuxième switch qu’il faut acheter', f: 'Justement, pas besoin ! Le VLAN permet d’avoir plusieurs réseaux sur UN seul switch.' },
      ],
    },
    {
      after: 2,
      q: () => 'Pourquoi mettre les téléphones dans un réseau à part ?',
      options: () => [
        { t: 'Pour que la voix ne soit pas gênée par le reste, et pour la sécurité', ok: true, f: 'Exactement. La voix a besoin d’un réseau calme (pas de coupure pendant un appel), et un réseau séparé limite les dégâts en cas de problème.' },
        { t: 'Parce que les téléphones ne savent pas utiliser le réseau Default', f: 'Ils sauraient, mais ce serait moins bien : la voix serait mélangée avec les gros téléchargements des PC.' },
        { t: 'Pour que les téléphones aillent plus vite sur internet', f: 'Ce n’est pas le but : un téléphone a besoin d’un réseau stable, pas d’internet rapide.' },
      ],
    },
  ],
  lesson: (v) => [
    `Settings › Networks › Create New : un nom, une passerelle et un VLAN (${v.vlan}) en « Manual ».`,
    'UniFi Devices › le switch › Port Manager : chaque port a son « Primary Network ».',
    'Client Devices montre dans quel réseau est chaque appareil, et son adresse.',
  ],
  flemme: () => 'Settings › Networks › Create New (VLAN en Manual) → Switch › Port Manager › Primary Network → Client Devices pour vérifier.',
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Consignes du prestataire'),
    [['Nom du réseau', 'Voix'], ['VLAN ID', String(v.vlan)], ['Passerelle', `${v.voiceGw} /24`], ['Ports des téléphones', v.phonePorts.join(', ')]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}
const netOk = (n, v) => isVoice(n.name) && n.vlan === v.vlan && n.gw === v.voiceGw && n.prefix === 24;
function netProblem(n, v) {
  if (!isVoice(n.name)) return 'le nom doit être « Voix »';
  if (n.vlan !== v.vlan) return n.manual ? `VLAN ${n.vlan} au lieu de ${v.vlan}` : `en « Auto », UniFi a choisi le VLAN ${n.vlan} au lieu de ${v.vlan}`;
  if (n.gw !== v.voiceGw) return `passerelle ${n.gw} au lieu de ${v.voiceGw}`;
  return 'la taille doit être /24';
}
function portsOk(m, v) {
  const voice = m.networks.find((n) => netOk(n, v));
  return !!voice && v.phonePorts.every((p) => m.ports[p].network === voice.name) && [1, 2].every((p) => m.ports[p].network === 'Default');
}
