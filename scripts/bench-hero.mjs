// Đo thời gian GPU mỗi khung của cảnh 3D (vẽ liên tiếp, chờ GPU xong từng khung).
// Dùng: npm run build && npx astro preview --port 4400 (cửa sổ khác) rồi node scripts/bench-hero.mjs [dpr]
import { chromium } from "@playwright/test";
const dpr = Number(process.argv[2] ?? 1);
const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr });
await page.goto("http://localhost:4400/?perf");
await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.dataset.state === "running", null, { timeout: 20000 });
await page.waitForTimeout(1500);
const runs = [];
for (let i = 0; i < 3; i++) runs.push(await page.evaluate(() => window.__heroPerf.bench(60)));
const ms = runs.map((r) => +r.ms.toFixed(2));
console.log(JSON.stringify({ dpr, buffer: runs[0].px, msPerFrame: ms, maxFps: Math.round(1000 / Math.max(...ms)) }));
await browser.close();
