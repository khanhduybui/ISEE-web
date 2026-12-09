// Chụp nền cho mục Hướng nghiên cứu ở trang chủ từ chính cảnh 3D của phần đầu trang (cùng cánh đồng pin,
// góc máy thấp nhìn bầu trời, nắng chiều): src/assets/research/bg-{light,dark}.jpg
// Cách dùng: npm run build && npx astro preview --port 4400 (cửa sổ khác) rồi: node scripts/capture-research-bg.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:4400";
// Camera: vị trí x,y,z · điểm nhìn x,y,z · góc nhìn (độ). Thời điểm 0.85 = chiều muộn.
const CAM = "0,4,40,6,9,-20,45";
const AT = 0.85;

mkdirSync("src/assets/research", { recursive: true });
const browser = await chromium.launch();
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 2560, height: 1440 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.goto(`${BASE}/?force3d&t=${AT}&cam=${CAM}`);
  await page.addStyleTag({
    content: ".hero-stage { --hero-header-overlap: 0px; } .hero-scrim, .hero-shot, .hero-content, header, .slide-nav { visibility: hidden !important; }",
  });
  await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.classList.contains("is-ready"), null, { timeout: 60000 });
  await page.waitForTimeout(1500); // đợi canvas hiện hẳn (transition opacity)
  const out = `src/assets/research/bg-${theme}.jpg`;
  await page.locator("[data-hero-canvas]").screenshot({ path: out, type: "jpeg", quality: 88 });
  console.log("✓", out);
  await ctx.close();
}
await browser.close();
