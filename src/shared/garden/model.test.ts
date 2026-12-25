import { gzipSync, strToU8 } from "three/addons/libs/fflate.module.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unpack } from "./model";

const TEXT = "glTF and a long, long, long, long tail";
const plain = (): ArrayBuffer => new TextEncoder().encode(TEXT).slice().buffer;
const packed = (): ArrayBuffer => new Uint8Array(gzipSync(strToU8(TEXT))).buffer;
const read = (file: ArrayBuffer): string => new TextDecoder().decode(file);

describe("a model's file", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is left as it is when it is not packed", async () => {
    const file = plain();
    expect(await unpack(file)).toBe(file);
  });

  it("is unpacked by the browser", async () => {
    expect(read(await unpack(packed()))).toBe(TEXT);
  });

  it("is unpacked by the page in a browser that cannot", async () => {
    vi.stubGlobal("DecompressionStream", undefined);
    expect(read(await unpack(packed()))).toBe(TEXT);
  });
});
