// Dữ liệu giáo trình (kế hoạch Giáo trình và Kiểm duyệt, mục 3, 4.2): Giáo trình › Unit › Lesson. Unit, lesson có
// mã do Học vụ nhập (không đổi khi đổi thứ tự) và tên. **Đơn vị giảng dạy** là mục lá: Lesson, hoặc Unit không chia
// Lesson. Đơn vị giảng dạy chỉ dạy được sau khi "Khởi tạo Bài giảng" (`ready`); khi đó có Nội dung (`body`, HTML đã
// lọc) và Bài giảng (`items`: mã dòng bài của thư viện, theo thứ tự; mục đầu là mục trên cùng, không chép).
// Unit có Lesson là nhóm: không khởi tạo được, không giữ `items`, `body`. Unit có định mức buổi (`quota`, tham khảo).
// Logic thuần, dùng chung app và máy chủ.
//
// Dạng lưu (`curricula.data`):
//   { code, units: [{ id, code, name, quota, ready?, body?, items, lessons: [{ id, code, name, ready?, body?, items }] }],
//     milestones: [{ kind: 'mid' | 'final', after: <mã unit> }] }
// Dạng cũ (Level › Unit › Lesson có bài chính `ref` và set; Unit vừa có bài giảng vừa có Lesson; "Thông tin" ba ô
// `info`) đọc được qua `normalizeData`. Lesson
// chuyển đổi giữ mã nội bộ bằng mã bài chính cũ nên lịch, tiến độ, báo cáo không phải chuyển. Mỗi Level tách
// thành một giáo trình (`splitLegacy`).

import { cleanHtml, htmlEmpty, textToHtml } from './richHtml';
import { cleanHtml as cleanPlan, isEmptyRich } from './richText';

export interface CLesson {
  id: string;
  code: string;
  name: string;
  /** Đã "Khởi tạo Bài giảng": có Nội dung và Bài giảng, dạy được. */
  ready?: true;
  /** Nội dung của lesson (HTML đã lọc, `richHtml.ts`); trống thì không lưu. */
  body?: string;
  /** Lesson Plan của lesson (HTML đã lọc); trống thì không lưu. Nguồn tự điền cho buổi học khi chọn `@bài`. */
  plan?: string;
  /** Mã dòng bài (`origin_id`) theo thứ tự. */
  items: string[];
  /** Chỉ có ở "lesson của Unit" (nội dung riêng của Unit, xem `unitEntry`); không lưu. */
  own?: true;
}
export interface CUnit {
  id: string;
  code: string;
  name: string;
  /** Định mức buổi của Unit (tham khảo; vượt thì đổi màu, không chặn). */
  quota: number | null;
  /** Đã "Khởi tạo Bài giảng" (chỉ Unit không có lesson). */
  ready?: true;
  /** Bài giảng của Unit không có lesson (mã dòng bài theo thứ tự); Unit có lesson thì luôn trống. */
  items: string[];
  /** Nội dung của Unit không có lesson (HTML đã lọc); trống thì không lưu. */
  body?: string;
  /** Lesson Plan của Unit không có lesson (HTML đã lọc); trống thì không lưu. */
  plan?: string;
  lessons: CLesson[];
}
export interface CMilestone {
  kind: 'mid' | 'final';
  after: string;
}
export interface CData {
  /** Mã giáo trình, cũng là tiền tố gợi ý cho mã Unit, lesson (ví dụ `OW-1`). */
  code: string;
  units: CUnit[];
  milestones: CMilestone[];
}

export const QUOTA_MIN = 4;
export const QUOTA_MAX = 8;
export const MAX_ITEMS_PER_LESSON = 50;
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

function readQuota(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 20 ? n : null;
}

/** Nội dung của một mục: `body` mới, hoặc ba ô `info` cũ (mục tiêu, nội dung, hoạt động) gộp thành đoạn có tiêu đề. */
function readBody(o: Record<string, unknown>): string | undefined {
  const own = cleanHtml(o.body);
  if (!htmlEmpty(own)) return own;
  const info = obj(o.info);
  const parts = (
    [
      ['objective', 'Mục tiêu'],
      ['content', 'Nội dung'],
      ['activities', 'Hoạt động'],
    ] as const
  )
    .map(([key, label]) => [label, s(info[key], 4000).trim()] as const)
    .filter(([, text]) => text)
    .map(([label, text]) => `<p><b>${label}</b></p>${textToHtml(text)}`);
  return parts.length ? cleanHtml(parts.join('')) : undefined;
}

const refOf = (x: unknown) => (typeof x === 'string' ? s(x, 64) : s(obj(x).ref, 64));

/** Dữ liệu còn ở dạng cũ (cần ghi lại). */
export function isLegacy(raw: unknown): boolean {
  const d = obj(typeof raw === 'string' ? safeParse(raw) : raw);
  if (Array.isArray(d.levels)) return true;
  const full = (x: unknown) => arr(obj(x).items).length > 0 && obj(x).ready !== true;
  return arr(d.units).some((u) => {
    const o = obj(u);
    const lessons = arr(o.lessons);
    return (
      o.info !== undefined ||
      full(o) ||
      (lessons.length > 0 && (arr(o.items).length > 0 || o.ready !== undefined)) ||
      lessons.some(
        (l) =>
          typeof l === 'string' ||
          !Array.isArray(obj(l).items) ||
          obj(l).info !== undefined ||
          full(l),
      )
    );
  });
}

