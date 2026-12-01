// Panel của màn sửa Hình ảnh (SPEC §11.8): thẻ "Ảnh 1…5", phần Ảnh, phần Tương tác (thẻ Info, Audio, Quiz, Map);
// mục xếp dọc, thu thả được; nút thêm ở cuối rồi bấm lên ảnh. Thân của từng loại ở `SetInfoFields` và `SetKinds`.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  KIND_LABEL,
  MAX_IMAGES,
  pinLabel,
  pinSoft,
  quizMissing,
  SET_KINDS,
  type SetKind,
  type SetPin,
} from '../core/imageSet';
import { IconButton } from '../ui/IconButton';
import { Tabs } from './OpsKit';
import { ACCEPT } from './libUpload';
import type { SetWork } from './useSetWork';
import './setEdit.css';

/** Một mục thu thả được: chấm loại, tên, xóa. */
export function SetItem({
  work,
  pin,
  children,
}: {
  work: SetWork;
  pin: SetPin;
  children: ReactNode;
}) {
  const open = work.sel.open.includes(pin.id);
  const label = pinLabel(work.draft, pin);
  const soft = pinSoft(pin);
  return (
    <section
      className="setp__item"
      data-item={pin.id}
      data-testid="image-item"
      data-on={work.sel.pin === pin.id ? '1' : undefined}
    >
      <div className="setp__head">
        <button
          type="button"
          className="setp__twist"
          aria-expanded={open}
          data-testid="image-pin-row"
          onClick={() => work.toggleOpen(pin.id)}
        >
          <span aria-hidden="true">{open ? '▾' : '▸'}</span>
          <span className="setp__name">
            {label}
            {pin.name ? ` · ${pin.name}` : ''}
          </span>
          {!open && soft && <small className="acc-muted">{soft}</small>}
        </button>
        <IconButton
          icon="trash"
          label={`Xóa ${label}`}
          data-testid="image-pin-remove"
          onClick={() => void work.removePin(pin.id)}
        />
      </div>
      {open && children}
    </section>
  );
}

export function SetPanel({
  work,
  kinds,
}: {
  work: SetWork;
  /** Thân của thẻ tương tác đang chọn. */
  kinds: ReactNode;
}) {
  const { draft, sel, picture } = work;
  const [slim, setSlim] = useState(false);
  const root = useRef<HTMLElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  // Chọn trên khung: panel cuộn tới đúng mục, đúng ô (đang thu thì mở lại).
  const [seen, setSeen] = useState(sel.moves);
  if (seen !== sel.moves) {
    setSeen(sel.moves);
    setSlim(false);
  }
  useEffect(() => {
    if (!sel.pin) return;
    const frame = requestAnimationFrame(() => {
      const at =
        sel.field &&
        root.current?.querySelector<HTMLElement>(`[data-set="${sel.pin}:${sel.field}"]`);
      const el = at || root.current?.querySelector<HTMLElement>(`[data-item="${sel.pin}"]`);
      el?.scrollIntoView({ block: 'nearest' });
      if (at && document.activeElement !== at) at.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel.moves]);
  /** Thẻ ảnh còn thiếu tệp hoặc câu chưa đủ. */
  const unfinished = (i: number) =>
    !draft.images[i].file ||
    draft.images[i].pins.some((p) => p.kind === 'quiz' && quizMissing(draft, p.id));

  // Ô chọn tệp nằm ngoài panel để nút trên khung dùng được cả khi panel đang thu.
  const input = (
    <input
      ref={picker}
      type="file"
      hidden
      accept={ACCEPT.image}
      data-testid="image-file"
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) work.loadImage(f);
      }}
    />
  );
  if (slim)
    return (
      <aside className="rview__panel" aria-label="Sửa tài nguyên">
        {input}
        <IconButton
          icon="chevronLeft"
          label="Mở panel"
          aria-expanded={false}
          data-testid="edit-panel"
          onClick={() => setSlim(false)}
        />
      </aside>
    );
  return (
    <aside className="rview__panel" aria-label="Sửa tài nguyên" ref={root}>
      {input}
      <div className="setp__images" role="group" aria-label="Chọn ảnh">
        {draft.images.map((_, i) => (
          <button
            key={i}
            type="button"
            className="ui-btn ui-btn--line img-choice"
            aria-pressed={sel.image === i}
            aria-label={`Ảnh ${i + 1}${unfinished(i) ? ', chưa đủ' : ''}`}
            data-testid="image-tab"
            onClick={() => work.goImage(i)}
          >
            Ảnh {i + 1}
            {unfinished(i) ? ' !' : ''}
          </button>
        ))}
        <IconButton
          icon="plus"
          label={`Thêm ảnh (tối đa ${MAX_IMAGES})`}
          data-testid="image-add"
          disabled={work.locked || draft.images.length >= MAX_IMAGES}
          onClick={work.addImage}
        />
        <span className="aud-grow" />
        <IconButton
          icon="chevronRight"
          label="Thu gọn panel"
          aria-expanded
          data-testid="edit-panel"
          onClick={() => setSlim(true)}
        />
      </div>
      <fieldset className="edit-lock rview__body" disabled={work.locked} data-testid="edit-fields">
        <h3 className="acc-h3">Ảnh</h3>
        <p className="acc-row">
          {picture.file ? (
            <span className="setp__file" data-testid="image-name">
              {picture.file.name}
            </span>
          ) : (
            <span className="acc-muted">Chưa có ảnh</span>
          )}
          {(picture.file || draft.images.length > 1) && (
            <IconButton
              icon="close"
              label="Gỡ ảnh này"
              data-testid="image-remove"
              onClick={() => void work.removeImage()}
            />
          )}
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!work.idle}
            data-testid="image-upload"
            onClick={() => picker.current?.click()}
          >
            {work.service.busy === 'file' ? 'Đang tải…' : 'Tải ảnh lên'}
          </button>
        </p>
        <hr className="setp__line" />
        <h3 className="acc-h3">Tương tác</h3>
        {!picture.file ? (
          <p className="acc-muted">Tải ảnh lên để thêm Info, Audio, Quiz, Map.</p>
        ) : (
          <>
            <Tabs
              label="Tương tác"
              value={sel.tab}
              onChange={(v) => work.setTab(v as SetKind)}
              items={SET_KINDS.map((id) => ({ id, label: KIND_LABEL[id] }))}
            />
            {kinds}
          </>
        )}
      </fieldset>
    </aside>
  );
}

/** Nút thêm icon ở cuối danh sách. */
export function SetAdd({ work, kind }: { work: SetWork; kind: SetKind }) {
  return (
    <button
      type="button"
      className="ui-btn ui-btn--line setp__add img-choice"
      aria-pressed={work.sel.adding === kind}
      data-testid={`image-add-${kind}`}
      onClick={() => work.startAdd(kind)}
    >
      + {kind === 'quiz' ? 'Question' : KIND_LABEL[kind]}
    </button>
  );
}
