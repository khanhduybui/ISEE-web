# Spec: Web giới thiệu ISEE Lab (bản đầu tiên)

> Nguồn: `Y_TUONG.md` (08/12/2026). Spec này chốt cách làm cho mục 9 "Bản đầu tiên". Khi spec và ý tưởng khác nhau, theo spec; đổi spec trước rồi mới đổi code.
> Trạng thái: **đã dựng bản local (08/12/2026)**. Kết quả kiểm tra ở §12.

## 0. Giả định

1. Web tĩnh, không server, không đăng nhập. Mọi thứ build ra `dist/`.
2. Chỉ tiếng Việt ở bản này. Tiếng Anh chỉ chừa chỗ (cấu hình i18n + file chuỗi giao diện), chưa dịch.
3. Trình duyệt hiện đại (Chrome, Firefox, Safari, Edge hai bản gần nhất). Không hỗ trợ IE.
4. Nội dung thật hầu hết chưa có. Bản build dùng **nội dung mẫu ghi rõ là mẫu** trong dev; bản build production tự ẩn khối thiếu dữ liệu (xem §3.2).
5. Người sửa nội dung biết sửa file `.md` qua GitHub, không cần biết Astro.
6. Máy dev: Node 22.18, npm 10.9, git 2.48 (đã kiểm tra).

## 1. Mục tiêu

Doanh nghiệp năng lượng, đối tác tài trợ và sinh viên vào trang chủ, trong khoảng 30 giây hiểu được: ISEE Lab làm AI cho hệ thống năng lượng **trên dữ liệu nhà máy thật**, có những hướng nghiên cứu nào, và bấm được vào nút liên hệ.

Người đọc ưu tiên: (1) doanh nghiệp năng lượng → (2) đối tác nghiên cứu, tài trợ → (3) sinh viên → (4) giảng viên, nhà tuyển dụng.

## 2. Phạm vi

### Làm

| Đường dẫn | Trang | Nội dung |
|---|---|---|
| `/` | Trang chủ | Phần đầu (câu định vị, họa tiết SVG, nút "Hợp tác với lab" → `/lien-he/#hop-tac`, "Tham gia lab" → `/lien-he/#tham-gia`) · dải số liệu · thẻ hướng nghiên cứu · dải sản phẩm và dự án (nhỏ hơn) · logo đối tác · 3 tin mới nhất |
| `/nghien-cuu/` | Nghiên cứu | Một trang, mỗi hướng một mục có anchor `#<slug>`: bài toán, cách tiếp cận (tổng quan), kết quả nổi bật, công bố liên quan, người phụ trách |
| `/san-pham/` | Sản phẩm và dự án | Một trang, mỗi mục có anchor `#<slug>`: mục tiêu, hướng nghiên cứu liên quan, đối tác, năm, trạng thái, link ngoài (nếu có). OPTIMA là một mục |
| `/thanh-vien/` | Thành viên | Nhóm theo vai trò: trưởng lab → nghiên cứu viên → NCS → học viên → sinh viên → cựu thành viên |
| `/lien-he/` | Liên hệ và tham gia | Địa chỉ, email chung, link "Xem bản đồ" (mở Google Maps), hai khối `#hop-tac` và `#tham-gia`, mỗi khối một nút `mailto:` có sẵn tiêu đề thư |
| `/tin-tuc/<slug>/` | Chi tiết tin | Tiêu đề, ngày, ảnh bìa, nội dung. **Không có trang danh sách tin** (để bản sau) |
| `/404` | Không tìm thấy | Link về trang chủ |

Chung cho mọi trang: header (logo/tên, menu 5 mục, nút đổi sáng/tối), footer (email chung, địa chỉ, "Đại học Bách khoa Hà Nội"), chế độ tối, responsive từ 360 px.

### Chưa làm

Trang quản trị (CMS), biểu mẫu có server, đăng nhập, nhúng demo OPTIMA chạy thật, blog, diễn đàn, trang danh sách Công bố, trang danh sách Tin tức, trang Tuyển sinh, bản tiếng Anh. Lý do: xem `Y_TUONG.md` §9.