function safeParse(t: string): unknown {
  try {
    return JSON.parse(t);
  } catch {
    return {};
  }
}

/** Một Unit ở mọi dạng. `at`: vị trí (điền mã, tên còn thiếu). `used`: mã lesson đã gặp. */
function readUnit(u: unknown, at: string, ui: number, used: Set<string>): CUnit {
  const o = obj(u);
  const raw = arr(o.lessons);
  // Dạng rất cũ có số buổi từng lesson (`sessions` hoặc mảng `counts`): tổng thành định mức Unit.
  let sum = 0;
  const lessons: CLesson[] = [];
  raw.forEach((x, i) => {
    const l = obj(x);
    const legacy = typeof x === 'string' || !Array.isArray(l.items);
    const main = legacy ? refOf(x) : '';
    if (legacy && !ID.test(main)) return;
    const n = Number(
      typeof x === 'string' ? (Array.isArray(o.counts) ? o.counts[i] : 1) : (l.sessions ?? 1),
    );
    sum += Number.isInteger(n) && n >= 1 && n <= 10 ? n : 1;
    const items = (legacy ? [main, ...arr(l.set).map(refOf)] : arr(l.items).map(refOf)).filter(
      (r) => ID.test(r),
    );
    // Lesson chuyển đổi giữ mã nội bộ bằng mã bài chính cũ; trùng trong giáo trình thì cái sau cấp mã mới.
    let id = legacy ? main : s(l.id, 64);
    if (!ID.test(id)) id = `ls_${at}_${i + 1}`;
    for (let k = 2; used.has(id); k++) id = `ls_${at}_${i + 1}_${k}`;
    used.add(id);
    const body = readBody(l);
    const plan = cleanPlan(typeof l.plan === 'string' ? l.plan : '');
    const kept = [...new Set(items)].slice(0, MAX_ITEMS_PER_LESSON);
    // Lesson cũ có nội dung hoặc bài giảng thì coi như đã khởi tạo.
    const ready = l.ready === true || kept.length > 0 || !!body;
    lessons.push({
      id,
      code: s(l.code, 40).trim(),
      name: s(l.name).trim(),
      ...(ready ? { ready: true as const } : {}),
      ...(ready && body ? { body } : {}),
      ...(ready && !isEmptyRich(plan) ? { plan } : {}),
      items: ready ? kept : [],
    });
  });
  const counted =
    o.quota === undefined &&
    (raw.some((x) => obj(x).sessions !== undefined) || Array.isArray(o.counts));
  const ubody = readBody(o);
  const uplan = cleanPlan(typeof o.plan === 'string' ? o.plan : '');
  const uitems = [
    ...new Set(
      arr(o.items)
        .map(refOf)
        .filter((r) => ID.test(r)),
    ),
  ].slice(0, MAX_ITEMS_PER_LESSON);
  const id = s(o.id, 64) || `u${ui + 1}`;
  const code = s(o.code, 40).trim();
  const name = s(o.name).trim() || `Unit ${ui + 1}`;
  const group = lessons.length > 0;
  // Unit vừa có nội dung riêng vừa có lesson (dạng cũ): nội dung riêng thành lesson đầu, giữ mã `uo_<unit>` để buổi,
  // tiến độ, báo cáo đã trỏ vào vẫn đúng.
  if (group && (uitems.length || ubody)) {
    const own = unitEntryId(id);
    if (!lessons.some((k) => k.id === own) && !used.has(own)) {
      used.add(own);
      lessons.unshift({
        id: own,
        code: code ? `${code}.0` : '',
        name,
        ready: true,
        ...(ubody ? { body: ubody } : {}),
        items: uitems,
      });
    }
  }
  const ready = !group && (o.ready === true || uitems.length > 0 || !!ubody);
  return {
    id,
    code,
    name,
    quota: readQuota(o.quota) ?? (counted && lessons.length ? Math.min(20, sum) : null),
    ...(ready ? { ready: true as const } : {}),
    ...(ready && ubody ? { body: ubody } : {}),
    ...(ready && !isEmptyRich(uplan) ? { plan: uplan } : {}),
    items: ready ? uitems : [],
    lessons,
  };
}

/** Điền mã Unit, lesson còn trống theo vị trí (không đổi mã đã có; trùng thì thêm hậu tố). */
export function fillCodes(d: CData): CData {
  const units = new Set(d.units.map((u) => u.code).filter(Boolean));
  const lessons = new Set(d.units.flatMap((u) => u.lessons.map((k) => k.code)).filter(Boolean));
  const free = (used: Set<string>, base: string) => {
    let code = base;
    for (let n = 2; used.has(code); n++) code = `${base}.${n}`;
    used.add(code);
    return code;
  };
  return {
    ...d,
    units: d.units.map((u, ui) => {
      const code = u.code || free(units, `${d.code}-${ui + 1}`);
      return {
        ...u,
        code,
        lessons: u.lessons.map((k, ki) =>
          k.code ? k : { ...k, code: free(lessons, `${code}-${ki + 1}`) },
        ),
      };
    }),
  };
}

