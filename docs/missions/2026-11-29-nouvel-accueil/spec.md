# Spécification du propriétaire — nouvelle page d'accueil (29 nov. 2026)

Copie fidèle du document fourni par le propriétaire au pilote le 2026-11-29 (artefact Docs
« Pyébwa a Konesans — Nouvelle page d'accueil (spécification) »). Les tableaux sont remis en
Markdown ; le texte n'est pas modifié. Maquettes : `design-ref/` (canvas Design « Pyébwa a
Konesans — page d'accueil », piste A).

## Contexte et objectif

La page d'accueil ne doit plus ouvrir directement l'animation 3D de l'arbre : elle devient une vraie page d'entrée, et l'animation passe sur une page dédiée accessible en un clic.

Aujourd'hui. contes-creoles.netlify.app (titre « Pyébwa a Konesans — Kont Gwadloup ») arrive directement sur une scène 3D : un flamboyant entouré de mornes, de palmiers et de personnages, des contes accrochés aux branches comme des cartes, un bloc titre à droite (« Chak fèy sé on kont. / Chaque feuille est un conte. ») et une barre « Sé kont-la » en bas qui liste les contes.

Le problème. Le projet va accueillir d'autres rubriques (bibliothèque, lexique, à propos, et d'autres encore non définies). Une page d'accueil qui est l'animation elle-même ne laisse aucune place pour les annoncer ni pour y naviguer.

Ce qui est attendu de l'agent. Dans une branche dédiée (proposition : feat/nouvel-accueil), proposer une nouvelle gestion de l'accueil :

1. Une page d'accueil qui présente le projet et ses rubriques, avec le paysage du flamboyant en décor.
2. L'animation 3D actuelle déplacée sur sa propre route, sans modifier son fonctionnement.
3. Une navigation commune à toutes les pages, pensée pour qu'une rubrique s'ajoute sans refonte.
4. Une première page de rubrique (Bibliothèque de contes) qui sert de modèle aux suivantes.

Les maquettes de référence sont sur le canvas Design Pyébwa a Konesans — page d'accueil, piste A. Ce document en est la description écrite : en cas d'écart, la maquette fait foi pour le visuel, ce document pour le comportement.

## Sites d'inspiration

Les deux sites partagent la même recette, qu'on reprend : un hero illustré en paysage à plusieurs plans, puis des sections courtes en cartes, chacune avec un titre affirmatif et un lien d'action.

| Site | Ce qu'on y voit | Ce qu'on reprend pour Pyébwa a Konesans |
|---|---|---|
| cmem.ai | Paysage découpé en calques (ciel, collines, prairie, sous-sol avec racines), une mascotte, des sections qui s'enchaînent avec un titre court et une maquette ou des cartes d'exemple, un appel à l'action répété | Le paysage en couches avec un léger effet de profondeur ; l'idée de « descendre » dans le décor ; un titre court par section |
| depi.security | Hero en vallée de montagne construit en plans (ciel, sommets, vallée, premiers plans gauche et droit), navigation claire avec action principale, sections modulaires en cartes homogènes (profils, articles), pied de page en colonnes | Les premiers plans gauche et droit qui encadrent la scène ; les rubriques en cartes de même format ; une navigation sobre avec une action principale |

À ne pas reprendre : le ton produit/SaaS (offres, tarifs, logos clients, compteurs). Pyébwa a Konesans reste un projet culturel et éducatif, chaleureux, pour les enfants et les classes.

Note : ces deux sites ont été analysés à partir de leur texte, pas de leur rendu ; l'agent peut les ouvrir pour se faire une idée de l'effet de profondeur.

## Architecture cible

Le site passe d'une page unique à cinq routes partageant un même gabarit (navigation + pied de page), sauf la page de l'arbre qui reste en plein écran.

| Route | Page | Statut dans la branche |
|---|---|---|
| / | Accueil | À créer (cœur de la proposition) |
| /arbre | L'arbre des contes : l'animation 3D actuelle | À déplacer, sans changer son fonctionnement |
| /contes | Bibliothèque de contes | À créer, modèle des rubriques |
| /lexique | Lexique et proverbes | Page d'attente simple (« bientôt ») |
| /a-propos | À propos et contribuer | Page d'attente simple |

L'arbre et la bibliothèque se renvoient l'un à l'autre ; une future rubrique s'ajoute comme une cinquième boîte sous l'accueil.

Points techniques à vérifier par l'agent dans le code :

