// Trạng thái kiểm duyệt theo dòng bài (`origin_id`, bảng `library_flags`; kế hoạch Giáo trình và Kiểm duyệt):
// Hệ thống, Trình duyệt, Vô hiệu, Từ chối, dấu nội dung đã chấp nhận.
import { d1Store } from '../sysStore';
import type { Ctx } from './api';

export interface FlagRow {
  origin_id: string;
  system: number;
  submit_state: 'wait' | 'back' | 'approved' | null;
  submit_note: string | null;
  submitted_at: number | null;
  held: number;
  released: number;
  reject_reason: string | null;
  reject_by: string | null;
  reject_at: number | null;
  reject_mark: string | null;
  seen_mark: string | null;
  seen_at: number | null;
}
type Patch = Partial<Omit<FlagRow, 'origin_id'>>;

/** Vì sao một chỗ đang dùng mục bị Vô hiệu (mục 2.1 của kế hoạch). */
export type Disabled = 'off' | 'rejected';

const memo = new WeakMap<Ctx, Promise<Map<string, FlagRow>>>();

/** Mọi trạng thái (bảng nhỏ: một dòng mỗi mục có chuyện), đọc một lần mỗi yêu cầu. */
export function flags(c: Ctx): Promise<Map<string, FlagRow>> {
  let p = memo.get(c);
  if (!p) {
    p = d1Store(c.env.SYS)
      .all<FlagRow>('SELECT * FROM library_flags')
      .then((rows) => new Map(rows.map((r) => [r.origin_id, r])));
    memo.set(c, p);
  }
  return p;
}

export const flagOf = async (c: Ctx, origin: string) => (await flags(c)).get(origin);

export async function setFlag(c: Ctx, origins: string[], patch: Patch) {
  const keys = Object.keys(patch) as (keyof Patch)[];
  const list = [...new Set(origins)];
  if (!keys.length || !list.length) return;
  await d1Store(c.env.SYS).batch(
    list.map((o) => ({
      sql: `INSERT INTO library_flags (origin_id, ${keys.join(', ')})
            VALUES (?, ${keys.map(() => '?').join(', ')})
            ON CONFLICT(origin_id) DO UPDATE SET ${keys.map((k) => `${k} = excluded.${k}`).join(', ')}`,
      params: [
        o,
        ...keys.map(
          (k) => patch[k] ?? (k === 'system' || k === 'held' || k === 'released' ? 0 : null),
        ),
      ],
    })),
  );
  // Vào / ra Hệ thống thì thôi ở thư mục cũ (thư mục thuộc nơi cũ): về gốc nơi mới.
  if ('system' in patch)
    await d1Store(c.env.SYS).batch(
      list.map((o) => ({ sql: 'DELETE FROM library_placement WHERE origin_id = ?', params: [o] })),
    );
  memo.delete(c);
}

/** Dòng bài vừa được chia sẻ / công khai: hết Vô hiệu, hết Từ chối. */
export async function opened(c: Ctx, origin: string) {
  const f = await flagOf(c, origin);
  if (!f || (!f.held && !f.released && !f.reject_at)) return;
  await setFlag(c, [origin], {
    held: 0,
    released: 0,
    reject_reason: null,
    reject_by: null,
    reject_at: null,
    reject_mark: null,
  });
}

/** `viaLesson`: chỗ dùng đến từ lesson của giáo trình (không phải giáo viên tự thêm). */
export function disabledOf(f: FlagRow | undefined, viaLesson: boolean): Disabled | null {
  if (!f) return null;
  if (f.reject_at) return 'rejected';
  if (f.submit_state === 'wait' || f.released || (f.held && !viaLesson)) return 'off';
  return null;
}

/** Dấu nội dung của một dòng bài, theo bản mới nhất. */
export const markOf = (r: { id: string; content_mark?: string | null }) => r.content_mark ?? r.id;
