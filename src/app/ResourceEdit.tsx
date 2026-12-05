// Màn sửa một tài nguyên (SPEC §11.6, §11.7). Audio, Video đã lưu theo bản đang sửa (§11.8, `AudioEdit`,
// `VideoEdit`). Loại còn lại: Reading: tên và bốn bước soạn; Map tour: điểm tham quan trên bản đồ.
// PDF, ảnh, HTML, link: tên, mô tả, tag, địa chỉ link, "Đổi tệp". Storyline: tên, mô tả, tag. Một nút "Lưu"; chưa
// bấm thì chưa đổi gì; rời màn khi còn thay đổi thì hỏi. Bài app sửa trong trình soạn.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { questionError } from '../core/audioKit';
import {
  KIND_NAME,
  type ItemInfo,
  type LibApi,
  type MapTourView,
  type ReadingView,
} from '../core/serverLib';
import { readingData, readingDraft, type ReadingDraft } from './readingDraft';
import { hasBody, MATERIAL_TOTAL, materialsLength } from '../core/readingKit';
import { ReadingEditor, type ReadingScreen } from './ReadingEditor';
import { ReadingPreview } from './ReadingPreview';
import type { Preview as SourcePreview } from './ReadingSourceStep';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { AudioEdit } from './AudioEdit';
import { ImageEdit } from './ImageEdit';
import { libApi } from './ctx';
import { MapTourEditor } from './MapTourEditor';
import { MapTourPreview } from './MapTourPreview';
import { tourData, tourDraft, tourProblem, type TourDraft } from './tourDraft';
import { askReshare, editEntry, isDraft, markReshare, pdfHash, wantsSource } from './editEntry';
import { rebase, record, redo, undo, type History } from './editHistory';
import { NeedSchool, trialPage } from './KhoBai';
import { TeachShell } from './TeachShell';
import { useLeaveGate, useLeaveGuard } from './leaveGuard';
import { useReadingSave } from './useReadingSave';
import { openFolderNext, placeCrumbs, TAB_HASH } from './libPlace';
import { ScreenHead } from './ScreenHead';
import { useLibPlace } from './useLibPlace';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Card } from './OpsKit';
import { editCourse, guard, resourceHash } from './resourceActions';
import { ReviewPreview } from './ReviewPreview';
import { VideoEdit } from './VideoEdit';
import { WebEdit } from './WebEdit';
import './ops.css';

const tagList = (t: string) =>
  t
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

const formOf = (it: ItemInfo) => ({
  title: it.title,
  description: it.description ?? '',
  tags: (it.tags ?? []).join(', '),
  url: it.url ?? '',
});

/** Màn và bản soạn nguồn đang chờ của từng bài đọc: giữ qua lần dựng lại màn. */
const keptScreen = new Map<string, ReadingScreen>();
const keptSource = new Map<string, SourcePreview | null>();
const SCREEN_NAME: Record<ReadingScreen, string> = {
  read: '1. Bài đọc',
  pres: '2. Trình bày',
  print: '3. In / PDF',
};

/** Giờ của một lần đổi (để gộp bước). */
const stamp = () => Date.now();

/** Bản nháp của cả màn sửa: một bước Hoàn tác lấy lại cả ba phần. */
interface Snap {
  form: ReturnType<typeof formOf>;
  reading: ReadingDraft | null;
  tour: TourDraft | null;
}

interface Loaded {
  item: ItemInfo;
  /** Phần tương tác (mục Reading). */
  reading: ReadingView | null;
  /** Phần tương tác (mục Map tour). */
  tour: MapTourView | null;
  /** Đổi sau mỗi lần đọc lại: màn dựng lại bản nháp. */
  seq: number;
}

