import Ajv2020 from 'ajv/dist/2020';
import schema from '../../docs/schema/course.schema.json';
import { validateWith, type Validation } from './validateRules';

export { invariantErrors, type Validation } from './validateRules';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const check = ajv.compile(schema);

/**
 * Kiểm một giá trị bất kỳ có phải course hợp lệ không (schema + luật bổ sung).
 * Dữ liệu bản định dạng cũ được chuyển lên bản hiện tại trước khi kiểm; `course` trả về là bản đã chuyển.
 */
export function validateCourse(input: unknown): Validation {
  return validateWith(check, input);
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
