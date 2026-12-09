import { describe, expect, it } from "vitest";
import { formatDate, initials } from "../../src/lib/format";

describe("formatDate", () => {
  it("định dạng dd/mm/yyyy", () => {
    expect(formatDate(new Date("2026-12-08T00:00:00Z"))).toBe("08/12/2026");
  });
});

describe("initials", () => {
  it("lấy chữ cái đầu của tên gọi và họ, giữ dấu tiếng Việt", () => {
    expect(initials("Nguyễn Văn An")).toBe("NA");
    expect(initials("Đức")).toBe("Đ");
  });
});
