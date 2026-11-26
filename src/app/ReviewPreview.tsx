// Xem trước hiện ngay ở màn Duyệt bài (màn 9): bài giảng và Storyline chạy trong khung; PDF, video, audio xem
// tại chỗ; link, HTML mở thẻ mới.
import { useEffect, useState } from 'react';
import type { ItemInfo, MyItem } from '../core/serverLib';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';

export function ReviewPreview({ item }: { item: MyItem }) {
  const [info, setInfo] = useState<ItemInfo | null>(null);
  const framed = item.kind === 'course' || item.kind === 'storyline';
  useEffect(() => {
    if (framed) return;
    let stale = false;
    void libApi()
      ?.item(item.id)
      .then(
        (x) => !stale && setInfo(x),
        () => undefined,
      );
    return () => {
      stale = true;
    };
  }, [item.id, framed]);
  const hash = item.kind === 'course' ? 'play' : 'sl';
  return (
    <div className="review-preview" data-testid="queue-preview">
      {framed ? (
        <iframe
          className="ops-preview"
          title={`Xem trước ${item.title}`}
          src={`${location.pathname}#/${hash}/${encodeURIComponent(item.id)}`}
        />
      ) : info?.kind === 'pdf' && info.fileUrl ? (
        <iframe className="ops-preview" title={`Xem trước ${item.title}`} src={info.fileUrl} />
      ) : info?.kind === 'video' && info.fileUrl ? (
        <video className="res-media" src={info.fileUrl} controls />
      ) : info?.kind === 'audio' && info.fileUrl ? (
        <audio className="res-media" src={info.fileUrl} controls />
      ) : info?.url ? (
        <p className="res-url">{info.url}</p>
      ) : (
        <p className="acc-muted">Mục này mở ở thẻ mới.</p>
      )}
      <div className="acc-row">
        {framed ? (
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
    </div>
  );
}
