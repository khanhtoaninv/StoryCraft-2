// Phần dùng chung của Panel: ngữ cảnh theme, nút chọn tệp, gắn tài nguyên.
import { useRef, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { draftLayer } from '../core/store';
import type { Asset, Obj } from '../core/types';
import { tonesOf } from '../core/autoColor';
import { unit } from '../lecture/theme';
import type { Swatch } from '../ui/fields';
import { assetLib, typesOfAccept } from './assetLibState';
import { importAsset } from './commands';
import { store, useEditor } from './ctx';

export function useCtx() {
  const course = useEditor((s) => s.course)!;
  const theme = course.theme;
  // Chọn một màu trong bảng màu theme = chỉnh riêng: lưu mã màu cố định, đổi theme không đổi theo.
  // Ô chưa chạm vẫn theo theme (giá trị mặc định là token).
  const swatches: Swatch[] = Object.entries(theme.tokens.color).map(([name, color]) => ({
    ref: color.toUpperCase(),
    color,
    name,
  }));
  // Bảng màu sinh từ màu chủ đạo của theme (đợt D–L 6): 5 bậc cùng sắc, từ rất nhạt tới đậm.
  tonesOf(theme.tokens.color.primary).forEach((color, i) => {
    if (!swatches.some((s) => s.ref === color))
      swatches.push({ ref: color, color, name: `chủ đạo ${i + 1}` });
  });
  return { course, theme, frame: course.frame, swatches, u: unit(course.frame) };
}

/** Nút chọn tệp: đọc tệp vào thư viện của course rồi gắn vào đối tượng / layer qua hàm chỉnh sửa trung tâm. */
const TYPE_VI = { image: 'ảnh', audio: 'âm', video: 'video' } as const;

export function FileButton({
  label,
  accept,
  testId,
  onFile,
  className = 'ui-btn ui-btn--line pn-wide',
  onMouseDown,
  icon,
}: {
  /** Vẽ icon thay chữ (nhãn vẫn là tên đọc và chú thích khi rê chuột). */
  icon?: ReactNode;
  label: string;
  accept: string;
  testId?: string;
  onFile: (f: File) => void;
  className?: string;
  onMouseDown?: (e: ReactMouseEvent) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // Nút "Chọn từ thư viện" cạnh nút tải lên (D4-08): chọn tệp có sẵn trong Thư viện tài nguyên của course.
  const types = icon ? [] : typesOfAccept(accept);
  const has = useEditor((st) =>
    types.length
      ? Object.values(st.course?.library ?? {}).some((a) => a && types.includes(a.type))
      : false,
  );
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        data-testid={testId}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        className={className}
        aria-label={icon ? label : undefined}
        title={icon ? label : undefined}
        onMouseDown={onMouseDown}
        onClick={() => ref.current?.click()}
      >
        {icon ?? label}
      </button>
      {types.length > 0 && (
        <button
          type="button"
          className={className}
          aria-label={`Chọn ${TYPE_VI[types[0]]} từ thư viện`}
          title={
            has ? 'Chọn tệp có sẵn trong Thư viện tài nguyên' : 'Thư viện chưa có tệp loại này'
          }
          disabled={!has}
          data-testid={testId ? `${testId}-lib` : undefined}
          onMouseDown={onMouseDown}
          onClick={() => assetLib.open({ pick: { types, onPick: onFile } })}
        >
          Chọn từ thư viện…
        </button>
      )}
    </>
  );
}

/**
 * Tên tệp ở Panel (D4-03): tệp trong thư viện của course thì bấm được, mở Thư viện tài nguyên tại đúng tệp đó,
 * mở sẵn "Nơi dùng". Link ngoài / chưa có thì chỉ là chữ.
 */
export function AssetName({ value, testId }: { value: unknown; testId?: string }) {
  const name = assetName(value);
  if (
    typeof value !== 'string' ||
    !value.startsWith('asset:') ||
    !store.course.library[value.slice(6)]
  )
    return (
      <span className="pn-static" data-testid={testId}>
        {name}
      </span>
    );
  return (
    <button
      type="button"
      className="pn-static pn-asset-link"
      data-testid={testId}
      title="Mở trong Thư viện tài nguyên"
      onClick={() => assetLib.open({ focus: value.slice(6) })}
    >
      {name}
    </button>
  );
}
/** Sửa một đối tượng của layer đang soạn kèm tài nguyên mới nhập. */
export function attachAsset(
  file: File,
  type: Asset['type'],
  label: string,
  objId: string,
  apply: (o: Obj, ref: string) => void,
) {
  const { slideId, layerId } = store.getState();
  importAsset(file, type, label, (d, ref) => {
    const o = draftLayer(d, slideId, layerId).objects.find((x) => x.id === objId);
    if (o) apply(o, ref);
  });
}
export const assetName = (ref: unknown): string => {
  if (typeof ref !== 'string' || !ref) return 'Chưa có';
  if (ref.startsWith('asset:')) return store.course.library[ref.slice(6)]?.name ?? 'Tệp đã mất';
  return ref;
};