### Quyết định đã chốt (so với ý tưởng)

| # | Vấn đề | Quyết định | Lý do |
|---|---|---|---|
| D1 | Trang chủ có "tin mới nhất" nhưng trang Tin tức để bản sau | Làm trang chi tiết tin `/tin-tuc/<slug>/`, không làm trang danh sách | Có chỗ để bấm vào, tốn ít công |
| D2 | Dữ liệu `[CẦN ĐIỀN]` | Production: khối nào thiếu dữ liệu thì ẩn cả khối. Dev: hiện nhãn `[CẦN ĐIỀN]` màu nổi | Không để chữ giữ chỗ lộ ra web thật |
| D3 | Hình nền phần đầu trang | **Cảnh 3D bằng three.js** (chủ lab yêu cầu 08/12): cánh đồng tấm pin xoay theo mặt trời đi qua bầu trời, đường cong công suất hình chuông vẽ dần theo giờ trong ngày. Lớp SVG tĩnh hiển thị trước và là fallback. three.js chỉ tải sau khi trang đã hiện (dynamic import khi rảnh), giới hạn DPR ≤ 1.5 và dừng khi cuộn khỏi màn hình hoặc tab ẩn. Nếu đo được dưới 40 FPS lúc khởi động, cảnh giảm độ phân giải và chạy tối đa khoảng 30 khung/giây. `prefers-reduced-motion` → chỉ một khung tĩnh | Đẹp hơn SVG mà vẫn giữ LCP/Lighthouse: phần chữ và SVG là nội dung chính, 3D chỉ là lớp trang trí tải sau |
| D8 | Bảng màu | Lấy từ logo: navy `#0B1E2C` + lá xanh `#8FD92F → #2E9E2E`. Vàng nắng `#f59e0b` làm điểm nhấn phụ (mặt trời), xanh trời cho đường dữ liệu | Logo là nhận diện chính thức; bảng màu ở ý tưởng chỉ là gợi ý |
| D3b | 3D trên điện thoại (bổ sung 08/12) | Màn < 768 px **không tải three.js**, dùng ảnh JPEG chụp sẵn từ chính cảnh 3D (`npm run capture:hero`, ~33 KB mỗi ảnh). `?force3d` để xem thử 3D trên điện thoại | Đo thực tế: khởi tạo WebGL tạo tác vụ dài 3,1 s trên Lighthouse mobile (CPU chậm 4x), Performance 51. Sau thay đổi: 96 |
| D3c | Bầu trời 3D (sửa 08/12) | Màu trời, sương mù, mặt đất và ánh sáng nền đổi theo độ cao mặt trời: đêm → bình minh/hoàng hôn (chân trời cam) → trưa. Nền tối ban ngày là xanh trời đậm thay vì đêm. Ban đêm mặt trời đi vòng nửa dưới để chu kỳ liền mạch. `?t=0..1.19` cố định thời điểm để xem thử | Trước đó trời là gradient tĩnh: nền tối thì mặt trời mọc mà trời vẫn tối |
| D10 | Phần đầu trang chủ (sửa 08/12 theo góp ý chủ lab) | Tên đầy đủ của lab là chữ lớn nhất trang (`h1`), lấy từ biển tên phòng: "Phòng thí nghiệm Hệ thống thông minh cho Năng lượng và Môi trường bền vững" / "ISEE: Intelligent Systems for Sustainable Energy and Environment". Bỏ ô "Mô phỏng minh họa" và các nút 01/02 hướng nghiên cứu. Cảnh 3D: camera gần ngang tầm mắt, cánh đồng pin xanh dương trải hết chiều ngang phía dưới, trời + mặt trời + đường cong ở nửa phải; bỏ lưới mặt đất; canvas `alpha: false` | Bên trái trống, bên phải dày; lưới đất trông nghiệp dư; mặt trời không rõ trên nền sáng |
| D11 | Cảnh 3D và hướng nghiên cứu (sửa 08/12 theo góp ý chủ lab) | Bỏ đường cong công suất và hạt dữ liệu. Mặt trời = đĩa ấm viền mềm + quầng + hào quang, trời có vầng tán xạ quanh mặt trời. Mặt đất = cỏ khô không nhận ánh sáng (màu theo giờ), texture lặp liền mạch, bóng mềm dưới mỗi hàng pin. Hướng nghiên cứu chỉ ở mức chung: tiêu đề + một câu + từ khoá; bỏ Bài toán/Cách tiếp cận/Kết quả nổi bật và hình biểu đồ nhỏ (các trường vẫn để tuỳ chọn trong schema) | Mặt trời, mặt đất "chưa đẹp"; hướng nghiên cứu cần chung chung |
| D12 | Nội dung hướng nghiên cứu (sửa 08/12; 4 hướng đã được duyệt, viết theo giọng tầm nhìn: "hướng tới", không khẳng định kết quả chưa có; thêm trường `description`, `topics`) | 2 hướng hiện có đổi sang thuật ngữ chuẩn + tên tiếng Anh: "Dự báo năng lượng tái tạo", "Giám sát và chẩn đoán sự cố thiết bị". Thêm trường `titleEn`, `draft`. 2 hướng **nháp** suy từ tên lab ("Giám sát và dự báo môi trường", "Tối ưu năng lượng và giảm phát thải") có `draft: true`: chỉ hiện khi chạy dev kèm nhãn "chờ chủ lab duyệt", không lên bản build (có test e2e) | Tên lab có mảng Môi trường nhưng chưa hướng nào nói tới; tên hướng cũ chưa đúng thuật ngữ |
| D13 | Trang chủ cuộn từng màn hình (08/12; đã thay bởi D16) | Mỗi mục (phần đầu, Nghiên cứu, Sản phẩm và dự án, Thành viên, kêu gọi hợp tác) cao đúng một màn hình. Máy tính/tablet (≥768×600): CSS scroll-snap + `src/scripts/section-pager.ts` (một nấc chuột/phím = một mục; khoá theo `e.timeStamp` chống trượt khi vuốt trackpad; mục cao hơn màn hình vẫn cuộn bên trong). Điện thoại cuộn thường. Thêm mục Thành viên (tối đa 6 người + dải số liệu) lên trang chủ | Chủ lab muốn 1 lướt = 1 mục. CSS snap đơn thuần bị trình duyệt kéo về mục cũ với một nấc chuột (~120px) |
| D14 | Độ mượt cảnh 3D (08/12) | Bỏ bộ khoá 61 FPS: cảnh vẽ theo đúng tần số màn hình (60/75/90/100/120/144 Hz). Dự phòng: dưới 50 FPS thì hạ độ phân giải, vẫn dưới 30 thì khung tĩnh; không khoá nhịp. Một ngày 28 s + đêm 5 s. Số đo và công cụ đo ở `PERF.md` | Bộ khoá 16,4 ms làm màn 75 Hz chỉ còn ~37,5 FPS rồi tụt xuống 31 FPS độ phân giải thấp; GPU thật chỉ cần ~6 ms/khung ở 1080p |
| D15 | Thiết kế Hướng nghiên cứu (09/12) | Trang chủ: nền là ảnh chụp từ chính cảnh 3D của phần đầu trang (góc thấp nhìn trời, nắng chiều; `scripts/capture-research-bg.mjs`, tham số `?cam=` chỉ dùng khi chụp), header trong suốt như phần đầu trang (chỉ có nền ở mục đánh dấu `data-header-solid`). Tiêu đề chữ chuyển màu lá → ngọc → trời. 4 thẻ kính mờ (một hàng từ 1100px, 2×2 ở tablet): sơ đồ động gọn (bỏ tiêu đề, chú giải và khung giấy) + tên tiếng Việt + tên tiếng Anh; tóm tắt để ở trang Nghiên cứu. Chủ lab bỏ nút dừng chuyển động (09/12): sơ đồ chỉ đứng yên khi hệ điều hành bật giảm chuyển động. Trên điện thoại, các mục xếp dọc. Trang Nghiên cứu: mục lục đầu trang, mỗi hướng một chương với một khung sơ đồ tĩnh | Chủ lab yêu cầu hình minh họa đúng trọng tâm và chuyển động theo nội dung |
| D16 | Trang chủ lướt ngang (09/12, thay D13) | Máy tính/tablet (≥768×600): `<main>` là dải trượt ngang, mỗi mục rộng một màn hình. Lăn chuột dọc/ngang, vuốt trackpad, phím ←→↑↓/PageUp/PageDown/Space/Home/End: mỗi lần đúng một mục; hiệu ứng trượt 900 ms (ease-in-out bậc 3), tức thời khi giảm chuyển động. Thanh điều hướng đáy màn hình: số mục, tên mục, vạch bấm được, nút trước/sau. Hết mục cuối thì lăn xuống footer. Điện thoại giữ cuộn dọc | Chủ lab muốn lướt ngang "cho đẳng cấp"; điện thoại không lướt ngang vì dễ đụng thao tác quay lại của trình duyệt |
| D17 | Morph phần đầu trang ↔ Nghiên cứu (09/12) | Máy tính/tablet khi cảnh 3D chạy (`html[data-stage="live"]`, không bật khi giảm chuyển động): cảnh 3D là sân khấu chung cố định sau mục 0–1, mục Nghiên cứu nền trong suốt. Chuyển 0↔1 không trượt mà Morph: camera bay 1,4 s sang góc thấp nhìn trời (`setView` trong `hero-scene.ts`), tên lab biến thành tiêu đề "Hướng nghiên cứu" (View Transitions API, tên `m-title`), các dòng còn lại mờ lên ra; 4 thẻ nổi lên lần lượt từ chân trời, lúc ra thì chìm xuống. Mục ≥2 có nền đặc nằm trên sân khấu; tới đó sân khấu ẩn để cảnh 3D ngừng vẽ. Không có View Transitions: chuyển tức thì, thẻ vẫn có hiệu ứng vào. Ảnh nền tĩnh (D15) dùng khi không có sân khấu | Chủ lab muốn hiệu ứng như Morph của PowerPoint; nền mục Nghiên cứu vốn là cùng cảnh 3D ở góc khác |
| D18 | Thẻ Hướng nghiên cứu đứng trong cảnh 3D (09/12) | Lướt ngang: 2 thẻ gần (01, 02) cỡ 1 ở hai bên cánh đồng, chân thẻ tại 86% chiều cao, kẹp thanh điều hướng ở giữa; 2 thẻ xa (03, 04) cỡ 0,8 ở đường chân trời (60%). Khi cảnh 3D chạy, mỗi thẻ neo vào một điểm trong không gian (`trackAnchors` trong `hero-scene.ts`, dựng từ vị trí màn hình ở góc nhìn Nghiên cứu): mỗi khung chiếu ra vị trí và cỡ theo khoảng cách tới camera, nên khi Morph các thẻ trồi lên cùng camera và trôi nhẹ theo chuột. Thẻ vẫn là HTML (chữ sắc, bấm được, đọc được bằng trình đọc màn hình); có bóng đổ dưới chân. Không có cảnh 3D: CSS đặt thẻ ở đúng các vị trí đó trên ảnh nền. Lớp phủ sáng bên trái của phần đầu trang mờ đi ở góc nhìn Nghiên cứu. Điện thoại: danh sách dọc | Chủ lab thấy cụm 2×2 bên trái "dồn một chỗ, mất cân đối"; chọn phương án D trong 4 phương án |
| D9 | Deploy | Chỉ chạy local ở bản này (chủ lab yêu cầu 08/12) | Host và tên miền tính sau (Q3) |
| D4 | "Bản đồ" ở trang Liên hệ | Link mở Google Maps, không nhúng iframe | Iframe bản đồ làm tụt điểm Performance và gửi dữ liệu người xem cho bên thứ ba |
| D5 | "Mẫu hợp tác / tham gia" | Hai nút `mailto:` có `subject` soạn sẵn | Đúng §9: chưa cần server |
| D6 | Font | **Be Vietnam Pro**, tự host qua `@fontsource`, chỉ nạp các độ đậm 400/600/700 | Không gọi Google Fonts lúc chạy; dấu tiếng Việt chuẩn |
| D7 | Chế độ tối | **Mặc định nền sáng** cho mọi người xem, không theo hệ điều hành (chủ lab yêu cầu 08/12). Nút đổi vẫn còn, lưu lựa chọn vào `localStorage`; script nội tuyến trong `<head>` để không bị nháy màu | Nhận diện thống nhất "ánh nắng và dữ liệu"; người thích nền tối vẫn tự chuyển được |

