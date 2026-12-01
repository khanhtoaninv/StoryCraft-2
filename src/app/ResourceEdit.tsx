// Màn sửa một tài nguyên (SPEC §11.6, §11.7). Audio: tên, tệp âm, ảnh, script, quiz; Video: tên, tệp, ảnh bìa,
// script, quiz; Reading: tên và bốn bước soạn; Map tour: điểm tham quan trên bản đồ. PDF, ảnh, HTML, link:
// tên, mô tả, tag, địa chỉ link, "Đổi tệp". Storyline: tên, mô tả, tag. Một nút "Lưu"; chưa bấm thì chưa đổi gì;
// rời màn khi còn thay đổi thì hỏi. Bài app sửa trong trình soạn.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { questionError } from '../core/audioKit';
import {
  KIND_NAME,
  type AudioView,
  type ImageView,
  type ItemInfo,
  type LibApi,
  type MapTourView,
  type ReadingView,
  type VideoView,
} from '../core/serverLib';
import { readingData, readingDraft, type ReadingDraft } from './readingDraft';
import { MATERIAL_TOTAL, materialsLength } from '../core/readingKit';
import { ReadingEditor } from './ReadingEditor';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go, printHash } from './accountRoutes';
import { AudioEditor, audioDraft, draftData, type AudioDraft } from './AudioEditor';
import { ImageEditor } from './ImageEditor';
import { ImagePreview } from './ImagePreview';
import { imageData, imageDraft, imageProblem, type ImageDraft } from './imageDraft';
import { libApi } from './ctx';
import { MapTourEditor } from './MapTourEditor';
import { MapTourPreview } from './MapTourPreview';
import { tourData, tourDraft, tourProblem, type TourDraft } from './tourDraft';
import { askReshare, editEntry, isDraft, markReshare } from './editEntry';
import { rebase, record, redo, undo, type History } from './editHistory';
import { NeedSchool, teach } from './KhoBai';
import { useLeaveGuard } from './leaveGuard';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Card } from './OpsKit';
import { editCourse, guard, resourceHash } from './resourceActions';
import { MediaFrame, ReviewPreview } from './ReviewPreview';
import { VideoEditor, videoData, videoDraft, type VideoDraft } from './VideoEditor';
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

/** Giờ của một lần đổi (để gộp bước). */
const stamp = () => Date.now();

/** Bản nháp của cả màn sửa: một bước Hoàn tác lấy lại cả ba phần. */
interface Snap {
  form: ReturnType<typeof formOf>;
  audio: AudioDraft | null;
  video: VideoDraft | null;
  reading: ReadingDraft | null;
  image: ImageDraft | null;
  tour: TourDraft | null;
}

interface Loaded {
  item: ItemInfo;
  /** Phần tương tác (mục Audio). */
  audio: AudioView | null;
  /** Phần tương tác (mục Video). */
  video: VideoView | null;
  /** Phần tương tác (mục Reading). */
  reading: ReadingView | null;
  /** Phần tương tác (mục Hình ảnh). */
  image: ImageView | null;
  /** Phần tương tác (mục Map tour). */
  tour: MapTourView | null;
  /** Đổi sau mỗi lần đọc lại: màn dựng lại bản nháp. */
  seq: number;
}

