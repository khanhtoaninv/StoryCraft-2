// Ô chọn tệp dùng chung (SPEC §9): nút bo tròn "Chọn tệp" + tên tệp đang chọn (mờ). Ô nhập tệp thật được ẩn nhưng
// vẫn nằm trong cây (kiểm thử đưa tệp vào bằng `testId`); bấm nút là mở hộp chọn của trình duyệt.
import { useRef, type KeyboardEvent } from 'react';

export function FilePick({
  accept,
  name,
  empty = 'Chưa chọn tệp',
  onFile,
  testId,
  dataField,
  onKeyDown,
}: {
  accept?: string;
  /** Tên tệp đang chọn; trống thì hiện `empty`. */
  name?: string | null;
  empty?: string;
  onFile: (file: File | null) => void;
  testId?: string;
  /** Đánh dấu nút là ô của hộp thoại (tiêu điểm đầu, Enter sang ô kế). */
  dataField?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className="ui-filepick">
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        data-testid={testId}
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-field={dataField ? '' : undefined}
        onKeyDown={onKeyDown}
        onClick={() => input.current?.click()}
      >
        Chọn tệp
      </button>
      <span className="ui-filepick__name">{name || empty}</span>
    </span>
  );
}