function readMilestones(v: unknown): CMilestone[] {
  return arr(v)
    .map((m) => ({ kind: obj(m).kind, after: s(obj(m).after, 64) }))
    .filter((m): m is CMilestone => (m.kind === 'mid' || m.kind === 'final') && !!m.after);
}

/** Đọc dữ liệu giáo trình ở mọi dạng thành dạng mới. Không ném lỗi: phần hỏng bị bỏ. */
export function normalizeData(raw: unknown, name = ''): CData {
  const d = obj(typeof raw === 'string' ? safeParse(raw) : raw);
  const code = s(d.code, 40).trim() || codeFromName(name);
  const rawUnits = Array.isArray(d.levels)
    ? d.levels.flatMap((l) => arr(obj(l).units))
    : arr(d.units);
  const used = new Set<string>();
  const units = rawUnits.map((u, ui) => readUnit(u, `${ui + 1}`, ui, used));
  // Dạng cũ nhất (không có định mức, không ghi số buổi): mỗi lesson một buổi.
  if (!Array.isArray(d.levels) && isLegacy(d))
    for (const [i, u] of units.entries())
      if (u.quota === null && u.lessons.length && obj(rawUnits[i]).quota === undefined)
        u.quota = Math.min(20, u.lessons.length);
  return fillCodes({ code, units, milestones: readMilestones(d.milestones) });
}

/**
 * Dạng cũ nhiều Level: mỗi Level (có Unit) thành một giáo trình. Phần đầu giữ nguyên tên, mã; phần sau lấy tên
 * "<tên> · <tên Level>". Không nhiều Level thì trả một phần.
 */
export function splitLegacy(raw: unknown, name: string): { name: string; data: CData }[] {
  const d = obj(typeof raw === 'string' ? safeParse(raw) : raw);
  const levels = arr(d.levels)
    .map(obj)
    .filter((l) => arr(l.units).length);
  if (levels.length < 2) return [{ name, data: normalizeData(d, name) }];
  const code = s(d.code, 40).trim() || codeFromName(name);
  return levels.map((l, i) => {
    const part = normalizeData(
      { code: `${code}-${i + 1}`, units: l.units, milestones: d.milestones },
      name,
    );
    const ids = new Set(part.units.map((u) => u.id));
    return {
      name: i ? `${name} · ${s(l.name) || `Level ${i + 1}`}` : name,
      data: { ...part, milestones: part.milestones.filter((m) => ids.has(m.after)) },
    };
  });
}

/** Mã trùng đầu tiên (Unit hoặc lesson) trong giáo trình, không có thì null. */
export function duplicateCode(d: CData): string | null {
  for (const list of [
    d.units.map((u) => u.code),
    d.units.flatMap((u) => (u.lessons.length ? u.lessons.map((k) => k.code) : [])),
  ]) {
    const seen = new Set<string>();
    for (const code of list) {
      if (seen.has(code)) return code;
      seen.add(code);
    }
  }
  return null;
}

/** Mã "lesson của Unit": Unit không chia lesson là đơn vị giảng dạy; buổi, tiến độ, báo cáo dùng mã này như mã lesson. */
export const unitEntryId = (unitId: string) => `uo_${unitId}`;
/** Unit không có lesson, đã khởi tạo, dưới dạng một lesson (mã, tên của Unit); ngược lại không có. */
export function unitEntry(u: CUnit): CLesson | null {
  if (!u.ready || u.lessons.length) return null;
  return {
    id: unitEntryId(u.id),
    code: u.code,
    name: u.name,
    ready: true,
    ...(u.body ? { body: u.body } : {}),
    ...(u.plan ? { plan: u.plan } : {}),
    items: u.items,
    own: true,
  };
}
/** Mọi đơn vị giảng dạy đã khởi tạo của một Unit, theo thứ tự: chính Unit (không có lesson) hoặc các lesson. */
export const unitEntries = (u: CUnit): CLesson[] => {
  const own = unitEntry(u);
  return own ? [own] : u.lessons.filter((k) => k.ready);
};
/** Mọi đơn vị giảng dạy đã khởi tạo, kèm Unit. Dùng để tìm, thêm vào buổi, tính mục dùng. */
export const allEntries = (d: CData) =>
  d.units.flatMap((u) => unitEntries(u).map((k) => ({ ...k, unitId: u.id, unitName: u.name })));
/** Lộ trình: các đơn vị giảng dạy đã khởi tạo theo thứ tự dạy, kèm Unit. */
export const allLessons = (d: CData) =>
  d.units.flatMap((u) => unitEntries(u).map((k) => ({ ...k, unitId: u.id, unitName: u.name })));
/** Mọi dòng bài được trỏ tới, không trùng. */
export const allRefs = (d: CData) => [...new Set(allEntries(d).flatMap((k) => k.items))];
