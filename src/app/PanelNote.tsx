// Trình soạn nội dung kiểu blog ở Panel: mục "Note" của Icon Note (SPEC §3), Lesson plan và Take note
// của layer bài học (SPEC §6.12). Phần soạn dùng chung nằm ở src/lecture/DocEditor.tsx; tệp này là lớp
// vỏ của Panel (nút chèn ảnh / video / audio, hàng media) và chỗ lưu của từng loại. Nội dung thuộc
// course đi qua hàm chỉnh sửa trung tâm; Take note lưu ở kho riêng theo tài khoản, ngoài course.
import { draftLayer } from '../core/store';
import type { Course, Layer, NoteData, Obj } from '../core/types';
import {
  insertAtCaret,
  parseDoc,
  serializeDoc,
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

/** Trình soạn ở Panel. `addMedia` không có = nội dung chỉ có chữ (không chèn tệp). */
function PanelDocEditor({
  course,
  body,
  fresh,
  onSave,
  onDraft,
  label,
  addMedia,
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
}) {
  return (
    <DocEditor
      course={course}
      body={body}
      fresh={fresh}
      onSave={onSave}
      onDraft={onDraft}
      prefix="pn-note-doc"
      btnClass="ui-btn ui-btn--line pn-toggle"
      selectClass="ui-input"
      label={label}
      placeholder={`Viết nội dung ${label}…`}
      testId="note-blocks"
      confirmRemove={async (b) =>
        (
          await confirmDialog({
            title: `Xóa ${MEDIA_LABEL[b.kind].toLowerCase()} khỏi ${label}?`,
            body: 'Hoàn tác được bằng Ctrl Z. Tệp vẫn còn trong thư viện của course.',
            confirmLabel: 'Xóa',
            danger: true,
          })
        ).ok
      }
      insertBar={
        addMedia &&
        ((h) => (
          <>
            <FileButton
              label="+ Ảnh"
              accept="image/*"
              testId="note-add-image"
              className="ui-btn ui-btn--line"
              onMouseDown={h.keep}
              onFile={(f) => addMedia(f, 'image', h.caret())}
            />
            <FileButton
              label="+ Video"
              accept="video/*"
              testId="note-add-video"
              className="ui-btn ui-btn--line"
              onMouseDown={h.keep}
              onFile={(f) => addMedia(f, 'video', h.caret())}
            />
            <button
              type="button"
              className="ui-btn ui-btn--line"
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
              + Link video
            </button>
            <FileButton
              label="+ Audio"
              accept="audio/*"
              testId="note-add-audio"
              className="ui-btn ui-btn--line"
              onMouseDown={h.keep}
              onFile={(f) => addMedia(f, 'audio', h.caret())}
            />
          </>
        ))
      }
      figRow={(b, i, t) => (
        <>
          {b.kind === 'image' && assetSrc(course, b.src) ? (
            <img src={assetSrc(course, b.src)!} alt="" className="pn-note-doc__img" />
          ) : (
            <span className="pn-note-doc__chip">{MEDIA_LABEL[b.kind]}</span>
          )}
          <span className="pn-static pn-note-doc__name">{assetName(b.src)}</span>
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
      )}
    />
  );
}
const HINT = (
  <p className="pn-note">
    Enter: đoạn mới. Backspace ở đầu đoạn: nối với đoạn trên. Ảnh / video / audio chèn tại chỗ con
    trỏ.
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
      <PanelDocEditor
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

/** Lesson plan của layer bài học (SPEC §6.12): người soạn viết, lưu ở `lesson.plan`. */
export function PlanEditor({ layer }: { layer: Layer }) {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const fresh = () =>
    store.slide.layers.find((l) => l.id === layer.id)?.lesson?.plan ?? layer.lesson?.plan ?? '';
  return (
    <div className="pn-note-ed" data-testid="plan-editor">
      <PanelDocEditor
        course={course}
        body={layer.lesson?.plan ?? ''}
        fresh={fresh}
        onSave={(plan) => setLesson(layer.id, { plan })}
        label="Lesson plan"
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
        <PanelDocEditor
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
        khác không thấy. Chỉ có chữ (không chèn tệp).
      </p>
    </div>
  );
}
