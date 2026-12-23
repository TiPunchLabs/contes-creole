import type { CoverDesign, OpeningPicture } from "@app/contract";
import small from "./cover/360.webp";
import large from "./cover/720.webp";
import tall from "./opening/tall.webp";
import wide from "./opening/wide.webp";

/** Deep blue cloth, the conch engraved in ivory on its sea (art/editions/). */
export const cover: CoverDesign = {
  cloth: "#143a63",
  ink: "#f4ead6",
  lettering: "serif",
  art: [
    { width: 360, url: small },
    { width: 720, url: large },
  ],
  title: { left: 9, top: 7.5, width: 86, size: 10.4 },
};

/** The tale's first scene, taken from its own world by qa/openings.mjs. */
export const opening: OpeningPicture = { wide, tall };
