# Mechanical checks on dist (static, no JavaScript)

Folder: /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/favicon-404-seo/dist
Origin expected: https://contes-creoles.tipunchlabs.fr

## AC1 Favicon set

| Page | icon .ico | icon png | apple-touch-icon | manifest |
|---|---|---|---|---|
| index.html | yes | yes | yes | yes |
| arbre/index.html | yes | yes | yes | yes |
| contes/index.html | yes | yes | yes | yes |
| contes/ti-kannot/index.html | yes | yes | yes | yes |
| contes/mila/index.html | yes | yes | yes | yes |
| contes/mila-calebassier/index.html | yes | yes | yes | yes |
| lexique/index.html | yes | yes | yes | yes |
| en-classe/index.html | yes | yes | yes | yes |
| a-propos/index.html | yes | yes | yes | yes |
| 404.html | yes | yes | yes | yes |

Icon files in dist root (identify):

- apple-touch-icon.png PNG 180x180 180x180+0+0 8-bit sRGB 19511B 0.000u 0:00.000
- favicon-32.png PNG 32x32 32x32+0+0 8-bit sRGB 2190B 0.000u 0:00.000
- favicon.ico[0] PNG 16x16 16x16+0+0 8-bit sRGB 806B 0.000u 0:00.000
- favicon.ico[1] PNG 32x32 32x32+0+0 8-bit sRGB 2276B 0.000u 0:00.000
- favicon.ico[2] PNG 48x48 48x48+0+0 8-bit sRGB 7254B 0.000u 0:00.000
- icon-192.png PNG 192x192 192x192+0+0 8-bit sRGB 33602B 0.000u 0:00.000
- icon-512.png PNG 512x512 512x512+0+0 8-bit sRGB 156866B 0.000u 0:00.000

favicon.ico frame sizes found: ['16x16', '32x32', '48x48']; holds 16, 32 and 48: yes

apple-touch-icon.png: 180x180 alpha=Undefined type=TrueColor channels=srgb  3.0
file says: apple-touch-icon.png: PNG image data, 180 x 180, 8-bit/color RGB, non-interlaced
180x180 and no alpha channel: yes

site.webmanifest parses as JSON: yes
name: 'Pyébwa a Konesans — Kont Gwadloup'; short_name: 'Pyébwa'
- icon /icon-192.png sizes=192x192 file exists: yes
- icon /icon-512.png sizes=512x512 file exists: yes
name, short_name, 192 and 512 icons with existing files: yes

## AC3 Metadata (indexable pages)

| Route | Title | Title len | Desc len | Canonical | og:image | twitter:card |
|---|---|---|---|---|---|---|
| / | Pyébwa a Konesans — Kont Gwadloup | 33 | 142 | https://contes-creoles.tipunchlabs.fr/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /arbre/ | L'arbre des contes — Pyébwa a Konesans | 38 | 81 | https://contes-creoles.tipunchlabs.fr/arbre/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /contes/ | Bibliothèque de contes — Pyébwa a Konesans | 42 | 70 | https://contes-creoles.tipunchlabs.fr/contes/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /contes/ti-kannot/ | Ti Kannot é Gwo Rako — Pyébwa a Konesans | 40 | 155 | https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /contes/mila/ | Mila et le lambi qui avait perdu son chant — Pyébwa a Konesans | 62 | 172 | https://contes-creoles.tipunchlabs.fr/contes/mila/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /contes/mila-calebassier/ | Mila et le calebassier magique — Pyébwa a Konesans | 50 | 163 | https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /lexique/ | Lexique et proverbes — Pyébwa a Konesans | 40 | 59 | https://contes-creoles.tipunchlabs.fr/lexique/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /en-classe/ | Les contes des classes — Pyébwa a Konesans | 42 | 127 | https://contes-creoles.tipunchlabs.fr/en-classe/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |
| /a-propos/ | À propos du projet — Pyébwa a Konesans | 38 | 78 | https://contes-creoles.tipunchlabs.fr/a-propos/ | https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg | summary_large_image |

