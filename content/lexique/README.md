# Contenu du lexique

Les mots et les proverbes de la page `/lexique/` sont dans deux fichiers de ce dossier :

- `mots.yaml` : les mots, onglet « Mots » ;
- `proverbes.yaml` : les proverbes, onglet « Proverbes ».

Ils sont lus à la construction du site : après une modification, il faut reconstruire le site
(`pnpm build`) ou relancer `pnpm dev` pour la voir.

## Ajouter un mot

Dans `mots.yaml`, ajouter un bloc à l'endroit voulu (l'ordre du fichier est l'ordre de la page ; le
premier mot est celui mis en avant) :

```yaml
- kreyol: dlo
  francais: eau
  anglais: water
  espagnol: agua
```

## Ajouter un proverbe

Dans `proverbes.yaml` :

```yaml
- kreyol: Le proverbe en créole
  litteral: sa traduction mot à mot
  morale: ce qu'il veut dire
  litteral_anglais: sa traduction mot à mot en anglais
  morale_anglais: ce qu'il veut dire, en anglais
  litteral_espagnol: sa traduction mot à mot en espagnol
  morale_espagnol: ce qu'il veut dire, en espagnol
```

## Règles

- La page montre le créole et sa traduction dans la langue choisie. Quand le site est en créole, la
  traduction est en français.
- Chaque bloc commence par un tiret, puis deux espaces au début des lignes suivantes.
- Tous les champs sont obligatoires et ne peuvent pas être vides.
- Un même mot ou un même proverbe ne peut pas figurer deux fois.
- Si le texte contient `:` suivi d'un espace, ou commence par un guillemet, un tiret ou `#`,
  le mettre entre guillemets doubles : `morale: "Attention : ..."`.
- Le créole est affiché tel qu'il est écrit ici, sans correction automatique.

`pnpm test` vérifie ces règles et dit quel bloc est en cause ; `pnpm build` échoue de la même
façon si un fichier ne les respecte pas.
