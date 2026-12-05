// Thanh đầu màn đặt ô của PDF (SPEC §11.8 "Vận hành: thanh đầu và đường dẫn"; bước 10): Thoát, đường dẫn có ô tên
// sửa ngay, trạng thái lưu, Hoàn tác, Làm lại, menu "⋯" (Thông tin…, Đổi tệp…, Nhân bản), Xem thử, số phiên bản.
// Phần lưu nội dung (ô, vùng, media) vẫn ở `PdfEdit`; ở đây chỉ lưu tên và hiển thị trạng thái.
import { useEffect, useRef, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { MoreMenu } from './OpsKit';
import { openFolderNext, placeCrumbs, TAB_HASH, type Place } from './libPlace';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { guard } from './resourceActions';
import { ScreenHead } from './ScreenHead';

const tagList = (t: string) =>
  t
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

/** Trạng thái lưu nội dung của màn đặt ô. */
export type PdfSaveState = 'saved' | 'saving' | 'offline' | 'stale' | 'failed';

export const SAVE_TEXT: Record<PdfSaveState, string> = {
  saved: 'Đã tự lưu',
  saving: 'Đang lưu…',
  offline: 'Mất mạng · đã giữ trên máy',
  stale: 'Bản đã đổi nơi khác',
  failed: 'Chưa lưu',
};

export function PdfHead({
  lib,
  id,
  title,
  place,
  state,
  retry,
  canUndo,
  canRedo,
  undo,
  redo,
  teach,
  save,
  rev,
  dropLocal,
  reload,
}: {
  lib: LibApi;
  id: string;
  /** Tên đã lưu của mục. */
  title: string;
  place: Place;
  state: PdfSaveState;
  /** Nút "Thử lại" / "Xử lý…" (chỉ khi chưa lưu được). */
  retry: { label: string; busy: boolean; run: () => void } | null;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  teach: () => void;
  /** Lưu nốt phần đã sửa; false khi chưa lưu được. */
  save: () => Promise<boolean>;
  /** Số phiên bản nội dung mới nhất trên máy chủ (đợi lần gửi đang chạy xong). */
  rev: () => Promise<number>;
  /** Bỏ phần đang soạn ở đây (sắp đọc lại cả mục). */
  dropLocal: () => void;
  reload: () => void;
}) {
  const [name, setName] = useState(title);
  const [metaBusy, setMetaBusy] = useState(false);
  const savedName = useRef(title);
  const live = useRef(name);
  const picker = useRef<HTMLInputElement>(null);
  const push = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    live.current = name;
    push.current = async () => {
      const t = live.current.trim();
      if (!t || t === savedName.current) return;
      const before = savedName.current;
      savedName.current = t;
      setMetaBusy(true);
      try {
        await lib.patchItem(id, { title: t });
      } catch (e) {
        savedName.current = before;
        toast((e as Error).message, 'error');
      } finally {
        setMetaBusy(false);
      }
    };
  });
  useEffect(() => {
    const t = setTimeout(() => void push.current(), 800);
    return () => clearTimeout(t);
  }, [name]);
  useEffect(
    () => () => {
      void push.current();
    },
    [],
  );

  const empty = !name.trim();
  const status = empty
    ? 'Chưa lưu: tên đang trống'
    : metaBusy
      ? SAVE_TEXT.saving
      : SAVE_TEXT[state];

  const info = () =>
    void guard(async () => {
      const it = await lib.item(id);
      const d = await confirmDialog({
        title: 'Thông tin của phiếu',
        fields: [
          { label: 'Mô tả ngắn', value: it.description ?? '' },
          { label: 'Tag (cách nhau bằng dấu phẩy)', value: (it.tags ?? []).join(', ') },
        ],
        confirmLabel: 'Lưu',
      });
      if (!d.ok) return;
      const [description, tags] = d.values ?? [];
      await lib.setInfo(id, {
        grade: it.grade ?? '',
        topic: it.topic ?? '',
        minutes: it.minutes ?? null,
        description: description ?? '',
      });
      await lib.setTags(id, tagList(tags ?? ''));
      toast('Đã lưu thông tin.');
    });
  const replace = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'pdf') throw new Error('Chọn tệp PDF.');
      const ok = await confirmDialog({
        title: 'Đổi tệp PDF?',
        body: 'Phần tương tác đã soạn (ô đáp án, vùng nhìn, media) sẽ bị bỏ, vì trang của tệp mới khác.',
        confirmLabel: 'Đổi tệp',
        danger: true,
      });
      if (!ok.ok) return;
      const up = await uploadBlob(lib, f);
      const at = await rev();
      await lib.patchItem(id, { file: up, editRev: at });
      dropLocal();
      toast('Đã đổi tệp.');
      reload();
    });
  const copy = () =>
    void guard(async () => {
      if (!(await save())) return;
      const made = await lib.copyItem(id);
      toast('Đã nhân bản.');
      go(`#/thu-vien/${encodeURIComponent(made.id)}/phieu`);
    });

  return (
    <ScreenHead
      back={() => {
        openFolderNext(place.tab, place.folder);
        location.hash = TAB_HASH[place.tab];
      }}
      backTest="pdf-back"
      esc={false}
      crumbs={placeCrumbs(place)}
      leaf={
        <input
          className="shead__title"
          aria-label="Tên"
          maxLength={200}
          aria-invalid={empty}
          value={name}
          data-testid="pdf-title"
          onChange={(e) => setName(e.target.value)}
        />
      }
      version
    >
      <span className="shead__state" role="status" data-testid="pdf-dirty">
        {status}
      </span>
      {retry && (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-retry"
          disabled={retry.busy}
          onClick={retry.run}
        >
          {retry.label}
        </button>
      )}
      <IconButton
        icon="undo"
        label="Hoàn tác (Ctrl+Z)"
        data-testid="pdf-undo"
        disabled={!canUndo}
        onClick={undo}
      />
      <IconButton
        icon="redo"
        label="Làm lại (Ctrl+Y hoặc Ctrl+Shift+Z)"
        data-testid="pdf-redo"
        disabled={!canRedo}
        onClick={redo}
      />
      <MoreMenu label="Thêm" testId="pdf-more">
        <button type="button" className="ui-btn ui-btn--line" data-testid="pdf-info" onClick={info}>
          Thông tin…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-replace"
          onClick={() => picker.current?.click()}
        >
          Đổi tệp…
        </button>
        <button type="button" className="ui-btn ui-btn--line" data-testid="pdf-copy" onClick={copy}>
          Nhân bản
        </button>
      </MoreMenu>
      <input
        ref={picker}
        type="file"
        hidden
        accept={ACCEPT.pdf}
        data-testid="pdf-replace-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) replace(f);
        }}
      />
      <button
        type="button"
        className="ui-btn ui-btn--primary"
        data-testid="pdf-teach"
        onClick={teach}
      >
        Dạy thử
      </button>
    </ScreenHead>
  );
}