All 9 titles unique: yes
All 9 descriptions unique: yes
Every canonical equals origin + route: yes
Every page has og:title, og:description, og:url, og:type, og:locale, twitter:title, twitter:description, twitter:image: yes
Distinct og:image URLs: ['https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg']
og:image file og/pyebwa-a-konesans.jpg: present, measured 1200x630 JPEG, exactly 1200x630: yes

404.html: robots meta content='noindex' (noindex exact: yes); canonical present: no

## AC4 robots.txt and sitemap.xml

robots.txt verbatim:

```
User-agent: *
Allow: /

Sitemap: https://contes-creoles.tipunchlabs.fr/sitemap.xml
```

sitemap.xml well-formed XML: yes

<loc> URLs (9):
- https://contes-creoles.tipunchlabs.fr/
- https://contes-creoles.tipunchlabs.fr/a-propos/
- https://contes-creoles.tipunchlabs.fr/arbre/
- https://contes-creoles.tipunchlabs.fr/contes/
- https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/
- https://contes-creoles.tipunchlabs.fr/contes/mila/
- https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/
- https://contes-creoles.tipunchlabs.fr/en-classe/
- https://contes-creoles.tipunchlabs.fr/lexique/

Set equals exactly the 9 indexable routes on the origin: yes
Contains 404 or /contes-des-classes/: no

## AC5 JSON-LD

index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['WebSite', 'Organization']
arbre/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['ItemList', 'Organization', 'BreadcrumbList']
contes/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['ItemList', 'Organization', 'BreadcrumbList']
contes/ti-kannot/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['Book', 'Organization', 'BreadcrumbList']
contes/mila/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['Book', 'Organization', 'BreadcrumbList']
contes/mila-calebassier/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['Book', 'Organization', 'BreadcrumbList']
lexique/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['BreadcrumbList']
en-classe/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['BreadcrumbList']
a-propos/index.html: 1 JSON-LD block(s)
  block 0: parsed; @type in @graph: ['AboutPage', 'Organization', 'BreadcrumbList']
404.html: 0 JSON-LD block(s)

Checks:
- home has WebSite: yes; Organization: yes
  Organization name='TiPunchLabs' logo={'@type': 'ImageObject', 'url': 'https://contes-creoles.tipunchlabs.fr/icon-512.png', 'width': 512, 'height': 512}
- contes/ti-kannot/index.html: Book name='Ti Kannot é Gwo Rako' inLanguage=["gcf", "fr"] publisher={"@id": "https://xgueret.tipunchlabs.fr/#organization"} license='https://creativecommons.org/licenses/by-nc/4.0/' url='https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/' author present: no
  BreadcrumbList items: 3
- contes/mila/index.html: Book name='Mila et le lambi qui avait perdu son chant' inLanguage=["gcf", "fr"] publisher={"@id": "https://xgueret.tipunchlabs.fr/#organization"} license='https://creativecommons.org/licenses/by-nc/4.0/' url='https://contes-creoles.tipunchlabs.fr/contes/mila/' author present: no
  BreadcrumbList items: 3
- contes/mila-calebassier/index.html: Book name='Mila et le calebassier magique' inLanguage=["gcf", "fr"] publisher={"@id": "https://xgueret.tipunchlabs.fr/#organization"} license='https://creativecommons.org/licenses/by-nc/4.0/' url='https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/' author present: no
  BreadcrumbList items: 3
- contes/index.html: ItemList with 3 element(s), item types ['Book', 'Book', 'Book']
- arbre/index.html: ItemList with 3 element(s), item types ['Book', 'Book', 'Book']
- arbre/index.html: BreadcrumbList yes
- contes/index.html: BreadcrumbList yes
- contes/ti-kannot/index.html: BreadcrumbList yes
- contes/mila/index.html: BreadcrumbList yes
- contes/mila-calebassier/index.html: BreadcrumbList yes
- lexique/index.html: BreadcrumbList yes
- en-classe/index.html: BreadcrumbList yes
- a-propos/index.html: BreadcrumbList yes
- Book nodes with author field: 0 of 3

