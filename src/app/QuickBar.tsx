// Thanh thao tác nhanh: các thao tác hay dùng của thứ đang chọn (đổi theo ngữ cảnh).
// Nằm cố định dưới thanh công cụ để không che đối tượng trên màn thao tác.
import { findObj } from '../core/courseOps';
import type { Obj } from '../core/types';
import {
  addBlockChild,
  addChildLabel,
  addGridLine,
  BLOCK_SPACING,
  deleteSelection,
  duplicateSelection,
  fillInBlock,
  resetBlockSpacing,
  saveBlockTemplate,
  setFreeInBlock,
  setProps,
  wrapInBlock,
} from './commands';
import { store, useEditor } from './ctx';
import { geom } from './geom';

export function QuickBar() {
  const sel = useEditor((s) => s.sel);
  const course = useEditor((s) => s.course);
  useEditor((s) => s.layerId);
  const layer = store.layer;
  const objs = sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  const disabled = course?.status === 'done';

  if (!objs.length) {
    return (
      <div className="quickbar" data-testid="quickbar" role="toolbar" aria-label="Thao tác nhanh">
        <span className="quickbar__what">
          Thao tác nhanh: chọn một đối tượng để thấy các thao tác hay dùng.
        </span>
      </div>
    );
  }
  const ids = objs.map((o) => o.id);
  const one = objs.length === 1 ? objs[0] : null;
  const inBlock = objs.every((o) => !!o.parent);
  const allFree = inBlock && objs.every((o) => !!o.free);
  const flow = inBlock && objs.every((o) => !o.free);
  const filled = (axis: 'w' | 'h') => objs.every((o) => o.sizing?.[axis] === 'fill');
  /** Bật: lấp đầy theo chiều đó. Tắt: về cỡ cố định đúng bằng cỡ đang hiển thị. */
  const toggleFill = (axis: 'w' | 'h') => {
    if (!filled(axis)) return void fillInBlock(ids, axis);
    for (const o of objs) {
      const m = geom.get(o.id);
      setProps([o.id], {
        sizing: { ...(o.sizing ?? {}), [axis]: 'fixed' },
        ...(m ? { [axis]: Math.round(m[axis]) } : {}),
      });
    }
  };
  const allLocked = objs.every((o) => !!o.locked);
  const block = one?.type === 'block' ? one : null;
  const spacingDefault =
    block?.layout?.gap === BLOCK_SPACING.gap && block?.layout?.padding === BLOCK_SPACING.padding;
  const btn = (
    label: string,
    onClick: () => void,
    opts: { pressed?: boolean; title?: string; off?: boolean; danger?: boolean } = {},
  ) => (
    <button
      type="button"
      className={`ui-btn ui-btn--line${opts.danger ? ' pn-danger' : ''}`}
      aria-pressed={opts.pressed}
      title={opts.title}
      disabled={disabled || opts.off}
      onClick={onClick}
    >
      {label}
    </button>
  );
  return (
    <div className="quickbar" data-testid="quickbar" role="toolbar" aria-label="Thao tác nhanh">
      <span className="quickbar__what">{one ? one.name : `${objs.length} đối tượng`}</span>
      {flow && (
        <>
          {btn('↔ Lấp đầy ngang', () => toggleFill('w'), {
            pressed: filled('w'),
            title: 'Lấp đầy chiều ngang của Block cha (cũng có thể nhấp đúp tay nắm trái / phải)',
          })}
          {btn('↕ Lấp đầy dọc', () => toggleFill('h'), {
            pressed: filled('h'),
            title: 'Lấp đầy chiều dọc của Block cha (cũng có thể nhấp đúp tay nắm trên / dưới)',
          })}
        </>
      )}
      {inBlock &&
        btn('Tự do trong Block', () => setFreeInBlock(ids, !allFree), {
          pressed: allFree,
          title: 'Bật: đặt tự do trong Block (không theo dòng dàn trang). Tắt: về dòng dàn trang.',
        })}
      {block && (
        <>
          {block.layout?.mode === 'grid' ? (
            <>
              {btn('+ Thêm hàng', () => void addGridLine(block.id, 'row'), {
                title: 'Thêm một hàng ô trống vào cuối lưới',
              })}
              {btn('+ Thêm cột', () => void addGridLine(block.id, 'col'), {
                title: 'Thêm một cột ô trống vào bên phải lưới',
              })}
            </>
          ) : (
            btn(`+ ${addChildLabel(block)}`, () => void addBlockChild(block.id), {
              title: 'Thêm vào cuối Block: nhân đôi con cuối cùng (Block trống thì thêm Block con)',
            })
          )}
          {btn('Đặt lại khoảng cách, lề', () => void resetBlockSpacing(block.id), {
            off: spacingDefault,
            title: 'Đưa khoảng cách và lề của Block về thông số gốc',
          })}
        </>
      )}
      {block &&
        btn('Lưu vào Mẫu của tôi…', () => void saveBlockTemplate(block.id), {
          title: 'Lưu Block này (kèm các con) vào Mẫu của tôi',
        })}
      {objs.length > 1 &&
        btn('Gói vào Block', wrapInBlock, {
          title: 'Gói các đối tượng đang chọn vào một Block (Ctrl Alt G)',
        })}
      <span className="quickbar__sep" />
      {btn('Nhân đôi', () => duplicateSelection(), {
        title: 'Nhân đôi (Ctrl D, hoặc giữ Alt rồi kéo)',
      })}
      {btn(allLocked ? 'Mở khóa' : 'Khóa', () => void setProps(ids, { locked: !allLocked }), {
        pressed: allLocked,
        title: 'Khóa vị trí và kích thước',
      })}
      {btn('Xóa đối tượng', () => void deleteSelection(), { danger: true, title: 'Xóa (Delete)' })}
    </div>
  );
}
