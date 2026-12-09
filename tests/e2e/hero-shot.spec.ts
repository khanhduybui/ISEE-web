// Ảnh chụp riêng phần đầu trang (khung tĩnh, giảm chuyển động) để chỉnh bố cục cảnh 3D.
import { test } from "@playwright/test";
test.skip(({ browserName }) => browserName !== "chromium");
for (const [w, h] of [[1280, 820], [1440, 900], [360, 780], [768, 1000]]) {
  for (const theme of ["light", "dark"]) {
    test(`hero ${w} ${theme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/");
      if (w >= 768) {
        await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.classList.contains("is-ready"), null, { timeout: 15000 });
      } else {
        // Điện thoại dùng ảnh chụp sẵn, không tải three.js.
        await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>(".hero-shot")].some((i) => i.offsetParent && i.complete && i.naturalWidth > 0));
        const state = await page.locator("[data-hero-canvas]").getAttribute("data-state");
        if (state) throw new Error(`three.js không được chạy trên điện thoại, state=${state}`);
      }
      await page.waitForTimeout(400);
      await page.screenshot({ path: `tests/e2e/screenshots/hero-${w}-${theme}.png` });
    });
  }
}
