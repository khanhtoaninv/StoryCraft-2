// Panel theo ngữ cảnh (SPEC §8.5): chỉ hiện thuộc tính của thứ đang chọn; thuộc tính không áp dụng thì không hiện.
import { useRef, useSyncExternalStore, type ReactNode } from 'react';
import {
  ancestorIds,
  baseLayer,
  blockDepth,
  childrenOf,
  findObj,
  MAX_BLOCK_DEPTH,
  typeName,
} from '../core/courseOps';
import type { BlockLayout, Layer, Obj, ObjStyle, SizeMode } from '../core/types';
import { LECTURE_ICON_NAMES, LectureIcon } from '../lecture/icons';
import { gapOf, paddingOf } from '../lecture/ObjectView';
import { resolveStyle, textOf, themeDefaults } from '../lecture/style';
import { colorOf, unit } from '../lecture/theme';
import {
  ColorField,
  NumberField,
  OverrideMark,
  Row,
  Section,
  Segmented,
  Switch,
  TextField,
  type Swatch,
} from '../ui/fields';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import {
  alignSelection,
  deleteSelection,
  distributeSelection,
  duplicateSelection,
  groupSelection,
  insertImageFile,
  moveToBlock,
  reorderSelection,
  resetToTheme,
  selectDirect,
  setLayerProps,
  setLayout,
  setProps,
  setSlideSettings,
  setStyle,
  setText,
  ungroupSelection,
  unwrapBlock,
  renameSlide,
  renameLayer,
} from './commands';
import { store, useEditor } from './ctx';
import { geom } from './geom';
import { KIND_ICON, kindVar } from './Sidebar';
import './panel.css';

/** Giá trị chung của nhiều đối tượng; khác nhau thì null (Panel hiện "—"). */
function common<T>(values: T[]): T | null {
  return values.every((v) => v === values[0]) ? values[0] : null;
}
const isFree = (o: Obj) => !o.parent || !!o.free;

function useCtx() {
  const course = useEditor((s) => s.course)!;
  const theme = course.theme;
  const swatches: Swatch[] = Object.entries(theme.tokens.color).map(([name, color]) => ({
    ref: `token:color.${name}`,
    color,
    name,
  }));
  return { course, theme, frame: course.frame, swatches, u: unit(course.frame) };
}

/** Một dòng thuộc tính kiểu: hiện chấm "đã chỉnh riêng" và nút về theme của ô đó (SPEC §7.3). */
function StyleRow({
  objs,
  k,
  label,
  children,
}: {
  objs: Obj[];
  k: keyof ObjStyle & string;
  label: string;
  children: ReactNode;
}) {
  const on = objs.some((o) => o.style?.[k] !== undefined);
  return (
    <Row
      label={label}
      mark={
        <OverrideMark
          on={on}
          name={label}
          onReset={() =>
            setStyle(
              objs.map((o) => o.id),
              { [k]: undefined },
            )
          }
        />
      }
    >
      {children}
    </Row>
  );
}

