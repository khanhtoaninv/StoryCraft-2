// Thẻ "Thông tin" của trang Chi tiết tài nguyên khi người xem quản mục (chủ bài; mục Hệ thống thì Học vụ,
// Admin): sửa ngay tại chỗ rồi bấm "Lưu". Mục đang chờ duyệt thì khóa mọi ô; địa chỉ link đang chia sẻ phải khóa
// lại mới sửa; tên bài app đổi trong trình soạn.
import { useState, type FormEvent } from 'react';
import type { ItemInfo, LibApi } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { guard } from './resourceActions';

const formOf = (it: ItemInfo) => ({
  title: it.title,
  description: it.description ?? '',
  grade: it.grade ?? '',
  topic: it.topic ?? '',
  minutes: it.minutes ? String(it.minutes) : '',
  tags: (it.tags ?? []).join(', '),
  url: it.url ?? '',
});

const tagList = (t: string) =>
  t
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export function ResourceInfoForm({
  lib,
  item,
  onSaved,
  noTitle,
}: {
  lib: LibApi;
  item: ItemInfo;
  /** Loại lưu theo bản đang sửa: tên chỉ đổi ở màn sửa, để không đè bản đang sửa. */
  noTitle?: boolean;
  onSaved: () => void;
}) {
  const start = formOf(item);
  const [v, setV] = useState(start);
  const [busy, setBusy] = useState(false);
  const waiting = item.submit === 'wait';
  const course = item.kind === 'course';
  // Địa chỉ link sửa ở màn sửa (bản đang sửa, §11.8), không ở thẻ này.
  const changed = (k: keyof typeof start) => v[k].trim() !== start[k].trim();
  const dirty = (Object.keys(start) as (keyof typeof start)[]).some(
    (k) => k !== 'url' && changed(k),
  );
  const valid = !!v.title.trim();

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!dirty || !valid || busy) return;
    setBusy(true);
    await guard(async () => {
      // Tên, địa chỉ trước: máy chủ từ chối thì chưa đổi gì khác.
      const patch: { title?: string } = {};
      if (!course && !noTitle && changed('title')) patch.title = v.title.trim();
      if (Object.keys(patch).length) await lib.patchItem(item.id, patch);
      if (changed('description') || changed('grade') || changed('topic') || changed('minutes'))
        await lib.setInfo(item.id, {
          grade: v.grade,
          topic: v.topic,
          minutes: Number(v.minutes) || null,
          description: v.description,
        });
      if (changed('tags')) await lib.setTags(item.id, tagList(v.tags));
      toast('Đã lưu thông tin.');
      onSaved();
    });
    setBusy(false);
  };

  const field = (
    key: keyof typeof start,
    label: string,
    opts: { max?: number; off?: boolean; type?: string } = {},
  ) => (
    <label className="ops-field">
      <span className="ops-field__label">{label}</span>
      <input
        className="ui-input"
        type={opts.type ?? 'text'}
        min={opts.type === 'number' ? 1 : undefined}
        maxLength={opts.max}
        disabled={waiting || opts.off}
        value={v[key]}
        data-testid={`res-edit-${key}`}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <form className="res-edit" data-testid="res-edit" onSubmit={(e) => void save(e)}>
      {!noTitle && field('title', 'Tên', { max: 200, off: course })}
      {course && <p className="acc-muted">Tên bài app đổi trong trình soạn.</p>}
      <label className="ops-field">
        <span className="ops-field__label">Mô tả ngắn</span>
        <textarea
          className="ui-input ops-note-input"
          maxLength={1000}
          disabled={waiting}
          value={v.description}
          data-testid="res-edit-description"
          onChange={(e) => setV({ ...v, description: e.target.value })}
        />
      </label>
      <div className="res-edit__row">
        {field('grade', 'Khối (ví dụ Khối 4)', { max: 40 })}
        {field('topic', 'Chủ đề', { max: 80 })}
        {field('minutes', 'Thời lượng (phút)', { type: 'number' })}
      </div>
      {field('tags', 'Tag (cách nhau bằng dấu phẩy)')}
      {waiting && <p className="acc-muted">Mục đang chờ duyệt: rút lại rồi mới sửa được.</p>}
      <div className="acc-row">
        <button
          type="submit"
          className="ui-btn ui-btn--primary"
          data-testid="res-edit-save"
          disabled={waiting || busy || !dirty || !valid}
        >
          Lưu
        </button>
      </div>
    </form>
  );
}
