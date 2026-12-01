// Việc đang làm ở màn sửa Hình ảnh (SPEC §11.8): chỗ đang chọn (ảnh, thẻ tương tác, icon, ô) và mọi lệnh sửa của
// khung và panel. Nội dung nằm trong bản đang sửa; dịch vụ ngoài chỉ gọi khi người dùng bấm.
import { useState, type Dispatch, type SetStateAction } from 'react';
import type { QuestionType, SuggestLevel } from '../core/audioKit';
import { newId } from '../core/ids';
import { IMAGE_MIME, PIN_VIDEO_MAX, type PinInfo, type PinMap } from '../core/imageKit';
import * as ops from '../core/imageOps';
import {
  emptySound,
  imageOf,
  pinLabel,
  setTexts,
  type ImageSet,
  type PinSound,
  type SetKind,
  type SetPin,
} from '../core/imageSet';
import type { LibApi } from '../core/serverLib';
import { speechFileName, TTS_DEFAULT_VOICE } from '../core/tts';
import type { ScriptLine } from '../core/types';
import { mergeLines, splitLine } from '../lecture/script';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { kindOfFile, uploadBlob } from './libUpload';
import { keepLocal } from './localFiles';
import { ask, confirmType, useService } from './partsEdit';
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
  // Thẻ Map mở thẳng bản đồ lớn trên ảnh.
  const setTab = (tab: SetKind) => {
    const map = picture.pins.find((p) => p.kind === 'map');
    select({
      ...CLEAR,
      tab,
      ...(tab === 'map' && picture.file ? { mapPick: map?.id ?? 'new', pin: map?.id ?? null } : {}),
    });
  };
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
      // Mở thẻ của icon Map là vào chọn vị trí.
      ...(card && p.kind === 'map' ? { mapPick: pid } : {}),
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

  // ----- Ảnh / video của icon Info -----
  const uploadMedia = (pid: string, f: File, type: 'image' | 'video') =>
    void guard(async () => {
      const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
      if (type === 'video') {
        if (!f.type.startsWith('video/') && !['mp4', 'webm', 'mov'].includes(ext))
          throw new Error('Chọn tệp video (MP4, WEBM, MOV).');
        if (f.size > PIN_VIDEO_MAX) throw new Error('Video tải lên tối đa 50 MB.');
      }
      const media = ops.findPin(draft, pid)?.info?.media;
      if (
        media &&
        (media.type !== 'youtube' || media.url.trim()) &&
        !(await ask('Thay ảnh / video đang có?', 'Hoàn tác được.', 'Thay'))
      )
        return;
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        if (type === 'image' && !IMAGE_MIME.includes(file.mime))
          throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
        keepLocal(file.hash, f);
        want(pid, null);
        patchInfo(pid, { media: { type, file } });
      } finally {
        service.setBusy(null);
      }
    });

  // ----- Icon Audio -----
  const soundOf = (d: ImageSet, pid: string) => ops.findPin(d, pid)?.sound ?? emptySound();
  const patchSound = (pid: string, f: (s: PinSound) => PinSound) =>
    patchPin(pid, (p) => ({ ...p, sound: f(p.sound ?? emptySound()) }));
  /** Chữ đang dán chờ canh giờ, theo icon (không ghi vào bài). null = ô dán đang đóng. */
  const [pasted, setPasted] = useState<Record<string, string | null>>({});
  const setPaste = (pid: string, v: string | null) => setPasted((m) => ({ ...m, [pid]: v }));
  const loadSound = (pid: string, f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'audio') throw new Error('Chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
      const old = soundOf(draft, pid);
      if (
        old.file &&
        !(await ask('Thay âm đang có?', 'Âm và script cũ được thay. Hoàn tác được.', 'Thay âm'))
      )
        return;
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        keepLocal(file.hash, f);
        patchSound(pid, (s) => ({ mode: 'upload', voice: s.voice, text: s.text, file, lines: [] }));
        setPaste(pid, null);
      } finally {
        service.setBusy(null);
      }
    });
  /** Sang "Gen Audio": âm đã tải và script của nó được gỡ. */
  const toGen = async (pid: string) => {
    const s = soundOf(draft, pid);
    if (s.mode !== 'gen') {
      if (
        s.file &&
        !(await ask(
          'Chuyển sang Gen Audio?',
          'Âm đã tải và script của nó được gỡ. Hoàn tác được.',
          'Chuyển',
        ))
      )
        return;
      patchSound(pid, (x) => ({ mode: 'gen', voice: x.voice, text: x.text, lines: [] }));
    }
    focusField(pid, 'text');
    setSel((x) => ({ ...x, moves: x.moves + 1 }));
  };
  const makeSound = async (pid: string) => {
    const s = soundOf(draft, pid);
    const text = s.text.trim();
    if (!text) return;
    if (s.file && !(await ask('Thay âm đang có?', 'Hoàn tác được.', 'Gen lại'))) return;
    const voice = voices[pid] ?? (s.voice || TTS_DEFAULT_VOICE);
    service.call(
      'audio',
      async (signal) => {
        const raw = await lib.itemSpeech(id, text, voice, signal);
        const f = new File([raw], speechFileName(text), { type: 'audio/mpeg' });
        const file = await uploadBlob(lib, f);
        keepLocal(file.hash, f);
        // Dòng tự canh theo âm vừa tạo; không canh được thì vẫn giữ âm.
        let lines: ScriptLine[] = [];
        try {
          lines = (await lib.audioScript(id, { mode: 'paste', text, file }, signal)).script.lines;
        } catch (e) {
          if (signal.aborted) throw e;
          toast(`Đã tạo âm, chưa canh được thời gian: ${(e as Error).message}`, 'error');
        }
        return { file, lines };
      },
      ({ file, lines }) =>
        patchSound(pid, (x) => ({ ...x, mode: 'gen', voice, file, spoken: x.text, lines })),
    );
  };
  const makeScript = async (pid: string, mode: 'auto' | 'paste') => {
    const s = soundOf(draft, pid);
    if (!s.file) return;
    if (s.lines.length && !(await ask('Thay script đang có?', 'Hoàn tác được.', 'Thay script')))
      return;
    const file = s.file;
    service.call(
      'script',
      (signal) => lib.audioScript(id, { mode, text: pasted[pid] ?? undefined, file }, signal),
      (r) => {
        patchSound(pid, (x) => ({ ...x, lines: r.script.lines }));
        setPaste(pid, null);
        toast('Đã tạo script. Xem lại các dòng.');
      },
    );
  };
  const dropScript = async (pid: string) => {
    if (await ask('Xoá script?', 'Âm giữ nguyên. Hoàn tác được.', 'Xoá script'))
      patchSound(pid, (s) => ({ ...s, lines: [] }));
  };
  const dropSound = async (pid: string) => {
    if (!(await ask('Gỡ âm?', 'Script của âm cũng mất. Hoàn tác được.', 'Gỡ'))) return;
    patchSound(pid, (s) => ({ mode: s.mode, voice: s.voice, text: s.text, lines: [] }));
    setPaste(pid, null);
  };
  const setLine = (pid: string, i: number, html: string) =>
    patchSound(pid, (s) => ({
      ...s,
      lines: s.lines.map((l, n) => (n === i ? { ...l, html } : l)),
    }));
  const splitAt = (pid: string, i: number, before: string, after: string) =>
    patchSound(pid, (s) => {
      const [a, b] = splitLine(s.lines[i], before, after, undefined);
      return { ...s, lines: [...s.lines.slice(0, i), a, b, ...s.lines.slice(i + 1)] };
    });
  const mergeUp = (pid: string, i: number) =>
    patchSound(pid, (s) => ({
      ...s,
      lines: [
        ...s.lines.slice(0, i - 1),
        mergeLines(s.lines[i - 1], s.lines[i]),
        ...s.lines.slice(i + 1),
      ],
    }));

  // ----- Quiz -----
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const qtype: QuestionType = draft.qtype ?? 'one';
  const setQtype = async (type: QuestionType) => {
    if (!(await confirmType(draft.quiz ?? [], type))) return;
    apply((d) => ops.setQtype(d, type));
  };
  /** "Gen Quiz": thay câu của ảnh đang chọn; câu cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async () => {
    const texts = setTexts(draft);
    if (!texts.length) return;
    const old = picture.pins.filter((p) => p.kind === 'quiz').length;
    if (
      old &&
      !(await ask(
        `Thay ${old} câu của Ảnh ${image + 1}?`,
        'Câu cũ chỉ bị thay khi câu mới đã về. Hoàn tác được.',
        'Thay câu hỏi',
      ))
    )
      return;
    const at = image;
    service.call(
      'quiz',
      (signal) =>
        lib.imageSuggest(
          id,
          {
            texts,
            count,
            level,
            type: qtype,
            avoid: (draft.quiz ?? []).map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        setDraft((d) =>
          d.images[at] ? ops.replaceQuestions(d, at, r.questions, () => newId('p')) : d,
        );
        toast('Đã tạo câu hỏi. Kéo icon tới đúng chỗ.');
      },
    );
  };

  // ----- Bản đồ -----
  const pickMap = (target: string | null) =>
    select({
      ...CLEAR,
      tab: 'map',
      mapPick: target,
      pin: target && target !== 'new' ? target : null,
    });
  /** "Dùng khung nhìn này": chưa có bản đồ thì đặt icon giữa ảnh. */
  const useMap = (map: PinMap) => {
    const target = sel.mapPick;
    if (!target || locked) return;
    let pid = target;
    if (target === 'new') {
      if (ops.addBlock(draft, image, 'map')) return;
      pid = newId('p');
      apply((d) => ops.addPin(d, image, { ...ops.newPin(pid, 'map', 50, 50), map }));
      toast('Đã đặt icon Map giữa ảnh. Kéo để dời.');
    } else patchPin(pid, (p) => ({ ...p, map }));
    select({ ...CLEAR, tab: 'map', pin: pid });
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
    uploadMedia,
    patchSound,
    pasted,
    setPaste,
    loadSound,
    toGen,
    makeSound,
    makeScript,
    dropScript,
    dropSound,
    setLine,
    splitAt,
    mergeUp,
    count,
    setCount,
    level,
    setLevel,
    qtype,
    setQtype,
    suggest,
    pickMap,
    useMap,
    addImage,
    loadImage,
    removeImage,
  };
}

export type SetWork = ReturnType<typeof useSetWork>;
