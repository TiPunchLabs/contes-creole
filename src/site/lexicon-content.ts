/*
 * Reading and checking the lexicon's content files (`content/lexique/*.yaml`). Kept apart from
 * lexicon.ts, which imports the files themselves, so the build (vite.config.ts) can check a file
 * as it parses it.
 */

import type { Lang } from "../app/contract.ts";

/** The languages the Kréyòl is explained in. */
export type MeaningLang = Exclude<Lang, "gcf">;

/** The one language a page in `lang` explains the Kréyòl in: its own, French for a page in Kréyòl. */
export const meaningLang = (lang: Lang): MeaningLang => (lang === "gcf" ? "fr" : lang);

/** A Kréyòl word of the lexicon and what it means in each language. */
export interface Word extends Record<MeaningLang, string> {
  gcf: string;
}

/** A Kréyòl proverb, what it says word for word in each language, and what it means. */
export interface Proverb {
  gcf: string;
  literal: Record<MeaningLang, string>;
  moral: Record<MeaningLang, string>;
}

/**
 * Reads a content file of the lexicon (`content/lexique/*.yaml`, parsed at build time): a list of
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

/** The words of a `mots.yaml` content. */
export function readWords(raw: unknown, file = "content/lexique/mots.yaml"): Word[] {
  return readEntries(raw, file, ["kreyol", "francais", "anglais", "espagnol"]).map((entry) => ({
    gcf: entry.kreyol,
    fr: entry.francais,
    en: entry.anglais,
    es: entry.espagnol,
  }));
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

/** Checks a parsed content file of the lexicon by its name; other files are not this module's. */
export function checkLexiconFile(id: string, raw: unknown): void {
  const file = /content\/lexique\/(mots|proverbes)\.ya?ml$/.exec(id);
  if (file?.[1] === "mots") readWords(raw, file[0]);
  else if (file?.[1] === "proverbes") readProverbs(raw, file[0]);
}
