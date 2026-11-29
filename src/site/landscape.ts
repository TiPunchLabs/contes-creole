/** How far each plane of the hero slides under the pointer, in pixels, from the sky to the foreground. */
export const DEPTHS = [6, 12, 18, 28, 46] as const;

/** View of the wide hero, and of the phone's, cropped on the flamboyant. */
const VIEW = { wide: "0 0 1440 900", phone: "740 -260 520 1160" };

const FLOWERS = `<g fill="#DB4F2C"><circle cx="860" cy="312" r="12"/><circle cx="920" cy="290" r="14"/><circle cx="980" cy="270" r="12"/><circle cx="1040" cy="282" r="14"/><circle cx="1100" cy="300" r="12"/><circle cx="1160" cy="316" r="13"/><circle cx="900" cy="340" r="11"/><circle cx="1060" cy="330" r="12"/><circle cx="1000" cy="300" r="13"/><circle cx="1130" cy="346" r="11"/><circle cx="820" cy="340" r="11"/><circle cx="1200" cy="340" r="10"/></g><g fill="#EE7A2E"><circle cx="890" cy="300" r="9"/><circle cx="950" cy="276" r="10"/><circle cx="1020" cy="262" r="9"/><circle cx="1080" cy="290" r="10"/><circle cx="1140" cy="306" r="9"/><circle cx="960" cy="330" r="9"/><circle cx="1180" cy="326" r="8"/></g>`;

const PALMS = `<g transform="translate(396 6)"><path d="M300 640C302 600 310 562 326 524" stroke="#8A6A4A" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#6F9447"><ellipse cx="300" cy="526" rx="40" ry="9" transform="rotate(20 300 526)"/><ellipse cx="352" cy="524" rx="40" ry="9" transform="rotate(-20 352 524)"/><ellipse cx="326" cy="506" rx="9" ry="28"/></g></g><path d="M1300 620C1298 584 1290 552 1276 520" stroke="#8A6A4A" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#6F9447"><ellipse cx="1252" cy="522" rx="36" ry="8" transform="rotate(20 1252 522)"/><ellipse cx="1300" cy="520" rx="36" ry="8" transform="rotate(-20 1300 520)"/><ellipse cx="1276" cy="504" rx="8" ry="24"/></g>`;

const TREE = `<path d="M990 720C996 640 994 560 984 500C960 450 900 420 860 400L870 386C910 400 960 420 990 450C992 420 990 380 984 350L1004 346C1010 380 1014 420 1012 450C1040 420 1090 400 1140 388L1146 402C1100 418 1050 450 1030 500C1022 570 1024 650 1034 720Z" fill="#B9825A"/><path d="M1018 480C1012 560 1012 640 1020 716" stroke="#94603F" stroke-width="8" fill="none" opacity="0.5"/>`;

const CANOPY = `<ellipse cx="1000" cy="352" rx="260" ry="62" fill="#3F7A2C"/><ellipse cx="880" cy="326" rx="140" ry="50" fill="#4C8A35"/><ellipse cx="1120" cy="324" rx="150" ry="52" fill="#4C8A35"/><ellipse cx="1000" cy="296" rx="160" ry="54" fill="#55913A"/>${FLOWERS}`;

/** The two tale cards hanging from the branches; the phone's right card hangs closer to the trunk. */
const cards = (phone: boolean): string => {
  const x = phone ? 1152 : 1182;
  return `<path d="M880 380 820 470M1150 380 ${x + 28} 460" stroke="#7A6A5A" stroke-width="1.5"/><rect x="790" y="470" width="60" height="76" rx="4" fill="#FFFDF7" stroke="#E4DCCB"/><rect x="798" y="478" width="44" height="34" fill="#9CC3D5"/><rect x="${x}" y="460" width="56" height="70" rx="4" fill="#FFFDF7" stroke="#E4DCCB"/><rect x="${x + 8}" y="468" width="40" height="30" fill="#A9C77E"/>`;
};

