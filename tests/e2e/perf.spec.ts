// Đo nhịp khung của cảnh 3D trên GPU thật (SPEC D14). Bỏ qua khi chỉ có GPU giả lập bằng CPU.
import { test, expect } from "@playwright/test";

test.use({ launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] } });

test.skip(({ browserName }) => browserName !== "chromium", "đo trên Chromium");
test("không khoá FPS, không rớt khung ở nhịp màn hình", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/?perf");
  const gpu = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
  });
  test.skip(!gpu || /swiftshader|llvmpipe|software/i.test(gpu), `không có GPU thật (${gpu || "không rõ"})`);
  await expect(page.locator("[data-hero-canvas]")).toHaveAttribute("data-state", "running", { timeout: 15_000 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(async () => {
    const log = (window as unknown as { __heroPerf: { t: number[] } }).__heroPerf;
    log.t.length = 0;
    const ticks: number[] = [];
    const stop = performance.now() + 2000;
    await new Promise<void>((done) => {
      const tick = (n: number) => (ticks.push(n), n < stop ? requestAnimationFrame(tick) : done());
      requestAnimationFrame(tick);
    });
    const gaps = log.t.slice(1).map((v, i) => v - log.t[i]).sort((a, b) => a - b);
    return { drawn: log.t.length, refresh: ticks.length, p95: gaps[Math.floor(gaps.length * 0.95)] };
  });
  // Cảnh phải vẽ ở (gần) mọi nhịp làm tươi của màn hình, không bỏ khung.
  expect(r.drawn).toBeGreaterThanOrEqual(r.refresh * 0.95);
  const period = 2000 / r.refresh;
  expect(r.p95).toBeLessThanOrEqual(period * 1.5);
});
