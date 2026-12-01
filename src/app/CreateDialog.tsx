// Hộp "+ Tạo" (SPEC §11.8 "Vận hành: tạo mới, thêm vào buổi"): ba nhóm theo cách bắt đầu, mỗi loại một dòng giải
// thích. Loại từ tệp: chọn tệp, hiện "Đang tải lên…", hủy được; lỗi hoặc hủy thì không tạo bài.
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { usesDraft } from '../core/draftKit';
import { KIND_NAME, type ItemInfo, type ItemKind, type LibApi } from '../core/serverLib';
import { ACCEPT, FILE_MSG, kindOfFile, uploadBlob } from './libUpload';
import { Drawer } from './OpsKit';
import './ops.css';

const GROUPS: { name: string; kinds: [ItemKind, string][] }[] = [
  {
    name: 'Soạn trong app',
    kinds: [
      ['course', 'Slide, hoạt động, trò chơi'],
      ['reading', 'Bài đọc, từ mới, câu hỏi'],
      ['maptour', 'Tham quan trên bản đồ'],
    ],
  },
  {
    name: 'Từ tệp',
    kinds: [
      ['audio', 'Bài nghe, script, câu hỏi'],
      ['video', 'Video có mốc dừng và câu hỏi'],
      ['pdf', 'Phiếu bài tập có ô đáp án'],
      ['image', 'Ảnh có điểm bấm'],
    ],
  },
  {
    name: 'Từ link, gói',
    kinds: [
      ['link', 'Trang web ngoài'],
      ['storyline', 'Trang hoặc gói bài làm sẵn'],
    ],
  },
];
/** Tên trong hộp tạo (SPEC §11.8); loại khác dùng tên chung. */
const NAME: Partial<Record<ItemKind, string>> = { course: 'Bài soạn' };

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
  /** Loại không bắt đầu từ tệp. */
  onKind: (k: ItemKind) => void;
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
    close();
    onKind(k);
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
            GROUPS.map((g) => {
              const list = g.kinds.filter(([k]) => kinds.includes(k));
              if (!list.length) return null;
              return (
                <section key={g.name} className="create-group">
                  <h3 className="acc-h3">{g.name}</h3>
                  <div className="create-kinds">
                    {list.map(([k, note]) => (
                      <button
                        key={k}
                        type="button"
                        className="create-kind"
                        data-testid={`lib-create-${k}`}
                        onClick={() => pick(k)}
                      >
                        <b>{NAME[k] ?? KIND_NAME[k]}</b>
                        <span className="acc-muted">{note}</span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </Drawer>
      )}
    </>
  );
}
