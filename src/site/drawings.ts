/**
 * The line drawings of the site pages, after the owner's mockups: light inline SVG in navy ink
 * (`currentColor`) with touches of the accent colour. All decorative.
 */
const svg = (name: string, box: string, body: string): string =>
  `<svg class="drawing drawing-${name}" viewBox="${box}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const RED = 'stroke="var(--rouge)"';

/** Three spark strokes beside a block. */
export const SPARKS = svg("sparks", "0 0 46 44", '<path d="M6 6l8 12M24 3l-2 14M42 14 30 23"/>');

/** The magnifier of a search field. */
export const ICON_SEARCH = `<svg class="icon-search" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M17 17l6 6"/></svg>`;

/** A checked box of the notebook. */
export const CHECK = `<svg class="drawing-check" width="44" height="44" viewBox="0 0 44 44" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="30" height="30" rx="5" fill="var(--carte)" stroke="currentColor"/><path d="M11 22l8 9L40 5" ${RED} stroke-width="4.4"/></svg>`;

/** The stroke under a sentence. */
export const UNDERLINE = `<svg class="drawing-underline" viewBox="0 0 240 16" fill="none" ${RED} stroke-width="4" stroke-linecap="round" aria-hidden="true" preserveAspectRatio="none"><path d="M4 12C60 4 150 2 236 8"/></svg>`;

const BOAT = svg(
  "boat",
  "0 0 220 80",
  '<path d="M34 22Q110 40 190 8Q180 46 132 52H84Q50 50 34 22Z"/><path d="M8 58q14-9 28 0t28 0 28 0 28 0 28 0 28 0 28 0"/><path d="M36 72q14-8 28 0t28 0 28 0 28 0 28 0"/>',
);

const SHELL = svg(
  "shell",
  "0 0 230 150",
  `<path d="M14 122C40 120 64 104 84 78C100 56 128 40 160 34C176 20 196 14 216 12C210 24 204 28 198 32C206 38 204 46 194 50C198 60 192 68 180 70C176 100 140 132 80 134C50 134 28 130 14 122Z" fill="var(--carte)"/><path d="M150 40C160 50 162 64 156 78M172 30C180 38 182 48 178 58M192 22C196 28 197 34 195 40"/><path d="M70 118C84 92 120 80 158 88C146 112 110 126 70 118Z"/><path d="M92 112C104 98 124 92 142 94M84 118C102 116 120 112 134 104" stroke-width="2"/><path d="M34 144H170" stroke-width="2"/>`,
);

const CALABASH = svg(
  "calabash",
  "0 0 230 150",
  `<path d="M142 50C152 22 184 8 214 6C208 36 186 54 152 62Z" fill="var(--carte)"/><path d="M148 56L214 6"/><path d="M150 78C178 66 204 74 218 92C194 102 168 98 150 88Z" fill="var(--carte)"/><path d="M154 84L218 92"/><path d="M14 84C14 18 156 18 156 84C156 144 14 144 14 84Z" fill="var(--carte)"/><ellipse cx="85" cy="50" rx="46" ry="13"/><path d="M46 52C62 60 108 60 124 52" stroke-width="2"/><path d="M34 92h.1M50 112h.1M74 104h.1M96 120h.1M120 108h.1M138 90h.1M60 86h.1M104 90h.1M82 126h.1" stroke-width="3.4"/>`,
);

const LEAF = svg(
  "leaf",
  "0 0 230 130",
  '<path d="M24 108C40 40 120 14 208 16C202 86 130 126 24 108Z" fill="var(--carte)"/><path d="M24 108C80 80 140 50 208 16M70 86l-6-26M106 68l-4-28M142 50l-2-24M84 80l30 8M122 62l32 6"/>',
);

/** The drawing of a tale, by its id; a leaf of the tree for a tale without its own. */
const TALE_DRAWINGS: Record<string, string> = {
  "ti-kannot": BOAT,
  mila: SHELL,
  "mila-calebassier": CALABASH,
};

/** The line drawing that stands for a tale in the library. */
export function taleDrawing(id: string): string {
  return TALE_DRAWINGS[id] ?? LEAF;
}

/** A fountain pen writing a line, on the notebook's left page. */
export const PEN = svg(
  "pen",
  "0 0 250 160",
  `<g transform="translate(18 8) rotate(36)"><rect x="0" y="0" width="118" height="30" rx="15" fill="var(--carte)"/><path d="M40 0v30M118 4l44 11-44 11Z" fill="var(--carte)"/><path d="M134 15h28"/><path d="M10 -8H78q10 0 10 8" /></g><path d="M141 122c12 12 24-12 38-2s16 10 30 0 20-4 28 2"/><path d="M178 84l8-12M190 96l14-8M194 110l16-2" stroke-width="2.6"/>`,
);

/** A corrected sheet and its pencil, on the about page. */
export const SHEET = svg(
  "sheet",
  "0 0 260 230",
  `<rect x="38" y="34" width="150" height="180" rx="8" transform="rotate(-6 113 124)" fill="var(--peche-forte)"/><rect x="50" y="22" width="150" height="184" rx="8" transform="rotate(5 125 114)" fill="var(--carte)"/><g transform="rotate(5 125 114)" stroke="#b9b6c4" stroke-width="5"><path d="M70 52h110M70 74h20M150 74h30M70 96h110M70 118h40M132 118h30M70 140h110M70 162h50M70 184h110"/></g><g transform="rotate(5 125 114)" ${RED}><ellipse cx="118" cy="74" rx="24" ry="10"/><path d="M114 124l7-9 7 9M128 164c6-6 10 6 16 0s10 6 16 0 10 6 16 0"/></g><g transform="translate(244 78) rotate(124)"><path d="M0-9H78L98 0 78 9H0Z" fill="var(--rouge)"/><path d="M78-9L98 0 78 9Z" fill="var(--carte)"/><path d="M0-9h-12v18h12" fill="var(--peche)"/></g><path d="M214 18l8-14M228 30l14-10M234 46l16-4" stroke-width="2.6"/>`,
);
