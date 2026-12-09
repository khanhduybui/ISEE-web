import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/nghien-cuu/", "/san-pham/", "/thanh-vien/", "/lien-he/"];
const WIDTHS = [360, 1280];
const THEMES = ["light", "dark"] as const;

async function open(page: Page, path: string, width: number, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.setViewportSize({ width, height: 800 });
  await page.goto(path);
  // Cho mọi khối "hiện dần" hiện ra để đo đúng tương phản và bố cục.
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in")));
}

for (const path of PAGES) {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      test(`${path} @${width}px ${theme}: bố cục, cỡ chữ, a11y`, async ({ page }) => {
        await open(page, path, width, theme);
        await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark)/);

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "không được cuộn ngang").toBeLessThanOrEqual(0);

        const small = await page.evaluate(() =>
          // Thân bài = đoạn văn và mục danh sách; bỏ qua nhãn nhỏ (.eyebrow, .text-sm, .text-xs).
          [...document.querySelectorAll("main p, main li")]
            .filter((el) => (el as HTMLElement).offsetParent !== null && !el.closest(".eyebrow, .text-sm, .text-xs"))
            .map((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), text: el.textContent?.trim().slice(0, 40) }))
            .filter((x) => x.size < 16),
        );
        expect(small, "chữ thân bài phải từ 16px").toEqual([]);

        // Đợi hiệu ứng chuyển màu kết thúc rồi mới đo tương phản.
        await page.waitForTimeout(900);
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        const bad = axe.violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
        expect(bad).toEqual([]);
      });
    }
  }
}

test("mặc định nền sáng kể cả khi hệ điều hành để chế độ tối", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Chuyển sang nền tối" })).toBeVisible();
});

