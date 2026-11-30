// Khung xem trước chung của mọi loại tài nguyên (ngăn xem, Kiểm duyệt, hộp chọn, trang Chi tiết): bài giảng,
// Storyline và PDF chạy kín khung; ảnh, video vừa khung; audio, link, HTML hiện biểu tượng loại ở giữa. Nút mở
// luôn nằm ngay dưới khung.
import { useEffect, useState } from 'react';
import type { ItemInfo, ItemKind, MyItem } from '../core/serverLib';
import { libApi } from './ctx';
import { isFramed, teach, viewItem } from './KhoBai';
import { KindCover } from './resourceActions';

/** Mở xem thử toàn màn hình (bài giảng, Storyline) hoặc ở thẻ mới (mục khác). */
export function openPreview(item: MyItem) {
  if (item.kind === 'course' || item.kind === 'storyline') teach(item);
  else void viewItem(item.id);
}

/** Nội dung trong khung. `frame`: địa chỉ chạy bài trong khung (bài giảng, Storyline). */
export function MediaFrame({
  kind,
  title,
  cover,
  frame,
  fileUrl,
  url,
  loading,
}: {
  kind: ItemKind;
  title: string;
  frame?: string;
  fileUrl?: string | null;
  url?: string | null;
  loading?: boolean;
  /** Ảnh bìa tải lên của Video. */
  cover?: string;
}) {
  const src = frame ?? (kind === 'pdf' ? fileUrl : null);
  return (
    <div className="pv-frame" data-testid="preview-frame" data-kind={kind}>
      {src ? (
        <iframe className="pv-fill" title={`Xem trước ${title}`} src={src} />
      ) : kind === 'image' && fileUrl ? (
        <img className="pv-fill pv-fill--fit" src={fileUrl} alt={title} />
      ) : kind === 'video' && fileUrl ? (
        <video className="pv-fill pv-fill--fit" src={fileUrl} poster={cover} controls />
      ) : (
        <div className="pv-center">
          <KindCover kind={kind} />
          {kind === 'audio' && fileUrl && <audio className="pv-audio" src={fileUrl} controls />}
          {loading ? (
            <p className="acc-muted">Đang tải…</p>
          ) : url ? (
            <p className="res-url">{url}</p>
          ) : (
            !(kind === 'audio' && fileUrl) &&
            kind !== 'reading' &&
            kind !== 'maptour' && <p className="acc-muted">Mục này mở ở thẻ mới.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** `bare`: không có hàng nút bên dưới (màn Duyệt bài đặt nút "Mở xem thử" ở hàng tiêu đề). */
export function ReviewPreview({
  item,
  bare,
}: {
  item: Pick<MyItem, 'id' | 'kind' | 'title'>;
  bare?: boolean;
}) {
  // Kết quả đọc mục, nhớ kèm mã để không hiện nhầm mục cũ; đọc lỗi thì `info` là null.
  const [got, setGot] = useState<{ id: string; info: ItemInfo | null } | null>(null);
  const framed = item.kind === 'course' || item.kind === 'storyline';
  useEffect(() => {
    if (framed) return;
    let stale = false;
    const done = (info: ItemInfo | null) => !stale && setGot({ id: item.id, info });
    void libApi()
      ?.item(item.id)
      .then(done, () => done(null));
    return () => {
      stale = true;
    };
  }, [item.id, framed]);
  const info = got?.id === item.id ? got.info : null;
  const loading = !framed && got?.id !== item.id;
  const hash = item.kind === 'course' ? 'play' : 'sl';
  return (
    <div className="review-preview" data-testid="queue-preview">
      <MediaFrame
        kind={item.kind}
        title={item.title}
        frame={framed ? `${location.pathname}#/${hash}/${encodeURIComponent(item.id)}` : undefined}
        fileUrl={info?.fileUrl}
        cover={info?.coverUrl}
        url={info?.url}
        loading={loading}
      />
      {!bare && (
        <div className="acc-row">
          {framed || isFramed(item.kind) ? (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => teach(item)}>
              Xem trước toàn màn hình
            </button>
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => void viewItem(item.id)}
            >
              Mở thẻ mới
            </button>
          )}
        </div>
      )}
    </div>
  );
}
