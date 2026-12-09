// Quét dist/ tìm các thứ không được lọt ra bản build (SPEC §8, ý tưởng §8).
// Chỉ bắt lỗi rõ ràng; rà nội dung sở hữu trí tuệ và tên đối tác vẫn cần người duyệt.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const rules = [
  { name: "nhãn [CẦN ĐIỀN]", re: /\[CẦN ĐIỀN\]/ },
  { name: "phần tử chỉ dành cho dev", re: /data-dev-only/ },
  { name: "địa chỉ IPv4", re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/ },
  { name: "số di động Việt Nam", re: /\b0[35789]\d{8}\b/ },
  { name: "file bản vẽ CAD", re: /\.(dwg|dxf)\b/i },
];

const files = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (extname(p) === ".html") files.push(p);
  }
};
walk(DIST);
if (files.length === 0) {
  console.error("guard: không thấy file .html trong dist/. Chạy `npm run build` trước.");
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const { name, re } of rules) {
    const m = text.match(re);
    if (m) {
      failed++;
      console.error(`✗ ${file.slice(DIST.length)}: ${name} → "${m[0]}"`);
    }
  }
}
if (failed) process.exit(1);
console.log(`✓ guard: ${files.length} trang, không phát hiện vi phạm.`);
