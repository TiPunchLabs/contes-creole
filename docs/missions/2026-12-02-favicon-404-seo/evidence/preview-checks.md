# Preview checks, commit 345946d

Preview: https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app
Production origin (canonical URLs): https://contes-creoles.tipunchlabs.fr
Date: 2026-12-02. Read-only checks.
Step 0: curl --retry on /site.webmanifest returned 200 (deploy ready).

## 1. HTTP status and content-type
Command per path: curl -s -o /dev/null -w '%{http_code} %{content_type}' https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app<path>

/ -> 200 text/html; charset=UTF-8
/arbre/ -> 200 text/html; charset=UTF-8
/contes/ -> 200 text/html; charset=UTF-8
/contes/ti-kannot/ -> 200 text/html; charset=UTF-8
/contes/mila/ -> 200 text/html; charset=UTF-8
/contes/mila-calebassier/ -> 200 text/html; charset=UTF-8
/lexique/ -> 200 text/html; charset=UTF-8
/en-classe/ -> 200 text/html; charset=UTF-8
/a-propos/ -> 200 text/html; charset=UTF-8
/favicon.ico -> 200 image/vnd.microsoft.icon
/favicon-32.png -> 200 image/png
/apple-touch-icon.png -> 200 image/png
/icon-192.png -> 200 image/png
/icon-512.png -> 200 image/png
/site.webmanifest -> 200 application/manifest+json
/og/pyebwa-a-konesans.jpg -> 200 image/jpeg
/robots.txt -> 200 text/plain; charset=UTF-8
/sitemap.xml -> 200 application/xml
/llms.txt -> 200 text/plain; charset=UTF-8
/contes-des-classes/ -> 301 text/plain; charset=utf-8

Command: curl -sI https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes-des-classes/ | grep -iE '^(HTTP|location)'
HTTP/2 301
location: /en-classe/

Command: curl -sI https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/site.webmanifest | grep -i content-type
content-type: application/manifest+json

## 2. 404 page
$ curl -sI https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/nimporte/quoi/profond | head -1
HTTP/2 404
contains [Page <span class="accent">introuvable</span>]: 1 match line(s)
contains [<meta name="robots" content="noindex">]: 1 match line(s)
stylesheets:
/assets/layout-Da4b7tSA.css -> 200
/assets/site-CJIiidfl.css -> 200
/assets/pages-CpzrmM4V.css -> 200

## 3. llms.txt links
Origin https://contes-creoles.tipunchlabs.fr was rewritten to the preview host because the new pages are not in production yet. External URLs fetched as they are with curl -sL.
https://contes-creoles.tipunchlabs.fr/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/ : 200
https://contes-creoles.tipunchlabs.fr/a-propos/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/a-propos/ : 200
https://contes-creoles.tipunchlabs.fr/arbre/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/arbre/ : 200
https://contes-creoles.tipunchlabs.fr/contes/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/ : 200
https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/mila-calebassier/ : 200
https://contes-creoles.tipunchlabs.fr/contes/mila/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/mila/ : 200
https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/ti-kannot/ : 200
https://contes-creoles.tipunchlabs.fr/en-classe/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/en-classe/ : 200
https://contes-creoles.tipunchlabs.fr/lexique/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/lexique/ : 200
https://creativecommons.org/licenses/by-nc/4.0/ (as is, follow redirects): 200 final=https://creativecommons.org/licenses/by-nc/4.0/
https://xgueret.tipunchlabs.fr/ (as is, follow redirects): 200 final=https://xgueret.tipunchlabs.fr/

## 4. sitemap.xml locs (origin rewritten to preview, same reason)
Count: 9 URLs
https://contes-creoles.tipunchlabs.fr/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/ : 200
https://contes-creoles.tipunchlabs.fr/a-propos/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/a-propos/ : 200
https://contes-creoles.tipunchlabs.fr/arbre/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/arbre/ : 200
https://contes-creoles.tipunchlabs.fr/contes/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/ : 200
https://contes-creoles.tipunchlabs.fr/contes/mila-calebassier/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/mila-calebassier/ : 200
https://contes-creoles.tipunchlabs.fr/contes/mila/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/mila/ : 200
https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/contes/ti-kannot/ : 200
https://contes-creoles.tipunchlabs.fr/en-classe/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/en-classe/ : 200
https://contes-creoles.tipunchlabs.fr/lexique/ -> https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/lexique/ : 200

## 5. Canonical, og:url, og:image
-- /
<link rel="canonical" href="https://contes-creoles.tipunchlabs.fr/">
<meta property="og:url" content="https://contes-creoles.tipunchlabs.fr/">
<meta property="og:image" content="https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg">
-- /contes/ti-kannot/
<link rel="canonical" href="https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/">
<meta property="og:url" content="https://contes-creoles.tipunchlabs.fr/contes/ti-kannot/">
<meta property="og:image" content="https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg">
og:image path: /og/pyebwa-a-konesans.jpg
preview og:image: 200 image/jpeg
og/og.jpg: JPEG image data, JFIF standard 1.01, aspect ratio, density 1x1, segment length 16, progressive, precision 8, 1200x630, components 3
preview home x-robots-tag: x-robots-tag: noindex
production home x-robots-tag: absent

