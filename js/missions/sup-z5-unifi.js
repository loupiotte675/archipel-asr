// Île Supervision · Zone 5 · Les alarmes UniFi : Internet coupé, borne hors ligne, latence, webhook vers Teams,
// borne tombée (enquête), et le boss « le réseau sous alarme ».
import { pick, flow, exObj, smission, supSim, ufSup, openUf, evt, state, tk, paths, v6 } from './sup-common.js';
const CAT = 'Alarmes UniFi';
const HOOK = 'https://teams.entreprise.example/webhook/alertes';
const pgAl = evt('Dans UniFi : ouvre Alarm Manager.', 'Menu de gauche › la cloche 🔔 (Alarm Manager).', 'uf-page', (e) => e.page === 'alarms', 'L’icône en forme de cloche, dans le menu de gauche.');
const saved = (text, sol, test, hint) => evt(text, sol, 'uf-alarm-save', (e, v) => e.ok && test(e, v), hint || 'Vérifie les trois réglages : Trigger, Scope, Action.');

const internet = smission({
  id: 'sup-z5-internet', zone: 5, n: 1, minutes: 11, title: 'Prévenu quand Internet tombe', words: ['alarmeunifi', 'supervision'],
  ticket: () => tk(null, CAT, 'Internet coupé, personne ne savait', 'Samedi, Internet est tombé à 7 h. On l’a appris à 9 h par un client. Crée une alarme UniFi : si Internet est coupé, un e-mail part à alertes@entreprise.fr', 'Créer l’alarme « Internet coupé ».', 'Tu le sauras avant le client.'),
  intro: () => '🧭 Une alarme UniFi = un déclencheur (Trigger), une portée (Scope), une action (Action). Attention au piège : si Internet est coupé, la console du bureau ne peut pas envoyer d’e-mail par cette ligne ! Le message part au retour, ou par une 2e connexion (secours 4G). Pour être prévenu pendant la coupure, il faut aussi un guetteur placé dehors.',
  schema: () => flow([['⚡', 'Trigger', 'Internet Disconnected'], ['📍', 'Scope', 'All'], ['📨', 'Action', 'Email']], -1),
  kid: () => 'Quand Internet tombe au bureau, un outil installé au bureau ne peut plus envoyer d’e-mail. L’alerte doit donc venir de l’extérieur. Le service en ligne d’UniFi voit que la passerelle ne répond plus et prévient. On peut aussi avoir une seconde ligne, comme un secours 4G.',
  compare: () => [
    ['🔌', 'Internet coupé', 'Plus rien ne sort du bureau.'],
    ['☁️', 'Le guetteur dehors', 'Un service en ligne qui surveille la passerelle.'],
    ['📨', 'L’alarme', 'Reçue sur le téléphone, par le réseau mobile.'],
  ],
  paths: () => paths('uf', ['🔔 Alarm Manager', 'Create Alarm', 'Internet Disconnected · All · Email', 'Save']),
  sim(v, S) { return supSim(S, { uf: ufSup(), exs: [{ id: 'q', kind: 'choose', title: '🕳️ Le piège', questions: [{ q: 'Internet est coupé et il n’y a pas de ligne de secours. L’e-mail d’alarme…', options: [{ t: 'Partira seulement au retour d’Internet.', ok: true }, { t: 'Part tout de suite.', f: 'Par quel chemin ? La seule route est coupée.' }] }] }] }); },
  objectives: [openUf(), pgAl, saved('Crée l’alarme « Internet coupé » par e-mail.', 'Create Alarm › Internet Disconnected › All › Email › alertes@entreprise.fr › Save.', (e) => e.trigger === 'Internet Disconnected' && e.action === 'Email' && e.target.toLowerCase() === 'alertes@entreprise.fr'), exObj('q', 'Réponds au piège.', 'L’e-mail partira au retour')],
  lesson: () => ['Déclencheur + portée + action.', 'Sans Internet, l’e-mail attend.', 'Un guetteur dehors aide.'], flemme: () => 'L’alerte doit venir de l’extérieur.',
});

