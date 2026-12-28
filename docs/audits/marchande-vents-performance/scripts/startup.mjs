// Where the main thread goes while the tale loads, by function (build with `--minify false`).
// Usage: SITE=http://localhost:4198/ node .../scripts/startup.mjs
import { chromium } from "@playwright/test";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4198/").replace(/\/?$/, "/");
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const context = await browser.newContext(PROFILES.phone);
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
await cdp.send("Profiler.start");
await page.goto(`${SITE}lire/?conte=${process.env.TALE ?? "marchande-vents"}&lire=fr`);
await page.waitForSelector("canvas", { state: "attached", timeout: 180000 });
const { profile } = await cdp.send("Profiler.stop");
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
/** Stages looked for up each sample's stack, the innermost winning. */
const STAGES = /^(create[A-Z]\w*|loadGarden|warm|batchStill|render)$/;
const stage = {};
const self = {};
profile.samples.forEach((id, i) => {
  const ms = (profile.timeDeltas[i] ?? 0) / 1000;
  const own = byId.get(id).callFrame.functionName || "(anonymous)";
  self[own] = (self[own] ?? 0) + ms;
  let at = id;
  while (at && !STAGES.test(byId.get(at).callFrame.functionName)) at = parent.get(at);
  const name = at ? byId.get(at).callFrame.functionName : own.startsWith("(") ? own : "other";
  stage[name] = (stage[name] ?? 0) + ms;
});
const top = (o, n) =>
  Object.entries(o)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => `${k} ${Math.round(v)} ms`);
console.log(JSON.stringify({ stages: top(stage, 18), self: top(self, 10) }, null, 1));
await browser.close();
