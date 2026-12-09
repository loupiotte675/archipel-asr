# PLAN — Archipel ASR

Appli pour passer de TSSR à ASR en partant de zéro. PWA hors ligne, en ligne sur
https://loupiotte675.github.io/archipel-asr/ (dépôt `loupiotte675/archipel-asr`).

## Règles (demandées par l'utilisateur)
- Le modèle validé est le même partout : **Ticket → Schéma → Simulateur → Question → Bilan (3 lignes)**.
- Indices par étapes : indice 1, puis indice 2, puis la solution (avec « L'écrire pour moi » si c'est une commande).
- Mode flemme (2 min) sur chaque mission. Aucune culpabilité, pas de série à garder.
- Simulateurs en 2D, **fidèles aux vraies interfaces** (sans logo copié), rien d'exagéré.
- Tout expliquer **comme à un enfant de 11 ans** : une image simple (« Pour comprendre »), des mots courts.
- **Une zone à la fois**, testée par Claude dans le navigateur avant de passer à la suivante.
- Mise en ligne **à la fin de chaque île**, puis prévenir l'utilisateur pour qu'il teste sur Android.
- Outils du travail à utiliser : NinjaOne, Microsoft 365, UniFi, SentinelOne, Wazo, 3CX.
- **Toujours partir du bureau Windows** (ou de l'écran d'accueil de l'outil). Jamais au milieu du chemin.
- **Deux façons d'y aller, à chaque manipulation** : le chemin complet en cliquant (ex. Panneau de configuration → Réseau et Internet → Centre Réseau et partage → Modifier les paramètres de la carte) ET le raccourci des techniciens (ex. Windows + R → ncpa.cpl). Les deux sont montrés à chaque fois ; on **pratique l'un puis l'autre, en alternant d'une partie à l'autre** (`v.route` = 'clic' | 'raccourci', calculé par le moteur ; `?route=` pour tester).
- **Comprendre avant de manipuler** : chaque notion est expliquée par une comparaison de la vie courante (`compare` : l'IP = l'adresse de la maison, la passerelle = la porte du quartier, le DNS = l'annuaire…).
- **Trouver les valeurs soi-même** : la fiche ne donne plus tout. Le joueur doit chercher les bonnes valeurs (ipconfig /all, la console, le plan d'adressage…) et les conseils expliquent la notion au lieu de donner la réponse.
- Ces règles s'appliquent à **toutes** les missions, déjà faites et à venir (les anciennes sont reprises une par une : voir « Reprise des missions »).

## Comment c'est construit
- `js/engine.js` : le moteur commun (ticket, schéma, objectifs, indices, questions, bilan, mode flemme).
- `js/missions/<île>-<zone>-<nom>.js` : une mission = des données + un simulateur. À ajouter dans `js/missions/index.js`.
- `js/sim/shell.js` : le vrai bureau Windows (menu Démarrer, recherche, Exécuter ⊞+R avec un petit clavier, menu ⊞+X, Panneau de configuration). Toutes les fenêtres sont fermées au départ. Évènement `app-open { id, via }` pour savoir par quel chemin le joueur est passé.
- Gestionnaire de serveur (shell `server: true`, `start: 'srvmgr'`) : menu « Outils » qui ouvre les vraies consoles. aduc / gpmc / fileServer / winPC acceptent l’option `desk: {}` pour partir du bureau.
- `js/sim/browser.js` : Edge (onglet, barre d'adresse, favoris) pour ouvrir les consoles web ; ⊞+R accepte une adresse web (`runAny`).
- `js/missions/common.js` : `PATHS` (chemins cmd, ncpa.cpl), `openObj()` (objectif « ouvre X par le chemin du jour »), `deskCoach()` (conseils communs du bureau).
- Moteur : `compare(v)` (comparaisons de la vie courante), `paths(v)` (les deux chemins ; celui du jour = `v.route`), `text` d'objectif peut être une fonction.
- `js/sim/` : les simulateurs réutilisables (invite de commandes, fenêtres Windows, UniFi, console Active Directory `aduc.js`, etc.).
- `js/sim/printing.js` : panneau de l'imprimante (écran + boutons), sa page web (EWS), serveur d'impression (Gestion de l'impression, assistant d'ajout, file d'attente, Services) et « Périphériques et imprimantes » du PC. `printVariant` / `printModel` (dans `missions/imprimantes-serveur.js`) servent aux zones 2, 3 et 4.
- `js/sim/phone.js` : serveur téléphonique (`makePbx` : enregistrement des postes, appels internes/extérieurs/entrants), téléphone Yealink (écran, touches, arrière avec prises Internet/PC et étiquette), sa page web, portail Wazo (utilisateurs, ligne, messagerie, appareils, groupes, appels entrants, trunk) et un portable. Ingrédients communs dans `missions/telephonie-common.js` (annuaire, plages de numéros, PC avec Edge, onglets de machines). Schéma `callSchema`.
- CSS : l'attribut `hidden` cache toujours (règle globale en haut de `style.css`).
- `js/schema.js` : les dessins des vrais appareils.
- `js/data.js` : les îles, leurs zones, les mots du carnet.
- Mise en ligne : `powershell -File tools/release.ps1` (liste les fichiers dans `sw.js` et change la version), puis `git commit` + `git push`.
- Test local : serveur `archipel-asr` dans `.claude/launch.json` (port 8081). Le service worker est coupé sur localhost sauf avec `?sw`.

## Avancement
Légende : ✅ fait et testé · 🚧 en cours · ⬜ à faire

### Reprise des missions avec les nouvelles règles (bureau + 2 chemins + comprendre + trouver)
- ✅ Réseau Z1 « Une adresse fixe pour l'accueil » — refaite (bureau, 2 chemins, comparaisons, valeurs à trouver avec ipconfig /all), testée par Claude et validée par l'utilisateur
- ✅ Réseau Z2 « Plus rien ne marche ! » (ouvrir cmd par le chemin du jour ; l'adresse de la box se trouve avec ipconfig ; 3 pannes testées)
- ✅ Réseau Z3 « Le PC qui n'a pas internet » (+ ping de la box trouvée dans la réponse) et « L'intranet est introuvable » (cmd puis ncpa.cpl ; le bon DNS = « automatiquement »)
- ✅ Réseau Z4 « Un réseau à part pour les téléphones » (Edge : favori ou ⊞+R https://passerelle ; ports à trouver dans Client Devices › Uplink ; passerelle Voix = n° 1 de la rue)
- ✅ Windows Z1 à Z4 : bureau du serveur avec le Gestionnaire de serveur (Outils) ou ⊞+R dsa.msc / gpmc.msc ; ⊞+E pour l’Explorateur ; ⊞+R \\serveur\partage sur le PC. À trouver : identifiant (règle prénom.nom), mot de passe provisoire, quoi faire (déverrouiller ou réinitialiser), nom du groupe (règle GG_SERVICE), chemin UNC, niveau de droit.

### 1. Réseau — l'île des câbles
- ✅ Z1 IP, masque, passerelle — « Donner une adresse fixe au PC de l'accueil » (fenêtre Propriétés IPv4 de Windows)
- ✅ Z2 Tester une connexion — « Plus rien ne marche ! » (ping box, ping internet, tracert, diagnostic ; 3 pannes au hasard : câble, box, FAI ; `?cause=` pour tester)
- ✅ Z3 DHCP et DNS — « Le PC qui n'a pas internet » (APIPA, ipconfig /renew, ping) — *mission d'origine*
- ✅ Z3 DHCP et DNS — « L'intranet est introuvable » (DNS 8.8.8.8 forcé ; ipconfig /all, propriétés IPv4, nslookup)
- ✅ Z4 Switch et VLAN — « Un réseau à part pour les téléphones » (UniFi Network : réseau VLAN + profil de port)

### 2. Windows & GPO — l'île du château
- ✅ Z1 Active Directory — « Une nouvelle arrivée » (créer un compte, mot de passe refusé si trop simple) + « Compte verrouillé » (homonyme piège ; `?cause=locked|forgot`)
- ✅ Z2 OU et groupes — « Le nouveau service » (créer une OU, Déplacer…, groupe GG_ Global/Sécurité, Ajouter à un groupe ou onglet Membres)
- ✅ Z3 GPO — « Un lecteur réseau pour tout le service » (GPMC, éditeur GPO › Mappages de lecteurs, 2 machines, gpupdate /force, gpresult /r, Explorateur)
- ✅ Z4 Dossiers partagés et NTFS — « Un dossier pour le service » (Partage avancé + onglet Sécurité, test depuis le PC)

### 3. Imprimantes — l'île de l'atelier
- ✅ Z1 Page web de l'imprimante — « Une adresse fixe pour l'imprimante » (panneau de l'imprimante, ipconfig /all, ping d'une adresse libre .20–.29, page web par Edge ou ⊞+R http://adresse, mot de passe = n° de série)
- ✅ Z2 Serveur d'impression — « L'imprimante sur le serveur » (Gestion de l'impression : ajout par IP, pilote du modèle exact à trouver, nom selon la règle IMP-SERVICE-étage, partage, page de test)
- ✅ Z3 Déploiement par GPO — « L'imprimante pour tout le service » (GPO › Imprimantes › Imprimante partagée par défaut, chemin \\SRV-PRINT01\… à écrire, gpupdate /force, Périphériques et imprimantes ou ⊞+R control printers)
- ✅ Z4 Dépannage — « Rien ne sort ! » (d'abord l'écran de l'imprimante ; 2 pannes : document bloqué à annuler seul, ou spouleur arrêté à démarrer dans services.msc ; `?cause=job|spooler`)

### 4. Téléphonie — l'île des antennes
- ✅ Z1 Le chemin d'un appel — « Le téléphone ne marche plus » (Menu › État, appels de test interne/extérieur, portail Wazo ; 2 pannes : câble dans la prise « PC » du téléphone, ou mot de passe du trunk changé par l'opérateur ; `?cause=cable|trunk`)
- ✅ Z2 Wazo — « Un poste pour le nouvel arrivant » (numéro libre dans la plage du service, ligne SIP, association du téléphone par sa MAC lue sur l'étiquette parmi plusieurs téléphones neufs, appel de test)
- ✅ Z3 Yealink — « Configurer le téléphone à la main » (IP sur l'écran, identifiants SIP dans Wazo, page web par Edge ou ⊞+R http://IP, admin/admin, Compte › Enregistrement)
- ✅ Z4 Groupes, messagerie, appels entrants — « Un seul numéro pour l'accueil » (messagerie activée, groupe 6xx avec les membres du service, non-réponse → messagerie, SDA → groupe, tests depuis un portable). Renvois individuels et menu vocal : pas encore (idées pour plus tard).

### Îles suivantes (après les 4 premières)
5. **Poste de travail & déploiement** (NinjaOne) — préparer un PC et le joindre au domaine · trouver un PC dans NinjaOne · déployer un logiciel / des mises à jour · prise en main à distance et script
6. **Windows Server** — Gestionnaire de serveur et rôles · console DHCP (étendue, réservation) · console DNS (enregistrement) · Observateur d'événements
7. **Virtualisation** (Hyper-V) — hôte et VM · créer une VM · commutateur virtuel · points de contrôle
8. **Linux** — se déplacer (ls, cd) · fichiers et droits · services (systemctl) · paquets, journaux et SSH
9. **PowerShell** — premiers pas · le pipeline · Active Directory · un petit script
10. **Sécurité** — pare-feu UniFi · VPN · SentinelOne (menace détectée) · MFA et hameçonnage
11. **Microsoft 365** — utilisateur et licence · mot de passe et MFA · boîte partagée · Teams et SharePoint
12. **Support utilisateur** — bien prendre un ticket · aide à distance (NinjaOne) · priorités et escalade · documenter et clôturer

## Journal
- 2026-12-08 : étape 1 validée (carte), étape 2 en ligne (carte 3D, Port, mode flemme, mission « PC sans internet »).
- 2026-12-08 : l'utilisateur valide le modèle et lance la construction complète.
- 2026-12-08 : île Réseau terminée (Z1 à Z4, simulateurs PC Windows et UniFi Network), mise en ligne (cache archipel-v2).
- 2026-12-08 : île Windows & GPO terminée (Z1 à Z4 : console ADUC, GPMC + éditeur GPO, serveur de fichiers, PC client), mise en ligne (cache archipel-v3).
- 2026-12-08 : nouvelles règles de l'utilisateur (partir du bureau, 2 chemins en alternance, comprendre par comparaison, trouver les valeurs). Bureau Windows complet (shell.js). Mission « IP fixe » refaite, mise en ligne pour test (cache archipel-v4). Île Imprimantes en pause.
- 2026-12-08 : île Réseau entièrement reprise avec les nouvelles règles (Z1 à Z4, navigateur Edge pour UniFi), mise en ligne (cache archipel-v5).
- 2026-12-08 : île Windows entièrement reprise avec les nouvelles règles (5 missions, Gestionnaire de serveur, ⊞+E, chemins UNC à écrire soi-même), mise en ligne (cache archipel-v6).
- 2026-12-08 : île Imprimantes construite avec les nouvelles règles (Z1 à Z4 : panneau + page web, serveur d'impression, GPO imprimante, file bloquée / spouleur), mise en ligne (cache archipel-v7).
- 2026-12-09 : île Téléphonie construite avec les nouvelles règles (Z1 à Z4 : chemin d'un appel, poste Wazo, Yealink à la main, groupe d'accueil), mise en ligne (cache archipel-v8).
