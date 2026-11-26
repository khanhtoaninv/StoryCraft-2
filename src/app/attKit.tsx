// Ô ghi sổ dùng chung giữa ngăn buổi (đang dạy) và trang Sau buổi: ba biểu tượng điểm danh, chú giải, nút chọn
// một trong vài giá trị.
import { ATT_NAME, type AttState, type Tone } from './OpsKit';

/**
 * Điểm danh ba biểu tượng (bản 3.2 D9): Có mặt (tròn xanh có dấu tích), Muộn (tròn cam), Vắng (vòng rỗng viền
 * xám, gạch chéo đỏ). Bấm lại biểu tượng đang chọn là bỏ.
 */
export function AttIcons({
  value,
  onPick,
  label,
  disabled,
}: {
  value: AttState | null;
  onPick: (v: AttState | null) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <span className="att-icons" role="group" aria-label={label}>
      {(Object.keys(ATT_NAME) as AttState[]).map((k) => (
        <button
          key={k}
          type="button"
          className={`att-icon att-icon--${k}`}
          aria-pressed={value === k}
          aria-label={ATT_NAME[k]}
          title={ATT_NAME[k]}
          disabled={disabled}
          data-testid={`att-${k}`}
          onClick={() => onPick(value === k ? null : k)}
        />
      ))}
    </span>
  );
}

/** Chú giải ba biểu tượng điểm danh. */
export function AttLegend() {
  return (
    <span className="att-legend" data-testid="att-legend">
      {(Object.keys(ATT_NAME) as AttState[]).map((k) => (
        <span key={k} className="acc-inline">
          <span className={`att-icon att-icon--${k} att-icon--small`} aria-hidden="true" />
          {ATT_NAME[k]}
        </span>
      ))}
    </span>
  );
}

/** Chọn một trong vài giá trị (bài về nhà); bấm lại giá trị đang chọn là bỏ. */
export function Seg<K extends string>({
  value,
  names,
  tones,
  onPick,
  label,
  disabled,
}: {
  value: K | null;
  names: Record<K, string>;
  tones: Record<K, Tone>;
  onPick: (v: K | null) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <span className="ops-seg" role="group" aria-label={label}>
      {(Object.keys(names) as K[]).map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          data-tone={tones[k]}
          disabled={disabled}
          onClick={() => onPick(value === k ? null : k)}
        >
          {names[k]}
        </button>
      ))}
    </span>
  );
}
