# PLAN — Archipel ASR

Appli pour passer de TSSR à ASR en partant de zéro. PWA hors ligne, en ligne sur
https://loupiotte675.github.io/archipel-asr/ (dépôt `loupiotte675/archipel-asr`).

## Le but (décidé le 2026-12-09)
Une **vraie formation, de zéro jusqu'au niveau ASR**, pas une démo.
- **10 à 20 heures de contenu par île.**
- Chaque île commence par une **zone 0 « Les bases »** : le vocabulaire et les notions, expliqués pour de vrai (voir « Règles d'explication »).
- Ensuite **6 à 8 zones**. Dans chaque zone, **4 à 6 missions** du plus facile au plus dur, puis **un boss** : un ticket final qui mélange tout ce qu'on vient de voir dans la zone.
- Une mission dure en moyenne **10 à 15 minutes**. Une île compte donc environ 45 à 60 missions.
- Les outils du travail sont utilisés partout : **NinjaOne, Microsoft 365, UniFi, SentinelOne, Wazo, 3CX**.

## Règles (demandées par l'utilisateur, pour toutes les missions, déjà faites et à venir)
- **Toujours partir du tout début** : le bureau Windows (ou l'écran d'accueil de l'appareil). Jamais au milieu du chemin.
- **Deux façons de faire, à chaque manipulation** : le chemin complet en cliquant (ex. Panneau de configuration → Réseau et Internet → Centre Réseau et partage → Modifier les paramètres de la carte) ET le raccourci des techniciens (ex. ⊞ + R → ncpa.cpl). Les deux sont montrés à chaque fois. On **pratique l'un puis l'autre, en alternant d'une partie à l'autre** (`v.route` = 'clic' | 'raccourci', calculé par le moteur ; `?route=` pour tester).
- **Comprendre avant de manipuler** : chaque notion est expliquée avant le simulateur, selon les « Règles d'explication » ci-dessous.
- **Trouver les valeurs soi-même** : la fiche ne donne pas les réponses. Le joueur les cherche (ipconfig /all, la console, le plan d'adressage, un calcul…). Les conseils expliquent la notion au lieu de donner la réponse.
- Le modèle de mission : **Ticket → Schéma → Comprendre → Simulateur → Questions → Bilan (3 lignes)**.
- Indices par étapes : indice 1, puis indice 2, puis la solution (avec « L'écrire pour moi » si c'est une commande).
- Mode flemme (2 min) sur chaque mission. Aucune culpabilité, pas de série à garder.
- Simulateurs en 2D, **fidèles aux vraies interfaces** (sans logo copié), rien d'exagéré.
- Tout expliquer selon les **« Règles d'explication »** ci-dessous.
- **Une zone à la fois**, testée par Claude dans le navigateur (les deux chemins) avant de passer à la suivante.
- **Mise en ligne à la fin de chaque île**, puis prévenir l'utilisateur pour qu'il teste sur Android.
- Avant de coder une île, **montrer son plan détaillé à l'utilisateur et attendre sa validation**.

### Objets et logiciels (règle du 2026-12-31)
- **Les objets** (matériel : téléphones, copieurs, switchs, PC, composants) sont beaux et en 3D, comme les îles.
- **Les logiciels** sont identiques aux vrais : mêmes menus, mêmes boutons au même endroit, mêmes mots. Jamais de vraie donnée de travail.
- **Prochaine île : « Dans le PC »** (accord donné le 2026-12-31) : ouvrir le PC, le trajet d'un clic, le montage, le démarrage et le BIOS, les pannes, choisir et remplacer une pièce, un boss. En 3D.

## Règles d'explication (demandées par l'utilisateur le 2026-12-23)
1. **Mots simples, phrases courtes, zéro prérequis.** Tout sigle est expliqué à sa première apparition dans la mission.
2. **On explique la vraie chose** : ce que c'est, à quoi ça sert au travail, où on la voit (écran, matériel, commande), et la panne typique qui va avec.
3. **Une comparaison seulement si la notion est abstraite** (IP, masque, DNS, VLAN, trunk…). Une phrase maximum, techniquement juste, une seule image par notion dans toute l'appli. Ensuite, le vrai vocabulaire.
4. **Aucune comparaison pour ce qui se voit ou se manipule** : matériel, menu, bouton, commande, procédure.
5. **Plus d'univers enfantin** : école, cantine, jouets, animaux, château, copains.
6. **`kid`** (« 💡 Pour comprendre ») : 2 à 4 phrases, pas de pavé. **`compare`** : des lignes « mot → ce que c'est, où on le voit, la panne typique ».
7. **Ne pas simplifier au point de dire faux.** En cas de doute technique, vérifier dans la documentation officielle.

**Les seules images autorisées (une par notion)** :
| Notion | Image |
|---|---|
| Adresse IP et masque | une adresse postale : la rue (le réseau) et le numéro (l'appareil) |
| DNS | un annuaire : un nom donne une adresse |
| VLAN | plusieurs switchs séparés dans un seul boîtier |
| NAT | un standard téléphonique : un seul numéro vu de l'extérieur |
| Bit et octet | des lampes allumées ou éteintes (le dessin de l'exercice) |
| Hash (empreinte) | une empreinte digitale |

### Réécriture des explications : îles à cocher
- [x] Réseau
- [x] Windows & GPO
- [x] Support
- [x] Imprimantes
- [x] Téléphonie
- [x] Microsoft 365
- [x] Postes
- [x] PowerShell
- [x] Sécurité
- [x] Supervision
- [x] Linux
- [x] Sauvegarde
- [x] Virtualisation
- [x] Windows Server

## Accueil, révisions et sauvegarde (2026-12-23, v29)
- **Continuer** : gros bouton à l'accueil. D'abord la mission quittée au milieu, sinon la suite de la dernière île jouée, sinon l'ordre conseillé.
- **Reprise** : les étapes validées, les questions et les exercices finis sont gardés (`enCours` dans `js/store.js`). Les détails tirés au hasard viennent d'une graine : `variant()` et `state()` doivent rester sans délai et ne tirer au hasard qu'avec `Math.random`. Le simulateur, lui, repart du début.
- **Révisions** : une mission réussie revient après 1, 3, 7, 16, 35 puis 80 jours, en version 2 minutes. 3 par jour au maximum, jamais de reproche. Si la solution a été affichée, elle revient plus vite.
- **Mode flemme** : une révision, sinon une mission déjà réussie, sinon la prochaine du parcours. Jamais une mission au hasard dans une île pas encore vue.
- **Sauvegarde** : Réglages › Enregistrer / Récupérer (fichier). Récupérer complète la progression, n'efface jamais rien. Toute nouvelle donnée de progression : l'ajouter dans `exporter` et `importer`.

## Carte du téléphone tenu debout (2026-12-23, v30)
- **Disposition** : le Port en bas, puis deux colonnes en zigzag dans l'ordre conseillé (`order`), en montant : x = ±2,45 et z = -5,6 - rangée × 6,2, avec 2,4 de plus vers le large à droite. Tout est calculé par `rangerDebout` dans `js/map3d.js` : une nouvelle île avec son `order` se place toute seule à la suite.
- **Zoom** : il dépend seulement de la largeur de l'écran (`DEMI_LARGEUR`), jamais du nombre d'îles. On fait défiler la carte au doigt, avec un peu d'élan, et elle s'arrête aux deux bouts. Glisser n'ouvre jamais une île.
- **Ouverture** : la carte et le bateau se placent sur l'île du bouton « Continuer », ou sur le Port la première fois. La carte suit le bateau et garde sa place au retour d'une île ou d'une mission.
- **Étiquettes** : posées juste au-dessus de l'île, jamais l'une sur l'autre, ni sous la barre du haut, ni sous le panneau du bas. À vérifier en 360 × 640, 412 × 780 et 412 × 915 après chaque nouvelle île.
- **Décors** : chaque nouvelle île reçoit un décor 3D qui colle à son surnom, dans `js/decors.js` (rayon de 1,25 au maximum).
- **Paysage et ordinateur** : disposition d'origine (`x`, `z` dans `js/data.js`), avec les décors depuis la v47. Ne pas modifier les positions sans demande.

## Caches partagés (règle technique)

Toutes mes applis sont sur la même adresse (`loupiotte675.github.io`) et partagent leurs caches. `sw.js` ne supprime que les anciens caches de cette appli, ceux dont le nom commence par `archipel-`. Ne jamais toucher aux autres, sinon les autres applis ne marchent plus hors ligne.

## Ordre de construction
1. Agrandir les 4 îles déjà ouvertes, une par une : **Réseau → Windows & GPO → Téléphonie → Imprimantes**. Les missions déjà faites sont gardées et rangées dans les nouvelles zones (voir « déjà faite » ci-dessous).
   - *2026-12-10 : l'utilisateur a demandé de faire **Téléphonie en priorité** (Wazo, trunks, Yealink, 3CX) juste après Windows, sans toucher aux autres îles. Ensuite on reprend l'ordre prévu : Imprimantes, puis les nouvelles îles.*
2. Puis les nouvelles îles, dans l'ordre : Poste de travail → Windows Server → Virtualisation → Linux → PowerShell → Sécurité → Microsoft 365 → Support → Sauvegarde → Supervision.
   - *2026-12-21 : l'utilisateur choisit l'ordre « 1 7 3 5 et ensuite comme tu veux » : **Poste de travail → Microsoft 365 → Virtualisation → PowerShell**, puis l'ordre est libre (Support est déjà fait).*
3. Sur la carte, les îles pas encore construites sont **dans le brouillard** (`MIST` dans `js/data.js`) ; elles apparaissent quand elles sont construites.

## À ajouter au moteur (avant la première île agrandie)
- **Zones avec plusieurs missions** : `ISLANDS[].zones` devient une liste d'objets `{ title, missions: [...] }`. L'écran d'une zone liste ses missions dans l'ordre, avec une coche ✓ pour celles réussies.
- **Boss** : `boss: true` sur la dernière mission d'une zone. Ticket plus long, plusieurs problèmes mélangés, moins d'indices. Badge 👑 quand il est battu.
- **Leçon de zone 0** (`kind: 'lesson'`) : cartes de notions (la vraie chose, où on la voit, la panne typique), puis de petits exercices interactifs où le joueur trouve lui-même la réponse : trier, relier, compter en binaire, suivre un câble. Une leçon se termine toujours par une petite manipulation depuis le bureau quand c'est possible.
- **Progression** : barre de progression par île et par zone, temps estimé restant. Rien n'est verrouillé (conseillé : dans l'ordre).
- Nouveaux simulateurs pour Réseau : baie de brassage + testeur de câble, exercices de calcul (binaire, /24, sous-réseaux), `arp`, `getmac`, `netstat`, `Test-NetConnection`, `route print`, `nslookup` complet, fichier `hosts`, `netsh wlan`, Paramètres Windows › Wi-Fi, UniFi (DHCP, IP fixe, redirection de port, Wi-Fi, PoE, alertes).

---

## 1. Réseau — l'île des câbles (✅ construite et testée, v9)
9 zones · 56 missions · environ 12 à 14 heures. 👑 = boss de la zone. « déjà faite » = mission existante, rangée ici.

### Zone 0 — Les bases
1. **À quoi sert un réseau ?** — LAN, WAN, Internet ; PC, switch, routeur, box, borne Wi-Fi, serveur. Exercice : ranger chaque appareil à sa place sur le plan d'un bureau.
2. **Les câbles et les prises** — RJ45, catégories (Cat5e, Cat6), fibre, prise murale → panneau de brassage → switch. Exercice : suivre un câble de la prise murale jusqu'au switch.
3. **Le modèle OSI et TCP/IP** — les 7 couches et les 4 couches de TCP/IP. Exercice : ranger câble, MAC, IP, port, HTTP dans la bonne couche.
4. **Compter en binaire** — bits, octets, 0 à 255. Exercice : écrire 192, 168, 255 en lampes, et l'inverse.
5. **Les trois adresses d'un PC** — MAC, IP, nom. Manipulation depuis le bureau : trouver les trois sur ton PC (clic : Paramètres › Réseau › Propriétés ; raccourci : ⊞ + R cmd → ipconfig /all, hostname).
6. 👑 **Le premier jour du technicien** — un collègue décrit 5 problèmes : pour chacun, trouver la couche et l'appareil en cause.

### Zone 1 — Câbles, prises et matériel
1. **La croix rouge** — le PC n'a plus de réseau : l'icône, les voyants de la carte réseau, le câble à rebrancher.
2. **La prise B12** — trouver la prise murale sur le panneau de brassage d'après son étiquette, et la relier au bon port du switch.
3. **Le câble abîmé** — le testeur de câble montre une paire coupée ; changer le cordon.
4. **Seulement 100 Mb/s** — fenêtre Statut de la carte (clic : Centre Réseau et partage ; raccourci : ⊞ + R ncpa.cpl) ; trouver qu'un vieux câble limite la vitesse.
5. **Sur quel port est ce PC ?** — UniFi › Client Devices : trouver le switch et le port d'un poste.
6. 👑 **Le nouveau bureau** — brancher 3 postes : une prise morte, un câble mauvais, un port du switch à trouver.

### Zone 2 — Adresse MAC et ARP
1. **La carte d'identité du PC** — trouver l'adresse MAC (clic : Paramètres › Réseau ; raccourci : getmac, ipconfig /all).
2. **« Qui a cette adresse ? »** — ARP : arp -a. 3. **Le fabricant caché** — les 6 premiers caractères de la MAC disent la marque ; identifier un appareil inconnu dans UniFi.
4. **Conflit d'adresse IP** — deux appareils ont la même IP : retrouver le coupable avec arp -a et UniFi.
5. **Toujours la même adresse** — réservation DHCP par MAC dans UniFi (« Fixed IP »).
6. 👑 **L'appareil mystère** — un appareil inconnu prend l'adresse de l'imprimante : le trouver, le nommer, lui réserver une autre adresse.

### Zone 3 — Adresses IP, masque et sous-réseaux
1. **IP privée, IP publique** — 10.x, 172.16–31.x, 192.168.x ; trouver l'IP de ton PC et l'IP publique de l'entreprise. 2. **Le masque et le /24** — la partie quartier et la partie maison ; trouver l'adresse du réseau, la première, la dernière, la diffusion.
3. **Même réseau ou pas ?** — deux PC ne se voient pas : calculer si leurs adresses sont dans le même réseau.
4. **Découper le réseau** — /25, /26 : un sous-réseau par service, combien de machines dans chacun.
5. **Une adresse fixe pour l'accueil** (déjà faite) — Propriétés IPv4, valeurs trouvées avec ipconfig /all.
6. **Le plan d'adressage** — choisir les plages pour un nouveau site (serveurs, imprimantes, PC, téléphones).
7. 👑 **Le PC qui ne voit que la moitié du réseau** — masque /25 au lieu de /24 et passerelle hors du réseau : trouver et corriger.

### Zone 4 — Tester une connexion
1. **ipconfig /all de A à Z** — lire chaque ligne (carte, MAC, DHCP, bail, passerelle, DNS).
2. **ping, du plus proche au plus loin** — soi-même (127.0.0.1), la box, Internet ; ping -t, ping -n.
3. **tracert : où ça bloque ?** — lire les sauts, trouver l'endroit qui ne répond plus.
4. **Le PC qui n'a pas internet** (déjà faite) — APIPA 169.254, ipconfig /release puis /renew.
5. **Test du port** — Test-NetConnection serveur -Port 443 : le serveur est là, mais la porte est-elle ouverte ?
6. 👑 **Plus rien ne marche !** (déjà faite) — 3 pannes au hasard : câble, box, opérateur.

### Zone 5 — DHCP et DNS
1. **Le DHCP distribue les adresses** — les 4 étapes (découverte, offre, demande, accord). Voir l'étendue et les baux dans UniFi.
2. **Plus de place !** — l'étendue est pleine : agrandir la plage ou raccourcir le bail.
3. **L'intranet est introuvable** (déjà faite) — DNS forcé à 8.8.8.8 ; nslookup, propriétés IPv4.
4. **nslookup en détail** — interroger un autre serveur DNS, enregistrements A et MX.
5. **Le cache DNS** — ipconfig /displaydns et /flushdns après un changement d'adresse.
6. **Le fichier hosts piégé** — un vieux réglage dans hosts envoie vers la mauvaise adresse.
7. 👑 **Lundi matin, personne n'a internet** — DHCP coupé et DNS mal réglé en même temps.

### Zone 6 — Ports, NAT et routage
1. **Les ports** — 80, 443, 25, 587, 3389, 5060… netstat -an : quelles portes sont ouvertes.
2. **La passerelle et la table de routage** — route print : par où sortent les paquets.
3. **Le NAT** — 30 PC partagent une seule IP publique. 4. **Ouvrir une porte depuis Internet** — redirection de port dans UniFi (ex. le boîtier des caméras).
5. **Deux sites reliés** — route vers le réseau d'un autre site, tester avec tracert.
6. 👑 **Le service web est injoignable de l'extérieur** — mauvais port redirigé et mauvaise IP interne.

### Zone 7 — Switch, VLAN et PoE
1. **Pourquoi des VLAN ?** — 2. **Un réseau à part pour les téléphones** (déjà faite) — réseau VLAN + profil de port dans UniFi.
3. **Port « access » ou « trunk »** — non étiqueté / étiqueté : quel port transporte quels VLAN.
4. **Le PoE** — alimenter un téléphone ou une borne par le câble ; budget PoE du switch.
5. **Le réseau invités** — VLAN isolé : les invités ont Internet mais ne voient pas les PC.
6. 👑 **Le téléphone ne s'allume pas et le PC est dans le mauvais réseau** — PoE coupé et mauvais profil de port.

### Zone 8 — Wi-Fi
1. **Les bases du Wi-Fi** — SSID, 2,4 GHz et 5 GHz, canaux, WPA2/WPA3. 2. **Créer le Wi-Fi invités** — UniFi : nouveau réseau Wi-Fi relié au VLAN invités.
3. **Connecter un PC** — clic : Paramètres › Wi-Fi ; raccourci : netsh wlan show interfaces / show profiles ; oublier un réseau.
4. **Le signal est faible** — lire la force du signal, choisir la bonne borne, éviter les canaux qui se chevauchent.
5. **Le mot de passe a changé** — reconnecter un poste, oublier l'ancien profil.
6. 👑 **Le Wi-Fi de la salle de réunion** — mauvais canal, mauvais VLAN et mot de passe à mettre à jour.

---

## 2. Windows & GPO — l'île du château (✅ construite et testée, v10)
9 zones · 54 missions (dont 9 boss) · environ 12 à 14 heures. 👑 = boss de la zone. « déjà faite » = mission existante, rangée ici.
Les deux chemins : **clic** = menu Démarrer › Outils d'administration, Gestionnaire de serveur, fenêtres · **raccourci** = ⊞ + R (`dsa.msc`, `gpmc.msc`, `lusrmgr.msc`, `sysdm.cpl`…) et PowerShell (`Get-ADUser`, `gpresult`…).

### Zone 0 — Les bases
1. **Groupe de travail ou domaine ?** — Exercice : ranger 8 situations.
2. **Active Directory et le contrôleur de domaine** — l'annuaire, le serveur qui dit oui ou non. Manipulation : trouver le nom du domaine et du contrôleur sur ton PC (clic : Paramètres › Système › Informations ; raccourci : `set logonserver`, `systeminfo`).
3. **Compte local, compte de domaine** — Manipulation : `whoami` et l'écran de connexion (`.\admin`, `ENTREPRISE\lea`, `lea@entreprise.local`).
4. **OU, groupes, GPO** — Exercice : relier chaque besoin à OU, groupe ou GPO.
5. **Les consoles de l'administrateur** — Utilisateurs et ordinateurs AD, Gestion des stratégies de groupe, Gestion de l'ordinateur. Manipulation : ouvrir chacune par les deux chemins.
6. 👑 **Premier jour au château** — 6 demandes : dire pour chacune quel outil et quel objet (compte, groupe, OU, GPO) il faut toucher.

### Zone 1 — Comptes locaux
1. **Les comptes du PC** — lister les comptes locaux (clic : Gestion de l'ordinateur ; raccourci : `lusrmgr.msc`, `net user`).
2. **Créer un compte local** — pour un PC de salle d'attente, avec un bon mot de passe.
3. **Administrateur local ou pas ?** — le groupe Administrateurs ; retirer un utilisateur qui n'a rien à y faire (`net localgroup administrateurs`).
4. **Compte désactivé, mot de passe expiré** — réactiver, réinitialiser, « doit changer à la prochaine connexion ».
5. **Ouverture automatique** — `netplwiz`, et pourquoi c'est risqué.
6. 👑 **Le PC partagé de l'accueil** — un compte admin de trop, un compte désactivé à tort, un mot de passe trop faible.

### Zone 2 — Joindre un PC au domaine
1. **Le bon nom** — renommer le PC selon la règle de l'entreprise (clic : `sysdm.cpl` › Modifier ; raccourci : `Rename-Computer`).
2. **D'abord le DNS** — sans le contrôleur de domaine comme DNS, la jonction échoue : lire l'erreur, corriger la carte réseau (lien avec l'île Réseau).
3. **Joindre le domaine** — `sysdm.cpl` ou `Add-Computer`, compte autorisé, redémarrage.
4. **L'ordinateur dans l'annuaire** — le trouver dans « Computers » et le ranger dans la bonne OU.
5. **« La relation d'approbation a échoué »** — `Test-ComputerSecureChannel -Repair`, ou sortir et rejoindre.
6. 👑 **Trois PC neufs** — un DNS faux, un mauvais nom, un ordinateur oublié dans « Computers ».

### Zone 3 — Comptes de domaine
1. **Une nouvelle arrivée** — *déjà faite.*
2. **Copier un compte modèle** — mêmes groupes, même OU, en une fois.
3. **Le départ d'un salarié** — désactiver, retirer les groupes, déplacer dans l'OU « Départs », noter la date.
4. **Retrouver quelqu'un** — recherche dans la console (clic) ou `Get-ADUser -Filter` (raccourci).
5. **Les fiches** — service, téléphone, responsable (onglets de la console ou `Set-ADUser`).
6. **Changer de service** — nouvelle OU, nouveaux groupes, anciens droits retirés.
7. 👑 **Le lundi des RH** — une arrivée, un départ, un changement de service dans le même ticket.

### Zone 4 — Mots de passe et verrouillages
1. **Compte verrouillé** — *déjà faite.*
2. **Réinitialiser proprement** — mot de passe provisoire + « doit changer », jamais par e-mail.
3. **La règle des mots de passe** — longueur, complexité, historique, durée (Default Domain Policy dans la console des GPO, ou `Get-ADDefaultDomainPasswordPolicy`).
4. **Qui verrouille le compte ?** — Observateur d'événements du contrôleur, évènement 4740, nom du poste fautif.
5. **« N'expire jamais »** — le compte de service de la sauvegarde : quand c'est acceptable, et ce qu'on fait à la place.
6. 👑 **Verrouillé toutes les 10 minutes** — le téléphone et un lecteur réseau gardent l'ancien mot de passe.

### Zone 5 — OU et groupes
1. **Le nouveau service** — *déjà faite.*
2. **Sécurité ou distribution ?** — et les étendues : globale, locale de domaine, universelle.
3. **Les groupes dans les groupes (AGDLP)** — Exercice puis mise en place pour un dossier partagé.
4. **Membre de… quoi ?** — onglet « Membre de », `whoami /groups`, `Get-ADGroupMember`.
5. **Déléguer** — permettre à la cheffe d'un service de réinitialiser les mots de passe de son OU seulement.
6. 👑 **La réorganisation** — deux services fusionnent : OU, groupes et droits à remettre d'aplomb.

### Zone 6 — GPO
1. **Un lecteur réseau pour tout le service** — *déjà faite.*
2. **L'ordre d'application** — local, site, domaine, OU ( ).
3. **Ordinateur ou utilisateur ?** — fond d'écran, Panneau de configuration bloqué : où ranger chaque réglage.
4. **Vérifier sur le PC** — `gpupdate /force` puis `gpresult /r` (raccourci) ou `rsop.msc` (clic).
5. **Filtrer** — appliquer une GPO à un seul groupe (filtrage de sécurité).
6. **Bloquer et forcer** — blocage de l'héritage et « Appliqué ».
7. 👑 **La GPO qui ne s'applique pas** — liée à la mauvaise OU, lien désactivé, filtrage qui oublie « Utilisateurs authentifiés ».

### Zone 7 — Profils utilisateurs
1. **Où est mon profil ?** — `C:\Users`, `%USERPROFILE%`, ce qu'il contient.
2. **Le profil temporaire** — « Vous êtes connecté avec un profil temporaire » : trouver la cause.
3. **Supprimer un profil proprement** — `sysdm.cpl` › Paramètres des profils utilisateur (jamais en effaçant le dossier à la main).
4. **Le dossier de base** — onglet Profil de la console, lecteur H:.
5. **La redirection de dossiers** — Documents et Bureau sur le serveur, par GPO.
6. 👑 **« J'ai perdu tous mes documents ! »** — profil temporaire et redirection à vérifier.

### Zone 8 — Partages et droits NTFS
1. **Un dossier pour le service** — *déjà faite.*
2. **Partage contre NTFS** — le plus restrictif gagne ( ).
3. **L'héritage** — désactiver l'héritage d'un sous-dossier sans tout casser.
4. **Les droits effectifs** — l'onglet « Accès effectif » pour une personne.
5. **Accès refusé, même pour l'admin** — le propriétaire et la prise de possession.
6. **Ne montrer que ce qu'on peut ouvrir** — l'énumération basée sur l'accès.
7. 👑 **Le dossier Direction visible par tous** — un groupe « Tout le monde » de trop, un héritage cassé, un partage en Contrôle total.

## 3. Imprimantes — l'île de l'atelier (✅ construite et testée, v17)
9 zones · 54 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone. « déjà faite » = mission existante, rangée ici.
Appareils : imprimante Kyocera ECOSYS (bureau), copieur multifonction Kyocera TASKalfa (étage), HP LaserJet (accueil). Outils : panneau de l'imprimante, sa page web, serveur d'impression SRV-PRINT01 (Gestion de l'impression), « Périphériques et imprimantes », GPMC, UniFi, Explorateur, Exchange/Microsoft 365 pour le scan vers e-mail.
Les deux chemins : **clic** = menu Démarrer › Paramètres / Panneau de configuration / Edge › favori · **raccourci** = ⊞ + R puis `control printers`, `printmanagement.msc`, `printui /s`, `services.msc`, `https://IP-de-l-imprimante`, et les commandes (`ping`, `Test-NetConnection -Port 9100`, `Get-Printer`, `Get-PrintJob`, `Restart-Service Spooler`).

### Zone 0 — Les bases
1. **Laser ou jet d'encre ?** — Exercice : ranger 8 situations.
2. **Le multifonction** — Imprimer, copier, scanner, faxer : relier chaque besoin à sa fonction.
3. **Pilote, port, file d'attente** — Manipulation : sur le PC, lire le pilote et le port d'une imprimante.
4. **Le spouleur** — Voir la file d'une imprimante, mettre en pause, reprendre.
5. **Locale, réseau, partagée** — Exercice : reconnaître les 3 sortes.
6. 👑 **Premier jour à l'atelier** — 6 demandes : dire pour chacune s'il faut regarder l'imprimante, le PC, le serveur ou le réseau.

### Zone 1 — L'imprimante sur le réseau
1. **Son adresse** — lire l'IP sur le panneau de l'imprimante (page d'état).
2. **Sa page web** — l'ouvrir depuis le PC, identifiants d'usine sur l'étiquette.
3. **Adresse fixe** — *déjà faite* (plage des imprimantes, hors DHCP).
4. **Ou une réservation DHCP** — dans UniFi, *comparaison* avec l'adresse fixe : qui décide ?
5. **Les ports qui comptent** — 9100 (RAW), 515 (LPD), 631 (IPP), 443 : Test-NetConnection.
6. 👑 **L'imprimante fantôme** — elle ne répond plus : adresse changée après une coupure, et un PC qui a pris son adresse.

### Zone 2 — Les pilotes
1. **PCL ou PostScript ?** — Choisir selon le besoin (bureautique, PAO).
2. **Le pilote universel** — Kyocera KX / HP Universal : un pilote pour plusieurs modèles.
3. **32 ou 64 bits** — le pilote qui manque sur le serveur.
4. **Des caractères bizarres** — mauvais pilote : des pages de symboles. Changer le pilote.
5. **Supprimer un pilote** — printui /s : retirer un vieux pilote qui gêne.
6. 👑 **Le service Communication** — pages de symboles, couleurs fausses, et un pilote qui refuse de s'installer.

### Zone 3 — Installer à la main sur un PC
1. **Ajouter une imprimante par son IP** — port TCP/IP standard, bon pilote.
2. **WSD contre TCP/IP** — Pourquoi on préfère TCP/IP.
3. **L'imprimante par défaut** — et « Laisser Windows gérer mon imprimante par défaut ».
4. **Les préférences** — recto verso, noir et blanc par défaut, bac.
5. **La page de test** — l'imprimer et la lire.
6. 👑 **Le poste du stagiaire** — imprimante ajoutée en WSD, mauvais pilote, couleur par défaut : tout remettre propre.

### Zone 4 — Le serveur d'impression
1. **L'imprimante sur le serveur** — *déjà faite* (nom selon la règle, partagée).
2. **Les files et leurs droits** — qui peut imprimer, qui peut gérer les documents.
3. **Deux files, une imprimante** — une file « Direction » prioritaire (priorité 99).
4. **Les horaires** — la file des gros travaux qui n'imprime que la nuit.
5. **Le pool d'imprimantes** — deux imprimantes identiques, une seule file.
6. 👑 **Migration vers SRV-PRINT02** — recopier les files, les pilotes et les droits.

### Zone 5 — Le déploiement par GPO
1. **L'imprimante pour tout le service** — *déjà faite* (GPO, par défaut).
2. **Par utilisateur ou par ordinateur ?** — 3. **Le ciblage** — une seule GPO, une imprimante par étage (ciblage par groupe).
4. **Retirer une vieille imprimante** — action « Supprimer » dans la GPO.
5. **Vérifier sur le PC** — gpresult, gpupdate, Get-Printer.
6. 👑 **Le 2ᵉ étage n'a rien** — GPO liée à la mauvaise OU, mauvais chemin, filtrage oublié.

### Zone 6 — Les copieurs multifonctions
1. **Le panneau du copieur** — compteurs, état, consommables (page web du TASKalfa).
2. **Les codes utilisateurs** — un code par service, pour compter les copies.
3. **Les quotas** — limiter la couleur pour un service.
4. **Le carnet d'adresses** — ajouter des contacts e-mail et des dossiers.
5. **Le relevé des compteurs** — pour le loueur, en fin de mois.
6. 👑 **La facture couleur explose** — pas de code sur un service, quota trop haut, couleur par défaut partout.

### Zone 7 — Scanner
1. **Scan vers dossier : le partage** — dossier partagé, droits du compte « scan ».
2. **Scan vers dossier : le copieur** — chemin \\serveur\partage, compte et mot de passe dans le carnet.
3. **Scan vers e-mail** — SMTP de Microsoft 365 : smtp.office365.com, port 587, TLS.
4. **Le mot de passe a expiré** — le scan échoue : lire l'erreur, corriger le compte.
5. **SMB1, SMB2** — le vieux copieur qui ne parle que SMB1.
6. 👑 **Plus aucun scan** — partage renommé, mot de passe changé, port SMTP faux.

### Zone 8 — Le dépannage
1. **Rien ne sort !** — *déjà faite* (file bloquée, spouleur).
2. **Hors ligne** — l'imprimante apparaît « hors connexion » : port, IP, SNMP.
3. **Bourrage et messages du panneau** — lire le code d'erreur, suivre le panneau.
4. **Toner et consommables** — page web : niveaux, commander le bon toner.
5. **Le spouleur plante** — un pilote abîmé fait tomber le service : journaux, Restart-Service.
6. 👑 **Lundi noir à l'atelier** — 3 plaintes mélangées : file bloquée, imprimante hors ligne, pilote qui fait planter le spouleur.

## 4. Téléphonie — l'île des antennes (✅ construite et testée, v11)
9 zones · 53 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone. « déjà faite » = mission existante, rangée ici.
Les deux chemins : **clic** = menu Démarrer › Edge › favori ★ (Wazo, 3CX, page du téléphone), menus du téléphone avec ses touches · **raccourci** = ⊞ + R puis l'adresse (`https://wazo.entreprise.local`, `https://IP-du-téléphone`), invite de commandes / PowerShell (`ping`, `nslookup`, `Test-NetConnection -Port 5060`, `arp -a`) et codes du téléphone (`*97`, `#`).

### Zone 0 — Les bases
1. **Le téléphone ne marche plus** — *déjà faite* (le chemin d'un appel : câble ou trunk).
2. **Classique ou VoIP ?** — Exercice : ranger 8 situations (ligne cuivre, SIP, softphone…).
3. **IPBX, poste, ligne, numéro interne** — Manipulation : trouver le numéro interne et l'IP de son téléphone (touche OK / Menu › État).
4. **SIP et RTP** — Exercice : remettre dans l'ordre les étapes d'un appel (REGISTER, INVITE, 180 Ringing, 200 OK, BYE).
5. **Trunk, SDA, numéro présenté** — 6. 👑 **Premier jour au standard** — 6 demandes : dire pour chacune s'il faut toucher au poste, à Wazo, au trunk ou au réseau.

### Zone 1 — Le réseau de la voix
1. **Le PoE** — le téléphone alimenté par le câble (UniFi : port PoE, budget du switch).
2. **Le VLAN voix** — Vérifier le VLAN du port (UniFi) et l'IP reçue par le téléphone.
3. **LLDP** — le switch dit au téléphone quel VLAN prendre ; ce que le téléphone affiche.
4. **Le PC derrière le téléphone** — le port PC du Yealink : PC sur le VLAN données, téléphone sur le VLAN voix.
5. **La priorité de la voix (QoS)** — DSCP 46, pourquoi la voix passe avant les téléchargements.
6. 👑 **Le nouveau bureau** — 3 téléphones éteints ou sans ligne : port sans PoE, mauvais VLAN, câble sur le port PC.

### Zone 2 — Wazo : utilisateurs et lignes
1. **Un poste pour le nouvel arrivant** — *déjà faite.*
2. **Le bon numéro interne** — la règle des centaines par service : trouver un numéro libre soi-même.
3. **Associer le téléphone** — lier l'appareil (adresse MAC lue sous le téléphone ou par `arp -a`) à la ligne.
4. **Le départ** — supprimer la ligne, libérer l'appareil, garder ou non la messagerie.
5. **Changer de bureau** — la personne garde son numéro, le téléphone change.
6. 👑 **Le lundi du standard** — une arrivée, un départ, un échange de bureaux.

### Zone 3 — Les trunks SIP (la ligne opérateur)
1. **Lire l'état du trunk** — Wazo › Lignes opérateur : enregistré ou en échec.
2. **Le mot de passe de l'opérateur** — « authentification refusée » : remettre l'identifiant et le mot de passe fournis par l'opérateur.
3. **Trouver l'opérateur** — `nslookup sip.operateur.fr` et `Test-NetConnection sip.operateur.fr -Port 5060` : DNS, pare-feu.
4. **Les SDA** — à quel numéro direct correspond quel appel entrant.
5. **Le numéro présenté** — ce que voit la personne appelée (numéro du standard ou numéro direct).
6. **Appels sortants** — le préfixe 0, les numéros d'urgence (15, 17, 18, 112), les numéros surtaxés bloqués.
7. 👑 **Plus aucun appel vers l'extérieur** — le DNS de l'opérateur, puis le mot de passe changé.

### Zone 4 — Yealink en détail
1. **Configurer le téléphone à la main** — *déjà faite.*
2. **La page web du téléphone** — l'ouvrir par son IP (clic : Edge ; raccourci : ⊞ + R `https://IP`), compte admin.
3. **Le provisioning automatique** — Adresse du serveur de provisioning, redémarrage.
4. **Le firmware** — lire la version, savoir quand mettre à jour.
5. **Les touches de supervision (BLF)** — voir si un collègue est en ligne, l'appeler d'une touche.
6. **Remettre à zéro** — réinitialisation usine (menu ou touche OK longue), puis reprovisionner.
7. 👑 **Le téléphone d'occasion** — ancien compte encore dedans : remettre à zéro, provisionner, BLF de l'accueil.

### Zone 5 — Groupes, messagerie et renvois
1. **Un seul numéro pour l'accueil** — *déjà faite* (groupe d'appel).
2. **Sonner tous ensemble ou chacun son tour** — stratégies de sonnerie, délai.
3. **La messagerie vocale** — l'activer, le code, le message d'accueil, écouter (`*98`).
4. **Les renvois** — renvoi immédiat, sur occupation, sur non-réponse (Wazo ou touches du téléphone).
5. **Ne pas déranger** — et pourquoi une personne « ne reçoit plus d'appels ».
6. 👑 **Personne ne répond à l'accueil** — un renvoi oublié, un « ne pas déranger », un groupe vide.

### Zone 6 — Menu vocal et horaires
1. **Le menu vocal (SVI)** — « Tapez 1 pour la comptabilité… » : relier chaque touche à un groupe.
2. **Les horaires d'ouverture** — en dehors des heures, le message de fermeture.
3. **Les jours fériés** — ajouter une fermeture exceptionnelle.
4. **Le message d'attente** — enregistrer ou téléverser un message.
5. 👑 **Fermé pour les fêtes** — message de fermeture (WAV, pas MP3), jours fériés 25/12 et 01/01, « sans touche » vide dans le menu vocal.

### Zone 7 — Qualité des appels
1. **Les codecs** — G.711 (qualité, bande passante), G.729 (économe), Opus. 2. **La voix hachée** — perte de paquets, gigue, latence : lire les statistiques de l'appel.
3. **On n'entend pas l'autre (son à sens unique)** — le NAT et le SIP ALG du routeur.
4. ~~L'écho~~ — rangé dans le boss (exercice « symptôme → cause » + question sur l'écho).
5. 👑 **Le nouveau routeur, le nouvel opérateur** — erreur 488 (aucun codec commun) + son à sens unique (SIP ALG).

### Zone 8 — 3CX
1. **La console 3CX** — la retrouver (clic : favori ★ 3CX ; raccourci : ⊞ + R adresse), comparer avec Wazo.
2. **Créer un poste** — numéro, e-mail de bienvenue, lier un Yealink.
3. **Le trunk 3CX** — modèle d'opérateur, identifiants, état.
4. **Les règles entrantes et sortantes** — quelle SDA va où, quel préfixe sort par quel trunk.
5. **L'application mobile et le softphone** — QR code de provisioning, appels depuis le portable.
6. 👑 **La migration Wazo → 3CX** — la Direction : recopier 2 postes (numéros et MAC lus dans Wazo), le groupe 640 et la règle entrante, tester au portable.

## 12. Support — l'île du phare (plan détaillé, validé le 2026-12-24)
*Demandée par l'utilisateur le 2026-12-20, avant les autres îles du brouillard (la console NinjaOne est prête).*
9 zones · 55 missions (dont 9 boss) · environ 11 à 14 heures. 👑 = boss de la zone.
Le phare guide les bateaux perdus : le support guide les utilisateurs perdus.
Les deux chemins : **clic** = Démarrer › Edge › favori ★ NinjaOne, puis le menu de gauche (Appareils, Gestion des tickets…) ; côté Windows : clic droit sur la barre des tâches, Panneau de configuration, Paramètres · **raccourci** = ⊞ + R puis `https://rmm.entreprise.local`, puis la **recherche en haut** de NinjaOne (nom du PC, utilisateur, IP) et le bouton ＋ ; côté Windows : `Ctrl + Maj + Échap`, `services.msc`, `eventvwr`, `msinfo32`, `cleanmgr`.
Données toujours inventées (Entreprise, entreprise.local, Sophie Martin…). Les bonnes pratiques de tickets sont générales, sans aucun nom réel.

### Zone 0 — Les bases
1. **Le ticket** — Ce qu'on y met, pourquoi on n'oublie rien.
2. **Incident ou demande ?** — Exercice : trier 10 appels.
3. **Impact et urgence = priorité** — Exercice : la grille impact × urgence.
4. **Le SLA** — Délai de réponse, délai de résolution.
5. **N1, N2, N3 et le RMM** — Ce qu'est NinjaOne (l'agent sur chaque PC).
6. 👑 **Lundi 8 h 30** — 6 appels : pour chacun, le type, la priorité et qui s'en occupe.

### Zone 1 — Bien prendre un ticket (NinjaOne › Gestion des tickets)
1. **Créer un ticket depuis un appel** — objet court « élément - symptôme ».
2. **Le bon client, le bon PC** — organisation, emplacement, demandeur ; trouver le PC de la personne avec la recherche.
3. **Public ou privé ?** — description publique (le client la lit) et note privée (le technique). Exercice : trier 8 phrases.
4. **Le bon statut** — Nouveau, En cours, En attente retour client, En pause, Résolu (jamais « Fermé » directement).
5. **Déjà signalé ?** — chercher le ticket ouvert avant d'en créer un deuxième.
6. 👑 **Trois appels en dix minutes** — trois tickets propres à créer, sans rien oublier.

### Zone 2 — Poser les bonnes questions (nouveau simulateur : l'appel de l'utilisateur)
1. **Les 5 questions de base** — quoi, depuis quand, qui d'autre, qu'est-ce qui a changé, quel message exact. 2. **Questions ouvertes, questions fermées** — et reformuler pour être sûr d'avoir compris.
3. **Le message d'erreur exact** — le faire lire, le noter mot pour mot.
4. **Un seul ou tout le monde ?** — la portée du problème dit où chercher (le PC, le réseau, le serveur).
5. **Reproduire le problème** — le voir de ses yeux (NinjaOne Remote, avec l'accord de la personne).
6. 👑 **« Plus rien ne marche ! »** — un appel confus : trouver la vraie panne avec les bonnes questions.

### Zone 3 — Prioriser et s'organiser
1. **La grille sur 8 tickets** — ranger la file par priorité.
2. **Le SLA qui expire** — les tableaux « sans changement depuis 3 jours », relancer.
3. **Le directeur ou le service entier ?** — l'impact passe avant le grade.
4. **Un incident critique arrive** — mettre la demande en pause, prévenir, s'occuper de l'urgence.
5. **Mes tickets et les non attribués** — prendre un ticket, se l'attribuer.
6. 👑 **La file du lundi** — 10 tickets : l'ordre de traitement, et pourquoi.

### Zone 4 — Aider à distance avec NinjaOne
1. **Trouver le PC et lire sa fiche** — Vue d'ensemble, alertes, dernières activités.
2. **Prévenir avant de prendre la main** — Remote (on voit l'écran) ou Outils (sans déranger) ; la bulle de chat s'ouvre chez l'utilisateur.
3. **L'impression bloquée** — Outils › Services › Spouleur d'impression › Redémarrer.
4. **Le disque plein** — lancer le script de nettoyage, vérifier l'espace libéré.
5. **La mise à jour en échec** — redémarrage en attente : prévenir, redémarrer, relancer.
6. **Le PC hors ligne** — allumé ? Wake on LAN, service NinjaRMMAgent, port 443.
7. 👑 **Trois tickets sans déranger personne** — impression, disque, mise à jour.

### Zone 5 — Dépanner sur le poste Windows (nouveaux simulateurs : Gestionnaire des tâches, Services, Stockage, Informations système)
1. **Le programme figé** — Gestionnaire des tâches : clic droit sur la barre des tâches ou `Ctrl + Maj + Échap`, puis Fin de tâche.
2. **Le PC lent** — onglet Processus et Démarrage : qui mange le processeur, la mémoire.
3. **Un service arrêté** — Panneau de configuration › Outils Windows › Services, ou `services.msc`.
4. **Lire l'Observateur d'événements** — le journal Système : trouver l'erreur et son heure (`eventvwr`).
5. **Le disque presque plein** — Paramètres › Stockage, ou `cleanmgr`.
6. 👑 **Le PC du comptable rame** — plusieurs causes mélangées à trouver.

### Zone 6 — Escalader
1. **Quand escalader ?** — au-delà de ses droits, de son temps ou de ses compétences. Exercice : trier 8 cas.
2. **À qui ?** — N2 réseau, prestataire, opérateur, éditeur du logiciel. Exercice : relier.
3. **Une escalade bien écrite** — ce qui a été fait, les résultats, les pistes : choisir la meilleure de 3 notes.
4. **En attente du prestataire** — le bon statut, prévenir l'utilisateur, relancer.
5. **L'incident majeur** — tout le monde est touché : prévenir le chef, un seul ticket principal, un message aux utilisateurs.
6. 👑 **Le serveur de fichiers ne répond plus** — escalader proprement et tenir tout le monde au courant.

### Zone 7 — Documenter
1. **La note privée qui sert** — les actions avec le chemin exact, pour le collègue de demain.
2. **Chercher avant de chercher** — la Documentation de NinjaOne : la procédure existe peut-être déjà.
3. **Écrire une procédure** — une checklist claire (nouveau poste, départ d'un salarié).
4. **Les champs de la fiche** — le nom de l'utilisateur sur la fiche du PC, pour le retrouver vite.
5. **Jamais de secret** — pas de mot de passe ni de clé BitLocker dans un ticket. Exercice : trier.
6. 👑 **Le collègue part en vacances** — reprendre ses tickets grâce à ses notes, compléter ce qui manque.

### Zone 8 — Clôturer et expliquer
1. **Vérifier avec l'utilisateur** — « ça marche chez vous ? » avant de passer en Résolu.
2. **La description publique claire** — sans jargon : choisir et réécrire.
3. **Expliquer simplement** — trouver des mots simples pour l'utilisateur.
4. **L'utilisateur mécontent** — rester calme, reformuler, proposer une solution et un délai.
5. **Résolu, pas Fermé** — et la note de fin pour l'équipe.
6. 👑 **Un ticket de A à Z** — de l'appel à la clôture : questions, ticket, dépannage à distance, note, explication.

### Ce qu'il faut ajouter aux simulateurs
- NinjaOne : la page Documentation (articles et checklists, recherche), les tableaux « sans changement depuis 3 jours », s'attribuer un ticket, le lien entre deux tickets (ticket principal).
- Nouveau : **l'appel de l'utilisateur** (on choisit ses questions, la personne répond, on note).
- Windows : **Gestionnaire des tâches**, **Services**, **Paramètres › Stockage / Nettoyage de disque**, **Informations système** (l'Observateur d'événements existe déjà).

## 5. Poste de travail — l'île de l'établi ✅ construite (v19)
9 zones · 54 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone.
*Ordre choisi par l'utilisateur le 2026-12-21 : Poste de travail → Microsoft 365 → Virtualisation → PowerShell, puis libre.*
Ce qui est **déjà appris ailleurs** et ne sera pas refait : joindre le domaine (Windows Z2), prise en main et dépannage avec NinjaOne (Support Z4 et Z5). Ici, on apprend à **préparer, équiper, mettre à jour et remplacer** les PC.
Outils : le PC neuf (premier démarrage de Windows), Paramètres, Gestionnaire de périphériques, Windows Update, BitLocker, l'invite de commandes / PowerShell (`winget`, `manage-bde`, `dsregcmd`), la console **NinjaOne** (Appareils, Organisations, Logiciels, Correctifs, Scripts, Champs personnalisés).
Les deux chemins : **clic** = Démarrer › Paramètres / Panneau de configuration / Edge › favori ★ NinjaOne · **raccourci** = ⊞ + R puis `devmgmt.msc`, `ms-settings:windowsupdate`, `control /name Microsoft.BitLockerDriveEncryption`, `cmd`, `powershell`.

### Zone 0 — Les bases
1. **La vie d'un PC** — Ranger 8 étapes dans l'ordre (commande, préparation, livraison, entretien, remplacement, effacement).
2. **Le master et les pilotes** — Image de base contre pilotes du modèle.
3. **L'agent RMM** — Ce que NinjaOne voit d'un PC (matériel, logiciels, correctifs, alertes).
4. **Domaine, Entra ou les deux ?** — Reconnaître 6 situations.
5. **Lire la fiche d'un PC** — dans NinjaOne : modèle, numéro de série, garantie, utilisateur, dernière connexion.
6. 👑 **Premier jour à l'établi** — 6 demandes : dire pour chacune s'il faut préparer, mettre à jour, déployer, chiffrer ou remplacer.

### Zone 1 — Préparer un PC neuf (nouveau simulateur : le premier démarrage de Windows)
1. **Le premier démarrage** — région, clavier, réseau ; *sans* compte personnel Microsoft.
2. **Le bon nom** — selon la règle de l'entreprise (lire la règle dans la Documentation NinjaOne).
3. **Les pilotes qui manquent** — Gestionnaire de périphériques : le point d'exclamation jaune, installer le bon pilote.
4. **Les mises à jour d'abord** — Windows Update jusqu'à « Vous êtes à jour », redémarrer.
5. **Le compte administrateur local** — ne pas laisser l'utilisateur administrateur.
6. 👑 **Le PC de la nouvelle comptable** — mauvais nom, pilote réseau manquant, utilisateur administrateur : tout remettre propre.

### Zone 2 — Joindre à Microsoft Entra (nouveau simulateur : Paramètres › Comptes › Accès Professionnel ou scolaire)
1. **Joindre à Entra** — avec le compte prénom.nom@entreprise.fr, *comparaison* avec la jonction au domaine déjà apprise.
2. **Vérifier la jonction** — `dsregcmd /status` : lire AzureAdJoined, DomainJoined.
3. **Hybride** — le PC joint aux deux : quand et pourquoi.
4. **« Votre organisation a désactivé cet appareil »** — le compte de l'appareil désactivé : où regarder.
5. **Retirer un PC** — le déconnecter proprement avant de le donner à quelqu'un d'autre.
6. 👑 **Trois PC, trois états** — lire `dsregcmd` sur trois PC et réparer celui qui n'est joint à rien.

### Zone 3 — Mettre le PC dans NinjaOne
1. **Installer l'agent** — télécharger l'installateur de la bonne organisation et du bon emplacement.
2. **Le PC apparaît** — le retrouver, vérifier l'organisation, l'emplacement, le rôle.
3. **La bonne policy** — Changer la policy d'un PC rangé au mauvais endroit.
4. **Les champs personnalisés** — date d'achat, utilisateur principal, numéro d'inventaire.
5. **Les alertes du nouveau PC** — lire et régler ce qui remonte (disque, antivirus, redémarrage en attente).
6. 👑 **Le PC rangé chez le mauvais client** — mauvaise organisation, mauvaise policy, champs vides.

### Zone 4 — Déployer un logiciel
1. **Installer à la main, une fois**.
2. **winget** — `winget search`, `winget install`, `winget list` (raccourci) ; le Microsoft Store (clic).
3. **Installation silencieuse** — un MSI avec `/qn`.
4. **Déployer avec NinjaOne** — Logiciels › installer sur un PC, puis sur tout un service.
5. **Désinstaller proprement** — le vieux logiciel qu'on n'a plus le droit d'utiliser.
6. 👑 **Le service Commercial change de logiciel** — installer le nouveau sur 5 PC, retirer l'ancien, vérifier.

### Zone 5 — Les mises à jour Windows
1. **Windows Update sur le PC** — vérifier, installer, historique, redémarrage.
2. **Les correctifs dans NinjaOne** — Correctifs : analyser, lire l'état (en attente, installé, échec).
3. **Approuver ou refuser** — Un groupe test d'abord.
4. **Le correctif en échec** — lire le code d'erreur, relancer après redémarrage.
5. **Redémarrer sans gêner** — fenêtre de maintenance, prévenir l'utilisateur.
6. 👑 **Le parc pas à jour** — 3 PC en retard, un correctif qui casse l'impression : bloquer celui-là, installer les autres.

### Zone 6 — Scripts et automatisation dans NinjaOne
1. **La bibliothèque de scripts** — lire un script avant de le lancer.
2. **Lancer un script sur un PC** — lire la sortie.
3. **Sur tout un groupe** — un script de nettoyage sur tous les PC d'un service.
4. **Le planifier** — chaque lundi à 8 h, dans une policy.
5. **Un script qui remplit un champ** — l'inventaire qui se remplit tout seul.
6. 👑 **Le lundi automatique** — nettoyage planifié, champ « dernier nettoyage » rempli, et un PC où le script échoue.

### Zone 7 — BitLocker et inventaire (nouveaux simulateurs : BitLocker et l'écran de récupération)
1. **Pourquoi chiffrer** — 2. **Activer BitLocker** — Panneau de configuration (clic) ou `manage-bde -on C:` (raccourci).
3. **Où est la clé ?** — dans NinjaOne, dans Entra ou dans l'annuaire, *jamais* sur un post-it.
4. **L'écran bleu BitLocker** — l'utilisateur appelle : vérifier qui il est, lire l'ID de la clé, donner la clé.
5. **L'inventaire** — numéro de série, garantie, date d'achat : trouver les PC à remplacer.
6. 👑 **Le portable perdu** — chiffré ? dernière connexion ? bloquer, prévenir, mettre à jour l'inventaire.

### Zone 8 — Changer le PC d'un utilisateur
1. **Préparer le remplacement** — la liste : données, logiciels, imprimantes, favoris, signature de messagerie.
2. **Les données** — OneDrive synchronisé ? dossiers en dehors à copier.
3. **Le nouveau PC prêt** — mêmes logiciels (NinjaOne), mêmes imprimantes.
4. **Le jour J** — l'utilisateur se connecte, on vérifie ensemble.
5. **L'ancien PC** — effacer proprement, le retirer de NinjaOne, d'Entra et de l'inventaire.
6. 👑 **Le PC de la directrice** — un remplacement complet sans rien perdre.

### Ce qu'il faut ajouter aux simulateurs
- Le premier démarrage de Windows (OOBE) : région, clavier, réseau, compte.
- Le Gestionnaire de périphériques (pilotes manquants, mise à jour du pilote).
- Paramètres › Windows Update (vérifier, historique, redémarrer) et Paramètres › Comptes › Accès Professionnel ou scolaire.
- BitLocker (Panneau de configuration et `manage-bde`), et l'écran de récupération BitLocker.
- Les commandes `winget`, `msiexec /qn`, `dsregcmd /status`, `manage-bde -status`.
- NinjaOne : installateur d'agent par organisation, déploiement de logiciels, approbation des correctifs, planification de scripts, champs personnalisés remplis par script.


## 11. Microsoft 365 — l'île des nuages (✅ construite et testée, v20)
9 zones · 54 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone.
Ce qui est **déjà appris ailleurs** et ne sera pas refait : joindre un PC à Entra, BitLocker et ses clés (Poste Z2 et Z7), OneDrive au changement de PC (Poste Z8), scan vers e-mail sur le copieur (Imprimantes Z7). Ici, on apprend à **gérer les comptes, la messagerie et les espaces de travail** d'une entreprise dans Microsoft 365.
Outils (tout inventé : Entreprise, entreprise.fr, entreprise.onmicrosoft.com) : le **centre d'administration Microsoft 365** (Utilisateurs, Équipes et groupes, Facturation › Licences, Paramètres › Domaines), le **centre d'administration Exchange** (Boîtes aux lettres, Groupes, Ressources, Flux de messagerie › Suivi des messages, Règles), le **portail Entra** déjà fait (on ajoute : méthodes d'authentification, journaux de connexion, accès conditionnel), le **portail Defender** (quarantaine, stratégie anti-spam sortante), **Teams**, **SharePoint**, **Outlook classique** sur le PC (règles, signature, absence, boîtes partagées, agenda), une page **DNS** de registraire inventé, et **PowerShell** (`Connect-ExchangeOnline`, `Get-Mailbox`, `Add-MailboxPermission`, `Set-Mailbox`, `Get-MessageTraceV2`, `Connect-MgGraph`, `Revoke-MgUserSignInSession`).
Les deux chemins : **clic** = Edge › favori ★ Admin Microsoft 365 › les menus · **raccourci** = ⊞ + R › l'adresse directe du bon centre (`admin.exchange.microsoft.com`…) ou PowerShell avec la commande.

### Zone 0 — Les bases
1. **Le tenant** — Tenant, entreprise.onmicrosoft.com, les centres d'administration.
2. **Les licences** — Ranger 8 besoins dans la bonne offre.
3. **Qui fait quoi** — Exchange, Teams, SharePoint, OneDrive, Entra, Intune, Defender : relier chaque besoin à son service.
4. **Les rôles d'admin** — Choisir le plus petit rôle pour 6 tâches.
5. **Le centre d'administration** — trouver un utilisateur, ses licences, la santé du service.
6. 👑 **Premier jour dans le nuage** — 6 demandes : dire où aller (Microsoft 365, Exchange, Entra, Teams, SharePoint, Defender).

### Zone 1 — Utilisateurs et licences
1. **Créer un compte** — prénom, nom, adresse (UPN), emplacement France, mot de passe à changer. 2. **Donner une licence** — sans emplacement, pas de licence ; compter les licences restantes.
3. **La licence par groupe** — ajouter au groupe « Licence Premium » ; 4. **Plus de licence !** — l'erreur de licence : trouver un compte d'ancien salarié qui en garde une, la libérer.
5. **Changer de nom** — mariage : nouveau nom, nouvelle adresse, l'ancienne gardée en **alias**.
6. 👑 **Trois arrivées lundi** — 3 comptes complets (licence par groupe, groupes, service), une licence manquante à trouver.

### Zone 2 — Mots de passe et MFA
1. **Réinitialiser un mot de passe** — par le portail (clic) ou PowerShell ; changement à la première connexion.
2. **Couper l'accès tout de suite** — bloquer ne suffit pas (jusqu'à 24 h) : réinitialiser **et** déconnecter toutes les sessions. 3. **La MFA** — Ce qui compte comme 2e facteur ; enregistrer Authenticator.
4. **Le téléphone perdu** — vérifier l'identité, puis « Exiger un nouvel enregistrement MFA ».
5. **Les journaux de connexion** — lire une connexion refusée : quand, d'où, pourquoi (mot de passe, MFA, pays).
6. 👑 **Personne ne peut se connecter** — un mélange : compte bloqué par erreur, MFA à réenregistrer, mot de passe expiré, lu dans les journaux.

### Zone 3 — Exchange : boîtes et groupes
1. **Les types de boîtes** — utilisateur, partagée, salle, équipement ; 2. **La boîte partagée** — créer contact@, ajouter des membres (Accès total, Envoyer en tant que).
3. **Les trois droits** — Accès total, Envoyer en tant que, Envoyer de la part de : 6 situations à trier.
4. **Les alias** — une adresse en plus (compta@) sur une boîte existante.
5. **Les salles de réunion** — créer une salle, réservation automatique, capacité.
6. 👑 **L'accueil change** — boîte partagée accueil@ pour 3 personnes, une ancienne liste de distribution à remplacer, une salle à créer.

### Zone 4 — Outlook côté utilisateur (nouveau simulateur : Outlook classique sur le PC)
1. **La boîte partagée n'apparaît pas** — attendre ou l'ajouter à la main ; mappage automatique.
2. **Les règles** — ranger les mails d'un fournisseur dans un dossier.
3. **La signature** — créer la signature de l'entreprise (modèle de la Documentation).
4. **L'absence** — réponse automatique avec dates, message interne et externe.
5. **L'agenda partagé** — donner à l'assistant le droit de gérer l'agenda (délégué).
6. 👑 **La nouvelle assistante de direction** — accès à la boîte et à l'agenda de la directrice, signature, règle, en quelques minutes.

### Zone 5 — Le mail n'arrive pas
1. **Suivre un message** — Flux de messagerie › Suivi des messages : Remis, Échec, En quarantaine.
2. **Lire un NDR** — les codes 5.1.1 (adresse fausse), 5.7.1 (refusé), 5.2.2 (boîte pleine) : trouver la cause.
3. **La quarantaine** — un vrai mail client bloqué : le libérer (portail Defender).
4. **Les enregistrements DNS** — MX, SPF, DKIM, DMARC : 5. **Le SPF qui casse** — un nouvel outil d'envoi oublié dans le SPF : corriger l'enregistrement.
6. 👑 **Les mails du nouveau logiciel partent en spam** — suivi, NDR, SPF, DKIM à activer.

### Zone 6 — Teams, SharePoint et OneDrive
1. **Créer une équipe** — propriétaires et membres ; équipe = groupe M365 + site SharePoint.
2. **Un invité** — ajouter un partenaire externe à une équipe.
3. **Les droits d'un site** — SharePoint : lecture, modification, contrôle total.
4. **Partager un fichier** — lien « personnes de l'entreprise » ou « personnes précises » ; 5. **Le fichier écrasé** — restaurer une version précédente, ou la corbeille du site.
6. 👑 **Le projet Horizon** — équipe, invité en lecture seule, dossier confidentiel, un fichier à restaurer.

### Zone 7 — Sécurité de la messagerie
1. **Le mail d'hameçonnage** — repérer les indices, le signaler, le supprimer partout.
2. **Le transfert externe bloqué** — NDR 5.7.520 : pourquoi c'est bloqué, créer l'exception pour une seule boîte.
3. **La règle cachée** — trouver une règle qui transfère tout vers une adresse inconnue.
4. **L'accès conditionnel** — Lire et activer une règle simple (MFA pour tous, bloquer les anciennes méthodes).
5. **Le score de sécurité** — choisir les 3 actions les plus utiles.
6. 👑 **Compte piraté !** — la procédure complète : mot de passe, sessions, MFA, règle de transfert, journaux, prévenir.

### Zone 8 — Le départ d'un salarié
1. **Le jour du départ** — bloquer, mot de passe, sessions : dans l'ordre.
2. **Garder la boîte** — convertir en boîte partagée, donner l'accès au manager. *Ne jamais supprimer le compte qui porte la boîte convertie.*
3. **Son OneDrive** — donner l'accès au manager avant la suppression.
4. **Son téléphone** — Intune : effacer (téléphone de l'entreprise) ou retirer (téléphone perso).
5. **Retirer la licence, supprimer** — et les 30 jours pour restaurer ; restaurer un compte supprimé par erreur.
6. 👑 **Le départ du commercial** — toute la procédure, sans perdre un seul mail client.

### Ce qu'il faut ajouter aux simulateurs
- Le centre d'administration Microsoft 365 : Utilisateurs actifs (fiche à onglets Compte, Licences et applications, Courrier, OneDrive), Utilisateurs supprimés, Équipes et groupes, Licences (et erreurs), Rôles, Santé du service.
- Le centre d'administration Exchange : Boîtes aux lettres (délégation, alias, transfert, convertir), Groupes, Ressources, Suivi des messages, Règles.
- Entra (déjà fait) : méthodes d'authentification, journaux de connexion, accès conditionnel.
- Defender : quarantaine, stratégie anti-spam sortante, signaler un mail.
- Teams (équipes, membres, invités), SharePoint (sites, droits, partage, versions, corbeille).
- Outlook classique : boîtes partagées, règles, signature, réponses automatiques, délégation d'agenda.
- Une page DNS de registraire inventé (MX, TXT/SPF, CNAME DKIM, DMARC).
- PowerShell Exchange Online et Microsoft Graph (les commandes de la liste plus haut).
## 7. Virtualisation — l'île des machines (✅ construite et testée, v22)
9 zones · 54 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone.
Outils (tout inventé : SRV-HV01, SRV-HV02, SRV-DC01, SRV-FIC01…) : le **Gestionnaire de serveur** (Gérer › Ajouter des rôles et des fonctionnalités, Outils › Gestionnaire Hyper-V), le **Gestionnaire Hyper-V** (liste des VM, détail, points de contrôle, assistant Nouvel ordinateur virtuel, Paramètres de la VM, Gestionnaire de commutateur virtuel, Modifier le disque, Importer, Exporter, Réplication, Se connecter) et **PowerShell** (module Hyper-V : `Get-VM`, `New-VM`, `Set-VMMemory`, `New-VMSwitch`, `Connect-VMNetworkAdapter`, `Set-VMNetworkAdapterVlan`, `New-VHD`, `Resize-VHD`, `Checkpoint-VM`, `Restore-VMCheckpoint`, `Export-VM`, `Import-VM`, `Enable-VMReplication`, `Start-VMFailover`, `Set-VMFirmware`…).
Les deux chemins : **clic** = Gestionnaire de serveur › Outils › Gestionnaire Hyper-V · **raccourci** = ⊞ + R › powershell › la commande.

- **Zone 0 — Les bases** : un serveur qui en contient plusieurs (l'immeuble et ses appartements) · type 1 / type 2 · les ressources partagées (la pizza) · une VM ce sont des fichiers · vrai ou faux · 👑 la fiche de l'hôte.
- **Zone 1 — Installer Hyper-V** : les prérequis (BIOS, 64 bits, mémoire) · installer le rôle avec les outils de gestion · lire la fiche d'une VM · démarrer / arrêter / éteindre / enregistrer · le dossier des disques sur D: · 👑 préparer le nouvel hôte.
- **Zone 2 — Créer une VM** : génération 1 ou 2 · l'assistant complet · l'ISO d'installation · partir d'un disque modèle · se connecter et lire l'adresse IP · 👑 le serveur de la compta.
- **Zone 3 — Commutateurs virtuels** : externe / interne / privé · créer le commutateur externe · le bac à sable privé · le VLAN d'une VM · la carte « Non connecté » · 👑 le serveur web dans la DMZ.
- **Zone 4 — Disques virtuels** : dynamique ou fixe · ajouter un disque · agrandir (et étendre le volume dans la VM) · un disque fixe pour la base · la VM génération 1 qu'il faut arrêter · 👑 le serveur de fichiers déborde.
- **Zone 5 — Points de contrôle** : la photo avant la mise à jour · revenir en arrière · production ou standard · la liste (ce n'est pas une sauvegarde) · faire le ménage · 👑 la mise à jour du soir.
- **Zone 6 — Mémoire et processeurs** : mémoire dynamique · l'avertissement mémoire · les processeurs virtuels · le démarrage automatique et son délai · la VM gourmande · 👑 la nouvelle VM ne rentre pas.
- **Zone 7 — Export, import, réplication** : exporter · importer la VM de l'éditeur (copie, nouvel ID) · la copie de test (même ID refusé) · activer la réplication · le basculement planifié · 👑 le plan de secours.
- **Zone 8 — Dépannage** : mémoire insuffisante · disque introuvable · « En pause - critique » (hôte plein) · Linux et le démarrage sécurisé · l'adresse en 169.254 · 👑 le lundi matin après la coupure.

## 8. PowerShell — l'île des commandes (✅ construite et testée, v23)
9 zones · 54 missions (dont 9 boss) · environ 11 à 13 heures. 👑 = boss de la zone.
Outils (tout inventé : SRV-DC01, SRV-FIC01, SRV-APP01, SRV-IMP01, entreprise.local…) : la **console Windows PowerShell** avec un vrai petit moteur PowerShell (`js/sim/psengine.js` : variables, listes, pipeline, foreach, if, -eq/-like/-and…, Where/Select/Sort/Measure/Group, fichiers et CSV, services, processus, journaux, Active Directory, Invoke-Command, Enter-PSSession, scripts .ps1 avec param() et stratégie d'exécution) et **PowerShell ISE** (éditeur, Enregistrer, Exécuter F5).
Les deux chemins : **clic** = ⊞ Démarrer › Windows PowerShell (ou Windows PowerShell ISE) · **raccourci** = ⊞ + R › powershell (ou powershell_ise).

- **Zone 0 — Les bases** : la fenêtre bleue (hostname, Get-Date) · Verbe-Nom · des objets, pas du texte (Format-List *) · les alias (cd, dir, Get-Alias) · le message rouge · 👑 l'état des lieux du serveur.
- **Zone 1 — L'aide** : Get-Help -Examples et le joker * · Get-Command *ADUser* · deviner une commande (Restart-Service) · Get-Member · lire un processus · 👑 la commande inconnue (Unlock-ADAccount).
- **Zone 2 — Le pipeline** : Where-Object (le tamis) · Select-Object · Sort-Object (le podium) · Measure-Object · Group-Object · 👑 les services automatiques arrêtés (alerte NinjaOne).
- **Zone 3 — Variables et boucles** : $variable · une liste (Get-Content, .Count, [0]) · foreach · if · le compteur += · 👑 relancer une liste de services après la coupure.
- **Zone 4 — Fichiers et CSV** : -Recurse -Filter · -Tail · Out-File · Import-Csv -Delimiter ';' · Export-Csv -NoTypeInformation · 👑 le ménage des journaux de plus de 30 jours (afficher avant de supprimer, -WhatIf).
- **Zone 5 — Active Directory** : retrouver un login (-Filter, -Properties) · tout un service · le compte verrouillé (Search-ADAccount) · créer des comptes depuis un CSV · désactiver les inactifs · 👑 le changement de service (Set-ADUser + groupes).
- **Zone 6 — Services, processus, journaux** : Restart-Service · Set-Service -StartupType · Stop-Process · Get-WinEvent (7034) · l'espace disque en Go (colonne calculée) · 👑 le lendemain des mises à jour.
- **Zone 7 — À distance** : Test-NetConnection · les ports (445, 3389, 5985) · Invoke-Command · Enter-PSSession / Exit-PSSession · Enable-PSRemoting · 👑 l'espace disque de tous les serveurs d'un coup.
- **Zone 8 — Les scripts** : la stratégie d'exécution (Restricted → RemoteSigned) · mon premier script dans ISE · param() · l'outil de déverrouillage maison · tester avant la bibliothèque NinjaOne · 👑 le script de l'audit (param, CSV, désactivation).

## 6. Windows Server — l'île des serveurs (✅ construite et testée, v24)
9 zones · 54 missions (dont 9 boss) · environ 12 à 14 heures. 👑 = boss de la zone.
Outils (tout inventé : SRV-DC01, SRV-DC02, SRV-FIC01, entreprise.local, 192.168.x.x, 203.0.113.x) : le **Gestionnaire de serveur** (Serveur local, Gérer › Ajouter des rôles et des fonctionnalités, drapeau 🚩 de promotion, menu Outils), **Windows Update**, les consoles **DHCP**, **DNS**, **Services de fichiers et de stockage**, **FSRM** (quotas, filtres), **Gestion DFS**, **Sites et services AD** (contrôleurs, maîtres d'opérations, réplication), **Observateur d'événements**, et **Windows PowerShell** avec les cmdlets serveur (`js/sim/winsrv.js`, branché sur le moteur `psengine.js` : Install-WindowsFeature, *-DhcpServerv4*, *-DnsServer*, New-SmbShare, *-Fsrm*, New-DfsnFolder, netdom, repadmin, dcdiag, w32tm, vssadmin, PSWindowsUpdate, Get-HotFix).
Les deux chemins : **clic** = Gestionnaire de serveur › Outils › la console (à la souris) · **raccourci** = ⊞ + R › powershell (les cmdlets). Pour dcdiag / w32tm : Démarrer › Windows PowerShell ou ⊞ + R.

- **Zone 0 — Les bases** : la fiche Serveur local · rôle ou fonctionnalité · renommer (WIN-… → SRV-…) et redémarrer · les contrôleurs de domaine · promouvoir un DC supplémentaire (DSRM) · 👑 le serveur livré ce matin.
- **Zone 1 — Rôles et fonctionnalités** : installer le DHCP avec ses outils · la Sauvegarde Windows Server · l'inventaire (Get-WindowsFeature | Where-Object Installed) · les outils oubliés · installer le soir avec redémarrage auto · 👑 le serveur de l'agence.
- **Zone 2 — DHCP** : autoriser dans AD · créer une étendue (003, 006, 015) · exclusions · réservation (MAC trouvée dans les baux) · la mauvaise option 003 · 👑 le nouvel étage sans adresse.
- **Zone 3 — DNS** : enregistrement A · alias CNAME · zone inversée et PTR · redirecteurs · corriger une adresse et vider le cache · 👑 l'intranet a déménagé.
- **Zone 4 — Contrôleurs de domaine** : les 5 maîtres d'opérations (netdom query fsmo) · le bilan de réplication · forcer la réplication · dcdiag · l'heure du domaine (w32tm) · 👑 la réplication cassée par l'horloge.
- **Zone 5 — Serveur de fichiers** : un partage par groupe · quota strict · filtre de fichiers · un dossier DFS · clichés instantanés (pas une sauvegarde) · 👑 le dossier du nouveau service.
- **Zone 6 — Observateur d'événements** : 4740 (qui verrouille ?) · 4625 · 6008 (arrêt brutal) · 7000 (service pas démarré) · 1020 (DHCP presque plein) · 👑 l'enquête du lundi.
- **Zone 7 — Mises à jour** : rechercher (Patch Tuesday) · installer et redémarrer · Get-HotFix · heures d'activité · le redémarrage oublié · 👑 la maintenance du mardi soir.
- **Zone 8 — Dépannage** : l'étendue pleine (169.254) · le doublon DNS « une fois sur deux » · NTDS arrêté · le quota plein · l'horloge qui bloque Kerberos · 👑 le lundi noir.

## 8. Linux — l'île des pingouins (✅ construite et testée, v25)
9 zones · 54 missions (dont 9 boss) · environ 12 à 14 heures. 👑 = boss de la zone.
Outils (tout inventé : srv-lnx01, srv-lnx02, srv-dc01, entreprise.local, 192.168.10.x, 203.0.113.x, deb.debian.example) : le PC du technicien avec **PuTTY** et l'**invite de commandes** (ssh), et deux serveurs **Debian** simulés (fichiers et droits, comptes et groupes, sudo, apt, systemd / journalctl, réseau, nano, scripts bash, cron, clés SSH).
Les deux chemins (pour se connecter) : **clic** = PuTTY (icône du bureau › Host Name › Open › login as) · **raccourci** = ⊞ + R › cmd › ssh admin@srv-lnx01. Ensuite, les commandes Linux sont les mêmes.

- **Zone 0 — Les bases** : se connecter (SSH, empreinte, mot de passe invisible) · pwd, cd, ls · cat /etc/os-release · uptime et uname -r · sudo · 👑 le serveur dont personne ne se souvient.
- **Zone 1 — Fichiers et dossiers** : mkdir -p et touch · cp et mv (copie .bak) · rm et le joker * (pas de corbeille) · find et grep · nano (Ctrl+O, Ctrl+X) · 👑 le grand rangement.
- **Zone 2 — Les droits** : lire rwx (u g o) · chmod en chiffres (r4 w2 x1) · chown -R · rendre un script exécutable · le dossier d'équipe (chgrp, 770) · 👑 le coffre de la direction.
- **Zone 3 — Utilisateurs et groupes** : adduser et passwd · usermod -aG (le piège du -a) · donner sudo · verrouiller au départ (passwd -l) · userdel -r · 👑 les arrivées et les départs.
- **Zone 4 — Les paquets (apt)** : apt update · apt install · apt search / show · update puis upgrade · dpkg -l | grep et apt remove · 👑 préparer le serveur web.
- **Zone 5 — Les services** : systemctl status (active, enabled) · restart · enable --now · systemctl --failed et journalctl -u · le « ; » oublié de nginx (nginx -t) · 👑 le site intranet est tombé.
- **Zone 6 — Le réseau** : ip a · ip route et ping -c · /etc/resolv.conf · ss -tlnp · les clés SSH (ssh-keygen, ssh-copy-id) · 👑 le serveur isolé (passerelle dans /etc/network/interfaces + DNS).
- **Zone 7 — Ressources et scripts** : df -h · du -sh et les vieux .gz · top et kill · un script bash (tar, $(date +%F)) · cron · 👑 le disque plein de la nuit.
- **Zone 8 — Dépannage** : le compte verrouillé · le 403 Forbidden (droits de la page) · le chemin faux dans cron · l'attaque par force brute (grep -c, fail2ban) · le redémarrage après un nouveau noyau · 👑 le portail en panne (deux pannes à la suite).

## 10. Sécurité — l'île des remparts (✅ construite et testée, v26)
9 zones · 54 missions (dont 9 boss) · environ 12 à 14 heures. 👑 = boss de la zone.
Outils (tout inventé : Entreprise, entreprise.local, 192.168.10.x, 203.0.113.x, entreprise.sentinelone.example) : le PC du technicien avec **Sécurité Windows** et le **pare-feu avancé** (wf.msc), **WireGuard**, le **Courrier**, la passerelle **UniFi** (Policy Table, VPN, CyberSecure) et la console **SentinelOne** (alertes, postes, politiques, exclusions, blocklist, journal).
Les deux chemins : **clic** = ⊞ Démarrer › Sécurité Windows / Edge › favori ★ · **raccourci** = ⊞ + R › windowsdefender: / wf.msc / outlook / l'adresse de la console.

- **Zone 0 — Les bases** : la triade CIA · l'état de la protection · lancer une analyse · la quarantaine · la défense en couches · 👑 le PC qui se méfie de tout.
- **Zone 1 — Le pare-feu Windows** : les profils réseau · autoriser le ping (ICMP) · ouvrir un port · la portée (une seule IP) · l'appli de prise en main · 👑 le serveur qu'on ne joint plus.
- **Zone 2 — Le pare-feu UniFi** : lire les règles (l'ordre compte) · isoler les invités · l'exception (imprimante) · le bureau à distance exposé · l'IPS (CyberSecure) · 👑 l'attaque RDP.
- **Zone 3 — Le VPN** : le tunnel · créer le serveur WireGuard · ajouter un client (.conf) · brancher le PC · le départ (révoquer) · 👑 le télétravail du lundi.
- **Zone 4 — SentinelOne : la console** : l'EDR · trouver un poste · Defender passif · l'agent hors ligne · la politique (héritage compte › site › groupe) · 👑 le poste mal rangé.
- **Zone 5 — Traiter une menace** : lire l'alerte (Storyline, moteur) · arrêté à la porte (Quarantine, verdict, Resolved) · isoler puis réparer · la blocklist (scope Account) · le rollback d'un rançongiciel · 👑 le lundi matin.
- **Zone 6 — Faux positifs et exclusions** : le faux coupable (Unquarantine, False positive) · l'exclusion par hash · par éditeur (Certificate) · le logiciel lent (Interoperability) · les exclusions trop larges · 👑 la veille de la paie.
- **Zone 7 — L'hameçonnage** : l'adresse réelle · le lien qui ment · les en-têtes (SPF, Reply-To, arnaque au président) · la pièce jointe .pdf.exe · « il a cliqué ! » · 👑 le tri du matin.
- **Zone 8 — Réagir à un incident** : le plan (identifier, contenir, éradiquer, restaurer, leçons) · combien de postes touchés · couper le serveur du pirate (C2) sur UniFi · le cahier de bord (Activity) · rouvrir proprement · 👑 le vendredi 17 h (rançongiciel sur deux postes).

## 13. Sauvegarde — l'île des coffres (✅ construite et testée, v27)
9 zones · 54 missions (dont 9 boss) · environ 12 à 14 heures. 👑 = boss de la zone.
Outils (tout inventé : Entreprise, entreprise.local, entreprise.fr, SRV-FIC01, SRV-DC01, NAS01) : la console **NinjaOne** avec son module **Sauvegarde** (tableau de bord, plans, historique par appareil, restauration de fichiers, restauration d'image, Microsoft 365) et l'**Explorateur de fichiers** sur le partage \\SRV-FIC01\Commun avec les **Versions précédentes** (clichés instantanés).
Les deux chemins : **clic** = Edge › favori ★ NinjaOne / icône Explorateur de fichiers · **raccourci** = ⊞ + R › https://rmm.entreprise.local / \\SRV-FIC01\Commun.

- **Zone 0 — Les bases** : OneDrive et RAID ne sont pas des sauvegardes · la règle 3-2-1 · complète, incrémentale, différentielle · RPO et RTO · le tableau de bord du matin · 👑 l'audit.
- **Zone 1 — Surveiller les sauvegardes** : le statut d'un PC · lire le message d'erreur · relancer à la main · le PC éteint (Wake on LAN) · l'avertissement (fichier ouvert ignoré) · 👑 le lundi des sauvegardes.
- **Zone 2 — Créer un plan** : le plan de la direction · les exclusions · la fréquence (RPO 1 h) · la conservation · la destination hybride (NAS + cloud) · 👑 le nouveau service.
- **Zone 3 — Sauvegarder un serveur** : l'image · le serveur oublié · la fenêtre de nuit · la place sur le NAS (calcul) · une copie avant l'intervention · 👑 le serveur de la compta.
- **Zone 4 — Restaurer un fichier** : le fichier effacé · la version d'avant l'erreur (garder les deux) · comparer dans un autre dossier · le dossier entier · le PC volé (télécharger) · 👑 la matinée catastrophe.
- **Zone 5 — Les versions précédentes** : les trouver · restaurer la version de 7 h · copier à côté · le fichier effacé (versions du dossier › Ouvrir) · quand les clichés ne suffisent plus (NinjaOne) · 👑 le partage en désordre.
- **Zone 6 — Microsoft 365** : la responsabilité partagée · le mail supprimé · la version OneDrive · le fichier OneDrive effacé · le mail de l'ancien salarié (vers une autre boîte) · 👑 le départ et la panique.
- **Zone 7 — Tester et préparer la reprise** : le test de restauration mensuel · tester l'image dans une VM · l'ordre de reprise (PRA) · le temps de restauration (cloud vs NAS) · le serveur mort (image sur lui-même) · 👑 l'incendie.
- **Zone 8 — Face au rançongiciel** : la copie immuable · le NAS chiffré aussi · la dernière copie saine · restaurer le partage d'avant l'attaque · le PC chiffré · 👑 le lundi noir.

## 14. Supervision — l'île de la tour de contrôle (✅ construite et testée, v28)
9 zones · 54 missions (dont 9 boss) · environ 10 à 12 heures. 👑 = boss de la zone. Dernière île : le brouillard est entièrement levé.
Outils (tout inventé) : **NinjaOne** avec son module **Supervision** (alertes, conditions, équipements réseau SNMP, disponibilité, rapports, notifications et astreinte, onglet Graphiques des appareils) et **UniFi Network** (Alarm Manager, System Log, SNMP, Syslog, latence Internet).
Les deux chemins : **clic** = Edge › favori ★ · **raccourci** = ⊞ + R › https://rmm.entreprise.local / https://192.168.10.1.

- **Zone 0 — Les bases** : savoir avant la panne · mesure, seuil, alerte · la disponibilité (99 %) · agent, ping ou SNMP · deux consoles · 👑 le premier matin.
- **Zone 1 — Traiter une alerte** : prendre en charge · un service arrêté · le disque · de l'alerte au ticket · l'alerte qui revient · 👑 lundi, 8 heures.
- **Zone 2 — Conditions et seuils** : disque · la durée (pics) · réparation automatique · serveur hors ligne · la gravité · 👑 tout est à régler.
- **Zone 3 — Trop d'alertes** : la fatigue d'alerte · mode maintenance · sourdine · seuil en Go · PC éteints le soir · 👑 faire taire le bruit.
- **Zone 4 — Le SNMP** : comprendre · imprimante v2c · lire les capteurs · onduleur v3 · activer côté UniFi · 👑 tout en v3.
- **Zone 5 — Les alarmes UniFi** : Internet coupé · une borne · webhook Teams · latence · la borne tombée · 👑 le réseau sous alarme.
- **Zone 6 — Les journaux** : lire une ligne · filtrer · chercher · syslog · la frise · 👑 qui a coupé quoi ?
- **Zone 7 — Tableau de bord et rapports** : le tour du matin · la tendance · le contrat · programmer un rapport · expliquer sans jargon · 👑 la réunion de fin d'année.
- **Zone 8 — L'astreinte** : le planning · les canaux de nuit · l'escalade · 3 h 12 · le compte rendu · 👑 la nuit du réveillon.

## Les îles 16 à 25 (décidées le 2026-12-24 : « programme-moi toutes les îles qui pourraient me manquer », « le but, c'est de tout avoir »)
Moteur commun : `js/missions/atl-common.js` (une mission = une fiche + une liste d'étapes `K` commande, `ED` fichier, `F` réglage, `B` banc d'essai, `X` exercice). Le joueur automatique `tools/atl-sol.js` lit ces étapes et joue la mission par les deux chemins. Une mission reprise en cours refait sans bruit les étapes déjà validées.
Format : 6 zones × 5 missions (la 5e est le boss 👑), sauf l'IA et le projet final. Publiées une par une.

| Ordre | Île | Contenu | État |
|---|---|---|---|
| 16 | Cloud Azure, l'île du dirigeable | bases, VM, réseau et VPN, stockage et sauvegarde, droits, coûts et surveillance | ✅ v33 |
| 17 | Docker et web, l'île des conteneurs | conteneurs, Compose, Nginx, HTTPS, exploitation | ✅ v34 |
| 18 | Automatisation, l'île des engrenages | Bash, cron et systemd, Git, Ansible, Terraform, API | ✅ v35 |
| 19 | Bases de données, l'île des archives | SQL (moteur réel), droits, sauvegarde, PITR, performances, SQL Server | ✅ v36 |
| 20 | Réseau avancé, l'île des aiguillages | Cisco IOS simulé : VLAN, STP, LACP, routage, OSPF, ACL, NAT, IPv6, 802.1X, HSRP | ✅ v37 |
| 21 | Stockage et haute disponibilité, l'île du barrage | disques et fstab, RAID (mdadm), LVM, NFS, iSCSI, multipath, keepalived, HAProxy, quorum, onduleur, PRA | ✅ v38 |
| 22 | SOC et réponse à incident, l'île des veilleurs | console SIEM avec requêtes KQL (js/sim/kql.js), triage, PKI et TLS, enquête, réaction, RGPD et NIS 2 | ✅ v39 |
| 23 | Parc et ITIL, l'île de l'entrepôt | GLPI (js/sim/glpi.js), garanties et licences, ITIL, documentation, Autopilot et Intune, budget | ✅ v40 |
| 24 | Intelligence artificielle, l'île des assistants | 54 missions : js/sim/assistant.js (discussion, autorisations, outils, journal), MCP, NinjaOne MCP (accès anticipé), sécurité, infogérant, Ollama sur srv-ia01 ; voir la partie 16 | ✅ v41, complétée v45 |
| 25 | Projet final, l'île du chantier | 30 missions : toute l'informatique de la coopérative Verdelune (inventée), du bâtiment vide au premier lundi ; reprend les labos Cisco, Linux et Docker (js/missions/projet-common.js) | ✅ v42 |
| 26 | API, l'île des passerelles | 7 zones, 42 missions : comprendre une API, PowerShell, Wazo, Microsoft Graph, NinjaOne / GLPI / SentinelOne / UniFi, scripts fiables et sûrs, relier les outils. Serveurs simulés : js/sim/apisim.js et js/missions/api-common.js ; aucune connexion réelle | ✅ v44 |

## 16. Intelligence artificielle — l'île des assistants (construite, v41)
*Construite sans les « Comparaisons » ci-dessous : les règles d'explication (partie sur les textes) passent avant ce premier plan.*
*Demandée par l'utilisateur le 2026-12-23 : savoir gérer les IA, surtout quand elles sont raccordées aux outils (MCP), dans une boîte qui gère le parc de plusieurs clients (un MSP, « infogérant »).*
9 zones · 54 missions (dont 9 boss) · environ 10 à 12 heures. 👑 = boss de la zone. `order: 24`.
Une IA raccordée, c'est un nouveau collègue très rapide : on lui explique le travail, on lui donne un badge limité, et on relit ce qu'il fait.
Les deux chemins : **clic** = Démarrer › Edge › favori ★ (assistant IA inventé, NinjaOne, console de l'IA locale) · **raccourci** = ⊞ + R puis l'adresse, et PowerShell pour les tests.
Assistant et serveurs MCP **inventés**, sans vrai logo. NinjaOne propose une connexion MCP en « accès anticipé » (Administration › Apps, vérifié en décembre 2026) : revérifier les écrans avant de construire la zone 4.

### Zone 0 — Les bases
1. **C'est quoi, une IA qui parle ?** — *Comparaison : le clavier du téléphone qui devine le mot suivant, en mille fois plus fort.*
2. **Sa mémoire de travail** — le contexte et les jetons. *Comparaison : un bureau où tiennent seulement quelques feuilles.*
3. **Elle peut se tromper avec assurance** — l'hallucination : repérer une commande inventée parmi 6 réponses.
4. **Discuter ou agir ?** — assistant, agent, script : trier 8 situations.
5. **Où tourne-t-elle ?** — en ligne ou en local. *Comparaison : le restaurant contre ta cuisine.*
6. 👑 **Le nouveau collègue** — 6 demandes : IA, script ou humain ?

### Zone 1 — Bien demander
1. **Contexte, but, format** — transformer « ça marche pas » en bonne demande.
2. **Donner la bonne matière** — le message d'erreur exact, le journal utile, pas les 3 000 lignes.
3. **Demander les étapes et les risques** — avant de lancer quoi que ce soit.
4. **Vérifier une réponse** — la documentation, `Get-Help`, `-WhatIf`, une machine de test.
5. **Des consignes qui restent** — écrire la fiche de poste de l'assistant de l'équipe.
6. 👑 **Le script presque bon** — trouver ce qui cloche dans un script proposé par l'IA, avant qu'il parte sur 40 PC.

### Zone 2 — Ce qu'on a le droit de lui donner
1. **Le feu tricolore des données** — vert, orange, rouge : trier 10 extraits.
2. **Jamais de secret** — mots de passe, clés, codes MFA : que faire si c'est déjà parti (changer, prévenir).
3. **Anonymiser un ticket** — remplacer noms, IP et client, puis remettre les vrais à la fin.
4. **Compte perso ou compte d'entreprise ?** — où vont les données, qui les garde.
5. **La règle de l'entreprise** — lire une charte IA et répondre à 5 collègues.
6. 👑 **Le journal du serveur** — le préparer pour l'IA sans rien laisser fuiter.

### Zone 3 — MCP : la prise universelle
1. **Pourquoi une prise standard ?** — *Comparaison : l'USB-C, un seul câble pour tout.*
2. **L'hôte, le client, le serveur MCP** — *Comparaison : le chef, le serveur en salle, la cuisine.* Relier chaque pièce à son rôle.
3. **Outils, ressources, modèles de demande** — ce qu'un serveur MCP propose à l'IA.
4. **Local ou à distance** — sur le PC ou par HTTPS : ports, pare-feu, qui y accède.
5. **Suivre un appel** — de « quels PC sont hors ligne ? » à la réponse, étape par étape.
6. 👑 **Le schéma en morceaux** — remonter toute la chaîne et trouver le maillon cassé.

### Zone 4 — Raccorder l'IA à NinjaOne
1. **Activer la connexion** — dans l'administration de la console.
2. **Lui créer son badge** — une application API à elle, jamais le compte d'un technicien.
3. **Choisir ce qu'elle voit** — appareils et alertes oui, le reste non.
4. **Brancher l'assistant** — l'adresse du serveur, l'authentification, le premier essai.
5. **401, 403, pas de réponse** — badge refusé, droit manquant ou réseau : `Test-NetConnection`, puis les droits.
6. 👑 **La première question** — « quels PC n'ont pas sauvegardé cette nuit ? » : tout raccorder et vérifier la réponse dans la console.

### Zone 5 — Les droits et le bouton « oui »
1. **Lecture seule d'abord** — *Comparaison : le stagiaire regarde avant de toucher.*
2. **Lire, écrire, casser** — classer 12 outils par danger.
3. **La validation humaine** — lire vraiment ce que l'IA veut faire avant d'accepter.
4. **Le moindre privilège** — retirer les droits de trop d'une connexion existante.
5. **La clé a une date de fin** — la ranger au coffre, la renouveler.
6. 👑 **« Redémarre les serveurs »** — une demande floue : limiter, valider, prouver.

### Zone 6 — La sécurité
1. **L'ordre caché** — un mail ou un ticket qui donne des ordres à l'IA (injection). *Comparaison : le faux mot du directeur.*
2. **Le faux serveur MCP** — éditeur, source, droits demandés : installer ou refuser.
3. **La fuite discrète** — repérer des données qui sortent par un outil normal.
4. **L'IA cachée** — trouver les outils IA branchés sans prévenir.
5. **Qui a fait quoi ?** — lire le journal des appels.
6. 👑 **Couper le courant** — une IA fait n'importe quoi : révoquer la clé, constater, réparer, raconter.

### Zone 7 — L'IA chez un infogérant (MSP)
1. **Un client n'est pas l'autre** — séparer les accès et les données.
2. **Trier les tickets** — l'IA propose la priorité, le technicien décide.
3. **Résumer un incident** — note privée et message au client, relus.
4. **Chercher dans la documentation** — réponse avec sa source, sinon poubelle.
5. **Ce que ça coûte** — jetons, abonnements, plafonds : lire la facture.
6. 👑 **Le client demande** — « votre IA voit-elle mes données ? » : répondre juste, preuves à l'appui.

### Zone 8 — L'IA locale et hybride
1. **Le matériel** — mémoire de la carte graphique et taille du modèle : lequel tient ?
2. **Installer un modèle sur un serveur** — service, port, test.
3. **Qui a le droit de lui parler** — pare-feu, VLAN, compte.
4. **L'hybride** — l'IA locale garde le sensible, anonymise, et envoie seulement le difficile en ligne.
5. **La surveiller** — charge, mémoire, réponses lentes, mises à jour, retour arrière.
6. 👑 **Le projet du patron** — monter l'hybride de A à Z : données, droits, badge, journal, coût.

### Ce qu'il faut ajouter aux simulateurs
- Nouveau : **l'assistant IA** (discussion, liste des outils raccordés, demande d'autorisation avant chaque action, journal des appels).
- NinjaOne : la page de la connexion MCP et les applications API (droits, date de fin, révoquer).
- Nouveau : **la console de l'IA locale** (modèles, mémoire utilisée, règles d'anonymisation et d'envoi en ligne).

## 15. Hack — l'île des pirates (✅ construite et testée, v32 ; validée le 2026-12-23, `order: 15`, la suite de l'île Sécurité)
But : **comprendre l'attaque pour mieux défendre.** 8 zones · 48 missions (5 + 1 boss par zone).

**Le déroulé de chaque mission** : je vois l'attaque → je la rejoue → je la bloque → je vérifie que c'est bouché.
**Règles propres à l'île**
- Tout est simulé dans un « Labo d'audit » inventé : entreprises, adresses (`192.168.x.x`, `203.0.113.x`, `.example`) et résultats fictifs. Aucun code d'attaque réel, aucun vrai outil d'attaque, aucune connexion à une vraie machine.
- Une cible hors de l'autorisation écrite est toujours refusée par le labo.
- La vérification échoue aussi si la correction casse le travail normal de l'entreprise.
- Les deux chemins : **clic** = Edge › favori ★ ou menu Démarrer · **raccourci** = ⊞ + R › adresse directe ou console (`gpmc.msc`, `dsa.msc`…).
- Pas de doublon avec Sécurité (pare-feu, RDP exposé, IPS, VPN, EDR, hameçonnage, incident), Sauvegarde (rançongiciel) et Microsoft 365 (accès conditionnel, règle de transfert, compte piraté).

**Zones** (👑 = boss)
0. **Les règles du jeu** — la loi · l'autorisation écrite · le périmètre et l'hébergeur · le déroulé et les horaires · protéger les preuves · 👑 le faux auditeur
1. **Le repérage** — la page « Équipe » · les métadonnées des documents · les vieux noms publics · l'offre d'emploi trop précise · le mot de passe dans un dépôt public · 👑 vu de l'extérieur
2. **Scanner un réseau** — l'appareil inconnu · Telnet encore ouvert · le serveur de test oublié · le mot de passe d'usine · les caméras voient les serveurs · 👑 l'inventaire complet
3. **Les mots de passe** — empreintes et sel · le dictionnaire · la force brute · un mot de passe, cent comptes · le mot de passe réutilisé · 👑 la base volée
4. **Failles et mises à jour** — lire une CVE · la note CVSS · choisir les priorités · pas encore de correctif · le logiciel en fin de vie · 👑 le mardi des correctifs
5. **Active Directory** — l'annuaire trop bavard · le compte de service · le même admin local partout · la session d'admin oubliée · la question posée à tout le réseau · 👑 du petit compte à l'admin
6. **Wi-Fi et sites web** — le faux point d'accès · la clé Wi-Fi faible · l'injection SQL · le script dans la page · le numéro dans l'adresse · 👑 le portail client
7. **L'audit final** (Menuiserie Delorme, fictive) — cadrer · l'extérieur · le réseau interne · l'annuaire · le rapport · 👑 le contre-audit

**Outils simulés** : `js/sim/hacklab.js` (labo d'audit + consoles de défense décrites par données), ingrédients dans `js/missions/hack-common.js`, joueur automatique `tools/hack-sol.js`.
Le brouillon de la branche `ile-hacking` (vrais outils imités) n'est pas repris.

## Îles dans le brouillard (zones prévues)
5. **Poste de travail & déploiement** (NinjaOne) — Z0 bases (image, pilotes, RMM) · préparer un PC neuf · joindre au domaine ou à Entra · NinjaOne : trouver un poste et ses alertes · déployer un logiciel · mises à jour Windows · prise en main à distance et scripts · BitLocker et inventaire · changer le PC d'un utilisateur (données, profil).
6. ✅ **Windows Server** (construite v24) — Z0 bases (rôles, contrôleur de domaine) · Gestionnaire de serveur et rôles · DHCP (étendue, réservation, options) · DNS (zones, enregistrements) · AD DS (contrôleurs, réplication) · serveur de fichiers (quotas, DFS) · Observateur d'événements · mises à jour et maintenance.
7. ✅ **Virtualisation** (Hyper-V, construite v22) — Z0 bases (hôte, VM, hyperviseur) · créer une VM · commutateurs virtuels · disques et points de contrôle · ressources et performances · export, import, réplication.
8. ✅ **Linux** (construite v25) — Z0 bases · se déplacer (ls, cd, pwd) · fichiers et droits (chmod, chown) · utilisateurs · paquets (apt) · services (systemctl) · journaux (journalctl) · réseau sous Linux · SSH et petits scripts.
9. ✅ **PowerShell** (construite v23) — Z0 bases · premiers pas (Get-Help, Get-Command) · le pipeline et les filtres · variables et boucles · Active Directory · fichiers et CSV · à distance · scripts dans NinjaOne.
10. ✅ **Sécurité** (UniFi, SentinelOne, construite v26) — Z0 bases (menaces, CIA) · pare-feu Windows · pare-feu UniFi · VPN · SentinelOne (menace détectée, isoler un poste) · MFA et mots de passe · hameçonnage · mises à jour et failles · réagir à un incident.
11. **Microsoft 365** — Z0 bases (tenant, licences, Entra) · utilisateurs et licences · mots de passe et MFA · Exchange (boîte partagée, alias, redirection) · Teams · SharePoint et OneDrive · groupes et accès conditionnel · Intune (bases) · sécurité de la messagerie.
12. **Support utilisateur** — Z0 bases (ticket, priorité, SLA) · bien prendre un ticket · poser les bonnes questions · prioriser · aide à distance (NinjaOne) · escalader · documenter · clôturer et expliquer.
13. ✅ **Sauvegarde** (NinjaOne, construite v27) — Z0 bases (règle 3-2-1) · complète, incrémentale, différentielle · sauvegarder un serveur · restaurer un fichier · sauvegarde Microsoft 365 · tester une restauration · plan de reprise · se protéger des rançongiciels.
14. ✅ **Supervision** (NinjaOne, UniFi, construite v28) — Z0 bases (alerte, seuil, disponibilité) · alertes NinjaOne · alertes UniFi · SNMP · journaux · seuils et faux positifs · tableau de bord · rapport et astreinte.

---

## Comment c'est construit
- `js/engine.js` : le moteur commun (ticket, schéma, objectifs, indices, questions, bilan, mode flemme).
- `js/missions/<île>-<zone>-<nom>.js` : une mission = des données + un simulateur. À ajouter dans `js/missions/index.js`.
- `js/sim/shell.js` : le vrai bureau Windows (menu Démarrer, recherche, Exécuter ⊞+R avec un petit clavier, menu ⊞+X, Panneau de configuration). Toutes les fenêtres sont fermées au départ. Évènement `app-open { id, via }` pour savoir par quel chemin le joueur est passé.
- Gestionnaire de serveur (shell `server: true`, `start: 'srvmgr'`) : menu « Outils » qui ouvre les vraies consoles. aduc / gpmc / fileServer / winPC acceptent l'option `desk: {}` pour partir du bureau.
- `js/sim/browser.js` : Edge (onglet, barre d'adresse, favoris) pour ouvrir les consoles web ; ⊞+R accepte une adresse web (`runAny`).
- `js/missions/common.js` : `PATHS` (chemins cmd, ncpa.cpl), `openObj()` (objectif « ouvre X par le chemin du jour »), `deskCoach()` (conseils communs du bureau).
- Moteur : `compare(v)` (les notions de la mission, voir « Règles d'explication »), `paths(v)` (les deux chemins ; celui du jour = `v.route`), `text` d'objectif peut être une fonction.
- `js/sim/` : les simulateurs réutilisables (invite de commandes, fenêtres Windows, UniFi, console Active Directory `aduc.js`, etc.).
- Réseau : `missions/reseau-z0…z8-*.js` (une zone par fichier, `RESEAU_Zn`). Ingrédients communs : `buildPC()` et `baseVariant()` dans `reseau-z2-mac.js`, `ufNet()` dans `reseau-z5-dhcp-dns.js`, `ufSw()` dans `reseau-z7-vlan-poe.js`, `site()` (bornes + Wi-Fi) dans `reseau-z8-wifi.js`. Le PC simulé est `sim/netpc.js` (`world.wifi`, `world.routes`, `world.conns`, `world.hostsFile`, `world.dhcp.full`, `world.wanReach`, hôtes avec `via` pour un autre site).
- `js/sim/printing.js` : panneau de l'imprimante, sa page web (EWS), serveur d'impression et « Périphériques et imprimantes ». `printVariant` / `printModel` (dans `missions/imprimantes-serveur.js`).
- `js/sim/phone.js` : serveur téléphonique (`makePbx`), téléphone Yealink, sa page web, portail Wazo et un portable. Ingrédients communs dans `missions/telephonie-common.js`. Schéma `callSchema`.
- CSS : l'attribut `hidden` cache toujours (règle globale en haut de `style.css`).
- `js/schema.js` : les dessins des vrais appareils.
- `js/data.js` : les îles, leurs zones, les îles dans le brouillard (`MIST`), les mots du carnet.
- `js/map3d.js` : la carte 3D (caméra réglée pour voir les 15 îles, en paysage et en portrait).
- Mise en ligne : `powershell -File tools/release.ps1` (liste les fichiers dans `sw.js` et change la version), puis `git commit` + `git push`.
- Test local : serveur `archipel-asr` dans `.claude/launch.json` (port 8081). Le service worker est coupé sur localhost sauf avec `?sw`.

## Avancement
Légende : ✅ fait et testé · 🚧 en cours · ⬜ à faire

- ✅ Carte : 4 îles ouvertes + 10 îles dans le brouillard.
- ✅ Plan de l'île Réseau validé (« Oui, construis »).
- ✅ Moteur : zones à plusieurs missions, boss, exercices (trier, ranger, binaire, questions, choix), progression.
- ✅ Île Réseau agrandie : 9 zones, 56 missions (dont 5 déjà faites), toutes testées (cache archipel-v9). Ensuite : Windows & GPO.
- ✅ Île Windows & GPO agrandie : 9 zones, 54 missions, toutes testées sur les deux chemins (cache archipel-v10).
- ✅ Île Téléphonie agrandie : 9 zones, 53 missions, toutes testées sur les deux chemins (cache archipel-v11).
- ✅ Île Support (l’île du phare) : 9 zones, 55 missions, un boss par zone, toutes testées sur les deux chemins + téléphone (cache archipel-v16).
- ✅ Île Imprimantes (l’île de l’atelier) : 9 zones (0 à 8), 53 missions, un boss par zone, toutes testées sur les deux chemins + téléphone (cache archipel-v17).
- ✅ Île Hack (l’île des pirates) : 8 zones (0 à 7), 48 missions, un boss par zone, toutes testées sur les deux chemins + téléphone (cache archipel-v32).
- ⬜ Prochaine étape : choisir la prochaine île (5 à 14) et montrer son plan.
- ⬜ Îles 5 à 14.

### Missions déjà faites (19), avec les règles bureau + 2 chemins + comprendre + trouver
- Réseau : IP fixe de l'accueil · Plus rien ne marche ! · PC sans internet · Intranet introuvable · Réseau à part pour les téléphones.
- Windows & GPO : Nouvelle arrivée · Compte verrouillé · Nouveau service (OU et groupes) · Lecteur réseau par GPO · Dossier du service (partage + NTFS).
- Imprimantes : Adresse fixe de l'imprimante · L'imprimante sur le serveur · L'imprimante pour tout le service (GPO) · Rien ne sort ! (`?cause=job|spooler`).
- Téléphonie : Le téléphone ne marche plus (`?cause=cable|trunk`) · Un poste pour le nouvel arrivant · Configurer le téléphone à la main · Un seul numéro pour l'accueil.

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
- 2026-12-09 : l'utilisateur trouve l'appli trop courte et demande une vraie formation (10 à 20 h par île, zone 0 « Les bases », 6 à 8 zones, 4 à 6 missions + un boss par zone, 10 nouvelles îles dont Supervision). Nouveau plan écrit ; 10 îles ajoutées en brouillard sur la carte. Plan de l'île Réseau présenté, en attente de validation.
- 2026-12-09 : île Réseau entièrement construite : 9 zones, 56 missions, un boss par zone. Nouveaux simulateurs : baie de brassage et testeur de câble (`hardware.js`), exercices (`exercises.js`), annuaire des fabricants MAC (`oui.js`), ARP, conflit d'IP, cache DNS, fichier hosts + Bloc-notes, PowerShell (Test-NetConnection, Resolve-DnsName…), netstat, route print, tracert multi-sites, Wi-Fi Windows + netsh wlan (`wifi.js`), UniFi (fiches clients et IP fixe, DHCP, Internet/WAN, redirection de port, routes statiques, PoE et budget, ports trunk, réseau isolé, Wi-Fi, canaux des bornes). Mise en ligne (cache archipel-v9). En attente du test de l'utilisateur sur Android.
- 2026-12-09 : plan détaillé de l'île Windows & GPO écrit (9 zones, 57 missions), présenté à l'utilisateur, en attente de validation.
- 2026-12-10 : île Windows & GPO entièrement construite : 9 zones, 54 missions, un boss par zone, testées sur les deux chemins. Nouveaux outils simulés : stratégie de mots de passe et observateur d'événements (4740), étendues de groupes et AGDLP, délégation de contrôle, héritage et filtrage des GPO (bloquer, appliqué, gpresult), profils (sysdm.cpl, profil temporaire), dossier de base, redirection de dossiers, sécurité avancée NTFS (héritage, propriétaire, accès effectif), Services de fichiers (ABE), PowerShell SMB et icacls. Mise en ligne (cache archipel-v10).
- 2026-12-10 : demande de l'utilisateur : Téléphonie en priorité (Wazo, trunks, Yealink, 3CX), puis reprise de l'ordre prévu.
- 2026-12-10 : plan détaillé de l'île Téléphonie écrit (9 zones, 54 missions : Wazo, trunks SIP, Yealink, 3CX), présenté à l'utilisateur, en attente de validation.
- 2026-12-10 : île Téléphonie entièrement construite : 9 zones, 53 missions (34 nouvelles), un boss par zone, testées sur les deux chemins. Nouveautés dans les simulateurs : stratégie de sonnerie visible dans le déroulé d'un appel, fichiers son à téléverser par mission, page « Routeur » (SIP ALG), console 3CX branchée (postes, téléphones, trunk, règles, QR code). L'écho est traité dans le boss de la zone 7 au lieu d'une mission à part. Les 4 anciennes missions gardent leur identifiant (progression conservée). Correction : « de Antoine » → « d’Antoine » partout dans l'île. Version 11.
- 2026-12-10 : bouton « ⚙️ Réglages » sur l'accueil, avec « Remettre ma progression à zéro » (demande de confirmation). Version 12.
- 2026-12-10 : corrections avant Imprimantes — carte recentrée en portrait (noms lisibles), consigne repliable sur téléphone, Yealink T54W fidèle (combiné, touches de ligne, touches de fonction, Messages/Bis/Casque/Transfert/Attente/Muet, volume, haut-parleur), tickets relus : plus de valeur à trouver donnée (numéros, serveur, firmware, routeur VPN, DNS). Version 13.
- 2026-12-10 : simulateurs Téléphonie rendus fidèles aux vrais portails (d'après les guides de l'utilisateur, sans aucune donnée réelle). Wazo : vrai menu en sections (Gestion utilisateurs, Rapports, Gestion des appels, Services, Sons & Musiques), boutons CRÉER / EXPORTER / ENREGISTRER, création d'utilisateur en 5 étapes, sièges (« Plus de sièges restants… »), pages Lignes, Messagerie vocales, Numéros de téléphone, Périphériques (Configuré / Autoprov / Pas configuré / Corrompu), Interconnexions. 3CX V20 : barre noire, menu Admin complet, fiche utilisateur à 9 onglets, Voix & Chat avec onglet Numéros SDA (« Assigné à »), Traitement des appels, Règles sortantes à routes, téléphone lié par MAC tapée. Page web Yealink en anglais (Status, Account, Network, DSSKey, Settings…) avec traductions. Consignes et indices des 53 missions mis à jour. Version 14.
- 2026-12-20 : UniFi fidèle à Network 10 (d'après le guide de l'utilisateur, sans donnée réelle) : menu de gauche dans le vrai ordre avec Alarm Manager, rubriques Settings (WiFi, Networks, Internet, VPN, CyberSecure, Policy Table, Routing, Control Plane), « New Virtual Network » avec Router UniFi / Third-party, onglet IP Leases, redirection de port dans Policy Table › Create New Policy › Port Forwarding (WAN Interface, From Any/Limited, Syslog, règle « Allow Port Forward » automatique), Port Manager (Name, State, Native VLAN, Tagged VLAN Management Allow All / Block All / Custom, Voice VLAN, PoE+ (Auto), Run Cable Test, Power Cycle), états des appareils (Online, Offline, Pending Adoption + Adopt, Managed by Other), Local DNS Record, Wi-Fi (Broadcasting APs, isolation, BSS Transition, Fast Roaming). Consignes des missions mises à jour. Nouvelle console NinjaOne (js/sim/ninja.js) prête pour l'île Support : tableau de bord, appareils, fiche (8 onglets, Outils, scripts, redémarrage, correctifs, hors ligne / Wake on LAN), organisations, tickets (note privée, priorités, statuts), stratégies. Version 15.
- 2026-12-20 : île Support entièrement construite : 9 zones, 55 missions, 9 boss (bases du ticket, bien prendre un ticket, poser les bonnes questions, prioriser, aider à distance avec NinjaOne, dépanner sur Windows, escalader, documenter, clôturer et expliquer). Nouveaux simulateurs : l'appel téléphonique (call.js), Gestionnaire des tâches, Services, Stockage et Nettoyage de disque (wintools.js). NinjaOne : Documentation (recherche, checklists), champs personnalisés modifiables, statut « En attente prestataire », M'attribuer, tableau « Sans changement depuis 3 jours ». Correction : le mot « null » ne s'affiche plus dans le clavier à l'écran. Tout inventé, aucune donnée réelle. Version 16.
- 2026-12-21 : île Imprimantes entièrement construite : 9 zones (bases, imprimante sur le réseau, pilotes, installer sur un PC, serveur d'impression, déploiement par GPO avec ciblage, copieurs multifonctions, scanner SMB/SMTP, dépannage), 53 missions, 9 boss. Nouveaux simulateurs : page web Kyocera/HP (Command Center), écran tactile du copieur, propriétés complètes de l'imprimante partagée (partage, ports, pool, horaires, priorité, sécurité), migration de serveur, onglet Commun des préférences GPO. Mise en ligne (cache archipel-v17).
- 2026-12-21 : mission 3CX : les vrais opérateurs (et leurs domaines) remplacés par des opérateurs inventés (TéléNuage, LigneVerte Pro). Mise en ligne (cache archipel-v18).
- 2026-12-22 : île Poste de travail entièrement construite : 9 zones (bases, préparer un PC neuf, Entra, agent NinjaOne, déployer un logiciel, mises à jour, scripts, BitLocker et inventaire, changer le PC d'un utilisateur), 54 missions, 9 boss, testées sur les deux chemins. Nouveaux simulateurs : Paramètres Windows 11 (renommer, Windows Update et historique, comptes, accès professionnel, applications), Gestionnaire de périphériques et pilotes, premier démarrage (OOBE), BitLocker (Panneau de configuration, manage-bde, écran de récupération), Explorateur avec assistant MSI, Microsoft Store, winget, msiexec, dsregcmd, portail Entra (appareils, clés BitLocker). NinjaOne : sélection multiple et actions groupées (scripts, installer / désinstaller une application), ajouter un appareil (installateur de l'agent), déplacer un appareil, policies (automatisations planifiées, correctifs par catégorie et par KB, fenêtre de maintenance), colonne garantie. Tout inventé, aucune donnée réelle. Mise en ligne (cache archipel-v19).
- 2026-12-22 : île Microsoft 365 entièrement construite : 9 zones, 54 missions, 9 boss (bases du tenant, comptes et licences, mots de passe et MFA, Exchange, Outlook, le mail qui n'arrive pas avec SPF/DKIM, Teams/SharePoint/OneDrive, sécurité, départ d'un salarié). Nouveaux simulateurs inventés : centre Exchange, Outlook, Defender, zone DNS « DomaineFacile », centre Teams, SharePoint, mini Intune, PowerShell Exchange/Teams/Graph. Chemin clic = portails ; chemin raccourci = adresse directe ou PowerShell. Testé sur les deux chemins + téléphone. Mise en ligne (cache archipel-v20).
- 2026-12-22 : île Virtualisation entièrement construite : 9 zones, 54 missions, 9 boss (bases, installer Hyper-V, créer une VM, commutateurs virtuels et VLAN, disques, points de contrôle, mémoire et processeurs, export/import/réplication, dépannage). Nouveaux simulateurs inventés : assistant Ajout de rôles et de fonctionnalités (+ Get/Install-WindowsFeature), Gestionnaire Hyper-V complet et module PowerShell Hyper-V. Chemin clic = Gestionnaire Hyper-V ; chemin raccourci = PowerShell. Testé sur les deux chemins et sur téléphone. Mise en ligne (cache archipel-v22).
- 2026-12-22 : île PowerShell (l’île des commandes) construite : 9 zones, 54 missions, un boss par zone, testées sur les deux chemins (console + PowerShell ISE, petit moteur PowerShell `js/sim/psengine.js`). Mise en ligne (cache archipel-v23). Suite : Windows Server, Linux, Sécurité, Sauvegarde, Supervision.
- 2026-12-22 : île Windows Server (l’île des serveurs) construite : 9 zones, 54 missions, 9 boss, testées sur les deux chemins (consoles du Gestionnaire de serveur + PowerShell avec les cmdlets serveur de `js/sim/winsrv.js`). Mise en ligne (cache archipel-v24).
- 2026-12-22 : île Linux (l’île des pingouins) construite : 9 zones, 54 missions, 9 boss, testées sur les deux chemins (PuTTY ou ssh depuis l’invite de commandes, puis un vrai terminal Debian simulé : fichiers, droits, comptes, apt, systemctl, réseau, scripts, cron). Cache archipel-v25.
- 2026-12-22 : île Sécurité (l’île des remparts) construite : 9 zones, 54 missions, 9 boss, testées sur les deux chemins (Sécurité Windows, pare-feu avancé, UniFi Policy Table / VPN / CyberSecure, WireGuard, Courrier, console SentinelOne). Cache archipel-v26.
- 2026-12-22 : île Sauvegarde (l’île des coffres) construite : 9 zones, 54 missions, 9 boss, testées sur les deux chemins (NinjaOne : module Sauvegarde avec tableau de bord, plans, restauration de fichiers et d’images, Microsoft 365 ; Explorateur et Versions précédentes). Cache archipel-v27.
- 2026-12-23 : île Supervision (l’île de la tour de contrôle) construite : 9 zones, 54 missions, 9 boss, testées sur les deux chemins (NinjaOne : module Supervision ; UniFi : alarmes, journal, SNMP, Syslog). Toutes les îles prévues sont construites. Cache archipel-v28.
- 2026-12-23 : carte du téléphone debout refaite (deux colonnes en zigzag, défilement au doigt, étiquettes sans chevauchement) et 9 nouveaux décors 3D. Testée en 360 × 640, 412 × 780 et 412 × 915. Cache archipel-v30.
- 2026-12-23 : textes « 💡 Pour comprendre » des 14 îles réécrits avec le vocabulaire du métier (759 missions, 2 à 4 phrases chacune) + 34 définitions du carnet, schémas et indices. Aucun identifiant changé. Corrigés au passage : « VLAN undefined » sur des schémas de téléphonie, dossier qui disparaissait dans deux missions de Sauvegarde. Cache archipel-v31.
- 2026-12-23 : île Hack (l’île des pirates) construite : 8 zones, 48 missions, 8 boss, 58 mots dans le carnet, décor 3D (bateau pirate). Chaque mission : voir l’attaque, la rejouer, la bloquer, vérifier. Testée sur les deux chemins, avec cible interdite, correction incomplète et service cassé. Aucune ancienne mission changée. Cache archipel-v32.

## Sauvegardes : ce qui a été corrigé (v43)
- Défaut trouvé : avec l'appli ouverte deux fois (icône + navigateur), la plus ancienne fenêtre réécrivait sa vieille progression par-dessus la nouvelle.
- `js/filet.js` (sans toucher `js/store.js` ni la clé « archipel-asr-v1 ») : réunit les progressions des fenêtres ouvertes, et garde une copie de secours dans IndexedDB, rendue toute seule si la mémoire principale a été vidée. « Remettre à zéro » efface aussi la copie.
- Limite : désinstaller en effaçant les données, ou changer de téléphone, demande toujours le fichier (Réglages › Enregistrer).

## v44
- Île API (42 missions). PowerShell simulé : boucles while / do, try / catch, throw, Invoke-RestMethod, ConvertTo-Json ; corrigé : `Where-Object x -eq $true` ne rendait rien.
- Carte sur ordinateur (paysage) : elle avance à la molette, ou en glissant de haut en bas ; les îles du fond étaient coupées.

## v45
- Île IA : 5 zones de plus (30 missions, 84 au total) : Tous les jours, Copilot et Microsoft 365, L'agent dans le terminal, Créer ses outils (compétence, serveur MCP, API, recherche, agent planifié), Qualité et règles. Fichiers ia-d.js et ia-e.js ; agent, commande mcp et API de modèle simulés dans ia-common.js.
- Repères de loi (AI Act) relevés en décembre 2026 : à revérifier si l'île est relue plus tard.
- Reprise d'une mission : un fichier créé par le joueur est maintenant recréé.

## v46 : synchro téléphone et PC
- `js/synchro.js` (sans toucher `js/store.js`) : la progression est aussi gardée dans un gist secret `archipel-asr-synchro.json` du compte GitHub du joueur. Réglages › Téléphone et PC, une clé « gist » par appareil, refusée si elle ouvre autre chose.
- À chaque tour : lire, réunir (`filet.reunir`, rien n'est enlevé), renvoyer seulement s'il y a du neuf. Au départ, au retour sur l'appli, après une mission, au retour du réseau.
- « Remettre à zéro » déconnecte l'appareil : la copie en ligne et l'autre appareil ne changent pas.
- La clé est gardée sous « archipel-asr-synchro », jamais dans la progression ni dans le fichier de sauvegarde.
- Toute nouvelle donnée de progression : l'ajouter aussi dans `paquet`, `ouvrir` (synchro.js) et `reunir` (filet.js).

## v47 : graphismes et Kira
- Demande : même style en plus beau, animations légères, carte moins vide, étiquettes plus discrètes, progression visible, Kira sur une île à elle.
- `js/map3d.js` : ombres portées (calculées une fois par disposition), plages, falaises, palmiers, fleurs, écume, nuages, mouettes, fumée, voilier avec Kira. Drapeau bleu = île commencée, doré = île finie. 30 images par seconde au repos ; la finesse baisse seule sur un appareil lent ; animations coupées si le téléphone le demande.
- **Île « Chez Kira »** (`id: 'kira'`, sans zone ni mission, donc `I.zones` peut manquer) : bilan, conseil du jour, îles en cours. Kira salue à l'arrivée et fait la fête après une mission.
- `js/kira.js` : images et phrases. Kira est un personnage inventé par le propriétaire (confirmé) : on utilise ses vraies images de l'appli d'anglais, `img/kira.webp` et `img/kira-coach.webp`, sans la redessiner. Jamais de reproche.
- Menus : fiche d'île colorée, carnet avec recherche, barre du bas unique quand l'écran est couché. Missions : ticket, bilan avec confettis et avancement de l'île.
- Faux logiciels : fond d'écran, ombres de fenêtres, PuTTY en boutons classiques, tableaux sans mots coupés. Aucun logo copié.

## v48 : remettre le simulateur au début
- Demande : après une mauvaise manipulation, pouvoir revenir au départ sans quitter la mission.
- Bouton 🔄 à côté de 💡 et 🗺️ dans toutes les missions (`demanderRemise` et `relancer` dans `js/engine.js`). « Remettre le simulateur au début » garde les étapes validées et les mêmes noms et adresses (même graine) ; « Refaire toute la mission » efface seulement les étapes en cours de cette mission.
- Après une relance, l'ancien simulateur est ignoré (`relancee`) : ses minuteries ne peuvent plus valider d'étape. `js/store.js` n'a pas changé.

## Chantier réalisme : toutes les îles (demandé le 2026-12-30)
- Demande : des interfaces complètes, le plus proches possible des vrais logiciels : tous les boutons et réglages, au bon endroit, même ceux qui ne servent pas à la mission. Un collègue ne retrouvait pas ses repères.
- La consigne de la mission reste simple ; c'est l'écran qui ne l'est plus. Se perdre est permis : le bouton 🔄 remet au début.
- **Sauvegardes intouchables** : ne modifier ni `js/store.js`, ni les clés de progression, ni les identifiants des missions. Rien n'est remis à zéro sans que le joueur le décide lui-même.
- Un réglage hors mission s'ouvre et s'enregistre ; s'il n'a pas d'effet simulé, l'écran le dit honnêtement. Une erreur possible doit donner un message clair et pouvoir se défaire.
- Modèles à suivre : les guides de l'utilisateur (Wazo, 3CX, NinjaOne, UniFi) et les docs officielles. Aucune donnée réelle dans l'appli.
- ✅ UniFi, ports du switch (v49) : Port Manager complet (Advanced Options avec Voice VLAN et LLDP-MED, d'après la doc « UniFi Switch Settings »), réglages du switch, Topology, Insights. Aides en français seulement avec « Traduire et expliquer ». Conseils précis dans la mission du VLAN voix.
- ✅ UniFi, le reste (v60) · ✅ Wazo et Yealink · ✅ 3CX (v55) · ✅ NinjaOne (v58) · ⬜ Microsoft 365 · ⬜ SentinelOne · ⬜ Windows, Windows Server, Hyper-V · ✅ imprimantes (v59) · ⬜ les autres îles.

## Kira bouge (v51)
- `js/kira3d.js` : corps articulé et comportements (marche, saut du bateau, regard, étirement, salut, joie). Sans WebGL : se teste avec un temps simulé.
- Elle se promène là où le bateau est amarré (`promenade()` dans `js/map3d.js`) : devant sa cabane, sur le ponton du Port, ailleurs sur la plage en évitant rochers et palmiers. Elle remonte à bord quand on repart.
- Son portrait respire et cligne des yeux (`kiraImg`, css `.vit` et `.paupiere`). Tout s'arrête si le téléphone demande moins d'animations.

## v52 : plus de Kira (demandé le 2026-12-31)
- L'utilisateur la trouve inutile dans cette appli : personnage, île, images et animations 3D enlevés. **Ne pas la remettre** (elle reste dans l'appli d'anglais).
- Son bilan est gardé : bouton « 📊 Bilan » à l'accueil (`showBilan` dans `js/app.js`). Les textes d'introduction des missions restent, sans personnage (`conseil` dans `js/engine.js`).
- Aucune donnée de progression changée.

## v53 et v54 : schémas, carte, recherche (2026-12-31)
- Point de retour : branche `sauvegarde-v52`. Contrôle à lancer avant chaque mise en ligne : `node tools/sauvegardes/verifier.mjs .` (une ERREUR = on ne publie pas).
- `js/schema.js` : nouveaux dessins (dégradés, voyants, points sur les câbles). `ajusterTextes` réduit un texte trop long ; il est appelé par `schemaCard` dans `js/engine.js`. Le dessin montre le symptôme, jamais la cause avant que le joueur l'ait trouvée.
- Carte couchée : positions calculées par `rangerCouchee` (rangées décalées, ordre conseillé), et `cadrer` recule la caméra pour que toutes les îles et leurs noms tiennent. Molette = se rapprocher, puis glisser. `x` et `z` dans `js/data.js` ne servent plus qu'en secours.
- « 🔍 Trouver une mission » : cherche dans les titres, le carnet, les zones et les textes ; montre les 12 dernières missions ouvertes (`showRecherche` dans `js/app.js`).

## v55 : téléphonie du quotidien (2026-12-31)
- Console 3CX refaite (`js/sim/threecx.js`) : bleu et noir, SBC, bases DECT, files d'attente, répondeurs, jours fériés par département, renvois par statut, liste noire d'IP, journal des appels, sauvegarde. Le moteur suit l'appel étape par étape et repère les boucles.
- Zone « Le quotidien » (île Téléphonie, zone 9) : fermé vendredi, l'autre bureau répond, standard externalisé, casque, télétravail, Yealink ancien (certificat), site coupé (SBC), DECT perdu, boss « L'appel tourne en rond ».
- Fabrique `js/missions/panne.js` : une panne = un appel, un lieu à inspecter (`js/sim/atelier.js`), au moins 3 causes tirées au hasard, un test avec la personne, la cause notée. Scènes dessinées : `js/scenes.js`. `?cause=xxx` dans l'adresse force une cause (tests).
- Page web Yealink : onglets Security, Features et Directory ouverts.

## v56 : mode Expert (2026-12-31)
- `js/expert.js` : une case sur le ticket. Pas de schéma, étapes cachées ; 💡 montre d’abord l’étape, puis les indices ; le bilan compte les aides. Clé à part `archipel-expert`, jamais mélangée aux sauvegardes.

## v57 : pannes du quotidien, île Logiciels métier, Journée de support (2026-12-31)
- Zones « Le quotidien » : Imprimantes (6), Poste de travail (5), Microsoft 365 (4) ; « Le télétravail » sur Poste de travail (5, VPN inventé « TunnelPro »).
- Nouvelle île « Logiciels métier » (6 missions) avec un logiciel inventé, « Papyrelle ». Aucun vrai nom de logiciel client.
- `js/journee.js` : cinq tickets à classer par urgence puis à traiter (`POOL` = urgence et raison). Même graine que la mission : mêmes noms dans la liste et dans la mission.
- En Expert, la personne décrit mal son problème au téléphone : une question en plus lui fait préciser.
- Sur PC, la fiche d'une île s'ouvre sur le côté : la carte reste entière.

## v58 : NinjaOne et Wazo plus proches des vrais (2026-12-31)
- NinjaOne (`js/sim/ninja.js`) : bleu nuit, icônes au trait, menu pliable, tableau de bord, bande de couleur par état, courbes CPU et mémoire, ticket en deux colonnes. Mêmes évènements qu'avant.
- Wazo (`js/sim/phone.js`) : tous les menus du site (Modèles de touches, Résumé, Numéros bloqués, Interceptions, Conférences, Centre d'appel, Plan de numérotation, Paramètres…). Les nouveaux se visitent, sans action.
- Corrigé : « Retrouver le login » (PowerShell) plantait une fois sur sept.
- Reste : écrans du copieur et du pilote d'impression (pas de capture pour l'instant), actions dans les nouveaux menus Wazo, reste d'UniFi (voir « Chantier réalisme »).
- Plus tard : Sewan, TinyMDM, UISP, Entra Connect, Wireshark, Veeam, pfSense et Stormshield, VMware et Proxmox, anglais technique, examen blanc.

## v59 : les imprimantes comme au travail (2026-12-31)
- `js/sim/copieurs.js` : pilote Sharp (« Gestion travaux ») et dossiers du copieur ; imprimante USB à deux bacs (Partage, Ports, Avancé) ; serveur (DHCP, invite de commandes, assistant avec « Disque fourni… », déploiement GPO) ; page web Brother (profils de scan, codes d'erreur) et écran tactile.
- Zone « Comme au travail » (île Imprimantes, 7 missions). Règle d'équipe reprise : les deux cases de la GPO.
- Faits à partir de procédures de travail : aucun nom, adresse, MAC ni partage réel dans le dépôt.

## v60 : UniFi complet (2026-12-31)
- `js/sim/unifiplus.js` : page Ports, tableau de bord (passerelle, Internet 24 h, test de débit, WiFi Doctor), recherche et filtre VLAN, Settings › Overview, plan de canaux, ports de la passerelle, zones et matrice du pare-feu, Updates, sauvegardes. Pages à visiter, sans effet sur la mission.
- Le français est affiché d'office à côté de l'anglais.

## v61 : « Ce que voit l'entreprise », titres et carte (2026-12-31)
- Zone 6 de l'île SOC, `js/missions/soc-c.js`, 6 missions : ce que les outils montrent, prise en main, accès à une boîte mail, collègue absent, logiciel espion, boss. Règles d'après la CNIL.
- `panne()` accepte `textes` (question finale, consignes, `net` = la personne reste claire en Expert).
- Titres entiers sur téléphone (deux ou trois lignes). Noms courts sur la carte : champ `court` d'une île.
