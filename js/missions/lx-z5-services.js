// Île Linux · Zone 5 · Les services (systemd) : systemctl status, restart, enable, journalctl, réparer un service en échec,
// et le boss « le site intranet est tombé ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, act, state, used, tk, paths, addD, addF, svc } from './lx-common.js';

const CAT = 'Les services';
const SITE = 'intranet';
// nginx installé, avec un site ; bad = la ligne qui oublie son « ; ».
export function setupNginx(X, { active = 'active', enabled = true, bad = null, page = '<h1>Intranet Entreprise</h1>' } = {}) {
  X.pkgs.installed.set('nginx', X.pkgs.repo.nginx.ver);
  addD(X, '/etc/nginx/sites-enabled'); addD(X, '/var/www/intranet'); addD(X, '/var/log/nginx');
  const lines = ['server {', '    listen 80;', `    server_name ${SITE}.entreprise.local;`, '    root /var/www/intranet;', '    index index.html;', '}'];
  if (bad != null) lines[bad] = lines[bad].replace(/;$/, '');
  addF(X, `/etc/nginx/sites-enabled/${SITE}`, lines.join('\n') + '\n');
  addF(X, '/etc/nginx/nginx.conf', 'user www-data;\nworker_processes auto;\ninclude /etc/nginx/sites-enabled/*;\n');
  addF(X, '/var/www/intranet/index.html', page, { owner: 'www-data', group: 'www-data' });
  X.ports.push({ p: 'tcp', port: 80, proc: 'nginx' });
  const s = svc(X, 'nginx', { desc: 'A high performance web server and a reverse proxy server', active, enabled, logs: active === 'active' ? ['Started nginx.service - A high performance web server.'] : [] });
  s.check = (x) => { const t = x.fs.get(`/etc/nginx/sites-enabled/${SITE}`)?.content || ''; const L = t.split('\n'); const i = L.findIndex((l) => /^\s*(listen|server_name|root|index)\b/.test(l) && !/;\s*$/.test(l)); return i < 0 ? null : [`nginx: [emerg] unexpected "${L[i + 1]?.trim()[0] || '}'}" in /etc/nginx/sites-enabled/${SITE}:${i + 2}`, `(il manque le « ; » au bout de la ligne ${i + 1} : « ${L[i].trim()} »)`]; };
  if (bad != null) { s.active = 'failed'; s.logs.push(...s.check(X), 'nginx.service: Control process exited, code=exited, status=1/FAILURE', 'nginx.service: Failed with result \'exit-code\'.'); }
  return s;
}

// ========== 1. L'état d'un service ==========
const status = lmission({
  id: 'lx-z5-status', zone: 5, n: 1, minutes: 10,
  title: 'Le tableau de bord',
  words: ['service', 'systemctl'],
  variant: () => { const up = pick([true, false]); return { s: pick(['cron', 'ssh']), up, en: up ? true : pick([true, false]) }; },
  ticket: (v) => tk(v, CAT, 'Le service tourne-t-il ?', `Est-ce que le service ${v.s} tourne sur srv-lnx01 ? Et est-il prévu pour démarrer tout seul au démarrage du serveur (enabled) ?`, 'systemctl status.', 'On connaît l’état du service.'),
  intro: () => '🧭 Un SERVICE est un programme qui tourne en fond, sans fenêtre (le serveur web, SSH, la planification…). Sous Linux, c’est systemd qui les gère, avec la commande systemctl. systemctl status nom = son état : « Active: active (running) » = il tourne ; « inactive (dead) » = arrêté ; « failed » = planté. Sur la ligne Loaded : « enabled » = il démarre tout seul avec le serveur.',
  schema: () => flow([['⚙️', 'systemd', 'le chef d’orchestre'], ['🔍', 'systemctl status', 'l’état'], ['🟢', 'active / enabled', '']], -1),
  kid: () => 'Un service est un programme qui tourne en arrière-plan, comme un serveur web. systemctl status montre deux choses différentes. active : il tourne maintenant. enabled : il se lancera au prochain démarrage. Un service peut tourner et ne pas revenir après un redémarrage.',
  compare: () => [
    ['🟢', 'active', 'En marche en ce moment.'],
    ['🔁', 'enabled', 'Se lance au démarrage du serveur.'],
    ['🔴', 'failed', 'Il s’est arrêté à cause d’une erreur.'],
  ],
  paths: (v) => paths([`systemctl status ${v.s}`]),
  notes: () => ['Sous Windows, c’est la console services.msc. Sous Linux : systemctl.', 'systemctl list-units --type=service liste tous les services.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { const s = X.svcs[v.s]; if (!v.up) { s.active = 'inactive'; s.logs.push(`Stopped ${v.s}.service - ${s.desc}.`); } s.enabled = v.en; } });
    return lxSim(S, w, [{ id: 'q', kind: 'choose', title: '🔍 L’état', questions: [{ q: `Le service ${v.s} tourne-t-il ?`, options: [{ t: 'Oui (active)', ok: v.up, f: 'Relis la ligne Active.' }, { t: 'Non (inactive)', ok: !v.up, f: 'Relis la ligne Active.' }] }, { q: 'Démarre-t-il tout seul avec le serveur ?', options: [{ t: 'Oui (enabled)', ok: !!v.en, f: 'Relis la ligne Loaded : enabled ou disabled ?' }, { t: 'Non (disabled)', ok: !v.en, f: 'Relis la ligne Loaded : enabled ou disabled ?' }] }] }]); },
  objectives: [connect(), run('Affiche l’état du service.', (v) => `systemctl status ${v.s}`, (e, v) => used(e, 'systemctl') && /status/.test(e.line) && e.line.includes(v.s)), exObj('q', 'Réponds.', 'Lignes Active et Loaded.')],
  lesson: () => ['Service = programme en fond.', 'systemctl status.', 'active = tourne, enabled = au démarrage.'],
  flemme: () => 'systemctl status nom',
});