const borne = smission({
  id: 'sup-z5-borne', zone: 5, n: 2, minutes: 10, title: 'La borne Wi-Fi débranchée', words: ['alarmeunifi', 'porteealarme'],
  ticket: () => tk(null, CAT, 'Le ménage débranche la borne', 'La borne AP-Accueil est débranchée une fois par mois pour brancher l’aspirateur. Crée une alarme seulement pour CETTE borne, avec une notification dans la console.', 'Alarme sur un seul appareil.', 'L’aspirateur est démasqué.'),
  intro: () => '🧭 La portée (Scope) choisit sur quoi l’alarme regarde : tous les appareils (All), ou un seul. Une portée précise = moins de bruit.',
  schema: () => flow([['⚡', 'Device Disconnected', ''], ['📍', 'AP-Accueil', 'seulement'], ['🔔', 'Notify', '']], -1),
  kid: () => 'Une alarme UniFi associe un événement à un avertissement : « si cette borne se déconnecte, préviens-moi ». On choisit précisément les appareils concernés. Si on prend tout, chaque petit événement envoie un message et on ne les lit plus.',
  compare: () => [
    ['🎯', 'Scope précis', 'Seulement la borne choisie.'],
    ['⚠️', 'All', 'Tous les appareils : trop de messages.'],
    ['🔔', 'Notify', 'La façon d’être prévenu : e-mail, notification, webhook.'],
  ],
  paths: () => paths('uf', ['🔔 Alarm Manager', 'Create Alarm', 'Device Disconnected · AP-Accueil · Notify', 'Save']),
  sim(v, S) { return supSim(S, { uf: ufSup() }); },
  objectives: [openUf(), pgAl, saved('Crée l’alarme : AP-Accueil hors ligne, notification.', 'Device Disconnected › AP-Accueil › Notify › Save.', (e) => e.trigger === 'Device Disconnected' && e.scope === 'AP-Accueil' && e.action === 'Notify')],
  lesson: () => ['Scope : sur quoi on regarde.', 'Précis = moins de bruit.', 'Device Disconnected = appareil perdu.'], flemme: () => 'Un événement, un appareil précis, un avertissement.',
});

const webhook = smission({
  id: 'sup-z5-webhook', zone: 5, n: 3, minutes: 11, title: 'L’alarme qui parle dans Teams', words: ['webhook', 'canal'],
  ticket: () => tk(null, CAT, 'Dans le canal Teams', `L’équipe vit dans Teams, pas dans les e-mails. L’alarme « Threat Detected » existe déjà, mais elle reste dans la console. Modifie-la : action Webhook, vers ${HOOK}`, 'Envoyer une alarme dans Teams.', 'L’équipe voit les menaces tout de suite.'),
  intro: () => '🧭 Un webhook est une adresse web secrète : quand l’alarme se déclenche, UniFi y dépose un message, et Teams l’affiche dans le canal. Celui qui a l’adresse peut écrire dans le canal : on ne la partage pas. Elle commence toujours par https.',
  schema: () => flow([['🛡️', 'Menace', ''], ['🔗', 'Webhook', 'https://…'], ['💬', 'Teams', 'le canal']], -1),
  kid: () => 'Un webhook est une adresse web qui reçoit des messages automatiques. On en crée un pour un canal Teams, puis on le colle dans UniFi. Les alarmes arrivent alors dans le canal de l’équipe. Toute personne qui a cette adresse peut y écrire : on la garde secrète.',
  compare: () => [
    ['🔗', 'Webhook', 'Une adresse web longue, créée dans Teams.'],
    ['💬', 'Le canal', 'Là où l’équipe voit les alarmes.'],
    ['🔒', 'L’adresse', 'À traiter comme un mot de passe.'],
  ],
  paths: () => paths('uf', ['🔔 Alarm Manager', 'Threat Detected', 'Action : Webhook', 'l’adresse', 'Save']),
  sim(v, S) { return supSim(S, { uf: ufSup() }); },
  objectives: [openUf(), evt('Ouvre l’alarme « Threat Detected ».', '🔔 Alarm Manager › Threat Detected.', 'uf-alarm-open', (e) => e.trigger === 'Threat Detected'), saved('Envoie-la vers Teams par webhook.', `Action : Webhook › Target : ${HOOK} › Save.`, (e) => e.trigger === 'Threat Detected' && e.action === 'Webhook' && e.target.replace(/\/$/, '') === HOOK, 'Copie l’adresse en entier, avec https://.')],
  lesson: () => ['Webhook = adresse web où déposer un message.', 'https, et secrète.', 'L’alarme là où vit l’équipe.'], flemme: () => 'Créer le webhook dans Teams, le coller dans UniFi, tester.',
});

