# Visual check of `mila-calebassier`

Published build (`61aeb0f`) against the final one, same virtual clock, canvas only, hardware GPU.

| Series                      | Pictures                                | Result                                                   | Control (published against itself) |
| --------------------------- | --------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| Still (reduced motion)      | 36: 12 pages; phone, landscape, desktop | 27 identical, no visibly differing pixel (mean ≤ 0.0004) | 36 identical                       |
| In motion, 0.4, 1.6 and 4 s | 36: pages 1 to 6; phone, desktop        | 35 identical, 1 at mean 0.0001, no visible pixel         | 36 identical                       |

- Traces: `traces/diff-still*.json`, `traces/diff-motion*.json`.
- Boards, published on top and final below: `captures/`.
- Pages 7 to 12 in motion were not captured.
- Motion was not watched by a person.
