import { describe, expect, it } from "vitest";
import { PLACEHOLDER, isFilled, latest, selectVisible } from "../../src/lib/visibility";

const e = (id: string, data: Record<string, unknown>) => ({ id, data });

describe("isFilled", () => {
  it("coi undefined, null, chuỗi rỗng và [CẦN ĐIỀN] là thiếu", () => {
    for (const v of [undefined, null, "", "   ", PLACEHOLDER, ` ${PLACEHOLDER} `, []]) {
      expect(isFilled(v)).toBe(false);
    }
  });
  it("coi chuỗi, số (kể cả 0) và mảng có phần tử là có", () => {
    for (const v of ["12", "a", 0, 450, ["x"]]) expect(isFilled(v)).toBe(true);
  });
});

describe("selectVisible", () => {
  const all = [
    e("b", { consent: true, order: 2 }),
    e("a", { consent: true, order: 1 }),
    e("x", { consent: false, order: 0 }),
    e("y", { order: 0 }), // thiếu trường → ẩn
  ];
  const allowed = (m: { data: Record<string, unknown> }) => m.data.consent === true;

  it("production: chỉ giữ mục được phép, sắp theo order", () => {
    expect(selectVisible(all, allowed).map((s) => s.entry.id)).toEqual(["a", "b"]);
  });

  it("dev: giữ cả mục bị ẩn nhưng đánh dấu hidden", () => {
    const r = selectVisible(all, allowed, true);
    expect(r.map((s) => [s.entry.id, s.hidden])).toEqual([
      ["x", true],
      ["y", true],
      ["a", false],
      ["b", false],
    ]);
  });

  it("mục thiếu order xếp cuối", () => {
    const r = selectVisible([e("n", { consent: true }), e("o", { consent: true, order: 5 })], allowed);
    expect(r.map((s) => s.entry.id)).toEqual(["o", "n"]);
  });
});

describe("latest", () => {
  const n = (id: string, date: string, draft?: boolean) => ({ id, data: { date: new Date(date), draft } });
  const news = [n("1", "2026-01-01"), n("2", "2026-03-01", true), n("3", "2026-02-01"), n("4", "2025-12-01")];
  it("production: bỏ bản nháp, mới nhất trước, lấy n tin", () => {
    expect(latest(news, 2).map((n) => n.entry.id)).toEqual(["3", "1"]);
  });
  it("dev: giữ bản nháp, đánh dấu hidden", () => {
    expect(latest(news, 2, true).map((n) => [n.entry.id, n.hidden])).toEqual([
      ["2", true],
      ["3", false],
    ]);
  });
});