const latence = smission({
  id: 'sup-z5-latence', zone: 5, n: 4, minutes: 11, title: 'Internet rame à midi', words: ['latence', 'alarmeunifi'],
  variant: () => ({ ...v6(), pic: pick([180, 210, 240]) }),
  ticket: () => tk(null, CAT, 'La visio coupe à midi', 'Les visios sont hachées tous les midis. Regarde la courbe d’Internet dans UniFi, trouve l’heure et la valeur du pic, puis crée une alarme « High Latency » par notification.', 'Lire la latence, créer l’alarme.', 'Tu as la preuve pour l’opérateur.'),
  intro: () => '🧭 La latence : le temps que met une question pour aller sur Internet et revenir, en millisecondes. Moins de 30 ms : très bien. Plus de 100 ms : les appels et visios se hachent. La courbe donne la preuve et l’heure.',
  schema: () => flow([['🙂', '10 ms', 'très bien'], ['😐', '100 ms', 'ça se sent'], ['😖', '200 ms', 'visio hachée']], -1),
  kid: () => 'La latence est le temps d’aller-retour d’un message sur le réseau, en millisecondes. Sous 50 ms, une visio est fluide. Au-dessus de 150 ms, les gens se coupent la parole. Si elle monte tous les jours à la même heure, la ligne est sans doute saturée.',
  compare: () => [
    ['⏱️', 'Latence', 'Mesurée par ping, en ms.'],
    ['📹', 'Visio', 'La première à souffrir : son haché, image figée.'],
    ['📈', 'La courbe', 'Montre à quelle heure le problème commence.'],
  ],
  paths: () => paths('uf', ['Dashboard : ISP Latency', '🔔 Alarm Manager › Create Alarm', 'High Latency · Notify']),
  sim(v, S) { return supSim(S, { uf: ufSup({ setup: (m) => { m.mon.isp = { lat: [9, 9, 10, 14, v.pic, 22, 12, 10], labels: ['00 h', '03 h', '06 h', '09 h', '12 h', '15 h', '18 h', '21 h'], line: 100, down: `Maximum sur 24 h : ${v.pic} ms.` }; } }), exs: [{ id: 'q', kind: 'ask', title: '📈 La preuve', questions: [{ q: 'Le maximum de la courbe (en ms) :', a: [String(v.pic), `${v.pic} ms`], ph: 'ms', why: 'Écrit sous la courbe.' }, { q: 'À quelle heure ?', a: ['12', '12 h', '12h', '12:00', '12h00', 'midi'], ph: 'heure', why: 'Le sommet est à 12 h.' }] }] }); },
  objectives: [openUf(), exObj('q', 'Relève le pic et son heure (Dashboard).', (v) => `${v.pic} ms · 12 h`), pgAl, saved('Crée l’alarme « High Latency », notification.', 'Create Alarm › High Latency › All › Notify › Save.', (e) => e.isNew && e.trigger === 'High Latency' && e.action === 'Notify')],
  lesson: () => ['Latence = temps d’aller-retour.', 'Plus de 100 ms : ça se sent.', 'L’heure du pic = la preuve.'], flemme: () => 'Latence haute à heure fixe = ligne saturée.',
});

const tombee = smission({
  id: 'sup-z5-tombee', zone: 5, n: 5, minutes: 12, title: 'Le Wi-Fi de l’accueil a disparu', words: ['alarmeunifi', 'poe'],
  variant: () => ({ ...v6(), t: pick(['22/12 08:14', '22/12 08:21', '22/12 08:37']), p: pick([5, 7, 9]) }),
  ticket: () => tk(null, CAT, 'Alarme : AP-Accueil disconnected', 'Une notification est arrivée : la borne AP-Accueil est hors ligne. Regarde son état, puis cherche dans le journal ce qui s’est passé juste avant.', 'Enquêter sur une borne perdue.', 'La cause est trouvée.'),
  intro: () => '🧭 L’alarme dit QUOI (borne perdue). Le journal dit POURQUOI. On ouvre l’appareil, puis « Insights » (System Log), et on lit les lignes à la même minute. Une borne est alimentée par son câble réseau (PoE) : si le port du switch s’éteint, elle s’éteint.',
  schema: () => flow([['🔔', 'Quoi', 'AP-Accueil perdue'], ['📜', 'Le journal', 'la même minute'], ['🎯', 'Pourquoi', 'le port']], -1),
  kid: () => 'Une borne Wi-Fi reçoit son courant par le câble réseau : c’est le PoE. Si quelqu’un coupe le PoE sur le port du switch, elle s’éteint. Le journal dit qui a changé le réglage et quand. On le lit avant de remplacer la borne.',
  compare: () => [
    ['📶', 'La borne', 'Éteinte, donc « Offline » dans la console.'],
    ['🔌', 'Le port PoE', 'Le port du switch qui l’alimente.'],
    ['📜', 'Le journal', 'La trace du changement : heure et compte.'],
  ],
  paths: () => paths('uf', ['UniFi Devices › AP-Accueil', 'Insights : System Log', 'lire la ligne d’avant']),
  sim(v, S) { return supSim(S, { uf: ufSup({ setup: (m) => { m.devices[2].state = 'offline'; m.mon.log = [{ t: v.t, cat: 'Devices', sev: 'High', src: 'AP-Accueil', msg: 'Device disconnected.', more: 'La borne ne répond plus.' }, { t: v.t, cat: 'Admin', sev: 'Medium', src: 'Admin', msg: `Port ${v.p} disabled on SW-Bureau by nadia.colin`, more: `Le port ${v.p} du switch a été coupé à la main, depuis la console.` }, { t: '22/12 07:58', cat: 'Clients', sev: 'Low', src: 'PC-ACC-01', msg: 'Client connected.' }, { t: '22/12 07:30', cat: 'Internet', sev: 'Low', src: 'UCG-Bureau', msg: 'Speed test completed.' }]; } }), exs: [{ id: 'q', kind: 'ask', title: '🔎 L’enquête', questions: [{ q: 'Quel port du switch a été coupé ?', a: [String(v.p), `port ${v.p}`], ph: 'numéro', why: `Port ${v.p}` }, { q: 'Par quel compte ?', a: ['nadia.colin', 'nadia colin', 'nadia'], ph: 'prenom.nom', why: 'nadia.colin' }] }] }); },
  objectives: [openUf(), evt('Ouvre la fiche de AP-Accueil.', 'UniFi Devices › AP-Accueil.', 'uf-device', (e) => e.id === 'ap'), evt('Ouvre dans le journal la ligne qui explique la panne.', 'Insights (la courbe) › la ligne « Port … disabled ».', 'uf-log-open', (e) => /disabled/.test(e.msg), 'La ligne à la même minute que la panne.'), exObj('q', 'Note le port et le compte.', (v) => `Port ${v.p} · nadia.colin`)],
  lesson: () => ['L’alarme dit quoi.', 'Le journal dit pourquoi.', 'Même minute = même histoire.'], flemme: () => 'Borne éteinte : vérifier le PoE du port.',
});

