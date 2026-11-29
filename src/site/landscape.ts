import { character, type CharacterPicture } from "./characters";

/** A soft cloud: rounds melting into one another, lit from above. */
const cloud = (x: number, y: number, s: number, opacity: number): string =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="url(#l-cloud)" opacity="${opacity}" filter="url(#l-soft)"><circle cx="0" cy="6" r="24"/><circle cx="34" cy="-12" r="34"/><circle cx="78" cy="-2" r="28"/><circle cx="112" cy="8" r="20"/><rect x="-22" y="4" width="152" height="26" rx="13"/></g>`;

/**
 * The foot of a section page's head, in a 1440 × 300 view: rounded mornes and hills in soft
 * shaded planes, each lighter at its crest, under two clouds; the colours of the tree scene.
 */
const BAND = `
  <defs>
    <linearGradient id="l-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3dbe0"/></linearGradient>
    <linearGradient id="l-morne" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8bccb"/><stop offset="1" stop-color="#b79aae"/></linearGradient>
    <linearGradient id="l-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3cf93"/><stop offset="1" stop-color="#9aae68"/></linearGradient>
    <linearGradient id="l-lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3c47a"/><stop offset="1" stop-color="#8a9a49"/></linearGradient>
    <filter id="l-soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>
  </defs>
  ${cloud(160, 60, 1.1, 0.85)}${cloud(640, 34, 0.8, 0.7)}${cloud(1180, 74, 1.2, 0.8)}
  <path d="M0 196C130 132 240 96 350 136C440 70 540 46 660 126C780 70 920 62 1030 134C1160 84 1310 78 1440 150V300H0Z" fill="url(#l-morne)"/>
  <path d="M0 208C190 150 390 154 590 196C790 146 1030 140 1230 188C1340 168 1400 172 1440 180V300H0Z" fill="url(#l-hill)"/>
  <path d="M0 246C290 212 650 216 970 234C1190 224 1370 230 1440 236V300H0Z" fill="url(#l-lawn)"/>`;

/** Which pictures guide a section page; both characters where none is named. */
const GUIDES: Record<string, readonly CharacterPicture[]> = {
  contes: ["lapen-hello"],
  lexique: ["zanba-cheer"],
};
const BOTH: readonly CharacterPicture[] = ["zanba-hello", "lapen-hello"];

/**
 * The scene at the foot of a section page's head: the layered landscape as a band, and the
 * section's guide (Konpè Lapen, Konpè Zanba, or both) standing on its lawn. Decorative.
 */
export function sectionScene(sectionId: string): string {
  const guides = GUIDES[sectionId] ?? BOTH;
  return `
    <div class="section-scene" aria-hidden="true">
      <svg class="landscape" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice">${BAND}</svg>
      <div class="section-cast">${guides.map((name) => character(name, "(max-width: 720px) 130px, 240px", true)).join("")}</div>
    </div>`;
}

/** The foot of the lawn where a cream clearing opens in it: rounded mounds of the page below. */
export function clearingEdge(): string {
  return `<svg class="clearing-edge" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46C150 16 330 12 520 38C720 8 960 4 1160 34C1280 22 1380 24 1440 30V80H0Z"/></svg>`;
}

/** The lawn's rounded edge over the earth band that follows the page. */
export function lawnEdge(): string {
  return `<svg class="lawn-edge" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="l-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3c47a"/><stop offset="1" stop-color="#7f9142"/></linearGradient></defs><path d="M0 30C180 4 380 6 600 26C820 2 1060 0 1260 22C1340 14 1400 16 1440 20V70H0Z" fill="url(#l-edge)"/></svg>`;
}
