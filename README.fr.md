# Pyébwa a Konesans — Kont Gwadloup

🇬🇧 [English](README.md) | 🇫🇷 **Français**

Une petite maison d'albums : des contes illustrés inspirés de la culture antillaise, à lire en ligne. Choisissez
un livre dans la bibliothèque : sa couverture tourne et le conte s'ouvre dans son propre univers
animé, page après page, en Kréyòl, en français, en
anglais ou en espagnol.

En ligne : <https://contes-creoles.tipunchlabs.fr/>

Contes publiés à ce jour : **Ti Kannot é Gwo Rako** (un petit oiseau, un crabe gourmand et une
rivière qui s'assèche), **Mila et le lambi qui avait perdu son chant**, **Mila et le calebassier
magique**, **Mila et le cantique oublié** et **La marchande mystérieuse**.

## Démarrage rapide

Avec Node.js ≥ 22.12 et pnpm ≥ 10 installés :

```bash
git clone https://github.com/TiPunchLabs/contes-creole.git
cd contes-creole
pnpm install
pnpm dev
```

Ouvrez ensuite <http://localhost:5173/> : la page d'accueil, avec la bibliothèque sur `/contes/`. Si
le port 5173 est occupé, Vite prend le suivant et affiche l'adresse. Les univers des contes sont
dessinés en WebGL ; sans lui, un conte se lit quand même, sur son image d'ouverture.

## Prérequis

- Node.js ≥ 22.12
- pnpm ≥ 10
- Un navigateur compatible WebGL
- [pre-commit](https://pre-commit.com/), pour contribuer

## Installation

```bash
pnpm install
pre-commit install   # hooks git, pour les contributeurs
```

## Utilisation

```bash
pnpm dev          # serveur de développement sur http://localhost:5173
pnpm build        # vérification des types + build de production dans dist/
pnpm preview      # sert le build de production
pnpm test         # vitest
pnpm lint         # eslint
pnpm format       # prettier
```

## Documentation

- [`doc/architecture.md`](doc/architecture.md) : comment le site, le lecteur et les livres
  s'articulent (en anglais).
- [`doc/development.md`](doc/development.md) : outillage, tests, contrôles de qualité (en anglais).

La première référence de design, une maquette Claude Design, est conservée dans `design/` et n'est
jamais modifiée.

## Licence

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.fr) (Creative Commons
Attribution - Pas d'Utilisation Commerciale 4.0 International) pour tout le dépôt : contes,
illustrations, ressources 3D, code et documentation. Le texte complet est dans [LICENSE](LICENSE).

En clair :

- **L'utilisation non commerciale est libre.** Vous pouvez lire, copier, partager et adapter le
  projet, à condition de le citer : « Pyébwa a Konesans — Kont Gwadloup », par TiPunchLabs, avec un
  lien vers <https://contes-creoles.tipunchlabs.fr/> ou vers ce dépôt, le nom de la licence, et
  l'indication des modifications apportées.
- **Toute utilisation commerciale demande une autorisation écrite préalable.** Demandez-la par le
  [formulaire de contact du site](https://contes-creoles.tipunchlabs.fr/contact/).

Les versions publiées avant ce changement étaient sous licence MIT et le restent : une autorisation
MIT ne peut pas être retirée rétroactivement. La licence CC BY-NC 4.0 s'applique à partir du commit
qui l'a introduite.

Les éléments tiers (dépendances npm, polices, code adapté d'autres projets) gardent leur propre
licence, indiquée là où ils sont utilisés.