## 3. Nội dung và dữ liệu

### 3.1 Content collections (`src/content.config.ts`, schema bằng zod)

```
src/content/
  members/<slug>.md        name, role (lead|researcher|phd|master|student|alumni), photo?, research[] (slug hướng NC),
                           links {scholar?, github?, linkedin?}, order (số), consent (boolean, mặc định false)
  research/<slug>.md       title, summary, problem, approach, highlights[], lead? (slug thành viên),
                           related_publications[] (id công bố), order
  projects/<slug>.md       title, kind (product|project), summary, goal, research[], partner?, years, status (active|done),
                           url?, image?, public (boolean, mặc định false), order
  publications/<id>.md     title, authors[], venue, year, type (journal|conference|thesis|patent), doi?, pdf?, topics[]
  news/<YYYY-MM-DD>-<slug>.md   title, date, cover?, summary
src/data/site.json         tên lab, tên đầy đủ?, khẩu hiệu?, email, điện thoại chung?, địa chỉ?, link bản đồ?,
                           stats[] {label, value?}, partners[] {name, logo, url?, consent}
```

Cho thêm trường `kind` vào `projects` (ý tưởng chưa có) để tách "sản phẩm" và "dự án" trên cùng một trang.

### 3.2 Quy tắc hiển thị

- `members`: chỉ hiện khi `consent: true`. `projects`: chỉ hiện khi `public: true`. `partners`: chỉ hiện khi `consent: true`. Thiếu trường thì coi là `false`.
- Một số liệu trong `stats` không có `value` → bỏ số đó. Không còn số nào → ẩn cả dải số.
- Không có đối tác nào hiển thị được → ẩn khối logo. Không có tin → ẩn khối tin.
- Trường văn bản có giá trị đúng bằng `"[CẦN ĐIỀN]"` được coi là thiếu.
- Toàn bộ logic trên nằm trong `src/lib/visibility.ts` (hàm thuần, có unit test). Trang không tự lọc.

