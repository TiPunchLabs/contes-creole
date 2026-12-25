// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { coveredFps, coverWorld, EASY_FPS, FULL_FPS, isDue } from "./pace";

it("draws nothing behind the clouds, little through them, then as before", () => {
  const layer = document.createElement("div");
  const canvas = layer.appendChild(document.createElement("canvas"));
  coverWorld(layer, "hidden");
  expect(isDue(10_000, coveredFps(canvas, FULL_FPS))).toBe(false);
  coverWorld(layer, "easy");
  expect(coveredFps(canvas, FULL_FPS)).toBe(EASY_FPS);
  coverWorld(layer, null);
  expect(coveredFps(canvas, FULL_FPS)).toBe(FULL_FPS);
});
