import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();

/** Returns the no-restricted-imports messages ESLint reports for `code` placed at `filePath`. */
async function violations(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === "no-restricted-imports").map((m) => m.message);
}

describe("universe isolation", () => {
  it.each([
    ["src/books/ti-kannot/world/index.ts", 'import "../../zanba/book";'],
    ["src/books/ti-kannot/book.ts", 'import "@books/zanba/book";'],
    ["src/books/ti-kannot/book.ts", 'import "@app/registry";'],
    ["src/app/reader.ts", 'import "../site/links";'],
    ["src/app/story/parse.ts", 'import "../../books/ti-kannot/book";'],
    ["src/shared/math.ts", 'import "@app/contract";'],
    ["src/site/tales.ts", 'import "@books/ti-kannot/book";'],
    ["src/site/pages/home.ts", 'import "../../books/ti-kannot/book";'],
  ])("%s rejects %s", async (file, code) => {
    expect(await violations(file, code)).not.toHaveLength(0);
  });

  it.each([
    ["src/books/ti-kannot/world/index.ts", 'import "../staging";'],
    ["src/books/ti-kannot/world/index.ts", 'import "@shared/three/stage";'],
    ["src/app/reader.ts", 'import "./contract";'],
    ["src/site/tales.ts", 'import "@app/registry";'],
  ])("%s allows %s", async (file, code) => {
    expect(await violations(file, code)).toHaveLength(0);
  });
});
