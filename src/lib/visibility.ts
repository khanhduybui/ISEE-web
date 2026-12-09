/**
 * Quy tắc ẩn/hiện nội dung (SPEC §3.2). Trang không tự lọc mà gọi các hàm ở đây.
 * - Production: chỉ hiện mục được phép (consent/public/không phải nháp).
 * - Dev (includeHidden = true): hiện cả mục bị ẩn, gắn cờ `hidden` để giao diện đánh dấu.
 */
export const PLACEHOLDER = "[CẦN ĐIỀN]";

export function isFilled(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === "string") {
    const s = v.trim();
    return s !== "" && s !== PLACEHOLDER;
  }
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export interface Shown<T> {
  entry: T;
  /** true = sẽ bị ẩn khi build production; chỉ thấy ở dev. */
  hidden: boolean;
}

type WithData = { data: object };
const orderOf = (e: WithData) => {
  const o = (e.data as { order?: unknown }).order;
  return typeof o === "number" ? o : Number.MAX_SAFE_INTEGER;
};

export function selectVisible<T extends WithData>(
  entries: T[],
  allowed: (e: T) => boolean,
  includeHidden = false,
): Shown<T>[] {
  return entries
    .filter((e) => includeHidden || allowed(e))
    .sort((a, b) => orderOf(a) - orderOf(b))
    .map((entry) => ({ entry, hidden: !allowed(entry) }));
}

export function latest<T extends { data: { date: Date; draft?: boolean } }>(
  entries: T[],
  n: number,
  includeHidden = false,
): Shown<T>[] {
  return [...entries]
    .filter((e) => includeHidden || !e.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .slice(0, n)
    .map((entry) => ({ entry, hidden: entry.data.draft === true }));
}

export const consented = (e: { data: { consent?: boolean } }) => e.data.consent === true;
export const notDraft = (e: { data: { draft?: boolean } }) => e.data.draft !== true;
export const isPublic = (e: { data: { public?: boolean } }) => e.data.public === true;
