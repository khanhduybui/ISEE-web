export const researchDiagrams: Partial<Record<string, { kind: DiagramKind; label: string }>> = {
  "du-bao": { kind: "forecast", label: "Công suất điện mặt trời đo được, đường dự báo và dải bất định." },
  "chan-doan-canh-bao-som": { kind: "vibration", label: "Tín hiệu rung của thiết bị, với một đoạn vượt ngưỡng minh họa." },
  "moi-truong": { kind: "air", label: "Mạng trạm đo PM₂.₅ truyền dữ liệu về điểm tổng hợp." },
  "toi-uu-nang-luong": { kind: "storage", label: "Hệ điện mặt trời cấp tải và sạc pin. Khi thiếu nắng, pin xả để cấp tải." },
};

export type DiagramKind = "forecast" | "vibration" | "air" | "storage";
type Point = readonly [number, number];
type Context = CanvasRenderingContext2D;

export const DIAGRAM_WIDTH = 320;
export const DIAGRAM_HEIGHT = 212;
/** Chế độ gọn (trang chủ): chỉ giữ dải hình vẽ y ∈ [PLAIN_TOP, PLAIN_TOP + PLAIN_HEIGHT], bỏ tiêu đề và chú giải. */
export const PLAIN_TOP = 34;
export const PLAIN_HEIGHT = 150;
let plainMode = false;
const GRID = "#aec3b9";
const INK = "#254640";
const GREEN = "#16765a";
const ORANGE = "#a44825";

