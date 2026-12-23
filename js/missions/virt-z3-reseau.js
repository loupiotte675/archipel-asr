// Île Virtualisation · Zone 3 · Les commutateurs virtuels : externe / interne / privé, créer le commutateur
// externe, un réseau privé de test, le VLAN d'une VM, la carte « non connectée », et le boss « la DMZ ».
import { h, pick, rint, flow, exObj, wrap, ex, tk, vmission, hvServer, hvHost, baseVMs, openHv, hvCoach, act, PATH_HV, mkVM } from './virt-common.js';

const CAT = 'Commutateurs virtuels';
const sim = (v, S, H, exs) => { S.st.H = H; return wrap(exs ? ex(S, exs) : null, hvServer({ S, H }).el); };
const fleet = (more = [], o = {}) => { const H = hvHost(o); H.vms = [...baseVMs(), ...more]; return H; };
const viaOk = (e, v) => (v.route === 'clic' ? e.via === 'gui' : e.via === 'ps');
const SW = { external: 'externe', internal: 'interne', private: 'privé' };
const swObj = (text, test, clic, ps) => ({ text, solution: (v) => (v.route === 'clic' ? clic(v) : ps(v)), hints: [(v) => (v.route === 'clic' ? 'Actions de l’hôte : « Gestionnaire de commutateur virtuel… ».' : 'New-VMSwitch -Name … (-NetAdapterName … pour externe, -SwitchType Private / Internal sinon).')], done: (e, v) => e.type === 'hv-switch' && viaOk(e, v) && test(e, v) });
const nicObj = (text, test, clic, ps) => act(text, clic, ps, (e, v, st) => e.type === 'hv-nic' && test(e, v, st), ['Sélectionne la VM › Paramètres… › page « Carte réseau ».', 'Connect-VMNetworkAdapter -VMName … -SwitchName …']);

