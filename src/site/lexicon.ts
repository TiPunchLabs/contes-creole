import rawProverbs from "../../content/lexique/proverbes.yaml";
import rawWords from "../../content/lexique/mots.yaml";
import { meaningLang, readProverbs, readWords, type Proverb, type Word } from "./lexicon-content";

export { meaningLang, readProverbs, readWords, type Proverb, type Word };

/**
 * The lexicon's words, from `content/lexique/mots.yaml` (hand-edited: see the README beside it).
 * The first is the one the page puts forward.
 */
export const WORDS: readonly Word[] = readWords(rawWords);

/**
 * The proverbs, from `content/lexique/proverbes.yaml`: the Kréyòl in the owner's own letters,
 * shown as written.
 */
export const PROVERBS: readonly Proverb[] = readProverbs(rawProverbs);