function StyleFields({ objs }: { objs: Obj[] }) {
  const { course, theme, frame, swatches } = useCtx();
  const ids = objs.map((o) => o.id);
  const type = objs[0].type;
  const eff = (k: keyof ObjStyle & string) =>
    common(
      objs.map(
        (o) => (o.style?.[k] ?? themeDefaults(o, theme, frame)[k]) as string | number | boolean,
      ),
    );
  const color = (k: 'fill' | 'color' | 'borderColor', label: string, allowNone = false) => {
    const v = eff(k) as string | null;
    return (
      <StyleRow objs={objs} k={k} label={label}>
        <ColorField
          label={label}
          value={v}
          shown={v && v !== 'none' ? colorOf(theme, v) : null}
          swatches={swatches}
          allowNone={allowNone}
          onChange={(ref) => setStyle(ids, { [k]: ref })}
        />
      </StyleRow>
    );
  };
  const num = (
    k: 'borderW' | 'radius' | 'opacity' | 'strokeW',
    label: string,
    opts: { step?: number; min?: number; max?: number } = {},
  ) => (
    <StyleRow objs={objs} k={k} label={label}>
      <NumberField
        label={label}
        value={eff(k) as number | null}
        min={opts.min ?? 0}
        max={opts.max ?? 400}
        step={opts.step ?? 1}
        onChange={(v) => setStyle(ids, { [k]: v }, `style:${k}:${ids.join()}`)}
      />
    </StyleRow>
  );
  const shadow = (
    <StyleRow objs={objs} k="shadow" label="Bóng">
      <Segmented
        label="Bóng"
        value={eff('shadow') as string | null}
        options={[
          { value: 'none', label: 'Không' },
          { value: 'soft', label: 'Nhẹ' },
          { value: 'solid', label: 'Đặc' },
        ]}
        onChange={(v) => setStyle(ids, { shadow: v })}
      />
    </StyleRow>
  );
  const box = (
    <>
      {color('fill', 'Nền', true)}
      {num('borderW', 'Viền')}
      {(eff('borderW') as number | null) !== 0 && color('borderColor', 'Màu viền')}
      {num('radius', 'Bo góc')}
      {shadow}
    </>
  );
  const hasText = type === 'text' || type === 'button';
  const size = eff('size');
  const resolved = objs.map((o) => resolveStyle(o, theme, frame));
  return (
    <>
      {hasText && (
        <>
          <StyleRow objs={objs} k="size" label="Cỡ chữ">
            <Segmented
              label="Cỡ chữ"
              value={typeof size === 'string' ? size : null}
              options={['S', 'M', 'L', 'XL'].map((v) => ({ value: v, label: v }))}
              onChange={(v) => setStyle(ids, { size: v as ObjStyle['size'] })}
            />
          </StyleRow>
          <Row label="Cỡ riêng">
            <NumberField
              label="Cỡ chữ riêng"
              value={common(resolved.map((r) => Math.round(r.fontSize)))}
              min={6}
              max={600}
              suffix="px"
              onChange={(v) => setStyle(ids, { size: v }, `style:size:${ids.join()}`)}
            />
          </Row>
          {resolved.some((r) => r.small) && (
            <p className="pn-warn" data-testid="small-text-warn">
              <Icon name="warn" /> Chữ nhỏ hơn ngưỡng chiếu (24 px ở khung 1080).
            </p>
          )}
          {color('color', 'Màu chữ')}
          <Row label="Kiểu chữ">
            {(['bold', 'italic', 'underline'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="ui-btn ui-btn--line pn-toggle"
                aria-pressed={eff(k) === true}
                aria-label={{ bold: 'Đậm', italic: 'Nghiêng', underline: 'Gạch chân' }[k]}
                title={{ bold: 'Đậm', italic: 'Nghiêng', underline: 'Gạch chân' }[k]}
                onClick={() => setStyle(ids, { [k]: eff(k) === true ? undefined : true })}
              >
                {{ bold: 'B', italic: 'I', underline: 'U' }[k]}
              </button>
            ))}
          </Row>
          <StyleRow objs={objs} k="align" label="Căn ngang">
            <Segmented
              label="Căn ngang"
              value={eff('align') as string | null}
              options={[
                { value: 'left', label: 'Trái' },
                { value: 'center', label: 'Giữa' },
                { value: 'right', label: 'Phải' },
              ]}
              onChange={(v) => setStyle(ids, { align: v as ObjStyle['align'] })}
            />
          </StyleRow>
          <StyleRow objs={objs} k="valign" label="Căn dọc">
            <Segmented
              label="Căn dọc"
              value={eff('valign') as string | null}
              options={[
                { value: 'top', label: 'Trên' },
                { value: 'middle', label: 'Giữa' },
                { value: 'bottom', label: 'Dưới' },
              ]}
              onChange={(v) => setStyle(ids, { valign: v as ObjStyle['valign'] })}
            />
          </StyleRow>
          {type === 'text' && objs.every(isFree) && (
            <StyleRow objs={objs} k="fit" label="Khung">
              <Segmented
                label="Khung theo chữ"
                value={eff('fit') as string | null}
                options={[
                  { value: 'fixed', label: 'Cố định' },
                  { value: 'height', label: 'Khít cao' },
                  { value: 'width', label: 'Khít rộng' },
                ]}
                onChange={(v) => setStyle(ids, { fit: v as ObjStyle['fit'] })}
              />
            </StyleRow>
          )}
          {box}
        </>
      )}
      {type === 'image' && (
        <>
          <Row label="Loại">
            <Segmented
              label="Loại hình"
              value={common(objs.map((o) => o.img?.items?.[0]?.kind ?? 'color'))}
              options={[
                { value: 'color', label: 'Màu đặc' },
                { value: 'image', label: 'Ảnh' },
                { value: 'sample', label: 'Ảnh mẫu' },
              ]}
              onChange={(v) =>
                objs.forEach((o) =>
                  setProps([o.id], {
                    img: { ...o.img, items: [{ ...(o.img?.items?.[0] ?? {}), kind: v }] },
                  }),
                )
              }
            />
          </Row>
          <Row label="Dạng">
            <Segmented
              label="Dạng hình"
              value={common(objs.map((o) => o.img?.items?.[0]?.shape ?? 'rect'))}
              options={[
                { value: 'rect', label: 'Chữ nhật' },
                { value: 'circle', label: 'Tròn' },
              ]}
              onChange={(v) =>
                objs.forEach((o) =>
                  setProps([o.id], {
                    img: {
                      ...o.img,
                      items: [{ kind: 'color', ...(o.img?.items?.[0] ?? {}), shape: v }],
                    },
                  }),
                )
              }
            />
          </Row>
          {common(objs.map((o) => o.img?.items?.[0]?.kind ?? 'color')) === 'color' &&
            color('fill', 'Màu')}
          {num('borderW', 'Viền')}
          {(eff('borderW') as number | null) !== 0 && color('borderColor', 'Màu viền')}
          {num('radius', 'Bo góc')}
          {shadow}
        </>
      )}
      {type === 'line' && (
        <>
          {color('color', 'Màu nét')}
          {num('strokeW', 'Độ dày', { min: 1, max: 200 })}
          <StyleRow objs={objs} k="cap" label="Đầu nét">
            <Segmented
              label="Đầu nét"
              value={eff('cap') as string | null}
              options={[
                { value: 'round', label: 'Tròn' },
                { value: 'butt', label: 'Vuông' },
              ]}
              onChange={(v) => setStyle(ids, { cap: v as ObjStyle['cap'] })}
            />
          </StyleRow>
        </>
      )}
      {type === 'backdrop' && color('fill', 'Màu')}
      {(type === 'icon' || type === 'audio' || type === 'video') && color('color', 'Màu')}
      {type === 'icon' && (
        <Row label="Biểu tượng">
          <div className="pn-icons" data-lecture="icons" style={{ color: resolved[0].color }}>
            {LECTURE_ICON_NAMES.map((n) => (
              <button
                key={n}
                type="button"
                className="pn-iconbtn"
                aria-label={`Biểu tượng ${n}`}
                aria-pressed={objs.every((o) => o.config?.icon === n)}
                onClick={() =>
                  objs.forEach((o) => setProps([o.id], { config: { ...o.config, icon: n } }))
                }
              >
                <LectureIcon name={n} />
              </button>
            ))}
          </div>
        </Row>
      )}
      {type === 'hotspot' && (
        <Row label="Dạng">
          <Segmented
            label="Dạng vùng bấm"
            value={common(objs.map((o) => String(o.config?.shape ?? 'rect')))}
            options={[
              { value: 'rect', label: 'Chữ nhật' },
              { value: 'circle', label: 'Tròn' },
            ]}
            onChange={(v) =>
              objs.forEach((o) => setProps([o.id], { config: { ...o.config, shape: v } }))
            }
          />
        </Row>
      )}
      {type === 'block' && box}
      {type !== 'hotspot' && type !== 'block' && num('opacity', 'Độ đậm', { step: 0.05, max: 1 })}
      <span hidden>{course.id}</span>
    </>
  );
}

