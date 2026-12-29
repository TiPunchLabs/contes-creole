# Visual validation

Hardware GPU, headless Chrome; phone and landscape are emulations. `capture.mjs` drives the page's clock; `../marchande-vents-performance/scripts/diff.py` counts pixels whose largest channel differs by more than 24.

- Pages 1 to 12, phone, desktop, landscape: 36 pictures.
- Published against itself: 9 identical, median 1.7 percent of pixels, maximum 28 percent (underwater pages, fish) (`traces/diff-published-vs-itself.json`).
- Published against final: 16 identical, median 0.8 percent, maximum 27 percent (`traces/diff-stills.json`). These counts prove nothing on the underwater pages, which differ from themselves as much: they were judged by eye. Desktop shadows are a real difference.
- Seen by eye: nothing missing. Desktop shadows are present in the final pictures (pages 5 and 11) and absent from the published ones: `captures/published-left-vs-final-right-desktop.jpg`, `captures/published-top-vs-final-bottom-phone.jpg`.
- Turn from page 7 to 8 at 5 images/s: `captures/turn-p7-p8-5fps.jpg` (published above, final below). Mila framed, fish with her, the camera further along in the final build.
