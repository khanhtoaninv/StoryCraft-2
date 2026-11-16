// Trình soạn nội dung kiểu blog ở Panel: mục "Note" của Icon Note (SPEC §3), Lesson plan và Take note
// của layer bài học (SPEC §6.12). Phần soạn dùng chung nằm ở src/lecture/DocEditor.tsx; tệp này là lớp
// vỏ của Panel (nút chèn ảnh / video / audio, hàng media) và chỗ lưu của từng loại. Nội dung thuộc
// course đi qua hàm chỉnh sửa trung tâm; Take note lưu ở kho riêng theo tài khoản, ngoài course.
import { Icon } from '../ui/Icon';
import type { CSSProperties, ReactNode } from 'react';
import { draftLayer } from '../core/store';
import type { Course, Layer, NoteData, Obj } from '../core/types';
import {
  insertAtCaret,
  parseDoc,
  serializeDoc,
  type DocBlock,
  type DocCaret,
  type MediaKind,
} from '../lecture/doc';
import { DocEditor } from '../lecture/DocEditor';
import { assetSrc } from '../lecture/ObjectView';
import { noteStatusText, useTakeNote } from '../lecture/TakeNote';
import { Row, Segmented, TextField } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { confirmDialog } from '../ui/overlay';
import { importAsset } from './commands';
import { notes, store, useEditor } from './ctx';
import { setConfig } from './interact';
import { assetName, attachAsset, FileButton } from './panelKit';
import { setLesson } from './taskOps';

const MEDIA_LABEL: Record<MediaKind, string> = { image: 'Ảnh', video: 'Video', audio: 'Audio' };
/** Tên khối trong câu hỏi xóa. */
const blockLabel = (b: DocBlock) =>
  b.t === 'fig' ? MEDIA_LABEL[b.kind] : b.t === 'table' ? 'Bảng' : 'Đường kẻ';

/** Lớp vỏ của trình soạn: ở Panel (token UI của app) hoặc trong khung bài học trên màn thao tác. */
export interface DocSkin {
  prefix: string;
  btnClass: string;
  selectClass: string;
  /** Lớp của nút chèn tệp. */
  fileClass: string;
  /** Hàng media gọn (ảnh nhỏ, tên tệp, nút) hay vẽ ảnh thật có tay cầm đổi cỡ. */
  compactFig: boolean;
  testId: string;
}
const PANEL_SKIN: DocSkin = {
  prefix: 'pn-note-doc',
  btnClass: 'ui-btn ui-btn--line pn-toggle',
  selectClass: 'ui-input',
  fileClass: 'ui-btn ui-btn--line',
  compactFig: true,
  testId: 'note-blocks',
};
/** Trong khung bài học: lớp `lt-noteed` lấy màu, cỡ từ token theme (biến đặt ở `style`). */
export const STAGE_SKIN: DocSkin = {
  prefix: 'lt-noteed',
  btnClass: '',
  selectClass: '',
  fileClass: 'lt-noteed__btn',
  compactFig: false,
  testId: 'stage-info-blocks',
};

