// Thang chữ theo vai trò (SPEC §7.5 bản 2.6; mốc 10 đợt 14). Hàm thuần, không phụ thuộc giao diện.
// Mọi chữ suy từ một cỡ gốc `type.base` (px ở khung có cạnh ngắn 1080):
//   cỡ(vai trò, d) = max(sàn, gốc × hệ số × d^α)
// Course chưa có nhóm token `type` dùng cách vẽ cũ (bậc S / M / L / XL), xem `typeOf`.
import type { Layer, Theme } from './types';

/** Vai trò chữ (lưu ở `style.role`). `free` = tự do (chế độ 3, không theo thang). */
export const TYPE_ROLES = ['lg', 'h1', 'h2', 'h3', 'em', 'body', 'cmd', 'label', 'aux'] as const;
export type TypeRole = (typeof TYPE_ROLES)[number];
export type TextRoleKey = TypeRole | 'free';

export const ROLE_LABEL: Record<TextRoleKey, string> = {
  lg: 'Tiêu đề lớn',
  h1: 'Tiêu đề 1',
  h2: 'Tiêu đề 2',
  h3: 'Tiêu đề 3',
  em: 'Nhấn',
  body: 'Thân',
  cmd: 'Lệnh',
  label: 'Nhãn / Nút',
  aux: 'Phụ',
  free: 'Tự do',
};

export interface RoleSpec {
  /** Hệ số so với cỡ gốc. */
  k: number;
  /** Mũ co theo mật độ (α < 1: tiêu đề co chậm hơn thân). */
  a: number;
  /** Sàn (px ở khung 1080). */
  min: number;
  /** Độ đậm. */
  w: number;
  /** Khoảng dòng. */
  line: number;
  /** Khoảng cách chữ (em). */
  track: number;
}
export interface TypeTokens {
  base: number;
  roles: Record<TypeRole, RoleSpec>;
  density: Record<Density, number>;
  /** Đợt 22: mật độ mặc định của Task và trang tài liệu (mật độ tự động bắt đầu từ đây, chỉ hạ khi tràn). */
  start: Density;
  /** Đợt 24: "Chiếu xa": Thân, Lệnh, Phụ lên 500 và Nhấn lên 700 (mặc định tắt, độ đậm 400). */
  far: boolean;
  /** Đợt 27: khoảng cách chữ tính theo cỡ (Inter Dynamic Metrics) thay cho `track` của vai trò. Theme cũ: tắt. */
  dyn: boolean;
}
export type Density = 'airy' | 'normal' | 'compact' | 'tight';
export const DENSITIES: Density[] = ['airy', 'normal', 'compact', 'tight'];
export const DENSITY_LABEL: Record<Density, string> = {
  airy: 'Thoáng',
  normal: 'Vừa',
  compact: 'Gọn',
  tight: 'Rất gọn',
};

/** Cỡ gốc chọn được ở cài đặt theme (mặc định 32). */
export const TYPE_BASES = [32, 40, 48, 56] as const;
export const DEFAULT_BASE = 32;

/** Thang mặc định (kế hoạch mục 3). Ba theme có sẵn chép đúng bảng này. */
export const DEFAULT_TYPE: TypeTokens = {
  base: DEFAULT_BASE,
  roles: {
    lg: { k: 2.5, a: 0.6, min: 48, w: 700, line: 1.2, track: -0.02 },
    h1: { k: 1.875, a: 0.6, min: 40, w: 700, line: 1.22, track: -0.015 },
    h2: { k: 1.5, a: 0.7, min: 33, w: 700, line: 1.25, track: -0.01 },
    h3: { k: 1.25, a: 0.8, min: 30, w: 600, line: 1.28, track: 0 },
    em: { k: 1, a: 1, min: 26, w: 600, line: 1.35, track: 0 },
    body: { k: 1, a: 1, min: 26, w: 400, line: 1.4, track: 0 },
    cmd: { k: 0.92, a: 1, min: 25, w: 400, line: 1.4, track: 0 },
    label: { k: 0.83, a: 1, min: 24, w: 600, line: 1.25, track: 0 },
    aux: { k: 0.75, a: 1, min: 24, w: 400, line: 1.35, track: 0 },
  },
  density: { airy: 1.15, normal: 1, compact: 0.85, tight: 0.72 },
  start: 'compact',
  far: false,
  dyn: true,
};

