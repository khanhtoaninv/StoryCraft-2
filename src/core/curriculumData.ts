// Dữ liệu giáo trình bản 3.2 (mốc 12 đợt 3; KIEN-TRUC 12.8 D2; SPEC §11.5 bản 3.2): Giáo trình › Level › Unit ›
// Lesson. Lesson có mã (`OW-1-1-3`, duy nhất trong giáo trình), bài chính (`ref`, mở đầu tiên khi dạy) và set
// tài nguyên là **con trỏ** (`kind: 'pointer'` trỏ tới mục thư viện; `'own'` trỏ tới mục riêng của giáo trình,
// vẫn lưu một nơi). Unit có định mức buổi (`quota`, 4–8, chỉ tham khảo). Bỏ số buổi của lesson.
// Logic thuần, dùng chung app và máy chủ.
//
// Dạng lưu (`curricula.data`):
//   { code, levels: [{ id, code, name, units: [{ id, name, quota, lessons: [{ id, code, ref, set }] }] }],
//     milestones: [{ kind: 'mid' | 'final', after: <mã unit> }] }
// Dạng cũ (bản 3.0/3.1): { units: [{ id, name, lessons: [{ ref, sessions? }] }], milestones } (Q4, Q5:
// gộp số buổi các lesson thành định mức của Unit; lesson thành bài chính, set rỗng).

export type SetKind = 'pointer' | 'own';
export interface SetEntry {
  ref: string;
  kind: SetKind;
}
export interface CLesson {
  id: string;
  code: string;
  /** Bài chính: mã dòng bài (`origin_id`) của thư viện. */
  ref: string;
  set: SetEntry[];
  /** Mục tiêu, nội dung, hoạt động của lesson (Học vụ nhập; trống thì không lưu). */
  info?: LessonInfo;
}
export interface LessonInfo {
  objective: string;
  content: string;
  activities: string;
}
export interface CUnit {
  id: string;
  name: string;
  /** Định mức buổi của Unit (tham khảo; vượt thì đổi màu, không chặn). */
  quota: number | null;
  lessons: CLesson[];
}
export interface CLevel {
  id: string;
  code: string;
  name: string;
  units: CUnit[];
}
export interface CMilestone {
  kind: 'mid' | 'final';
  after: string;
}
export interface CData {
  /** Tiền tố mã lesson (ví dụ `OW`). */
  code: string;
  levels: CLevel[];
  milestones: CMilestone[];
}

export const QUOTA_MIN = 4;
export const QUOTA_MAX = 8;
const ID = /^[\w-]{1,64}$/;

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Tiền tố mã từ tên giáo trình: chữ đầu mỗi từ, viết hoa, bỏ dấu ("Oxford World" → "OW"). */
export function codeFromName(name: string): string {
  const letters = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (letters || 'GT').slice(0, 6);
}

/** Mã lesson theo vị trí: `<tiền tố>-<level>-<unit>-<lesson>` (đánh số từ 1). */
export const lessonCode = (prefix: string, li: number, ui: number, ki: number) =>
  `${prefix}-${li + 1}-${ui + 1}-${ki + 1}`;

function readQuota(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 20 ? n : null;
}

/** Ba ô của lesson; trống cả ba thì không có. */
function readInfo(v: unknown): LessonInfo | undefined {
  const o = obj(v);
  const info = {
    objective: s(o.objective, 2000).trim(),
    content: s(o.content, 4000).trim(),
    activities: s(o.activities, 4000).trim(),
  };
  return info.objective || info.content || info.activities ? info : undefined;
}

function readSet(v: unknown): SetEntry[] {
  return arr(v)
    .map((x) =>
      typeof x === 'string'
        ? { ref: s(x, 64), kind: 'pointer' as const }
        : {
            ref: s(obj(x).ref, 64),
            kind: obj(x).kind === 'own' ? ('own' as const) : ('pointer' as const),
          },
    )
    .filter((x) => ID.test(x.ref));
}

/**
 * Đọc dữ liệu giáo trình ở mọi dạng (mới hoặc cũ) thành dạng bản 3.2. Không ném lỗi: phần hỏng bị bỏ. Mã lesson
 * thiếu được điền theo vị trí (`fillCodes`).
 */
