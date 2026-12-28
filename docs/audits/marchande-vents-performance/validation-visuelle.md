# Visual validation

Method: `scripts/capture.mjs` drives the page's clock, so old and new builds show the same instants; `scripts/diff.py` counts pixels whose largest channel differs by more than 24. Hardware GPU, headless Chrome; phone and landscape are emulations. Full picture sets are not stored; numbers are in `traces/`, samples in `captures/` (before, after, difference amplified 6 times).

## Controlled

- Pages 1-12, phone portrait, phone landscape, desktop, at 0.4, 1.6, 4, 7, 10, 14 and 20 s after the turn (252 pictures each build).
  - Old build against itself: 227 identical, at most 1.1 percent (`diff-baseline-vs-itself.json`).
  - Old against new: median 0.03 percent, at most 8.3 percent (desktop page 11) (`diff-motion.json`).
  - Cause of the larger values: the new build keeps the time the old one dropped on the frame that ends an action, which shifts later drawn frames by 1/60 s. A temporary build with the old rule gives at most 0.16 percent on desktop; what remains up to 1.4 percent is in mid-turn pictures, mostly the reading card's CSS fade (`diff-motion-old-carry.json`, `captures/motion-desktop-p11-t4*.jpg`).
- Pages 1-12, three screens, motion off (nothing moves): at most 0.16 percent (`diff-reduced-motion.json`, `captures/still-*.jpg`). This isolates culling, batching, vegetation and post-processing.
- Without `WEBGL_multi_draw`, phone, motion off: at most 0.16 percent (`diff-no-multidraw.json`).
- Other tales using the shared changes, phone and desktop, motion off: `mila-calebassier` at most 0.03 percent, `mila-nwel` 0.
- Vegetation: distant leaves differ by isolated edge pixels; silhouettes, colours and density match to the eye on pages 3, 7, 8 and 9.
- Turns forward and back, rapid turns, resize during a turn, hidden and shown text, language change, reduced motion, leave and reopen: `lifecycle.json`, `vents-results.json`.
- Characters: contacts clean on 12 pages; close portraits of Naïla, the seller, the mother and Mila match.
  - One old-build portrait of the seller showed a grey face once; three repeats of each build did not reproduce it.

## Not verified

- Any real Android or iOS device.
- Animation watched by a person in real time; comparisons are by still instants along each page.
- Change levels of detail: none exist at run time, so nothing can pop.
- Shadows were compared only through the whole picture, not isolated.
- Firefox, Safari.
