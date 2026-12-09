/**
 * Trang chủ: lướt ngang từng màn hình (SPEC D16).
 * <main> là dải trượt ngang (CSS trong global.css, chỉ bật ở máy tính/tablet); điện thoại cuộn dọc thường.
 *
 * - Lăn chuột dọc hoặc ngang, phím ←→↑↓/PageUp/PageDown/Space/Home/End: mỗi lần đúng một mục.
 * - Trackpad: khoá trong lúc chuyển và tới khi quán tính tắt hẳn, để một lần vuốt = một mục.
 * - Mục có nội dung cao hơn màn hình: cuộn dọc bên trong trước, tới mép mới chuyển mục.
 * - Sau mục cuối, lăn tiếp xuống footer; từ footer lăn lên thì về lại dải trượt.
 */
const SLIDE_MS = 900;
// Quán tính coi như đã tắt khi không có sự kiện lăn trong khoảng này (máy chậm có thể giãn cách 150–250ms).
const QUIET_MS = 300;

const track = document.querySelector<HTMLElement>("main");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (track) init(track);

function init(track: HTMLElement) {
  const slides = () => [...track.querySelectorAll<HTMLElement>(":scope > .snap-section")];
  // Nhận chế độ ngang qua overflow-x (không qua scroll-snap: snap bị tạm tắt trong lúc trượt).
  const active = () => getComputedStyle(track).overflowX === "auto";
  const index = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const pageMax = () => document.documentElement.scrollHeight - innerHeight;

  let lockUntil = 0;
  let anim = 0;

  // Đường cong vào chậm, ra chậm: trượt như lật trang, không giật ở đầu/cuối.
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  function slideTo(i: number) {
    const list = slides();
    const target = Math.max(0, Math.min(list.length - 1, i));
    const left = target * track.clientWidth;
    cancelAnimationFrame(anim);
    lockUntil = performance.now() + (reduceMotion.matches ? 120 : SLIDE_MS);
    if (reduceMotion.matches) {
      track.scrollLeft = left;
      return;
    }
    const from = track.scrollLeft;
    const t0 = performance.now();
    track.classList.add("is-sliding");
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / SLIDE_MS);
      track.scrollLeft = from + (left - from) * ease(p);
      if (p < 1) anim = requestAnimationFrame(step);
      else track.classList.remove("is-sliding");
    };
    anim = requestAnimationFrame(step);
  }

  /** Mục hiện tại còn cuộn dọc được theo hướng này không (nội dung cao hơn màn hình)? */
  function canScrollInside(dir: 1 | -1): boolean {
    const s = slides()[index()];
    if (!s || s.scrollHeight <= s.clientHeight + 1) return false;
    return dir > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 1 : s.scrollTop > 1;
  }

  /** Chuyển một bước. Trả về false nếu không có gì để làm (để trình duyệt xử lý mặc định). */
  function step(dir: 1 | -1): boolean {
    // Đang ở vùng footer: lăn lên thì về dải trượt, lăn xuống để trình duyệt cuộn tiếp.
    if (scrollY > 2) {
      if (dir > 0) return false;
      scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
      lockUntil = performance.now() + (reduceMotion.matches ? 120 : 700);
      return true;
    }
    const i = index();
    const last = slides().length - 1;
    if (dir > 0 && i >= last) {
      if (pageMax() <= 2) return false;
      scrollTo({ top: pageMax(), behavior: reduceMotion.matches ? "auto" : "smooth" });
      lockUntil = performance.now() + (reduceMotion.matches ? 120 : 700);
      return true;
    }
    if (dir < 0 && i <= 0) return false;
    slideTo(i + dir);
    return true;
  }

  addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = horizontal ? e.deltaX : e.deltaY;
      // Dùng thời điểm tạo sự kiện, không phải lúc xử lý: khi luồng chính bận (vd. cảnh 3D đang khởi tạo),
      // các sự kiện quán tính bị dồn lại nhưng vẫn giữ khoảng cách thật ~16ms, nên không bị tính là lần vuốt mới.
      const now = e.timeStamp;
      if (now < lockUntil) {
        e.preventDefault();
        lockUntil = Math.max(lockUntil, now + QUIET_MS);
        return;
      }
      if (Math.abs(delta) < 2) return;
      const dir = delta > 0 ? 1 : -1;
      if (!horizontal && scrollY <= 2 && canScrollInside(dir)) return;
      if (step(dir)) e.preventDefault();
    },
    { passive: false },
  );

  const KEYS: Record<string, 1 | -1> = {
    ArrowRight: 1, ArrowDown: 1, PageDown: 1, " ": 1,
    ArrowLeft: -1, ArrowUp: -1, PageUp: -1,
  };
  addEventListener("keydown", (e) => {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === " " && t?.closest("button, a")) return; // Space trên nút/liên kết giữ hành vi mặc định
    if ((e.key === "Home" || e.key === "End") && scrollY <= 2) {
      e.preventDefault();
      return slideTo(e.key === "Home" ? 0 : slides().length - 1);
    }
    const base = KEYS[e.key];
    if (!base) return;
    const dir = e.key === " " && e.shiftKey ? -1 : base;
    if (performance.now() < lockUntil) return e.preventDefault();
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && scrollY <= 2 && canScrollInside(dir)) return;
    if (step(dir)) e.preventDefault();
  });

  // Đổi cỡ cửa sổ: giữ nguyên mục đang xem.
  let current = 0;
  new ResizeObserver(() => {
    if (active() && !track.classList.contains("is-sliding")) track.scrollLeft = current * track.clientWidth;
  }).observe(track);

  // ---------- Thanh điều hướng các mục ----------
  const list = slides();
  const label = (s: HTMLElement, i: number) => s.dataset.slideLabel ?? `Mục ${i + 1}`;
  const pad = (n: number) => String(n).padStart(2, "0");
  const arrow = (d: string) =>
    `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const nav = document.createElement("nav");
  nav.className = "slide-nav";
  nav.setAttribute("aria-label", "Các mục trang chủ");
  nav.innerHTML = `
    <span class="slide-count" aria-hidden="true"><b>01</b> / ${pad(list.length)}</span>
    <span class="slide-name" aria-hidden="true"></span>
    <ol class="slide-segs">${list.map((s, i) => `<li><button type="button" class="slide-seg" data-i="${i}" aria-label="${label(s, i)}"></button></li>`).join("")}</ol>
    <button type="button" class="slide-arrow" data-dir="-1" aria-label="Mục trước">${arrow("M13 8H3M7 4L3 8l4 4")}</button>
    <button type="button" class="slide-arrow" data-dir="1" aria-label="Mục sau">${arrow("M3 8h10M9 4l4 4-4 4")}</button>`;
  track.after(nav);

  const countEl = nav.querySelector<HTMLElement>(".slide-count b")!;
  const nameEl = nav.querySelector<HTMLElement>(".slide-name")!;
  const segs = [...nav.querySelectorAll<HTMLButtonElement>(".slide-seg")];
  const [prevBtn, nextBtn] = [...nav.querySelectorAll<HTMLButtonElement>(".slide-arrow")];

  nav.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!b) return;
    if (b.dataset.i) slideTo(Number(b.dataset.i));
    else slideTo(index() + Number(b.dataset.dir));
  });

  let frame = 0;
  const sync = () => {
    frame = 0;
    const i = index();
    current = i;
    countEl.textContent = pad(i + 1);
    nameEl.textContent = label(list[i], i);
    segs.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === list.length - 1;
    // Ẩn thanh khi đã cuộn xuống footer.
    nav.classList.toggle("is-away", scrollY > 40);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };
  track.addEventListener("scroll", schedule, { passive: true });
  addEventListener("scroll", schedule, { passive: true });
  sync();
}
