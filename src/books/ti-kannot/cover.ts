import type { CoverDesign, OpeningPicture } from "@app/contract";
import small from "./cover/360.webp";
import large from "./cover/720.webp";
import tall from "./opening/tall.webp";
import wide from "./opening/wide.webp";

/** Écru linen, brick hand lettering, Ti Kannot and Gwo Rako in ink (art/editions/). */
export const cover: CoverDesign = {
  cloth: "#ecdfcd",
  ink: "#a5341c",
  lettering: "brush",
  art: [
    { width: 360, url: small },
    { width: 720, url: large },
  ],
  title: { left: 9, top: 8.5, width: 86, size: 19, tilt: -4 },
};

/** The tale's first scene, taken from its own world by qa/openings.mjs. */
export const opening: OpeningPicture = { wide, tall };
