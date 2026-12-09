// Chụp cảnh 3D (khung tĩnh) thành ảnh cho điện thoại: public/hero/hero-mobile-{light,dark}.jpg
// Cách dùng: npm run build && npx astro preview --port 4400 (cửa sổ khác) rồi: node scripts/capture-hero.mjs
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:4400";
const browser = await chromium.launch();
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.goto(`${BASE}/?force3d`);
  await page.addStyleTag({ content: ".hero-stage { --hero-header-overlap: 0px; } .hero-scrim, .hero-shot { display: none !important; }" });
  await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.classList.contains("is-ready"), null, { timeout: 20000 });
  await page.waitForTimeout(1200); // đợi canvas hiện hẳn (transition opacity)
  const out = `public/hero/hero-mobile-${theme}.jpg`;
  await page.locator("[data-hero-canvas]").screenshot({ path: out, type: "jpeg", quality: 80 });
  console.log("✓", out);
  await ctx.close();
}
await browser.close();
