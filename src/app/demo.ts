// Course thử nghiệm đi kèm app: nạp sẵn lần đầu mở để người dùng có ngay dữ liệu minh họa mốc 0–6.
import demo from '../../docs/vi-du/course-thu-nghiem.json';
import { newId } from '../core/ids';
import type { CourseStorage } from '../core/storage';
import { validateCourse } from '../core/validate';
import { readPref, writePref } from '../ui/prefs';

export const DEMO_ID = (demo as { id: string }).id;
const FLAG = 'demoSeeded';

/** Bản sao mới của course thử nghiệm (id mới nếu `fresh`). Null nếu dữ liệu đi kèm không hợp lệ. */
function bundled(fresh: boolean) {
  const v = validateCourse(structuredClone(demo));
  if (!v.ok) return null;
  return fresh ? { ...v.course, id: newId('c'), title: `${v.course.title} (bản mới)` } : v.course;
}

/**
 * Nạp sẵn course thử nghiệm đúng một lần cho mỗi máy: nếu người dùng xóa đi thì không tự nạp lại
 * (muốn có lại thì dùng nút "Thêm course thử nghiệm"). Trả về true nếu vừa nạp.
 */
export async function seedDemo(storage: CourseStorage): Promise<boolean> {
  if (readPref(FLAG, false)) return false;
  writePref(FLAG, true);
  if (await storage.load(DEMO_ID)) return false;
  const course = bundled(false);
  if (!course) return false;
  await storage.save(course);
  return true;
}

/** Thêm một bản course thử nghiệm (nút trên màn danh sách): bản có sẵn thì thêm thành bản sao. */
export async function addDemo(storage: CourseStorage): Promise<string | null> {
  // Bản đã xóa (nằm trong thùng rác) không tính là có sẵn.
  const exists = (await storage.list()).some((c) => c.id === DEMO_ID);
  const course = bundled(exists);
  if (!course) return null;
  await storage.save(course);
  return course.id;
}