export function normalizeData(raw: unknown, name = ''): CData {
  const d = obj(typeof raw === 'string' ? safeParse(raw) : raw);
  const code = s(d.code, 12).trim() || codeFromName(name);
  const milestones: CMilestone[] = arr(d.milestones)
    .map((m) => ({ kind: obj(m).kind, after: s(obj(m).after, 64) }))
    .filter((m): m is CMilestone => (m.kind === 'mid' || m.kind === 'final') && !!m.after);
  let levels: CLevel[];
  if (Array.isArray(d.levels)) {
    levels = d.levels.map((l, li) => {
      const o = obj(l);
      return {
        id: s(o.id, 64) || `L${li + 1}`,
        code: s(o.code, 12),
        name: s(o.name) || `Level ${li + 1}`,
        units: arr(o.units).map(readUnit),
      };
    });
  } else {
    // Dạng cũ: một Level gom mọi Unit (Q4, Q5).
    // Unit cũ không ghi số buổi thì mỗi lesson một buổi.
    const units = arr(d.units).map(readUnit);
    for (const u of units)
      if (u.quota === null && u.lessons.length) u.quota = Math.min(20, u.lessons.length);
    levels = [{ id: 'L1', code: '', name: 'Level 1', units }];
  }
  return fillCodes({ code, levels, milestones });
}

function safeParse(t: string): unknown {
  try {
    return JSON.parse(t);
  } catch {
    return {};
  }
}

function readUnit(u: unknown, ui: number): CUnit {
  const o = obj(u);
  const raw = arr(o.lessons);
  // Q4: dạng cũ có số buổi từng lesson (`sessions` hoặc mảng `counts`): tổng thành định mức Unit.
  let legacy = 0;
  const lessons = raw
    .map((x, i) => {
      const lo = obj(x);
      const ref = typeof x === 'string' ? s(x, 64) : s(lo.ref, 64);
      const n = Number(
        typeof x === 'string' ? (Array.isArray(o.counts) ? o.counts[i] : 1) : (lo.sessions ?? 1),
      );
      legacy += Number.isInteger(n) && n >= 1 && n <= 10 ? n : 1;
      const info = readInfo(lo.info);
      return {
        id: s(lo.id, 64) || `k${ui + 1}_${i + 1}`,
        code: s(lo.code, 40),
        ref,
        set: readSet(lo.set),
        ...(info ? { info } : {}),
      };
    })
    .filter((l) => ID.test(l.ref));
  // Có định mức thì dùng; dạng cũ (không có `quota`) thì định mức = tổng số buổi các lesson.
  const hadCounts =
    o.quota === undefined &&
    (raw.some((x) => obj(x).sessions !== undefined) || Array.isArray(o.counts));
  return {
    id: s(o.id, 64) || `u${ui + 1}`,
    name: s(o.name) || `Unit ${ui + 1}`,
    quota: readQuota(o.quota) ?? (hadCounts && lessons.length ? Math.min(20, legacy) : null),
    lessons,
  };
}

/** Điền mã lesson còn trống theo vị trí (không đổi mã đã có; trùng thì thêm hậu tố). */
export function fillCodes(d: CData): CData {
  const used = new Set<string>();
  for (const l of d.levels)
    for (const u of l.units) for (const k of u.lessons) if (k.code) used.add(k.code);
  return {
    ...d,
    levels: d.levels.map((l, li) => ({
      ...l,
      units: l.units.map((u, ui) => ({
        ...u,
        lessons: u.lessons.map((k, ki) => {
          if (k.code) return k;
          let code = lessonCode(d.code, li, ui, ki);
          for (let n = 2; used.has(code); n++) code = `${lessonCode(d.code, li, ui, ki)}.${n}`;
          used.add(code);
          return { ...k, code };
        }),
      })),
    })),
  };
}

/** Mã lesson trùng trong giáo trình (đầu tiên), không có thì null. */
export function duplicateCode(d: CData): string | null {
  const seen = new Set<string>();
  for (const l of d.levels)
    for (const u of l.units)
      for (const k of u.lessons) {
        if (seen.has(k.code)) return k.code;
        seen.add(k.code);
      }
  return null;
}

