# Audit of dist-after (static, no JavaScript)

Folder: dist (built site of branch feat/favicon-404-seo). Method: same as audit-before.md, static reading of the built files only, no browser, no JavaScript executed. Root now contains: 404.html, index.html, arbre/, contes/, lexique/, en-classe/, a-propos/, assets/, hero/, brand/, og/, apple-touch-icon.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, site.webmanifest, robots.txt, sitemap.xml, llms.txt. 10 HTML pages (9 indexable + 404.html). Detailed per-page data: evidence/dist-checks.md (produced by a script that walked dist/**/*.html).

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Favicon set | PASS | All 10 pages carry `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">`, a png icon link (favicon-32.png), `rel="apple-touch-icon"` (180x180) and `rel="manifest"`. `identify`: favicon.ico holds 16x16, 32x32 and 48x48 frames; apple-touch-icon.png 180x180, 8-bit RGB (no alpha, per `file`); icon-192.png 192x192; icon-512.png 512x512. site.webmanifest parses as JSON with name, short_name, and icons 192 and 512 whose files exist. |
| 2 | 404 page | PASS | dist/404.html exists, has h1 "Page introuvable", `<meta name="robots" content="noindex">`, no canonical, and the favicon links. Not checked: that the host actually serves it for unknown URLs (needs a server). |
| 3 | Unique title per page | PASS | 9 indexable titles, all distinct, lengths 33 to 62 (e.g. "Ti Kannot é Gwo Rako — Pyébwa a Konesans", "Mila et le calebassier magique — Pyébwa a Konesans"). The 3 tale pages are new compared with the before audit. |
| 4 | Unique meta description per page | PASS | 9 descriptions, all distinct. Lengths: index 142, arbre 81, contes 70, ti-kannot 155, mila 172, mila-calebassier 163, lexique 59, en-classe 127, a-propos 78. Four are still short (under 120): arbre, contes, lexique, a-propos (unchanged from before). |
| 5 | Canonical | PASS | Every one of the 9 indexable pages has `rel="canonical"` equal to https://contes-creoles.tipunchlabs.fr + route. 404.html has none. |
| 6 | Open Graph | PASS | All 9 pages have og:title, og:description, og:url, og:type, og:locale (fr_FR), og:site_name, og:image, og:image:width/height/alt. og:image is https://contes-creoles.tipunchlabs.fr/og/pyebwa-a-konesans.jpg, file present, `identify` 1200x630 JPEG. The same image is used on every page. |
| 7 | Twitter card | PASS | All 9 pages: twitter:card summary_large_image, plus twitter:title, twitter:description, twitter:image. |
| 8 | robots.txt / Sitemap line | PASS | dist/robots.txt: `User-agent: *`, `Allow: /`, `Sitemap: https://contes-creoles.tipunchlabs.fr/sitemap.xml`. |
| 9 | sitemap.xml | PASS | Well-formed XML (parsed with ElementTree); 9 `<loc>` URLs equal exactly the 9 indexable routes on the origin; no 404, no /contes-des-classes/. No `<lastmod>`. |
| 10 | JSON-LD | PASS | 1 `application/ld+json` block on each of the 9 indexable pages, all parse. home: WebSite + Organization (name TiPunchLabs, logo ImageObject icon-512.png). Tale pages: Book (name, inLanguage ["gcf","fr"], publisher by @id, license CC BY-NC 4.0, url on origin) + Organization + BreadcrumbList with 3 items. contes/ and arbre/: ItemList with 3 Book items + BreadcrumbList. lexique, en-classe: BreadcrumbList. a-propos: AboutPage + Organization + BreadcrumbList. No `author` field on any of the 3 Book nodes. 404.html has none. |
| 11 | Content readable without JS | PASS | Visible text (script/style/svg stripped, noscript kept, head excluded): index 732 chars, arbre 413, contes 858, ti-kannot 1067, mila 849, mila-calebassier 1024, lexique 850, en-classe 2137, a-propos 1336, 404 about 500. Every page has a main heading and a summary sentence. arbre has a `<noscript>` block with h1, summary, links to the 3 tales. Before: 0 chars on 5 of 6 pages. |
| 12 | llms.txt | PASS | dist/llms.txt (2678 bytes): title, summary blockquote, sections Contes (3), Rubriques (6), Licence et attribution. Every origin URL it lists maps to an existing dist/<route>/index.html. No llms-full.txt (was absent before too). |
| 13 | Factual "about" answer block | PASS | a-propos/index.html static text holds an "En bref" block: Qui? (project of TiPunchLabs), Quoi? (tales in gcf and French, 3D flamboyant tree, lexicon), Pour qui? (children, families, primary classes of Guadeloupe), Licence CC BY-NC 4.0 with attribution rule, Contribuer links. Matches llms.txt. |
| 14 | Language markup | PASS | `<html lang="fr">` on all pages. `lang="gcf"` on Kréyòl elements: index 8, arbre 2, contes 7, ti-kannot 8, mila 7, mila-calebassier 7, lexique 11, en-classe 6, a-propos 7, 404 6. Before: 1 occurrence in total. |
| 15 | Heading structure | PASS | Exactly one h1 per page (10 of 10). h2 sections beneath; en-classe goes h1, h2, h3, h3, h2... with no skipped level. |
| 16 | Image alt texts | PARTIAL | Static `<img>` elements: the footer logo (brand/tipunchlabs-40.webp) and arbre's loader logo have `alt=""` (decorative, acceptable). The home hero still (`img.hero-still`, hero/tree-wide-1440.webp, the only meaningful picture in static HTML) also has `alt=""`, so it has no text alternative. og:image:alt is set to a description on all pages. Tale covers are not in static HTML. |

Remaining gaps:

- Home hero still `img.hero-still` has `alt=""`; it is the only content image in the static HTML.
- Descriptions of arbre (81), contes (70), lexique (59) and a-propos (78) are under 120 characters.
- One og:image (the tree scene) is shared by all 9 pages, including the 3 tale pages.
- Book JSON-LD has no `author` field (publisher only).
- sitemap.xml has no `<lastmod>`; no llms-full.txt.
- Not verifiable statically: that the host serves 404.html with an HTTP 404 status for unknown URLs, and the Kréyòl wording itself.

PASS 15 / PARTIAL 1 / FAIL 0
