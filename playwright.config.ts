import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2, // 3 trình duyệt chạy song song nhiều worker làm máy dev hết RAM
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: "http://localhost:4400" },
  webServer: {
    command: "npx astro preview --port 4400",
    url: "http://localhost:4400",
    reuseExistingServer: false, // không dùng nhầm server dev đang chạy
    timeout: 60_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});
