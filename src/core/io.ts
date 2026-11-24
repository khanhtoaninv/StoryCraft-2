import { newId } from './ids';
import type { CourseStorage } from './storage';
import type { Course } from './types';
import { parseCourseJson } from './validate';

/** Chuỗi JSON tự đủ của course (kèm tài nguyên) để xuất tệp (SPEC §11.2). */
export function exportCourseJson(course: Course): string {
  return JSON.stringify(course, null, 2);
}

export type ImportResult =
  | { ok: true; course: Course; renamed: boolean; mergedAssets?: number }
  | { ok: false; errors: string[] };

/**
 * Nhập course từ chuỗi JSON. Kiểm formatVersion và cấu trúc trước; lỗi thì không ghi gì.
 * Trùng id với course đã có: nhập thành bản sao với id mới (không ghi đè course cũ).
 */
export async function importCourseJson(
  text: string,
  storage: CourseStorage,
): Promise<ImportResult> {
  const v = parseCourseJson(text);
  if (!v.ok) return v;
  let course = v.course;
  let renamed = false;
  if (await storage.load(course.id)) {
    course = { ...course, id: newId('c') };
    renamed = true;
  }
  try {
    await storage.save(course);
  } catch (e) {
    // Trên máy chủ, mã trùng với bài của người khác (không đọc được) bị từ chối: nhập thành bản sao mới.
    if (renamed) throw e;
    course = { ...course, id: newId('c') };
    renamed = true;
    await storage.save(course);
  }
  return { ok: true, course, renamed, ...(v.mergedAssets ? { mergedAssets: v.mergedAssets } : {}) };
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(title: string): string {
  return (title.trim() || 'course').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
}
