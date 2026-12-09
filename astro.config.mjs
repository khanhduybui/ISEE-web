// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Tên miền: [CẦN ĐIỀN] (SPEC Q3). Bản này chỉ chạy local.
  i18n: {
    defaultLocale: "vi",
    locales: ["vi"],
    routing: { prefixDefaultLocale: false },
  },
  vite: { plugins: [tailwindcss()] },
});