/** Mọi Unit theo thứ tự, kèm Level. */
export const allUnits = (d: CData) =>
  d.levels.flatMap((l) => l.units.map((u) => ({ ...u, levelId: l.id, levelName: l.name })));
/** Mọi lesson theo thứ tự dạy. */
export const allLessons = (d: CData) =>
  allUnits(d).flatMap((u) => u.lessons.map((k) => ({ ...k, unitId: u.id, levelId: u.levelId })));
/** Mọi dòng bài được trỏ tới (bài chính và set), không trùng. */
export const allRefs = (d: CData) => [
  ...new Set(allLessons(d).flatMap((k) => [k.ref, ...k.set.map((x) => x.ref)])),
];

/**
 * Dạng gửi qua API (giữ tương thích với app cũ): Unit phẳng kèm `levelId`, `quota`; lesson là mã bài chính,
 * kèm mảng song song `codes`, `sets`, `lessonIds`; `counts` luôn 1 (bỏ số buổi của lesson).
 */
export function toApi(d: CData) {
  return {
    code: d.code,
    levels: d.levels.map((l) => ({ id: l.id, code: l.code, name: l.name })),
    units: allUnits(d).map((u) => ({
      id: u.id,
      name: u.name,
      levelId: u.levelId,
      quota: u.quota,
      lessons: u.lessons.map((k) => k.ref),
      lessonIds: u.lessons.map((k) => k.id),
      codes: u.lessons.map((k) => k.code),
      sets: u.lessons.map((k) => k.set),
      counts: u.lessons.map(() => 1),
      ...(u.lessons.some((k) => k.info) ? { infos: u.lessons.map((k) => k.info ?? null) } : {}),
    })),
    milestones: d.milestones,
  };
}

/**
 * Đọc thân yêu cầu ở dạng API (`toApi`) thành dạng lưu: Unit phẳng gom vào Level theo `levelId` (thiếu thì
 * Level đầu). Không có `levels` thì giữ Level của bản cũ `old`.
 */
export function fromApi(body: unknown, name: string, old: CData | null): CData {
  const b = obj(body);
  const levelsIn = Array.isArray(b.levels)
    ? b.levels.map((l, li) => ({
        id: s(obj(l).id, 64) || `L${li + 1}`,
        code: s(obj(l).code, 12),
        name: s(obj(l).name) || `Level ${li + 1}`,
      }))
    : (old?.levels.map((l) => ({ id: l.id, code: l.code, name: l.name })) ?? []);
  const levels: CLevel[] = (
    levelsIn.length ? levelsIn : [{ id: 'L1', code: '', name: 'Level 1' }]
  ).map((l) => ({ ...l, units: [] }));
  // App cũ gửi thiếu `infos`: giữ ba ô của lesson theo mã bài.
  const kept = new Map((old ? allLessons(old) : []).map((k) => [k.ref, k.info]));
  for (const [ui, u] of arr(b.units).entries()) {
    const o = obj(u);
    const unit = readUnit(
      {
        ...o,
        lessons: arr(o.lessons).map((x, i) => {
          const lo = typeof x === 'string' ? { ref: x } : obj(x);
          return {
            ...lo,
            id: lo.id ?? arr(o.lessonIds)[i],
            sessions: lo.sessions ?? arr(o.counts)[i],
            code: lo.code ?? arr(o.codes)[i],
            set: lo.set ?? arr(o.sets)[i],
            info: Array.isArray(o.infos)
              ? o.infos[i]
              : (lo.info ?? kept.get(typeof x === 'string' ? x : s(lo.ref, 64))),
          };
        }),
      },
      ui,
    );
    const lid = s(o.levelId, 64);
    (levels.find((l) => l.id === lid) ?? levels[0]).units.push(unit);
  }
  const code = s(b.code, 12).trim() || old?.code || codeFromName(name);
  return fillCodes({
    code,
    levels,
    milestones: arr(b.milestones ?? old?.milestones)
      .map((m) => ({ kind: obj(m).kind, after: s(obj(m).after, 64) }))
      .filter((m): m is CMilestone => (m.kind === 'mid' || m.kind === 'final') && !!m.after),
  });
}
