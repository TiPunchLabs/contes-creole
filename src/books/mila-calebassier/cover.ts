import type { CoverDesign, OpeningPicture } from "@app/contract";
import small from "./cover/360.webp";
import large from "./cover/720.webp";
import tall from "./opening/tall.webp";
import wide from "./opening/wide.webp";

/** Sage ground, calabashes on the old trunk in broad strokes (art/editions/). */
export const cover: CoverDesign = {
  cloth: "#a9b888",
  ink: "#3a2417",
  lettering: "brush",
  art: [
    { width: 360, url: small },
    { width: 720, url: large },
  ],
  title: { left: 8, top: 8, width: 64, size: 14, tilt: -4 },
};

/** The tale's first scene, taken from its own world by qa/openings.mjs. */
export const opening: OpeningPicture = { wide, tall };
