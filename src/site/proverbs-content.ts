/*
 * Reading and checking the proverbs' content file (`content/lexique/proverbes.yaml`). Kept apart
 * from proverbs.ts, which imports the file itself, so the build (vite.config.ts) can check a file
 * as it parses it.
 */

import type { Lang } from "../app/contract.ts";

/** The languages the Kréyòl is explained in. */
export type MeaningLang = Exclude<Lang, "gcf">;

/** The one language a page in `lang` explains the Kréyòl in: its own, French for a page in Kréyòl. */
export const meaningLang = (lang: Lang): MeaningLang => (lang === "gcf" ? "fr" : lang);

/** A Kréyòl proverb, what it says word for word in each language, and what it means. */
export interface Proverb {
  gcf: string;
  literal: Record<MeaningLang, string>;
  moral: Record<MeaningLang, string>;
}

/**
 * Reads a content file (`content/lexique/*.yaml`, parsed at build time): a list of
 * entries, each with exactly the `fields` asked for, as non-empty texts, no entry twice (same
 * first field, case and surrounding spaces aside). Throws, naming the file and the entry, on
 * anything else: a faulty file stops the build rather than reaching the page.
 */
export function readEntries<Field extends string>(
  raw: unknown,
  file: string,
  fields: readonly Field[],
): Record<Field, string>[] {
  if (!Array.isArray(raw)) throw new Error(`${file}: a list of entries is expected`);
  const seen = new Set<string>();
  return raw.map((item: unknown, index) => {
    const at = `${file}, entry ${index + 1}`;
    if (typeof item !== "object" || item === null || Array.isArray(item))
      throw new Error(`${at}: fields ${fields.join(", ")} are expected`);
    const given = item as Record<string, unknown>;
    const unknown = Object.keys(given).filter(
      (key) => !(fields as readonly string[]).includes(key),
    );
    if (unknown.length) throw new Error(`${at}: unknown field ${unknown.join(", ")}`);
    const entry = {} as Record<Field, string>;
    for (const field of fields) {
      const value = given[field];
      if (typeof value !== "string" || !value.trim())
        throw new Error(`${at}: « ${field} » is missing or empty`);
      entry[field] = value.trim();
    }
    const key = entry[fields[0]].toLocaleLowerCase("fr");
    if (seen.has(key)) throw new Error(`${at}: « ${entry[fields[0]]} » is there twice`);
    seen.add(key);
    return entry;
  });
}

/** The proverbs of a `proverbes.yaml` content. */
export function readProverbs(raw: unknown, file = "content/lexique/proverbes.yaml"): Proverb[] {
  return readEntries(raw, file, [
    "kreyol",
    "litteral",
    "morale",
    "litteral_anglais",
    "morale_anglais",
    "litteral_espagnol",
    "morale_espagnol",
  ]).map((entry) => ({
    gcf: entry.kreyol,
    literal: { fr: entry.litteral, en: entry.litteral_anglais, es: entry.litteral_espagnol },
    moral: { fr: entry.morale, en: entry.morale_anglais, es: entry.morale_espagnol },
  }));
}

/** Checks the parsed file of the proverbs; other files are not this module's. */
export function checkProverbsFile(id: string, raw: unknown): void {
  const file = /content\/lexique\/proverbes\.ya?ml$/.exec(id);
  if (file) readProverbs(raw, file[0]);
}
