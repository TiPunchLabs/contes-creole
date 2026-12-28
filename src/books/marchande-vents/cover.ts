import type { CoverDesign, OpeningPicture } from "@app/contract";
import small from "./cover/360.webp";
import large from "./cover/720.webp";
import tall from "./opening/tall.webp";
import wide from "./opening/wide.webp";

/** Apricot wall, one tied bag of wind afloat over the tiles of the stall (owner's picture, art/editions/). */
export const cover: CoverDesign = {
  cloth: "#ee8a58",
  ink: "#2e1406",
  lettering: "brush",
  art: [
    { width: 360, url: small },
    { width: 720, url: large },
  ],
  title: { left: 6, top: 7.5, width: 88, size: 14, tilt: -2 },
};

/** The tale's first scene, taken from its own world by qa/openings.mjs. */
export const opening: OpeningPicture = { wide, tall };