- Routage : utiliser le routeur déjà présent s'il y en a un, sinon en ajouter un léger, cohérent avec la pile existante (le nom de fichier haché du logo laisse penser à un build Vite, à confirmer).
- Netlify : si le routage est côté client, ajouter la règle de redirection vers index.html (fichier _redirects ou netlify.toml) pour que /arbre fonctionne en accès direct et au rechargement.
- Liens profonds : /arbre?conte=<identifiant> doit ouvrir l'arbre centré sur ce conte si l'animation le permet déjà (sélection dans la barre « Sé kont-la »). Sinon, simple lien vers /arbre et question ouverte.
- Ajout d'une rubrique : une rubrique = une entrée dans une liste de configuration (titre, description, icône, route) qui alimente à la fois le menu, les cartes de l'accueil et le pied de page. Aucune rubrique ne doit être codée en dur à trois endroits.

## Page d'accueil /

L'accueil reprend le décor de l'arbre en illustration légère (pas de 3D), annonce le slogan, donne deux portes d'entrée (l'arbre ou la lecture) et liste les rubriques. Maquette : Accueil.

1. Navigation (en haut, par-dessus le ciel)
   - À gauche : logo (petit flamboyant) + « Pyébwa a Konesans », lien vers /.
   - À droite : L'arbre · Contes · Lexique · À propos, puis un bouton à deux positions Kréyòl / Français.
2. Hero en paysage à plusieurs plans (hauteur ~900 px sur ordinateur)
   - Plans du fond vers l'avant : ciel en dégradé rose-pêche, soleil pâle, mornes lointains mauves, collines vertes avec deux palmiers, sol avec le flamboyant à droite (deux contes accrochés aux branches comme des cartes), premiers plans gauche et droit (feuillages et héliconias rouges).
   - Effet de profondeur : au survol de la souris, chaque plan se décale d'autant plus qu'il est proche (de 6 px pour le ciel à 46 px pour le premier plan, transition 0,6 s). Désactivé si prefers-reduced-motion: reduce et sur écran tactile.
   - Texte à gauche : surtitre « Kont Gwadloup », titre « Chak fèy sé on kont. », sous-titre en italique « Chaque feuille est un conte. », une phrase : « Des contes de Guadeloupe à lire en kréyòl et en français, accrochés aux branches d'un flamboyant que l'on peut explorer en 3D. »
   - Deux boutons : « Explorer l'arbre en 3D » (plein, bleu-nuit, vers /arbre) et « Lire un conte » (contour, vers /contes).
   - En bas du hero : la barre « Sé kont-la » reprise de l'animation actuelle, avec les contes numérotés et « + Le prochain conte » en pointillés. Chaque conte mène à /arbre centré sur ce conte (voir liens profonds).
3. Rubriques « Par où voulez-vous entrer ? »
   - Quatre cartes de même format (icône, titre, une phrase, lien) : L'arbre des contes, Bibliothèque de contes, Lexique et proverbes, À propos et contribuer.
   - Sous les cartes, un emplacement en pointillés « Une nouvelle rubrique ? Elle pousse ici » : rendu uniquement en mode développement, ou supprimé si l'agent juge plus simple de ne pas l'afficher.
4. Un conte pour commencer (fond vert sauge) : surtitre « Yé krik ! Yé krak ! », carte du conte n° 1 Ti Kannot é Gwo Rako (Dlo · L'eau) avec trois actions : Lire en kréyòl, Lire en français, Le voir dans l'arbre.
5. Pied de page (bleu-nuit) : « tipunchlabs ka prézanté Kont Gwadloup » et les liens des rubriques.

Le hero est une illustration vectorielle (SVG en plans) et non la scène 3D : l'accueil doit s'afficher vite sans charger Three.js. Si des rendus de la scène 3D existent déjà (captures, plans exportés), ils peuvent remplacer les plans dessinés, à condition de garder le découpage en couches.

## Page de l'arbre 3D /arbre

L'animation actuelle est déplacée telle quelle sur /arbre ; on n'y ajoute qu'une petite barre pour revenir au reste du site. Maquette : Page de l'arbre 3D.

- Conservé à l'identique : la scène 3D et ses interactions (tourner, défiler, cliquer une carte), le bloc titre à droite (« Pyébwa a Konesans », « Chak fèy sé on kont. », « Tourne autour de l'arbre pour trouver le tien ! »), la barre « Sé kont-la » en bas.
- Ajouté : en haut à gauche, un bouton « ← Accueil » (vers /) et un lien « Voir en liste » (vers /contes) ; en haut à droite, le bouton Kréyòl / Français. Fond crème, discret, pour ne pas concurrencer la scène.
- Chargement à la demande : le code de la scène (Three.js, modèles, textures) ne doit être chargé qu'en arrivant sur /arbre (import dynamique / découpage du bundle). Afficher un état de chargement simple sur fond rose pendant ce temps.
- Libération : en quittant /arbre, arrêter la boucle de rendu et libérer les ressources WebGL pour ne pas laisser tourner la scène en arrière-plan.
- Retour : le bouton retour du navigateur ramène à la page précédente (accueil ou bibliothèque).