test.describe("trang chủ lướt ngang từng màn hình (desktop)", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "hành vi lướt kiểm trên một engine");

  const SECTIONS = ["hero-title", "research-title", "products-title", "members-title"];
  const leftOf = (page: Page, id: string) =>
    page.evaluate((i) => Math.round(document.getElementById(i)!.closest("section")!.getBoundingClientRect().left), id);

  test("mỗi mục rộng đúng một màn hình, nội dung không tràn", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    for (const id of SECTIONS) {
      const box = await page.evaluate((i) => {
        const s = document.getElementById(i)!.closest("section")!;
        return { w: s.clientWidth, over: s.scrollHeight - s.clientHeight };
      }, id);
      expect(box.w, `${id} rộng bằng màn hình`).toBe(1280);
      expect(box.over, `${id} không tràn dọc`).toBeLessThanOrEqual(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "trang không cuộn ngang").toBeLessThanOrEqual(0);
  });

  test("mỗi lần lăn chuột trượt ngang đúng một mục, hết mục thì xuống footer", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const header = page.locator("[data-hero-overlay]");
    const backdropOpacity = () => header.evaluate((el) => getComputedStyle(el, "::before").opacity);
    await expect.poll(backdropOpacity).toBe("0");
    await page.mouse.move(640, 400);
    for (const id of SECTIONS.slice(1)) {
      await page.mouse.wheel(0, 120);
      await expect.poll(() => leftOf(page, id), { timeout: 3000 }).toBe(0);
      expect(await page.evaluate(() => scrollY), "không cuộn dọc").toBe(0);
      if (id === "research-title") {
        // Header trong suốt, hòa vào nền của mục như ở phần đầu trang.
        await expect.poll(backdropOpacity).toBe("0");
        await expect.poll(() => header.evaluate((el) => Number(el.style.getPropertyValue("--reading-progress")))).toBeGreaterThan(0);
        await expect(page.getByRole("navigation", { name: "Các mục trang chủ" }).getByRole("button", { name: "Nghiên cứu" })).toHaveAttribute("aria-current", "true");
      }
      await page.waitForTimeout(1000); // chờ hết khoá chống trượt trước lần lăn tiếp
    }
    // Mục kêu gọi hợp tác nền navy: header có nền để chữ menu đọc được.
    await page.getByRole("navigation", { name: "Các mục trang chủ" }).getByRole("button", { name: "Hợp tác" }).click();
    await expect.poll(() => leftOf(page, "cta-title"), { timeout: 3000 }).toBe(0);
    await expect.poll(backdropOpacity).toBe("1");
    await page.waitForTimeout(1000);
    // Lăn tiếp ở mục cuối: xuống footer; lăn lên: về lại dải trượt.
    for (let i = 0; i < 2; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(1000);
    }
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(page.locator("footer")).toBeInViewport();
    await page.mouse.wheel(0, -120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });

  test("Morph phần đầu trang ↔ Nghiên cứu: sân khấu 3D đứng yên, thẻ vào cảnh, quay lại được", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-stage", "live", { timeout: 20_000 });
    const canvas = page.locator("[data-hero-canvas]");
    const before = await canvas.boundingBox();
    await page.mouse.move(1100, 400);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => leftOf(page, "research-title"), { timeout: 3000 }).toBe(0);
    await expect(root).toHaveAttribute("data-view", "research");
    // Sân khấu chung: canvas không trượt đi theo phần đầu trang mà nằm nguyên phía sau mục Nghiên cứu.
    await expect(canvas).toBeInViewport();
    expect(await canvas.boundingBox()).toEqual(before);
    // Hết hiệu ứng vào cảnh: đủ 4 thẻ, hiện rõ.
    await page.waitForTimeout(1600);
    const cards = page.locator(".exhibit-gallery .glass");
    await expect(cards).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(cards.nth(i)).toBeInViewport();
      expect(await cards.nth(i).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
    // Thẻ đứng trong cảnh 3D (SPEC D18): neo theo camera, gần to xa nhỏ, không chồng lên nhau, tiêu đề hay thanh điều hướng.
    await expect(page.locator("[data-scene-gallery]")).toHaveClass(/is-tracked/);
    const layout = await page.evaluate(() => {
      const r = (el: Element) => el.getBoundingClientRect();
      const slots = [...document.querySelectorAll("[data-scene-slot]")].map(r);
      const others = [r(document.querySelector(".slide-nav")!), r(document.querySelector(".exhibit-head")!)];
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const overlaps = slots.flatMap((a, i) => [...slots.slice(i + 1), ...others].filter((b) => hit(a, b)).map(() => i + 1));
      return { widths: slots.map((x) => x.width), overlaps };
    });
    expect(layout.overlaps).toEqual([]);
    expect(Math.min(layout.widths[0], layout.widths[1])).toBeGreaterThan(Math.max(layout.widths[2], layout.widths[3]));
    await page.mouse.wheel(0, -120);
    await expect.poll(() => leftOf(page, "hero-title"), { timeout: 3000 }).toBe(0);
    await expect(root).toHaveAttribute("data-view", "hero");
    await expect(page.locator("#hero-title")).toBeInViewport();
    // Sang mục thứ 3: sân khấu tắt để cảnh 3D ngừng vẽ.
    await page.waitForTimeout(1500);
    await page.getByRole("navigation", { name: "Các mục trang chủ" }).getByRole("button", { name: "Sản phẩm và dự án" }).click();
    await expect.poll(() => leftOf(page, "products-title"), { timeout: 3000 }).toBe(0);
    await expect(root).toHaveAttribute("data-stage-on", "0");
    await expect(canvas).not.toHaveAttribute("data-state", "running");
  });

  test("phím mũi tên và thanh điều hướng chuyển mục", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => leftOf(page, "research-title")).toBe(0);
    await page.waitForTimeout(200);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => leftOf(page, "hero-title")).toBe(0);
    const nav = page.getByRole("navigation", { name: "Các mục trang chủ" });
    await nav.getByRole("button", { name: "Thành viên" }).click();
    await expect.poll(() => leftOf(page, "members-title")).toBe(0);
    await nav.getByRole("button", { name: "Mục trước" }).click();
    await expect.poll(() => leftOf(page, "products-title")).toBe(0);
  });

  test("một cú vuốt trackpad có quán tính chỉ đi một mục", async ({ page }) => {
    // Cảnh 3D đứng yên để bộ đếm thời gian của test chính xác (WebGL giả lập trên CPU chiếm luồng chính).
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.locator("[data-hero-canvas]")).toHaveAttribute("data-state", /static|running/, { timeout: 15_000 });
    // Quán tính trackpad thật: ~60 sự kiện lăn cách nhau ~16ms, độ lớn giảm dần trong ~1 giây.
    // (page.mouse.wheel quá chậm, mỗi lần ~250ms, giống người lăn thêm nấc mới hơn là quán tính.)
    await page.evaluate(async () => {
      for (let i = 0; i < 60; i++) {
        window.dispatchEvent(new WheelEvent("wheel", { deltaY: Math.max(1, 80 - i * 1.3), cancelable: true }));
        await new Promise((r) => setTimeout(r, 16));
      }
    });
    await page.waitForTimeout(1200);
    expect(await leftOf(page, "research-title")).toBe(0);
  });

  test("điện thoại cuộn dọc bình thường, không lướt ngang", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.querySelector("main")!).overflowX)).toBe("visible");
    await expect(page.getByRole("navigation", { name: "Các mục trang chủ" })).toBeHidden();
  });
});

