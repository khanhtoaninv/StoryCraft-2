// Việc đang làm ở màn sửa Hình ảnh (SPEC §11.8): chỗ đang chọn (ảnh, thẻ tương tác, icon, ô) và mọi lệnh sửa của
// khung và panel. Nội dung nằm trong bản đang sửa; dịch vụ ngoài chỉ gọi khi người dùng bấm.
import { useState, type Dispatch, type SetStateAction } from 'react';
import { newId } from '../core/ids';
import type { PinInfo } from '../core/imageKit';
import * as ops from '../core/imageOps';
import { imageOf, pinLabel, type ImageSet, type SetKind, type SetPin } from '../core/imageSet';
import type { LibApi } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { kindOfFile, uploadBlob } from './libUpload';
import { keepLocal } from './localFiles';
import { ask, useService } from './partsEdit';
import { guard } from './resourceActions';

export type SetBusy = 'file' | 'audio' | 'script' | 'quiz';

export interface SetSel {
  image: number;
  tab: SetKind;
  pin: string | null;
  /** Ô đang chọn trong thẻ và panel: `name`, `title`, `content`, `media`, `line:<n>`, `q`, `opt:<n>`. */
  field: string | null;
  /** Thẻ nổi của icon đang mở trên khung. */
  card: boolean;
  /** Đang chờ bấm lên ảnh để đặt icon loại này. */
  adding: SetKind | null;
  quick: boolean;
  /** Đang chỉnh khung ảnh chính / ảnh trong thẻ. */
  crop: boolean;
  pinCrop: boolean;
  /** Đang chọn vị trí: mã icon Map, hoặc `new`. */
  mapPick: string | null;
  /** Mục đang thả ở panel. */
  open: readonly string[];
  /** Đổi sau mỗi lần panel cần cuộn tới chỗ đang chọn. */
  moves: number;
}

const START: SetSel = {
  image: 0,
  tab: 'info',
  pin: null,
  field: null,
  card: false,
  adding: null,
  quick: false,
  crop: false,
  pinCrop: false,
  mapPick: null,
  open: [],
  moves: 0,
};

const CLEAR = {
  pin: null,
  field: null,
  card: false,
  adding: null,
  quick: false,
  crop: false,
  pinCrop: false,
  mapPick: null,
} as const;