// ========== 2. Redémarrer ==========
const restart = lmission({
  id: 'lx-z5-restart', zone: 5, n: 2, minutes: 10,
  title: 'Éteindre et rallumer',
  words: ['systemctl', 'service'],
  variant: () => ({ page: pick(['Bienvenue sur l’intranet', 'Intranet — nouvelle version', 'Le portail de l’équipe']) }),
  ticket: (v) => tk(v, CAT, 'Nouveau réglage du site', 'J’ai modifié la configuration du site intranet (nginx) sur srv-lnx01. Pour qu’elle soit prise en compte, redémarre le service nginx, puis vérifie qu’il tourne toujours.', 'systemctl restart.', 'nginx tourne avec le nouveau réglage.'),
  intro: () => '🧭 Un service lit ses réglages au DÉMARRAGE. Après avoir modifié son fichier de configuration, il faut le relancer : sudo systemctl restart nginx (arrêt + démarrage). sudo systemctl reload nginx relit les réglages sans couper (si le service le permet). stop = arrêter, start = démarrer. Ensuite : systemctl status pour vérifier.',
  schema: () => flow([['✏️', 'Réglage changé', ''], ['🔄', 'sudo systemctl restart', ''], ['🔍', 'status', 'active ?']], -1),
  kid: () => 'Un service lit ses réglages quand il démarre. Après avoir modifié un fichier de configuration, il faut donc le redémarrer ou lui demander de relire. restart coupe le service un instant. reload relit sans couper, quand le service le permet.',
  compare: () => [
    ['🔄', 'restart', 'Arrêt puis démarrage. Courte coupure.'],
    ['📖', 'reload', 'Relit la configuration sans couper.'],
  ],
  paths: () => paths(['sudo systemctl restart nginx', 'systemctl status nginx']),
  notes: () => ['Pour nginx, toujours tester la configuration AVANT : sudo nginx -t. Si elle est fausse, le restart fait tomber le site !'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { setupNginx(X, { page: `<h1>${v.page}</h1>` }); } })); },
  objectives: [connect(), act('Redémarre nginx.', 'sudo systemctl restart nginx', 'lx-svc', (e) => e.name === 'nginx' && ['restart', 'reload'].includes(e.action) && e.ok, 'Il faut sudo.'), run('Vérifie qu’il tourne.', 'systemctl status nginx', (e, v, st) => used(e, 'systemctl') && /status/.test(e.line) && /nginx/.test(e.line) && st.X.svcs.nginx.active === 'active' && st.X.svcs.nginx.since.includes('2s'))],
  lesson: () => ['Réglage changé = restart.', 'reload = sans couper.', 'status pour vérifier.'],
  flemme: () => 'sudo systemctl restart nom',
});