## Bibliothèque de contes /contes et modèle de rubrique

La bibliothèque liste les contes en cartes et fixe le gabarit que toutes les futures rubriques réutiliseront. Maquette : Bibliothèque de contes.

Gabarit commun d'une rubrique (composant réutilisable) :

1. Navigation commune, l'entrée de la rubrique courante soulignée en rouge flamboyant (aria-current="page").
2. En-tête sur fond rose avec une bande de mornes en bas (version réduite du paysage de l'accueil, sans effet de profondeur) : surtitre « Rubrique », titre, une phrase.
3. Contenu sur fond crème.
4. Pied de page commun.

Contenu propre à la bibliothèque :

- Un champ de recherche « Chercher un conte » (titre, personnage, thème) qui filtre la liste côté client.
- Un choix « Langue de lecture » Kréyòl / Français, qui change le libellé du bouton de lecture et la langue ouverte.
- Une grille de cartes (3 colonnes sur ordinateur, 1 sur mobile). Chaque carte : vignette colorée avec le thème en pastille, « Conte n° X », titre, phrase d'accroche, bouton « Lire le conte » et lien « Dans l'arbre → ».
- Une dernière carte en pointillés : « Et s'il venait de votre classe ? — Le prochain conte » avec un bouton « Proposer un conte » (vers /a-propos).
- Un bandeau final « Envie de vous promener plutôt ? » vers /arbre.

La page de lecture d'un conte n'est pas dans le périmètre : « Lire le conte » ouvre ce que le site propose déjà pour lire un conte. Si rien n'existe hors de la scène 3D, le bouton mène à /arbre?conte=<identifiant> et l'agent le signale.

## Mobile

Sur téléphone (référence 390 px de large), l'accueil garde le même ordre mais tout passe sur une colonne. Maquette : Accueil mobile.

- Menu : logo à gauche, bouton menu rond à droite (48 px, aria-expanded, libellé « Ouvrir le menu » / « Fermer le menu »). Le menu s'ouvre en panneau crème sous la barre : les quatre rubriques en grand, puis le choix de langue sur toute la largeur.
- Hero : le paysage est recadré sur le flamboyant, centré sous le titre (le texte n'est plus à gauche). Titre ~44 px. Pas d'effet de profondeur.
- Boutons : « Explorer l'arbre en 3D » et « Lire un conte » empilés en pleine largeur, juste sous le paysage.
- Sé kont-la : la barre horizontale devient une liste verticale de pastilles (numéro, titre, thème).
- Rubriques : cartes en liste, une par ligne, avec une flèche à droite.
- Toutes les cibles tactiles font au moins 44 px de haut.

## Identité visuelle

Les couleurs sont relevées sur la scène 3D actuelle (fin d'après-midi, flamboyant, mornes verts) : le site entier doit sembler sortir de l'arbre. À déclarer en variables CSS (ou dans la configuration de thème existante) et à réutiliser partout.

| Rôle | Variable proposée | Valeur |
|---|---|---|
| Encre (texte, boutons pleins, pied de page) | --encre | #23264A |
| Encre secondaire | --encre-douce | #4A4E6E |
| Fond crème | --creme | #F9F6EC |
| Carte | --carte | #FFFDF7 |
| Bordure de carte | --bordure | #E4DCCB |
| Ciel haut / bas | --ciel-haut / --ciel-bas | #E7AFB3 / #F7DDC9 |
| Mornes lointains | --morne | #CDAFAA |
| Collines / sol | --colline / --sol | #A9B47E / #B5BC78 |
| Vert sauge (section) | --sauge | #E9ECD4 |
| Feuillage | --feuillage | #3F7A2C |
| Tronc | --tronc | #B9825A |
| Fleur de flamboyant (accent) | --flamboyant | #B83A1E |
| Accent sur fond rosé (surtitres) | --flamboyant-fonce | #8E2A15 |

Typographie. Titres en serif grasse (maquettes : Fraunces 700, italique 500 pour les sous-titres) ; texte courant en sans-serif (Figtree 400–600, 17 px). Si l'animation actuelle utilise déjà une serif pour « Pyébwa a Konesans », reprendre celle-là à la place de Fraunces, pour une continuité exacte.

Composants récurrents.

- Bouton plein : fond --encre, texte crème, entièrement arrondi, 52 px de haut (48 dans les cartes).
- Bouton contour : bordure 1,5 px --encre, fond crème.
- Carte de rubrique : fond --carte, bordure --bordure, coins 22 px, icône au trait rouge flamboyant, lien final en rouge flamboyant.
- Pastille de conte : numéro dans un rond --encre, titre en serif, thème en petit ; « Le prochain conte » en bordure pointillée.
- Icônes : SVG au trait, jamais d'emoji.

## Données, bilinguisme, accessibilité et performance

Une seule source pour les contes. La barre « Sé kont-la » de l'accueil, celle de l'arbre et la bibliothèque doivent lire la même liste. Si les contes sont aujourd'hui décrits dans le code de la scène, extraire cette liste dans un module de données partagé. Contes connus à ce jour :

| N° | Titre | Thème |
|---|---|---|
| 1 | Ti Kannot é Gwo Rako | Dlo · L'eau |
| 2 | Mila et le lambi qui avait perdu son chant | La mer |
| 3 | Mila et le calebassier magique | Le jardin |
| + | Le prochain conte | Histoire à inventer |

Champs attendus par conte : identifiant, numéro, titre (kréyòl et français si différents), thème, phrase d'accroche (à fournir, laisser un texte provisoire visible), couleur de vignette, lien vers la lecture.

Bilinguisme. Le bouton Kréyòl / Français est global : il change les libellés de l'interface sur toutes les pages, est mémorisé (stockage local) et met à jour l'attribut lang du document (gcf pour le kréyòl guadeloupéen, fr). Réutiliser le mécanisme de traduction existant s'il y en a un. Tous les textes kréyòl ajoutés par l'agent sont à faire relire (par exemple « Li kont-la » pour « Lire le conte »).

Accessibilité.

- Vrais éléments `<a href>` et `<button>`, focus visible, navigation complète au clavier.
- Contraste 4,5:1 minimum pour le texte : sur le ciel rosé, utiliser --encre ou --flamboyant-fonce, jamais --flamboyant pour du petit texte.
- Illustrations décoratives en aria-hidden="true".
- Effet de profondeur coupé si prefers-reduced-motion: reduce.

Performance.

- L'accueil ne charge ni Three.js ni les modèles 3D (vérifier dans le bundle).
- Polices chargées avec display=swap, deux familles au maximum.
- Viser un score Lighthouse mobile ≥ 90 en performance et en accessibilité sur /.

## Consignes à l'agent

Travailler dans la branche feat/nouvel-accueil, en petits commits lisibles, et ouvrir une pull request avec captures avant/après et lien vers l'aperçu Netlify de la branche.

Étapes proposées :

1. Lire le code : pile, point d'entrée, initialisation de la scène, où sont définis les contes et les textes, mécanisme de langue. Résumer ce constat dans la description de la PR.
2. Mettre en place le routage et la redirection Netlify ; déplacer la scène sur /arbre en chargement à la demande, sans toucher à son comportement.
3. Extraire les contes et la liste des rubriques dans des modules de données partagés.
4. Créer le gabarit commun (navigation, pied de page, variables de thème).
5. Construire l'accueil, puis /contes, puis les pages d'attente /lexique et /a-propos.
6. Ajouter la barre de retour sur /arbre.
7. Vérifier mobile, clavier, contraste et poids du bundle de /.

## Critères d'acceptation

- [ ] / s'affiche sans charger Three.js ni les modèles 3D.
- [ ] /arbre se comporte exactement comme l'ancienne page d'accueil, avec en plus « ← Accueil » et « Voir en liste ».
- [ ] /arbre et /contes fonctionnent en accès direct et après rechargement sur Netlify.
- [ ] Ajouter une rubrique = une entrée de configuration ; elle apparaît dans le menu, les cartes de l'accueil et le pied de page.
- [ ] La liste des contes vient d'une seule source, partagée par l'accueil, l'arbre et la bibliothèque.
- [ ] Le choix Kréyòl / Français est mémorisé et s'applique à toutes les pages.
- [ ] L'effet de profondeur du hero est coupé avec prefers-reduced-motion.
- [ ] Rendu conforme aux maquettes à 1440 px et 390 px.

## Questions ouvertes

À trancher avec moi, ne pas bloquer : choisir l'option la plus simple et la noter dans la PR.

- Existe-t-il une page de lecture d'un conte hors de la scène 3D ? Sinon, « Lire le conte » renvoie vers l'arbre.
- L'animation sait-elle déjà se centrer sur un conte donné (pour /arbre?conte=…) ?
- Quelle police serif utilise l'animation actuelle ?
- Phrases d'accroche des contes et texte de la page À propos : à fournir.
- Contenu réel du Lexique : à définir, page d'attente en attendant.