// ========== 1. Trois sortes de commutateurs ==========
const types = vmission({
  id: 'virt-z3-types', zone: 3, n: 1, minutes: 10,
  title: 'Externe, interne, privé',
  words: ['commutateur'],
  ticket: (v) => tk(v, CAT, 'Les commutateurs de SRV-HV01', 'Pour la documentation réseau : quels commutateurs virtuels existent sur SRV-HV01, et de quel type ? Et apprends à reconnaître les trois sortes.', 'Lister les commutateurs, connaître les types.', 'Les commutateurs sont documentés.'),
  intro: () => '🧭 Un COMMUTATEUR VIRTUEL, c’est un switch « en logiciel » dans Hyper-V : on y branche les cartes réseau des VM. EXTERNE : relié à une vraie carte réseau du serveur : les VM sortent sur le réseau de l’entreprise. INTERNE : les VM + l’hôte, sans sortir. PRIVÉ : les VM entre elles seulement.',
  schema: () => flow([['🌍', 'Externe', 'VM ↔ réseau'], ['🏠', 'Interne', 'VM ↔ hôte'], ['🔒', 'Privé', 'VM ↔ VM']], -1),
  kid: () => 'Un commutateur virtuel relie les VM. Externe : elles accèdent au vrai réseau. Interne : elles parlent entre elles et avec l’hôte. Privé : elles parlent seulement entre elles. Un mauvais type explique souvent une VM sans Internet.',
  compare: () => [
    ['🌐', 'Externe', 'Relié à une carte réseau de l’hôte.'],
    ['🖥️', 'Interne', 'Les VM et l’hôte, rien d’autre.'],
    ['🔒', 'Privé', 'Les VM entre elles seulement.'],
  ],
  paths: () => [{ goal: 'Lister les commutateurs', clic: ['Gestionnaire Hyper-V', 'Gestionnaire de commutateur virtuel…'], raccourci: ['PowerShell', 'Get-VMSwitch'] }],
  notes: () => ['Un commutateur externe « prend » la carte réseau physique : l’hôte passe lui aussi par le commutateur.'],
  sim(v, S) { const H = fleet([], { switches: [{ name: 'LAN', type: 'external', nic: 'Ethernet' }, { name: 'Labo', type: 'private', nic: null }] }); return sim(v, S, H, [
    { id: 'sort', kind: 'sort', title: '🔀 Quel commutateur ?', cats: [{ id: 'external', label: '🌍 Externe' }, { id: 'internal', label: '🏠 Interne' }, { id: 'private', label: '🔒 Privé' }], items: [{ t: 'Le serveur de fichiers doit être joignable par tous les PC', cat: 'external', why: 'Il doit sortir sur le réseau.' }, { t: 'Deux VM de test qui ne doivent rien toucher d’autre', cat: 'private', why: 'Isolées entre elles.' }, { t: 'Une VM qui échange des fichiers avec l’hôte seulement', cat: 'internal', why: 'VM + hôte.' }] },
    { id: 'doc', kind: 'ask', title: '📋 La documentation', questions: [{ q: 'Nom du commutateur PRIVÉ de SRV-HV01 :', a: ['Labo', 'labo'], ph: 'nom', why: 'Labo (Private).' }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [exObj('sort', 'Range les besoins.', 'Fichiers : externe ; test : privé ; échange avec l’hôte : interne.'), act('Affiche la liste des commutateurs.', 'Gestionnaire de commutateur virtuel….', 'Get-VMSwitch', (e) => e.type === 'hv-swmgr' || e.type === 'hv-swlist', ['Actions de l’hôte : « Gestionnaire de commutateur virtuel… ».', 'Get-VMSwitch']), exObj('doc', 'Complète la documentation.', 'Labo.')],
  lesson: () => ['Externe = réseau.', 'Interne = hôte.', 'Privé = VM entre elles.'],
  flemme: () => 'Externe = réseau. Interne = hôte. Privé = VM seules.',
});
// Les événements hv-swmgr (Gestionnaire) n'ont pas de via : on l'ajoute ici.
types.objectives[1].done = (e, v) => (v.route === 'clic' ? e.type === 'hv-swmgr' : e.type === 'hv-swlist');

// ========== 2. Le commutateur externe ==========
const externe = vmission({
  id: 'virt-z3-externe', zone: 3, n: 2, minutes: 12,
  title: 'Relier les VM au réseau',
  words: ['commutateur', 'vm'],
  variant: () => ({ sw: pick(['LAN', 'Externe', 'vSwitch-LAN']), vm: pick(['SRV-WEB01', 'SRV-GED01']) }),
  ticket: (v) => tk(v, CAT, 'Pas de réseau sur le nouvel hôte', `Sur le nouvel hôte, la VM ${v.vm} n’a pas de réseau : il n’y a encore AUCUN commutateur. Crée un commutateur externe nommé « ${v.sw} » sur la carte « Ethernet », puis branche ${v.vm} dessus.`, 'Créer le commutateur externe, brancher la VM.', `${v.vm} est sur le réseau.`),
  intro: () => '🧭 Sans commutateur, une VM est comme un PC sans câble. On crée un commutateur EXTERNE, relié à une carte réseau physique (ici « Ethernet »), puis on branche la carte réseau de la VM dessus (Paramètres › Carte réseau, ou Connect-VMNetworkAdapter).',
  schema: () => flow([['🔌', 'Carte Ethernet', 'du serveur'], ['🔀', 'Commutateur externe', ''], ['📦', 'La VM', 'branchée']], -1),
  kid: () => 'Pour qu’une VM soit joignable au bureau, on crée un commutateur externe lié à une carte réseau de l’hôte, puis on y branche la carte de la VM. La création coupe le réseau de l’hôte quelques secondes. On évite donc de le faire en pleine journée.',
  compare: () => [
    ['🔀', 'Le commutateur externe', 'Gestionnaire de commutateur virtuel › Externe.'],
    ['💻', 'La VM', 'Paramètres › Carte réseau › choisir ce commutateur.'],
  ],
  paths: (v) => [{ goal: 'Créer et brancher', clic: ['Gestionnaire Hyper-V', 'Gestionnaire de commutateur virtuel…', 'Externe', v.sw, 'Ethernet', 'Créer', v.vm, 'Paramètres…', 'Carte réseau'], raccourci: ['PowerShell', `New-VMSwitch -Name ${v.sw} -NetAdapterName Ethernet`, `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName ${v.sw}`] }],
  notes: () => ['Créer un commutateur externe coupe le réseau de l’hôte une seconde : on le fait quand personne ne travaille dessus.'],
  sim(v, S) { const H = hvHost({ switches: [], vms: [mkVM({ name: v.vm, state: 'running', ip: '192.168.10.41', nic: { sw: null, vlan: 0, mac: '00-15-5D-0A-1B-2C' } })] }); return sim(v, S, H); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-switch' && e.name !== v.sw) S.coach(`Le ticket demande le nom « ${v.sw} ».`); if (e.type === 'hv-switch' && e.name === v.sw) S.coach(`Commutateur créé ✓ Maintenant, branche ${v.vm} dessus.`); },
  objectives: [openHv, swObj((v) => `Crée le commutateur externe « ${v.sw} » sur Ethernet.`, (e, v) => e.name === v.sw && e.nic === 'Ethernet', (v) => `Gestionnaire de commutateur virtuel… › Type : Externe › Nom : ${v.sw} › Carte : Ethernet › Créer.`, (v) => `New-VMSwitch -Name ${v.sw} -NetAdapterName Ethernet`),
    nicObj((v) => `Branche ${v.vm} sur « ${v.sw} ».`, (e, v) => e.name === v.vm && e.sw === v.sw, (v) => `${v.vm} › Paramètres… › Carte réseau › ${v.sw} › OK.`, (v) => `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName ${v.sw}`)],
  lesson: () => ['Externe = sur une vraie carte.', 'Puis brancher la VM.'],
  flemme: () => 'Créer l’externe, y brancher la VM.',
});

// ========== 3. Un réseau privé de test ==========
const prive = vmission({
  id: 'virt-z3-prive', zone: 3, n: 3, minutes: 12,
  title: 'Le bac à sable',
  words: ['commutateur'],
  variant: () => ({ sw: pick(['Labo', 'Test-Prive', 'BacASable']) }),
  ticket: (v) => tk(v, CAT, 'Tester sans danger', `On va tester une mise à jour sur LAB-SRV et LAB-PC. Elles ne doivent JAMAIS toucher le vrai réseau. Crée un commutateur privé « ${v.sw} » et branche les deux VM dessus.`, 'Créer un commutateur privé, y brancher les deux VM.', 'Les VM de test sont isolées.'),
  intro: () => '🧭 Un commutateur PRIVÉ relie des VM entre elles, et rien d’autre : ni l’hôte, ni le réseau de l’entreprise. Parfait pour tester sans risque (un virus, un faux serveur DHCP…).',
  schema: () => flow([['📦', 'LAB-SRV', ''], ['🔒', 'Commutateur privé', ''], ['📦', 'LAB-PC', '']], -1),
  kid: () => 'Pour tester un logiciel douteux ou une copie de serveur, on isole la VM. Un commutateur privé ne relie que les VM entre elles : rien ne sort vers le réseau du bureau. Il n’y a ni Internet ni DHCP : on règle les adresses à la main.',
  compare: () => [
    ['🔒', 'Le commutateur privé', 'Aucun lien avec l’hôte ni avec le réseau.'],
  ],
  paths: (v) => [{ goal: 'Réseau privé', clic: ['Gestionnaire de commutateur virtuel…', 'Privé', v.sw, 'Créer', 'chaque VM › Paramètres… › Carte réseau'], raccourci: [`New-VMSwitch -Name ${v.sw} -SwitchType Private`, `Connect-VMNetworkAdapter -VMName LAB-SRV -SwitchName ${v.sw}`, `Connect-VMNetworkAdapter -VMName LAB-PC -SwitchName ${v.sw}`] }],
  notes: () => ['Sur un commutateur privé, il n’y a pas de DHCP : on met des adresses IP fixes dans les VM (ou un DHCP de test).'],
  sim(v, S) { return sim(v, S, fleet([mkVM({ name: 'LAB-SRV', nic: { sw: 'LAN', vlan: 0, mac: '00-15-5D-0A-1B-31' } }), mkVM({ name: 'LAB-PC', os: 'Windows 11', nic: { sw: 'LAN', vlan: 0, mac: '00-15-5D-0A-1B-32' } })])); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-switch' && e.name === v.sw && e.kind !== 'private') S.coach(`« ${v.sw} » est ${SW[e.kind]}, pas privé. Pour un vrai bac à sable : Privé.`); },
  objectives: [openHv, { text: (v) => `Crée le commutateur privé « ${v.sw} ».`, solution: (v) => (v.route === 'clic' ? `Gestionnaire de commutateur virtuel… › Privé › ${v.sw} › Créer.` : `New-VMSwitch -Name ${v.sw} -SwitchType Private`), hints: ['Type : Privé.'], done: (e, v, st) => e.type === 'hv-switch' && viaOk(e, v) && e.name === v.sw && st.H.switches.find((s) => s.name === v.sw)?.type === 'private' },
    nicObj((v) => `Branche LAB-SRV sur « ${v.sw} ».`, (e, v) => e.name === 'LAB-SRV' && e.sw === v.sw, (v) => `LAB-SRV › Paramètres… › Carte réseau › ${v.sw}.`, (v) => `Connect-VMNetworkAdapter -VMName LAB-SRV -SwitchName ${v.sw}`),
    nicObj((v) => `Branche LAB-PC sur « ${v.sw} ».`, (e, v) => e.name === 'LAB-PC' && e.sw === v.sw, (v) => `LAB-PC › Paramètres… › Carte réseau › ${v.sw}.`, (v) => `Connect-VMNetworkAdapter -VMName LAB-PC -SwitchName ${v.sw}`)],
  lesson: () => ['Privé = VM entre elles.', 'Parfait pour tester.'],
  flemme: () => 'Test isolé = commutateur privé.',
});

// ========== 4. Le VLAN d'une VM ==========
const vlan = vmission({
  id: 'virt-z3-vlan', zone: 3, n: 4, minutes: 12,
  title: 'Le bon VLAN',
  words: ['commutateur', 'vlan'],
  variant: () => ({ vm: pick(['SRV-TOIP01', 'SRV-CAM01', 'SRV-WIFI01']), id: pick([20, 30, 40, 50]) }),
  ticket: (v) => tk(v, CAT, `${v.vm} n’a pas d’adresse`, `La VM ${v.vm} doit être dans le VLAN ${v.id} (c’est écrit dans la doc réseau), mais elle a une adresse en 169.254 : elle ne reçoit pas d’adresse du DHCP. Le commutateur est bon. Règle le VLAN de sa carte réseau.`, 'Mettre le bon VLAN sur la carte de la VM.', `${v.vm} reçoit une adresse.`),
  intro: () => '🧭 Le port du vrai switch où est branché l’hôte transporte plusieurs VLAN. Chaque VM doit dire dans quel VLAN elle va : c’est l’IDENTIFICATION VLAN de sa carte réseau (Paramètres › Carte réseau, ou Set-VMNetworkAdapterVlan -Access -VlanId). Mauvais VLAN = pas de DHCP = adresse 169.254.',
  schema: () => flow([['📦', 'La VM', 'VLAN ?'], ['🔀', 'Commutateur', 'tous les VLAN'], ['🏢', 'Le réseau', 'VLAN 10, 20, 30…']], -1),
  kid: () => 'Un VLAN sépare le réseau en plusieurs réseaux logiques, chacun avec un numéro. Le commutateur virtuel laisse passer plusieurs VLAN, et la carte de la VM doit indiquer le sien. Si le numéro est absent ou faux, la VM n’a pas d’adresse ou n’est joignable par personne.',
  compare: () => [
    ['🏷️', 'Le VLAN de la carte', 'Paramètres › Carte réseau › Activer l’identification VLAN › numéro.'],
  ],
  paths: (v) => [{ goal: 'Mettre le VLAN', clic: ['Gestionnaire Hyper-V', v.vm, 'Paramètres…', 'Carte réseau', 'Activer l’identification LAN virtuelle', String(v.id)], raccourci: ['PowerShell', `Set-VMNetworkAdapterVlan -VMName ${v.vm} -Access -VlanId ${v.id}`, `Get-VMNetworkAdapter -VMName ${v.vm}`] }],
  notes: () => ['Le port du vrai switch doit être en « trunk » (étiqueté) pour laisser passer plusieurs VLAN vers l’hôte.'],
  sim(v, S) { const ip = `192.168.${v.id}.${rint(20, 60)}`; S.st.ip = ip; return sim(v, S, fleet([mkVM({ name: v.vm, state: 'running', ip, needVlan: v.id })]), [{ id: 'ip', kind: 'ask', title: '🌐 Après', questions: [{ q: `Nouvelle adresse IP de ${v.vm} :`, a: [ip], ph: '192.168.…', why: ip }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-nic' && e.name === v.vm && e.vlan && e.vlan !== v.id) S.coach(`VLAN ${e.vlan} : ce n’est pas celui de la doc (${v.id}). Toujours 169.254.`); },
  objectives: [openHv, act((v) => `Mets ${v.vm} dans le VLAN ${v.id}.`, (v) => `${v.vm} › Paramètres… › Carte réseau › cocher l’identification LAN virtuelle › ${v.id} › OK.`, (v) => `Set-VMNetworkAdapterVlan -VMName ${v.vm} -Access -VlanId ${v.id}`, (e, v) => e.type === 'hv-nic' && e.name === v.vm && e.vlan === v.id, ['Paramètres… › page « Carte réseau ».', 'Set-VMNetworkAdapterVlan … -Access -VlanId …']), exObj('ip', 'Lis sa nouvelle adresse.', 'Se connecter… ou Get-VMNetworkAdapter.')],
  lesson: () => ['Chaque VM : son VLAN.', 'Mauvais VLAN = 169.254.'],
  flemme: () => 'Carte réseau de la VM › numéro de VLAN.',
});

// ========== 5. La carte « non connectée » ==========
const debranche = vmission({
  id: 'virt-z3-debranche', zone: 3, n: 5, minutes: 11,
  title: 'Le câble virtuel débranché',
  words: ['commutateur', 'vm'],
  variant: () => ({ vm: pick(['SRV-APP02', 'SRV-PAIE01', 'SRV-GED01']) }),
  ticket: (v) => tk(v, CAT, `${v.vm} injoignable`, `Depuis ce matin plus personne n’arrive à joindre ${v.vm}. Elle est allumée et Windows tourne. Trouve pourquoi et répare.`, 'Trouver la cause réseau et réparer.', `${v.vm} est de nouveau joignable.`),
  intro: () => '🧭 Quand une VM allumée n’a plus de réseau, on regarde d’abord sa CARTE RÉSEAU dans Hyper-V : à quel commutateur est-elle branchée ? « Non connecté », c’est comme un câble débranché (souvent après une copie ou un import).',
  schema: () => flow([['📦', 'La VM', 'allumée'], ['❌', 'Carte réseau', 'Non connecté'], ['🔀', 'LAN', '']], 1, 1),
  kid: () => 'Une VM allumée mais sans réseau : on regarde d’abord à quel commutateur sa carte est reliée. « Non connecté » apparaît souvent après une copie ou un import, car le commutateur d’origine n’existe pas sur cet hôte. On choisit le bon et le réseau revient.',
  compare: () => [
    ['🔌', '« Non connecté »', 'Paramètres › Carte réseau › Commutateur virtuel.'],
  ],
  paths: (v) => [{ goal: 'Voir et réparer', clic: ['Gestionnaire Hyper-V', v.vm, 'le détail (Carte réseau)', 'Paramètres…', 'Carte réseau', 'LAN'], raccourci: ['PowerShell', `Get-VMNetworkAdapter -VMName ${v.vm}`, `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`] }],
  notes: () => ['On peut brancher ou changer de commutateur pendant que la VM tourne : pas besoin de l’arrêter.'],
  sim(v, S) { return sim(v, S, fleet([mkVM({ name: v.vm, state: 'running', ip: '192.168.10.52', nic: { sw: null, vlan: 0, mac: '00-15-5D-0A-1B-77' } })]), [{ id: 'why', kind: 'choose', title: '🔎 La cause', questions: [{ q: `Pourquoi ${v.vm} est injoignable ?`, options: [{ t: 'Sa carte réseau n’est branchée sur aucun commutateur', ok: true, f: 'Oui : « Non connecté ».' }, { t: 'Elle est éteinte', f: 'Non : elle tourne.' }, { t: 'Le commutateur LAN est en panne', f: 'Non : les autres VM fonctionnent.' }] }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); },
  objectives: [openHv, { text: (v) => (v.route === 'clic' ? `Sélectionne ${v.vm} et regarde sa carte réseau.` : `Regarde sa carte réseau : Get-VMNetworkAdapter -VMName ${v.vm}`), solution: (v) => (v.route === 'clic' ? `Clique sur ${v.vm}.` : `Get-VMNetworkAdapter -VMName ${v.vm}`), hints: ['La ligne « Carte réseau » du détail, ou SwitchName.'], done: (e, v) => (v.route === 'clic' ? e.type === 'hv-vm' && e.name === v.vm : e.type === 'hv-niclist' && e.name === v.vm) }, exObj('why', 'Trouve la cause.', 'Non connecté.'),
    nicObj((v) => `Rebranche ${v.vm} sur LAN.`, (e, v) => e.name === v.vm && e.sw === 'LAN', (v) => `${v.vm} › Paramètres… › Carte réseau › LAN › OK.`, (v) => `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName LAN`)],
  lesson: () => ['D’abord : la carte réseau.', '« Non connecté » = câble débranché.'],
  flemme: () => 'Pas de réseau : vérifier le commutateur de la carte.',
});

// ========== 6. Boss : la DMZ ==========
const boss = vmission({
  id: 'virt-z3-boss', zone: 3, n: 6, minutes: 15, boss: true,
  title: 'Le serveur web dans la DMZ',
  words: ['commutateur', 'vlan'],
  variant: () => ({ id: pick([30, 60, 99]), vm: pick(['SRV-WEB01', 'SRV-EXT01']) }),
  ticket: (v) => tk(v, CAT, 'Isoler le serveur web', `Le serveur web ${v.vm} doit sortir du réseau des bureaux. On a câblé la 2e carte du serveur (« Ethernet 2 ») vers le switch de la DMZ. Crée un commutateur externe « DMZ » sur Ethernet 2, branche ${v.vm} dessus dans le VLAN ${v.id}, et note la nouvelle adresse IP.`, 'Commutateur DMZ, carte de la VM, VLAN, adresse.', `${v.vm} est dans la DMZ.`),
  intro: () => '👑 Une DMZ : un réseau à part pour les serveurs visibles depuis Internet (site web…). Si un pirate entre dans le serveur web, il n’est pas directement au milieu des PC. Ici : un 2e commutateur externe sur la 2e carte réseau, puis la VM branchée dessus avec le bon VLAN.',
  schema: (v, st) => flow([['🔀', 'Commutateur DMZ', st.w ? '✓' : ''], ['🔌', 'VM branchée', st.n ? '✓' : ''], ['🛗', `VLAN ${v.id}`, st.l ? '✓' : '']], [st.w, st.n, st.l].filter(Boolean).length - 1),
  kid: () => 'Une DMZ est un réseau à part pour les serveurs visibles depuis Internet, comme un site web. Si un pirate prend ce serveur, il n’a pas un accès direct au réseau interne. On y place la VM en choisissant le bon commutateur et le bon VLAN.',
  compare: () => [
    ['🧱', 'La DMZ', 'Réseau séparé par le pare-feu, avec son propre VLAN.'],
  ],
  paths: (v) => [{ goal: 'La DMZ', clic: ['Gestionnaire de commutateur virtuel…', 'Externe · DMZ · Ethernet 2', `${v.vm} › Paramètres… › Carte réseau`, `DMZ + VLAN ${v.id}`], raccourci: ['New-VMSwitch -Name DMZ -NetAdapterName "Ethernet 2"', `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName DMZ`, `Set-VMNetworkAdapterVlan -VMName ${v.vm} -Access -VlanId ${v.id}`] }],
  notes: () => ['En PowerShell, un nom avec un espace se met entre guillemets : "Ethernet 2".'],
  sim(v, S) { const ip = `10.${v.id}.0.${rint(10, 40)}`; return sim(v, S, fleet([mkVM({ name: v.vm, state: 'running', ip, needVlan: v.id })]), [{ id: 'ip', kind: 'ask', title: '🌐 La nouvelle adresse', questions: [{ q: `Adresse IP de ${v.vm} dans la DMZ :`, a: [ip], ph: '10.…', why: ip }] }]); },
  react(e, v, st, S) { hvCoach(e, v, st, S); if (e.type === 'hv-switch') { if (e.name === 'DMZ' && e.nic === 'Ethernet 2') st.w = true; else if (e.name === 'DMZ') S.coach('Le commutateur DMZ doit être sur la carte « Ethernet 2 » (celle câblée vers la DMZ).'); } if (e.type === 'hv-nic' && e.name === v.vm) { st.n = e.sw === 'DMZ'; st.l = e.vlan === v.id; } },
  objectives: [openHv, swObj('Crée le commutateur externe « DMZ » sur Ethernet 2.', (e) => e.name === 'DMZ' && e.nic === 'Ethernet 2', () => 'Gestionnaire de commutateur virtuel… › Externe › DMZ › Ethernet 2 › Créer.', () => 'New-VMSwitch -Name DMZ -NetAdapterName "Ethernet 2"'),
    act((v) => `Branche ${v.vm} sur DMZ, VLAN ${v.id}.`, (v) => `${v.vm} › Paramètres… › Carte réseau › DMZ + identification VLAN ${v.id} › OK.`, (v) => `Connect-VMNetworkAdapter -VMName ${v.vm} -SwitchName DMZ puis Set-VMNetworkAdapterVlan -VMName ${v.vm} -Access -VlanId ${v.id}`, (e, v, st) => e.type === 'hv-nic' && e.name === v.vm && st.H.find(v.vm).nic.sw === 'DMZ' && st.H.find(v.vm).nic.vlan === v.id),
    exObj('ip', 'Note la nouvelle adresse.', 'Se connecter… ou Get-VMNetworkAdapter.')],
  lesson: () => ['DMZ = réseau à part.', '2e commutateur externe.', 'Le bon VLAN.'],
  flemme: () => 'Bon commutateur, VLAN de la DMZ.',
});

export const VIRT_Z3 = [types, externe, prive, vlan, debranche, boss];
