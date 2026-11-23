// Đưa dữ liệu trên máy lên tài khoản trường (mốc 11 đợt 8; SPEC §11.1; kế hoạch mốc 11 M5, T3).
// - Course (cả bài ở Thùng rác nếu chọn): ghi cả bài lên máy chủ với đúng mã bài. Máy chủ tách tài nguyên
//   nhúng `data:` ra R2 (`r2:<sha256>`). Bài đã có trên máy chủ thì bỏ qua (không ghi đè bản trên máy chủ).
// - Take note: chép theo bài và layer bài học. Mẫu của tôi: chép mẫu chưa có.
// - Dữ liệu trên máy giữ nguyên (không tự xóa).
// Không import app (KIEN-TRUC 3).
import { api } from './apiClient';
import { assetBytes, sha256Hex } from './assetHash';
import type { ServerTemplates } from './serverLib';
import type { Course, Template } from './types';

type CallApi = typeof api;
const enc = encodeURIComponent;

export interface LocalNote {
  courseId: string;
  lessonId: string;
  body: string;
}
export interface LocalData {
  courses: { course: Course; trashed: boolean }[];
  notes: LocalNote[];
  templates: Template[];
}

export type ItemKind = 'course' | 'note' | 'template';
export interface ImportResult {
  kind: ItemKind;
  id: string;
  label: string;
  /** `ok` = đã đưa lên; `had` = đã có trên máy chủ, bỏ qua; `error` = lỗi (xem `message`). */
  state: 'ok' | 'had' | 'error';
  message?: string;
}

export interface ImportChoice {
  /** Mã các bài đã chọn (bài ở Thùng rác có trong danh sách khi người dùng chọn "gồm Thùng rác"). */
  courses: string[];
  notes: boolean;
  templates: boolean;
}

/**
 * Đưa các mục đã chọn lên "Của tôi" của tài khoản (mốc 12: thư viện chung ở `sys`, không theo trường). Gọi
 * `onItem` sau mỗi mục (để báo từng dòng). Lỗi một mục không dừng các mục khác.
 */
export async function importLocal(
  data: LocalData,
  choice: ImportChoice,
  opts: {
    client: string;
    templates?: ServerTemplates | null;
    onItem?: (r: ImportResult) => void;
    call?: CallApi;
  },
): Promise<ImportResult[]> {
  const call = opts.call ?? api;
  const p = (x: string) => (x.startsWith('/notes/') ? `/me${x}` : `/lib${x}`);
  const out: ImportResult[] = [];
  const done = (r: ImportResult) => {
    out.push(r);
    opts.onItem?.(r);
  };
  const want = new Set(choice.courses);
  for (const { course, trashed } of data.courses) {
    if (!want.has(course.id)) continue;
    const label = course.title || '(chưa đặt tên)';
    const base = { kind: 'course' as const, id: course.id, label };
    const got = await call('GET', p(`/courses/${enc(course.id)}`));
    if (got.ok) {
      done({ ...base, state: 'had', message: 'Đã có trên máy chủ, bỏ qua.' });
      continue;
    }
    if (got.status === 403) {
      done({ ...base, state: 'error', message: 'Mã bài trùng bài của người khác trên máy chủ.' });
      continue;
    }
    if (got.status !== 404) {
      done({ ...base, state: 'error', message: got.message });
      continue;
    }
    const put = await call('PUT', p(`/courses/${enc(course.id)}`), {
      client: opts.client,
      course,
    });
    if (!put.ok) {
      done({ ...base, state: 'error', message: put.message });
      continue;
    }
    if (trashed) {
      const t = await call('POST', p(`/courses/${enc(course.id)}/trash`), { client: opts.client });
      if (!t.ok) {
        done({
          ...base,
          state: 'error',
          message: `Đã đưa lên nhưng chưa vào Thùng rác: ${t.message}`,
        });
        continue;
      }
    }
    done({ ...base, state: 'ok', message: trashed ? 'Đưa lên, nằm ở Thùng rác.' : undefined });
  }
  if (choice.notes) {
    for (const n of data.notes) {
      if (!n.body) continue;
      const title =
        data.courses.find((c) => c.course.id === n.courseId)?.course.title ?? n.courseId;
      const base = { kind: 'note' as const, id: `${n.courseId}/${n.lessonId}`, label: title };
      const r = await call('PUT', p(`/notes/${enc(n.courseId)}`), {
        lesson: n.lessonId,
        body: n.body,
      });
      done(r.ok ? { ...base, state: 'ok' } : { ...base, state: 'error', message: r.message });
    }
  }
  if (choice.templates && opts.templates) {
    const have = new Set((await opts.templates.list().catch(() => [])).map((t) => t.id));
    for (const t of data.templates) {
      const base = { kind: 'template' as const, id: t.id, label: t.name };
      if (have.has(t.id)) {
        done({ ...base, state: 'had', message: 'Đã có trên máy chủ, bỏ qua.' });
        continue;
      }
      try {
        await opts.templates.put(t, 'teacher');
        done({ ...base, state: 'ok' });
      } catch (e) {
        done({ ...base, state: 'error', message: (e as Error).message });
      }
    }
  }
  return out;
}

// ---------- so bản trên máy với bản trên máy chủ (tiêu chí "không mất dữ liệu") ----------

/** Sắp khóa đối tượng để so hai bản JSON không phụ thuộc thứ tự khóa. */
function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v as Record<string, unknown>)
        .sort()
        .map((k) => [k, sorted((v as Record<string, unknown>)[k])]),
    );
  return v;
}

/** Băm nội dung tài nguyên: `data:` thì băm byte; `r2:<băm>` thì lấy băm. */
const srcHash = (src: string, hash?: string) =>
  src.startsWith('data:')
    ? sha256Hex(assetBytes(src))
    : src.startsWith('r2:')
      ? src.slice(3)
      : (hash ?? src);

/**
 * Bản chuẩn hóa để so: tài nguyên so theo băm nội dung (bỏ `src`, `hash`), khóa đối tượng sắp lại.
 * Hai bản trùng khớp ⇔ máy chủ giữ đủ dữ liệu của bài.
 */
export function normalizeForCompare(course: Course): string {
  const library = Object.fromEntries(
    Object.entries(course.library ?? {}).map(([id, a]) => {
      const { src, hash, ...rest } = a;
      return [id, { ...rest, contentHash: srcHash(src, hash) }];
    }),
  );
  return JSON.stringify(sorted({ ...course, library }));
}

export const sameCourse = (a: Course, b: Course) =>
  normalizeForCompare(a) === normalizeForCompare(b);