### 3.3 Nội dung mẫu ban đầu

- 2 hướng nghiên cứu từ `Y_TUONG.md` §3 (Dự báo; Chẩn đoán và cảnh báo sớm). Chỉ viết ở mức tổng quan, đúng §8.1 của ý tưởng.
- OPTIMA: mục `kind: product`, `public: true`, mô tả "chỉ đọc dữ liệu", ảnh demo để trống tới khi có ảnh bản đồ giả định.
- Thành viên, dự án khác, công bố, tin: **1 file mẫu mỗi loại**, tên file bắt đầu `_mau-`, `consent/public: false`. Không bịa tên người, số liệu hay đối tác.

## 4. Công nghệ

| Thành phần | Lựa chọn |
|---|---|
| Framework | Astro, bản stable mới nhất lúc `npm create astro@latest`, khoá version qua `package-lock.json` |
| CSS | Tailwind CSS v4 qua `@tailwindcss/vite` |
| Font | `@fontsource/be-vietnam-pro` |
| Ảnh | `astro:assets` (`<Image>`): tự ra AVIF/WebP, có `width/height` |
| i18n | Cấu hình `i18n` của Astro: `defaultLocale: "vi"`, `locales: ["vi"]`, không tiền tố. Chuỗi giao diện trong `src/i18n/vi.ts` |
| Test | Vitest (unit), Playwright (trình duyệt), `@axe-core/playwright` (a11y), `@lhci/cli` (Lighthouse) |
| JS phía client | Script đổi sáng/tối, menu điện thoại, đếm số, hiện dần khi cuộn. Không dùng framework UI (React/Vue) |
| 3D | `three` (chỉ cảnh trang chủ, tải sau, xem D3) |

