import type { CoverDesign, OpeningPicture } from "@app/contract";
import small from "./cover/360.webp";
import large from "./cover/720.webp";
import tall from "./opening/tall.webp";
import wide from "./opening/wide.webp";

/** Night ground: the thirteenth chair under the garland, the chacha waiting on it (art/editions/). */
export const cover: CoverDesign = {
  cloth: "#2f2f5c",
  ink: "#f6e3b4",
  lettering: "brush",
  art: [
    { width: 360, url: small },
    { width: 720, url: large },
  ],
  title: { left: 8, top: 7, width: 78, size: 14, tilt: -3 },
};

/** The tale's first scene, taken from its own world by qa/openings.mjs. */
export const opening: OpeningPicture = { wide, tall };
