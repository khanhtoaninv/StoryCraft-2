// Đồng bộ bài giảng (docs/KIEN-TRUC.md mục 5, mốc 8 đợt 3): gói thay đổi và giao diện gửi lên máy chủ.
// Ở mốc 8 chỉ có bản cục bộ; máy chủ đồng bộ làm ở mốc 11.
import { applyPatches, enablePatches, type Patch } from 'immer';
import type { Course } from './types';

enablePatches();

export type { Patch };

/**
 * Một gói thay đổi: mọi lần sửa bài thành công qua hàm chỉnh sửa trung tâm, kể cả hoàn tác / làm lại,
 * sinh đúng một gói (KIEN-TRUC mục 5.1).
 */
export interface CoursePack {
  courseId: string;
  /** Tăng 1 mỗi gói, tính theo bài. */
  seq: number;
  label: string;
  /** Danh sách thay đổi kiểu JSON Patch của immer. */
  patches: Patch[];
}

export type LockResult = { ok: true } | { ok: false; holder: string };

/** Nơi nhận gói thay đổi (thay được: bản cục bộ ở mốc 8, máy chủ ở mốc 11). */
export interface CourseSync {
  /** Gửi một gói (theo đúng thứ tự `seq`). `after`: bản course sau gói (để giữ trên máy khi mất mạng). */
  push(pack: CoursePack, after?: Course): void;
  /** Xin quyền sửa bài (KIEN-TRUC mục 5.2). */
  lock(courseId: string): Promise<LockResult>;
  unlock(courseId: string): Promise<void>;
}

/** Bản cục bộ: chỉ đếm và giữ gói trong bộ nhớ; khóa luôn được cấp. */
export class LocalCourseSync implements CourseSync {
  private kept = new Map<string, CoursePack[]>();
  /** Số gói đã nhận (mọi bài). */
  count = 0;
  /** Số byte JSON đã nhận (mọi bài): dùng cho ước tính chi phí. */
  bytes = 0;
  /** Bài đang giữ khóa. */
  readonly locked = new Set<string>();

  push(pack: CoursePack) {
    let list = this.kept.get(pack.courseId);
    if (!list) this.kept.set(pack.courseId, (list = []));
    list.push(pack);
    this.count += 1;
    this.bytes += packBytes(pack);
  }
  async lock(courseId: string): Promise<LockResult> {
    this.locked.add(courseId);
    return { ok: true };
  }
  async unlock(courseId: string) {
    this.locked.delete(courseId);
  }
  /** Các gói đã nhận của một bài, theo thứ tự nhận. */
  packs(courseId: string): CoursePack[] {
    return [...(this.kept.get(courseId) ?? [])];
  }
}

/** Cỡ một gói khi gửi đi (byte JSON, UTF-8). */
export function packBytes(pack: CoursePack): number {
  return new TextEncoder().encode(JSON.stringify(pack)).length;
}

/** Áp các gói lên một bản course (như máy chủ làm). Gói đi qua JSON để giống khi gửi qua mạng. */
export function replayPacks(base: Course, packs: CoursePack[]): Course {
  let c = base;
  for (const p of packs) c = applyPatches(c, (JSON.parse(JSON.stringify(p)) as CoursePack).patches);
  return c;
}

/** Chuỗi JSON không phụ thuộc thứ tự khóa, bỏ giá trị `undefined`: để so hai course. */
export function canon(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canon(x))).join(',')}]`;
  const o = v as Record<string, unknown>;
  const keys = Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`;
}

/**
 * Kiểm phát lại (đợt 3 #1): áp các gói sinh từ lúc mở bài lên bản lúc mở, so với bản cuối của trình soạn.
 * `packs` là mọi gói của bài đó; chỉ lấy các gói có `seq` lớn hơn `ref.seq`.
 */
export function replayCheck(
  ref: { base: Course; seq: number; last: Course } | null,
  packs: CoursePack[],
): { packs: number; ok: boolean } {
  if (!ref) return { packs: 0, ok: true };
  const mine = packs.filter((p) => p.seq > ref.seq);
  const out = replayPacks(ref.base, mine);
  return { packs: mine.length, ok: canon(out) === canon(ref.last) };
}
