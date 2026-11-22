// Kiểm course hợp lệ: chuyển bản cũ → kiểm schema (hàm `check` truyền vào) → luật bổ sung. Không import
// Ajv: app dùng Ajv biên dịch lúc chạy (`validate.ts`), Worker dùng bộ kiểm sinh sẵn
// (`server/src/gen/courseCheck.js`, vì Worker không cho tạo mã lúc chạy). Mốc 11 đợt 5.
import { layerKind } from './layerKinds';
import { migrateCourse, type MigrateReport } from './migrate';
import { FORMAT_VERSION, type Course, type LayerKind, type Slide } from './types';

/** Hàm kiểm schema kiểu Ajv: trả true / false, lỗi ở `errors`. */
export interface SchemaCheck {
  (data: unknown): boolean;
  errors?: { instancePath?: string; message?: string }[] | null;
}

export type Validation =
  | {
      ok: true;
      course: Course;
      /** Số tài nguyên trùng đã gộp khi chuyển bản (Q4 mốc 10); 0 = không gộp. */
      mergedAssets?: number;
    }
  | { ok: false; errors: string[] };

/**
 * Kiểm một giá trị bất kỳ có phải course hợp lệ không (schema + luật bổ sung).
 * Dữ liệu bản định dạng cũ được chuyển lên bản hiện tại trước khi kiểm; `course` trả về là bản đã chuyển.
 */
export function validateWith(check: SchemaCheck, input: unknown): Validation {
  const report: MigrateReport = { mergedAssets: 0 };
  const data = migrateCourse(input, report);
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, errors: ['Tệp không phải là một course (cần một đối tượng JSON).'] };
  }
  const v = (data as { formatVersion?: unknown }).formatVersion;
  if (v !== FORMAT_VERSION) {
    return {
      ok: false,
      errors: [`formatVersion = ${JSON.stringify(v)} không được hỗ trợ (cần ${FORMAT_VERSION}).`],
    };
  }
  if (!check(data)) {
    const errors = (check.errors ?? [])
      .slice(0, 8)
      .map((e) => `${e.instancePath || '(gốc)'}: ${e.message ?? 'sai cấu trúc'}`);
    return { ok: false, errors };
  }
  const course = data as unknown as Course;
  const dup = duplicateId(course);
  if (dup) return { ok: false, errors: [`id bị trùng: "${dup}".`] };
  const broken = invariantErrors(course);
  if (broken.length) return { ok: false, errors: broken.slice(0, 8) };
  return {
    ok: true,
    course,
    ...(report.mergedAssets ? { mergedAssets: report.mergedAssets } : {}),
  };
}

/** Mọi id trong course phải duy nhất (SPEC §2). Trả về id trùng đầu tiên, nếu có. */
function duplicateId(course: Course): string | null {
  const seen = new Set<string>();
  const add = (id: string) => {
    if (seen.has(id)) return true;
    seen.add(id);
    return false;
  };
  for (const sc of course.scenes) {
    if (add(sc.id)) return sc.id;
    for (const sl of sc.slides) {
      if (add(sl.id)) return sl.id;
      for (const t of sl.triggers) if (add(t.id)) return t.id;
      for (const ly of sl.layers) {
        if (add(ly.id)) return ly.id;
        for (const o of ly.objects) if (add(o.id)) return o.id;
      }
    }
  }
  return null;
}

/**
 * Bất biến dữ liệu của layer (SPEC §6.4), đọc luật từ sổ đăng ký kiểu layer. Kiểm khi nhập tệp và
 * sau mỗi lần sửa (qua `validateCourse`). Trả về danh sách lỗi; rỗng = đạt.
 */
export function invariantErrors(course: Course): string[] {
  const errors: string[] = [];
  for (const sc of course.scenes) for (const sl of sc.slides) slideInvariants(sl, errors);
  return errors;
}

function slideInvariants(slide: Slide, errors: string[]) {
  const at = `Slide "${slide.name}"`;
  const byId = new Map(slide.layers.map((l) => [l.id, l]));
  const objIds = new Set(slide.layers.flatMap((l) => l.objects.map((o) => o.id)));
  const count = new Map<LayerKind, number>();
  for (const l of slide.layers) {
    const spec = layerKind(l.kind);
    const name = `${at}, layer "${l.name}"`;
    count.set(l.kind, (count.get(l.kind) ?? 0) + 1);
    // Luật 1, 2: kiểu có cha (Task) phải có `parent` trỏ tới layer đúng kiểu cha, cùng slide;
    // kiểu khác không có `parent` (nên không có cấp 2: cha của Task không thể là Task).
    if (spec.parent) {
      const parent = l.parent ? byId.get(l.parent) : undefined;
      if (!l.parent) errors.push(`${name}: Task thiếu layer bài học cha (parent).`);
      else if (!parent) errors.push(`${name}: layer cha "${l.parent}" không có trong cùng slide.`);
      else if (parent.kind !== spec.parent)
        errors.push(`${name}: layer cha "${parent.name}" không phải Layer Bài học.`);
      if (l.base) errors.push(`${name}: Task không thể là layer nền.`);
    } else if (l.parent != null) errors.push(`${name}: chỉ layer Task mới có layer cha (parent).`);
    // Luật 4: `owner` trỏ tới đối tượng có thật trong cùng slide.
    if (l.owner != null && !objIds.has(l.owner))
      errors.push(`${name}: đối tượng sở hữu "${l.owner}" không có trong slide.`);
    // Luật 5: kiểu lấy khung của cha thì không có `box`; kiểu không dùng thuộc tính nào thì không có `props`.
    if (spec.box === 'parent' && l.box != null)
      errors.push(`${name}: Task không có khung nội dung riêng (box).`);
    if (!spec.props.length && l.props !== undefined)
      errors.push(`${name}: Task không có thuộc tính layer (props).`);
    // Luật 6: Task có đúng một Block gốc; mọi đối tượng khác nằm trong Block gốc.
    if (l.kind === 'task') {
      const tops = l.objects.filter((o) => (o.parent ?? null) === null);
      if (tops.length !== 1 || tops[0].type !== 'block')
        errors.push(
          `${name}: Task phải có đúng một Block gốc (đang có ${tops.length} đối tượng cấp ngoài cùng).`,
        );
    }
  }
  // Luật 3: số layer mỗi kiểu không vượt `max` của kiểu (mỗi slide tối đa 1 layer bài học).
  for (const [kind, n] of count) {
    const max = layerKind(kind).max;
    if (max !== null && n > max)
      errors.push(`${at}: có ${n} layer ${layerKind(kind).label}, tối đa ${max}.`);
  }
}
