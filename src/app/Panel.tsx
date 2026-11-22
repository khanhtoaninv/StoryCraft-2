// Panel theo ngữ cảnh (SPEC §8.5): chỉ hiện thuộc tính của thứ đang chọn; thuộc tính không áp dụng thì không hiện.
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  ancestorIds,
  baseLayer,
  blockDepth,
  childrenOf,
  findObj,
  isFrameImage,
  lessonOf,
  MAX_BLOCK_DEPTH,
  RATIOS,
  rootBlockOf,
  zoomBlocksOf,
  typeName,
} from '../core/courseOps';
import { ROOT_PRESETS, rootPanes, rootPresetOf } from '../core/taskLayout';
import { setRootLayout, swapPanes } from './taskOps';
import { autoBorder, autoRadius, shortSide } from '../core/autoStyle';
import { draftLayer } from '../core/store';
import { MAX_ITEMS } from '../core/types';
import type {
  BlockLayout,
  ImageItem,
  ImageRatio,
  Layer,
  Obj,
  ObjStyle,
  Ratio,
  SizeMode,
  Sizing,
} from '../core/types';
import { LECTURE_ICON_NAMES, LectureIcon } from '../lecture/icons';
import { gapOf, paddingOf } from '../lecture/ObjectView';
import { isRich, plainText } from '../lecture/rich';
import {
  contentAt,
  contentsOf,
  ownStyle,
  AUTO,
  resolveStyle,
  SYNC_KEYS,
  themeDefaults,
} from '../lecture/style';
import { isHex, shadowFor } from '../core/autoColor';
import { colorOf, unit } from '../lecture/theme';
import {
  CheckField,
  ColorField,
  IconRow,
  NumberField,
  OverrideMark,
  Row,
  Section,
  Segmented,
  Switch,
  TextField,
  SectionGroup,
} from '../ui/fields';
import { Icon } from '../ui/Icon';
import { confirmDialog } from '../ui/overlay';
import { IconButton } from '../ui/IconButton';
import { QUIZ_OBJ_TYPES } from '../lecture/card/quiz';
import { CARD_SOUND } from '../core/cardParts';
import { layerKind, layerRevisit, type LayerSection } from '../core/layerKinds';
import { sceneList, sceneOf } from '../lecture/Scene';
import {
  LessonActions,
  LessonSections,
  MoveToTask,
  RootBlockNote,
  PresetGlyph,
  TaskSections,
} from './PanelLesson';
import {
  syncLookWithFirst,
  addImageItem,
  addTextContent,
  alignSelection,
  deleteSelection,
  distributeSelection,
  matchLook,
  matchSize,
  duplicateSelection,
  groupSelection,
  importAsset,
  addBlockChild,
  addChildLabel,
  addGridLine,
  BLOCK_SPACING,
  BUTTON_SIZES,
  changeRatio,
  fillBlockKids,
  gridRows,
  resetScopeToTheme,
  syncTextSizes,
  textSizeMismatch,
  setGridSize,
  padLinked,
  removeImageItem,
  removeTextContent,
  renameGroup,
  renameLayer,
  renameSlide,
  reorderSelection,
  resetToTheme,
  saveBlockTemplate,
  selectDirect,
  taskRootId,
  setImageItem,
  setImageRatio,
  setBlockMode,
  setImageShape,
  setLayerProps,
  setFreeInBlock,
  setButtonSize,
  setLayout,
  setPadLinked,
  setProps,
  setSlideSettings,
  setStyle,
  setText,
  showItem,
  ungroupSelection,
  unwrapBlock,
  editObj,
} from './commands';
import { store, useEditor } from './ctx';
import { geom } from './geom';
import { cardLevel } from './cardLevel';
import { CardPanel, CardSubPanel, QuizObjPanel } from './PanelCard';
import { TemplateContentSection } from './PanelSlots';
import { FreeQuizPanel } from './PanelFreeQuiz';
import { AssetName, assetName, attachAsset, FileButton, useCtx } from './panelKit';
import { NoteSection } from './PanelNote';
import { ScriptSection } from './PanelScript';
import { TypeSection } from './PanelType';
import { NormalizeButton } from './NormalizeText';
import { confirmReplaceAudio, removeAudioSrc, SpeechSection } from './PanelSpeech';
import {
  FxSection,
  LayerBoxFields,
  LayerMediaFields,
  ObjectTriggers,
  QuickActions,
  SlideTriggers,
  SoundSection,
  SourceTriggers,
  StateSection,
  ToolsSection,
  VarsSection,
} from './PanelInteract';
import { KIND_ICON, kindVar } from './Sidebar';
import './panel.css';
import {
  isTypeRole,
  nearestRole,
  ROLE_LABEL,
  roleSize,
  TYPE_ROLES,
  typeOf,
} from '../core/typeScale';

/** Giá trị chung của nhiều đối tượng; khác nhau thì null (Panel hiện "—"). */
function common<T>(values: T[]): T | null {
  return values.every((v) => v === values[0]) ? values[0] : null;
}
const isFree = (o: Obj) => !o.parent || !!o.free;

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
  const shownMap = useEditor((s) => s.shown);
  const on = objs.some((o) => ownStyle(o, shownMap[o.id] ?? 0)?.[k] !== undefined);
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

const SHADOW_OPTS = [
  { value: 'none', label: 'Không', title: 'Không bóng', icon: 'shadowNone' as const },
  { value: 'soft', label: 'Nhẹ', title: 'Bóng nhẹ', icon: 'shadowSoft' as const },
  { value: 'solid', label: 'Đặc', title: 'Bóng đặc', icon: 'shadowSolid' as const },
];

/** Cỡ sẵn (đơn vị logic, khung 1920 × 1080). Icon, Audio: vuông XS 48, S 64, M 96, L 128.
 *  Video: chữ nhật 16:9, cao bằng icon (XS 48, S 64, M 96, L 128), rộng theo 16:9 làm tròn:
 *  85 / 114 / 171 / 228 (SPEC §3, bản 1.4). */
const ICON_SIZES: [string, number][] = [
  ['XS', 48],
  ['S', 64],
  ['M', 96],
  ['L', 128],
];
const VIDEO_SIZES = ICON_SIZES;
/** Cỡ (rộng, cao) của một mức theo loại đối tượng; Video: `n` là chiều cao. */
const presetSize = (type: string, n: number): [number, number] =>
  type === 'video' ? [Math.round((n * 16) / 9), n] : [n, n];

