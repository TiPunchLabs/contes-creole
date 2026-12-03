# Audit of dist-before (static, no JavaScript)

Folder: scratchpad/dist-before. Root contains only: index.html, arbre/, contes/, lexique/, en-classe/, a-propos/, assets/, hero/, brand/. No other root file exists (no 404.html, robots.txt, sitemap.xml, llms.txt, favicon.ico, manifest).

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Favicon set | FAIL | No favicon.ico, PNG icons, apple-touch-icon or manifest in the root listing; no `<link rel="icon">` in any of the 6 pages (grep count 0). |
| 2 | 404 page | FAIL | No 404.html at root. |
| 3 | Unique title per page | PASS | index: "Pyébwa a Konesans — Kont Gwadloup"; arbre: "L'arbre des contes — Pyébwa a Konesans"; contes: "Bibliothèque de contes — Pyébwa a Konesans"; lexique: "Lexique et proverbes — Pyébwa a Konesans"; en-classe: "Les contes des classes — Pyébwa a Konesans"; a-propos: "À propos du projet — Pyébwa a Konesans". All distinct. |
| 4 | Unique meta description per page | PASS | All present and distinct. Lengths (chars): index 142, arbre 81, contes 70, lexique 59, en-classe 127, a-propos 78. Several are short (under 120). |
| 5 | Canonical | FAIL | No `rel="canonical"` in any page. |
| 6 | Open Graph | FAIL | No og:* tag in any page (grep count 0). |
| 7 | Twitter card | FAIL | No twitter:* tag in any page. |
| 8 | robots.txt / Sitemap line | FAIL | File absent. |
| 9 | sitemap.xml | FAIL | File absent. |
| 10 | JSON-LD | FAIL | No `application/ld+json` in any of the 6 pages. |
| 11 | Content readable without JS | FAIL | Visible body text outside script/style/noscript: index 0, contes 0, lexique 0, en-classe 0, a-propos 0 chars (body is only `<div id="page"></div>`); arbre 37 chars ("tipunchlabs ka prézanté kont gwadloup", loader splash). No main heading and no summary on any page; no `<noscript>` fallback anywhere. Only the meta description carries a summary. |
| 12 | llms.txt | FAIL | File absent (also no llms-full.txt). |
| 13 | Factual "about" answer block | FAIL | a-propos/index.html body is empty (0 chars); no who/what/for whom/licence text in any static HTML. Only meta descriptions hint at it. |
| 14 | Language markup | PARTIAL | `<html lang="fr">` on all pages (arbre also has class tree-page). `lang="gcf"` appears once, in the arbre loader splash. No Kréyòl passages marked elsewhere (no static text). |
| 15 | Heading structure | FAIL | No h1-h6 in any static page. |
| 16 | Image alt texts | FAIL | The only `<img>` in static bodies is arbre's loader logo with `alt=""` (decorative). Hero images (hero/*.webp, *.avif) and covers are not referenced by static HTML; nothing meaningful to alt. |

Checklist used: the aeo-audit skill was invoked (its 6 axes: llms.txt, JSON-LD, semantic HTML, structured content, meta/OG, crawlability), but it generates a project-root AEO-AUDIT.md and a weighted score, which was out of scope (read-only, scratchpad only). The 16-item list from the task was used as the actual checklist; the skill's axes were mapped onto it.

PASS 2 / PARTIAL 1 / FAIL 13