Note: /site.webmanifest is now served as application/manifest+json (previous run: application/octet-stream). Production home x-robots-tag: absent; preview home x-robots-tag: noindex.

## 6. Browser smoke
Command: SITE=https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/ OUT=/home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/favicon-404-seo/docs/missions/2026-12-02-favicon-404-seo/evidence/smoke-preview timeout 300 nice -n 19 node qa/out/smoke.mjs
Exit code: 0. Renderer reported: ANGLE (NVIDIA GeForce RTX 4060 Laptop GPU), i.e. GPU, not software.

```
PASS tree page boots — {"status":200,"canvases":1,"loader":false,"fallback":false,"renderer":"ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 4060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)","errors":[]}
PASS tale page ti-kannot leads into its book — {"status":200,"h1":"Ti Kannot é Gwo Rako","url":"/arbre/?conte=ti-kannot","canvases":2,"fallback":false,"reading":"Rivière Claire","text":"Pyébwa a Konesans Kréyòl Bileng Français YÉ KRIK ! 1 / 12 Rivière Claire Il était une fois, dans un petit village entour","errors":[]}
PASS tale page mila leads into its book — {"status":200,"h1":"Mila et le lambi qui avait perdu son chant","url":"/arbre/?conte=mila","canvases":2,"fallback":false,"reading":"Là où la vague s'endort","text":"Pyébwa a Konesans Mila et le lambi qui avait perdu son chant PAGE 01 Là où la vague s'endort « Yé krik ! » — « Yé krak !","errors":[]}
PASS tale page mila-calebassier leads into its book — {"status":200,"h1":"Mila et le calebassier magique","url":"/arbre/?conte=mila-calebassier","canvases":2,"fallback":false,"reading":"Le chemin du soir","text":"Pyébwa a Konesans Kréyòl Bileng Français MILA ET LE CALEBASSIER MAGIQUE 1 / 12 Le chemin du soir Yé krik ! — Yé krak ! C","errors":[]}
PASS home: the live tree starts in the hero — {"status":200,"canvases":1,"errors":[]}
PASS deep unknown path: 404 with the styled page — {"status":404,"h1":"Page introuvable","sheets":3,"font":"\"Bricolage Grotesque Variable\"","background":"rgb(251, 243, 227)","robots":"noindex","icon":"https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app/favicon.ico","errors":[]}
ALL PASS
```

Leftover chrome check: pgrep -a chrome returned only /usr/share/typora/chrome-sandbox ... Typora --type=zygote (unrelated Typora app, not started by the script). No script chrome process left. Nothing was killed.

Screenshots: smoke-preview/{404,arbre,home,read-ti-kannot,read-mila,read-mila-calebassier}.png

## 7. Screenshots
- 404.png: styled 404 page with the site nav bar (Pyebwa a Konesans, Bibliotheque, Lexique, En classe, Kreyol/Francais switch), the large heading Page introuvable on a cream background, a card with a 404 badge, an explanatory sentence and Accueil / Bibliotheque de contes / Explorer l'arbre en 3D buttons, and the navy footer starting at the bottom edge.
- arbre.png: the 3D tree page renders a flamboyant tree at dusk with palms, hills, a storyteller with a lantern, a rabbit, an elephant and three hanging tale cards, with Accueil / Voir en liste buttons and the language switch; no loader or error.

## Summary
- 1 HTTP status and content-type: OK. All 19 paths 200; /site.webmanifest is now application/manifest+json; /contes-des-classes/ is 301 with location: /en-classe/.
- 2 404 page: OK. HTTP/2 404; heading and noindex meta present; 3 stylesheets /assets/layout-Da4b7tSA.css, site-CJIiidfl.css, pages-CpzrmM4V.css all 200.
- 3 llms.txt links: OK. 9 production URLs rewritten to preview all 200; creativecommons.org and xgueret.tipunchlabs.fr 200 final.
- 4 sitemap.xml: OK. 9 locs, all 200 on the preview.
- 5 canonical/og: OK. Canonical, og:url, og:image point at the production origin on / and /contes/ti-kannot/; og:image on the preview is 200 image/jpeg, 1200x630. x-robots-tag: preview noindex, production absent.
- 6 smoke: OK. ALL PASS (6 of 6 PASS), exit 0, GPU renderer NVIDIA RTX 4060; no script chrome left running (only an unrelated Typora process).
- 7 screenshots: OK. 404 page is styled with nav and footer; arbre shows a 3D scene.