export const isTypeRole = (r: unknown): r is TypeRole =>
  typeof r === 'string' && (TYPE_ROLES as readonly string[]).includes(r);

/**
 * Thang chữ của theme, hoặc null khi course chưa dùng thang mới (theme chưa có `type`). Khóa thiếu
 * lấy theo thang mặc định.
 */
export function typeOf(theme: Theme | null | undefined): TypeTokens | null {
  const raw = theme?.tokens?.type as Partial<TypeTokens> | undefined;
  if (!raw || typeof raw !== 'object') return null;
  const roles = { ...DEFAULT_TYPE.roles } as Record<TypeRole, RoleSpec>;
  for (const r of TYPE_ROLES)
    if (raw.roles?.[r]) roles[r] = { ...DEFAULT_TYPE.roles[r], ...raw.roles[r] };
  return {
    base: typeof raw.base === 'number' && raw.base > 0 ? raw.base : DEFAULT_BASE,
    roles,
    density: { ...DEFAULT_TYPE.density, ...(raw.density ?? {}) },
    start: raw.start && DENSITIES.includes(raw.start) ? raw.start : DEFAULT_TYPE.start,
    far: raw.far === true,
    dyn: raw.dyn === true,
  };
}
export const usesTypeScale = (theme: Theme | null | undefined) => typeOf(theme) !== null;

/** Hệ số mật độ: tên mức hoặc số. */
export function densityK(type: TypeTokens, d: Density | number = 'normal'): number {
  return typeof d === 'number' ? d : (type.density[d] ?? 1);
}

/**
 * Hệ số bậc tối thiểu (đợt 24, SPEC §7.5): mỗi vai trò ≥ vai trò ngay dưới × hệ số, để sàn không làm
 * các bậc dưới dồn lại khi co mật độ (Gọn, Rất gọn). Mức Thoáng / Vừa không đổi.
 */
export const STEP_MIN: Partial<Record<TypeRole, number>> = {
  label: 1.08,
  cmd: 1.04,
  body: 1.04,
  em: 1.04,
  h3: 1.15,
  h2: 1.12,
  h1: 1.15,
  lg: 1.2,
};
/** Vai trò từ nhỏ tới lớn và vai trò ngay dưới của nó (Nhấn và Thân cùng bậc). */
const BELOW: Partial<Record<TypeRole, TypeRole>> = {
  label: 'aux',
  cmd: 'label',
  body: 'cmd',
  em: 'cmd',
  h3: 'body',
  h2: 'h3',
  h1: 'h2',
  lg: 'h1',
};
const CHAIN: TypeRole[] = ['aux', 'label', 'cmd', 'body', 'em', 'h3', 'h2', 'h1', 'lg'];

/** Cỡ mọi vai trò ở mật độ `d`: công thức theo vai trò, rồi nâng cho đủ khoảng bậc tối thiểu. */
export function roleSizes(
  type: TypeTokens,
  d: Density | number = 'normal',
): Record<TypeRole, number> {
  const k = densityK(type, d);
  const out = {} as Record<TypeRole, number>;
  for (const r of CHAIN) {
    const s = type.roles[r];
    let v = Math.max(s.min, type.base * s.k * Math.pow(k, s.a));
    const below = BELOW[r];
    if (below) v = Math.max(v, out[below] * (STEP_MIN[r] ?? 1));
    out[r] = v;
  }
  for (const r of CHAIN) out[r] = Math.round(out[r] * 100) / 100;
  return out;
}

/** Cỡ chữ (px ở khung 1080) của một vai trò ở mật độ `d`. */
export function roleSize(type: TypeTokens, role: TypeRole, d: Density | number = 'normal'): number {
  return roleSizes(type, d)[role];
}

