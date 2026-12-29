# Performance of « Mila et le lambi » (`mila`)

## 1. Summary

Verdict: PARTIAL. What can be checked on this computer is done. A real Android phone was not available.

- Page turns keep their pace on a slow screen: at 5 images/s a turn took 17.8 s, now 4.6 s, as at 60.
- The speed trial no longer judges the device on pictures drawn at a lowered pace, and the 1.1 s first picture (compilation) counts for 0.25 s only. Before, that single picture raised the mean from 33 to 46 ms and the emulated phone lost the brush.
- Emulated phone: the full picture (level 2) is now kept, at 30 images/s, with lower GPU time (4.9 to 3.9 ms page 1, 6.2 to 5.0 ms page 2, 4.3 to 3.0 ms page 5). On a real phone this costs more than a picture without the brush would.
- Desktop: full picture and shadows kept (level 2, published level 1). GPU time about equal: no gain or loss can be claimed. CPU unchanged.

## 2. Environment and limits

RTX 4060 laptop, NVIDIA 580.196.11, Chrome 159 headless on the hardware GPU, `vite build` served by `vite preview`, profiles of `../marchande-vents-performance/scripts/profiles.mjs`.

- « phone » is an emulation on the desktop GPU and CPU, never an Android test.
- `mesures-avant.json` and `mesures-apres.json` cover pages 1 to 11, one repetition; page 12 was not measured. A later run with page 12 was discarded: another program (Blender) was using the GPU.
- GPU claims rest on `mesures-alternees.json` (2 repetitions, builds taking turns, pages 1, 2, 5), taken with the final code. Sizes are uncertain by about 1 ms.
- `mesures-apres.json` was taken before the stall fix: its draw calls hold, its quality levels do not.

## 3. Revision

Reference: `main` at `5e67ef7`. Branch `feat/mila-performance`. Only `src/books/mila/world/scene.ts` changes.

## 4. Changes

- Anti-aliasing is kept on the only target the scene is drawn into.
- The sky is drawn after the solid things, at the far plane.
- The page wash is computed only while a page turns.
- A paused world is drawn at the lower pace.
- The speed trial leaves out paused, covered and first pictures, caps a stall at 0.25 s; only an underwater picture ends it early.
- Moves, camera and wash advance by the time really seen (0.25 s at most a picture); steps and shoal follow.

## 5. Measures

GPU ms, mean of 2, published / final (`mesures-alternees.json`). Quality level: phone 1 / 2, desktop 1 / 2.

| Page | Phone     | Desktop   |
| ---- | --------- | --------- |
| 1    | 4.9 / 3.9 | 4.7 / 4.1 |
| 2    | 6.2 / 5.0 | 5.2 / 4.1 |
| 5    | 4.3 / 3.0 | 3.7 / 4.3 |

Desktop repetitions differ by up to 1.4 ms, as much as the builds do. An earlier 3-repetition series, before the stall fix, gave 4.5 / 3.9, 4.5 / 4.0 and 3.5 / 2.5.

Draw calls are the same in both builds (pages 1 to 11). CPU: phone 2.1 to 2.7 ms, desktop 3.2 to 3.9 ms in both.

## 6. Visual comparison

See `validation-visuelle.md`. The visible changes: shadows stay on desktop, and the brush stays on the phone.

## 7. Checks

See `traces/qa-summary.txt`. `WEBGL_multi_draw` does not apply: the tale uses no batched mesh.

## 8. Unverified, remaining

- Any real Android or iOS device, Firefox, Safari, motion watched by a person.
- Leak check on the mobile viewport; `qa/mila-nav.mjs`, `mila-lang.mjs`, `mila-motion.mjs` not run (interface and gestures unchanged).
- One slow-turn capture came out black on the final build while video memory was almost full; two later runs were normal.

## 9. Reproduce

`scripts/measure.mjs`, `alternate.mjs`, `behaviour.mjs`, `capture.mjs`, `midturn.mjs`: usage at the top of each file.