function lines(ctx: Context, points: readonly Point[], color = INK, width = 1.3, dashed = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [4, 5] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function dot(ctx: Context, x: number, y: number, r: number, color: string, fill = true) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  if (fill) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function label(ctx: Context, text: string, x: number, y: number, color = INK) {
  if (plainMode && (y < 30 || y > 170)) return; // tiêu đề phía trên và chú giải phía dưới
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function chart(ctx: Context, title: string) {
  label(ctx, title, 14, 24);
  for (let y = 49; y < 157; y += 27) lines(ctx, [[15, y], [303, y]], GRID, 0.65);
  lines(ctx, [[15, 41], [15, 157], [303, 157]], INK, 1);
  label(ctx, "Thời gian →", 234, 177);
}

const measured: Point[] = [[15,145],[34,133],[56,101],[72,105],[94,79],[119,64],[141,75]];
const predicted: Point[] = [[141,75],[160,60],[185,63],[209,84],[233,91],[254,123],[279,137],[303,146]];

function forecast(ctx: Context, time: number) {
  chart(ctx, "Công suất điện mặt trời");
  ctx.beginPath();
  predicted.forEach(([x,y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y - 9 - i));
  [...predicted].reverse().forEach(([x,y], i) => ctx.lineTo(x, Math.min(157, y + 16 - i)));
  ctx.closePath();
  ctx.fillStyle = "#94d3ad88";
  ctx.fill();
  lines(ctx, [[141,42],[141,157]], GRID, 1.4, true);
  lines(ctx, measured, INK, 2);
  lines(ctx, predicted, GREEN, 2.4, true);
  const index = (time * 1.4) % (predicted.length - 1);
  const [x1, y1] = predicted[Math.floor(index)];
  const [x2, y2] = predicted[Math.floor(index) + 1];
  const mix = index % 1;
  const x = x1 + (x2 - x1) * mix;
  const y = y1 + (y2 - y1) * mix;
  lines(ctx, [[x,46],[x,157]], GREEN, 0.75);
  dot(ctx, x, y, 4.4, GREEN);
  label(ctx, "Đo được", 16, 200);
  label(ctx, "Dự báo · dải bất định", 131, 200, GREEN);
}

const signal: Point[] = Array.from({ length: 161 }, (_, i) => {
  const burst = Math.exp(-(((i - 115) / 12) ** 2));
  return [15 + i * 1.8, 101 + (8 + 44 * burst) * Math.sin(i * 0.74) + 3 * Math.sin(i * 1.83)] as const;
});

function vibration(ctx: Context, time: number) {
  chart(ctx, "Tín hiệu rung");
  const head = Math.min(160, Math.floor(160 * ((time / 5) % 1)));
  lines(ctx, [[15,68],[303,68]], ORANGE, 1.5, true);
  lines(ctx, [[15,135],[303,135]], ORANGE, 1, true);
  lines(ctx, signal, GRID, 1);
  lines(ctx, signal.slice(0, head + 1), INK, 1.8);
  const [x, y] = signal[head];
  lines(ctx, [[x,42],[x,157]], GREEN, 1);
  dot(ctx, x, y, 4, y < 68 || y > 135 ? ORANGE : GREEN);
  lines(ctx, [[15,196],[39,196]], ORANGE, 1.5, true);
  label(ctx, "Ngưỡng minh họa", 48, 200, ORANGE);
}

const sensors: Point[] = [[59,64],[92,119],[59,155],[193,54],[244,78],[262,144]];
const center: Point = [157,105];
const contours = Array.from({ length: 6 }, (_, row) => {
  const y = 44 + row * 25;
  return Array.from({ length: 56 }, (_, i) => [
    15 + i * 5.2,
    y + 9 * Math.sin(i * 0.13 + y / 28) + 4 * Math.cos(i * 0.25),
  ] as const);
});

function air(ctx: Context, time: number) {
  label(ctx, "Mạng quan trắc PM₂.₅", 14, 24);
  contours.forEach((contour) => lines(ctx, contour, GRID, 0.65));
  sensors.forEach(([x,y], i) => {
    lines(ctx, [[x,y], center], GRID, 1.2, true);
    dot(ctx, x, y, 6, GREEN, false);
    dot(ctx, x, y, 2.5, INK);
    const p = ((time * 0.55 + i * 0.29) % 1);
    dot(ctx, x + (center[0] - x) * p, y + (center[1] - y) * p, 3, GREEN);
  });
  dot(ctx, ...center, 15, "#dcefe4");
  dot(ctx, ...center, 15, GREEN, false);
  dot(ctx, ...center, 5, GREEN);
  dot(ctx, ...center, 17 + 4 * (1 + Math.sin(time * 3)), "#82b9a4", false);
  dot(ctx, 23, 195, 4, GREEN, false);
  label(ctx, "Trạm đo", 35, 200);
  dot(ctx, 158, 195, 4, GREEN);
  label(ctx, "Tổng hợp dữ liệu", 172, 200);
}

function flow(ctx: Context, a: Point, b: Point, time: number) {
  lines(ctx, [a, b], GREEN, 2);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  lines(ctx, [
    [b[0] - 8 * Math.cos(angle - 0.55), b[1] - 8 * Math.sin(angle - 0.55)],
    b,
    [b[0] - 8 * Math.cos(angle + 0.55), b[1] - 8 * Math.sin(angle + 0.55)],
  ], GREEN, 2);
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.9 + i / 3) % 1;
    dot(ctx, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, 2.6, "#c75b31");
  }
}

function storage(ctx: Context, time: number) {
  const phase = (time / 8) % 1;
  const charging = phase < 0.5;
  label(ctx, charging ? "Có nắng · sạc pin" : "Thiếu nắng · xả pin", 14, 24);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  [[15,62],[227,62],[121,128]].forEach(([x,y]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, 78, 40, 8);
    ctx.stroke();
  });
  label(ctx, "Điện PV", 27, 87);
  label(ctx, "Tải", 256, 87);
  label(ctx, "Pin lưu trữ", 125, 189);
  const level = 0.25 + 1.3 * Math.min(phase, 1 - phase);
  ctx.strokeRect(141, 141, 38, 15);
  ctx.fillStyle = GREEN;
  ctx.fillRect(144, 144, 32 * level, 9);
  ctx.fillRect(179, 145, 3, 7);
  lines(ctx, [[94,82],[226,82]], GRID);
  lines(ctx, [[160,82],[160,126]], GRID);
  if (charging) {
    flow(ctx, [96,82], [159,82], time);
    flow(ctx, [160,85], [160,124], time);
  } else {
    flow(ctx, [160,125], [160,83], time);
  }
  flow(ctx, [164,82], [224,82], time);
}

const drawings: Record<DiagramKind, (ctx: Context, time: number) => void> = { forecast, vibration, air, storage };
export function drawResearchDiagram(ctx: Context, kind: DiagramKind, time: number, plain = false) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  ctx.save();
  if (plain) ctx.translate(0, -PLAIN_TOP);
  plainMode = plain;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  drawings[kind](ctx, time);
  plainMode = false;
  ctx.restore();
}

