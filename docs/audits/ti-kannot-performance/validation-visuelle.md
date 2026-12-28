# Visual and functional validation

Hardware GPU, headless Chrome; phone and landscape are emulations. `capture.mjs` drives the page's clock; `diff.py` counts pixels whose largest channel differs by more than 24. With `CANVAS_ONLY=1` the interface is hidden during the screenshot, because the reading card fades on the real clock and made otherwise equal pictures differ.

## Pictures

Pages 1-12 on phone portrait, phone landscape and desktop.

- Reference against itself: 36 stills and 180 moving pictures, all identical (`traces/diff-*-reference-vs-itself.json`).
- Published against final, motion off, 1.6 s: at most 0.002 percent of pixels (`traces/diff-still-published-vs-final.json`).
- Reference against final, moving, at 0.4, 1.6, 4, 7 and 14 s: at most 0.97 percent, only page 1 at 0.4 and 1.6 s, while the camera glides; from 4 s on at most 0.003 percent (`traces/diff-motion.json`). The first picture drawn after the way in now carries no story time, so page 1 runs one tick behind.
- This covers the draw order of sky and sea and the skipped wash noise.

## What the captures do not show

The clock of a captured page stands still while it loads, so the published build's speed trial does not fire there: captured published pictures have the full quality. What phone readers of the published site actually see is shown by real-clock pictures in `captures/phone-published-vs-final-p1.jpg` and `-p4.jpg`: published on the left (no shadows, 0.75 density), final on the right.

## Behaviour checks

`scripts/lifecycle.mjs`: all pass on the final build (`traces/lifecycle.json`):

- page turn at 60, 30, 20, 10 and 5 images/s: camera in place after 2.4 s, paper dry after 1.8 s;
- speed trial: full picture at 60 and 30 images/s and after a real load, reduced picture at 20 and 10;
- background (virtual clock and simulated `visibilitychange`), resize, rapid turns, text hidden and shown, language change, leaving and reopening three times, reduced motion over 12 pages, clean console.

The published build fails four of them: the pace at 10 and 5 images/s, the full picture after a real load, and the background turn (`traces/lifecycle-baseline.json`).

## QA scripts of the tale, published and final builds

- `qa/tk-turn.mjs`: no errors on both.
- `qa/tkp.mjs`: 34 of 36 on both; the two failures, "way back to the library" for the tale on desktop and mobile, exist on the published build and were not addressed.
- `qa/tk-reading.mjs`: see `traces/qa-summary.txt`.

## Code checks

See `traces/qa-summary.txt`.

## Not verified

- Any real Android or iOS device, Firefox, Safari.
- Motion watched by a person in real time.
- Sound (unchanged by this work).