const boss = smission({
  id: 'sup-z5-boss', zone: 5, n: 6, minutes: 15, boss: true, title: '👑 Le réseau sous alarme', words: ['alarmeunifi', 'webhook', 'porteealarme'],
  ticket: () => tk(null, CAT, 'Trois alarmes à régler', `1) Internet coupé : e-mail à alertes@entreprise.fr. 2) SW-Bureau hors ligne (lui seul) : webhook ${HOOK}. 3) « Client Connected » sonne à chaque téléphone qui arrive : supprime cette alarme.`, 'Créer deux alarmes, en supprimer une.', 'Le réseau est bien gardé.'),
  intro: () => '🧭 Boss ! Deux alarmes utiles à créer, et une inutile à supprimer. Le switch est l’appareil le plus important : s’il tombe, tout tombe.',
  schema: () => flow([['🌐', 'Internet', 'e-mail'], ['🔀', 'SW-Bureau', 'Teams'], ['🗑️', 'Client Connected', 'supprimer']], -1),
  kid: () => 'On garde les alarmes qui demandent une action : Internet coupé, switch hors ligne. On supprime celle qui prévient à chaque connexion d’un appareil au Wi-Fi. Elle peut envoyer des centaines de messages par jour et cacher les vraies pannes.',
  compare: () => [
    ['🌍', 'Internet', 'Critique : tout le bureau est touché.'],
    ['🔀', 'Le switch', 'Critique : tout un étage peut être coupé.'],
    ['🔕', 'Client Connected', 'Sans intérêt : à supprimer.'],
  ],
  paths: () => paths('uf', ['🔔 Alarm Manager', 'Create Alarm (deux fois)', 'Client Connected › Delete']),
  sim(v, S) { return supSim(S, { uf: ufSup({ setup: (m) => { m.mon.alarms.push({ trigger: 'Client Connected', scope: 'All', action: 'Notify', target: '', on: true }); } }) }); },
  objectives: [openUf(), saved('1) Internet coupé : e-mail à l’équipe.', 'Internet Disconnected › All › Email › alertes@entreprise.fr.', (e) => e.trigger === 'Internet Disconnected' && e.action === 'Email' && e.target.toLowerCase() === 'alertes@entreprise.fr'), saved('2) SW-Bureau hors ligne : webhook Teams.', `Device Disconnected › SW-Bureau › Webhook › ${HOOK}.`, (e) => e.trigger === 'Device Disconnected' && e.scope === 'SW-Bureau' && e.action === 'Webhook' && e.target.replace(/\/$/, '') === HOOK), state('3) Supprime l’alarme « Client Connected ».', 'Touche « Client Connected » › Delete.', (st) => !st.uf.mon.alarms.some((a) => a.trigger === 'Client Connected'))],
  lesson: () => ['Alarmes sur ce qui bloque vraiment.', 'Portée précise.', 'Supprimer l’inutile.'], flemme: () => 'Garder Internet et switch, supprimer le bruit.',
});
export const SUP_Z5 = [internet, borne, webhook, latence, tombee, boss];
