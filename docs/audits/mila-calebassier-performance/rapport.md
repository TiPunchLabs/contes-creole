# Performance of « Mila et le calebassier magique » (`mila-calebassier`)

## 1. Summary

Verdict: PARTIAL. What can be checked on this computer is done. A real Android phone was not available.

- The story keeps its pace on a slow screen: page 2 settles after 10.8 s at 5 images/s, against 42.2 s before, and 10.6 s at 60.
- CPU: a small gain. With the processor slowed 4 times (emulated phone), 0.6 to 1.0 ms less per picture on pages 1, 6 and 9, lower in all 12 alternating pairs.
- GPU: no gain or loss.
- No visual change seen.

## 2. Environment and limits

RTX 4060 laptop, NVIDIA 580.196.11, Chrome 159 headless on the hardware GPU, `vite build` served by `vite preview`, profiles of `../marchande-vents-performance/scripts/profiles.mjs`.

- « phone » is an emulation on the desktop GPU and CPU, never an Android test.
- `mesures-avant.json` and `mesures-apres.json` cover the 12 pages, one repetition, the two builds one after the other. Their draw calls hold. Their GPU columns cannot be compared: they show the phone slower on most pages, which the alternating runs do not support (the GPU clock moves between series).
- CPU and GPU claims rest on the alternating runs (4 repetitions, builds taking turns): `mesures-alternees-cpu4.json` (processor slowed 4 times, pages 1, 6, 9) and `mesures-alternees-gpu.json` (no slowing, pages 1, 7, 8).

## 3. Revision

Reference: `main` at `61aeb0f`. Branch `feat/mila-calebassier-performance`. Changed: `world/index.ts`, `world/garden.ts`, `world/unshare.ts` (new, with its test), all under `src/books/mila-calebassier/`.

## 4. Causes and changes

- Clock: the page clock, the wash and the text shift advanced by the capped frame step (50 ms at most), so a slow screen slowed the story. They now advance by the time really passed (0.25 s at most a picture).
- Shader lookups: paints shared by skinned and still meshes made three.js look the program up at every switch, in the drawing and shadow passes (about 7.7 % of profile samples). The skinned meshes get their own copy of such a paint and their own shadow material. Shadow-pass lookups are gone.
- The set's matrices were updated twice a picture; the forced update is removed.
- The hill lights, seen from inside, are drawn in one pass instead of two.

## 5. Measures

CPU ms with the processor slowed 4 times, mean of 4, published / final. All runs at 30 images/s.

| Page | Published | Final |
| ---- | --------- | ----- |
| 1    | 11.1      | 10.5  |
| 6    | 8.5       | 7.5   |
| 9    | 8.1       | 7.3   |

GPU ms, no slowing, mean of 4, published / final. The same content varies by up to 2.7 ms between repetitions.

| Page | Phone     | Desktop   |
| ---- | --------- | --------- |
| 1    | 2.3 / 2.9 | 3.6 / 3.0 |
| 7    | 2.6 / 1.8 | 3.6 / 3.0 |
| 8    | 3.5 / 3.2 | 3.4 / 3.5 |

- One draw call less on each page.
- Desktop page 1 runs at about 45 images/s while its action plays, in both builds alike. The cause was not determined.
- An earlier CPU series, taken on a loaded machine, showed the final build at 20.5 and 21.9 images/s on page 1. The series kept here, on an idle machine, does not: 30 in the 8 page-1 runs.
- Disposal: 46 textures and 1109 buffers mounted in both builds; after disposal no buffer is left, 13 textures in both, and 2 programs (6 before).

## 6. Visual comparison

See `validation-visuelle.md`.

## 7. Checks

See `traces/qa-summary.txt`. `WEBGL_multi_draw`: not tested for this tale.

## 8. Unverified, remaining

- Any real Android or iOS device, Firefox, Safari, motion watched by a person.
- `qa/calebassier.mjs` `shots` mode was not run to completion; the capture comparison stands in for it.
- `qa/gestures.mjs` fails on this tale, identically on the published code.

## 9. Reproduce

`scripts/alternate.mjs`, `pace.mjs`, `disposal.mjs`; `../marchande-vents-performance/scripts/measure.mjs`, `capture.mjs`, `diff.py` with `TALE=mila-calebassier`.
