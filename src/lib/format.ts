export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(d);
}

/** Tên Việt: chữ cái đầu của họ + của tên gọi (từ cuối). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = [...parts[0]][0] ?? "";
  if (parts.length === 1) return first.toLocaleUpperCase("vi");
  const last = [...parts[parts.length - 1]][0] ?? "";
  return (first + last).toLocaleUpperCase("vi");
}
