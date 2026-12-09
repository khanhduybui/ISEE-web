// Đo FPS và thời gian CPU mỗi khung của cảnh 3D trang chủ.
// Dùng: npm run build && npx astro preview --port 4400 (cửa sổ khác) rồi node scripts/perf-hero.mjs [uncapped]
// "uncapped": tắt vsync để đo khả năng tối đa (FPS có thể đạt trên màn 90/120/144Hz).
import { chromium } from "@playwright/test";

const uncapped = process.argv.includes("uncapped");
const args = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--enable-unsafe-swiftshader"];
if (uncapped) args.push("--disable-gpu-vsync", "--disable-frame-rate-limit");
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: 1873, height: 990 } });
await page.goto("http://localhost:4400/?perf");
await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.dataset.state === "running", null, { timeout: 20000 });
const gpu = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
});
await page.waitForTimeout(3000); // bỏ qua giai đoạn khởi động và phép đo FPS ban đầu
await page.evaluate(() => { window.__heroPerf.t.length = 0; window.__heroPerf.cpu.length = 0; });
await page.waitForTimeout(5000);
const r = await page.evaluate(() => {
  const { t, cpu } = window.__heroPerf;
  const gaps = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
  const c = [...cpu].sort((a, b) => a - b);
  const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
  return {
    fps: +((t.length - 1) / ((t[t.length - 1] - t[0]) / 1000)).toFixed(1),
    gapP50: +q(gaps, 0.5).toFixed(2), gapP95: +q(gaps, 0.95).toFixed(2), gapMax: +gaps[gaps.length - 1].toFixed(2),
    cpuP50: +q(c, 0.5).toFixed(2), cpuP95: +q(c, 0.95).toFixed(2), cpuMax: +c[c.length - 1].toFixed(2),
    state: document.querySelector("[data-hero-canvas]").dataset.state,
    dpr: devicePixelRatio,
  };
});
console.log(JSON.stringify({ mode: uncapped ? "uncapped" : "vsync", gpu, ...r }));
await browser.close();