const SIZE_OPTS: { value: SizeMode; label: string }[] = [
  { value: 'fixed', label: 'Cố định' },
  { value: 'fill', label: 'Lấp đầy' },
  { value: 'hug', label: 'Vừa ND' },
];

function Geometry({ objs }: { objs: Obj[] }) {
  useSyncExternalStore(geom.subscribe, geom.version);
  const ids = objs.map((o) => o.id);
  const free = objs.every(isFree);
  const inBlock = objs.every((o) => !!o.parent);
  const key = ids.join();
  const set = (k: 'x' | 'y' | 'w' | 'h' | 'rot') => (v: number) =>
    setProps(ids, { [k]: v }, `geo:${k}:${key}`);
  const measured = (k: 'x' | 'y' | 'w' | 'h') =>
    common(objs.map((o) => Math.round(geom.get(o.id)?.[k] ?? o[k])));
  const sizing = (axis: 'w' | 'h') => (v: SizeMode) =>
    objs.forEach((o) => {
      const m = geom.get(o.id);
      const patch: Partial<Obj> = { sizing: { ...(o.sizing ?? {}), [axis]: v } };
      if (v === 'fixed' && m) patch[axis] = Math.round(m[axis]);
      setProps([o.id], patch);
    });
  return (
    <>
      {inBlock && (
        <Section title="Trong Block">
          {!free && (
            <>
              <Row label="Rộng">
                <Segmented
                  label="Cỡ rộng trong Block"
                  value={common(objs.map((o) => o.sizing?.w ?? 'fixed'))}
                  options={SIZE_OPTS}
                  onChange={sizing('w')}
                />
              </Row>
              <Row label="Cao">
                <Segmented
                  label="Cỡ cao trong Block"
                  value={common(objs.map((o) => o.sizing?.h ?? 'fixed'))}
                  options={SIZE_OPTS}
                  onChange={sizing('h')}
                />
              </Row>
              <Row label="Căn riêng">
                <Segmented
                  label="Căn riêng"
                  value={common(
                    objs.map((o) => (o.style?.alignSelf as string | undefined) ?? 'auto'),
                  )}
                  options={[
                    { value: 'auto', label: 'Theo Block' },
                    { value: 'start', label: 'Đầu' },
                    { value: 'center', label: 'Giữa' },
                    { value: 'end', label: 'Cuối' },
                  ]}
                  onChange={(v) =>
                    setStyle(ids, {
                      alignSelf: v === 'auto' ? undefined : (v as ObjStyle['alignSelf']),
                    })
                  }
                />
              </Row>
              <Row label="Nhỏ / lớn nhất">
                <NumberField
                  label="Nhỏ nhất"
                  value={common(objs.map((o) => o.sizing?.min ?? 0))}
                  min={0}
                  max={9999}
                  onChange={(v) =>
                    objs.forEach((o) =>
                      setProps([o.id], { sizing: { ...(o.sizing ?? {}), min: v || null } }),
                    )
                  }
                />
                <NumberField
                  label="Lớn nhất"
                  value={common(objs.map((o) => o.sizing?.max ?? 0))}
                  min={0}
                  max={9999}
                  onChange={(v) =>
                    objs.forEach((o) =>
                      setProps([o.id], { sizing: { ...(o.sizing ?? {}), max: v || null } }),
                    )
                  }
                />
              </Row>
            </>
          )}
          <Row label="Tự do">
            <Switch
              label="Tự do trong Block"
              checked={objs.every((o) => !!o.free)}
              onChange={(v) => {
                for (const o of objs) {
                  const m = geom.get(o.id);
                  const p = o.parent ? geom.get(o.parent) : null;
                  if (v && m && p)
                    setProps([o.id], {
                      free: true,
                      x: Math.round(m.x - p.x),
                      y: Math.round(m.y - p.y),
                      w: Math.round(m.w),
                      h: Math.round(m.h),
                    });
                  else if (!v) moveToBlock([o.id], { blockId: o.parent!, index: 9999 });
                }
              }}
            />
          </Row>
        </Section>
      )}
      <Section title={free ? 'Kích thước và vị trí' : 'Vị trí tính được'}>
        <Row label="Vị trí">
          <NumberField
            label="X"
            value={free ? common(objs.map((o) => o.x)) : measured('x')}
            readOnly={!free}
            onChange={set('x')}
          />
          <NumberField
            label="Y"
            value={free ? common(objs.map((o) => o.y)) : measured('y')}
            readOnly={!free}
            onChange={set('y')}
          />
        </Row>
        <Row label="Kích thước">
          <NumberField
            label="W"
            value={free ? common(objs.map((o) => o.w)) : measured('w')}
            readOnly={!free && !objs.every((o) => (o.sizing?.w ?? 'fixed') === 'fixed')}
            min={1}
            onChange={set('w')}
          />
          <NumberField
            label="H"
            value={free ? common(objs.map((o) => o.h)) : measured('h')}
            readOnly={!free && !objs.every((o) => (o.sizing?.h ?? 'fixed') === 'fixed')}
            min={1}
            onChange={set('h')}
          />
        </Row>
        {free && (
          <Row label="Xoay">
            <NumberField
              label="Góc xoay"
              value={common(objs.map((o) => o.rot ?? 0))}
              min={-360}
              max={360}
              suffix="°"
              onChange={set('rot')}
            />
          </Row>
        )}
        <Row label="Ẩn lúc đầu">
          <Switch
            label="Ẩn lúc bắt đầu"
            checked={objs.every((o) => !!o.hidden)}
            onChange={(v) => setProps(ids, { hidden: v })}
          />
        </Row>
        <Row label="Khóa">
          <Switch
            label="Khóa vị trí và kích thước"
            checked={objs.every((o) => !!o.locked)}
            onChange={(v) => setProps(ids, { locked: v })}
          />
        </Row>
      </Section>
    </>
  );
}