/** Ô sổ chọn biểu tượng: hiện biểu tượng đang dùng; bấm thì mở lưới thư viện biểu tượng. */
function IconPicker({
  value,
  color,
  onPick,
}: {
  value: string | null;
  color: string;
  onPick: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="pn-iconpick" ref={ref}>
      <button
        type="button"
        className="pn-iconpick__btn"
        aria-label="Biểu tượng"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-testid="icon-picker"
        onClick={() => setOpen(!open)}
      >
        <span className="pn-iconpick__cur" data-lecture="icons" style={{ color }}>
          {value ? <LectureIcon name={value} /> : '—'}
        </span>
        <span className="pn-iconpick__name">{value ?? 'Nhiều biểu tượng'}</span>
        <Icon name="chevronDown" />
      </button>
      {open && (
        <div className="ui-pop pn-iconpick__pop" role="listbox" aria-label="Thư viện biểu tượng">
          <div className="pn-icons" data-lecture="icons" style={{ color }}>
            {LECTURE_ICON_NAMES.map((n) => (
              <button
                key={n}
                type="button"
                role="option"
                className="pn-iconbtn"
                aria-label={`Biểu tượng ${n}`}
                aria-selected={value === n}
                aria-pressed={value === n}
                onClick={() => {
                  onPick(n);
                  setOpen(false);
                }}
              >
                <LectureIcon name={n} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StyleFields({
  objs,
  part,
  lookExtra,
  fillExtra: fillMore,
}: {
  objs: Obj[];
  /** Hình (bản 7): 'format' = Dạng, Tỉ lệ (mục Định dạng); 'look' = phần Nền của khối đang chọn. */
  part?: 'format' | 'look';
  /** Hàng chèn sau Màu nền (ví dụ hàng Ảnh của khối). */
  lookExtra?: ReactNode;
  /** Phần thêm ở cuối bảng màu nền (ví dụ "Tải ảnh lên"). */
  fillExtra?: ReactNode;
}) {
  const { theme, frame, swatches } = useCtx();
  const shownMap = useEditor((s) => s.shown);
  const ids = objs.map((o) => o.id);
  const type = objs[0].type;
  const at = (o: Obj) => shownMap[o.id] ?? 0;
  const eff = (k: keyof ObjStyle & string) =>
    common(
      objs.map(
        (o) =>
          (ownStyle(o, at(o))?.[k] ?? themeDefaults(o, theme, frame, at(o))[k]) as
            string | number | boolean,
      ),
    );
  /** Giá trị riêng (không tính theme) của một khóa; undefined = theo theme. */
  const ownOf = (k: keyof ObjStyle & string) =>
    common(objs.map((o) => ownStyle(o, at(o))?.[k] as string | undefined));
  /**
   * Auto / Theo theme cho màu viền, bóng, chữ (0.10.32): Auto = suy từ nền của chính khối (được chọn đầu
   * tiên mỗi khi bật); Theo theme = bỏ chỉnh riêng. `shown` của Auto là màu đã suy.
   */
  const autoOf = (k: 'borderColor' | 'shadowColor' | 'color') => {
    const own = ownOf(k);
    const r = resolveStyle(objs[0], theme, frame, at(objs[0]));
    const base = r.fill && isHex(r.fill) ? r.fill : colorOf(theme, 'token:color.card', 'card');
    const shown =
      k === 'shadowColor' ? shadowFor(base) : k === 'borderColor' ? r.borderColor : r.color;
    return {
      isAuto: own === AUTO,
      shown,
      auto: { on: own === AUTO, onPick: () => setStyle(ids, { [k]: AUTO }) },
      theme: { on: own === undefined, onPick: () => setStyle(ids, { [k]: undefined }) },
    };
  };
  const color = (
    k: 'fill' | 'color' | 'borderColor' | 'textStrokeColor',
    label: string,
    allowNone = false,
    extra?: ReactNode,
    withAuto = false,
  ) => {
    const v = eff(k) as string | null;
    const a = withAuto && (k === 'color' || k === 'borderColor') ? autoOf(k) : null;
    return (
      <StyleRow objs={objs} k={k} label={label}>
        <ColorField
          label={label}
          value={a?.isAuto ? AUTO : v}
          shown={a?.isAuto ? a.shown : v && v !== 'none' ? colorOf(theme, v) : null}
          swatches={swatches}
          allowNone={allowNone}
          extra={extra}
          auto={a?.auto}
          theme={a?.theme}
          onChange={(ref) => {
            // Icon chuyển sang "Không nền" (SPEC §3): biểu tượng lấy luôn màu nền đang có để vẫn nhìn rõ.
            if (k === 'fill' && ref === 'none' && type === 'icon') {
              const key = `icon-nofill:${ids.join()}`;
              for (const o of objs) {
                const prev = (o.style?.fill ?? themeDefaults(o, theme, frame, at(o)).fill) as
                  string | undefined;
                setStyle(
                  [o.id],
                  prev && prev !== 'none' ? { fill: 'none', color: prev } : { fill: 'none' },
                  key,
                );
              }
              return;
            }
            setStyle(ids, { [k]: ref });
          }}
        />
      </StyleRow>
    );
  };
  const num = (
    k: 'borderW' | 'radius' | 'opacity' | 'strokeW' | 'textStroke',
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
  /** Màu trong cùng hàng (ô màu gọn: chỉ có ô màu hiện tại, bấm mở bảng màu). */
  const chip = (k: 'borderColor' | 'shadowColor', label: string, fallback: string) => {
    const v = (eff(k) as string | null) || null;
    const a = autoOf(k);
    return (
      <ColorField
        compact
        label={label}
        value={a.isAuto ? AUTO : (v ?? fallback)}
        shown={a.isAuto ? a.shown : colorOf(theme, v ?? fallback)}
        swatches={swatches}
        auto={a.auto}
        theme={a.theme}
        onChange={(ref) => setStyle(ids, { [k]: ref })}
      />
    );
  };
  /**
   * Viền / Bo góc có ô tích (đợt dùng thử A1). Không tích: ô số vô hiệu, vẫn hiện số theo công thức.
   * Tích: đặt số theo công thức (theo cạnh ngắn của từng đối tượng), nhập đè được. Mỗi lần bật / tắt đều
   * về số của công thức. Khối mà theme đã có viền / bo thì ô tích bật sẵn với số của theme.
   */
  const ticked = (k: 'borderW' | 'radius', label: string, auto: (s: number) => number) => {
    const v = eff(k) as number | null;
    const on = objs.some(
      (o) => ((ownStyle(o, at(o))?.[k] ?? themeDefaults(o, theme, frame, at(o))[k]) as number) > 0,
    );
    const formula = common(objs.map((o) => auto(shortSide(o))));
    return (
      <StyleRow objs={objs} k={k} label={label}>
        <CheckField
          label={`Có ${label.toLowerCase()}`}
          checked={on}
          onChange={(c) =>
            objs.forEach((o) =>
              setStyle(
                [o.id],
                k === 'borderW'
                  ? { borderW: c ? auto(shortSide(o)) : 0, ...(c ? { borderColor: AUTO } : {}) }
                  : { [k]: c ? auto(shortSide(o)) : 0 },
              ),
            )
          }
        />
        <NumberField
          label={label}
          value={on ? v : formula}
          min={0}
          max={400}
          disabled={!on}
          onChange={(n) => setStyle(ids, { [k]: n }, `style:${k}:${ids.join()}`)}
        />
        {k === 'borderW' && on && chip('borderColor', 'Màu viền', 'token:color.line')}
      </StyleRow>
    );
  };
  const border = ticked('borderW', 'Viền', autoBorder);
  const radius = ticked('radius', 'Bo góc', autoRadius);
  const shadow = (
    <StyleRow objs={objs} k="shadow" label="Bóng">
      <Segmented
        label="Bóng"
        value={eff('shadow') as string | null}
        options={SHADOW_OPTS}
        onChange={(v) =>
          // Bật bóng từ "không bóng": màu bóng về Auto (suy từ nền).
          setStyle(
            ids,
            v !== 'none' && eff('shadow') === 'none'
              ? { shadow: v, shadowColor: AUTO }
              : { shadow: v },
          )
        }
      />
      {(eff('shadow') as string | null) !== 'none' &&
        chip('shadowColor', 'Màu bóng', 'token:color.ink')}
    </StyleRow>
  );
  /** Ảnh nền của Block (đợt dùng thử B1-05): nằm trong bảng màu Nền. */
  const bgImage =
    type === 'block' && objs.length === 1 ? (eff('fillImage') as string | null) : null;
  const fillExtra = fillMore ? (
    fillMore
  ) : type === 'block' && objs.length === 1 ? (
    <>
      <FileButton
        label="Tải ảnh lên…"
        accept="image/*"
        testId="block-bg-file"
        onFile={(f) =>
          attachAsset(f, 'image', 'Đặt ảnh nền Block', objs[0].id, (d, ref) => {
            d.style = { ...(d.style ?? {}), fillImage: ref };
          })
        }
      />
      {bgImage && (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="block-bg-remove"
          onClick={() => setStyle(ids, { fillImage: undefined })}
        >
          Gỡ ảnh nền ({assetName(bgImage)})
        </button>
      )}
    </>
  ) : undefined;
  const box = (
    <>
      {color('fill', 'Nền', true, fillExtra)}
      {border}
      {radius}
      {shadow}
    </>
  );
  const hasText = type === 'text' || type === 'button';
  const size = eff('size');
  // Thang chữ mới (SPEC §7.5): course có `type` thì Text chọn vai trò thay bậc S–XL.
  const typeScale = typeOf(theme);
  const resolved = objs.map((o) => resolveStyle(o, theme, frame, at(o)));
  return (
    <>
      {hasText && (
        <>
          {typeScale && type === 'text' && (
            <StyleRow objs={objs} k="role" label="Vai trò">
              <select
                className="ui-input"
                aria-label="Vai trò chữ"
                data-testid="text-role"
                value={(eff('role') as string | null) ?? ''}
                onChange={(e) =>
                  setStyle(ids, {
                    role: (e.target.value || undefined) as ObjStyle['role'],
                    // Chọn vai trò = đưa cỡ về thang (SPEC §7.5): bỏ cỡ số riêng.
                    ...(e.target.value && e.target.value !== 'free' ? { size: undefined } : {}),
                  })
                }
              >
                {!eff('role') && (
                  <option value="">
                    {eff('role') === null ? 'Nhiều vai trò' : 'Chưa gán (cỡ cũ)'}
                  </option>
                )}
                {[...TYPE_ROLES, 'free' as const].map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                    {r !== 'free' && typeScale ? ` · ${Math.round(roleSize(typeScale, r))}` : ''}
                  </option>
                ))}
              </select>
            </StyleRow>
          )}
          {typeScale &&
            type === 'text' &&
            objs.length === 1 &&
            !isTypeRole(eff('role')) &&
            eff('role') !== 'free' &&
            (() => {
              // Đợt 28: Text chưa có vai trò (trang tự do, chế độ 3) chỉ được gợi ý vai trò gần nhất, không tự đổi.
              const px = resolved[0].fontSize / unit(frame);
              const near = nearestRole(typeScale, px);
              return (
                <p className="empty" data-testid="role-hint">
                  Cỡ hiện tại {Math.round(px)}: gần vai trò {ROLE_LABEL[near.role]} (
                  {Math.round(near.size)}).{' '}
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="role-hint-apply"
                    onClick={() => setStyle(ids, { role: near.role, size: undefined })}
                  >
                    Áp
                  </button>
                  {px < 24 ? ' Dưới ngưỡng chữ nhỏ 24: khó đọc khi chiếu.' : ''}
                </p>
              );
            })()}
          {!(typeScale && type === 'text' && isTypeRole(eff('role'))) && (
            <StyleRow objs={objs} k="size" label={type === 'button' ? 'Cỡ' : 'Cỡ chữ'}>
              <Segmented
                label={type === 'button' ? 'Cỡ nút' : 'Cỡ chữ'}
                value={typeof size === 'string' ? size : null}
                options={['S', 'M', 'L', 'XL'].map((v) => ({
                  value: v,
                  label: v,
                  title:
                    type === 'button'
                      ? `Nút cỡ ${v}: ${BUTTON_SIZES[v as keyof typeof BUTTON_SIZES].join(' × ')}, chữ cỡ ${v}`
                      : undefined,
                }))}
                onChange={(v) => {
                  if (type !== 'button') return setStyle(ids, { size: v as ObjStyle['size'] });
                  // Nút (đợt dùng thử A9): cỡ S, M, L, XL đổi cả kích thước nút và cỡ chữ.
                  setButtonSize(ids, v as keyof typeof BUTTON_SIZES);
                }}
              />
            </StyleRow>
          )}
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
          {type === 'button' && color('fill', 'Nền', true)}
          {color('color', 'Màu chữ', false, undefined, true)}
          <Row label="Kiểu chữ">
            {(['bold', 'italic', 'underline'] as const).map((k) => {
              const label = { bold: 'Đậm', italic: 'Nghiêng', underline: 'Gạch chân' }[k];
              return (
                <button
                  key={k}
                  type="button"
                  className="ui-btn ui-btn--line pn-toggle"
                  aria-pressed={eff(k) === true}
                  aria-label={label}
                  title={label}
                  onClick={() => setStyle(ids, { [k]: eff(k) === true ? undefined : true })}
                >
                  {{ bold: 'B', italic: 'I', underline: 'U' }[k]}
                </button>
              );
            })}
          </Row>
          <StyleRow objs={objs} k="align" label="Căn ngang">
            <Segmented
              label="Căn ngang"
              value={eff('align') as string | null}
              options={[
                { value: 'left', label: 'Trái', icon: 'textLeft' },
                { value: 'center', label: 'Giữa', icon: 'textCenter' },
                { value: 'right', label: 'Phải', icon: 'textRight' },
              ]}
              onChange={(v) => setStyle(ids, { align: v as ObjStyle['align'] })}
            />
          </StyleRow>
          <StyleRow objs={objs} k="valign" label="Căn dọc">
            <Segmented
              label="Căn dọc"
              value={eff('valign') as string | null}
              options={[
                { value: 'top', label: 'Trên', icon: 'textTop' },
                { value: 'middle', label: 'Giữa', icon: 'textMiddle' },
                { value: 'bottom', label: 'Dưới', icon: 'textBottom' },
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
                  { value: 'fixed', label: 'Cố định', icon: 'boxFixed' },
                  { value: 'height', label: 'Khít cao', icon: 'boxFitH' },
                  { value: 'width', label: 'Khít rộng', icon: 'boxFitW' },
                ]}
                onChange={(v) => setStyle(ids, { fit: v as ObjStyle['fit'] })}
              />
            </StyleRow>
          )}
          {type === 'button' ? (
            <>
              {border}
              {radius}
              {shadow}
            </>
          ) : (
            box
          )}
          {/* Mốc 9 (phương án Y): viền chữ, bóng chữ ít dùng nên gom vào mục gập, mặc định đóng. */}
          <Section title="Hiệu ứng chữ" defaultOpen={false}>
            {num('textStroke', 'Viền chữ', { max: 40 })}
            {(eff('textStroke') as number | null) !== 0 && color('textStrokeColor', 'Màu viền chữ')}
            <StyleRow objs={objs} k="textShadow" label="Bóng chữ">
              <Segmented
                label="Bóng chữ"
                value={eff('textShadow') as string | null}
                options={SHADOW_OPTS}
                onChange={(v) => setStyle(ids, { textShadow: v })}
              />
            </StyleRow>
          </Section>
        </>
      )}
      {type === 'image' && part !== 'look' && (
        <>
          <Row label="Dạng">
            <Segmented
              label="Dạng hình"
              value={common(objs.map((o) => o.img?.shape ?? 'rect'))}
              options={[
                { value: 'rect', label: 'Chữ nhật', icon: 'shapeRect' },
                { value: 'circle', label: 'Tròn', icon: 'shapeCircle' },
              ]}
              onChange={(v) => setImageShape(ids, v as 'rect' | 'circle')}
            />
          </Row>
          <Row label="Tỉ lệ">
            <Segmented
              label="Tỉ lệ hình"
              value={common(objs.map((o) => (o.img?.ratio as ImageRatio | undefined) ?? 'free'))}
              options={[
                { value: 'free', label: 'Tự do' },
                { value: '1:1', label: '1:1' },
                { value: '4:3', label: '4:3' },
                { value: '3:4', label: '3:4' },
                { value: '16:9', label: '16:9' },
              ]}
              onChange={(v) => setImageRatio(ids, v)}
            />
          </Row>
          <Row label="Block">
            <Switch
              label="Chế độ Block: đặt thêm hình, text, icon vào trong khung của Hình"
              checked={objs.every(isFrameImage)}
              onChange={(v) => ids.forEach((id) => void setBlockMode(id, v))}
            />
          </Row>
          {/* Nhiều Hình chọn cùng lúc: phần Nền vẫn chỉnh chung ở đây (một Hình thì nằm trong Nội dung). */}
          {objs.length > 1 && (
            <>
              {color('fill', 'Màu nền')}
              {border}
              {!objs.every((o) => o.img?.shape === 'circle') && radius}
              {shadow}
            </>
          )}
        </>
      )}
      {type === 'image' && part === 'look' && (
        <>
          {color('fill', 'Màu nền', false, fillExtra)}
          {lookExtra}
          {border}
          {!objs.every((o) => o.img?.shape === 'circle') && radius}
          {shadow}
          {num('opacity', 'Độ đậm', { step: 0.05, max: 1 })}
        </>
      )}
      {type === 'line' && (
        <>
          {color('color', 'Màu nét')}
          {num('strokeW', 'Độ dày', { min: 1, max: 9 })}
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
      {(type === 'icon' || type === 'audio' || type === 'video') && (
        <>
          {type !== 'video' && color('color', 'Màu')}
          {type === 'icon' && (
            <Row label="Khung tròn">
              <Switch
                label="Icon trong hình tròn"
                checked={objs.every((o) => o.config?.shape === 'circle')}
                onChange={(v) =>
                  objs.forEach((o) =>
                    setProps([o.id], { config: { ...o.config, shape: v ? 'circle' : undefined } }),
                  )
                }
              />
            </Row>
          )}
          <Row label="Cỡ">
            <Segmented
              label={
                type === 'icon' ? 'Cỡ icon' : type === 'audio' ? 'Cỡ nút Audio' : 'Cỡ nút Video'
              }
              value={
                (type === 'video' ? VIDEO_SIZES : ICON_SIZES).find(([, n]) =>
                  objs.every((o) => {
                    const [w, h] = presetSize(type, n);
                    return o.w === w && o.h === h;
                  }),
                )?.[0] ?? ''
              }
              options={(type === 'video' ? VIDEO_SIZES : ICON_SIZES).map(([id, n]) => {
                const [w, h] = presetSize(type, n);
                return { value: id, label: id, title: `${w} × ${h}` };
              })}
              onChange={(v) => {
                const n = (type === 'video' ? VIDEO_SIZES : ICON_SIZES).find(
                  ([id]) => id === v,
                )![1];
                const [w, h] = presetSize(type, n);
                // Đổi cỡ quanh tâm: không bị lệch chỗ.
                for (const o of objs)
                  setProps([o.id], {
                    w,
                    h,
                    x: Math.round(o.x + (o.w - w) / 2),
                    y: Math.round(o.y + (o.h - h) / 2),
                  });
              }}
            />
          </Row>
          {/* Nền, viền, bóng: chung cho mọi khối (SPEC §3). Audio luôn tròn nên không có Bo góc. */}
          {color('fill', 'Nền', true)}
          {border}
          {type === 'video' || (type === 'icon' && !objs.every((o) => o.config?.shape === 'circle'))
            ? radius
            : null}
          {shadow}
        </>
      )}
      {/* Icon (đợt dùng thử A7): ô sổ hiện biểu tượng đang dùng, bấm mở thư viện. Icon Note không có (A8). */}
      {type === 'icon' && !objs.some((o) => o.config?.note) && (
        <Row label="Biểu tượng">
          <IconPicker
            value={common(objs.map((o) => String(o.config?.icon ?? 'star')))}
            color={resolved[0].color}
            onPick={(n) =>
              objs.forEach((o) => setProps([o.id], { config: { ...o.config, icon: n } }))
            }
          />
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
      {/* Độ đậm hiện luôn (mốc 9, phương án Y); Hình có Độ đậm ở phần Nền của khối. */}
      {type !== 'hotspot' &&
        type !== 'block' &&
        type !== 'image' &&
        num('opacity', 'Độ đậm', { step: 0.05, max: 1 })}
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
  /** Đặt một khóa số của `sizing`; 0 = bỏ (dùng mặc định). */
  const sz = (
    k: keyof Sizing & ('min' | 'max' | 'minH' | 'maxH' | 'wPct' | 'hPct' | 'grow'),
    label: string,
    opts: { max?: number; fallback?: number } = {},
  ) => (
    <NumberField
      label={label}
      value={common(objs.map((o) => o.sizing?.[k] ?? opts.fallback ?? 0))}
      min={0}
      max={opts.max ?? 9999}
      onChange={(v) =>
        objs.forEach((o) =>
          setProps(
            [o.id],
            { sizing: { ...(o.sizing ?? {}), [k]: v || null } },
            `sizing:${k}:${o.id}`,
          ),
        )
      }
    />
  );
  const allFixed = (axis: 'w' | 'h') =>
    objs.every((o) => (o.sizing?.[axis] ?? 'fixed') === 'fixed');
  const anyFill = objs.some((o) => o.sizing?.w === 'fill' || o.sizing?.h === 'fill');
  /** Tỉ lệ khóa của Hình: sửa một chiều thì chiều kia tính theo. */
  const setSize = (k: 'w' | 'h') => (v: number) => {
    const ratios = objs.map(
      (o) =>
        ({ '1:1': 1, '4:3': 4 / 3, '3:4': 3 / 4, '16:9': 16 / 9 })[
          String(o.type === 'image' ? o.img?.ratio : '')
        ] ?? null,
    );
    if (ratios.every((r) => r === null)) return set(k)(v);
    objs.forEach((o, i) => {
      const r = ratios[i];
      const other =
        r === null
          ? {}
          : k === 'w'
            ? { h: Math.max(1, Math.round(v / r)) }
            : { w: Math.max(1, Math.round(v * r)) };
      setProps([o.id], { [k]: v, ...other }, `geo:${k}:${o.id}`);
    });
  };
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
              {(allFixed('w') || allFixed('h')) && (
                <Row label="Cố định theo %">
                  {allFixed('w') && sz('wPct', 'Rộng theo % Block cha', { max: 100 })}
                  {allFixed('h') && sz('hPct', 'Cao theo % Block cha', { max: 100 })}
                </Row>
              )}
              {anyFill && (
                <Row label="Trọng số">
                  {sz('grow', 'Trọng số lấp đầy', { max: 100, fallback: 1 })}
                </Row>
              )}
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
              <Row label="Rộng nhỏ / lớn">
                {sz('min', 'Rộng nhỏ nhất')}
                {sz('max', 'Rộng lớn nhất')}
              </Row>
              <Row label="Cao nhỏ / lớn">
                {sz('minH', 'Cao nhỏ nhất')}
                {sz('maxH', 'Cao lớn nhất')}
              </Row>
            </>
          )}
          <Row label="Tự do">
            <Switch
              label="Tự do trong Block"
              checked={objs.every((o) => !!o.free)}
              onChange={(v) => setFreeInBlock(ids, v)}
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
            readOnly={!free && !(allFixed('w') && objs.every((o) => o.sizing?.wPct == null))}
            min={1}
            onChange={setSize('w')}
          />
          <NumberField
            label="H"
            value={free ? common(objs.map((o) => o.h)) : measured('h')}
            readOnly={!free && !(allFixed('h') && objs.every((o) => o.sizing?.hPct == null))}
            min={1}
            onChange={setSize('h')}
          />
        </Row>
        {free && (
          <Row label="Xoay">
            {/* Đồng bộ 10, A1: icon Reset mờ trước ô Xoay, đưa góc về 0 (ẩn khi đã là 0). */}
            {objs.some((o) => (o.rot ?? 0) !== 0) && (
              <IconButton
                icon="reset"
                label="Đưa về 0°"
                className="pn-reset"
                data-testid="rot-reset"
                onClick={() => setProps(ids, { rot: 0 })}
              />
            )}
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
        {/* Ẩn lúc đầu và Khóa cùng một hàng, dùng ô tích (đợt dùng thử A1, áp mọi khối). */}
        <div className="pn-checks" data-testid="geo-checks">
          <CheckField
            label="Ẩn lúc bắt đầu"
            text="Ẩn lúc đầu"
            checked={objs.every((o) => !!o.hidden)}
            onChange={(v) => setProps(ids, { hidden: v })}
          />
          <CheckField
            label="Khóa vị trí và kích thước"
            text="Khóa"
            checked={objs.every((o) => !!o.locked)}
            onChange={(v) => setProps(ids, { locked: v })}
          />
        </div>
      </Section>
    </>
  );
}

function BlockLayoutFields({ block, layer }: { block: Obj; layer: Layer }) {
  const { theme, u } = useCtx();
  const layout = block.layout!;
  const set = (patch: Partial<BlockLayout>, merge?: string) => setLayout(block.id, patch, merge);
  const pad = paddingOf(theme, layout, u).map(Math.round);
  const kids = childrenOf(layer, block.id);
  const top = [block.id, ...ancestorIds(layer, block.id)].pop()!;
  const depth = blockDepth(layer, top);
  useEditor((s) => s.padLink);
  const linked = padLinked(block);
  const setSide = (i: number) => (v: number) => {
    const next = pad.map((x, k) => (k === i ? v : x));
    set({ padding: next.every((x) => x === next[0]) ? next[0] : next }, `padding:${block.id}:${i}`);
  };
  const atDefault = layout.gap === BLOCK_SPACING.gap && layout.padding === BLOCK_SPACING.padding;
  // Trục chính nằm ngang (flex ngang, hoặc lưới): icon căn vẽ theo đúng hướng.
  const mainRow = layout.mode === 'grid' || (layout.dir ?? 'row') === 'row';
  const sizeOff = textSizeMismatch(block.id);
  // Trong Task: mẫu bố cục áp cho mọi Block con (0.7.32), không riêng Block gốc.
  const inTask = layer.kind === 'task' && block.id !== rootBlockOf(layer)?.id;
  const presetNow = inTask ? rootPresetOf(layer, block.id) : null;
  // Đợt 23: Block cấp 1 / cấp 2 của Task có nút phóng to khi dạy; tắt riêng từng Block được.
  const zoomCan = layer.kind === 'task' && zoomBlocksOf(layer, true).some((b) => b.id === block.id);
  return (
    <>
      {zoomCan && (
        <Row label="Phóng to">
          <Switch
            label="Cho phóng to khi dạy"
            checked={block.config?.zoom !== false}
            onChange={(v) =>
              editObj(block.id, 'Cho phóng to Block', (o) => {
                const c = { ...(o.config ?? {}) };
                if (v) delete c.zoom;
                else c.zoom = false;
                o.config = Object.keys(c).length ? c : undefined;
                if (!o.config) delete o.config;
              })
            }
          />
        </Row>
      )}
      {sizeOff > 0 && (
        <p className="empty" data-testid="text-size-warn">
          {sizeOff} Text trong Block đang lệch cỡ so với chữ cùng vai trò (tiêu đề / nội dung).{' '}
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="text-size-sync"
            onClick={() => syncTextSizes(block.id)}
          >
            Đồng bộ cỡ chữ
          </button>
        </p>
      )}
      {inTask && (
        <Section title="Bố cục Block">
          <div className="pn-presets" role="group" aria-label="Mẫu bố cục Block">
            {ROOT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="ui-btn ui-btn--line pn-preset"
                data-testid="block-preset"
                data-preset={p.id}
                aria-pressed={presetNow === p.id}
                title={p.label}
                aria-label={p.label}
                disabled={store.locked}
                onClick={() => void setRootLayout(layer.id, p.id, block.id)}
              >
                <PresetGlyph id={p.id} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            data-testid="block-swap"
            disabled={store.locked || rootPanes(layer, block.id)?.length !== 2}
            title="Đổi chỗ hai màn (chỉ khi Block có 2 màn)"
            onClick={() => swapPanes(layer.id, block.id)}
          >
            ⇄ Đổi bên
          </button>
        </Section>
      )}
      <Section title="Bố cục">
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="block-fill"
          disabled={store.locked || childrenOf(layer, block.id).filter((o) => !o.free).length < 1}
          title="Các khối con lấp đầy Block mẹ, chia đều; sau đó kéo đường chia trên sân khấu để đổi tỉ lệ"
          onClick={() => fillBlockKids(block.id)}
        >
          ▦ Phủ đầy (kéo chia vùng)
        </button>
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
          <>
            {/* Đổi số cột / hàng thì số ô tự khớp theo (thêm ô trống, bỏ ô thừa có hỏi). */}
            <Row label="Số cột">
              <NumberField
                label="Số cột"
                value={layout.cols ?? 2}
                min={1}
                max={12}
                onChange={(v) => void setGridSize(block.id, v, gridRows(layer, block))}
              />
            </Row>
            <Row label="Số hàng">
              <NumberField
                label="Số hàng"
                value={gridRows(layer, block)}
                min={1}
                max={12}
                onChange={(v) => void setGridSize(block.id, layout.cols ?? 2, v)}
              />
            </Row>
          </>
        )}
        <Row
          label="Khoảng"
          mark={
            <OverrideMark
              on={layout.gap !== BLOCK_SPACING.gap}
              name="Khoảng"
              onReset={() => set({ gap: BLOCK_SPACING.gap })}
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
              on={layout.padding !== BLOCK_SPACING.padding}
              name="Lề"
              onReset={() => set({ padding: BLOCK_SPACING.padding })}
            />
          }
        >
          <NumberField
            label="Lề trong"
            value={common(pad)}
            min={0}
            max={400}
            onChange={(v) => set({ padding: v }, `padding:${block.id}`)}
          />
          {/* Liên kết bật: đổi một cạnh thì cả bốn cạnh đổi theo. Tắt: chỉnh từng cạnh. */}
          <IconButton
            icon={linked ? 'link' : 'unlink'}
            label="Liên kết bốn cạnh lề"
            pressed={linked}
            data-testid="pad-link"
            onClick={() => setPadLinked(block.id, !linked)}
          />
        </Row>
        {!linked && (
          <>
            <Row label="Trên / phải">
              <NumberField label="Lề trên" value={pad[0]} min={0} max={400} onChange={setSide(0)} />
              <NumberField label="Lề phải" value={pad[1]} min={0} max={400} onChange={setSide(1)} />
            </Row>
            <Row label="Dưới / trái">
              <NumberField label="Lề dưới" value={pad[2]} min={0} max={400} onChange={setSide(2)} />
              <NumberField label="Lề trái" value={pad[3]} min={0} max={400} onChange={setSide(3)} />
            </Row>
          </>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          disabled={atDefault}
          title="Đưa khoảng cách và lề về thông số gốc của Block"
          data-testid="spacing-reset"
          onClick={() => set({ ...BLOCK_SPACING })}
        >
          Đặt lại khoảng cách và lề
        </button>
        <Row label="Căn chính">
          <Segmented
            label="Căn theo trục chính"
            value={layout.justify ?? 'start'}
            options={[
              { value: 'start', label: 'Đầu', icon: mainRow ? 'alignLeft' : 'alignTop' },
              { value: 'center', label: 'Giữa', icon: mainRow ? 'alignHCenter' : 'alignVCenter' },
              { value: 'end', label: 'Cuối', icon: mainRow ? 'alignRight' : 'alignBottom' },
              {
                value: 'between',
                label: 'Giãn',
                title: 'Giãn: con đầu và con cuối sát mép, khoảng giữa chia đều',
                icon: mainRow ? 'distH' : 'distV',
              },
              {
                value: 'around',
                label: 'Đều',
                title: 'Đều: khoảng trống chia đều quanh mỗi con',
                icon: mainRow ? 'aroundH' : 'aroundV',
              },
            ]}
            onChange={(v) => set({ justify: v })}
          />
        </Row>
        <Row label="Căn phụ">
          <Segmented
            label="Căn theo trục phụ"
            value={layout.align ?? 'stretch'}
            options={[
              { value: 'start', label: 'Đầu', icon: mainRow ? 'alignTop' : 'alignLeft' },
              { value: 'center', label: 'Giữa', icon: mainRow ? 'alignVCenter' : 'alignHCenter' },
              { value: 'end', label: 'Cuối', icon: mainRow ? 'alignBottom' : 'alignRight' },
              {
                value: 'stretch',
                label: 'Kéo',
                title: 'Kéo: con giãn hết chiều phụ',
                icon: mainRow ? 'stretchV' : 'stretchH',
              },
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
        {layout.mode === 'grid' ? (
          <Row label="Thêm">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              title="Thêm một hàng ô trống vào cuối lưới"
              onClick={() => void addGridLine(block.id, 'row')}
            >
              + Thêm hàng
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              title="Thêm một cột ô trống vào bên phải lưới"
              onClick={() => void addGridLine(block.id, 'col')}
            >
              + Thêm cột
            </button>
          </Row>
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            title="Thêm vào cuối Block: nhân đôi con cuối cùng (Block trống thì thêm một Block con)"
            onClick={() => addBlockChild(block.id)}
          >
            + {addChildLabel(block)}
          </button>
        )}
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
      <Section title="Mẫu của tôi">
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="save-block-template"
          title="Lưu Block này (kèm các con) để chèn lại từ nút Block trên thanh công cụ"
          onClick={() => void saveBlockTemplate(block.id)}
        >
          Lưu vào Mẫu của tôi…
        </button>
      </Section>
    </>
  );
}

/**
 * Danh sách nội dung / hình của đối tượng nhiều nội dung: chọn cái đang hiện khi soạn, thêm, xóa (tối đa 12).
 * Có từ hai cái thì có bộ chuyển ‹ Hình x / n › (SPEC §3, bản 1.4): chuyển tới đâu thì màn thao tác hiện
 * cái đó và dòng dưới ghi âm của nó (mục Âm thanh đánh dấu cùng âm).
 */
function ItemList({
  label,
  count,
  shown,
  name,
  onShow,
  onAdd,
  onRemove,
}: {
  label: string;
  count: number;
  shown: number;
  name: (i: number) => string;
  onShow: (i: number) => void;
  onAdd: () => void;
  onRemove: (i: number) => void;
}) {
  return (
    <>
      {/* Đợt dùng thử A1: bộ chuyển ‹ Text x/y › và dãy [Text 1] × [Text 2] nằm trên cùng của mục. */}
      <div
        className="pn-stepper"
        data-testid="item-stepper"
        role="group"
        aria-label={`Chuyển ${label.toLowerCase()}`}
      >
        <IconButton
          icon="chevronLeft"
          label={`${label} trước`}
          disabled={shown <= 0}
          onClick={() => onShow(shown - 1)}
        />
        <span className="pn-stepper__label" data-testid="item-stepper-label">
          {label} {shown + 1}/{count}
        </span>
        <IconButton
          icon="chevronRight"
          label={`${label} sau`}
          disabled={shown >= count - 1}
          onClick={() => onShow(shown + 1)}
        />
      </div>
      <div className="pn-items" data-testid="item-list" role="group" aria-label={label}>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="pn-item">
            <button
              type="button"
              className="ui-btn ui-btn--line pn-item__btn"
              aria-pressed={i === shown}
              onClick={() => onShow(i)}
            >
              {name(i)}
            </button>
            {count > 1 && (
              <IconButton icon="close" label={`Xóa ${name(i)}`} onClick={() => onRemove(i)} />
            )}
          </span>
        ))}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-item__btn"
          disabled={count >= MAX_ITEMS}
          title={count >= MAX_ITEMS ? `Tối đa ${MAX_ITEMS}` : undefined}
          onClick={onAdd}
        >
          + {label}
        </button>
      </div>
    </>
  );
}

/** Loại có mục Nội dung chứa luôn phần Âm thanh (tải hình / chữ và tải âm cùng một chỗ). */
const CONTENT_AUDIO: string[] = ['text', 'button', 'image'];

/** "Đồng bộ với Khối 1" (bản 7): khối n bỏ chỉnh riêng về nền, viền, bo, bóng, độ đậm. */
function SyncFirstButton({ o, at }: { o: Obj; at: number }) {
  const look = o.looks?.[at];
  const own = !!look && SYNC_KEYS.some((k) => look[k] !== undefined);
  return (
    <button
      type="button"
      className="ui-btn ui-btn--line pn-wide"
      data-testid="sync-first"
      disabled={!own}
      title={own ? 'Lấy lại nền, viền, bo góc, bóng, độ đậm của Khối 1' : 'Đang giống Khối 1'}
      onClick={() => syncLookWithFirst(o.id, at)}
    >
      Đồng bộ với Khối 1
    </button>
  );
}

function Content({ o }: { o: Obj }) {
  const shownMap = useEditor((s) => s.shown);
  const index = shownMap[o.id] ?? 0;
  if (o.type === 'text' || o.type === 'button') {
    const list = contentsOf(o);
    const at = Math.min(index, list.length - 1);
    const content = contentAt(o, at);
    const rich = isRich(content);
    const what = o.type === 'button' ? 'Nút' : 'Text';
    return (
      <Section title="Nội dung">
        <ItemList
          label={what}
          count={list.length}
          shown={at}
          name={(i) => `${what} ${i + 1}`}
          onShow={(i) => showItem(o.id, i)}
          onAdd={() => addTextContent(o.id)}
          onRemove={(i) => void removeTextContent(o.id, i)}
        />
        <h4 className="pn-subhead">Text</h4>
        {rich ? (
          <>
            <p className="empty">
              Chữ có định dạng trong dòng: bấm đúp vào chữ trên màn thao tác để sửa.
            </p>
            <button
              type="button"
              className="ui-btn ui-btn--line pn-wide"
              onClick={() => setText(o.id, plainText(content))}
            >
              Bỏ định dạng trong dòng
            </button>
          </>
        ) : (
          <textarea
            key={`${o.id}:${at}:${content}`}
            className="ui-input pn-text"
            aria-label="Chữ"
            defaultValue={content}
            rows={3}
            onBlur={(e) => setText(o.id, e.currentTarget.value)}
            onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
          />
        )}
        {o.type === 'text' && at > 0 && <SyncFirstButton o={o} at={at} />}
        <SoundSection o={o} inContent />
      </Section>
    );
  }
  if (o.type === 'image') {
    const items: ImageItem[] = o.img?.items?.length ? o.img.items : [{}];
    const at = Math.min(index, items.length - 1);
    const item = items[at];
    const crop = item.crop ?? { x: 50, y: 50, zoom: 1 };
    const upload = (
      <FileButton
        label="Tải ảnh lên…"
        accept="image/*"
        testId="image-file"
        className="ui-btn ui-btn--line"
        onFile={(f) =>
          attachAsset(f, 'image', 'Đổi ảnh', o.id, (d, ref) => {
            const its: ImageItem[] = d.img?.items?.length ? d.img.items : [{}];
            d.img = {
              ...(d.img ?? {}),
              items: its.map((it, i) =>
                i === Math.min(at, its.length - 1) ? { ...it, src: ref } : it,
              ),
            };
          })
        }
      />
    );
    // Hàng Ảnh của khối đang chọn: chưa có ảnh thì nút Tải ảnh lên; có ảnh thì tên tệp, nút x bỏ ảnh
    // (khối về màu nền), rồi Phóng ảnh, Khung cắt.
    const imageRows = (
      <>
        <Row label="Ảnh">
          {item.src ? (
            <>
              <AssetName value={item.src} testId="image-name" />
              <IconButton
                icon="close"
                label="Bỏ ảnh"
                data-testid="image-remove"
                onClick={async () => {
                  const r = await confirmDialog({
                    title: 'Bỏ ảnh của khối này?',
                    body: 'Khối trở về màu nền. Hoàn tác được bằng Ctrl Z.',
                    confirmLabel: 'Bỏ ảnh',
                    danger: true,
                  });
                  if (r.ok) setImageItem(o.id, { src: undefined, crop: undefined }, at);
                }}
              />
            </>
          ) : (
            upload
          )}
        </Row>
        {item.src && (
          <>
            <Row label="Phóng ảnh">
              <NumberField
                label="Phóng ảnh"
                value={crop.zoom}
                min={1}
                max={2.5}
                step={0.1}
                onChange={(v) =>
                  setImageItem(o.id, { crop: { ...crop, zoom: v } }, at, `crop:${o.id}`)
                }
              />
            </Row>
            <Row label="Khung cắt">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => store.select([o.id], { cropping: o.id })}
              >
                Chỉnh khung
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!item.crop}
                onClick={() => setImageItem(o.id, { crop: undefined }, at)}
              >
                Đặt lại
              </button>
            </Row>
          </>
        )}
      </>
    );
    return (
      <Section title="Nội dung">
        <ItemList
          label="Hình"
          count={items.length}
          shown={at}
          name={(i) => `Khối ${i + 1}`}
          onShow={(i) => showItem(o.id, i)}
          onAdd={() => addImageItem(o.id)}
          onRemove={(i) => void removeImageItem(o.id, i)}
        />
        <h4 className="pn-subhead">Nền</h4>
        <StyleFields objs={[o]} part="look" lookExtra={imageRows} />
        {at > 0 && <SyncFirstButton o={o} at={at} />}
        <Row label="Chữ trên hình">
          <TextField
            label="Chữ trên hình"
            value={plainText(item.text ?? '')}
            onChange={(v) => setImageItem(o.id, { text: v || undefined }, at)}
          />
        </Row>
        <SoundSection o={o} inContent />
      </Section>
    );
  }
  if (o.type === 'icon' && o.config?.note) {
    return (
      <Section title="Note">
        <NoteSection o={o} />
      </Section>
    );
  }
  if (o.type === 'audio' || o.type === 'video') {
    const src = o.config?.src;
    const isLink = typeof src === 'string' && !src.startsWith('asset:');
    const cfg = (patch: Record<string, unknown>) =>
      setProps([o.id], { config: { ...o.config, ...patch } });
    return (
      <Section title="Nội dung">
        <Row label="Tệp">
          <AssetName value={src} testId="media-name" />
          {o.type === 'audio' && typeof src === 'string' && src && (
            <IconButton
              icon="trash"
              label="Gỡ âm khỏi nút Audio"
              data-testid="audio-remove"
              onClick={() => void removeAudioSrc(o)}
            />
          )}
        </Row>
        <FileButton
          label={o.type === 'audio' ? 'Tải âm thanh lên…' : 'Tải video lên…'}
          accept={o.type === 'audio' ? 'audio/*' : 'video/*'}
          testId="media-file"
          onFile={(f) =>
            void (async () => {
              // Một nút Audio chỉ có một âm: đang có âm (tải lên hoặc tạo) thì phải gỡ âm đó trước.
              if (o.type === 'audio' && !(await confirmReplaceAudio(src, 'upload'))) return;
              attachAsset(f, o.type as 'audio' | 'video', 'Đổi tệp media', o.id, (d, ref) => {
                d.config = { ...d.config, src: ref };
              });
            })()
          }
        />
        {o.type === 'audio' && <SpeechSection key={o.id} o={o} />}
        <Row label="Link">
          <TextField
            label="Link media"
            placeholder={o.type === 'video' ? 'https://… (kể cả YouTube)' : 'https://…'}
            value={isLink ? (src as string) : ''}
            onChange={(v) => cfg({ src: v.trim() || null })}
          />
        </Row>
        {o.type === 'audio' && <ScriptSection src={src} title="Script trình chiếu" />}
      </Section>
    );
  }
  return null;
}

function Actions({ multi, layer, objs }: { multi: boolean; layer: Layer; objs: Obj[] }) {
  return (
    <Section title="Thứ tự và thao tác">
      <Row label="Thứ tự">
        <IconRow
          label="Thứ tự"
          items={[
            { icon: 'toTop', label: 'Trên cùng', onClick: () => reorderSelection('top') },
            { icon: 'up', label: 'Lên một bậc', onClick: () => reorderSelection('up') },
            { icon: 'down', label: 'Xuống một bậc', onClick: () => reorderSelection('down') },
            { icon: 'toBottom', label: 'Dưới cùng', onClick: () => reorderSelection('bottom') },
          ]}
        />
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
        <IconRow
          label="Thao tác"
          items={[
            { icon: 'copy', label: 'Nhân bản', onClick: () => duplicateSelection() },
            { icon: 'trash', label: 'Xóa', danger: true, onClick: () => void deleteSelection() },
          ]}
        />
      </Row>
      <MoveToTask layer={layer} objs={objs} />
      {objs.some((o) => o.type === 'text' || o.type === 'button' || o.type === 'block') && (
        <NormalizeButton scope={{ kind: 'objects', ids: objs.map((o) => o.id) }} />
      )}
    </Section>
  );
}

/**
 * Các cấp bên trong đối tượng đang chọn trên breadcrumb (SPEC §8.5.1): Phần; Câu n; Câu n › Đáp án k.
 * Mỗi cấp ứng với đúng một Panel; `part` = giá trị đặt khi bấm vào cấp đó.
 */
export function innerCrumbs(
  obj: Obj,
  part: string | null,
  shown: Record<string, number>,
): { label: string; part: string }[] {
  if (!part) return [];
  if (obj.type !== 'contentCard' && obj.type !== 'quizCard')
    return part.startsWith('opt:') ? [{ label: `Đáp án ${Number(part.slice(4)) + 1}`, part }] : [];
  const lv = cardLevel(obj, part, shown);
  if (lv.level === 'part') return [{ label: lv.label, part }];
  if (lv.level === 'question') return [{ label: `Câu ${lv.at + 1}`, part }];
  return [];
}

function Crumbs({ layer, obj }: { layer: Layer; obj: Obj | null }) {
  const slide = store.slide;
  const part = useEditor((s) => s.part);
  const shown = useEditor((s) => s.shown);
  const inner = obj ? innerCrumbs(obj, part, shown) : [];
  // Block gốc của Task không phải một cấp chọn: không hiện trên đường dẫn (trừ khi chính nó đang chọn).
  const rootId = taskRootId(layer);
  const chain = obj
    ? [...ancestorIds(layer, obj.id)]
        .reverse()
        .filter((id) => id !== rootId)
        .map((id) => findObj(layer, id)!)
    : [];
  const lesson = layer.kind === 'task' ? lessonOf(slide, layer) : null;
  return (
    <nav className="panel__crumb" aria-label="Đường dẫn cấp chọn" data-testid="breadcrumb">
      <button type="button" onClick={() => store.gotoLayer(baseLayer(slide).id)}>
        {slide.name}
      </button>
      <span aria-hidden="true">›</span>
      {lesson && (
        <>
          <button type="button" onClick={() => store.gotoLayer(lesson.id)}>
            {lesson.name}
          </button>
          <span aria-hidden="true">›</span>
        </>
      )}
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
          {inner.length ? (
            <button type="button" onClick={() => store.ui({ part: null })}>
              {obj.name}
            </button>
          ) : (
            <b aria-current="true">{obj.name}</b>
          )}
        </span>
      )}
      {inner.map((c, i) => (
        <span key={c.part} className="panel__crumbpart" data-crumb-level={i + 1}>
          <span aria-hidden="true">›</span>
          {i < inner.length - 1 ? (
            <button type="button" onClick={() => store.ui({ part: c.part })}>
              {c.label}
            </button>
          ) : (
            <b aria-current="true">{c.label}</b>
          )}
        </span>
      ))}
    </nav>
  );
}

/** Ảnh nền của layer (SPEC §8.5: nền gồm màu, độ đậm, ảnh). */
function LayerBgImage({ layer }: { layer: Layer }) {
  const { slideId } = store.getState();
  return (
    <>
      <Row label="Ảnh nền">
        <span className="pn-static" data-testid="bg-image-name">
          {layer.bg?.image ? assetName(layer.bg.image) : 'Không'}
        </span>
        {layer.bg?.image && (
          <IconButton
            icon="close"
            label="Gỡ ảnh nền"
            onClick={() =>
              setLayerProps(layer.id, (l) => {
                l.bg = { ...(l.bg ?? {}), image: null };
              })
            }
          />
        )}
      </Row>
      <FileButton
        label="Tải ảnh nền lên…"
        accept="image/*"
        testId="bg-file"
        onFile={(f) =>
          importAsset(f, 'image', 'Đặt ảnh nền', (d, ref) => {
            const l = draftLayer(d, slideId, layer.id);
            l.bg = { ...(l.bg ?? {}), image: ref };
          })
        }
      />
    </>
  );
}

function SlidePanel({ layer }: { layer: Layer }) {
  const { theme, swatches, course } = useCtx();
  const slide = store.slide;
  const s = slide.settings ?? {};
  const scenes = sceneList(theme);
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
      <Section title="Khung và theme (cả course)">
        <Row label="Tỉ lệ khung">
          <select
            className="ui-input"
            aria-label="Tỉ lệ khung của course"
            data-testid="ratio-select"
            title="Tỉ lệ khung áp cho mọi slide của course (có hỏi trước khi đổi)"
            value={course.frame.ratio}
            onChange={(e) => void changeRatio(e.target.value as Ratio)}
          >
            {RATIOS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Row>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="slide-to-theme"
          title="Xóa mọi chỉnh riêng về kiểu của các đối tượng trên slide này (có hỏi)"
          onClick={() => void resetScopeToTheme('slide')}
        >
          ↺ Đưa cả slide về theme
        </button>
      </Section>
      <VarsSection />
      <SlideTriggers />
      <ToolsSection />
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
        <LayerBgImage layer={layer} />
        <Row label="Cảnh nền">
          <select
            className="ui-input"
            aria-label="Cảnh nền"
            data-testid="scene-select"
            value={sceneOf(layer, theme)?.id ?? ''}
            onChange={(e) =>
              setLayerProps(layer.id, (l) => {
                l.media = e.target.value ? { scene: e.target.value } : null;
              })
            }
          >
            <option value="">Không</option>
            {scenes.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </Row>
      </Section>
      <TypeSection layer={layer} />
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
  // Luật của kiểu layer đọc từ sổ đăng ký (SPEC §6.2): tên kiểu, thuộc tính và mục Panel dùng được.
  const spec = layerKind(layer.kind);
  const has = (section: LayerSection) => spec.panel.includes(section);
  const parent = layer.parent ? store.slide.layers.find((l) => l.id === layer.parent) : null;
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
          <span className="pn-static">{spec.label}</span>
        </Row>
        {parent && (
          <Row label="Thuộc bài học">
            <span className="pn-static">{parent.name}</span>
          </Row>
        )}
        {owner && (
          <Row label="Sở hữu bởi">
            <span className="pn-static">{owner.name}</span>
          </Row>
        )}
      </Section>
      {has('lesson') && <LessonSections layer={layer} />}
      {has('task') && <TaskSections layer={layer} />}
      <TypeSection layer={layer} />
      {has('bg') && (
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
          <LayerBgImage layer={layer} />
        </Section>
      )}
      {(has('props') || has('revisit')) && (
        <Section title="Thuộc tính">
          {has('props') && (
            <>
              {spec.props.includes('hideOthers') && prop('hideOthers', 'Ẩn layer khác')}
              {spec.props.includes('blockBelow') && prop('blockBelow', 'Chặn bấm dưới')}
              {spec.props.includes('closeButton') && prop('closeButton', 'Nút ✕')}
              {spec.props.includes('pauseBase') && prop('pauseBase', 'Tạm dừng nền')}
            </>
          )}
          {has('revisit') && (
            <Row label="Khi mở lại">
              <Segmented
                label="Khi mở lại layer"
                value={layerRevisit(layer)}
                options={[
                  {
                    value: 'reset',
                    label: 'Đặt lại',
                    title: 'Mở lại layer thì mọi thứ trong layer về đầu',
                  },
                  {
                    value: 'keep',
                    label: 'Giữ nguyên',
                    title: 'Mở lại layer thì giữ trạng thái lần trước',
                  },
                ]}
                onChange={(v) =>
                  setLayerProps(layer.id, (l) => {
                    l.media = { ...(l.media ?? {}), onRevisit: v };
                  })
                }
              />
            </Row>
          )}
          {spec.props.includes('hideOthers') && (
            <p className="empty">
              "Ẩn layer khác" tắt: mở layer này từ một layer khác thì layer kia vẫn hiện bên dưới.
            </p>
          )}
        </Section>
      )}
      {has('media') && <LayerMediaFields layer={layer} />}
      {has('box') && <LayerBoxFields layer={layer} />}
      {(layer.kind === 'audio' || layer.kind === 'video') && (
        <SourceTriggers
          title="Trigger"
          sourceId={layer.id}
          events={['mediaEnd']}
          addLabel="+ Trigger khi media kết thúc"
        />
      )}
      {(has('lesson') || has('task')) && <LessonActions layer={layer} />}
    </>
  );
}

/** Mục gập sẵn ở Panel cấp card (SPEC §8.5.1). */
const CARD_CLOSED = [
  'Kiểu',
  'Kích thước và vị trí',
  'Vị trí tính được',
  'Trong Block',
  'Thao tác',
  'Trạng thái',
  'Âm thanh',
  'Hiệu ứng',
] as const;
/** Quiz Card dài hơn Content Card: gập sẵn thêm "Dạng và mẫu" và "Chấm" để Panel cấp card còn ~2 màn. */
const QUIZ_CLOSED = [...CARD_CLOSED, 'Dạng và mẫu', 'Chấm'] as const;

export function Panel({ width }: { width: number }) {
  const sel = useEditor((s) => s.sel);
  useEditor((s) => s.course);
  useEditor((s) => s.layerId);
  const layer = store.layer;
  const objs = sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  const one = objs.length === 1 ? objs[0] : null;
  // Content Card / Quiz Card có Panel riêng (dạng, mẫu, phần, kiểu theo `look`).
  const isCard = one?.type === 'contentCard' || one?.type === 'quizCard';
  const sameType = objs.length > 0 && objs.every((o) => o.type === objs[0].type);
  const groupId =
    objs.length > 1 && objs.every((o) => o.group && o.group === objs[0].group)
      ? objs[0].group!
      : null;
  const stateView = useEditor((s) => s.stateView);
  // Đang xem một trạng thái: mục Định dạng hiện và sửa kiểu của trạng thái đó (Thường + khác biệt).
  const styled = stateView
    ? objs.map((o) => ({
        ...o,
        style: { ...(o.style ?? {}), ...((o.states?.[stateView] as ObjStyle | null) ?? {}) },
      }))
    : objs;
  const hasOverride = objs.some(
    (o) => o.style && Object.keys(o.style).some((k) => k !== 'alignSelf'),
  );
  // Card chia cấp (SPEC §8.5.1): ở cấp con (Phần, Câu, Đáp án) Panel chỉ hiện việc của cấp đó.
  const part = useEditor((s) => s.part);
  const shown = useEditor((s) => s.shown);
  const lv = one && isCard ? cardLevel(one, part, shown) : null;
  const sub = lv && lv.level !== 'card' ? lv : null;
  const levelKey = sub ? `${one!.id}:${sub.level}:${sub.level === 'part' ? sub.part : sub.at}` : '';
  const box = useRef<HTMLElement>(null);
  // Sang cấp khác: Panel về đầu (mỗi cấp một Panel riêng).
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = 0;
  }, [levelKey]);
  const body = (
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
            {groupId ? `Nhóm · ${objs.length} đối tượng` : `${objs.length} đối tượng`}
          </b>
        )}
        <IconButton
          icon="reset"
          label="Về theme"
          disabled={!hasOverride}
          onClick={() => void resetToTheme(objs.map((o) => o.id))}
        />
      </div>
      {groupId && (
        <Row label="Tên nhóm">
          <TextField
            label="Tên nhóm"
            placeholder="Nhóm"
            value={objs[0].groupName ?? ''}
            onChange={(v) => renameGroup(groupId, v.trim())}
          />
        </Row>
      )}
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
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            title="Các đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu tiên"
            onClick={matchSize}
          >
            Đồng cỡ (theo đối tượng chọn đầu)
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            title="Các đối tượng chọn sau lấy hình dạng, viền, bóng và màu của đối tượng chọn đầu tiên"
            data-testid="match-look"
            onClick={matchLook}
          >
            Đồng dạng (theo đối tượng chọn đầu)
          </button>
        </Section>
      )}
      {one && one.id === taskRootId(layer) && <RootBlockNote />}
      {!isCard && <Geometry objs={objs} />}
      {one?.type === 'block' && <BlockLayoutFields block={one} layer={layer} />}
      {one && isCard && <CardPanel o={one} />}
      {isCard && <Geometry objs={objs} />}
      {one && QUIZ_OBJ_TYPES.includes(one.type) && <QuizObjPanel o={one} />}
      {one?.type === 'freequiz' && <FreeQuizPanel o={one} />}
      {sameType && !objs.some((o) => ['contentCard', 'quizCard', 'freequiz'].includes(o.type)) && (
        <Section
          title={objs[0].type === 'block' ? 'Kiểu' : 'Định dạng'}
          defaultOpen={objs[0].type !== 'block'}
        >
          <StyleFields objs={styled} />
        </Section>
      )}
      {one && <TemplateContentSection o={one} layer={layer} />}
      {one && <Content o={one} />}
      {one && <QuickActions o={one} />}
      {/* Quiz Card không có trạng thái Click / Selected / Disabled riêng: bỏ mục này (ý kiến dùng thử 17/11/2026). */}
      {one?.type !== 'quizCard' && <StateSection objs={objs} />}
      {one && isCard && (
        // Card (đợt dùng thử C1-03): mọi thứ về âm nằm ở một cấp riêng trên breadcrumb.
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide pn-navrow"
          data-testid="card-sound-link"
          onClick={() => store.ui({ part: CARD_SOUND })}
        >
          <Icon name="volume" /> Âm thanh
          <Icon name="chevronRight" />
        </button>
      )}
      {one && !isCard && !CONTENT_AUDIO.includes(one.type) && one.type !== 'block' && (
        <SoundSection o={one} />
      )}
      {one && <ObjectTriggers o={one} />}
      <Actions multi={!one} layer={layer} objs={objs} />
      <FxSection objs={objs} />
    </>
  );

  return (
    <aside className="panel" style={{ width }} data-testid="panel" ref={box}>
      <Crumbs layer={layer} obj={one} />
      {objs.length === 0 &&
        (layer.base ? <SlidePanel layer={layer} /> : <LayerPanel layer={layer} />)}
      {objs.length > 0 &&
        (isCard ? (
          // Mục của card nhớ trạng thái gập riêng; các mục ít dùng gập sẵn (SPEC §8.5.1).
          <SectionGroup
            id={one?.type === 'quizCard' ? 'quiz' : 'card'}
            closed={one?.type === 'quizCard' ? QUIZ_CLOSED : CARD_CLOSED}
          >
            {sub ? (
              <div data-testid="card-sub" data-level={sub.level}>
                <CardSubPanel o={one!} lv={sub} />
              </div>
            ) : (
              body
            )}
          </SectionGroup>
        ) : (
          body
        ))}
    </aside>
  );
}