/** Trình soạn của app. `addMedia` không có = nội dung không chèn ảnh / video / audio. */
export function AppDocEditor({
  course,
  body,
  fresh,
  onSave,
  onDraft,
  label,
  addMedia,
  skin = PANEL_SKIN,
  style,
  barEnd,
}: {
  course: Course;
  body: string;
  fresh: () => string;
  onSave: (body: string) => void;
  onDraft?: (body: string) => void;
  /** "Note", "Lesson plan", "Take note". */
  label: string;
  /** Tải tệp vào thư viện rồi chèn khối media tại con trỏ (một bước hoàn tác). */
  addMedia?: (f: File, kind: MediaKind, at: DocCaret | null) => void;
  skin?: DocSkin;
  style?: CSSProperties;
  barEnd?: ReactNode;
}) {
  return (
    <DocEditor
      course={course}
      body={body}
      fresh={fresh}
      onSave={onSave}
      onDraft={onDraft}
      prefix={skin.prefix}
      btnClass={skin.btnClass}
      selectClass={skin.selectClass}
      label={label}
      placeholder={`Viết nội dung ${label}…`}
      testId={skin.testId}
      style={style}
      barEnd={barEnd}
      confirmRemove={async (b, what) =>
        (
          await confirmDialog({
            title:
              what === 'block'
                ? `Xóa ${blockLabel(b).toLowerCase()} khỏi ${label}?`
                : `Bớt ${what === 'row' ? 'hàng' : 'cột'} cuối của bảng?`,
            body:
              what !== 'block'
                ? 'Chữ trong các ô bị bớt sẽ mất.'
                : b.t === 'fig'
                  ? 'Tệp vẫn còn trong thư viện của course.'
                  : b.t === 'table'
                    ? 'Chữ trong các ô sẽ mất.'
                    : undefined,
            confirmLabel: what === 'block' ? 'Xóa' : 'Bớt',
            danger: true,
          })
        ).ok
      }
      quickBar={
        addMedia &&
        ((h) => (
          <FileButton
            label="Thêm ảnh"
            icon={<Icon name="image" />}
            accept="image/*"
            testId="note-add-image"
            className={skin.fileClass}
            onMouseDown={h.keep}
            onFile={(f) => addMedia(f, 'image', h.caret())}
          />
        ))
      }
      insertBar={
        addMedia &&
        ((h) => (
          <>
            <FileButton
              label="Thêm video (tải tệp lên)"
              icon={<Icon name="video" />}
              accept="video/*"
              testId="note-add-video"
              className={skin.fileClass}
              onMouseDown={h.keep}
              onFile={(f) => addMedia(f, 'video', h.caret())}
            />
            <button
              type="button"
              className={skin.fileClass}
              aria-label="Thêm video bằng link"
              title="Thêm video bằng link"
              data-testid="note-add-link-video"
              onMouseDown={h.keep}
              onClick={async () => {
                const r = await confirmDialog({
                  title: 'Thêm video bằng link',
                  input: {
                    label: 'Link video',
                    value: '',
                    placeholder: 'https://… (kể cả YouTube)',
                  },
                  confirmLabel: 'Thêm',
                });
                const url = r.value.trim();
                if (r.ok && url) h.insert({ t: 'fig', kind: 'video', src: url });
              }}
            >
              <Icon name="linkVideo" />
            </button>
            <FileButton
              label="Thêm audio"
              icon={<Icon name="volume" />}
              accept="audio/*"
              testId="note-add-audio"
              className={skin.fileClass}
              onMouseDown={h.keep}
              onFile={(f) => addMedia(f, 'audio', h.caret())}
            />
          </>
        ))
      }
      figRow={
        !skin.compactFig
          ? undefined
          : (b, i, t) => (
              <>
                {b.kind === 'image' && assetSrc(course, b.src) ? (
                  <img src={assetSrc(course, b.src)!} alt="" className="pn-note-doc__img" />
                ) : (
                  <span className="pn-note-doc__chip">{MEDIA_LABEL[b.kind]}</span>
                )}
                <span className="pn-static pn-note-doc__name">{assetName(b.src)}</span>
                {b.kind === 'image' && (
                  <input
                    type="range"
                    className="pn-note-doc__w"
                    aria-label={`Độ rộng ảnh ở khối ${i + 1} (%)`}
                    title={`Độ rộng ảnh: ${b.w ?? 100} %`}
                    min={20}
                    max={100}
                    step={5}
                    value={b.w ?? 100}
                    onChange={(e) => t.setWidth(Number(e.target.value))}
                  />
                )}
                <span className="pn-note-doc__tools">
                  <IconButton
                    icon="up"
                    label={`Đưa khối ${i + 1} lên`}
                    disabled={i === 0}
                    onClick={() => t.move(-1)}
                  />
                  <IconButton
                    icon="down"
                    label={`Đưa khối ${i + 1} xuống`}
                    disabled={i === t.count - 1}
                    onClick={() => t.move(1)}
                  />
                  <IconButton icon="close" label={`Xóa khối ${i + 1}`} onClick={t.remove} />
                </span>
              </>
            )
      }
    />
  );
}
const HINT = (
  <p className="pn-note">
    Enter: đoạn mới. Backspace ở đầu đoạn: nối với đoạn trên. Bôi chọn chữ để đậm, nghiêng, đổi màu,
    gắn liên kết. Nút + thêm đường kẻ, bảng, video, audio tại chỗ con trỏ.
  </p>
);

