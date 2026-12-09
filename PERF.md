# Nhật ký hiệu năng: cảnh 3D trang chủ

Máy đo: GPU AMD Radeon tích hợp (ANGLE/D3D11), màn 1920×1080, đang đặt 75 Hz (tối đa 100 Hz).
Công cụ: `scripts/perf-hero.mjs` (FPS, thời gian CPU mỗi khung), `scripts/bench-hero.mjs` (thời gian GPU mỗi khung).
Cả hai cần `npm run build` và `npx astro preview --port 4400`; trang mở với `?perf`.

| Ý tưởng | Trước → Sau | Kết luận | Lý do |
|---|---|---|---|
| Bỏ bộ khoá 61 FPS; dự phòng không khoá 31 FPS | Tắt vsync: 32 → 190–253 FPS. Vsync 60 Hz: 60 → 60, p95 khoảng cách khung 16,7 ms | Giữ | Khoá 16,4 ms làm màn 75 Hz chỉ vẽ ~37,5 FPS (bỏ mỗi khung thứ hai), rồi dưới ngưỡng 40 nên bị hạ độ phân giải và khoá 31 FPS |
| (Đo) thời gian GPU mỗi khung | 1080p: ~5,5–6 ms; ×1,25: ~5,6–7,7 ms; ×1,5: ~7–10 ms | Không cần tối ưu GPU | Đủ cho 100 Hz (10 ms) ở 1080p; DPR ×1,5 sát ngưỡng, cơ chế hạ độ phân giải lo phần này |
| (Đo) CPU mỗi khung | p50 ~0,4 ms, p95 ~0,7 ms | Không cần tối ưu JS | Cập nhật 456 ma trận tấm pin rất rẻ |

Lưu ý: FPS không vượt tần số quét màn hình. Muốn thấy 90+ FPS cần đặt màn hình ở 100 Hz trong Windows.

## Hiệu ứng "lộng lẫy" Hướng nghiên cứu (08/12, Lighthouse mobile)

Mốc sau khi thêm hiệu ứng: trang Nghiên cứu 70 điểm (TBT 970 ms), trang chủ 91 (LCP 3,2 s).

| Ý tưởng | Trước → Sau | Kết luận | Lý do |
|---|---|---|---|
| Bỏ animation `background-position` của tiêu đề gradient | Nghiên cứu: 70 → 72/82, TBT 970 → 810/420 ms | Giữ | Lighthouse chỉ đích danh là animation không chạy trên GPU; cải thiện nhỏ, nhiễu lớn |
| (Đo) tắt hẳn cực quang + sao | Nghiên cứu: TBT → 0, 91 điểm; trang chủ không đổi (92, LCP 3,2 s) | Chẩn đoán | Thủ phạm TBT là cực quang và sao; LCP trang chủ do nguyên nhân khác |
| (Đo) chỉ tắt sao | Nghiên cứu: 85/89, TBT 310/190 ms | Chẩn đoán | Cả hai cùng tốn |
| Sao bỏ `filter: drop-shadow` (quầng vẽ trong SVG); cực quang tĩnh trên điện thoại | Nghiên cứu mobile: 91, TBT 0 (2/2 lần); desktop 99–100 | Giữ | Bộ lọc trên phần tử đang animate phải tính lại mỗi khung |
| Preload font chữ tiếng Việt (400, 700) | Trang chủ: 92 → 95, LCP 3,2 → 2,6 s (2/2 lần); Nghiên cứu không đổi | Giữ | Font tiếng Việt vốn chỉ tải ở đợt 2 sau khi dàn trang |

## 09/12: gỡ hiệu ứng D15 bản 08/12

Chủ lab không chọn thiết kế bản 08/12. Đã gỡ cực quang, sao lấp lánh, viền xoay và observer `data-live`, nên các đánh đổi hiệu năng ghi ở phần trên không còn áp dụng. Mục nghiên cứu mới chỉ animate `transform`/`opacity` (vạch chọn dòng, mũi tên, ảnh chuyển mờ dần) và tắt khi giảm chuyển động.

| Trang (Lighthouse mobile) | Bản 08/12 | Bản 09/12 |
|---|---|---|
| Trang chủ | 95 · LCP 2,6s · TBT 0 | 97 · LCP 2,3s · TBT 0 · CLS 0 |
| Nghiên cứu | 91 · LCP 3,3s · TBT 0 | 98 · LCP 2,2s · TBT 0 · CLS 0 |

## 09/12: mục Nghiên cứu nền ảnh cảnh 3D + thẻ kính mờ

Lighthouse trang chủ: mobile 97 · LCP 2,4s · TBT 0 · CLS 0. Desktop dao động mạnh ở **cả bản gốc** (commit c65a602) lẫn bản mới, vì lúc cảnh 3D khởi động (một tác vụ 100–900 ms quanh mốc 0,8s, "Unattributable") có khi rơi vào khung đo TBT, có khi không.

| Biến thể (desktop, mỗi dòng ≥3 lần) | TBT | Kết luận |
|---|---|---|
| Bản gốc c65a602 | 0, 0, 0, 170, 90, 720, 240 ms | Dao động sẵn có |
| Bản mới | 70, 470, 140, 300, 50, 20, 320 ms | Cùng dải với bản gốc |
| Bỏ ảnh nền | 0, 400, 290, 130, 20 ms | Không phải nguyên nhân |
| Bỏ 4 sơ đồ canvas | 140, 260, 60, 420, 50 ms | Không phải nguyên nhân |
| Bỏ `backdrop-filter` | 410, 80, 130, 150, 160 ms | Không phải nguyên nhân |

Giữ nguyên thiết kế. Nếu cần điểm desktop ổn định: cân nhắc khởi động cảnh 3D muộn hơn (sau TTI), chưa làm.
