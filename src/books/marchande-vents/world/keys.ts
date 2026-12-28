import type { LightKey } from "@shared/garden/light";

export type KeyName = "market" | "summit" | "gorge" | "avenue" | "shore" | "stones" | "yard";

const day: LightKey = {
  top: "#4f8fd8",
  low: "#cfe6f4",
  cloud: "#ffffff",
  cloudK: 0.8,
  ambient: "#f6f3e6",
  hemiSky: "#dce9f4",
  hemiGround: "#b4a888",
  hemi: 0.72,
  sun: "#fff0d0",
  sunK: 0.72,
  sunFrom: [0.5, 0.72, 0.6],
  air: "#cfe0ea",
  airK: 0.004,
  hills: "#d0d8cc",
  hillLights: 0,
};

/** Daylight everywhere: one morning, and the colour of each place's air. */
export const KEYS: Record<KeyName, LightKey> = {
  market: { ...day, sunFrom: [-0.45, 0.74, 0.5], hemi: 0.78, hemiGround: "#b49c8c" },
  summit: { ...day, top: "#2f74cf", low: "#a9d2f2", cloudK: 0.42, airK: 0.0035 },
  gorge: {
    ...day,
    top: "#7fa8c4",
    low: "#dfeadf",
    hemiSky: "#cfe4d8",
    hemiGround: "#6f7a54",
    sun: "#f4f2d8",
    sunK: 0.62,
    air: "#a9c4b4",
    airK: 0.012,
  },
  avenue: { ...day, sunFrom: [-0.6, 0.6, 0.52], cloudK: 0.3 },
  shore: {
    ...day,
    top: "#2c7fd0",
    low: "#c2e6f4",
    sun: "#fff4da",
    sunFrom: [0.55, 0.7, 0.45],
    cloudK: 0.4,
  },
  stones: { ...day, top: "#6fa4d6", low: "#e4ecec", sunFrom: [-0.35, 0.8, 0.5], airK: 0.003 },
  // The morning light of the Cantique's last page, so that its courtyard is the same.
  yard: {
    top: "#a9c4dc",
    low: "#f4e6c4",
    cloud: "#fff3dc",
    cloudK: 0.85,
    ambient: "#f3f2df",
    hemiSky: "#dfe6e4",
    hemiGround: "#b4b48c",
    hemi: 0.8,
    sun: "#fff0cd",
    sunK: 0.6,
    sunFrom: [0.62, 0.7, 0.62],
    air: "#dfe4cd",
    airK: 0.011,
    hills: "#d0d8cc",
    hillLights: 0,
  },
};
