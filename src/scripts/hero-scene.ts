/**
 * Cảnh 3D phần đầu trang chủ (SPEC D3): "ánh nắng và dữ liệu".
 * Cánh đồng tấm pin xoay theo mặt trời trên nền cỏ, mặt trời đi qua bầu trời.
 * Đây là hình MINH HỌA, không phải dữ liệu nhà máy.
 *
 * Bảo vệ hiệu năng:
 *  - DPR ≤ 1.5, vẽ theo đúng tần số màn hình (không khoá FPS), số tấm pin giảm trên máy yếu/màn nhỏ.
 *  - Dừng khi cuộn khỏi màn hình hoặc tab bị ẩn.
 *  - Đo FPS lúc khởi động: dưới 50 thì hạ độ phân giải; vẫn dưới 30 thì dừng ở khung tĩnh.
 *  - prefers-reduced-motion: chỉ vẽ một khung tĩnh.
 */
import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

export interface HeroSceneOptions {
  reducedMotion: boolean;
  /** Cố định cảnh ở một thời điểm (0 = bình minh, 0.5 = trưa, 1 = hoàng hôn, >1 = đêm). Dùng để xem thử/chụp ảnh. */
  staticAt?: number;
  /** Đặt camera cố định (chỉ dùng khi chụp ảnh nền cho mục khác, xem scripts/capture-research-bg.mjs). */
  camera?: { position: [number, number, number]; lookAt: [number, number, number]; fov?: number };
}

export type HeroView = "hero" | "research";

export interface HeroSceneHandle {
  destroy: () => void;
  /** Bay camera sang góc nhìn khác (hiệu ứng Morph giữa phần đầu trang và mục Nghiên cứu, SPEC D17). */
  setView: (view: HeroView, durationMs?: number) => void;
  /**
   * Neo các điểm vào thế giới 3D (thẻ Hướng nghiên cứu "đứng" trong cảnh, SPEC D18). Mỗi điểm cho bằng vị trí trên màn hình
   * ở góc nhìn Nghiên cứu (x, y: 0–1, y là chân thẻ) và tỉ lệ cỡ (1 = gần, nhỏ hơn = xa hơn). Mỗi khung gọi cb với vị trí
   * chiếu (px, theo khung canvas) và tỉ lệ cỡ theo khoảng cách hiện tại tới camera. Trả về hàm huỷ.
   */
  trackAnchors: (specs: AnchorSpec[], cb: (points: AnchorPoint[]) => void) => () => void;
}

export interface AnchorSpec { x: number; y: number; scale: number }
export interface AnchorPoint { x: number; y: number; scale: number; depth: number }

/** Góc nhìn mục Nghiên cứu: camera thấp nhìn lên trời, hàng pin ở chân trời (cùng góc với ảnh nền dự phòng). */
const RESEARCH_POSE = { position: new Vector3(0, 4, 40), lookAt: new Vector3(6, 9, -20), fov: 45 };

// Một ngày 28 giây: mặt trời và tấm pin chuyển động thong thả, êm (16 giây trước đây trông vội).
const DAY_SECONDS = 28;
const NIGHT_SECONDS = 5;
const CYCLE = DAY_SECONDS + NIGHT_SECONDS;
const START_DAY_FRACTION = 0.28;
// Giữ mặt trời bên phải phần tiêu đề ở khung tĩnh.
const STATIC_DAY_FRACTION = 0.56;

/** Màu trời theo 3 mốc (đêm → bình minh/hoàng hôn → trưa), nội suy theo độ cao mặt trời. */
type SkyKey = { top: string; horizon: string; ground: number; hemi: number };
const THEMES = {
  light: {
    sky: {
      night: { top: "#889fbc", horizon: "#d4dce9", ground: 0xa2b19d, hemi: 0.55 },
      golden: { top: "#87accf", horizon: "#f4cba9", ground: 0xc4bd86, hemi: 0.75 },
      day: { top: "#79b4df", horizon: "#e7ede3", ground: 0xb3c28c, hemi: 0.95 },
    },
    cloud: 0xf7fcff,
    ridge: 0x688a80,
    hemiSky: 0xeaf4ff,
    hemiGround: 0xc4cfda,
  },
  dark: {
    // Ban ngày ở nền tối là xanh trời đậm (không phải đêm), vẫn đủ tối để chữ sáng bên trái nổi rõ.
    sky: {
      night: { top: "#02060c", horizon: "#0a1622", ground: 0x080e0c, hemi: 0.25 },
      golden: { top: "#101f3a", horizon: "#705050", ground: 0x332f24, hemi: 0.5 },
      day: { top: "#123556", horizon: "#526e80", ground: 0x394d39, hemi: 0.75 },
    },
    cloud: 0x6985a4,
    ridge: 0x223e44,
    hemiSky: 0x29476a,
    hemiGround: 0x03080e,
  },
} satisfies Record<string, { sky: Record<"night" | "golden" | "day", SkyKey> } & Record<string, unknown>>;

function panelTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 512, 256);
  grd.addColorStop(0, "#2f66c4");
  grd.addColorStop(1, "#1d4793");
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "rgba(200, 222, 250, 0.5)";
  g.lineWidth = 2;
  const cols = 12;
  const rows = 6;
  for (let i = 1; i < cols; i++) {
    g.beginPath();
    g.moveTo((512 / cols) * i, 0);
    g.lineTo((512 / cols) * i, 256);
    g.stroke();
  }
  for (let j = 1; j < rows; j++) {
    g.beginPath();
    g.moveTo(0, (256 / rows) * j);
    g.lineTo(512, (256 / rows) * j);
    g.stroke();
  }
  g.strokeStyle = "#dbe3ec";
  g.lineWidth = 10;
  g.strokeRect(0, 0, 512, 256);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Vân cỏ khô: nền gần trắng + đốm nhiễu; màu thật lấy từ material.color (đổi theo giờ và theme). */
function groundTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3f1df";
  g.fillRect(0, 0, 512, 512);
  // Mảng loang lớn để mặt đất không phẳng lì.
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 40 + Math.random() * 110;
    const tone = Math.random() < 0.5 ? "94,126,65" : "181,139,84";
    // Vẽ cuộn vòng qua mép để texture lặp lại không lộ đường nối ô vuông.
    for (const dx of [-512, 0, 512]) {
      for (const dy of [-512, 0, 512]) {
        const cx = x + dx, cy = y + dy;
        const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        grd.addColorStop(0, `rgba(${tone},0.18)`);
        grd.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = grd;
        g.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  }
  // Đốm nhỏ: cọng cỏ, sỏi.
  for (let i = 0; i < 14000; i++) {
    const l = 34 + Math.random() * 54;
    const h = 42 + Math.random() * 63;
    g.fillStyle = `hsla(${h}, 28%, ${l}%, ${0.12 + Math.random() * 0.22})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 2 + Math.random() * 4);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(65, 65);
  tex.anisotropy = 8;
  return tex;
}

/** Bóng mềm dưới một hàng pin: đậm ở giữa, mờ dần hai mép. */
function shadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 4;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 64, 0);
  grd.addColorStop(0, "rgba(0,0,0,0)");
  grd.addColorStop(0.3, "rgba(0,0,0,1)");
  grd.addColorStop(0.7, "rgba(0,0,0,1)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 4);
  return new CanvasTexture(c);
}

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 cloud;
  uniform vec3 ridge;
  uniform vec3 glow;
  uniform vec3 sunColor;
  uniform vec3 sunDir;
  uniform float daylight;
  uniform float sunVisibility;
  varying vec3 vDir;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = smoothstep(0.0, 1.0, fract(p));
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x),
      f.y
    );
  }

  void main() {
    vec3 d = normalize(vDir);
    vec3 c = mix(horizon, top, pow(smoothstep(0.0, 0.43, d.y), 0.68));
    float s = clamp(dot(d, sunDir), 0.0, 1.0);
    float skyMask = smoothstep(0.0, 0.07, d.y);
    c = mix(c, glow, skyMask * sunVisibility * (0.08 * pow(s, 9.0) + 0.24 * pow(s, 180.0)));

    // Vân mây kéo dài theo chiều ngang, tan dần vào lớp sương gần chân trời.
    vec2 p = vec2(d.x * 5.0 + d.y * 2.1, d.y * 30.0) + vec2(7.0, 3.0);
    float clouds = 0.61 * noise(p) + 0.27 * noise(p * 2.2) + 0.12 * noise(p * 4.8);
    float cloudMask = smoothstep(0.49, 0.75, clouds) * skyMask;
    c = mix(c, mix(cloud, glow, 0.25 * pow(s, 12.0)), cloudMask * 0.48 * daylight);

    // Đĩa sáng có viền mềm và quầng sáng giảm dần theo góc nhìn.
    float angle = length(d - sunDir);
    c = mix(c, glow, 0.63 * exp(-angle * angle / 0.0012) * sunVisibility * skyMask);
    float disc = 1.0 - smoothstep(0.013, 0.015, angle);
    c = mix(c, sunColor, disc * sunVisibility * smoothstep(0.0, 0.009, d.y));

    // Hai đường đồi xa tan vào cùng màu sương của đồng cỏ.
    float farRidge = 0.027 + 0.009 * sin(d.x * 11.0 + 2.5) + 0.004 * sin(d.x * 28.0);
    float nearRidge = 0.014 + 0.006 * sin(d.x * 8.0 - 1.2) + 0.003 * sin(d.x * 23.0 + 2.0);
    float ridgeFade = smoothstep(0.0, 0.012, d.y) * mix(0.25, 1.0, daylight);
    c = mix(c, ridge, ridgeFade * 0.30 * (1.0 - smoothstep(farRidge - 0.002, farRidge + 0.002, d.y)));
    c = mix(c, ridge, ridgeFade * 0.39 * (1.0 - smoothstep(nearRidge - 0.002, nearRidge + 0.002, d.y)));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const yieldToMain = () => new Promise<void>((r) => setTimeout(r, 0));

export async function mountHeroScene(canvas: HTMLCanvasElement, opts: HeroSceneOptions): Promise<HeroSceneHandle> {
  const host = canvas.parentElement ?? canvas;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency ?? 8) <= 4;

  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: !small, powerPreference: "default" });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  await yieldToMain(); // tạo context WebGL là một tác vụ riêng

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 260);
  const lookAt = new Vector3(0, 5.5, -20);
  const camBase = new Vector3(0, 8.5, 34);
  // Mọi thứ trừ mặt đất nằm trong `world`; điện thoại dời world sang trái để mặt trời vào khung.
  const world = new Group();
  scene.add(world);

  // --- Mặt đất ---
  // Không nhận ánh sáng: dùng đúng màu theo giờ trong ngày (ánh sáng + tone mapping làm cỏ bị xám đục).
  const groundMat = new MeshBasicMaterial({ map: groundTexture(), toneMapped: false });
  const ground = new Mesh(new PlaneGeometry(520, 520), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // --- Tấm pin trên tracker một trục (hàng chạy theo trục z, xoay quanh trục z) ---
  const ROWS = small ? 13 : 19;
  const PER_ROW = small ? 18 : 24;
  const ROW_GAP = 3.1;
  const PANEL_GAP = 1.24;
  const panelGeo = new BoxGeometry(2.3, 0.07, 1.16);
  const frameMat = new MeshStandardMaterial({ color: 0xb9c5d1, metalness: 0.4, roughness: 0.5 });
  // Phong thay vì PBR: tránh phản xạ Fresnel làm tấm pin nhìn xiên bị trắng bệch, vẫn giữ vệt nắng lướt qua.
  const cellMat = new MeshPhongMaterial({ map: panelTexture(), specular: 0x33465c, shininess: 140 });
  // Mặt lưng tấm pin ngoài thực tế là lớp nền trắng xám; tự phát sáng nhẹ để buổi chiều không thành mảng đen.
  const backMat = new MeshLambertMaterial({ color: 0xb4c1cf, emissive: 0x3a4655 });
  // Thứ tự mặt của BoxGeometry: +x, -x, +y (mặt trên), -y, +z, -z.
  const panels = new InstancedMesh(panelGeo, [frameMat, frameMat, cellMat, backMat, frameMat, frameMat], ROWS * PER_ROW);
  panels.instanceMatrix.setUsage(DynamicDrawUsage);
  world.add(panels);

  const rowX = (r: number) => (r - (ROWS - 1) / 2) * ROW_GAP;
  const panelZ = (i: number) => 18 - i * PANEL_GAP;
  const rowAngle = new Float32Array(ROWS);
  const rowRate = Float32Array.from({ length: ROWS }, (_, r) => 1.6 + 0.9 * Math.sin(r * 1.7) ** 2);

  const tubeGeo = new CylinderGeometry(0.06, 0.06, PER_ROW * PANEL_GAP + 0.6, 6);
  tubeGeo.rotateX(Math.PI / 2);
  const tubes = new InstancedMesh(tubeGeo, frameMat, ROWS);
  const POSTS_PER_ROW = Math.ceil(PER_ROW / 3);
  const postGeo = new CylinderGeometry(0.07, 0.09, 1.0, 6);
  const posts = new InstancedMesh(postGeo, frameMat, ROWS * POSTS_PER_ROW);
  const dummy = new Object3D();
  const midZ = (panelZ(0) + panelZ(PER_ROW - 1)) / 2;
  for (let r = 0; r < ROWS; r++) {
    dummy.position.set(rowX(r), 1.0, midZ);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tubes.setMatrixAt(r, dummy.matrix);
    for (let p = 0; p < POSTS_PER_ROW; p++) {
      dummy.position.set(rowX(r), 0.5, panelZ(p * 3 + 1));
      dummy.updateMatrix();
      posts.setMatrixAt(r * POSTS_PER_ROW + p, dummy.matrix);
    }
  }
  world.add(tubes, posts);

  const shadowMat = new MeshBasicMaterial({ map: shadowTexture(), color: 0x1c2a36, transparent: true, depthWrite: false });
  const shadowGeo = new PlaneGeometry(1, PER_ROW * PANEL_GAP + 0.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadows = new InstancedMesh(shadowGeo, shadowMat, ROWS);
  shadows.instanceMatrix.setUsage(DynamicDrawUsage);
  shadows.renderOrder = 0;
  world.add(shadows);

  const sunLight = new DirectionalLight(0xffffff, 1.5);
  sunLight.target.position.set(0, 0, -10);
  world.add(sunLight, sunLight.target);
  const hemi = new HemisphereLight(0xffffff, 0x888888, 1);
  scene.add(hemi);

  // --- Bầu trời: vòm shader đi theo camera, màu đổi theo độ cao mặt trời ---
  const skyU = {
    top: { value: new Color() },
    horizon: { value: new Color() },
    cloud: { value: new Color() },
    ridge: { value: new Color() },
    glow: { value: new Color(0xff8a3c) },
    sunColor: { value: new Color() },
    sunDir: { value: new Vector3(0, 1, 0) },
    daylight: { value: 0 },
    sunVisibility: { value: 0 },
  };
  const sky = new Mesh(
    new SphereGeometry(100, 32, 16),
    new ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: BackSide, depthWrite: false }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);
  const fog = new Fog(0xffffff, 40, 205);
  scene.fog = fog;
  const skyKeys = { night: [new Color(), new Color(), new Color()], golden: [new Color(), new Color(), new Color()], day: [new Color(), new Color(), new Color()] };
  const hemiKeys = { night: 0, golden: 0, day: 0 };
  const tmpA = new Color();
  const tmpB = new Color();
  /** Trộn 3 mốc màu: đêm → bình minh (goldMix), bình minh → trưa (dayMix). */
  const mix3 = (i: number, goldMix: number, dayMix: number, out: Color) =>
    out.copy(tmpA.copy(skyKeys.night[i]).lerp(skyKeys.golden[i], goldMix)).lerp(tmpB.copy(skyKeys.day[i]), dayMix);

  // --- Theme ---
  const applyTheme = () => {
    const th = document.documentElement.classList.contains("dark") ? THEMES.dark : THEMES.light;
    for (const k of ["night", "golden", "day"] as const) {
      const key = th.sky[k];
      skyKeys[k][0].set(key.top);
      skyKeys[k][1].set(key.horizon);
      skyKeys[k][2].set(key.ground);
      hemiKeys[k] = key.hemi;
    }
    skyU.cloud.value.set(th.cloud);
    skyU.ridge.value.set(th.ridge);
    hemi.color.set(th.hemiSky);
    hemi.groundColor.set(th.hemiGround);
  };
  applyTheme();

  // --- Cập nhật theo thời gian mô phỏng ---
  const sunPos = new Vector3();
  const warm = new Color(0xff9a3c);
  const noon = new Color(0xfff6dc);
  const warmGlow = new Color(0xffba70);
  const noonGlow = new Color(0xffdc9c);
  const lightColor = new Color();

  function update(simTime: number, dt: number, snap = false) {
    const c = simTime % CYCLE;
    const isDay = c < DAY_SECONDS;
    const day = isDay ? c / DAY_SECONDS : 1;
    const night = isDay ? 0 : (c - DAY_SECONDS) / NIGHT_SECONDS;
    const theta = Math.PI * (isDay ? day : 1 + night);
    const elev = Math.sin(theta);

    sunPos.set(16 - 70 * Math.cos(theta), 2 + 38 * elev, -120);
    lightColor.copy(warm).lerp(noon, MathUtils.smoothstep(elev, 0.05, 0.6));
    sunLight.position.copy(sunPos);
    sunLight.color.copy(lightColor);
    sunLight.intensity = 0.2 + 1.5 * Math.max(0, elev);

    const goldMix = MathUtils.smoothstep(elev, -0.12, 0.08);
    const dayMix = MathUtils.smoothstep(elev, 0.12, 0.6);
    mix3(0, goldMix, dayMix, skyU.top.value);
    mix3(1, goldMix, dayMix, skyU.horizon.value);
    mix3(2, goldMix, dayMix, groundMat.color);
    fog.color.copy(skyU.horizon.value);
    hemi.intensity = MathUtils.lerp(MathUtils.lerp(hemiKeys.night, hemiKeys.golden, goldMix), hemiKeys.day, dayMix);
    skyU.sunDir.value.copy(sunPos).add(world.position).sub(camera.position).normalize();
    skyU.daylight.value = goldMix;
    skyU.sunVisibility.value = MathUtils.smoothstep(elev, -0.065, 0.035);
    skyU.glow.value.copy(warmGlow).lerp(noonGlow, dayMix);
    skyU.sunColor.value.copy(lightColor).lerp(noon, 0.6);

    // Tracker: pháp tuyến tấm pin hướng về mặt trời, giới hạn ±55°; ban đêm về nằm ngang.
    const target = elev > 0.02 ? MathUtils.clamp(-Math.atan2(sunPos.x, sunPos.y - 1), -0.96, 0.96) : 0;
    for (let r = 0; r < ROWS; r++) {
      rowAngle[r] = snap ? target : MathUtils.damp(rowAngle[r], target, rowRate[r], dt);
      for (let i = 0; i < PER_ROW; i++) {
        dummy.position.set(rowX(r), 1.12, panelZ(i));
        dummy.rotation.set(0, 0, rowAngle[r]);
        dummy.updateMatrix();
        panels.setMatrixAt(r * PER_ROW + i, dummy.matrix);
      }
    }
    panels.instanceMatrix.needsUpdate = true;

    // Bóng mềm: lệch ngược hướng mặt trời, hẹp lại khi tấm pin nghiêng, mờ dần khi trời tối.
    const sx = sunPos.x, sy = Math.max(sunPos.y, 0.5);
    const shift = MathUtils.clamp((-sx / sy) * 1.12, -3, 3);
    shadowMat.opacity = 0.32 * MathUtils.smoothstep(elev, 0.03, 0.35);
    for (let r = 0; r < ROWS; r++) {
      dummy.position.set(rowX(r) + shift, 0.02, midZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.6 * Math.abs(Math.cos(rowAngle[r])) + 0.4, 1, 1);
      dummy.updateMatrix();
      shadows.setMatrixAt(r, dummy.matrix);
    }
    dummy.scale.set(1, 1, 1);
    shadows.instanceMatrix.needsUpdate = true;

  }

  // --- Camera, kích thước ---
  // --- Điểm neo (thẻ trong cảnh) ---
  const NEAR_DIST = 18; // khoảng cách tới camera của thẻ gần (tỉ lệ 1) ở góc nhìn Nghiên cứu
  let anchorSpecs: AnchorSpec[] = [];
  let anchorCb: ((points: AnchorPoint[]) => void) | null = null;
  const anchors: { pos: Vector3; dist: number; scale: number }[] = [];
  const refCam = new PerspectiveCamera(RESEARCH_POSE.fov, 1, 0.1, 260);
  const tmpV = new Vector3();
  const buildAnchors = () => {
    anchors.length = 0;
    if (!anchorSpecs.length) return;
    refCam.aspect = camera.aspect;
    refCam.updateProjectionMatrix();
    refCam.position.copy(RESEARCH_POSE.position);
    refCam.lookAt(RESEARCH_POSE.lookAt);
    refCam.updateMatrixWorld();
    for (const a of anchorSpecs) {
      const dist = NEAR_DIST / a.scale;
      tmpV.set(a.x * 2 - 1, 1 - a.y * 2, 0.5).unproject(refCam).sub(refCam.position).normalize();
      anchors.push({ pos: refCam.position.clone().addScaledVector(tmpV, dist), dist, scale: a.scale });
    }
  };
  const emitAnchors = () => {
    if (!anchorCb || !anchors.length) return;
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    camera.updateMatrixWorld();
    anchorCb(
      anchors.map((a) => {
        tmpV.copy(a.pos).project(camera);
        const depth = camera.position.distanceTo(a.pos);
        return { x: ((tmpV.x + 1) / 2) * w, y: ((1 - tmpV.y) / 2) * h, scale: (a.scale * a.dist) / depth, depth };
      }),
    );
  };

  const pointer = { x: 0, y: 0 };
  const camOffset = new Vector3();
  let resolutionScale = 1;
  const resize = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setPixelRatio(pixelRatio * resolutionScale);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (camera.aspect < 1.25) {
      // Điện thoại / khung hẹp: cảnh là khung riêng phía trên chữ; kéo mặt trời vào giữa.
      camera.fov = 55;
      camBase.set(0, 10, 38);
      world.position.x = -8;
    } else {
      // Desktop: cánh đồng trải hết chiều ngang phía dưới; trời và mặt trời ở nửa phải.
      camera.fov = 38;
      camBase.set(0, 8.5, 34);
      world.position.x = 0;
    }
    if (opts.camera) {
      camBase.set(...opts.camera.position);
      lookAt.set(...opts.camera.lookAt);
      if (opts.camera.fov) camera.fov = opts.camera.fov;
      world.position.x = 0;
    }
    camera.userData.baseFov = camera.fov;
    camera.updateProjectionMatrix();
    buildAnchors();
  };
  // Chuyển góc nhìn: viewMix 0 = phần đầu trang, 1 = mục Nghiên cứu; nội suy ease-in-out bậc 3.
  let viewFrom = 0;
  let viewTo = 0;
  let viewStart = 0;
  let viewDur = 1;
  let viewMix = 0;
  const camPos = new Vector3();
  const camLook = new Vector3();
  const easeView = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const placeCamera = (dt: number, snap = false) => {
    const k = snap ? 1 : 1 - Math.exp(-2.5 * dt);
    camOffset.x += (pointer.x * 1.6 - camOffset.x) * k;
    camOffset.y += (-pointer.y * 0.8 - camOffset.y) * k;
    if (viewStart) {
      const t = Math.min(1, (performance.now() - viewStart) / viewDur);
      viewMix = viewFrom + (viewTo - viewFrom) * easeView(t);
      if (t >= 1) viewStart = 0;
    }
    const baseFov: number = camera.userData.baseFov ?? camera.fov;
    camPos.copy(camBase).lerp(RESEARCH_POSE.position, viewMix);
    camLook.copy(lookAt).lerp(RESEARCH_POSE.lookAt, viewMix);
    const fov = baseFov + (RESEARCH_POSE.fov - baseFov) * viewMix;
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(camPos).add(camOffset);
    camera.lookAt(camLook);
    sky.position.copy(camera.position);
  };

  // --- Vòng lặp ---
  let simTime = START_DAY_FRACTION * DAY_SECONDS;
  let raf = 0;
  let last = 0;
  const staticScene = opts.reducedMotion || opts.staticAt !== undefined;
  // Đo hiệu năng khi URL có ?perf: thời điểm mỗi khung được vẽ và thời gian CPU của khung đó.
  type PerfLog = { t: number[]; cpu: number[]; bench?: (n: number) => { ms: number; px: string } };
  const perf: PerfLog | null = new URLSearchParams(location.search).has("perf") ? { t: [], cpu: [] } : null;
  if (perf) {
    (window as unknown as { __heroPerf: PerfLog }).__heroPerf = perf;
    // Thời gian GPU thật cho một khung: vẽ n khung liên tiếp, mỗi khung đọc 1 pixel để buộc chờ GPU xong
    // (gl.finish trong Chrome không chờ GPU thật vì WebGL chạy ở tiến trình riêng).
    perf.bench = (n) => {
      const gl = renderer.getContext();
      const px = new Uint8Array(4);
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      renderer.render(scene, camera);
      sync();
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        renderer.render(scene, camera);
        sync();
      }
      return { ms: (performance.now() - t0) / n, px: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}` };
    };
  }
  let inView = true;
  let stopped = false;
  // Đo FPS 2 lần, mỗi lần 2 giây. Không khoá nhịp: cảnh vẽ theo đúng tần số màn hình (60/75/90/120/144Hz).
  // Lần 1 dưới 50 FPS: hạ độ phân giải. Lần 2 vẫn dưới 30 FPS: dừng ở khung tĩnh.
  let fpsStart = 0;
  let fpsFrames = 0;
  let fpsChecks = 0;

  const renderStatic = () => {
    simTime = (opts.staticAt ?? STATIC_DAY_FRACTION) * DAY_SECONDS;
    placeCamera(0, true);
    emitAnchors();
    update(simTime, 0, true);
    renderer.render(scene, camera);
  };

  const goStatic = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    stopped = true;
    canvas.dataset.state = "static";
    renderStatic();
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // Giới hạn bước thời gian để sau một lần khựng cảnh chạy chậm lại thay vì nhảy cóc.
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    simTime += dt;

    if (fpsChecks < 2) {
      if (!fpsStart) fpsStart = now + 500; // bỏ qua nửa giây khởi động
      else if (now >= fpsStart) {
        fpsFrames++;
        if (now - fpsStart >= 2000) {
          const fps = (fpsFrames * 1000) / (now - fpsStart);
          canvas.dataset.fps = fps.toFixed(0);
          fpsChecks++;
          fpsStart = 0;
          fpsFrames = 0;
          if (fpsChecks === 1 && fps < 50) {
            resolutionScale = MathUtils.clamp(Math.sqrt(fps / 60), 0.5, 0.85);
            resize();
          } else if (fpsChecks === 2 && fps < 30) {
            goStatic();
            return;
          } else {
            fpsChecks = 2;
          }
        }
      }
    }
    const t0 = perf ? performance.now() : 0;
    placeCamera(dt);
    // Chỉ chiếu điểm neo khi đang ở (hoặc đang bay tới/rời) góc nhìn Nghiên cứu.
    if (viewMix > 0 || viewStart) emitAnchors();
    update(simTime, dt);
    renderer.render(scene, camera);
    if (perf) {
      perf.t.push(now);
      perf.cpu.push(performance.now() - t0);
    }
  };

  const start = () => {
    if (staticScene || stopped || raf || !inView || document.hidden) return;
    last = 0;
    canvas.dataset.state = "running";
    raf = requestAnimationFrame(frame);
  };
  const pause = () => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    canvas.dataset.state = "paused";
    // Không tính khoảng tạm dừng vào phép đo FPS.
    fpsStart = 0;
    fpsFrames = 0;
  };

  // Biên dịch shader song song (KHR_parallel_shader_compile nếu có) thay vì chặn luồng chính ở khung đầu.
  await yieldToMain();
  resize();
  placeCamera(0, true);
  update(simTime, 0, true);
  await renderer.compileAsync(scene, camera);
  await yieldToMain();

  const ro = new ResizeObserver(() => {
    resize();
    if (staticScene) renderStatic();
  });
  ro.observe(host);
  resize();

  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) start();
    else pause();
  });
  io.observe(canvas);

  const onVisibility = () => (document.hidden ? pause() : start());
  document.addEventListener("visibilitychange", onVisibility);

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const mo = new MutationObserver(() => {
    applyTheme();
    if (staticScene) renderStatic();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // Khung đầu tiên: vẽ ngay để canvas hiện lên mượt.
  if (staticScene) {
    canvas.dataset.state = "static";
    renderStatic();
  } else {
    placeCamera(0, true);
    update(simTime, 0, true);
    renderer.render(scene, camera);
    start();
  }
  canvas.classList.add("is-ready");

  return {
    trackAnchors(specs, cb) {
      anchorSpecs = specs;
      anchorCb = cb;
      buildAnchors();
      placeCamera(0, true);
      emitAnchors();
      return () => {
        anchorCb = null;
        anchorSpecs = [];
        anchors.length = 0;
      };
    },
    setView(view, durationMs = 1400) {
      const target = view === "research" ? 1 : 0;
      if (staticScene || stopped || durationMs <= 0) {
        viewMix = target;
        viewStart = 0;
        if (staticScene || stopped) renderStatic();
        return;
      }
      viewFrom = viewMix;
      viewTo = target;
      viewDur = durationMs;
      viewStart = performance.now();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
      renderer.dispose();
    },
  };
}
