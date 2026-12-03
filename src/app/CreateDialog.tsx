// Hộp "+ Tạo" (SPEC §11.8 "Vận hành: tạo mới, thêm vào buổi"): lưới hai cột, không chia nhóm, mỗi loại một dòng giải
// thích. Loại từ tệp: chọn tệp, hiện "Đang tải lên…", hủy được; lỗi hoặc hủy thì không tạo bài.
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { usesDraft } from '../core/draftKit';
import { type ItemInfo, type ItemKind, type LibApi } from '../core/serverLib';
import { ACCEPT, FILE_MSG, kindOfFile, uploadBlob } from './libUpload';
import { Drawer } from './OpsKit';
import { KIND_PATH } from './resourceActions';
import './ops.css';

/** Các loại theo thứ tự hiện, không chia nhóm; Link nằm trong Bài HTML. */
const KINDS: [ItemKind, string, string][] = [
  ['course', 'Bài App', 'Slide, trò chơi'],
  ['storyline', 'Bài HTML', 'Link, trang, gói bài'],
  ['audio', 'Audio', 'Bài nghe, câu hỏi'],
  ['video', 'Video', 'Mốc dừng, câu hỏi'],
  ['image', 'Hình ảnh', 'Ảnh có điểm bấm'],
  ['pdf', 'PDF', 'Phiếu bài tập'],
  ['reading', 'Reading', 'Bài đọc, từ mới'],
  ['maptour', 'Map Tour', 'Tham quan bản đồ'],
];

/** Loại tài nguyên (không phải bài app, bài HTML): tạo được ở mọi nút "+ Tạo", kể cả trang buổi và bộ chọn. */
export const RESOURCE_KINDS: ItemKind[] = ['audio', 'video', 'image', 'pdf', 'reading', 'maptour'];
/** "+ Tạo" ở thanh bên và Thư viện hiện đủ tám loại. */
export const ALL_KINDS: ItemKind[] = ['course', 'storyline', ...RESOURCE_KINDS];
/** "+ Tạo" trong một buổi: chỉ loại mà màn sửa biết đưa bài về buổi (Bài App, Reading, Map Tour tạo ở Thư viện). */
export const SESSION_KINDS: ItemKind[] = ['storyline', 'audio', 'video', 'image', 'pdf'];

export interface CreateHandle {
  /** Tải một tệp đã chọn thành bài mới (hộp mở ở bước "Đang tải lên…"). */
  upload: (f: File) => void;
}

type Step = { name: string; error?: string };

export function CreateDialog({
  ref,
  lib,
  open,
  onOpen,
  onClose,
  kinds,
  onKind,
  onMade,
  foot,
}: {
  ref?: Ref<CreateHandle>;
  lib: LibApi;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  /** Loại người này tạo được ở đây. */
  kinds: ItemKind[];
  /** Loại không bắt đầu từ tệp. Trả `true`: nơi gọi còn mở bước kế trong cùng chỗ, đừng báo đóng. */
  onKind: (k: ItemKind) => void | boolean;
  /** Bài từ tệp đã tạo xong. */
  onMade: (item: ItemInfo, file: File) => void | Promise<void>;
  /** Chân hộp ("Đưa vào Hệ thống", "Nhập từ tệp JSON"). */
  foot?: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step | null>(null);
  /** Lượt tải đang chạy; đổi số là hủy. */
  const run = useRef(0);

  const close = () => {
    run.current++;
    setStep(null);
    onClose();
  };
  const upload = (f: File) => {
    const mine = ++run.current;
    const stopped = () => run.current !== mine;
    onOpen();
    setStep({ name: f.name });
    void (async () => {
      try {
        const kind = kindOfFile(f);
        if (!kind) throw new Error(FILE_MSG);
        const file = await uploadBlob(lib, f);
        if (stopped()) return;
        const made = await lib.createItem({
          kind,
          title: f.name.replace(/\.[^.]+$/, '') || f.name,
          file,
          // Loại lưu theo bản đang sửa: chưa đến ai tới khi "Thoát".
          fresh: usesDraft(kind),
        });
        await onMade(made, f);
        if (!stopped()) close();
      } catch (e) {
        if (!stopped()) setStep({ name: f.name, error: (e as Error).message });
      }
    })();
  };
  useImperativeHandle(ref, () => ({ upload }));

  const pick = (k: ItemKind) => {
    const accept = ACCEPT[k];
    if (accept && input.current) {
      input.current.accept = accept;
      input.current.click();
      return;
    }
    if (onKind(k) !== true) close();
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        data-testid="lib-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = '';
        }}
      />
      {open && (
        <Drawer
          title="Tạo tài nguyên"
          onClose={close}
          testId="create-dialog"
          footer={
            step ? (
              <span className="acc-row use-foot">
                {step.error && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => setStep(null)}
                  >
                    Loại khác
                  </button>
                )}
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="create-cancel"
                  onClick={close}
                >
                  {step.error ? 'Đóng' : 'Hủy'}
                </button>
              </span>
            ) : (
              foot
            )
          }
        >
          {step ? (
            step.error ? (
              <p className="acc-warn" role="alert" data-testid="create-error">
                Không tải được "{step.name}" lên: {step.error} Chưa tạo tài nguyên nào.
              </p>
            ) : (
              <p role="status" data-testid="sl-busy">
                Đang tải lên "{step.name}"…
              </p>
            )
          ) : (
            <div className="create-kinds">
              {KINDS.filter(([k]) => kinds.includes(k)).map(([k, name, note]) => (
                <button
                  key={k}
                  type="button"
                  className="create-kind"
                  data-testid={`lib-create-${k}`}
                  onClick={() => pick(k)}
                >
                  <span className="create-kind__icon" data-kind={k} aria-hidden="true">
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={KIND_PATH[k]} />
                    </svg>
                  </span>
                  <span className="create-kind__text">
                    <b>{name}</b>
                    <span className="acc-muted">{note}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Drawer>
      )}
    </>
  );
}
