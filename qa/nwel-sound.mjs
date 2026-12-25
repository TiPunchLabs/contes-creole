// « Mila et le cantique oublié »: every page's score rendered offline (needs `vite` dev). Checks
// that each page with a score is heard, never saturates, and that a sound starts at each
// cue; writes one WAV a page and one of the whole tale, for the ear to judge.
// Usage: [SITE=http://127.0.0.1:5199/] [OUT=dir] [QA_CHANNEL=chrome] node qa/nwel-sound.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = (process.env.SITE ?? "http://127.0.0.1:5199/").replace(/\/?$/, "/");
const OUT = (process.env.OUT ?? new URL("./out/nwel-sound/", import.meta.url).pathname).replace(
  /\/?$/,
  "/",
);
const RATE = 44100;
/** Loudest sample allowed before the live limiter. */
const PEAK = 0.95;
mkdirSync(OUT, { recursive: true });

/** A mono 16-bit WAV. */
function wav(samples) {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) =>
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2),
  );
  return out;
}

const browser = await chromium.launch({ channel: process.env.QA_CHANNEL || undefined });
let failed = 0;
const tale = [];
try {
  const page = await browser.newPage();
  // Any light address of the server: only its modules are needed, not the scene.
  await page.goto(`${SITE}favicon-32.png`);
  for (let n = 1; n <= 12; n++) {
    const id = `p${String(n).padStart(2, "0")}`;
    const { base64, cues } = await page.evaluate(
      async ([id, rate]) => {
        const world = "/src/books/mila-nwel/world/";
        const [{ createBand }, { SCORE }, { PAGES }] = await Promise.all(
          ["instruments.ts", "score.ts", "pages.ts"].map((f) => import(world + f)),
        );
        const ctx = new OfflineAudioContext(1, Math.ceil(PAGES[id].seconds * rate), rate);
        const band = createBand(ctx);
        for (const { t, ...cue } of SCORE[id]) band.play(cue, ctx.destination, t);
        const bytes = new Uint8Array((await ctx.startRendering()).getChannelData(0).buffer);
        let text = "";
        for (let i = 0; i < bytes.length; i += 0x8000)
          text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return { base64: btoa(text), cues: SCORE[id].map((c) => ({ t: c.t, play: c.play })) };
      },
      [id, RATE],
    );
    const raw = Buffer.from(base64, "base64");
    const samples = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    tale.push(samples);
    writeFileSync(`${OUT}${id}.wav`, wav(samples));
    const energy = (from, to) => {
      const part = samples.subarray(Math.max(0, from * RATE), to * RATE);
      return Math.sqrt(part.reduce((s, v) => s + v * v, 0) / part.length);
    };
    const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const silent = cues.filter(({ t }) => energy(t, t + 0.12) < 0.0008);
    const pass = peak < PEAK && (peak > 0.01 || !cues.length) && !silent.length;
    if (!pass) failed++;
    console.log(
      `${pass ? "PASS" : "FAIL"} ${id} peak ${peak.toFixed(2)} rms ${energy(0, samples.length / RATE).toFixed(3)} cues ${cues.length}`,
      silent.map((c) => `${c.play}@${c.t.toFixed(2)}`).join(" "),
    );
  }
  writeFileSync(`${OUT}conte.wav`, wav(Float32Array.from(tale.flatMap((s) => [...s]))));
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
