// Màn sửa một mục Hình ảnh (SPEC §11.7 "Ảnh: màn sửa"): trái là hàng thêm icon, ảnh thu phóng; phải là tên bài,
// dạng câu cả ảnh, danh sách icon và ô sửa icon đang chọn. Mọi thay đổi nằm trong bản nháp của màn sửa.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asType, TYPE_NAME, type QuestionType, type SuggestLevel } from '../core/audioKit';
import { emptyPin, MAX_PINS, PIN_KINDS, PIN_NAME, type PinKind } from '../core/imageKit';
import { newId } from '../core/ids';
import type { ImageView, LibApi } from '../core/serverLib';
import type { Theme } from '../core/types';
import { pinColors } from '../lecture/ImageStage';
import { PinStage } from '../lecture/PinStage';
import { DEFAULT_THEME } from '../lecture/theme';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { keepLocal, type ImageDraft } from './imageDraft';
import { ImageMapPicker } from './ImageMapPicker';
import { changePin, ImagePinForm, type ImageBusy } from './ImagePinForm';
import { mapStyleUrl } from './imageSources';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { ask, confirmType, useService } from './partsEdit';
import { guard } from './resourceActions';
import { systemTheme } from './systemTheme';
import './imageEdit.css';

export function ImageEditor({
  lib,
  id,
  view,
  draft,
  setDraft,
  locked,
  title,
}: {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: ImageView;
  draft: ImageDraft;
  setDraft: (f: (d: ImageDraft) => ImageDraft) => void;
  /** Đang lưu: khóa phần nhập. */
  locked: boolean;
  /** Ô tên bài của màn sửa. */
  title: ReactNode;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const service = useService<ImageBusy>(user);
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [mapUrl, setMapUrl] = useState<string | null>(null);
  useEffect(() => {
    let stale = false;
    void systemTheme().then((t) => !stale && t && setTheme(t));
    void mapStyleUrl().then((u) => !stale && setMapUrl(u));
    return () => {
      stale = true;
    };
  }, []);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState<PinKind | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [gen, setGen] = useState<{ count: number; level: SuggestLevel }>({
    count: 5,
    level: 'medium',
  });
  const picker = useRef<HTMLInputElement>(null);
  const pin = draft.pins.find((p) => p.id === selected) ?? null;
  const picked = draft.pins.find((p) => p.id === picking && p.map) ?? null;
  const colors = pinColors(theme);
  const idle = service.busy === null && !locked;

  const add = (x: number, y: number) => {
    if (!adding) return;
    if (draft.pins.length >= MAX_PINS) return toast(`Tối đa ${MAX_PINS} icon mỗi ảnh.`, 'error');
    const made = emptyPin(newId('p'), adding, x, y);
    setDraft((d) => ({ ...d, pins: [...d.pins, made] }));
    setSelected(made.id);
    setAdding(null);
    // Icon Map bắt buộc chọn vị trí: mở ngay màn chọn.
    if (made.kind === 'map') setPicking(made.id);
  };
  const remove = async () => {
    if (!pin) return;
    const questions = draft.quiz.filter((q) => q.pin === pin.id).length;
    if (
      !(await ask(
        `Xóa icon "${pin.name || PIN_NAME[pin.kind]}"?`,
        pin.kind === 'quiz'
          ? `Icon này có ${questions} câu hỏi, xóa icon thì mất theo.`
          : 'Nội dung của icon cũng bị xóa.',
        'Xóa icon',
      ))
    )
      return;
    setDraft((d) => ({
      ...d,
      pins: d.pins.filter((p) => p.id !== pin.id),
      quiz: d.quiz.filter((q) => q.pin !== pin.id),
    }));
    setSelected(null);
  };
  const setType = async (type: QuestionType) => {
    if (!(await confirmType(draft.quiz, type))) return;
    setDraft((d) => ({
      ...d,
      qtype: type,
      quiz: d.quiz.map((q) => ({ ...q, answer: asType(q.answer, type) })),
    }));
  };
  const replace = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      service.setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        // Tải xong: nút thôi báo "Đang tải…" trong lúc hộp hỏi còn mở.
        service.setBusy(null);
        let keep = true;
        if (draft.pins.length) {
          const r = await confirmDialog({
            title: 'Đổi ảnh: giữ các icon?',
            body: 'Giữ thì icon đứng theo cùng tỉ lệ trên ảnh mới. Bỏ thì mất mọi icon và câu hỏi. Chưa bấm "Lưu" thì chưa đổi gì.',
            cancelLabel: 'Hủy',
            extraLabel: 'Bỏ icon',
            extraDanger: true,
            confirmLabel: 'Giữ icon',
          });
          if (!r.ok) return;
          keep = !r.extra;
        }
        const url = keepLocal(file.hash, f);
        setDraft((d) => ({
          ...d,
          file,
          url,
          ...(keep ? {} : { pins: [], quiz: [] }),
        }));
        if (!keep) setSelected(null);
      } finally {
        service.setBusy(null);
      }
    });

  return (
    <div className="img-edit" data-testid="image-editor">
      <section className="img-edit__box">
        <div className="img-edit__tools" role="toolbar" aria-label="Thêm icon">
          <span className="acc-muted">Thêm icon:</span>
          {PIN_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className="ui-btn ui-btn--line img-choice"
              aria-pressed={adding === k}
              disabled={locked || draft.pins.length >= MAX_PINS}
              data-testid={`image-add-${k}`}
              onClick={() => setAdding(adding === k ? null : k)}
            >
              + {PIN_NAME[k]}
            </button>
          ))}
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle}
            data-testid="image-replace"
            onClick={() => picker.current?.click()}
          >
            {service.busy === 'file' ? 'Đang tải…' : 'Đổi ảnh'}
          </button>
          <input
            ref={picker}
            type="file"
            hidden
            accept={ACCEPT.image}
            data-testid="image-replace-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) replace(f);
            }}
          />
        </div>
        <div className="img-edit__stage">
          <PinStage
            src={draft.url}
            pins={draft.pins.map((p, i) => ({
              id: p.id,
              kind: p.kind,
              no: i + 1,
              x: p.x,
              y: p.y,
              name: p.name,
            }))}
            colors={colors}
            showNames
            pinSize={52}
            selected={selected}
            adding={!!adding && !locked}
            onOpen={setSelected}
            onPlace={locked ? undefined : add}
            onMove={
              locked
                ? undefined
                : (pid, x, y) => {
                    setSelected(pid);
                    setDraft((d) =>
                      changePin(d, pid, (p) => ({
                        ...p,
                        x: Math.round(x * 100) / 100,
                        y: Math.round(y * 100) / 100,
                      })),
                    );
                  }
            }
            footer={(z) => (
              <div className="img-edit__tools">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  aria-label="Thu nhỏ ảnh"
                  disabled={z.percent <= 100}
                  onClick={z.zoomOut}
                >
                  −
                </button>
                <span data-testid="image-zoom">{z.percent} %</span>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  aria-label="Phóng to ảnh"
                  disabled={z.percent >= 600}
                  data-testid="image-zoom-in"
                  onClick={z.zoomIn}
                >
                  +
                </button>
                <button type="button" className="ui-btn ui-btn--line" onClick={z.reset}>
                  Đặt lại
                </button>
                <span className="acc-muted" data-testid="image-hint">
                  {adding ? `Bấm lên ảnh để đặt icon ${PIN_NAME[adding]}.` : 'Kéo icon để dời.'}
                </span>
              </div>
            )}
          />
        </div>
      </section>
      <section className="img-edit__box img-edit__side">
        {title}
        <label className="ops-field">
          <span className="ops-field__label">Dạng câu quiz (cả ảnh)</span>
          <select
            className="ui-input"
            value={draft.qtype}
            disabled={locked}
            data-testid="image-qtype"
            onChange={(e) => void setType(e.target.value as QuestionType)}
          >
            {(Object.keys(TYPE_NAME) as QuestionType[]).map((k) => (
              <option key={k} value={k}>
                {TYPE_NAME[k]}
              </option>
            ))}
          </select>
        </label>
        <p className="acc-muted" data-testid="image-count-pins">
          Icon ({draft.pins.length}/{MAX_PINS})
        </p>
        <ol className="img-edit__list">
          {draft.pins.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className="img-edit__row"
                aria-pressed={p.id === selected}
                data-testid="image-pin-row"
                onClick={() => setSelected(p.id)}
              >
                <span
                  className="img-edit__dot"
                  aria-hidden="true"
                  style={{ background: colors.kinds[p.kind].bg }}
                />
                {i + 1}. {PIN_NAME[p.kind]} · {p.name || '(chưa đặt tên)'}
              </button>
            </li>
          ))}
        </ol>
        {pin && (
          <div className="img-edit__form" key={pin.id} data-testid="image-pin-form">
            <ImagePinForm
              lib={lib}
              itemId={id}
              draft={draft}
              setDraft={setDraft}
              pin={pin}
              theme={theme}
              mapUrl={mapUrl}
              ready={!!view.services?.ready}
              locked={locked}
              service={service}
              onPickPlace={() => setPicking(pin.id)}
              gen={gen}
              setGen={setGen}
            />
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                disabled={locked}
                data-testid="image-pin-remove"
                onClick={() => void remove()}
              >
                Xóa icon…
              </button>
            </p>
          </div>
        )}
      </section>
      {picked && (
        <ImageMapPicker
          value={picked.map!}
          styleUrl={mapUrl}
          markerColor={colors.kinds.quiz.bg}
          frameColor={colors.kinds.map.bg}
          onClose={() => setPicking(null)}
          onUse={(map) => {
            setPicking(null);
            setDraft((d) => changePin(d, picked.id, (p) => ({ ...p, map })));
          }}
        />
      )}
    </div>
  );
}