Màu (token CSS, định nghĩa trong `src/styles/global.css` bằng `@theme`):

| Token | Sáng | Tối |
|---|---|---|
| `--color-ink` (chữ) | `#0b2545` | `#e2e8f0` |
| `--color-bg` | `#f8fafc` | `#0b1626` |
| `--color-sky` (chữ, link) | `#0369a1` (5.67:1) | `#38bdf8` (8.47:1) |
| `--color-sky-deco` (trang trí) | `#0ea5e9` | `#0ea5e9` |
| `--color-sun` (nhấn) | `#f59e0b` (chỉ làm nền/viền; chữ trên nền vàng dùng `#0b2545`, 7.16:1) | `#fbbf24` (10.87:1) |

Tỉ lệ tương phản đã tính theo công thức WCAG. Màu `#0ea5e9` trong ý tưởng chỉ đạt 2.65:1 trên nền `#f8fafc`, còn `#f59e0b` chỉ đạt 2.05:1, nên cả hai không được dùng làm màu chữ. Màu chữ chính: `#0b2545` trên `#f8fafc` đạt 14.71:1, `#e2e8f0` trên `#0b1626` đạt 14.72:1. axe sẽ đo lại khi kiểm tra.

**Cập nhật theo D8 (thay bảng trên):**

| Token | Sáng | Tối |
|---|---|---|
| `ink` (chữ) | `#0B1E2C` (16.23:1 trên `#f8fafc`) | `#e6edf3` (16.07:1 trên `#07111c`) |
| `muted` | `#475569` (7.24:1) | `#94a3b8` (7.41:1) |
| `bg` / `surface` | `#f8fafc` / `#ffffff` | `#07111c` / `#0d1b2a` |
| `leaf` (chữ, link màu thương hiệu) | `#237a23` (5.17:1) | `#8FD92F` (10.49:1) |
| `leaf-deco` (gradient logo, chỉ trang trí) | `#8FD92F → #2E9E2E` | như sáng |
| `sun` (chỉ trang trí) | `#f59e0b` | `#fbbf24` |
| `sky` (chữ dữ liệu) | `#0369a1` | `#38bdf8` |
| Nút chính | nền `#0B1E2C`, chữ trắng | nền `#8FD92F`, chữ `#0B1E2C` (9.81:1) |