test("nút đổi sáng/tối giữ lựa chọn sau khi tải lại", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Chuyển sang nền tối" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Chuyển sang nền sáng" })).toBeVisible();
});

test("bàn phím: link bỏ qua hiện khi Tab và đưa tới nội dung chính", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit mặc định không Tab tới link");
  await page.goto("/nghien-cuu/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Bỏ qua, đến nội dung chính" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("menu điện thoại mở/đóng, Escape đóng và trả focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/");
  const btn = page.getByRole("button", { name: "Menu" });
  const link = page.locator("#site-nav").getByRole("link", { name: "Thành viên" });
  await expect(link).toBeHidden();
  await btn.click();
  await expect(link).toBeVisible();
  await expect(page.getByRole("button", { name: "Đóng menu" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("cảnh 3D tiếp tục chuyển động sau khi đo FPS, không lỗi console", async ({ page, browserName }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  const canvas = page.locator("[data-hero-canvas]");
  const ok = browserName === "chromium" ? /^running$/ : /^(running|paused|failed)$/;
  await expect(canvas).toHaveAttribute("data-state", ok, { timeout: 15_000 });
  if (browserName === "chromium") {
    await expect(canvas).toHaveAttribute("data-fps", /^\d+$/, { timeout: 15_000 });
    await expect(canvas).toHaveAttribute("data-state", "running");
  }
  expect(errors).toEqual([]);
});

test("giảm chuyển động: cảnh 3D chỉ vẽ một khung tĩnh", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "chỉ cần kiểm trên một engine");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-hero-canvas]")).toHaveAttribute("data-state", "static", { timeout: 15_000 });
});

test("trang chủ: 4 thẻ hướng nghiên cứu (sơ đồ + tên, ít chữ) mở chi tiết bằng bàn phím", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const gallery = page.locator(".exhibit-gallery");
  await expect(gallery.locator("canvas[data-kind]")).toHaveCount(4);
  await expect(gallery.locator(".glass-title")).toHaveCount(4);
  await expect(gallery.locator("p")).toHaveCount(0); // tóm tắt nằm ở trang Nghiên cứu
  // Chủ lab bỏ nút dừng chuyển động và dòng chú thích dưới sơ đồ (09/12).
  await expect(page.getByRole("button", { name: "Chuyển động" })).toHaveCount(0);
  await expect(gallery.getByText("Dữ liệu minh họa", { exact: true })).toHaveCount(0);
  const card = gallery.getByRole("link", { name: "Giám sát và dự báo môi trường" });
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/nghien-cuu\/#moi-truong$/);
});

test("hướng nghiên cứu: đủ 4 hướng đã duyệt, mỗi hướng có tên tiếng Anh và chủ đề", async ({ page }) => {
  await page.goto("/nghien-cuu/");
  const titles = [
    "Dự báo năng lượng tái tạo",
    "Giám sát và chẩn đoán sự cố thiết bị",
    "Giám sát và dự báo môi trường",
    "Tối ưu năng lượng và giảm phát thải",
  ];
  for (const name of titles) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await expect(page.getByText("Renewable Energy Forecasting")).toBeVisible();
  await expect(page.getByRole("list", { name: "Chủ đề nghiên cứu" })).toHaveCount(4);
  // Đã duyệt: không còn nhãn nháp nào lọt ra bản build.
  await expect(page.getByText("chờ chủ lab duyệt")).toHaveCount(0);
});

test("trang 404 và trang tin nháp không có trong bản build", async ({ page }) => {
  const res = await page.goto("/tin-tuc/2026-12-08-ra-mat-website/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Không tìm thấy trang này");
});
