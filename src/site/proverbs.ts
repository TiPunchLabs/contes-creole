import rawProverbs from "../../content/lexique/proverbes.yaml";
import { meaningLang, readProverbs, type Proverb } from "./proverbs-content";

export { meaningLang, readProverbs, type Proverb };

/**
 * The proverbs, from `content/lexique/proverbes.yaml` (hand-edited: see the README beside it): the
 * Kréyòl in the owner's own letters, shown as written.
 */
export const PROVERBS: readonly Proverb[] = readProverbs(rawProverbs);