function BlockLayoutFields({ block, layer }: { block: Obj; layer: Layer }) {
  const { theme, u } = useCtx();
  const layout = block.layout!;
  const set = (patch: Partial<BlockLayout>, merge?: string) => setLayout(block.id, patch, merge);
  const pad = paddingOf(theme, layout, u);
  const kids = childrenOf(layer, block.id);
  const top = [block.id, ...ancestorIds(layer, block.id)].pop()!;
  const depth = blockDepth(layer, top);
  return (
    <>
      <Section title="Bố cục">
        <Row label="Kiểu">
          <Segmented
            label="Kiểu dàn"
            value={layout.mode}
            options={[
              { value: 'flex', label: 'Flex' },
              { value: 'grid', label: 'Lưới' },
            ]}
            onChange={(v) => set({ mode: v, ...(v === 'grid' && !layout.cols ? { cols: 2 } : {}) })}
          />
        </Row>
        {layout.mode === 'flex' ? (
          <>
            <Row label="Hướng">
              <Segmented
                label="Hướng"
                value={layout.dir ?? 'row'}
                options={[
                  { value: 'row', label: '→ Ngang' },
                  { value: 'column', label: '↓ Dọc' },
                ]}
                onChange={(v) => set({ dir: v })}
              />
            </Row>
            <Row label="Xuống dòng">
              <Switch
                label="Xuống dòng khi hết chỗ"
                checked={!!layout.wrap}
                onChange={(v) => set({ wrap: v })}
              />
            </Row>
          </>
        ) : (
          <Row label="Cột / hàng">
            <NumberField
              label="Số cột"
              value={layout.cols ?? 2}
              min={1}
              max={12}
              onChange={(v) => set({ cols: Math.round(v) })}
            />
            <NumberField
              label="Số hàng"
              value={layout.rows ?? 0}
              min={0}
              max={12}
              onChange={(v) => set({ rows: Math.round(v) || null })}
            />
          </Row>
        )}
        <Row
          label="Khoảng"
          mark={
            <OverrideMark
              on={typeof layout.gap === 'number'}
              name="Khoảng"
              onReset={() => set({ gap: 'token:space.md' })}
            />
          }
        >
          <NumberField
            label="Khoảng cách"
            value={Math.round(gapOf(theme, layout, u))}
            min={0}
            max={400}
            onChange={(v) => set({ gap: v }, `gap:${block.id}`)}
          />
        </Row>
        <Row
          label="Lề"
          mark={
            <OverrideMark
              on={typeof layout.padding !== 'string'}
              name="Lề"
              onReset={() => set({ padding: 'token:space.md' })}
            />
          }
        >
          <NumberField
            label="Lề trong"
            value={common(pad.map(Math.round))}
            min={0}
            max={400}
            onChange={(v) => set({ padding: v }, `padding:${block.id}`)}
          />
        </Row>
        <Row label="Căn chính">
          <Segmented
            label="Căn theo trục chính"
            value={layout.justify ?? 'start'}
            options={[
              { value: 'start', label: 'Đầu' },
              { value: 'center', label: 'Giữa' },
              { value: 'end', label: 'Cuối' },
              { value: 'between', label: 'Giãn' },
              { value: 'around', label: 'Đều' },
            ]}
            onChange={(v) => set({ justify: v })}
          />
        </Row>
        <Row label="Căn phụ">
          <Segmented
            label="Căn theo trục phụ"
            value={layout.align ?? 'stretch'}
            options={[
              { value: 'start', label: 'Đầu' },
              { value: 'center', label: 'Giữa' },
              { value: 'end', label: 'Cuối' },
              { value: 'stretch', label: 'Kéo' },
            ]}
            onChange={(v) => set({ align: v })}
          />
        </Row>
        <Row label="Cắt tràn">
          <Switch
            label="Cắt phần tràn"
            checked={!!block.clip}
            onChange={(v) => setProps([block.id], { clip: v })}
          />
        </Row>
        {depth > MAX_BLOCK_DEPTH && (
          <p className="pn-warn" data-testid="depth-warn">
            <Icon name="warn" /> Block lồng {depth} cấp (nên tối đa {MAX_BLOCK_DEPTH}).
          </p>
        )}
      </Section>
      <Section title={`Con (${kids.length})`}>
        {kids.length === 0 && <p className="empty">Kéo đối tượng vào Block.</p>}
        {kids.map((k, i) => (
          <div key={k.id} className="pn-child" data-testid="block-child">
            <button type="button" className="pn-child__name" onClick={() => selectDirect(k.id)}>
              <span style={{ color: kindVar(k.type) }}>
                <Icon name={KIND_ICON[k.type]} />
              </span>
              {k.name}
              {k.free ? ' (tự do)' : ''}
            </button>
            <IconButton
              icon="up"
              label={`Đưa ${k.name} lên trước`}
              disabled={i === 0}
              onClick={() => {
                selectDirect(k.id);
                reorderSelection('down');
                selectDirect(block.id);
              }}
            />
            <IconButton
              icon="down"
              label={`Đưa ${k.name} ra sau`}
              disabled={i === kids.length - 1}
              onClick={() => {
                selectDirect(k.id);
                reorderSelection('up');
                selectDirect(block.id);
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          onClick={() => unwrapBlock(block.id)}
        >
          Bỏ Block (giữ con)
        </button>
      </Section>
    </>
  );
}

function Content({ o }: { o: Obj }) {
  const file = useRef<HTMLInputElement>(null);
  if (o.type === 'text' || o.type === 'button') {
    return (
      <Section title="Nội dung">
        <textarea
          key={`${o.id}:${textOf(o)}`}
          className="ui-input pn-text"
          aria-label="Chữ"
          defaultValue={textOf(o)}
          rows={3}
          onBlur={(e) => setText(o.id, e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        />
      </Section>
    );
  }
  if (o.type === 'image' && (o.img?.items?.[0]?.kind ?? 'color') === 'image') {
    return (
      <Section title="Nội dung">
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => {
              const s = store.getState();
              const assetId = `a_${Date.now().toString(36)}`;
              store.edit('Đổi ảnh', (d) => {
                d.library[assetId] = { name: f.name, type: 'image', src: String(reader.result) };
                for (const sc of d.scenes)
                  for (const sl of sc.slides)
                    for (const l of sl.layers) {
                      if (l.id !== s.layerId) continue;
                      const t = l.objects.find((x) => x.id === o.id);
                      if (t)
                        t.img = {
                          ...t.img,
                          items: [
                            {
                              ...(t.img?.items?.[0] ?? {}),
                              kind: 'image',
                              src: `asset:${assetId}`,
                            },
                          ],
                        };
                    }
              });
            };
            reader.readAsDataURL(f);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          onClick={() => file.current?.click()}
        >
          Tải ảnh lên…
        </button>
      </Section>
    );
  }
  return null;
}
void insertImageFile;

function Actions({ multi }: { multi: boolean }) {
  return (
    <Section title="Thứ tự và thao tác">
      <Row label="Thứ tự">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => reorderSelection('top')}
        >
          Trên cùng
        </button>
        <IconButton icon="up" label="Lên một bậc" onClick={() => reorderSelection('up')} />
        <IconButton icon="down" label="Xuống một bậc" onClick={() => reorderSelection('down')} />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => reorderSelection('bottom')}
        >
          Dưới cùng
        </button>
      </Row>
      {multi && (
        <Row label="Nhóm">
          <button type="button" className="ui-btn ui-btn--line" onClick={groupSelection}>
            Nhóm lại
          </button>
          <button type="button" className="ui-btn ui-btn--line" onClick={ungroupSelection}>
            Bỏ nhóm
          </button>
        </Row>
      )}
      <Row label="Thao tác">
        <button type="button" className="ui-btn ui-btn--line" onClick={duplicateSelection}>
          Nhân bản
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-danger"
          onClick={() => void deleteSelection()}
        >
          Xóa
        </button>
      </Row>
    </Section>
  );
}

function Crumbs({ layer, obj }: { layer: Layer; obj: Obj | null }) {
  const slide = store.slide;
  const chain = obj
    ? [...ancestorIds(layer, obj.id)].reverse().map((id) => findObj(layer, id)!)
    : [];
  return (
    <nav className="panel__crumb" aria-label="Đường dẫn cấp chọn" data-testid="breadcrumb">
      <button type="button" onClick={() => store.gotoLayer(baseLayer(slide).id)}>
        {slide.name}
      </button>
      <span aria-hidden="true">›</span>
      <button type="button" onClick={() => store.select([], { scope: null, groupScope: null })}>
        {layer.name}
      </button>
      {chain.map((b) => (
        <span key={b.id} className="panel__crumbpart">
          <span aria-hidden="true">›</span>
          <button type="button" onClick={() => selectDirect(b.id)}>
            {b.name}
          </button>
        </span>
      ))}
      {obj && (
        <span className="panel__crumbpart">
          <span aria-hidden="true">›</span>
          <b aria-current="true">{obj.name}</b>
        </span>
      )}
    </nav>
  );
}

function SlidePanel({ layer }: { layer: Layer }) {
  const { theme, swatches } = useCtx();
  const slide = store.slide;
  const s = slide.settings ?? {};
  return (
    <>
      <div className="pn-head">
        <Icon name="layers" />
        <TextField
          label="Tên slide"
          value={slide.name}
          onChange={(v) => v.trim() && renameSlide(slide.id, v.trim())}
        />
      </div>
      <Section title="Slide">
        <Row label="Chuyển slide">
          <select
            className="ui-input"
            aria-label="Hiệu ứng chuyển slide"
            value={s.transition ?? 'none'}
            onChange={(e) => setSlideSettings({ transition: e.target.value as 'none' })}
          >
            {[
              ['none', 'Không'],
              ['fade', 'Mờ dần'],
              ['slide', 'Trượt'],
              ['up', 'Lên'],
              ['zoom', 'Phóng'],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Khi quay lại">
          <Segmented
            label="Khi quay lại slide"
            value={s.onRevisit ?? 'reset'}
            options={[
              { value: 'reset', label: 'Đặt lại' },
              { value: 'keep', label: 'Giữ nguyên' },
            ]}
            onChange={(v) => setSlideSettings({ onRevisit: v })}
          />
        </Row>
      </Section>
      <Section title="Nền">
        <Row
          label="Màu nền"
          mark={
            <OverrideMark
              on={layer.bg?.color !== 'token:color.paper'}
              name="Màu nền"
              onReset={() =>
                setLayerProps(layer.id, (l) => {
                  l.bg = { ...(l.bg ?? {}), color: 'token:color.paper' };
                })
              }
            />
          }
        >
          <ColorField
            label="Màu nền"
            value={layer.bg?.color ?? null}
            shown={colorOf(theme, layer.bg?.color, 'paper')}
            swatches={swatches}
            onChange={(ref) =>
              setLayerProps(layer.id, (l) => {
                l.bg = { ...(l.bg ?? {}), color: ref };
              })
            }
          />
        </Row>
      </Section>
    </>
  );
}

function LayerPanel({ layer }: { layer: Layer }) {
  const { theme, swatches } = useCtx();
  const p = layer.props ?? {};
  const prop = (k: keyof NonNullable<Layer['props']>, label: string) => (
    <Row label={label}>
      <Switch
        label={label}
        checked={!!p[k]}
        onChange={(v) =>
          setLayerProps(layer.id, (l) => {
            l.props = { ...(l.props ?? {}), [k]: v };
          })
        }
      />
    </Row>
  );
  const owner = layer.owner
    ? store.slide.layers.flatMap((l) => l.objects).find((o) => o.id === layer.owner)
    : null;
  const KIND = {
    normal: 'Thường',
    audio: 'Audio',
    video: 'Video',
    gallery: 'Ảnh',
    link: 'Link',
    lesson: 'Bài học',
  };
  return (
    <>
      <div className="pn-head">
        <Icon name="layers" />
        <TextField
          label="Tên layer"
          value={layer.name}
          onChange={(v) => v.trim() && renameLayer(layer.id, v.trim())}
        />
      </div>
      <Section title="Layer">
        <Row label="Loại">
          <span className="pn-static">{KIND[layer.kind]}</span>
        </Row>
        {owner && (
          <Row label="Sở hữu bởi">
            <span className="pn-static">{owner.name}</span>
          </Row>
        )}
        {layer.kind === 'lesson' && (
          <p className="empty">Menu, Task và ghi chú của Layer Bài học sẽ soạn được ở mốc 7.</p>
        )}
      </Section>
      <Section title="Nền">
        <Row label="Màu">
          <ColorField
            label="Màu nền layer"
            value={layer.bg?.color ?? null}
            shown={colorOf(theme, layer.bg?.color, 'overlay')}
            swatches={swatches}
            onChange={(ref) =>
              setLayerProps(layer.id, (l) => {
                l.bg = { ...(l.bg ?? {}), color: ref };
              })
            }
          />
        </Row>
        <Row label="Độ đậm">
          <NumberField
            label="Độ đậm nền"
            value={layer.bg?.opacity ?? 1}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) =>
              setLayerProps(
                layer.id,
                (l) => {
                  l.bg = { ...(l.bg ?? {}), opacity: v };
                },
                `layerbg:${layer.id}`,
              )
            }
          />
        </Row>
      </Section>
      <Section title="Thuộc tính">
        {prop('hideOthers', 'Ẩn layer khác')}
        {prop('blockBelow', 'Chặn bấm dưới')}
        {prop('closeButton', 'Nút ✕')}
        {prop('pauseBase', 'Tạm dừng nền')}
      </Section>
    </>
  );
}

export function Panel({ width }: { width: number }) {
  const sel = useEditor((s) => s.sel);
  useEditor((s) => s.course);
  useEditor((s) => s.layerId);
  const layer = store.layer;
  const objs = sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  const one = objs.length === 1 ? objs[0] : null;
  const sameType = objs.length > 0 && objs.every((o) => o.type === objs[0].type);
  const grouped = objs.length > 1 && objs.every((o) => o.group && o.group === objs[0].group);
  const hasOverride = objs.some(
    (o) => o.style && Object.keys(o.style).some((k) => k !== 'alignSelf'),
  );

  return (
    <aside className="panel" style={{ width }} data-testid="panel">
      <Crumbs layer={layer} obj={one} />
      {objs.length === 0 &&
        (layer.base ? <SlidePanel layer={layer} /> : <LayerPanel layer={layer} />)}
      {objs.length > 0 && (
        <>
          <div className="pn-head" data-testid="panel-head">
            {one ? (
              <>
                <span className="pn-dot" style={{ background: kindVar(one.type) }} />
                <span style={{ color: kindVar(one.type) }} title={typeName(one.type)}>
                  <Icon name={KIND_ICON[one.type]} />
                </span>
                <span className="pn-kind">{typeName(one.type)}</span>
                <TextField
                  label="Tên đối tượng"
                  value={one.name}
                  onChange={(v) => v.trim() && setProps([one.id], { name: v.trim() })}
                />
              </>
            ) : (
              <b className="pn-count" data-testid="sel-count">
                {grouped ? `Nhóm · ${objs.length} đối tượng` : `${objs.length} đối tượng`}
              </b>
            )}
            <IconButton
              icon="reset"
              label="Về theme"
              disabled={!hasOverride}
              onClick={() => void resetToTheme(objs.map((o) => o.id))}
            />
          </div>
          {!one && (
            <Section title="Căn và chia đều">
              <div className="pn-aligns">
                {(
                  [
                    ['left', 'alignLeft', 'Căn trái'],
                    ['hcenter', 'alignHCenter', 'Căn giữa ngang'],
                    ['right', 'alignRight', 'Căn phải'],
                    ['top', 'alignTop', 'Căn trên'],
                    ['vcenter', 'alignVCenter', 'Căn giữa dọc'],
                    ['bottom', 'alignBottom', 'Căn dưới'],
                  ] as const
                ).map(([m, icon, label]) => (
                  <IconButton key={m} icon={icon} label={label} onClick={() => alignSelection(m)} />
                ))}
                <IconButton
                  icon="distH"
                  label="Chia đều ngang"
                  disabled={objs.length < 3}
                  onClick={() => distributeSelection('h')}
                />
                <IconButton
                  icon="distV"
                  label="Chia đều dọc"
                  disabled={objs.length < 3}
                  onClick={() => distributeSelection('v')}
                />
              </div>
            </Section>
          )}
          <Geometry objs={objs} />
          {one?.type === 'block' && <BlockLayoutFields block={one} layer={layer} />}
          {sameType && (
            <Section
              title={objs[0].type === 'block' ? 'Kiểu' : 'Định dạng'}
              defaultOpen={objs[0].type !== 'block'}
            >
              <StyleFields objs={objs} />
            </Section>
          )}
          {one && <Content o={one} />}
          <Actions multi={!one} />
        </>
      )}
    </aside>
  );
}