`#2E9E2E` của logo chỉ đạt 3.32:1 trên nền sáng nên không dùng cho chữ nhỏ. Logo nội tuyến dùng `currentColor` cho phần chữ để tự đổi màu trong chế độ tối.

## 5. Lệnh

```
npm install                 # cài phụ thuộc
npm run dev                 # dev server http://localhost:4321 (hiện nhãn [CẦN ĐIỀN])
npm run build               # astro check && astro build → dist/
npm run preview             # xem bản build
npm test                    # vitest run (unit)
npm run test:e2e            # playwright test (chạy trên bản preview)
npm run lhci                # lhci autorun, cấu hình mobile, ngưỡng 0.9 cả 4 mục
npm run guard               # node scripts/guard.mjs: quét dist/ theo §8 (xem §7)
```

## 6. Cấu trúc thư mục

```
src/
  components/      Header, Footer, ThemeToggle, Hero, HeroPattern (SVG), StatStrip, ResearchCard,
                   ProductCard, PartnerLogos, NewsCard, MemberCard, Placeholder
  layouts/         BaseLayout.astro (head, SEO meta, script chống nháy màu)
  pages/           index, nghien-cuu, san-pham, thanh-vien, lien-he, tin-tuc/[slug], 404
  content/         xem §3.1
  content.config.ts
  data/site.json
  lib/             visibility.ts, format.ts (ngày, số kiểu Việt Nam)
  i18n/vi.ts
  styles/global.css
public/            favicon, robots.txt
tests/unit/        *.test.ts (Vitest)
tests/e2e/         *.spec.ts (Playwright)
scripts/guard.mjs
```

