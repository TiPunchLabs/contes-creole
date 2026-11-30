/** A Kréyòl word of the lexicon and its French meaning. */
export interface Word {
  gcf: string;
  fr: string;
}

/**
 * The lexicon's words, as the owner's mockup gives them. The first is the one the page puts
 * forward. More come with the owner's own list.
 */
export const WORDS: readonly Word[] = [
  { gcf: "fèy", fr: "feuille" },
  { gcf: "kont", fr: "conte" },
  { gcf: "pyébwa", fr: "arbre" },
];

/** A proverb and its French meaning; none is published yet. */
export const PROVERBS: readonly Word[] = [];
