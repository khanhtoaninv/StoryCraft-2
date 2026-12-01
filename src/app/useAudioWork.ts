// Trạng thái và lệnh của màn sửa Audio (SPEC §11.8): đang chọn gì, cách nhìn của khung, tải tệp, gọi dịch vụ, và
// mọi lệnh sửa. Khung và panel cùng gọi, nên hai bên luôn khớp nhau.
import { useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { QuestionType, SuggestLevel } from '../core/audioKit';
import type { LibApi, AudioView } from '../core/serverLib';
import { AUDIO_FRAME, type AudioState } from '../lecture/frame/audioFrame';
import type { AudioPick } from '../lecture/frame/edit/types';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import type { AudioDraft, DraftQuestion } from './audioDraft';
import * as ops from './audioOps';
import { kindOfFile, uploadBlob } from './libUpload';
import { ask, blankQuestion, confirmType, useService } from './partsEdit';
import { guard } from './resourceActions';

export type AudioTab = 'sound' | 'image' | 'quiz';
export const AUDIO_TABS: { id: AudioTab; label: string }[] = [
  { id: 'sound', label: 'Âm thanh' },
  { id: 'image', label: 'Ảnh' },
  { id: 'quiz', label: 'Quiz' },
];

/** Đang chọn gì. */
export interface AudioSel {
  tab: AudioTab;
  line: number;
  qi: number;
  /** Đáp án đang chọn; null = đang chọn câu hỏi. */
  opt: number | null;
  /** Đang chọn tệp âm. */
  file: boolean;
  /** Quick menu đang hiện (chỉ sau khi chọn trên khung). */
  quick: boolean;
  /** Đang chỉnh ảnh. */
  crop: boolean;
}

const START: AudioSel = {
  tab: 'sound',
  line: 0,
  qi: 0,
  opt: null,
  file: false,
  quick: false,
  crop: false,
};

/** Cách nhìn của màn sửa: chữ che hiện kèm dấu; rời màn sửa là mất. */
type EditView = AudioState & { has: string };

export function useAudioWork({
  lib,
  id,
  view,
  draft,
  setDraft,
  locked,
  imageInput,
  audioInput,
}: {
  imageInput: RefObject<HTMLInputElement | null>;
  audioInput: RefObject<HTMLInputElement | null>;
  lib: LibApi;
  id: string;
  view: AudioView;
  draft: AudioDraft;
  setDraft: Dispatch<SetStateAction<AudioDraft>>;
  locked: boolean;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const [paste, setPasteText] = useState<string | null>(null);
  const { busy, setBusy, call, cancel } = useService<'image' | 'script' | 'quiz' | 'file'>(user);
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const [picked, setPicked] = useState<AudioSel>(START);
  /** Đổi sau mỗi lần chọn: khung cuộn tới mục. */
  const [moves, setMoves] = useState(0);
  const [frame, setFrame] = useState<EditView>(() => ({
    ...AUDIO_FRAME.initial,
    mask: true,
    has: '',
  }));
  /** Sau lần vẽ kế tiếp, đưa con trỏ vào ô của mục vừa chọn trên khung. */
  const focusNext = useRef(false);

  const wantFocus = () => {
    focusNext.current = true;
  };

  const lines = draft.script?.lines ?? [];
  const quiz = draft.quiz;
  const ready = !!view.services?.ready;
  const idle = busy === null && !locked;
  const sel: AudioSel = {
    ...picked,
    line: Math.max(0, Math.min(picked.line, lines.length - 1)),
    qi: Math.max(0, Math.min(picked.qi, quiz.length - 1)),
    opt:
      picked.opt !== null && picked.opt < (quiz[picked.qi]?.options.length ?? 0)
        ? picked.opt
        : null,
  };
  const has = {
    image: !!draft.image,
    script: !!lines.length || paste !== null,
    quiz: !!quiz.length,
  };

  // Khung hiện theo dữ liệu đang có: phần nào vừa có hay vừa hết thì tự bố trí lại (SPEC §11.8 quy tắc 4).
  const sig = `${has.image}|${has.script}|${has.quiz}`;
  if (frame.has !== sig)
    setFrame({
      ...frame,
      has: sig,
      script: has.script,
      quiz: has.quiz,
      split: has.quiz && (has.image || has.script),
      page: 0,
    });

  /** Khung bật đúng phần, đúng trang của mục đang chọn. */
  const follow = (tab: AudioTab) => {
    setFrame((f) =>
      tab === 'quiz'
        ? { ...f, quiz: true, page: 1 }
        : { ...f, page: 0, script: tab === 'sound' && has.script ? true : f.script },
    );
    setMoves((m) => m + 1);
  };
  const select = (patch: Partial<AudioSel>) => {
    const next = { ...sel, ...patch };
    setPicked(next);
    follow(next.tab);
  };
  const setTab = (tab: AudioTab) =>
    select({ tab, line: 0, qi: 0, opt: null, file: false, quick: false, crop: false });
  /** Bấm một mục trên khung: panel mở đúng thẻ, đúng mục; quick menu hiện. Dòng script thì ô ở panel sáng. */
  const pick = (p: AudioPick) => {
    if (p.part !== 'line') wantFocus();
    const base = { quick: true, crop: false, file: p.part === 'file', opt: null };
    if (p.part === 'file') select({ ...base, tab: 'sound' });
    else if (p.part === 'image') select({ ...base, tab: 'image' });
    else if (p.part === 'line') select({ ...base, tab: 'sound', line: p.i });
    else select({ ...base, tab: 'quiz', qi: p.i, opt: p.part === 'opt' ? p.k : null });
  };

  const apply = (f: (d: AudioDraft) => AudioDraft) => setDraft(f);

  // ----- Tệp âm, ảnh -----
  const replaceAudio = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'audio') throw new Error('Chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
      if (
        (draft.image || draft.script || quiz.length) &&
        !(await ask(
          'Đổi tệp âm?',
          'Ảnh, script và quiz đi theo tệp cũ bị bỏ khỏi bản đang sửa. Có thể hoàn tác.',
          'Đổi tệp',
        ))
      )
        return;
      setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        setDraft({ file, image: null, imageUrl: null, script: null, qtype: 'one', quiz: [] });
        setPasteText(null);
      } finally {
        setBusy(null);
      }
    });
  const loadImage = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('image');
      try {
        const image = await uploadBlob(lib, f);
        const imageUrl = URL.createObjectURL(f);
        // Ảnh mới: tâm giữa, 100 %.
        setDraft((d) => ({ ...d, image, imageUrl }));
        select({ tab: 'image', crop: false });
      } finally {
        setBusy(null);
      }
    });
  const removeImage = async () => {
    if (!(await ask('Gỡ ảnh?', 'Bài nghe không còn ảnh đại diện. Có thể hoàn tác.', 'Gỡ ảnh')))
      return;
    setDraft((d) => ({ ...d, image: null, imageUrl: null }));
    select({ quick: false, crop: false });
  };

  // ----- Script -----
  const setPaste = (v: string | null) => {
    setPasteText(v);
    if (v !== null && paste === null) {
      select({ tab: 'sound', file: false, quick: false });
      setFrame((f) => ({ ...f, script: true, page: 0 }));
    }
  };
  const makeScript = async (mode: 'auto' | 'paste') => {
    if (
      draft.script &&
      !(await ask(
        'Tạo lại script?',
        'Script đang có được thay bằng bản mới. Có thể hoàn tác.',
        'Tạo lại',
      ))
    )
      return;
    call(
      'script',
      (signal) =>
        lib.audioScript(
          id,
          { mode, text: paste ?? undefined, file: draft.file ?? undefined },
          signal,
        ),
      (r) => {
        setDraft((d) => ({ ...d, script: r.script }));
        setPasteText(null);
        select({ tab: 'sound', line: 0, file: false, quick: false });
        toast('Đã tạo script. Xem lại các dòng.');
      },
    );
  };

  const removeScript = async () => {
    if (
      !(await ask(
        'Xoá script?',
        'Script bị xóa. Ảnh và câu hỏi giữ nguyên. Hoàn tác được.',
        'Xoá script',
      ))
    )
      return;
    setDraft(ops.dropScript);
    setPasteText(null);
    select({ line: 0, file: false, quick: false });
  };

  // ----- Quiz -----
  /** Không có `replace`: tạo lại cả quiz, câu cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async (replace?: DraftQuestion) => {
    const script = draft.script;
    if (!script) return;
    if (
      !replace &&
      quiz.length &&
      !(await ask(
        'Tạo lại toàn bộ quiz?',
        `Đang có ${quiz.length} câu hỏi (gồm cả câu soạn tay). Tất cả được thay khi câu mới về.`,
        'Tạo lại',
      ))
    )
      return;
    call(
      'quiz',
      (signal) =>
        lib.audioSuggest(
          id,
          {
            script,
            count: replace ? 1 : count,
            level,
            type: draft.qtype,
            avoid: quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: DraftQuestion[] = r.questions.map((q) => ({ ...q, draft: true }));
        // Đọc danh sách mới nhất: người dùng có thể đã sửa trong lúc chờ.
        setDraft((d) => ops.putQuestions(d, made, replace?.id));
        if (!replace) select({ tab: 'quiz', qi: 0, opt: null, quick: false });
        toast('Đã tạo câu hỏi. Xem lại trước khi thoát.');
      },
    );
  };
  const setType = async (type: QuestionType) => {
    if (!(await confirmType(quiz, type))) return;
    setDraft((d) => ops.setType(d, type));
  };
  const addQuestion = () => {
    const q = blankQuestion(draft.qtype);
    apply((d) => ops.addQuestion(d, q));
    wantFocus();
    select({ tab: 'quiz', qi: quiz.length, opt: null, file: false, quick: false });
  };
  const removeQuestion = async (i: number) => {
    const q = quiz[i];
    if (!q || !(await ask(`Xóa câu ${i + 1}?`, q.q || 'Câu chưa có nội dung.'))) return;
    apply((d) => ops.dropQuestion(d, q.id));
    select({ qi: Math.max(0, i - 1), opt: null, quick: false });
  };
  const addOption = (i: number) => {
    const q = quiz[i];
    if (!q) return;
    apply((d) => ops.addOption(d, q.id));
    wantFocus();
    select({ tab: 'quiz', qi: i, opt: q.options.length, quick: false });
  };
  const removeOption = async (i: number, k: number) => {
    const q = quiz[i];
    if (!q) return;
    const letter = 'ABCD'[k];
    if (!(await ask(`Xóa đáp án ${letter}?`, 'Các đáp án sau dồn lên. Có thể hoàn tác.'))) return;
    apply((d) => ops.dropOption(d, q.id, k));
    select({ opt: null, quick: false });
  };

  return {
    draft,
    apply,
    lines,
    quiz,
    sel,
    moves,
    select,
    setTab,
    pick,
    frame,
    setFrame: (s: AudioState) => setFrame((f) => ({ ...s, has: f.has })),
    has,
    wantFocus,
    /** Có yêu cầu đưa con trỏ vào mục vừa chọn thì trả true (một lần). */
    takeFocus: () => {
      const want = focusNext.current;
      focusNext.current = false;
      return want;
    },
    locked,
    ready,
    idle,
    noKey: !!view.services && !ready,
    fileName: draft.file?.name ?? view.audio.name,
    busy,
    cancel,
    paste,
    setPaste,
    count,
    setCount,
    level,
    setLevel,
    openImageDialog: () => imageInput.current?.click(),
    openAudioDialog: () => audioInput.current?.click(),
    replaceAudio,
    loadImage,
    removeImage,
    makeScript,
    removeScript,
    suggest,
    setType,
    addQuestion,
    removeQuestion,
    addOption,
    removeOption,
  };
}

export type AudioWork = ReturnType<typeof useAudioWork>;