## 7. Kiểu code

- TypeScript strict (`astro/tsconfigs/strict`). Tên component PascalCase, tên file nội dung kebab-case không dấu.
- Không chuỗi tiếng Việt cứng trong component dùng chung; lấy từ `src/i18n/vi.ts`. Nội dung riêng từng trang được viết trong `.md`.
- Trang chỉ gọi hàm trong `src/lib/visibility.ts` để lấy dữ liệu đã lọc.

```ts
// src/lib/visibility.ts
export const PLACEHOLDER = "[CẦN ĐIỀN]";

export const isFilled = (v: unknown): boolean =>
  v !== undefined && v !== null && v !== "" && v !== PLACEHOLDER;

export const visibleMembers = <T extends { data: { consent?: boolean; order: number } }>(all: T[]) =>
  all.filter((m) => m.data.consent === true).sort((a, b) => a.data.order - b.data.order);
```

```astro
---
// src/components/StatStrip.astro
import site from "../data/site.json";
import { isFilled } from "../lib/visibility";
const stats = site.stats.filter((s) => isFilled(s.value));
---
{stats.length > 0 && (
  <ul class="grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
    {stats.map((s) => <li><b class="text-3xl">{s.value}</b><span>{s.label}</span></li>)}
  </ul>
)}
```

## 8. Kiểm thử

| Cấp | Công cụ | Kiểm cái gì |
|---|---|---|
| Unit | Vitest | `visibility.ts`: consent/public thiếu → ẩn; `[CẦN ĐIỀN]` → coi là thiếu; sắp xếp theo `order`. `format.ts`: ngày `dd/mm/yyyy` |
| Schema | `astro check` + zod | File `.md` sai schema → build lỗi, báo đúng tên file |
| E2E | Playwright (Chromium, WebKit, Firefox) | Với cả 5 trang + 1 trang tin, ở 360 px và 1280 px, sáng và tối: không cuộn ngang (`scrollWidth <= clientWidth`); cỡ chữ thân bài ≥ 16 px; Tab đi hết menu và nút, có viền focus; nút đổi sáng/tối giữ lựa chọn sau khi tải lại; chụp màn hình lưu `tests/e2e/screenshots/` |
| A11y | axe-core | 0 lỗi mức `serious`/`critical`, gồm tương phản, ở cả hai chế độ |
| Hiệu năng | Lighthouse CI | Mobile preset, ≥ 0.9 cả Performance, Accessibility, Best Practices, SEO cho 5 trang |
| Thêm nội dung | E2E | Copy một file thành viên mẫu, đặt `consent: true`, build lại → thẻ xuất hiện; không sửa file code nào |
| Bảo mật nội dung | `scripts/guard.mjs` | các file `.html` trong `dist/` không chứa: chuỗi `[CẦN ĐIỀN]`, thuộc tính `data-dev-only`, địa chỉ IPv4, số điện thoại di động VN (`0[35789]\d{8}`), đuôi `.dwg/.dxf`. Gặp là exit 1 |

`guard.mjs` chỉ bắt lỗi rõ ràng. Rà §8 của ý tưởng (phương pháp sáng chế, tên đối tác) vẫn phải do người đọc duyệt; script không thay được bước này.

## 9. Ranh giới

**Luôn làm**
- Tuân thủ `Y_TUONG.md` §8 (sáng chế, dữ liệu nhà máy, tên đối tác, thông tin cá nhân, OPTIMA chỉ đọc).
- Chạy `npm test && npm run build && npm run guard` trước mỗi commit.
- Thiếu nội dung thì để `[CẦN ĐIỀN]`, không bịa.
- Tắt mọi chuyển động khi `prefers-reduced-motion: reduce`. Hiệu ứng chạy một lần, không lặp vô hạn.

