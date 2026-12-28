// The screens measured and captured. « phone » is an emulation on the desktop GPU, never a real phone.
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0 Mobile Safari/537.36";
const touch = { deviceScaleFactor: 2.625, hasTouch: true, isMobile: true, userAgent: ANDROID };

export const PROFILES = {
  phone: { viewport: { width: 390, height: 844 }, ...touch },
  landscape: { viewport: { width: 844, height: 390 }, ...touch },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};

export const CHROME_ARGS = [
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  "--use-gl=angle",
  "--use-angle=gl-egl",
];