export function ResourceEdit({ id }: { id: string }) {
  const lib = libApi();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const [history, setHistory] = useState<History<Snap> | null>(null);
  /** Đường tệp âm / video đang lưu. */
  const media = useRef<string | null>(null);
  const load = useCallback(async () => {
    if (!lib) return null;
    try {
      const item = await lib.item(id);
      const audio = item.kind === 'audio' ? await lib.audio(id) : null;
      const video = item.kind === 'video' ? await lib.video(id) : null;
      const reading = item.kind === 'reading' ? await lib.reading(id) : null;
      const image = item.kind === 'image' ? await lib.image(id) : null;
      const tour = item.kind === 'maptour' ? await lib.mapTour(id) : null;
      const url = audio?.audio.url ?? video?.video.url ?? image?.image.url ?? null;
      // Đã lưu tệp khác thì bước cũ (đi theo tệp trước) không lấy lại được.
      const keep = url === media.current;
      media.current = url;
      const saved: Snap = {
        form: formOf(item),
        audio: audio ? audioDraft(audio) : null,
        video: video ? videoDraft(video) : null,
        reading: reading ? readingDraft(reading) : null,
        image: image ? imageDraft(image) : null,
        tour: tour ? tourDraft(tour.data) : null,
      };
      setHistory((h) => rebase(h, saved, keep));
      setData({ item, audio, video, reading, image, tour, seq: ++seq.current });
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
  const { item, audio, video, reading, image, tour } = data;
  /** Mục có phần tương tác (Audio, Video, Reading, Hình ảnh, Map tour). */
  const media = audio ?? video ?? reading ?? image ?? tour;
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const {
    form,
    audio: draft,
    video: vdraft,
    reading: rdraft,
    image: idraft,
    tour: tdraft,
  } = history.present;
  const [preview, setPreview] = useState(false);
  /** Mọi thay đổi trên màn đi qua đây để Hoàn tác lấy lại được. */
  const change = (f: (s: Snap) => Snap) => {
    const at = stamp();
    setHistory((h) => record(h, f(h.present), at));
  };
  const setForm = (next: Snap['form']) => change((s) => ({ ...s, form: next }));
  const setDraft: Dispatch<SetStateAction<AudioDraft>> = (v) =>
    change((s) => {
      if (!s.audio) return s;
      const next = typeof v === 'function' ? v(s.audio) : v;
      return next === s.audio ? s : { ...s, audio: next };
    });
  const setVdraft: Dispatch<SetStateAction<VideoDraft>> = (v) =>
    change((s) => {
      if (!s.video) return s;
      const next = typeof v === 'function' ? v(s.video) : v;
      return next === s.video ? s : { ...s, video: next };
    });
  const setRdraft: Dispatch<SetStateAction<ReadingDraft>> = (v) =>
    change((s) => {
      if (!s.reading) return s;
      const next = typeof v === 'function' ? v(s.reading) : v;
      return next === s.reading ? s : { ...s, reading: next };
    });
  const setIdraft = (f: (d: ImageDraft) => ImageDraft) =>
    change((s) => {
      if (!s.image) return s;
      const next = f(s.image);
      return next === s.image ? s : { ...s, image: next };
    });
  const setTdraft = (f: (d: TourDraft) => TourDraft) =>
    change((s) => {
      if (!s.tour) return s;
      const next = f(s.tour);
      return next === s.tour ? s : { ...s, tour: next };
    });
  /** Tệp mới của mục không phải Audio (đã tải lên, chưa gắn). */
  const [file, setFile] = useState<Awaited<ReturnType<typeof uploadBlob>> | null>(null);
  const [busy, setBusy] = useState<'file' | 'save' | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const start = formOf(item);
  const changed = (k: keyof typeof start) => form[k].trim() !== start[k].trim();
  const partsChanged =
    (!!audio &&
      !!draft &&
      (!!draft.file ||
        JSON.stringify(draftData(draft)) !== JSON.stringify(draftData(audioDraft(audio))) ||
        draft.quiz.some((q) => q.draft))) ||
    (!!video &&
      !!vdraft &&
      (!!vdraft.file ||
        JSON.stringify(videoData(vdraft)) !== JSON.stringify(videoData(videoDraft(video))) ||
        vdraft.quiz.some((q) => q.draft))) ||
    (!!image &&
      !!idraft &&
      (!!idraft.file ||
        JSON.stringify(imageData(idraft)) !== JSON.stringify(imageData(imageDraft(image))) ||
        idraft.quiz.some((q) => q.draft))) ||
    (!!tour &&
      !!tdraft &&
      (JSON.stringify(tourData(tdraft)) !== JSON.stringify(tourData(tourDraft(tour.data))) ||
        tdraft.quiz.some((q) => q.draft))) ||
    (!!reading &&
      !!rdraft &&
      (JSON.stringify(readingData(rdraft)) !== JSON.stringify(readingData(readingDraft(reading))) ||
        rdraft.quiz.some((q) => q.draft)));
  /** PDF tự lưu: không có nút Lưu, không có trạng thái "chưa lưu". */
  const auto = item.kind === 'pdf';
  const dirty =
    !auto &&
    ((Object.keys(start) as (keyof typeof start)[]).some(changed) || !!file || partsChanged);
  useLeaveGuard(dirty);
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
  /** Màn sửa Audio, Video, Reading có Hoàn tác. */
  const undoable = !!media;
  const step = (back: boolean) => {
    // Ô cụm phụ đề đang gõ giữ chữ riêng: rời ô trước để hiện đúng bản lấy lại.
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.dataset.chunk !== undefined) el.blur();
    setHistory(back ? undo : redo);
  };
  const keys = undoable && !saving;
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
  // Audio, Video: máy chủ cho biết có sửa được không; loại khác theo trạng thái mục.
  const open = media ? media.canEdit : item.system || isDraft(item);
  const badQuiz = (draft ?? vdraft ?? rdraft)?.quiz.some((q) => questionError(q)) ?? false;
  // Tư liệu của Reading quá giới hạn thì chưa lưu được.
  const tooLong = !!rdraft && materialsLength(rdraft.materials) > MATERIAL_TOTAL;
  /** Lý do ảnh tương tác chưa lưu được. */
  const imageError = idraft ? imageProblem(idraft) : null;
  /** Lý do Map tour chưa lưu được. */
  const tourError = tdraft ? tourProblem(tdraft) : null;
  const valid =
    !!form.title.trim() &&
    !tourError &&
    (item.kind !== 'link' || !!form.url.trim()) &&
    !badQuiz &&
    !tooLong &&
    !imageError;
  const kind = item.kind;

  if (kind === 'course' || !keeper || waiting || !open)
    return (
      <Shell title={`Sửa: ${item.title}`}>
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
        const parts = draft ?? vdraft;
        if (parts) {
          // Một lần lưu: tên, tệp, ảnh, script, quiz.
          if (parts.file) patch.file = parts.file;
          if (partsChanged) patch.interactive = draft ? draftData(draft) : videoData(vdraft!);
        } else if (idraft) {
          if (idraft.file) patch.file = idraft.file;
          if (partsChanged) patch.interactive = imageData(idraft);
        } else if (tdraft) {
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
      if (kind === 'pdf') {
        const ok = await confirmDialog({
          title: 'Đổi tệp PDF?',
          body: 'Phần tương tác đã soạn (ô đáp án, vùng nhìn, media) sẽ bị bỏ khi lưu, vì trang của tệp mới khác.',
          confirmLabel: 'Đổi tệp',
          danger: true,
        });
        if (!ok.ok) return;
      }
      setBusy('file');
      try {
        const up = await uploadBlob(lib, f);
        if (kind === 'pdf') {
          // Tự lưu: đổi tệp có hiệu lực ngay, màn dựng lại theo tệp mới.
          await lib.patchItem(item.id, { file: up, editRev: item.editRev });
          toast('Đã đổi tệp.');
          await reload();
        } else setFile(up);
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
      disabled={tdraft ? !tdraft.stops.length : !idraft && dirty}
      title={!idraft && !tdraft && dirty ? 'Lưu trước để xem' : undefined}
      data-testid="edit-teach"
      onClick={() => (idraft || tdraft ? setPreview(true) : teach(item))}
    >
      Xem khi dạy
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

  // Reading soạn toàn màn hình (SPEC §11.7): không thanh bên, thẻ "Thông tin" và hàng nút chân màn.
  if (rdraft && reading)
    return (
      <div className="rd-screen" data-testid="resource-edit">
        <ReadingEditor
          lib={lib}
          id={item.id}
          view={reading}
          draft={rdraft}
          setDraft={setRdraft}
          locked={saving}
          seal={() => setHistory((h) => (h.last ? { ...h, last: null } : h))}
          back={
            <button
              type="button"
              className="ui-btn ui-btn--line rd-head__back"
              aria-label="Về Thư viện"
              title="Về Thư viện"
              data-testid="edit-back"
              onClick={() => go('#/kho/cua-toi')}
            >
              ←
            </button>
          }
          title={
            <input
              className="rd-head__title"
              aria-label="Tên"
              maxLength={200}
              disabled={saving}
              value={form.title}
              data-testid="edit-title"
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          }
          actions={
            <>
              {badQuiz && <span className="aud-error">Có câu hỏi chưa đủ nội dung.</span>}
              {teachButton}
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={dirty}
                title={dirty ? 'Lưu trước để in' : undefined}
                data-testid="edit-print"
                onClick={() => go(printHash(item.id))}
              >
                In / PDF
              </button>
              {dirty && <span className="acc-muted">Chưa lưu</span>}
              {historyButtons(false)}
              {saveButton('ui-btn ui-btn--soft')}
            </>
          }
        />
      </div>
    );

  // Map tour soạn toàn màn hình theo bản phác: hàng nút nằm ở chân khối bản đồ.
  if (tdraft && tour)
    return (
      <div className="mte-screen" data-testid="resource-edit">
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
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => go(resourceHash(item.id))}
                >
                  Đóng
                </button>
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
          <MapTourPreview
            id={item.id}
            title={form.title}
            draft={tdraft}
            onExit={() => setPreview(false)}
          />
        )}
      </div>
    );

  // Ảnh tương tác soạn toàn màn hình theo bản phác: không thanh bên, thẻ "Thông tin"; "Đóng" ở đầu hàng chân.
  if (idraft && image)
    return (
      <div className="img-screen" data-testid="resource-edit">
        <fieldset className="edit-lock" disabled={busy === 'save'} data-testid="edit-fields">
          <ImageEditor
            lib={lib}
            id={item.id}
            view={image}
            draft={idraft}
            setDraft={setIdraft}
            locked={saving}
            title={field('title', 'Tên bài', 200)}
          />
        </fieldset>
        <div className="edit-foot">
          <button
            type="button"
            className="ui-btn ui-btn--line img-screen__close"
            onClick={() => go(resourceHash(item.id))}
          >
            Đóng
          </button>
          {(imageError || badQuiz) && (
            <p className="aud-error" data-testid="edit-problem">
              {imageError ?? 'Có câu hỏi chưa đủ nội dung.'}
            </p>
          )}
          {historyButtons(false)}
          {teachButton}
          {saveButton('ui-btn ui-btn--primary')}
        </div>
        {preview && (
          <ImagePreview
            id={item.id}
            title={form.title}
            draft={idraft}
            onExit={() => setPreview(false)}
          />
        )}
      </div>
    );

  return (
    <Shell title={`Sửa: ${item.title}`}>
      <p className="ops-crumbs">
        <a href="#/kho/cua-toi">Thư viện</a>
        <span aria-hidden="true">›</span>
        <a href={resourceHash(item.id)}>{KIND_NAME[kind]}</a>
        <span aria-hidden="true">›</span>
        <span>Sửa</span>
      </p>
      <div
        className={video || image ? 'res-main edit-page edit-page--wide' : 'res-main edit-page'}
        data-testid="resource-edit"
      >
        <fieldset className="edit-lock" disabled={busy === 'save'} data-testid="edit-fields">
          {!idraft && (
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
          )}
          {draft && audio ? (
            <AudioEditor lib={lib} id={item.id} view={audio} draft={draft} setDraft={setDraft} />
          ) : vdraft && video ? (
            <VideoEditor lib={lib} id={item.id} view={video} draft={vdraft} setDraft={setVdraft} />
          ) : (
            kind !== 'link' &&
            kind !== 'storyline' && (
              <>
                {kind === 'pdf' && (
                  <Card title="Phiếu tương tác" testId="edit-pdf-card">
                    <p className="acc-muted">
                      Xem phiếu đúng như khi dạy. Sửa file để đặt ô đáp án, vùng nhìn, audio, video
                      trên từng trang.
                    </p>
                    <MediaFrame
                      kind="pdf"
                      title={item.title}
                      frame={`${location.pathname}#/pf/${encodeURIComponent(item.id)}`}
                    />
                    <p className="acc-row">
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="edit-pdf-preview"
                        onClick={() => teach(item)}
                      >
                        Xem trước toàn màn hình
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn--primary"
                        data-testid="edit-pdf-open"
                        onClick={() => go(`#/thu-vien/${encodeURIComponent(item.id)}/phieu`)}
                      >
                        Sửa file
                      </button>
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
                )}
                {kind !== 'pdf' && (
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
                )}
              </>
            )
          )}
        </fieldset>
        {kind === 'storyline' && (
          <p className="acc-muted">
            Đổi gói Storyline: mục Hệ thống dùng "Tải gói mới thay thế…" ở Thư viện; mục khác tải
            lại thành mục mới.
          </p>
        )}
        <div className="edit-foot">
          {(imageError || badQuiz) && (
            <p className="aud-error" data-testid="edit-problem">
              {imageError ?? 'Có câu hỏi chưa đủ nội dung.'}
            </p>
          )}
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => go(resourceHash(item.id))}
          >
            Đóng
          </button>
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