/** A banana-like leaf from its foot at (0, 0), `h` tall, leaning by `tilt` degrees. */
const leaf = (x: number, y: number, h: number, tilt: number, fill: string): string =>
  `<path transform="translate(${x} ${y}) rotate(${tilt})" d="M0 0C${-h * 0.2} ${-h * 0.35} ${-h * 0.16} ${-h * 0.8} 0 ${-h}C${h * 0.16} ${-h * 0.8} ${h * 0.2} ${-h * 0.35} 0 0Z" fill="${fill}"/>`;

/** The plants at the left and right edges that frame every sky of the site. */
const FRAME = {
  left: `${leaf(40, 960, 330, -8, "#5E8A3E")}${leaf(96, 960, 270, 16, "#6F9447")}${leaf(-10, 960, 250, -30, "#7E9F4E")}`,
  right: `${leaf(1400, 960, 350, 6, "#5E8A3E")}${leaf(1340, 960, 280, -18, "#6F9447")}${leaf(1462, 960, 250, 28, "#7E9F4E")}`,
};

const FOREGROUND = {
  wide: `${FRAME.left}${FRAME.right}<path d="M-60 940V700C20 690 80 720 120 780C150 740 200 730 240 750C210 800 200 870 210 940Z" fill="#7E9F4E"/><g fill="#DB4F2C"><path d="M150 770 190 748 178 780Z"/><path d="M160 800 204 780 188 812Z"/><path d="M168 830 214 812 196 844Z"/></g><path d="M1500 940V640C1440 650 1380 700 1350 780C1330 830 1330 890 1340 940Z" fill="#6F9447"/><g fill="#DB4F2C"><path d="M1300 790 1262 768 1272 800Z"/><path d="M1292 822 1250 802 1264 834Z"/></g>`,
  phone: `<path d="M600 940V740C660 736 720 760 760 820C780 790 810 780 840 790C820 840 816 900 820 940Z" fill="#7E9F4E"/><g fill="#DB4F2C"><path d="M780 800 812 782 802 808Z"/><path d="M788 830 824 814 810 840Z"/></g>`,
};

/**
 * The hero's landscape as five stacked planes (sky and sun, far hills, green hills and palms,
 * ground and flamboyant, foreground leaves and heliconias), each tagged with its depth for the
 * pointer effect. Decorative: hidden from assistive technology. `phone` crops it on the tree.
 * Two pictures of the same view: the foreground is its own, so the live tree's stage
 * (`.hero-stage-slot`) sits between the planes; the drawn flamboyant (`.hero-tree-art`) fades
 * out once the live one has taken its place.
 */
export function landscape(phone: boolean): string {
  const [sun, far, hills, ground, front] = DEPTHS;
  const view = `viewBox="${phone ? VIEW.phone : VIEW.wide}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"`;
  return `
    <svg class="hero-art" ${view}>
      <defs><linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7AFB3"/><stop offset="0.6" stop-color="#F3CFC4"/><stop offset="1" stop-color="#F7DDC9"/></linearGradient></defs>
      <rect x="-80" y="-300" width="1600" height="1240" fill="url(#hero-sky)"/>
      <g class="hero-layer" data-depth="${sun}"><circle cx="1180" cy="330" r="${phone ? 60 : 74}" fill="#FBEADF" opacity="0.85"/></g>
      <g class="hero-layer" data-depth="${far}"><path d="M-80 560C120 470 260 450 420 520C560 440 700 430 860 500C1000 420 1180 400 1520 520V940H-80Z" fill="#CDAFAA"/></g>
      <g class="hero-layer" data-depth="${hills}"><path d="M-80 640C200 560 420 580 600 620C800 560 1040 560 1240 600C1360 580 1440 590 1520 610V940H-80Z" fill="#A9B47E"/>${PALMS}</g>
      <g class="hero-layer" data-depth="${ground}"><path d="M-80 720C300 680 700 690 1000 700C1200 690 1400 700 1520 720V940H-80Z" fill="#B5BC78"/><path d="M-80 800C360 770 760 780 1100 790C1300 786 1440 796 1520 806V940H-80Z" fill="#A3B169"/><g class="hero-tree-art">${TREE}${cards(phone)}${CANOPY}</g></g>
    </svg>
    <div class="hero-stage-slot"></div>
    <svg class="hero-art hero-front" ${view}>
      <g class="hero-layer" data-depth="${front}">${phone ? FOREGROUND.phone : FOREGROUND.wide}</g>
    </svg>`;
}

