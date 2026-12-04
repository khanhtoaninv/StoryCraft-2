// "Xem thử" của màn sửa Link, HTML (SPEC §11.8): màn trình chiếu với phần đang sửa. Link, HTML nguồn link xem
// địa chỉ đang gõ; gói HTML chưa đổi xem bản đang dùng (gói mới xem được sau khi áp dụng).
import { useEffect, useState } from 'react';
import type { DraftPreviewProps } from './DraftEdit';
import { libApi } from './ctx';
import { ShowScreen } from './ShowScreen';
import type { WebDraft } from './webDraft';
import { WebFrame } from './WebStage';

export function WebPreview({
  id,
  title,
  draft,
  crumbs,
  onExit,
  bare,
}: DraftPreviewProps<WebDraft>) {
  // Chụp bản đang sửa lúc bấm.
  const [start] = useState(draft);
  const [launch, setLaunch] = useState<string | null>(null);
  useEffect(() => {
    if (!start.packed) return;
    const lib = libApi();
    if (!lib) return;
    void lib.item(id).then((it) => setLaunch(it.launchUrl));
  }, [id, start]);
  const url = start.packed ? launch : start.url.trim();
  const body = url ? (
    <WebFrame
      kind={start.kind}
      title={title}
      url={url}
      external={start.kind === 'storyline' && !start.packed ? url : undefined}
      onEscape={bare ? undefined : onExit}
    />
  ) : (
    <div className="loading">Đang mở…</div>
  );
  if (bare) return body;
  return (
    <ShowScreen crumbs={crumbs} leaf={title} label="Đang dạy thử" onExit={onExit}>
      {body}
    </ShowScreen>
  );
}
