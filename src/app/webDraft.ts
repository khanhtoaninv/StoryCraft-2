// Phần soạn của Link, HTML (SPEC §11.8): địa chỉ trang, hoặc gói tệp. Hàm thuần của màn sửa (`WebEdit`).
import { isWebUrl } from '../core/draftKit';
import type { WebDraftView } from '../core/serverLib';
import type { StorylineFile } from '../core/storyline';

/** Gói HTML mới chọn ở màn sửa: danh sách tệp (đã tải lên kho) và tệp mở bài. */
export interface WebPack {
  files: StorylineFile[];
  entry: string;
}

/** Phần soạn: tên nằm riêng ở thanh đầu. */
export interface WebDraft {
  /** Link; HTML nguồn gói hay nguồn link. */
  kind: 'link' | 'storyline';
  /** HTML nguồn gói (zip, tệp lẻ): không có địa chỉ. */
  packed: boolean;
  url: string;
  /** Gói mới chưa áp dụng (null: gói đang dùng). */
  pack: WebPack | null;
  /** Gói đang hiện, để báo số tệp, cỡ. */
  shown: { count: number; entry: string; size: number } | null;
}

export function webDraft(v: WebDraftView): WebDraft {
  const files = v.pack?.changed ? v.pack.files : undefined;
  return {
    kind: v.kind,
    packed: v.packed,
    url: v.url,
    pack: files && v.pack ? { files, entry: v.pack.entry } : null,
    shown: v.pack ? { count: v.pack.count, entry: v.pack.entry, size: v.pack.size } : null,
  };
}

/** Thứ gửi lên máy chủ. Gói HTML không có địa chỉ; Link, HTML nguồn link không có gói. */
export function webBody(d: WebDraft) {
  if (!d.packed) return { url: d.url };
  return { pack: d.pack ? { files: d.pack.files, entry: d.pack.entry } : null };
}

/** Gói đã chọn xong: đặt làm gói mới. */
export const withPack = (d: WebDraft, pack: WebPack): WebDraft => ({
  ...d,
  pack,
  shown: {
    count: pack.files.length,
    entry: pack.entry,
    size: pack.files.reduce((n, f) => n + f.size, 0),
  },
});

export const URL_MSG = 'Link phải bắt đầu bằng http:// hoặc https://.';

/** Mục đầu tiên chưa đủ để áp dụng. */
export function webMissing(d: WebDraft) {
  if (d.packed) return null;
  return isWebUrl(d.url)
    ? null
    : {
        title: d.url.trim() ? 'Link chưa đúng' : 'Chưa có link',
        error: d.url.trim() ? URL_MSG : 'Nhập địa chỉ link rồi mới áp dụng được bài.',
      };
}

/** Bài mới chưa có gì: "Thoát" hỏi bỏ bài. */
export function webBlank(d: WebDraft) {
  return d.packed || d.url.trim()
    ? null
    : {
        title: 'Bài mới chưa có link',
        body: 'Bài này chưa có nội dung. Bỏ bài mới, hay ở lại để nhập link?',
      };
}

/** Lý do chưa "Xem thử" được. */
export function webNoPreview(d: WebDraft) {
  if (d.packed) return d.pack ? 'Gói mới xem được sau khi áp dụng.' : null;
  return isWebUrl(d.url) ? null : 'Nhập link để dạy thử';
}
