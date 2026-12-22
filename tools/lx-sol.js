// Solveurs de l'île Linux (outil de test). Chaque solveur se connecte et tape les commandes ; les exercices sont résolus par T.solveAll.
Object.assign(window.SVRUN, {
  // ---------- Zone 0 ----------
  'lx-z0-ssh': async () => { await LX.go(); await LX.sh('hostname', 'whoami'); },
  'lx-z0-nav': async () => { const v = LX.v(); await LX.go(); await LX.sh('pwd', `cd /srv/partage/${v.dir}`, 'ls'); },
  'lx-z0-cat': async () => { await LX.go(); await LX.sh('cat /etc/os-release'); },
  'lx-z0-etat': async () => { await LX.go(); await LX.sh('uptime', 'uname -r'); },
  'lx-z0-sudo': async () => { await LX.go(); await LX.sh('cat /var/log/auth.log', 'sudo cat /var/log/auth.log'); },
  'lx-z0-boss': async () => { const v = LX.v(); await LX.go('srv-lnx02'); await LX.sh('cat /etc/os-release', 'uptime', `ls /srv/${v.dir}`, 'sudo tail /var/log/syslog'); },
});
'lx-sol ok';
Object.assign(window.SVRUN, {
  // ---------- Zone 1 ----------
  'lx-z1-creer': async () => { const v = LX.v(); await LX.go(); await LX.sh(`mkdir -p /srv/projets/${v.p}`, `cd /srv/projets/${v.p}`, 'mkdir docs photos', 'touch LISEZMOI.txt'); },
  'lx-z1-copier': async () => { const v = LX.v(); await LX.go(); await LX.sh(`cp ${v.f}.csv ${v.f}.csv.bak`, `mv rapport-${v.y}.pdf /srv/archives/`); },
  'lx-z1-supprimer': async () => { await LX.go(); await LX.sh('cd /srv/appli/tmp', 'ls *.tmp', 'rm *.tmp', 'rmdir /srv/appli/ancien'); },
  'lx-z1-chercher': async () => { await LX.go(); await LX.sh('find /srv -name "budget*"', 'grep port /etc/appli/appli.conf'); },
  'lx-z1-nano': async () => { const v = LX.v(); await LX.go(); await LX.sh('nano /etc/appli/appli.conf'); await LX.nano('x'); await LX.sh('sudo cp /etc/appli/appli.conf /etc/appli/appli.conf.bak'); await LX.editFn('/etc/appli/appli.conf', (t) => t.replace(`port=${v.old}`, `port=${v.port}`) + `contact=${v.mail}@entreprise.example\n`, { sudo: true }); return LX.last(300); },
  'lx-z1-boss': async () => { const v = LX.v(); await LX.go(); await LX.sh('cd /srv/depot', `mkdir archives-${v.y}`, `mv *${v.y}* archives-${v.y}/`, 'ls *.log', 'rm *.log'); await LX.editFn('notes.txt', (t) => t.replace('statut=a-ranger', 'statut=range')); return LX.last(300); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 2 ----------
  'lx-z2-lire': async () => { const v = LX.v(); await LX.go(); await LX.sh(`ls -l /srv/partage/${v.dep}`); },
  'lx-z2-chmod': async () => { const v = LX.v(); await LX.go(); await LX.sh(`ls -l /srv/scripts/${v.f}`, `chmod ${v.share.toString(8)} /srv/scripts/${v.f}`); },
  'lx-z2-chown': async () => { const v = LX.v(); await LX.go(); await LX.sh('ls -l /srv/projets', `sudo chown -R ${v.p.login}:${v.dep} /srv/projets/${v.proj}`); },
  'lx-z2-exec': async () => { const v = LX.v(); await LX.go(); await LX.sh('cd /srv/scripts', `./${v.s}`, `chmod +x ${v.s}`, `./${v.s}`); return LX.last(200); },
  'lx-z2-equipe': async () => { const v = LX.v(); await LX.go(); await LX.sh(`ls -ld /srv/partage/${v.dep}`, `sudo chgrp ${v.dep} /srv/partage/${v.dep}`, `sudo chmod 770 /srv/partage/${v.dep}`); },
  'lx-z2-boss': async () => { const v = LX.v(); await LX.go(); await LX.sh(`sudo chown -R ${v.p.login}:direction /srv/partage/direction`, 'sudo chmod 770 /srv/partage/direction', 'sudo chmod 660 /srv/partage/direction/budget.ods', 'chmod +x /srv/scripts/export.sh', '/srv/scripts/export.sh'); return LX.last(200); },
});
const PW3 = 'Bienvenue-2027';
Object.assign(window.SVRUN, {
  // ---------- Zone 3 ----------
  'lx-z3-creer': async () => { const v = LX.v(); await LX.go(); await LX.sh(`sudo adduser ${v.p.login}`, `sudo passwd ${v.p.login}`, PW3, PW3); return LX.last(200); },
  'lx-z3-groupe': async () => { const v = LX.v(); await LX.go(); await LX.sh(`groups ${v.p.login}`, `sudo usermod -G ${v.dep} ${v.p.login}`, `groups ${v.p.login}`, `sudo usermod -aG ${v.old},users ${v.p.login}`); return LX.last(300); },
  'lx-z3-sudo': async () => { const v = LX.v(); await LX.go(); await LX.sh(`id ${v.q.login}`, `sudo usermod -aG sudo ${v.p.login}`); },
  'lx-z3-verrou': async () => { const v = LX.v(); await LX.go(); await LX.sh(`sudo passwd -l ${v.p.login}`, `sudo passwd -S ${v.p.login}`, 'exit'); if (LX.route() === 'clic') { await LX.go('srv-lnx01', v.p.login); } else { await LX.sh(`ssh ${v.p.login}@srv-lnx01`, 'x'); await LX.go(); } await LX.sh('ls'); return LX.last(300); },
  'lx-z3-supprimer': async () => { const v = LX.v(); await LX.go(); await LX.sh('grep stagiaire /etc/passwd'); for (let i = 1; i <= v.n; i++) await LX.sh(`sudo userdel -r stagiaire${i}`); },
  'lx-z3-boss': async () => { const v = LX.v(); await LX.go(); await LX.sh(`sudo adduser ${v.p.login}`, `sudo passwd ${v.p.login}`, PW3, PW3, `sudo usermod -aG ${v.dep} ${v.p.login}`, `sudo passwd -l ${v.q.login}`); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 4 ----------
  'lx-z4-update': async () => { await LX.go(); await LX.sh('apt update', 'sudo apt update', 'apt list --upgradable'); return LX.last(300); },
  'lx-z4-installer': async () => { await LX.go(); await LX.sh('htop', 'sudo apt update', 'sudo apt install htop', 'O', 'htop'); return LX.last(200); },
  'lx-z4-chercher': async () => { const v = LX.v(); await LX.go(); await LX.sh(`apt search ${v.kw}`, `apt show ${v.pkg}`); return LX.last(200); },
  'lx-z4-upgrade': async () => { await LX.go(); await LX.sh('sudo apt upgrade', 'sudo apt update', 'sudo apt upgrade', 'o', 'apt list --upgradable'); return LX.last(300); },
  'lx-z4-supprimer': async () => { const v = LX.v(); await LX.go(); await LX.sh(`dpkg -l | grep ${v.old}`, `sudo apt remove ${v.old}`, ''); return LX.last(200); },
  'lx-z4-boss': async () => { await LX.go('srv-lnx02'); await LX.sh('sudo apt update', 'sudo apt upgrade -y', 'sudo apt install -y nginx fail2ban', 'dpkg -l | grep telnet', 'sudo apt remove -y telnet'); return LX.last(300); },
});
const fixSemi = (t) => t.split('\n').map((l) => (/^\s*(listen|server_name|root|index)\b/.test(l) && !/;\s*$/.test(l) ? l + ';' : l)).join('\n');
Object.assign(window.SVRUN, {
  // ---------- Zone 5 ----------
  'lx-z5-status': async () => { const v = LX.v(); await LX.go(); await LX.sh(`systemctl status ${v.s}`); },
  'lx-z5-restart': async () => { await LX.go(); await LX.sh('systemctl restart nginx', 'sudo nginx -t', 'sudo systemctl restart nginx', 'systemctl status nginx'); return LX.last(300); },
  'lx-z5-enable': async () => { const v = LX.v(); await LX.go(); await LX.sh(`systemctl status ${v.s}`, `sudo systemctl enable --now ${v.s}`, `systemctl is-enabled ${v.s}`); },
  'lx-z5-journal': async () => { await LX.go(); await LX.sh('systemctl --failed', 'journalctl -u appli'); },
  'lx-z5-reparer': async () => { await LX.go(); await LX.sh('systemctl status nginx', 'journalctl -u nginx'); await LX.editFn('/etc/nginx/sites-enabled/intranet', fixSemi, { sudo: true }); await LX.sh('sudo nginx -t', 'sudo systemctl restart nginx'); return LX.last(300); },
  'lx-z5-boss': async () => { const v = LX.v(); await LX.go(); await LX.sh('systemctl status nginx', 'sudo systemctl start nginx', 'journalctl -u nginx'); if (v.bad != null) await LX.editFn('/etc/nginx/sites-enabled/intranet', fixSemi, { sudo: true }); await LX.sh('sudo nginx -t', 'sudo systemctl enable --now nginx', 'curl http://localhost'); return LX.last(300); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 6 ----------
  'lx-z6-ip': async () => { await LX.go(); await LX.sh('ip a'); },
  'lx-z6-route': async () => { const v = LX.v(); await LX.go(); await LX.sh('ip route', `ping -c 4 ${v.gw}`, 'ping -c 4 srv-dc01'); return LX.last(200); },
  'lx-z6-dns': async () => { const v = LX.v(); await LX.go(); await LX.sh('ping -c 4 192.168.10.10', 'ping -c 4 srv-dc01', 'cat /etc/resolv.conf'); await LX.editFn('/etc/resolv.conf', (t) => t.replace(v.wrong, '192.168.10.10'), { sudo: true }); await LX.sh('ping -c 4 srv-dc01'); return LX.last(200); },
  'lx-z6-ports': async () => { await LX.go(); await LX.sh('ss -tlnp', 'sudo ss -tlnp'); },
  'lx-z6-cles': async () => { await LX.go(); await LX.sh('ssh-keygen -t ed25519', 'ssh-copy-id admin@srv-lnx02', 'ssh admin@srv-lnx02', 'yes', 'hostname', 'exit'); return LX.last(300); },
  'lx-z6-boss': async () => { const v = LX.v(); await LX.go('srv-lnx02'); await LX.sh('ip route', 'ping -c 4 deb.debian.example'); await LX.editFn('/etc/network/interfaces', (t) => t.replace(`gateway ${v.gw}`, 'gateway 192.168.10.1'), { sudo: true }); await LX.sh('sudo systemctl restart networking', 'ip route'); await LX.editFn('/etc/resolv.conf', (t) => t.replace(v.dns, '192.168.10.10'), { sudo: true }); await LX.sh('ping -c 4 deb.debian.example'); return LX.last(300); },
});
Object.assign(window.SVRUN, {
  // ---------- Zone 7 ----------
  'lx-z7-df': async () => { await LX.go(); await LX.sh('df -h'); return LX.last(400); },
  'lx-z7-du': async () => { await LX.go(); await LX.sh('df -h', 'sudo du -sh /var/*', 'sudo du -sh /var/log/* | sort -h', 'sudo rm /var/log/appli/*.gz', 'df -h'); return LX.last(400); },
  'lx-z7-top': async () => { const v = LX.v(); await LX.go(); await LX.sh('top', `kill ${v.pid}`, `sudo kill ${v.pid}`); return LX.last(200); },
  'lx-z7-script': async () => { await LX.go(); await LX.edit('/srv/scripts/sauvegarde.sh', '#!/bin/bash\ntar -czf /srv/sauvegardes/intranet-$(date +%F).tar.gz /var/www/intranet\n'); await LX.sh('chmod +x /srv/scripts/sauvegarde.sh', '/srv/scripts/sauvegarde.sh', 'ls -lh /srv/sauvegardes'); return LX.last(300); },
  'lx-z7-cron': async () => { const v = LX.v(); await LX.go(); await LX.sh('crontab -l', 'crontab -e'); const ta = LX.term().querySelector('.lx-nano-ta'); await LX.nano(ta.value + `${v.m} ${v.h} * * * /srv/scripts/sauvegarde.sh\n`); await LX.sh('crontab -l'); return LX.last(300); },
  'lx-z7-boss': async () => { const v = LX.v(); await LX.go(); await LX.sh('df -h', 'top', `sudo kill ${v.pid}`, 'sudo du -sh /var/log/*', 'sudo rm /var/log/appli/*.gz', 'df -h'); await LX.sh('crontab -e'); const ta = LX.term().querySelector('.lx-nano-ta'); await LX.nano(ta.value + '0 4 * * 0 /srv/scripts/purge-logs.sh\n'); return LX.last(300); },
});
const fixSemi8 = (t) => t.split('\n').map((l) => (/^\s*(listen|server_name|root|index)\b/.test(l) && !/;\s*$/.test(l) ? l + ';' : l)).join('\n');
Object.assign(window.SVRUN, {
  // ---------- Zone 8 ----------
  'lx-z8-compte': async () => { const v = LX.v(); await LX.go(); await LX.sh(`id ${v.p.login}`, `sudo passwd -S ${v.p.login}`, `sudo passwd -u ${v.p.login}`, 'exit'); await LX.go('srv-lnx01', v.p.login); await LX.sh('whoami'); return LX.last(200); },
  'lx-z8-403': async () => { await LX.go(); await LX.sh('curl http://localhost', 'ls -l /var/www/intranet', 'sudo chmod 644 /var/www/intranet/index.html', 'curl http://localhost'); return LX.last(300); },
  'lx-z8-cron': async () => { await LX.go(); await LX.sh('sudo grep CRON /var/log/syslog', 'crontab -l', 'crontab -e'); const ta = LX.term().querySelector('.lx-nano-ta'); await LX.nano(ta.value.replace(/^0 2 .*$/m, '0 2 * * * /srv/scripts/sauvegarde.sh')); await LX.sh('crontab -l'); return LX.last(300); },
  'lx-z8-attaque': async () => { await LX.go(); await LX.sh('sudo grep -c "Failed password" /var/log/auth.log', 'sudo grep "Failed password" /var/log/auth.log | tail -n 3', 'sudo apt install -y fail2ban', 'sudo systemctl enable --now fail2ban'); return LX.last(300); },
  'lx-z8-reboot': async () => { await LX.go('srv-lnx02'); await LX.sh('cat /var/run/reboot-required', 'who', 'sudo reboot'); await LX.sl(100); await LX.go('srv-lnx02'); await LX.sh('uptime'); return LX.last(300); },
  'lx-z8-boss': async () => { await LX.go('srv-lnx02'); await LX.sh('systemctl status nginx', 'journalctl -u nginx'); await LX.editFn('/etc/nginx/sites-enabled/intranet', fixSemi8, { sudo: true }); await LX.sh('sudo nginx -t', 'sudo systemctl start nginx', 'curl http://localhost', 'ls -l /var/www/intranet', 'sudo chmod 644 /var/www/intranet/index.html', 'sudo systemctl enable nginx', 'curl http://localhost'); return LX.last(300); },
});
