/** Everyone who appears in the tale. */
export const NAMES = [
  "mila",
  "yaya",
  "cousin",
  "jo",
  "lise",
  "player",
  "boy",
  "tall",
  "small",
  "guest",
  "neighbour",
  "friend",
] as const;
export type Name = (typeof NAMES)[number];

/** Size of each against the adult measures (1 is 1.60 m tall); Mila has her own build. */
export const SIZE: Record<Exclude<Name, "mila">, number> = {
  yaya: 0.985,
  cousin: 1.07,
  jo: 1.05,
  lise: 1,
  player: 1.08,
  boy: 0.76,
  tall: 0.86,
  small: 0.66,
  guest: 0.71,
  neighbour: 1.02,
  friend: 1.1,
};