// ========== 3. Au démarrage ==========
const enable = lmission({
  id: 'lx-z5-enable', zone: 5, n: 3, minutes: 10,
  title: 'Le réveil automatique',
  words: ['enable', 'systemctl'],
  variant: () => ({ s: pick(['fail2ban', 'qemu-guest-agent']) }),
  ticket: (v) => tk(v, CAT, 'Service éteint après le redémarrage', v.s === 'fail2ban' ? 'Après le redémarrage de cette nuit, fail2ban (la protection contre les attaques de mots de passe) ne tourne plus sur srv-lnx01. Démarre-le ET fais en sorte qu’il redémarre tout seul la prochaine fois.' : 'Depuis le redémarrage, l’hyperviseur ne voit plus l’agent invité de srv-lnx01 (qemu-guest-agent). Démarre-le ET fais en sorte qu’il redémarre tout seul la prochaine fois.', 'enable --now.', 'Le service démarre tout seul.'),
  intro: () => '🧭 start = démarrer MAINTENANT. enable = démarrer tout seul AU PROCHAIN démarrage du serveur. Ce sont deux choses différentes ! sudo systemctl enable --now nom fait les deux d’un coup. disable = ne plus démarrer tout seul.',
  schema: () => flow([['▶️', 'start', 'maintenant'], ['⏰', 'enable', 'au démarrage'], ['✅', 'enable --now', 'les deux']], -1),
  kid: () => 'start lance un service maintenant. enable le programme pour le prochain démarrage. Ce sont deux actions séparées. L’oubli classique : on fait start, tout marche, et le service manque après le redémarrage du serveur.',
  compare: () => [
    ['▶️', 'start', 'Maintenant.'],
    ['🔁', 'enable', 'À chaque démarrage. enable --now fait les deux.'],
  ],
  paths: (v) => paths([`systemctl status ${v.s}`, `sudo systemctl enable --now ${v.s}`, `systemctl status ${v.s}`]),
  notes: () => ['systemctl is-enabled nom répond enabled ou disabled ; systemctl is-active nom répond active ou inactive.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.pkgs.installed.set(v.s, X.pkgs.repo[v.s].ver); svc(X, v.s, { desc: X.pkgs.repo[v.s].desc, active: 'inactive', enabled: false, logs: [] }); } })); },
  objectives: [connect(), run('Regarde son état.', (v) => `systemctl status ${v.s}`, (e, v) => used(e, 'systemctl') && e.line.includes(v.s) && /status|is-/.test(e.line)), state('Démarre-le maintenant.', (v) => `sudo systemctl start ${v.s}`, (X, v) => X.svcs[v.s].active === 'active'), state('Fais-le démarrer tout seul.', (v) => `sudo systemctl enable ${v.s}`, (X, v) => X.svcs[v.s].enabled, 'enable (ou enable --now pour faire les deux).')],
  lesson: () => ['start = maintenant.', 'enable = au démarrage.', 'enable --now = les deux.'],
  flemme: () => 'sudo systemctl enable --now nom',
});

// ========== 4. Les journaux ==========
const CAUSES = [['port', 'ERREUR : le port 8080 est déjà utilisé par un autre programme', 'Le port est déjà pris'], ['fichier', 'ERREUR : fichier /etc/appli/appli.conf introuvable', 'Le fichier de configuration manque'], ['droits', 'ERREUR : impossible d’écrire dans /var/log/appli : Permission non accordée', 'Un problème de droits sur un dossier']];
const journal = lmission({
  id: 'lx-z5-journal', zone: 5, n: 4, minutes: 11,
  title: 'La boîte noire',
  words: ['journalctl', 'service'],
  variant: () => ({ c: rint(0, 2) }),
  ticket: (v) => tk(v, CAT, 'L’appli ne démarre plus', 'Le service « appli » (notre logiciel de gestion) est planté sur srv-lnx01. Ne le répare pas encore : trouve POURQUOI dans ses journaux.', 'systemctl --failed puis journalctl -u.', 'On connaît la cause.'),
  intro: () => '🧭 systemctl --failed = la liste des services plantés. journalctl = les journaux de systemd. journalctl -u nom = seulement ceux d’un service (-u = unit). Les dernières lignes sont les plus récentes : journalctl -u nom -n 20 (les 20 dernières), ou -e (aller à la fin). On cherche les mots ERREUR, error, failed.',
  schema: () => flow([['🔴', 'systemctl --failed', 'qui est planté'], ['📜', 'journalctl -u', 'ses journaux'], ['🎯', 'La cause', '']], -1),
  kid: () => 'Les services Linux écrivent ce qui leur arrive dans un journal. journalctl permet de le lire. On filtre sur un service avec -u et on va à la fin avec -e. C’est la première chose à regarder quand un service ne démarre pas.',
  compare: () => [
    ['📜', 'journalctl', 'Le journal du système. sudo pour tout voir.'],
    ['🔍', '-u nom', 'Seulement ce service.'],
    ['⏩', '-e', 'Aller directement à la fin.'],
  ],
  paths: () => paths(['systemctl --failed', 'journalctl -u appli']),
  notes: () => ['Les anciens journaux en fichiers texte sont aussi dans /var/log (syslog, auth.log…).', 'journalctl -p err montre seulement les erreurs, de tous les services.'],
  sim(v, S) { const [, line] = CAUSES[v.c]; return lxSim(S, lxWorld(v, { setup: (X) => { svc(X, 'appli', { desc: 'Logiciel de gestion Entreprise', active: 'failed', enabled: true, logs: ['Starting appli.service - Logiciel de gestion Entreprise...', 'appli : lecture de la configuration', line, 'appli.service: Main process exited, code=exited, status=1/FAILURE', 'appli.service: Failed with result \'exit-code\'.'] }); } }), [{ id: 'q', kind: 'choose', title: '🎯 La cause', questions: [{ q: 'Pourquoi le service « appli » ne démarre-t-il pas ?', options: CAUSES.map(([, , t], i) => ({ t, ok: i === v.c, f: 'Relis la ligne qui contient ERREUR.' })) }] }]); },
  objectives: [connect(), run('Liste les services plantés.', 'systemctl --failed', (e) => used(e, 'systemctl') && /--failed/.test(e.line)), run('Lis les journaux du service.', 'journalctl -u appli', (e) => used(e, 'journalctl') && /-u\s+appli/.test(e.line) && /ERREUR/.test(e.out || '')), exObj('q', 'Donne la cause.', (v) => CAUSES[v.c][2])],
  lesson: () => ['systemctl --failed.', 'journalctl -u nom.', 'Chercher ERREUR / failed.'],
  flemme: () => 'sudo journalctl -u nom -e',
});

// ========== 5. Réparer ==========
const fix = lmission({
  id: 'lx-z5-reparer', zone: 5, n: 5, minutes: 13,
  title: 'Le point-virgule oublié',
  words: ['journalctl', 'nano'],
  variant: () => ({ bad: pick([1, 2, 3]) }),
  ticket: (v) => tk(v, CAT, 'nginx ne redémarre plus', 'Après une modification de la configuration du site intranet, nginx refuse de démarrer sur srv-lnx01. Trouve l’erreur, corrige-la, et remets le site en marche.', 'status, journalctl, nano, nginx -t, restart.', 'Le site remarche.'),
  intro: () => '🧭 La méthode : 1) systemctl status nginx (failed ?), 2) journalctl -u nginx (le message exact, avec le NOM DU FICHIER et le NUMÉRO DE LIGNE), 3) sudo nano ce fichier, corriger, 4) sudo nginx -t (tester la configuration : « syntax is ok »), 5) sudo systemctl restart nginx. Dans les fichiers de nginx, chaque réglage finit par un « ; ».',
  schema: () => flow([['🔴', 'status', 'failed'], ['📜', 'journalctl', 'fichier : ligne'], ['✏️', 'nano + nginx -t', 'restart']], -1),
  kid: () => 'Une petite faute dans un fichier de configuration, comme un point-virgule oublié, empêche nginx de démarrer. Le journal donne le fichier et le numéro de ligne. L’erreur est souvent à la fin de la ligne juste avant. nginx -t vérifie la configuration sans rien couper.',
  compare: () => [
    ['📜', 'journalctl', 'Donne le fichier et la ligne.'],
    ['✏️', 'nano', 'Pour corriger.'],
    ['🧪', 'nginx -t', 'Teste la configuration avant de redémarrer.'],
  ],
  paths: () => paths(['systemctl status nginx', 'journalctl -u nginx', `sudo nano /etc/nginx/sites-enabled/${SITE}`, 'sudo nginx -t', 'sudo systemctl restart nginx']),
  notes: () => ['Le numéro de ligne d’une erreur pointe souvent sur la ligne APRÈS l’oubli (nginx s’en rend compte trop tard). Regarde aussi la ligne au-dessus.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { setupNginx(X, { bad: v.bad }); } })); },
  objectives: [connect(), run('Lis le message d’erreur dans les journaux.', 'journalctl -u nginx', (e) => used(e, 'journalctl') && /nginx/.test(e.line) && /emerg/.test(e.out || '')), state('Corrige le fichier.', `sudo nano /etc/nginx/sites-enabled/${SITE}`, (X) => !X.svcs.nginx.check(X), 'Ajoute le « ; » qui manque au bout de la ligne, puis Ctrl + O.'), act('Teste la configuration.', 'sudo nginx -t', 'lx-svc', (e) => e.action === 'test' && e.ok && e.name === 'nginx'), state('Redémarre nginx.', 'sudo systemctl restart nginx', (X) => X.svcs.nginx.active === 'active')],
  lesson: () => ['status, journalctl.', 'Fichier : ligne.', 'nginx -t avant restart.'],
  flemme: () => 'Lire l’erreur, corriger, nginx -t, restart.',
});

// ========== 6. 👑 Le site intranet est tombé ==========
const boss = lmission({
  id: 'lx-z5-boss', zone: 5, n: 6, boss: true, minutes: 15,
  title: 'Le site intranet est tombé',
  words: ['systemctl', 'enable', 'journalctl'],
  variant: () => ({ bad: pick([null, 1, 3]) }),
  ticket: (v) => tk(v, CAT, 'Intranet inaccessible !', 'Plus personne n’accède à l’intranet depuis le redémarrage de srv-lnx01 cette nuit. Remets-le en marche, fais en sorte que ça ne se reproduise pas au prochain redémarrage, et vérifie que la page répond (curl http://localhost).', 'Diagnostiquer, réparer, enable, tester.', 'L’intranet répond.'),
  intro: () => '👑 Tout ce que tu as vu : systemctl status (active ? enabled ?), journalctl -u, sudo nano + sudo nginx -t si la configuration est fausse, sudo systemctl start / restart, sudo systemctl enable. Et pour finir : curl http://localhost doit afficher la page.',
  schema: () => flow([['🔍', 'status', 'journalctl'], ['🔧', 'réparer', 'start'], ['⏰', 'enable', 'curl']], -1),
  kid: () => 'Le site interne ne répond plus. On regarde l’état du service, on lit la cause, on corrige et on le démarre. On l’active au démarrage pour que la panne ne revienne pas. On termine en ouvrant vraiment la page.',
  compare: () => [
    ['🔍', 'status', 'Le service tourne-t-il ? Est-il activé ?'],
    ['🔁', 'enable', 'Il reviendra après un redémarrage.'],
    ['🌐', 'curl', 'Demande la page depuis le terminal, comme un navigateur.'],
  ],
  paths: () => paths(['systemctl status nginx', 'journalctl -u nginx', 'sudo nginx -t', 'sudo systemctl enable --now nginx', 'curl http://localhost']),
  notes: () => ['curl est un « navigateur en texte » : parfait pour tester un site depuis le serveur lui-même.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { X.pkgs.installed.set('curl', X.pkgs.repo.curl.ver); const s = setupNginx(X, { active: 'inactive', enabled: false, bad: v.bad }); if (v.bad == null) s.logs.push('Stopped nginx.service - A high performance web server.'); } })); },
  objectives: [connect(), run('Regarde l’état de nginx.', 'systemctl status nginx', (e) => used(e, 'systemctl') && /status/.test(e.line) && /nginx/.test(e.line)), state('Remets nginx en marche.', 'sudo systemctl start nginx (après correction si besoin)', (X) => X.svcs.nginx.active === 'active', 'S’il refuse de démarrer, lis journalctl -u nginx : il y a peut-être une erreur dans la configuration.'), state('Fais-le démarrer tout seul.', 'sudo systemctl enable nginx', (X) => X.svcs.nginx.enabled), run('Vérifie que la page répond.', 'curl http://localhost', (e, v, st) => used(e, 'curl') && /Intranet/.test(e.out || ''))],
  lesson: () => ['status puis journalctl.', 'start + enable.', 'curl pour vérifier.'],
  flemme: () => 'status, réparer, enable --now, curl.',
});

export const LX_Z5 = [status, restart, enable, journal, fix, boss];