export function useSetWork({
  lib,
  id,
  ready,
  draft,
  setDraft,
  locked,
}: {
  lib: LibApi;
  id: string;
  /** Dịch vụ AI dùng được (Admin đã nhập khóa). */
  ready: boolean;
  draft: ImageSet;
  setDraft: Dispatch<SetStateAction<ImageSet>>;
  locked: boolean;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<SetBusy>(user);
  const [raw, setSel] = useState<SetSel>(START);
  // Hoàn tác có thể lấy mất ảnh hay icon đang chọn.
  const image = Math.min(raw.image, draft.images.length - 1);
  const pin = ops.findPin(draft, raw.pin);
  const sel: SetSel = {
    ...raw,
    image,
    ...(raw.pin && !pin ? { pin: null, card: false, field: null, quick: false } : {}),
  };
  const picture = draft.images[image];
  const idle = service.busy === null && !locked;

  /** Loại media đang chọn mà tệp chưa tải, và giọng đọc đã chọn, theo icon (không ghi vào bài). */
  const [wanted, setWanted] = useState<Record<string, 'image' | 'video' | undefined>>({});
  const [voices, setVoices] = useState<Record<string, string | undefined>>({});
  const want = (pid: string, type: 'image' | 'video' | null) =>
    setWanted((m) => ({ ...m, [pid]: type ?? undefined }));
  const setVoice = (pid: string, voice: string) => setVoices((m) => ({ ...m, [pid]: voice }));

  const select = (patch: Partial<SetSel>) => setSel((s) => ({ ...s, ...patch }));
  const goImage = (i: number) => select({ ...CLEAR, image: i });
  const setTab = (tab: SetKind) => select({ ...CLEAR, tab });
  /** Chọn một icon (từ khung, quick menu, panel): mở đúng thẻ của nó. */
  const choose = (pid: string, { field = null as string | null, card = true } = {}) => {
    const p = ops.findPin(draft, pid);
    if (!p) return;
    setSel((s) => ({
      ...s,
      ...CLEAR,
      image: Math.max(0, imageOf(draft, pid)),
      tab: p.kind,
      pin: pid,
      field,
      card: card && p.kind !== 'map',
      quick: true,
      open: s.open.includes(pid) ? s.open : [...s.open, pid],
      moves: s.moves + 1,
    }));
  };
  /** Bấm một chỗ trên thẻ: panel tới ô đó. */
  const pickField = (field: string) =>
    setSel((s) => ({
      ...s,
      field,
      pinCrop: false,
      open: s.pin && !s.open.includes(s.pin) ? [...s.open, s.pin] : s.open,
      moves: s.moves + 1,
    }));
  /** Con trỏ vào một ô ở panel: khung mở đúng thẻ và tô đúng chỗ. */
  const focusField = (pid: string, field: string) =>
    setSel((s) =>
      s.pin === pid && s.field === field && s.card
        ? s
        : {
            ...s,
            image: Math.max(0, imageOf(draft, pid)),
            pin: pid,
            field,
            card: true,
            adding: null,
            quick: false,
            crop: false,
          },
    );
  const toggleOpen = (pid: string) => {
    if (sel.open.includes(pid))
      setSel((s) => ({
        ...s,
        open: s.open.filter((x) => x !== pid),
        ...(s.pin === pid ? { card: false, field: null } : {}),
      }));
    else choose(pid);
  };
  const closeCard = () => select({ card: false, field: null, pinCrop: false });

  const apply = (f: (d: ImageSet) => ImageSet) => setDraft(f);
  const patchPin = (pid: string, f: (p: SetPin) => SetPin) => apply((d) => ops.mapPinIn(d, pid, f));
  const patchInfo = (pid: string, patch: Partial<PinInfo>) =>
    patchPin(pid, (p) => {
      const next: SetPin = {
        ...p,
        info: { ...(p.info ?? { title: '', content: '' }), ...patch },
      };
      // Đổi hay gỡ media thì khung ảnh đã lưu về giữa.
      if ('media' in patch) delete next.crop;
      return next;
    });

  /** Xoá Content thì gỡ luôn âm đọc đi kèm: có âm thì hỏi trước. */
  const clearContent = async (pid: string) => {
    const info = ops.findPin(draft, pid)?.info;
    if (!info || locked) return;
    if (
      info.audio &&
      !(await ask('Xoá nội dung Content?', 'Âm đọc đi kèm cũng bị gỡ. Hoàn tác được.', 'Xoá'))
    )
      return;
    patchInfo(pid, { content: '', audio: null });
  };

  // ----- Icon -----
  const startAdd = (kind: SetKind) => {
    const why = ops.addBlock(draft, image, kind);
    if (why) return toast(why, 'error');
    select({ ...CLEAR, adding: sel.adding === kind ? null : kind });
  };
  const place = (x: number, y: number) => {
    const kind = sel.adding;
    if (!kind || locked) return;
    const made = ops.newPin(newId('p'), kind, x, y);
    apply((d) => ops.addPin(d, image, made, newId('q')));
    setSel((s) => ({
      ...s,
      ...CLEAR,
      tab: kind,
      pin: made.id,
      quick: true,
      open: [...s.open, made.id],
      moves: s.moves + 1,
    }));
  };
  const move = (pid: string, x: number, y: number) => {
    if (locked) return;
    apply((d) => ops.movePin(d, pid, x, y));
    const p = ops.findPin(draft, pid);
    if (p) select({ ...CLEAR, tab: p.kind, pin: pid });
  };
  const removePin = async (pid: string) => {
    const p = ops.findPin(draft, pid);
    if (!p || locked) return;
    const label = pinLabel(draft, p);
    const words = {
      info: [`Xóa ${label}?`, 'Icon và nội dung của nó bị xóa.', 'Xóa'],
      audio: [`Xóa ${label}?`, 'Icon, âm và script của nó bị xóa.', 'Xóa'],
      quiz: [`Xóa câu ${label}?`, 'Câu hỏi, đáp án và icon của nó bị xóa.', 'Xóa câu hỏi'],
      map: ['Bỏ bản đồ?', 'Icon Map và vị trí đã chọn bị bỏ.', 'Bỏ bản đồ'],
    }[p.kind];
    if (!(await ask(words[0], `${words[1]} Hoàn tác được.`, words[2]))) return;
    apply((d) => ops.removePin(d, pid));
    select({ ...CLEAR });
  };

  // ----- Ảnh -----
  const addImage = () => {
    apply(ops.addImage);
    goImage(draft.images.length);
  };
  const loadImage = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      const at = image;
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        // Tải xong: nút thôi báo "Đang tải…" trong lúc hộp hỏi còn mở.
        service.setBusy(null);
        let keep = true;
        if (picture.file && picture.pins.length) {
          const r = await confirmDialog({
            title: `Đổi Ảnh ${at + 1}: giữ các icon?`,
            body: 'Giữ thì icon đứng nguyên chỗ trên khung. Bỏ thì mất icon và câu hỏi của ảnh này. Hoàn tác được.',
            cancelLabel: 'Hủy',
            extraLabel: 'Bỏ icon',
            extraDanger: true,
            confirmLabel: 'Giữ icon',
          });
          if (!r.ok) return;
          keep = !r.extra;
        }
        keepLocal(file.hash, f);
        apply((d) => ops.setImageFile(d, at, file, keep));
        goImage(at);
      } finally {
        service.setBusy(null);
      }
    });
  const removeImage = async () => {
    const quiz = picture.pins.filter((p) => p.kind === 'quiz').length;
    const body = picture.pins.length
      ? `Mất theo ${picture.pins.length} icon, trong đó ${quiz} câu hỏi. Hoàn tác được.`
      : 'Hoàn tác được.';
    if (!(await ask(`Gỡ Ảnh ${image + 1}?`, body, 'Gỡ ảnh'))) return;
    apply((d) => ops.removeImage(d, image));
    goImage(Math.max(0, Math.min(image, draft.images.length - 2)));
  };

  return {
    lib,
    id,
    ready,
    draft,
    sel,
    pin,
    picture,
    locked,
    idle,
    service,
    select,
    goImage,
    setTab,
    choose,
    pickField,
    focusField,
    toggleOpen,
    closeCard,
    apply,
    patchPin,
    patchInfo,
    clearContent,
    wanted,
    want,
    voices,
    setVoice,
    startAdd,
    place,
    move,
    removePin,
    addImage,
    loadImage,
    removeImage,
  };
}

export type SetWork = ReturnType<typeof useSetWork>;
