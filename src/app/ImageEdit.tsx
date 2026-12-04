// Màn sửa một mục Hình ảnh (SPEC §11.7, §11.8): phần riêng của Hình ảnh trong khung sửa chung (`DraftEdit`).
import { firstBlock, joinSet, splitSet } from '../core/imageOps';
import { openSet, type ImageSet } from '../core/imageSet';
import type { ImageDraftView, LibApi } from '../core/serverLib';
import { DraftEdit, type DraftKind } from './DraftEdit';
import { ImagePreview } from './ImagePreview';
import { ratioOfImage } from './imageSources';
import { SetEditor } from './SetEditor';

const IMAGE: DraftKind<ImageDraftView, ImageSet> = {
  live: (lib, id) => lib.image(id),
  // Bài cũ (`v:1`) đổi sang dạng mới theo tỉ lệ của ảnh; chỉ ghi khi người dùng sửa.
  prepare: async (v) => {
    if (v.data.v === 2) return v;
    const ratio = v.image ? await ratioOfImage(v.image.url) : undefined;
    return { ...v, data: openSet(v.data, ratio ?? 4 / 3) };
  },
  draft: (v) => joinSet(openSet(v.data, 4 / 3), v.file),
  body: splitSet,
  missing: (d) => {
    const bad = firstBlock(d);
    return bad ? { title: 'Còn mục chưa đủ', error: `${bad.text}.` } : null;
  },
  noPreview: (d) => (d.images[0]?.file ? null : 'Tải ảnh lên để dạy thử'),
  Editor: SetEditor,
  Preview: ImagePreview,
  headed: true,
};

export function ImageEdit({ lib, id }: { lib: LibApi; id: string }) {
  return <DraftEdit kind={IMAGE} lib={lib} id={id} />;
}
