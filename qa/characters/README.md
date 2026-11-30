# Konpè Lapen and Konpè Zanba: pictures kept aside

Renders of the two characters' 3D models (`src/tree/scene/critters/`), made by `qa/characters.mjs`
through the viewer in this folder (`index.html`, `view.js`).

No page of the site shows them since revision R4 (the owner's mockups have no character), so they
are kept here, outside the published site, until the owner decides what becomes of them:

- `pictures/`: four poses, AVIF and WebP, 240 / 480 / 720 px wide (they were `public/characters/`);
- `site/characters.ts`, `site/character-pictures.ts`: the site module that drew them as guides
  (they were in `src/site/`).

To show them on a page again: move `pictures/` back to `public/characters/` and the two modules back
to `src/site/`, and point `OUT` and `MANIFEST` of `qa/characters.mjs` there.