/**
 * Khoảng cách chữ (em) theo cỡ chữ `px` (đợt 27, SPEC §7.5): công thức Inter Dynamic Metrics
 * a + b · e^(c · px), a = −0,0223, b = 0,185, c = −0,1745 (https://rsms.me/inter/dynmetrics), kẹp trong
 * [−0,022; +0,01]. Font không phải Inter lấy một nửa (Nunito, Lexend… có nét và độ rộng khác).
 */
export function dynTrack(px: number, font?: string): number {
  const v = -0.0223 + 0.185 * Math.exp(-0.1745 * px);
  const t = Math.min(0.01, Math.max(-0.022, v));
  const k = font && !/^\s*["']?inter/i.test(font) ? 0.5 : 1;
  return Math.round(t * k * 10000) / 10000;
}

/** Độ đậm của vai trò; "Chiếu xa" nâng Thân, Lệnh, Phụ thêm 100 (400 → 500) và Nhấn lên 700. */
export function farWeight(type: TypeTokens, role: TypeRole): number {
  const w = type.roles[role].w;
  if (!type.far) return w;
  if (role === 'body' || role === 'cmd' || role === 'aux') return w + 100;
  if (role === 'em') return Math.max(w, 700);
  return w;
}

export interface RoleLook {
  size: number;
  weight: number;
  line: number;
  track: number;
}
export function roleLook(
  type: TypeTokens,
  role: TypeRole,
  d: Density | number = 'normal',
  font?: string,
): RoleLook {
  const s = type.roles[role];
  if (type.dyn) {
    const size = roleSize(type, role, d);
    return {
      size,
      weight: farWeight(type, role),
      line: s.line,
      track: dynTrack(size, font),
    };
  }
  return {
    size: roleSize(type, role, d),
    weight: farWeight(type, role),
    line: s.line,
    track: s.track,
  };
}

/**
 * Vai trò gần nhất với một cỡ chữ `px` (ở khung 1080, mật độ Vừa), để gợi ý cho Text chưa có vai trò trên
 * trang tự do (đợt 28, kịch bản K3 / K10). Cùng khoảng cách thì lấy vai trò nhỏ hơn. `dist` = độ lệch tương đối.
 */
export function nearestRole(
  type: TypeTokens,
  px: number,
): { role: TypeRole; size: number; dist: number } {
  const sz = roleSizes(type, 'normal');
  let best: TypeRole = 'body';
  for (const r of CHAIN) if (r !== 'em' && Math.abs(sz[r] - px) < Math.abs(sz[best] - px)) best = r;
  return { role: best, size: sz[best], dist: Math.abs(sz[best] - px) / Math.max(1, px) };
}

/** Vai trò dùng font tiêu đề của theme. */
export const isHeadingRole = (r: TypeRole) => r === 'lg' || r === 'h1' || r === 'h2' || r === 'h3';

/** Các bậc của chế độ 2 (theo khối chứa): cỡ của mọi vai trò ở mật độ Vừa, thêm 24 và 30; tăng dần. */
export function boxSteps(type: TypeTokens): number[] {
  const all = [24, 30, ...TYPE_ROLES.map((r) => roleSize(type, r))];
  return [...new Set(all.map((x) => Math.round(x)))].sort((a, b) => a - b);
}

/** Bề rộng ước lượng của chữ (theo em): trung bình 0,56 em mỗi ký tự với Inter. */
export const CHAR_EM = 0.56;

/**
 * Cỡ chữ chế độ 2 (theo khối chứa, SPEC §7.5): bậc lớn nhất không quá 0,45 chiều cao khối và dòng dài
 * nhất vừa bề ngang (trừ đệm hai bên). `box` và kết quả cùng đơn vị (px ở khung 1080).
 * Không bậc nào vừa thì lấy bậc nhỏ nhất.
 */
export function boxSize(
  type: TypeTokens,
  text: string,
  box: { w: number; h: number },
  pad = 0,
): number {
  const steps = boxSteps(type);
  const longest = Math.max(1, ...text.split('\n').map((l) => l.trim().length));
  const room = Math.max(1, box.w - 2 * pad);
  const fit = steps.filter((s) => s <= box.h * 0.45 && longest * CHAR_EM * s <= room);
  return fit.length ? fit[fit.length - 1] : steps[0];
}

/** Một bậc chung cho các khối anh em (cùng hàng nút, cùng card): bậc nhỏ nhất trong các bậc riêng. */
export const siblingSize = (sizes: number[]) => (sizes.length ? Math.min(...sizes) : 0);

/**
 * Gợi ý cỡ gốc theo phòng học (AVIXA DISCAS, cách đọc cơ bản: chiều cao chữ hoa của phần tử ≥ khoảng
 * cách người xa nhất ÷ 200). Chỉ là gợi ý. `diagIn` = đường chéo màn (inch), `farM` = hàng cuối (m),
 * `ratio` = rộng / cao của màn. Trả về cỡ chữ thân cần (px ở khung 1080) và cỡ gốc nên chọn.
 */
export const CAP_EM = 0.727;
export function discasBase(
  diagIn: number,
  farM: number,
  ratio = 16 / 9,
): { need: number; base: number } {
  const hM = (diagIn / Math.sqrt(ratio * ratio + 1)) * 0.0254;
  const capPx = (farM / 200 / hM) * 1080;
  const need = Math.round(capPx / CAP_EM);
  const base = TYPE_BASES.find((b) => b >= need) ?? TYPE_BASES[TYPE_BASES.length - 1];
  return { need, base };
}

/** Phòng mẫu cho gợi ý "Phòng học". */
export const ROOMS: { id: string; label: string; diag: number; far: number }[] = [
  { id: 'tv65', label: 'TV 65″, hàng cuối 5 m', diag: 65, far: 5 },
  { id: 'tv75', label: 'TV 75″, hàng cuối 7 m', diag: 75, far: 7 },
  { id: 'proj100', label: 'Máy chiếu 100″, hàng cuối 8 m', diag: 100, far: 8 },
];

// ---------- Mật độ tự động (SPEC §7.5, §6.5; mốc 10 đợt 17) ----------

/** Thứ tự thử khi đo mật độ: từ thoáng nhất tới gọn nhất. */
export const DENSITY_ORDER: Density[] = DENSITIES;
/** Đợt 22: các mức mật độ tự động được thử: từ mức mặc định (Gọn) trở xuống, không tự nâng. */
export const autoOrder = (type: TypeTokens): Density[] =>
  DENSITIES.slice(Math.max(0, DENSITIES.indexOf(type.start)));

/** Đối tượng chữ (tính vào luật "trang tài liệu"). */
const TEXTY = new Set([
  'text',
  'contentCard',
  'quizCard',
  'pickOne',
  'pickMany',
  'dragDrop',
  'textEntry',
]);

/**
 * Layer được đo mật độ tự động (trang tài liệu, kế hoạch Q3): Task (cả Task chung) luôn là trang tài
 * liệu; layer thường là trang tài liệu khi có Block chứa từ 2 chữ trở lên, hoặc có từ 3 đối tượng chữ.
 * Layer nền, layer media không đo.
 */
export function isDocLayer(layer: Layer): boolean {
  if (layer.kind === 'task') return true;
  if (layer.kind !== 'normal') return false;
  const objs = layer.objects;
  if (objs.filter((o) => TEXTY.has(o.type)).length >= 3) return true;
  return objs.some(
    (b) =>
      b.type === 'block' && objs.filter((o) => o.parent === b.id && TEXTY.has(o.type)).length >= 2,
  );
}

/** Mật độ đã chọn tay của layer (lưu ở `layer.density`); không có = tự động. */
export const ownDensity = (layer: Layer): Density | null =>
  layer.density && DENSITIES.includes(layer.density) ? layer.density : null;

/** Dời mật độ `steps` bậc (dương = thoáng hơn, A+), giữ trong 4 mức. */
export function shiftDensity(d: Density, steps: number): Density {
  const i = DENSITIES.indexOf(d) - Math.round(steps);
  return DENSITIES[Math.min(DENSITIES.length - 1, Math.max(0, i))];
}
