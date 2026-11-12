import Ajv2020 from 'ajv/dist/2020';
import schema from '../../docs/schema/course.schema.json';
import { migrateCourse } from './migrate';
import { FORMAT_VERSION, type Course } from './types';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const check = ajv.compile(schema);

export type Validation = { ok: true; course: Course } | { ok: false; errors: string[] };

/**
 * Kiểm một giá trị bất kỳ có phải course hợp lệ không (schema + luật bổ sung).
 * Dữ liệu bản định dạng cũ được chuyển lên bản hiện tại trước khi kiểm; `course` trả về là bản đã chuyển.
 */
export function validateCourse(input: unknown): Validation {
  const data = migrateCourse(input);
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
  return { ok: true, course };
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

export function parseCourseJson(text: string): Validation {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['Tệp không phải JSON hợp lệ.'] };
  }
  return validateCourse(data);
}
