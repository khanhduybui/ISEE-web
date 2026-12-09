import { test } from "@playwright/test";

const PAGES: [string, string][] = [
  ["/", "trang-chu"],
  ["/nghien-cuu/", "nghien-cuu"],
  ["/san-pham/", "san-pham"],
  ["/thanh-vien/", "thanh-vien"],
  ["/lien-he/", "lien-he"],
];

test.describe("ảnh chụp màn hình", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "chụp trên Chromium");
  for (const [path, name] of PAGES) {
    for (const width of [360, 1280]) {
      for (const theme of ["light", "dark"] as const) {
        test(`${name} ${width} ${theme}`, async ({ page }) => {
          await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
          await page.setViewportSize({ width, height: width < 600 ? 780 : 860 });
          await page.goto(path);
          if (path === "/") {
            await page.locator("[data-hero-canvas]").waitFor();
            await page.waitForFunction(() => document.querySelector("[data-hero-canvas]")?.classList.contains("is-ready"), null, { timeout: 15_000 }).catch(() => {});
            await page.waitForTimeout(2500);
          }
          await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in")));
          await page.waitForTimeout(900);
          await page.screenshot({ path: `tests/e2e/screenshots/${name}-${width}-${theme}.png`, fullPage: true });
        });
      }
    }
  }
});