export function NoteSection({ o }: { o: Obj }) {
  const course = useEditor((s) => s.course)!;
  const note = (o.config?.note ?? {}) as NoteData;
  /** Note đang lưu (đọc lại từ store để không dùng bản cũ khi nhiều thao tác nối nhau). */
  const freshNote = (): NoteData => {
    const x = store.layer.objects.find((y) => y.id === o.id);
    return (x?.config?.note ?? note) as NoteData;
  };
  const saveNote = (patch: Partial<NoteData>) =>
    setConfig(o.id, { note: { ...freshNote(), ...patch } });

  return (
    <div className="pn-note-ed" data-testid="note-editor">
      <Row label="Tiêu đề">
        <TextField
          label="Tiêu đề Note"
          value={String(note.title ?? '')}
          onChange={(v) => saveNote({ title: v })}
        />
      </Row>
      <Row label="Mở ở">
        <Segmented
          label="Mở Note ở"
          value={note.view === 'full' ? 'full' : 'popup'}
          options={[
            { value: 'popup', label: 'Khung 3:4' },
            { value: 'full', label: 'Toàn màn hình' },
          ]}
          onChange={(v) => saveNote({ view: v })}
        />
      </Row>
      <h4 className="pn-subhead">Nội dung</h4>
      <AppDocEditor
        course={course}
        body={String(note.body ?? '')}
        fresh={() => String(freshNote().body ?? '')}
        onSave={(body) => saveNote({ body })}
        label="Note"
        addMedia={(f, kind, at) =>
          attachAsset(
            f,
            kind,
            `Thêm ${MEDIA_LABEL[kind].toLowerCase()} vào Note`,
            o.id,
            (d, ref) => {
              const c = (d.config?.note ?? {}) as NoteData;
              const body = serializeDoc(
                insertAtCaret(parseDoc(c.body), at, { t: 'fig', kind, src: ref }),
              );
              d.config = { ...d.config, note: { ...c, body } };
            },
          )
        }
      />
      {HINT}
    </div>
  );
}

/**
 * Lesson plan của layer bài học (SPEC §6.12): người soạn viết, lưu ở `lesson.plan`. `skin` chọn nơi
 * soạn: Panel (mặc định) hoặc ngay trong khung bài học trên màn thao tác.
 */
export function PlanDoc({
  layer,
  skin,
  style,
  barEnd,
}: {
  layer: Layer;
  skin?: DocSkin;
  style?: CSSProperties;
  barEnd?: ReactNode;
}) {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const fresh = () =>
    store.slide.layers.find((l) => l.id === layer.id)?.lesson?.plan ?? layer.lesson?.plan ?? '';
  return (
    <AppDocEditor
      course={course}
      body={layer.lesson?.plan ?? ''}
      fresh={fresh}
      onSave={(plan) => setLesson(layer.id, { plan })}
      label="Lesson plan"
      skin={skin}
      style={style}
      barEnd={barEnd}
      addMedia={(f, kind, at) =>
        importAsset(
          f,
          kind,
          `Thêm ${MEDIA_LABEL[kind].toLowerCase()} vào Lesson plan`,
          (d, ref) => {
            const l = draftLayer(d, slideId, layer.id);
            if (!l.lesson) return;
            l.lesson.plan = serializeDoc(
              insertAtCaret(parseDoc(l.lesson.plan), at, { t: 'fig', kind, src: ref }),
            );
          },
        )
      }
    />
  );
}
export function PlanEditor({ layer }: { layer: Layer }) {
  return (
    <div className="pn-note-ed" data-testid="plan-editor">
      <PlanDoc layer={layer} />
      <p className="pn-note">Khi dạy, Lesson plan hiện trong khung bài học và chỉ để đọc.</p>
    </div>
  );
}

/**
 * Take note của layer bài học (SPEC §6.12): ghi chú riêng của giáo viên đang dùng máy, lưu ở kho
 * riêng theo tài khoản. Không thuộc course: không hoàn tác bằng Ctrl Z, không vào tệp xuất.
 */
export function TakeNoteEditor({ layer }: { layer: Layer }) {
  const course = useEditor((s) => s.course)!;
  const tn = useTakeNote(notes, course.id, layer.id);
  return (
    <div className="pn-note-ed" data-testid="takenote-editor">
      {tn.loaded ? (
        <AppDocEditor
          course={course}
          body={tn.body}
          fresh={tn.fresh}
          onSave={tn.save}
          onDraft={tn.draft}
          label="Take note"
        />
      ) : (
        <p className="empty">Đang mở ghi chú…</p>
      )}
      <p
        className="pn-note"
        role="status"
        data-testid="takenote-status"
        data-status={tn.status}
        data-error={tn.status === 'error' || !tn.persistent ? '1' : undefined}
      >
        {noteStatusText(tn)}
      </p>
      <p className="pn-note">
        Ghi chú riêng của bạn trên máy này: không nằm trong course, không vào tệp xuất, giáo viên
        khác không thấy. Không chèn ảnh, video, audio.
      </p>
    </div>
  );
}