**Hỏi trước**
- Thêm phụ thuộc ngoài danh sách ở §4.
- Đổi cấu trúc URL hoặc schema nội dung sau khi đã có nội dung thật.
- Chọn host và cấu hình deploy (cần tên miền, xem câu hỏi Q3).
- Viết bất kỳ số liệu kết quả nào của hướng "Chẩn đoán và cảnh báo sớm".

**Không bao giờ**
- Viết công thức, ngưỡng, đặc trưng hay cách ghép mô hình của dự báo 72 giờ và cảnh báo nhiệt.
- Dùng bản vẽ CAD, sơ đồ mặt bằng, tọa độ, IP, tên máy, tài khoản, ảnh SCADA.
- Đưa tên hoặc logo đối tác khi `consent` chưa phải `true`.
- Nhúng demo OPTIMA chạy thật, nói OPTIMA điều khiển được nhà máy.
- Gọi script, font, tracker từ bên thứ ba lúc chạy.

## 10. Tiêu chí hoàn thành

- [ ] 5 trang + trang chi tiết tin + 404 build được, `astro check` không lỗi.
- [ ] Lighthouse mobile ≥ 90 ở cả 4 mục, cho 5 trang chính.
- [ ] Không cuộn ngang ở 360 px; chữ thân bài ≥ 16 px.
- [ ] axe: 0 lỗi serious/critical ở nền sáng và nền tối; đi hết trang bằng bàn phím được.
- [ ] Dấu tiếng Việt đúng trên Chromium, WebKit (thay cho Safari), Firefox (kiểm bằng ảnh chụp Playwright).
- [ ] Thêm một thành viên chỉ bằng một file `.md`.
- [ ] `npm run guard` pass; người duyệt nội dung đã rà §8 của ý tưởng.
- [ ] Ảnh chụp màn hình ở 360 px và 1280 px, sáng và tối, cho cả 5 trang.
- [ ] Repo git có commit đầu; `dist/` deploy được lên host tĩnh (deploy thật chờ Q3).

## 11. Câu hỏi còn mở

Không chặn việc dựng khung, nhưng chặn việc đưa lên web thật:

- **Q1.** Các mục còn lại ở `Y_TUONG.md` §11 (hướng nghiên cứu chính thức, thành viên, số liệu, liên hệ, ngày nộp đơn sáng chế…). Đã có: logo (2 file HTML) và tên đầy đủ (biển tên phòng, 08/12).
- **Q2.** Đường dẫn tiếng Việt không dấu (`/nghien-cuu/`) hay tiếng Anh (`/research/`)? Spec đang chọn tiếng Việt vì người đọc chính là người Việt. Khi có bản tiếng Anh sẽ dùng `/en/research/`.
- **Q3.** Host: GitHub Pages, Netlify hay Vercel, và tên miền. Nếu dùng GitHub Pages thì repo GitHub của ai/tổ chức nào?
- **Q4.** OPTIMA có URL công khai để link sang không?

## 12. Kết quả kiểm tra (08/12/2026, bản local)

| Tiêu chí | Kết quả |
|---|---|
| `astro check` | 0 lỗi, 0 cảnh báo |
| Unit test (Vitest) | 9/9 pass |
| E2E (Playwright) | Chromium 26/26 pass; WebKit 24 pass + 2 skip có chủ đích; Firefox 25 pass + 1 skip có chủ đích. 5 trang × 360/1280 px × sáng/tối: không cuộn ngang, chữ thân bài ≥ 16 px, axe 0 lỗi serious/critical |
| Lighthouse mobile | Trang chủ 96/100/100/100; 4 trang con 98/100/100/100 (Perf/A11y/BP/SEO) |
| Lighthouse desktop, trang chủ có 3D | 82–92/100/100/100, dao động giữa các lần chạy (TBT 230–390 ms, phần lớn là parse chunk three.js 137 KB gzip) |
| Thêm thành viên bằng 1 file `.md` | Đạt (đã thử thêm rồi xoá một file) |
| `npm run guard` | Pass; đã thử chèn vi phạm, guard bắt đủ |
| Git | Đã `git init`, chưa commit (chờ chủ lab yêu cầu) |