export function ResourceEdit({ id }: { id: string }) {
  const lib = libApi();
  /** Loại của mục (null: không đọc được, màn chung báo lỗi). */
  const [got, setGot] = useState<{ id: string; kind: string | null } | null>(null);
  useEffect(() => {
    if (!lib) return;
    let off = false;
    void lib.item(id).then(
      (it) => !off && setGot({ id, kind: it.kind }),
      () => !off && setGot({ id, kind: null }),
    );
    return () => {
      off = true;
    };
  }, [lib, id]);
  if (!lib) return <NeedSchool title="Sửa tài nguyên" />;
  if (got?.id !== id)
    return (
      <Shell title="Sửa tài nguyên">
        <p className="acc-muted">Đang tải…</p>
      </Shell>
    );
  if (got.kind === 'audio') return <AudioEdit key={id} lib={lib} id={id} />;
  if (got.kind === 'video') return <VideoEdit key={id} lib={lib} id={id} />;
  if (got.kind === 'image') return <ImageEdit key={id} lib={lib} id={id} />;
  if (got.kind === 'link' || got.kind === 'storyline')
    return <WebEdit key={id} lib={lib} id={id} />;
  return <OtherEdit key={id} id={id} />;
}

/** Màn sửa của loại còn lưu bằng nút "Lưu". */
function OtherEdit({ id }: { id: string }) {
  const lib = libApi();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const [history, setHistory] = useState<History<Snap> | null>(null);
  /** Đường tệp ảnh đang lưu. */
  const media = useRef<string | null>(null);
  const load = useCallback(async () => {
    if (!lib) return null;
    try {
      const item = await lib.item(id);
      const reading = item.kind === 'reading' ? await lib.reading(id) : null;
      const tour = item.kind === 'maptour' ? await lib.mapTour(id) : null;
      const url = null;
      // Đã lưu tệp khác thì bước cũ (đi theo tệp trước) không lấy lại được.
      const keep = url === media.current;
      media.current = url;
      const saved: Snap = {
        form: formOf(item),
        reading: reading ? readingDraft(reading) : null,
        tour: tour ? tourDraft(tour.data) : null,
      };
      setHistory((h) => rebase(h, saved, keep));
      setData({ item, reading, tour, seq: ++seq.current });
      setError(null);
      return item;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [lib, id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (!lib) return <NeedSchool title="Sửa tài nguyên" />;
  if (error || !data || !history)
    return (
      <Shell title="Sửa tài nguyên">
        {error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
        <a href="#/kho">Về Thư viện</a>
      </Shell>
    );
  return (
    <Form
      key={data.seq}
      lib={lib}
      data={data}
      reload={load}
      history={history}
      setHistory={(f) => setHistory((h) => h && f(h))}
    />
  );
}

function Form({
  lib,
  data,
  reload,
  history,
  setHistory,
}: {
  lib: LibApi;
  data: Loaded;
  reload: () => Promise<ItemInfo | null>;
  history: History<Snap>;
  setHistory: (f: (h: History<Snap>) => History<Snap>) => void;
}) {
  const { item, reading, tour } = data;
  /** Mục có phần tương tác (Reading, Map tour). */
  const media = reading ?? tour;
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const place = useLibPlace(lib, me, item);
  const { form, reading: rdraft, tour: tdraft } = history.present;
  const [preview, setPreview] = useState(false);
  /** Bài đọc: màn đang mở (menu giữa thanh đầu), bản soạn nguồn chờ xác nhận, đường xem trước tệp mới tải. */
  const [screen, setScreen] = useState<ReadingScreen>(() =>
    reading && hasBody(reading.data.blocks) && !wantsSource(item.id)
      ? (keptScreen.get(item.id) ?? 'pres')
      : 'read',
  );
  const [source, setSource] = useState<SourcePreview | null>(() => keptSource.get(item.id) ?? null);
  const [urls] = useState(() => new Map<string, string>());
  useEffect(() => {
    keptScreen.set(item.id, screen);
    keptSource.set(item.id, source);
  }, [item.id, screen, source]);
  /** Bài đọc tự lưu: mốc đã lưu gần nhất (tên, phần tương tác, số phiên bản). */
  const [rbase, setRbase] = useState(() => ({
    title: item.title,
    data: reading ? JSON.stringify(readingData(readingDraft(reading))) : '',
    rev: reading?.editRev ?? 0,
  }));
  /** Mọi thay đổi trên màn đi qua đây để Hoàn tác lấy lại được. */
  const change = (f: (s: Snap) => Snap) => {
    const at = stamp();
    setHistory((h) => record(h, f(h.present), at));
  };
  const setForm = (next: Snap['form']) => change((s) => ({ ...s, form: next }));
  const setRdraft: Dispatch<SetStateAction<ReadingDraft>> = (v) =>
    change((s) => {
      if (!s.reading) return s;
      const next = typeof v === 'function' ? v(s.reading) : v;
      return next === s.reading ? s : { ...s, reading: next };
    });
  const setTdraft = (f: (d: TourDraft) => TourDraft) =>
    change((s) => {
      if (!s.tour) return s;
      const next = f(s.tour);
      return next === s.tour ? s : { ...s, tour: next };
    });
  /** Tệp mới của mục không có phần soạn riêng (đã tải lên, chưa gắn). */
  const [file, setFile] = useState<Awaited<ReturnType<typeof uploadBlob>> | null>(null);
  const [busy, setBusy] = useState<'file' | 'save' | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const start = reading ? { ...formOf(item), title: rbase.title } : formOf(item);
  const changed = (k: keyof typeof start) => form[k].trim() !== start[k].trim();
  const partsChanged =
    (!!tour &&
      !!tdraft &&
      (JSON.stringify(tourData(tdraft)) !== JSON.stringify(tourData(tourDraft(tour.data))) ||
        tdraft.quiz.some((q) => q.draft))) ||
    (!!reading && !!rdraft && JSON.stringify(readingData(rdraft)) !== rbase.data);
  /** PDF tự lưu: không có nút Lưu, không có trạng thái "chưa lưu". */
  const auto = item.kind === 'pdf';
  const dirty =
    !auto &&
    ((Object.keys(start) as (keyof typeof start)[]).some(changed) || !!file || partsChanged);
  /** Bài đọc tự lưu theo bản đang mở (màn sửa chung), có cửa rời màn riêng. */
  const isReading = !!reading && !!rdraft;
  useLeaveGuard(dirty, !isReading);
  const lastSaved = useRef(formOf(item));
  const liveForm = useRef(form);
  const [autoState, setAutoState] = useState<'' | 'saving' | 'saved'>('');
  const flush = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    liveForm.current = form;
    flush.current = async () => {
      const f = liveForm.current;
      const s = lastSaved.current;
      const diff = (k: keyof typeof s) => f[k].trim() !== s[k].trim();
      if (!f.title.trim() || !(diff('title') || diff('description') || diff('tags'))) return;
      lastSaved.current = f;
      setAutoState('saving');
      try {
        if (diff('title')) await lib.patchItem(item.id, { title: f.title.trim() });
        if (diff('description'))
          await lib.setInfo(item.id, {
            grade: item.grade ?? '',
            topic: item.topic ?? '',
            minutes: item.minutes ?? null,
            description: f.description,
          });
        if (diff('tags')) await lib.setTags(item.id, tagList(f.tags));
        setAutoState('saved');
      } catch (e) {
        lastSaved.current = s;
        setAutoState('');
        toast((e as Error).message, 'error');
      }
    };
  });
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => void flush.current(), 800);
    return () => clearTimeout(t);
  }, [auto, form]);
  useEffect(
    () => () => {
      if (auto) void flush.current();
    },
    [auto],
  );
  const saving = busy === 'save';
  /** Màn sửa Reading, Hình ảnh, Map tour có Hoàn tác. */
  const undoable = !!media;
  const step = (back: boolean) => {
    // Ô cụm phụ đề đang gõ giữ chữ riêng: rời ô trước để hiện đúng bản lấy lại.
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.dataset.chunk !== undefined) el.blur();
    setHistory(back ? undo : redo);
  };
  const keys = undoable && !saving && !preview;
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!keys) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      const back = k === 'z' && !e.shiftKey;
      if (!back && k !== 'y' && !(k === 'z' && e.shiftKey)) return;
      // Hộp thoại đang mở, hoặc ô nằm ngoài bản nháp (ô "Dán script"): để trình duyệt xử lý.
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      if (e.target instanceof Element && e.target.closest('.aud-paste, [data-own-undo]')) return;
      e.preventDefault();
      latest.current(back);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [keys]);

  const manager = !!me && (me.user.academic || me.user.sysAdmin);
  const keeper = item.system ? manager : item.ownerId === me?.user.id;
  const waiting = item.submit === 'wait';
  // Mục có phần tương tác: máy chủ cho biết có sửa được không; loại khác theo trạng thái mục.
  const open = media ? media.canEdit : item.system || isDraft(item);
  const badQuiz = rdraft?.quiz.some((q) => questionError(q)) ?? false;
  // Tư liệu của Reading quá giới hạn thì chưa lưu được.
  const tooLong = !!rdraft && materialsLength(rdraft.materials) > MATERIAL_TOTAL;
  /** Lý do Map tour chưa lưu được. */
  const tourError = tdraft ? tourProblem(tdraft) : null;
  const valid =
    !!form.title.trim() &&
    !tourError &&
    (item.kind !== 'link' || !!form.url.trim()) &&
    !badQuiz &&
    !tooLong;
  const kind = item.kind;
  /** PDF không có màn thông tin: vào thẳng màn đặt ô (tên, mô tả, tag, đổi tệp nằm ở thanh đầu). */
  const toPdf = kind === 'pdf' && keeper && !waiting && open;
  useEffect(() => {
    if (toPdf) go(pdfHash(item.id));
  }, [toPdf, item.id]);

  // ----- Bài đọc: tự lưu (không còn nút "Lưu"), cửa rời màn riêng -----
  const save2 = useReadingSave({
    lib,
    id: item.id,
    title: form.title,
    draft: rdraft ?? null,
    base: rbase,
    setBase: setRbase,
    blocked: badQuiz || tooLong,
    enabled: isReading,
  });
  const auto2 = save2.state;
  const flushRead = save2.flush;
  useEffect(() => {
    if (!isReading || !dirty) return;
    const on = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', on);
    return () => removeEventListener('beforeunload', on);
  }, [isReading, dirty]);
  const gate = useRef<(to: string) => void>(() => undefined);
  const release = useLeaveGate(isReading && dirty, (to) => gate.current(to), isReading);
  /** Một cửa rời màn: lưu nốt rồi đi; chưa lưu được thì hỏi. */
  const leaveRead = async (to: string) => {
    const out = () => {
      release();
      if (to === TAB_HASH[place.tab]) openFolderNext(place.tab, place.folder);
      location.hash = to;
    };
    if (!dirty) return out();
    const ok = valid && (await flushRead());
    if (ok) {
      // Bài bị từ chối đã sửa: hỏi chia sẻ lại như khi lưu (rồi vào trang Chi tiết).
      if (save2.hasSaved() && item.rejected != null && item.visibility !== 'public') {
        markReshare(item.id, form.title.trim() || item.title);
        if (await askReshare(lib, item.id)) {
          release();
          return go(resourceHash(item.id));
        }
      }
      return out();
    }
    const why = !form.title.trim()
      ? 'Tên đang trống.'
      : badQuiz
        ? 'Có câu hỏi chưa đủ nội dung.'
        : tooLong
          ? 'Tư liệu quá dài.'
          : 'Chưa gửi được lên máy chủ.';
    const r = await confirmDialog({
      title: 'Rời màn khi chưa lưu?',
      body: `${why} Phần sửa sau lần tự lưu cuối sẽ mất.`,
      confirmLabel: 'Rời màn',
      cancelLabel: 'Ở lại',
      danger: true,
    });
    if (r.ok) out();
  };
  useEffect(() => {
    gate.current = (to) => void guard(() => leaveRead(to));
  });

  /** Về Thư viện, đúng tab và thư mục của mục. */
  const goLib = () => {
    openFolderNext(place.tab, place.folder);
    go(TAB_HASH[place.tab]);
  };

  /** Thanh đầu chung: "Thoát" về Thư viện (đúng thư mục). Loại chưa chuyển không gắn Esc (giữ cách sửa cũ). */
  const head = (leaf: ReactNode, backTest?: string) => (
    <ScreenHead
      back={() => goLib()}
      backTest={backTest}
      esc={false}
      crumbs={placeCrumbs(place)}
      leaf={leaf}
      version
    />
  );

  if (toPdf) return null;
  if (kind === 'course' || !keeper || waiting || !open)
    return (
      <Shell title={`Sửa: ${item.title}`} bare head={head(item.title)}>
        <Card title="Chưa sửa được" testId="edit-locked">
          <p className="acc-muted">
            {kind === 'course'
              ? 'Bài app sửa trong trình soạn.'
              : !keeper
                ? 'Bạn không có quyền sửa mục này.'
                : waiting
                  ? 'Mục đang chờ duyệt: rút lại rồi mới sửa được.'
                  : 'Mục đang chia sẻ: khóa lại để sửa.'}
          </p>
          <p className="acc-row">
            {kind === 'course' && keeper && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => void guard(() => editCourse(item.id))}
              >
                Mở trình soạn
              </button>
            )}
            {kind !== 'course' && keeper && !waiting && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="edit-unlock"
                onClick={() =>
                  void guard(async () => {
                    if (await editEntry(lib, me, item.id)) await reload();
                  })
                }
              >
                Khóa lại để sửa
              </button>
            )}
            <a className="ui-btn ui-btn--line" href={resourceHash(item.id)}>
              Về trang Chi tiết
            </a>
          </p>
        </Card>
      </Shell>
    );

  const save = () =>
    void guard(async () => {
      setBusy('save');
      let next: ItemInfo | null;
      try {
        const patch: Parameters<LibApi['patchItem']>[1] = {};
        if (changed('title')) patch.title = form.title.trim();
        if (kind === 'link' && changed('url')) patch.url = form.url.trim();
        if (tdraft) {
          if (partsChanged) patch.interactive = tourData(tdraft);
        } else if (rdraft) {
          if (partsChanged) patch.interactive = readingData(rdraft);
        } else if (file) patch.file = file;
        // Đổi nội dung thì kèm số phiên bản đã đọc: bản đã đổi nơi khác sẽ không bị đè.
        if (patch.url !== undefined || patch.file || patch.interactive)
          patch.editRev = media?.editRev ?? item.editRev;
        if (Object.keys(patch).length) await lib.patchItem(item.id, patch);
        if (changed('description'))
          await lib.setInfo(item.id, {
            grade: item.grade ?? '',
            topic: item.topic ?? '',
            minutes: item.minutes ?? null,
            description: form.description,
          });
        if (changed('tags')) await lib.setTags(item.id, tagList(form.tags));
        toast('Đã lưu.');
        // Giữ khóa tới khi đọc lại xong (màn dựng lại bản nháp theo bản đã lưu).
        next = await reload();
      } finally {
        setBusy(null);
      }
      if (!next) return;
      // Mục bị từ chối: chỉ hỏi chia sẻ lại khi nội dung đã đổi.
      if (next.rejected != null && !next.rejectedSame && next.visibility !== 'public')
        markReshare(next.id, next.title);
      // Chia sẻ lại thì mục hết sửa được: về trang Chi tiết.
      if (await askReshare(lib, next.id)) go(resourceHash(next.id));
    });

  const replace = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== kind) throw new Error(`Chọn tệp ${KIND_NAME[kind]}.`);
      setBusy('file');
      try {
        setFile(await uploadBlob(lib, f));
      } finally {
        setBusy(null);
      }
    });

  const field = (key: keyof typeof start, label: string, max?: number) => (
    <label className="ops-field">
      <span className="ops-field__label">{label}</span>
      <input
        className="ui-input"
        maxLength={max}
        value={form[key]}
        data-testid={`edit-${key}`}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  );

  const teachButton = (
    <button
      type="button"
      className="ui-btn ui-btn--line"
      // Ảnh tương tác, Map tour xem được ngay bản đang sửa; loại khác phải lưu trước.
      disabled={tdraft ? !tdraft.stops.length : dirty}
      title={!tdraft && dirty ? 'Lưu trước để dạy thử' : undefined}
      data-testid="edit-teach"
      onClick={() => (tdraft ? setPreview(true) : trialPage(item.id))}
    >
      Dạy thử
    </button>
  );
  const historyButtons = (icons: boolean) =>
    (['undo', 'redo'] as const).map((k) => (
      <button
        key={k}
        type="button"
        className="ui-btn ui-btn--line"
        title={k === 'undo' ? 'Ctrl+Z' : 'Ctrl+Y'}
        data-testid={`edit-${k}`}
        disabled={saving || !(k === 'undo' ? history.past : history.future).length}
        onClick={() => step(k === 'undo')}
      >
        {icons && <Icon name={k} />}
        {k === 'undo' ? 'Hoàn tác' : 'Làm lại'}
      </button>
    ));
  const saveButton = (className: string) => (
    <button
      type="button"
      className={className}
      data-testid="edit-save"
      disabled={!dirty || !valid || busy !== null}
      onClick={save}
    >
      {busy === 'save' ? 'Đang lưu…' : 'Lưu'}
    </button>
  );

  // Reading soạn toàn màn hình (SPEC §11.7, §11.8): thanh đầu có ba menu giữa, tự lưu, Hoàn tác, Xem thử.
  if (rdraft && reading) {
    /** Bài đã có chữ và không đang chờ xác nhận bản soạn: mở được hai màn sau. */
    const usable = hasBody(rdraft.blocks) && !source;
    const open = (to: ReadingScreen) => {
      if (to !== 'read' && !usable) return;
      if (to === 'print') void guard(async () => (await flushRead()) && setScreen('print'));
      else setScreen(to);
    };
    const status = !form.title.trim()
      ? 'Chưa lưu: tên đang trống'
      : badQuiz
        ? 'Chưa lưu: có câu hỏi chưa đủ'
        : tooLong
          ? 'Chưa lưu: tư liệu quá dài'
          : auto2 === 'stale'
            ? 'Bản đã đổi nơi khác'
            : auto2 === 'error'
              ? 'Chưa lưu được'
              : auto2 === 'saving' || dirty
                ? 'Đang lưu…'
                : 'Đã tự lưu';
    return (
      <div className="rd-screen" data-testid="resource-edit">
        <ScreenHead
          back={() => void guard(() => leaveRead(TAB_HASH[place.tab]))}
          backTest="edit-back"
          esc={!preview}
          crumbs={placeCrumbs(place)}
          version
          center={(['read', 'pres', 'print'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-current={screen === k ? 'page' : undefined}
              disabled={k !== 'read' && !usable}
              title={k !== 'read' && !usable ? 'Cần có bài đọc đã dùng' : undefined}
              data-testid={`reading-screen-${k}`}
              onClick={() => open(k)}
            >
              {SCREEN_NAME[k]}
            </button>
          ))}
          leaf={
            <input
              className="shead__title"
              aria-label="Tên"
              maxLength={200}
              aria-invalid={!form.title.trim()}
              value={form.title}
              data-testid="edit-title"
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          }
        >
          <span className="shead__state" role="status" data-testid="edit-state">
            {status}
          </span>
          {auto2 === 'error' && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="edit-retry"
              onClick={() => void flushRead()}
            >
              Thử lại
            </button>
          )}
          {auto2 === 'stale' && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="edit-reload"
              onClick={() =>
                void guard(async () => {
                  const r = await confirmDialog({
                    title: 'Tải bản mới?',
                    body: 'Bài đã đổi ở nơi khác. Phần bạn vừa sửa sẽ mất.',
                    confirmLabel: 'Tải bản mới',
                    danger: true,
                  });
                  if (!r.ok) return;
                  release();
                  await reload();
                })
              }
            >
              Tải bản mới
            </button>
          )}
          {badQuiz && <span className="aud-error">Có câu hỏi chưa đủ nội dung.</span>}
          {(['undo', 'redo'] as const).map((k) => (
            <IconButton
              key={k}
              icon={k}
              label={k === 'undo' ? 'Hoàn tác (Ctrl+Z)' : 'Làm lại (Ctrl+Y)'}
              data-testid={`edit-${k}`}
              disabled={!(k === 'undo' ? history.past : history.future).length}
              onClick={() => step(k === 'undo')}
            />
          ))}
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="edit-teach"
            disabled={!usable}
            title={usable ? undefined : 'Cần có bài đọc đã dùng'}
            onClick={() => void guard(async () => (await flushRead()) && setPreview(true))}
          >
            Dạy thử
          </button>
        </ScreenHead>
        <ReadingEditor
          lib={lib}
          id={item.id}
          view={reading}
          title={form.title}
          draft={rdraft}
          setDraft={setRdraft}
          locked={false}
          listening={!preview}
          seal={() => setHistory((h) => (h.last ? { ...h, last: null } : h))}
          screen={screen}
          goPresent={() => setScreen('pres')}
          urls={urls}
          preview={source}
          setPreview={setSource}
        />
        {preview && (
          <TeachShell
            sid=""
            cid=""
            seid=""
            trial={{
              id: item.id,
              back: '',
              onClose: () => setPreview(false),
              draft: {
                title: form.title.trim() || item.title,
                headed: false,
                node: (
                  <ReadingPreview
                    id={item.id}
                    title={form.title.trim() || item.title}
                    draft={rdraft}
                    urls={urls}
                    crumbs={placeCrumbs(place)}
                    onExit={() => undefined}
                    bare
                  />
                ),
              },
            }}
          />
        )}
      </div>
    );
  }

  // Map tour soạn toàn màn hình theo bản phác: hàng nút nằm ở chân khối bản đồ.
  if (tdraft && tour)
    return (
      <div className="mte-screen" data-testid="resource-edit">
        {head(form.title)}
        <fieldset className="edit-lock" disabled={saving} data-testid="edit-fields">
          <MapTourEditor
            lib={lib}
            id={item.id}
            view={tour}
            draft={tdraft}
            setDraft={setTdraft}
            locked={saving}
            title={field('title', 'Tên bài', 200)}
            foot={
              <>
                {historyButtons(true)}
                <span className="aud-grow" />
                {tourError ? (
                  <span className="aud-error" data-testid="edit-problem">
                    {tourError}
                  </span>
                ) : (
                  <span className="acc-muted" data-testid="edit-state">
                    {dirty ? 'Có thay đổi chưa lưu' : 'Đã lưu'}
                  </span>
                )}
                {teachButton}
                {saveButton('ui-btn ui-btn--primary')}
              </>
            }
          />
        </fieldset>
        {preview && (
          <TeachShell
            sid=""
            cid=""
            seid=""
            trial={{
              id: item.id,
              back: '',
              onClose: () => setPreview(false),
              draft: {
                title: form.title,
                headed: false,
                node: (
                  <MapTourPreview
                    id={item.id}
                    title={form.title}
                    draft={tdraft}
                    onExit={() => undefined}
                  />
                ),
              },
            }}
          />
        )}
      </div>
    );

  return (
    <Shell title={`Sửa: ${item.title}`} bare head={head(form.title || item.title)}>
      <div className="res-main edit-page" data-testid="resource-edit">
        <fieldset className="edit-lock" disabled={busy === 'save'} data-testid="edit-fields">
          <Card title="Thông tin">
            <div className="res-edit">
              {field('title', 'Tên', 200)}
              {kind === 'link' && field('url', 'Địa chỉ link')}
              {!media && (
                <>
                  <label className="ops-field">
                    <span className="ops-field__label">Mô tả ngắn</span>
                    <textarea
                      className="ui-input ops-note-input"
                      maxLength={1000}
                      value={form.description}
                      data-testid="edit-description"
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </label>
                  {field('tags', 'Tag (cách nhau bằng dấu phẩy)')}
                </>
              )}
            </div>
          </Card>
          {kind !== 'link' && kind !== 'storyline' && (
            <>
              <Card title="Tệp" testId="edit-file-card">
                <ReviewPreview item={item} bare />
                <p className="acc-row">
                  {file && (
                    <span>
                      Tệp mới: <b data-testid="edit-file-name">{file.name}</b>
                    </span>
                  )}
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    disabled={busy !== null}
                    data-testid="edit-replace"
                    onClick={() => picker.current?.click()}
                  >
                    {busy === 'file' ? 'Đang tải…' : 'Đổi tệp…'}
                  </button>
                  <input
                    ref={picker}
                    type="file"
                    hidden
                    accept={ACCEPT[kind]}
                    data-testid="edit-replace-file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) replace(f);
                    }}
                  />
                </p>
              </Card>
            </>
          )}
        </fieldset>
        {kind === 'storyline' && (
          <p className="acc-muted">
            Đổi gói Storyline: mục Hệ thống dùng "Tải gói mới thay thế…" ở Thư viện; mục khác tải
            lại thành mục mới.
          </p>
        )}
        <div className="edit-foot">
          {badQuiz && (
            <p className="aud-error" data-testid="edit-problem">
              Có câu hỏi chưa đủ nội dung.
            </p>
          )}
          {media && teachButton}
          {undoable && historyButtons(true)}
          {auto ? (
            <span className="acc-muted" data-testid="edit-auto">
              {autoState === 'saving'
                ? 'Đang lưu…'
                : autoState === 'saved'
                  ? 'Đã tự lưu'
                  : 'Tự lưu'}
            </span>
          ) : (
            saveButton('ui-btn ui-btn--primary')
          )}
        </div>
      </div>
    </Shell>
  );
}