## AC6 Content readable without JavaScript

| Page | Chars | h1 count | h1 text | lang=gcf elements |
|---|---|---|---|---|
| index.html | 732 | 1 | Chak fèy sé on kont. | 8 |
| arbre/index.html | 413 | 1 | L'arbre des contes | 2 |
| contes/index.html | 858 | 1 | Bibliothèque de contes | 7 |
| contes/ti-kannot/index.html | 1067 | 1 | Ti Kannot é Gwo Rako | 8 |
| contes/mila/index.html | 849 | 1 | Mila et le lambi qui avait perdu son chant | 7 |
| contes/mila-calebassier/index.html | 1024 | 1 | Mila et le calebassier magique | 7 |
| lexique/index.html | 850 | 1 | Lexique et proverbes | 11 |
| en-classe/index.html | 2137 | 1 | Et si le prochain conte venait de votre classe ? | 6 |
| a-propos/index.html | 1336 | 1 | À propos du projet | 7 |
| 404.html | 485 | 1 | Page introuvable | 6 |

First 160 characters of visible text:

- index.html: "Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Chak fèy sé on kont. Chaque feuille est un conte. Explorer l'arbre en 3D Bibli"
- arbre/index.html: "tipunchlabs ka prézanté kont gwadloup L'arbre des contes Des contes de Guadeloupe à lire en kréyòl et en français, accrochés aux branches d'un flamboyant que l'"
- contes/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Bibliothèque de contes Rechercher un conte Aucun conte ne correspond à cette r'
- contes/ti-kannot/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Bibliothèque · Conte n° 1 · Dlo · L’eau Ti Kannot é Gwo Rako Li kont-la Lire l'
- contes/mila/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Bibliothèque · Conte n° 2 · La mer Mila et le lambi qui avait perdu son chant '
- contes/mila-calebassier/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Bibliothèque · Conte n° 3 · Le jardin Mila et le calebassier magique Li kont-l'
- lexique/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Lexique et proverbes Rechercher un mot Mots Proverbes Aucun mot ne correspond '
- en-classe/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Et si le prochain conte venait de votre classe ? Votre classe imagine une hist'
- a-propos/index.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français À propos du projet Chaque feuille est un conte. Pyébwa a Konesans réunit des c'
- 404.html: 'Aller au contenu Pyébwa a Konesans Bibliothèque Lexique En classe Kréyòl Français Page introuvable Nou pa touvé pon kont. 404 Cette adresse ne mène à aucune pag'

## AC7 llms.txt (static part)

- https://contes-creoles.tipunchlabs.fr/ -> index.html: exists
- https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/ -> contes/ti-kannot/index.html: exists
- https://contes-creoles.tipunchlabs.fr/contes/mila/ -> contes/mila/index.html: exists
- https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/ -> contes/mila-calebassier/index.html: exists
- https://contes-creoles.tipunchlabs.fr/contes/ -> contes/index.html: exists
- https://contes-creoles.tipunchlabs.fr/lexique/ -> lexique/index.html: exists
- https://contes-creoles.tipunchlabs.fr/en-classe/ -> en-classe/index.html: exists
- https://contes-creoles.tipunchlabs.fr/a-propos/ -> a-propos/index.html: exists
- https://contes-creoles.tipunchlabs.fr/arbre/ -> arbre/index.html: exists
- https://creativecommons.org/licenses/by-nc/4.0/ (external, not checked)
- https://contes-creoles.tipunchlabs.fr/ -> index.html: exists
- https://xgueret.tipunchlabs.fr/ (external, not checked)

## Findings

- Everything matches the expectations above.