/**
 * The sky of a section page, cut from the home's landscape: sun, far hills, green hills with the
 * flamboyant on its rise, ground, and the same plants framing it left and right. Decorative.
 */
export function sectionSky(): string {
  return `
    <svg class="section-sky" viewBox="0 340 1440 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="section-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7AFB3"/><stop offset="0.7" stop-color="#F3CFC4"/><stop offset="1" stop-color="#F7DDC9"/></linearGradient></defs>
      <rect x="-80" y="0" width="1600" height="960" fill="url(#section-sky)"/>
      <circle cx="1090" cy="640" r="56" fill="#FBEADF" opacity="0.85"/>
      <path d="M-80 760C120 700 260 690 420 730C560 680 700 676 860 716C1000 670 1180 660 1520 730V960H-80Z" fill="#CDAFAA"/>
      <path d="M-80 800C200 760 420 770 600 790C800 760 1040 760 1240 780C1360 770 1440 776 1520 786V960H-80Z" fill="#A9B47E"/>
      <g class="section-tree" transform="translate(700 560) scale(0.36)">${TREE}${CANOPY}</g>
      <path d="M-80 850C360 826 760 832 1100 840C1300 838 1440 842 1520 848V960H-80Z" fill="#B5BC78"/>
      <g transform="translate(0 20)">${FRAME.left}${FRAME.right}</g>
    </svg>`;
}

/**
 * Under the lawn: the grass edge the page above ends on, and the flamboyant's roots going down
 * into the earth. The page "descends" through it to the footer. Decorative.
 */
export function soilArt(): string {
  const root = (d: string, w: number, o: number): string =>
    `<path d="${d}" stroke-width="${w}" opacity="${o}"/>`;
  return `
    <svg class="soil-edge" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
      <path class="soil-above" d="M0 0H1440V30C1280 52 1120 20 940 38C760 56 600 22 420 40C260 56 120 30 0 44Z"/>
      <path class="soil-grass" d="M0 44C120 30 260 56 420 40C600 22 760 56 940 38C1120 20 1280 52 1440 30V46C1280 68 1120 36 940 54C760 72 600 38 420 56C260 72 120 46 0 60Z"/>
    </svg>
    <svg class="soil-roots" viewBox="0 0 520 420" preserveAspectRatio="xMidYMin slice" fill="none" stroke="#D9A077" stroke-linecap="round" aria-hidden="true">
      ${root("M260 0C262 60 250 110 256 170C262 230 244 290 252 380", 14, 0.8)}
      ${root("M256 90C220 130 170 140 130 190C100 230 96 280 60 320", 9, 0.65)}
      ${root("M258 130C300 170 350 176 384 226C410 266 420 310 462 340", 9, 0.65)}
      ${root("M150 172C140 220 160 260 150 310", 5, 0.55)}
      ${root("M366 204C372 250 350 290 362 344", 5, 0.55)}
      ${root("M254 250C226 290 214 330 190 390", 6, 0.55)}
      ${root("M254 280C286 316 296 350 320 400", 6, 0.55)}
      <g fill="#3B2230" stroke="none" opacity="0.35"><ellipse cx="60" cy="110" rx="26" ry="12"/><ellipse cx="450" cy="150" rx="20" ry="10"/><ellipse cx="420" cy="390" rx="30" ry="12"/><ellipse cx="96" cy="372" rx="18" ry="9"/></g>
    </svg>`;
}
