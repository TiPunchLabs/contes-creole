/** How far each plane of the hero slides under the pointer, in pixels, from the sky to the foreground. */
export const DEPTHS = [6, 12, 18, 28, 46] as const;

/** View of the wide hero, and of the phone's, cropped on the flamboyant. */
const VIEW = { wide: "0 0 1440 900", phone: "740 -260 520 1160" };

const FLOWERS = `<g fill="#DB4F2C"><circle cx="860" cy="312" r="12"/><circle cx="920" cy="290" r="14"/><circle cx="980" cy="270" r="12"/><circle cx="1040" cy="282" r="14"/><circle cx="1100" cy="300" r="12"/><circle cx="1160" cy="316" r="13"/><circle cx="900" cy="340" r="11"/><circle cx="1060" cy="330" r="12"/><circle cx="1000" cy="300" r="13"/><circle cx="1130" cy="346" r="11"/><circle cx="820" cy="340" r="11"/><circle cx="1200" cy="340" r="10"/></g><g fill="#EE7A2E"><circle cx="890" cy="300" r="9"/><circle cx="950" cy="276" r="10"/><circle cx="1020" cy="262" r="9"/><circle cx="1080" cy="290" r="10"/><circle cx="1140" cy="306" r="9"/><circle cx="960" cy="330" r="9"/><circle cx="1180" cy="326" r="8"/></g>`;

const PALMS = `<path d="M300 640C302 600 310 562 326 524" stroke="#8A6A4A" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#6F9447"><ellipse cx="300" cy="526" rx="40" ry="9" transform="rotate(20 300 526)"/><ellipse cx="352" cy="524" rx="40" ry="9" transform="rotate(-20 352 524)"/><ellipse cx="326" cy="506" rx="9" ry="28"/></g><path d="M1300 620C1298 584 1290 552 1276 520" stroke="#8A6A4A" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#6F9447"><ellipse cx="1252" cy="522" rx="36" ry="8" transform="rotate(20 1252 522)"/><ellipse cx="1300" cy="520" rx="36" ry="8" transform="rotate(-20 1300 520)"/><ellipse cx="1276" cy="504" rx="8" ry="24"/></g>`;

const TREE = `<path d="M990 720C996 640 994 560 984 500C960 450 900 420 860 400L870 386C910 400 960 420 990 450C992 420 990 380 984 350L1004 346C1010 380 1014 420 1012 450C1040 420 1090 400 1140 388L1146 402C1100 418 1050 450 1030 500C1022 570 1024 650 1034 720Z" fill="#B9825A"/><path d="M1018 480C1012 560 1012 640 1020 716" stroke="#94603F" stroke-width="8" fill="none" opacity="0.5"/>`;

const CANOPY = `<ellipse cx="1000" cy="352" rx="260" ry="62" fill="#3F7A2C"/><ellipse cx="880" cy="326" rx="140" ry="50" fill="#4C8A35"/><ellipse cx="1120" cy="324" rx="150" ry="52" fill="#4C8A35"/><ellipse cx="1000" cy="296" rx="160" ry="54" fill="#55913A"/>${FLOWERS}`;

/** The two tale cards hanging from the branches; the phone's right card hangs closer to the trunk. */
const cards = (phone: boolean): string => {
  const x = phone ? 1152 : 1182;
  return `<path d="M880 380 820 470M1150 380 ${x + 28} 460" stroke="#7A6A5A" stroke-width="1.5"/><rect x="790" y="470" width="60" height="76" rx="4" fill="#FFFDF7" stroke="#E4DCCB"/><rect x="798" y="478" width="44" height="34" fill="#9CC3D5"/><rect x="${x}" y="460" width="56" height="70" rx="4" fill="#FFFDF7" stroke="#E4DCCB"/><rect x="${x + 8}" y="468" width="40" height="30" fill="#A9C77E"/>`;
};

const FOREGROUND = {
  wide: `<path d="M-60 940V700C20 690 80 720 120 780C150 740 200 730 240 750C210 800 200 870 210 940Z" fill="#7E9F4E"/><g fill="#DB4F2C"><path d="M150 770 190 748 178 780Z"/><path d="M160 800 204 780 188 812Z"/><path d="M168 830 214 812 196 844Z"/></g><path d="M1500 940V640C1440 650 1380 700 1350 780C1330 830 1330 890 1340 940Z" fill="#6F9447"/><g fill="#DB4F2C"><path d="M1300 790 1262 768 1272 800Z"/><path d="M1292 822 1250 802 1264 834Z"/></g>`,
  phone: `<path d="M600 940V740C660 736 720 760 760 820C780 790 810 780 840 790C820 840 816 900 820 940Z" fill="#7E9F4E"/><g fill="#DB4F2C"><path d="M780 800 812 782 802 808Z"/><path d="M788 830 824 814 810 840Z"/></g>`,
};

/**
 * The hero's landscape as five stacked planes (sky and sun, far hills, green hills and palms,
 * ground and flamboyant, foreground leaves and heliconias), each tagged with its depth for the
 * pointer effect. Decorative: hidden from assistive technology. `phone` crops it on the tree.
 */
export function landscape(phone: boolean): string {
  const [sun, far, hills, ground, front] = DEPTHS;
  return `
    <svg class="hero-art" viewBox="${phone ? VIEW.phone : VIEW.wide}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7AFB3"/><stop offset="0.6" stop-color="#F3CFC4"/><stop offset="1" stop-color="#F7DDC9"/></linearGradient></defs>
      <rect x="-80" y="-300" width="1600" height="1240" fill="url(#hero-sky)"/>
      <g class="hero-layer" data-depth="${sun}"><circle cx="1180" cy="330" r="${phone ? 60 : 74}" fill="#FBEADF" opacity="0.85"/></g>
      <g class="hero-layer" data-depth="${far}"><path d="M-80 560C120 470 260 450 420 520C560 440 700 430 860 500C1000 420 1180 400 1520 520V940H-80Z" fill="#CDAFAA"/></g>
      <g class="hero-layer" data-depth="${hills}"><path d="M-80 640C200 560 420 580 600 620C800 560 1040 560 1240 600C1360 580 1440 590 1520 610V940H-80Z" fill="#A9B47E"/>${PALMS}</g>
      <g class="hero-layer" data-depth="${ground}"><path d="M-80 720C300 680 700 690 1000 700C1200 690 1400 700 1520 720V940H-80Z" fill="#B5BC78"/><path d="M-80 800C360 770 760 780 1100 790C1300 786 1440 796 1520 806V940H-80Z" fill="#A3B169"/>${TREE}${cards(phone)}${CANOPY}</g>
      <g class="hero-layer" data-depth="${front}">${phone ? FOREGROUND.phone : FOREGROUND.wide}</g>
    </svg>`;
}
