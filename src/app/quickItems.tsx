// Bảng đăng ký nút của quick menu theo ngữ cảnh (SPEC §8.4.1, docs/QUICK-MENU.md mục 3–5, 11).
// Mỗi ngữ cảnh trả danh sách nút (độ ưu tiên, cờ `multi`, việc làm, popover); menu dọc của `⋯`
// và chuột phải dùng chung `objectMenu`. Mọi việc đi qua các lệnh ở commands.ts (qua `edit()`).
import { ROLE_LABEL, TYPE_ROLES, typeOf } from '../core/typeScale';
import type { ReactNode } from 'react';
import { childrenOf, findObj, isFrameImage, rootBlockOf, typeName } from '../core/courseOps';
import { CARD_SOUND, QUESTION_LEVEL } from '../core/cardParts';
import { newId } from '../core/ids';
import type { ImageItem, ImageRatio, Obj, ObjStyle, Layer } from '../core/types';
import { FORM_PARTS, IMG_RATIOS, setPath, type CardData } from '../lecture/card/model';
import { READ_MODES, readModeOf } from '../lecture/card/readModel';
import { isQuizType, optNeedsPic, type QuizData } from '../lecture/card/quiz';
import { newQuestion, QUIZ_PARTS, quizPreset, variantOf } from '../lecture/card/quizModel';
import { ENTER_FX, PRESS_FX } from '../lecture/fx';
import { LECTURE_ICON_NAMES, LectureIcon } from '../lecture/icons';
import { requestRename } from '../ui/EditableName';
import { confirmDialog, toast } from '../ui/overlay';
import {
  addBlockChild,
  addClickTrigger,
  addGridLine,
  flexToGrid,
  addImageItem,
  addTextContent,
  alignSelection,
  BLOCK_SPACING,
  centerInFrame,
  copySelection,
  coverFrame,
  cutSelection,
  deleteSelection,
  distributeSelection,
  matchLook,
  matchSize,
  duplicateSelection,
  editCard,
  enterObject,
  fillInBlock,
  groupSelection,
  hasClip,
  insertBlockTemplate,
  insertObject,
  leaveBlock,
  moveInFlow,
  paste,
  pasteStyle,
  renameGroup,
  reorderSelection,
  resetBlockSpacing,
  resetToTheme,
  saveBlockTemplate,
  saveCardTemplate,
  selectAll,
  setFreeInBlock,
  setImageItem,
  setImageRatio,
  setImageShape,
  setCardPath,
  setLayout,
  setProps,
  setStyle,
  showItem,
  toggleHidden,
  ungroupSelection,
  unwrapBlock,
  wrapInBlock,
  deleteLayer,
  duplicateLayer,
  syncTextSizes,
  editFreeQuiz,
  insertFreeQuiz,
  setBlockMode,
} from './commands';
import { revealInPanel } from './reveal';
import { canBeAnswer, freeQuizOf, newFQuestion } from '../lecture/card/freeQuizLogic';
import { ROOT_PRESETS, rootPanes, rootPresetOf } from '../core/taskLayout';
import { activeLayout, hasBlocks, layoutsFor } from '../core/taskBlocks';
import {
  applyTaskTemplate,
  saveTaskTemplate,
  changeTaskLayout,
  setRootLayout,
  swapPanes,
  toggleTaskHidden,
} from './taskOps';
import { TaskTemplateGrid } from './TaskTemplateGrid';
import { store } from './ctx';
import { geom } from './geom';
import {
  addAudioFile,
  createOwnedLayer,
  hasSelfClick,
  toggleSelfClick,
  removeAudioAt,
  setAudioFileAt,
  setConfig,
  setFx,
} from './interact';
import {
  hasFormFields,
  markVocab,
  QuickReadMode,
  QuickForm,
  QuickGrade,
  QuickParts,
  QuickPresets,
  OptionPicMenu,
  QuickQuestion,
  QuickQuizObj,
} from './PanelCard';
import { describeTrigger, ENTER_LABEL, PRESS_LABEL } from './PanelInteract';
import { Icon, type IconName } from '../ui/Icon';
import { contentsOf, ownStyle, resolveStyle } from '../lecture/style';
import { colorOf } from '../lecture/theme';
import { attachAsset } from './panelKit';
import { multiOnly, type MenuEntry, type QItem } from './quickLogic';
import { objAudio, type AudioRef } from '../lecture/audio';
import { assetSrc, gapOf } from '../lecture/ObjectView';
import { Sound } from '../player/media';

/** Nghe thử khi soạn (như Canva, Storyline): một âm một lúc; bấm lại thì dừng. */
export const previewSound = new Sound();
if (typeof window !== 'undefined')
  (window as unknown as { __scPreview?: Sound }).__scPreview = previewSound;

function previewItem(o: Obj, prio: number, ref: AudioRef | null): QItem[] {
  if (!ref) return [];
  const on = previewSound.playing === o.id;
  return [
    {
      id: 'preview',
      label: on ? '■ Dừng' : '▶ Nghe thử',
      icon: on ? undefined : 'play',
      node: on ? <span aria-hidden="true">■</span> : undefined,
      title: 'Nghe thử âm của đối tượng (chỉ khi soạn)',
      prio,
      pressed: on,
      run: () =>
        on
          ? previewSound.stop()
          : previewSound.play(
              ref,
              (r) => assetSrc(store.course, r),
              o.id,
              () => undefined,
            ),
    },
  ];
}

// ---------- Thành phần popover dùng chung ----------

export interface Choice {
  label: string;
  pressed?: boolean;
  /** Dòng chỉ là đường kẻ ngăn nhóm (không bấm được). */
  sep?: boolean;
  run: () => void;
}
/** Danh sách lựa chọn (một cột nút); bấm xong đóng popover. */
export function Choices({ list, close }: { list: Choice[]; close: () => void }) {
  return (
    <div className="qm-choices" role="group">
      {list.map((c, i) =>
        c.sep ? (
          <div key={`sep${i}`} className="qm-menu__sep" role="separator" />
        ) : (
          <button
            key={`${i}:${c.label}`}
            type="button"
            className="qm-choice"
            aria-pressed={c.pressed}
            onClick={() => {
              c.run();
              close();
            }}
          >
            {c.label}
          </button>
        ),
      )}
    </div>
  );
}
/** Ô màu theo bảng màu theme. Chọn = chỉnh riêng, lưu mã màu cố định (như Panel). */
export function Swatches({
  value,
  onPick,
  close,
  none,
  auto,
}: {
  value: string | undefined;
  onPick: (ref: string | undefined) => void;
  close: () => void;
  /** Có nút "không màu" (chữ của nút, ví dụ "Không nền"). */
  none?: string;
  /** Có nút "Auto" (màu suy từ nền của chính khối); chọn = ghi giá trị "auto". */
  auto?: boolean;
}) {
  const colors = Object.entries(store.course.theme.tokens.color);
  return (
    <div className="qm-swatches" role="group" aria-label="Màu">
      {colors.map(([name, color]) => (
        <button
          key={name}
          type="button"
          className="qm-sw"
          aria-label={`Màu ${name}`}
          title={`${name} · ${color.toUpperCase()}`}
          aria-pressed={value?.toUpperCase() === color.toUpperCase()}
          style={{ background: color }}
          onClick={() => {
            onPick(color.toUpperCase());
            close();
          }}
        />
      ))}
      {none && (
        <button
          type="button"
          className="qm-choice"
          aria-pressed={value === 'none'}
          onClick={() => {
            onPick('none');
            close();
          }}
        >
          {none}
        </button>
      )}
      {auto && (
        <button
          type="button"
          className="qm-choice"
          aria-pressed={value === 'auto'}
          title="Tự chọn màu theo nền của khối"
          onClick={() => {
            onPick('auto');
            close();
          }}
        >
          Auto
        </button>
      )}
      <button
        type="button"
        className="qm-choice"
        aria-pressed={value === undefined}
        onClick={() => {
          onPick(undefined);
          close();
        }}
      >
        Theo theme
      </button>
    </div>
  );
}
const pop = (render: (close: () => void) => ReactNode) => render;

/** Ô màu hiện tại trên thanh (đợt dùng thử: nút Màu vẽ luôn màu đang dùng, bấm ra bảng màu). */
const colorChip = (color: string | null): ReactNode => (
  <span
    className="qm-chip"
    data-none={color ? undefined : '1'}
    style={{ background: color ?? undefined }}
  />
);
/** Mở hộp chọn tệp của trình duyệt (không cần ô ẩn trong trang). */
export function pickFile(accept: string, onFile: (f: File) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.setAttribute('data-testid', 'quick-file');
  input.style.display = 'none';
  input.onchange = () => {
    const f = input.files?.[0];
    if (f) onFile(f);
    input.remove();
  };
  document.body.appendChild(input);
  input.click();
}

// ---------- Ngữ cảnh ----------

export interface QuickCtx {
  /** Tên ngữ cảnh (dùng cho kiểm tự động: `data-ctx`). */
  kind: string;
  /** Chữ nhỏ đầu menu: thứ đang chọn. */
  title: string;
  items: QItem[];
  menu: MenuEntry[];
  /** Số nút tối đa trên thanh (mặc định `MAX_BAR`); Hình và Text dùng 8 để đủ hàng nút đã chốt. */
  max?: number;
}

const styleOf = (o: Obj) => (o.style ?? {}) as ObjStyle;
const every = (objs: Obj[], f: (o: Obj) => boolean) => objs.length > 0 && objs.every(f);

/** Co khung Text cho khít chữ theo chiều cao (đo chữ trên màn thao tác, như nhấp đúp lề dưới). */
export function fitTextNow(o: Obj) {
  const box = document.querySelector<HTMLElement>(
    `[data-testid="canvas"] [data-oid="${CSS.escape(o.id)}"]`,
  );
  const inner = box?.querySelector<HTMLElement>('[data-text-of]');
  const g = geom.get(o.id);
  if (!box || !inner || !g) return;
  const scale = box.getBoundingClientRect().width / Math.max(1, g.w);
  const range = document.createRange();
  range.selectNodeContents(inner);
  const tr = range.getBoundingClientRect();
  const cs = getComputedStyle(box);
  const px = (v: string) => parseFloat(v) || 0;
  const h =
    tr.height / scale +
    px(cs.paddingTop) +
    px(cs.paddingBottom) +
    px(cs.borderTopWidth) +
    px(cs.borderBottomWidth) +
    1;
  store.breakMerge();
  setProps([o.id], { h: Math.ceil(h) });
}

/** Nút "Trong Block" (con của Block): gom lấp đầy, tự do, vị trí, ra khỏi Block vào một popover. */
function inBlockItem(objs: Obj[]): QItem | null {
  if (!every(objs, (o) => !!o.parent)) return null;
  const ids = objs.map((o) => o.id);
  const flow = every(objs, (o) => !o.free);
  const free = every(objs, (o) => !!o.free);
  const filled = (axis: 'w' | 'h') => every(objs, (o) => o.sizing?.[axis] === 'fill');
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
  return {
    id: 'inBlock',
    label: 'Trong Block',
    text: 'Trong Block ▾',
    title: 'Lấp đầy, tự do, vị trí trong dòng, ra khỏi Block',
    prio: 2,
    multi: true,
    pop: pop((close) => (
      <Choices
        close={close}
        list={[
          ...(flow
            ? [
                { label: '↔ Lấp đầy ngang', pressed: filled('w'), run: () => toggleFill('w') },
                { label: '↕ Lấp đầy dọc', pressed: filled('h'), run: () => toggleFill('h') },
              ]
            : []),
          { label: 'Tự do trong Block', pressed: free, run: () => setFreeInBlock(ids, !free) },
          ...(flow && objs.length === 1
            ? [
                { label: '← Lên trước', run: () => moveInFlow(ids[0], -1) },
                { label: 'Ra sau →', run: () => moveInFlow(ids[0], 1) },
              ]
            : []),
          { label: 'Ra khỏi Block', run: () => leaveBlock(ids) },
        ]}
      />
    )),
  };
}

function textItems(objs: Obj[]): QItem[] {
  const ids = objs.map((o) => o.id);
  const o = objs[0];
  const sizes: ObjStyle['size'][] = ['S', 'M', 'L', 'XL'];
  const course = store.course;
  const typeScale = typeOf(course.theme);
  const at = store.getState().shown[o.id] ?? 0;
  // Bản 7: cỡ, màu, căn của Text đang hiện (kiểu riêng từng khối).
  const st = (ownStyle(o, objs.length === 1 ? at : 0) ?? {}) as ObjStyle;
  const r = resolveStyle(o, course.theme, course.frame, at);
  const n = contentsOf(o).length;
  const shownAt = Math.min(at, n - 1);
  const align = st.align ?? 'left';
  // Đợt dùng thử A1: thanh của Text = Text x/y, Cỡ, Căn, Màu, Co khít chữ, + Audio; còn lại vào ⋯.
  const list: QItem[] = [];
  // Đồng bộ 10, A1.3: ‹ Text x/y ▾ › luôn có; ▾ mở danh sách Text và "+ Text" ở cuối.
  if (objs.length === 1)
    list.push(
      {
        id: 'prevText',
        nav: true,
        label: 'Text trước',
        icon: 'chevronLeft',
        prio: 0,
        off: shownAt === 0,
        run: () => showItem(o.id, shownAt - 1),
      },
      {
        id: 'textAt',
        nav: true,
        label: `Text ${shownAt + 1} / ${n}`,
        text: `Text ${shownAt + 1}/${n} ▾`,
        title: 'Chọn Text đang hiện, hoặc thêm Text',
        prio: 0,
        pop: pop((close) => (
          <Choices
            close={close}
            list={[
              ...Array.from({ length: n }, (_, i) => ({
                label: `Text ${i + 1}`,
                pressed: i === shownAt,
                run: () => showItem(o.id, i),
              })),
              { label: '+ Text', run: () => addTextContent(o.id) },
            ]}
          />
        )),
      },
      {
        id: 'nextText',
        nav: true,
        label: 'Text sau',
        icon: 'chevronRight',
        prio: 0,
        off: shownAt >= n - 1,
        run: () => showItem(o.id, shownAt + 1),
      },
    );
  list.push(
    // Thang chữ mới (SPEC §7.5, mốc 10 đợt 15): course có `type` thì chọn vai trò thay bậc S–XL.
    typeScale && o.type === 'text'
      ? {
          id: 'size',
          label: 'Vai trò chữ',
          text: `${st.role ? ROLE_LABEL[st.role] : `Cỡ ${typeof st.size === 'string' ? st.size : 'M'}`} ▾`,
          prio: 2,
          multi: true,
          pop: pop((close) => (
            <Choices
              close={close}
              list={[...TYPE_ROLES, 'free' as const].map((r) => ({
                label: ROLE_LABEL[r],
                pressed: st.role === r,
                run: () => setStyle(ids, { role: r, ...(r !== 'free' ? { size: undefined } : {}) }),
              }))}
            />
          )),
        }
      : {
          id: 'size',
          label: 'Cỡ chữ',
          text: `Cỡ ${typeof st.size === 'string' ? st.size : 'M'} ▾`,
          prio: 2,
          multi: true,
          pop: pop((close) => (
            <Choices
              close={close}
              list={sizes.map((s) => ({
                label: String(s),
                pressed: (st.size ?? 'M') === s,
                run: () => setStyle(ids, { size: s }),
              }))}
            />
          )),
        },
    {
      id: 'align',
      label: 'Căn ngang',
      icon: align === 'center' ? 'textCenter' : align === 'right' ? 'textRight' : 'textLeft',
      prio: 3,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={(
            [
              ['left', 'Trái'],
              ['center', 'Giữa'],
              ['right', 'Phải'],
            ] as const
          ).map(([v, l]) => ({
            label: l,
            pressed: align === v,
            run: () => setStyle(ids, { align: v }),
          }))}
        />
      )),
    },
    {
      id: 'color',
      label: 'Màu chữ',
      node: colorChip(r.color),
      prio: 4,
      multi: true,
      pop: pop((close) => (
        <Swatches value={st.color} auto onPick={(c) => setStyle(ids, { color: c })} close={close} />
      )),
    },
    {
      id: 'fit',
      label: 'Co khít chữ',
      icon: 'boxFitH',
      title: 'Co chiều cao khung cho vừa khít chữ',
      prio: 5,
      off: !!o.parent && !o.free && o.sizing?.h === 'fill',
      run: () => fitTextNow(o),
    },
    {
      id: 'readAudio',
      icon: 'volume',
      label: '+ Audio',
      title: 'Tải audio cho Text đang hiện',
      prio: 6,
      run: () => pickFile('audio/*', (f) => addAudioFile(o.id, f)),
    },
    {
      id: 'editText',
      icon: 'text',
      label: 'Sửa chữ',
      title: 'Sửa chữ tại chỗ (Enter)',
      keys: 'Enter',
      prio: 11,
      more: true,
      run: () => enterObject(o.id),
    },
    {
      ...fillItem(objs, 12, 'Nền của khung chữ: màu theme, không nền, hoặc theo theme'),
      more: true,
    },
    {
      id: 'valign',
      label: 'Căn dọc',
      prio: 13,
      more: true,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={(
            [
              ['top', 'Trên'],
              ['middle', 'Giữa'],
              ['bottom', 'Dưới'],
            ] as const
          ).map(([v, l]) => ({
            label: l,
            pressed: st.valign === v,
            run: () => setStyle(ids, { valign: v }),
          }))}
        />
      )),
    },
  );
  if (objs.length === 1) list.push(...previewItem(o, 7, objAudio(o, shownAt)));
  return list;
}

function imageItems(objs: Obj[], shown: Record<string, number>): QItem[] {
  const ids = objs.map((o) => o.id);
  const o = objs[0];
  const items = o.img?.items ?? [];
  const at = Math.min(shown[o.id] ?? 0, Math.max(0, items.length - 1));
  const item: ImageItem = items[at] ?? {};
  const ratio = (o.img?.ratio as ImageRatio | undefined) ?? 'free';
  const shape = o.img?.shape ?? 'rect';
  const list: QItem[] = [];
  // Thứ tự thanh (ý kiến dùng thử 17/11/2026): ‹ Hình x/y ▾ ›, Hình dạng, Tỷ lệ, Màu nền, Ảnh, Text,
  // Audio, Nghe thử (nếu có), Trigger, ⋯. Toàn bằng icon.
  list.push({
    id: 'shape',
    label: 'Dạng hình',
    icon: shape === 'circle' ? 'shapeCircle' : 'shapeRect',
    title: shape === 'circle' ? 'Dạng hình: tròn' : 'Dạng hình: chữ nhật',
    prio: 1,
    multi: true,
    pop: pop((close) => (
      <Choices
        close={close}
        list={[
          { label: 'Chữ nhật', pressed: shape === 'rect', run: () => setImageShape(ids, 'rect') },
          { label: 'Tròn', pressed: shape === 'circle', run: () => setImageShape(ids, 'circle') },
        ]}
      />
    )),
  });
  list.push({
    id: 'ratio',
    label: 'Tỉ lệ',
    icon: 'ratio',
    title: `Tỉ lệ hình: ${ratio === 'free' ? 'Tự do' : ratio}`,
    prio: 2,
    multi: true,
    pop: pop((close) => (
      <Choices
        close={close}
        list={(['free', '1:1', '4:3', '3:4', '16:9'] as ImageRatio[]).map((r) => ({
          label: r === 'free' ? 'Tự do' : r,
          pressed: ratio === r,
          run: () => setImageRatio(ids, r),
        }))}
      />
    )),
  });
  // Bản 7 (đồng bộ 10, A2): màu nền của khối đang hiện; ảnh (nếu có) phủ lên.
  const look = ownStyle(o, at) ?? {};
  list.push({
    id: 'imgColor',
    label: 'Màu nền',
    node: colorChip(
      colorOf(store.course.theme, (look.fill as string | undefined) ?? 'token:color.secondary'),
    ),
    prio: 3,
    multi: true,
    pop: pop((close) => (
      <Swatches
        value={look.fill as string | undefined}
        onPick={(c) => setStyle(ids, { fill: c })}
        close={close}
      />
    )),
  });
  list.push({
    id: 'changeImage',
    icon: 'image',
    label: item.src ? 'Đổi ảnh…' : 'Tải ảnh lên…',
    prio: 4,
    run: () =>
      pickFile('image/*', (f) =>
        attachAsset(f, 'image', 'Đổi ảnh', o.id, (d, ref) => {
          const its: ImageItem[] = d.img?.items?.length ? d.img.items : [{}];
          d.img = {
            ...(d.img ?? {}),
            items: its.map((it, i) =>
              i === Math.min(at, its.length - 1) ? { ...it, src: ref } : it,
            ),
          };
        }),
      ),
  });
  if (item.src)
    list.push({
      id: 'crop',
      label: 'Chỉnh khung ảnh',
      prio: 11,
      more: true,
      run: () => store.select([o.id], { cropping: o.id }),
    });
  if (objs.length === 1) {
    // Bộ chuyển ‹ Hình x / y › (kiểm tay 0.6.21 C4): ‹ › hai bên ô hình.
    // Đồng bộ 10, A2: ‹ Hình x/y ▾ › luôn có; ▾ mở danh sách Hình và "+ Hình" ở cuối.
    const n = Math.max(1, items.length);
    list.unshift(
      {
        id: 'prevImage',
        nav: true,
        label: 'Hình trước',
        icon: 'chevronLeft',
        prio: 0,
        off: at === 0,
        run: () => showItem(o.id, at - 1),
      },
      {
        id: 'imageAt',
        nav: true,
        label: `Hình ${at + 1} / ${n}`,
        text: `Hình ${at + 1}/${n} ▾`,
        title: 'Chọn hình, thêm hình',
        prio: 0,
        pop: pop((close) => (
          <Choices
            close={close}
            list={[
              ...Array.from({ length: n }, (_, i) => ({
                label: `Hình ${i + 1}`,
                pressed: i === at,
                run: () => showItem(o.id, i),
              })),
              { label: '+ Hình', pressed: false, run: () => addImageItem(o.id) },
            ]}
          />
        )),
      },
      {
        id: 'nextImage',
        nav: true,
        label: 'Hình sau',
        icon: 'chevronRight',
        prio: 0,
        off: at >= n - 1,
        run: () => showItem(o.id, at + 1),
      },
    );
    // Chữ trên hình sửa tại chỗ (như Canva: nháy đúp ảnh vẫn là cắt ảnh).
    list.push({
      id: 'editImgText',
      icon: 'text',
      label: item.text ? 'Sửa chữ' : '+ Text',
      title: 'Sửa chữ trên hình tại chỗ',
      prio: 5,
      run: () => {
        if (!item.text) setImageItem(o.id, { text: 'Chữ' }, at);
        store.select([o.id], { editing: o.id, editPath: 'img.text' });
      },
    });
  }
  list.push({
    id: 'imageAudio',
    icon: 'volume',
    label: '+ Audio',
    title: 'Tải audio cho hình đang hiện',
    prio: 6,
    run: () => pickFile('audio/*', (f) => addAudioFile(o.id, f)),
  });
  if (objs.length === 1) {
    list.push(...previewItem(o, 7, objAudio(o, at)));
    list.push(imageTriggerItem(o, items.length, 8));
    // Chế độ Block (SPEC §3, bản 2.1): đặt thêm hình, text, icon vào trong khung của Hình.
    list.push({
      id: 'blockMode',
      label: 'Chế độ Block',
      text: 'Block',
      title: 'Bật: kéo hình, text, icon khác vào trong khung của Hình này',
      prio: 9,
      pressed: isFrameImage(o),
      run: () => void setBlockMode(o.id, !isFrameImage(o)),
    });
  }
  return list;
}

/**
 * Trigger của Hình (quick menu): các lựa chọn nhanh khi bấm vào Hình: phóng to, Hình kế tiếp,
 * trình chiếu, mở Layer; "+ Trigger mới" thêm trigger trống rồi chỉnh ở Panel.
 */
function imageTriggerItem(o: Obj, count: number, prio: number): QItem {
  const slide = store.slide;
  const lesson = slide.layers.find((l) => l.kind === 'lesson');
  const on = (action: string) => hasSelfClick(slide, o.id, action);
  const multi = count > 1;
  // Bản 2.1 (SPEC §8.4.1 mục 15): ba Quick Trigger cố định, "+ Trigger mới", gạch ngang, rồi tối đa 3
  // trigger mới nhất của chính Hình này. Layer Task và layer khác thêm qua "+ Trigger mới" (chỉnh ở Panel).
  const recent = slide.triggers
    .filter((t) => t.source === o.id)
    .slice(-3)
    .reverse();
  return {
    id: 'trigger',
    label: 'Trigger khi bấm',
    icon: 'trigger',
    title: 'Trigger: việc xảy ra khi bấm vào hình',
    prio,
    pop: pop((close) => (
      <Choices
        close={close}
        list={[
          {
            label: 'Bấm để phóng to',
            pressed: on('zoomObj'),
            run: () => toggleSelfClick(o.id, 'zoomObj', 'Phóng to khi bấm'),
          },
          ...(multi
            ? [
                {
                  label: 'Bấm để Hình / Chữ tiếp theo',
                  pressed: on('nextImage'),
                  run: () => toggleSelfClick(o.id, 'nextImage', 'Hình kế tiếp khi bấm', 'next'),
                },
              ]
            : []),
          ...(lesson
            ? [
                {
                  label: `Bấm để mở layer "${lesson.name}"`,
                  run: () => void addClickTrigger(o.id, lesson.id),
                },
              ]
            : []),
          { label: '+ Trigger mới (chỉnh ở Panel)', run: () => void addClickTrigger(o.id, null) },
          ...(recent.length
            ? [
                { label: '', sep: true, run: () => undefined },
                ...recent.map((t) => ({
                  label: describeTrigger(t, slide),
                  run: () => revealInPanel('Trigger', `[data-trigger="${t.id}"]`),
                })),
              ]
            : []),
        ]}
      />
    )),
  };
}

/** "+ Trigger khi bấm": popover chọn layer sẽ hiện (chi tiết chỉnh ở Panel › Trigger). */
function triggerItem(o: Obj, prio: number): QItem {
  const layers = store.slide.layers.filter((l) => !l.base);
  return {
    id: 'trigger',
    label: '+ Trigger khi bấm',
    text: '+ Trigger ▾',
    prio,
    pop: pop((close) => (
      <Choices
        close={close}
        list={[
          ...layers.map((l) => ({
            label: `Hiện layer "${l.name}"`,
            run: () => void addClickTrigger(o.id, l.id),
          })),
          { label: 'Trigger trống (chỉnh ở Panel)', run: () => void addClickTrigger(o.id, null) },
        ]}
      />
    )),
  };
}
const layerItem = (o: Obj, prio: number): QItem => ({
  id: 'ownLayer',
  label: 'Tạo layer',
  title: 'Tạo layer từ đối tượng: bấm đối tượng thì hiện layer',
  prio,
  run: () => createOwnedLayer(o.id),
});
/** Nền (Text, Block): một nút mở bảng màu theme, có "Không nền" và "Theo theme" (như Canva, PowerPoint). */
const fillItem = (objs: Obj[], prio: number, title: string): QItem => ({
  id: 'fill',
  label: 'Nền',
  text: 'Nền ▾',
  title,
  prio,
  multi: true,
  pressed: every(objs, (x) => !!x.style?.fill && x.style.fill !== 'none'),
  pop: pop((close) => (
    <Swatches
      value={styleOf(objs[0]).fill as string | undefined}
      none="Không nền"
      onPick={(c) =>
        setStyle(
          objs.map((o) => o.id),
          { fill: c },
        )
      }
      close={close}
    />
  )),
});
const colorItem = (objs: Obj[], key: 'fill' | 'color', label: string, prio: number): QItem => ({
  id: `color-${key}`,
  label,
  text: `${label} ▾`,
  prio,
  multi: true,
  pop: pop((close) => (
    <Swatches
      value={styleOf(objs[0])[key] as string | undefined}
      auto={key === 'color'}
      onPick={(c) =>
        setStyle(
          objs.map((o) => o.id),
          { [key]: c },
        )
      }
      close={close}
    />
  )),
});

function buttonItems(objs: Obj[]): QItem[] {
  const o = objs[0];
  const ids = objs.map((x) => x.id);
  const press = String(o.fx?.press ?? 'theme');
  return [
    {
      id: 'editText',
      icon: 'text',
      label: 'Sửa chữ',
      title: 'Sửa chữ tại chỗ (Enter)',
      keys: 'Enter',
      prio: 1,
      run: () => enterObject(o.id),
    },
    {
      ...colorItem(objs, 'fill', 'Màu nút', 2),
      text: undefined,
      node: colorChip(resolveStyle(o, store.course.theme, store.course.frame).fill),
    },
    {
      id: 'press',
      label: 'Kiểu bấm',
      icon: 'press',
      prio: 3,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={PRESS_FX.map((p) => ({
            label: PRESS_LABEL[p] ?? p,
            pressed: press === p,
            run: () => setFx(ids, { press: p }),
          }))}
        />
      )),
    },
    { ...triggerItem(o, 4), text: undefined, icon: 'trigger' },
    { ...layerItem(o, 5), icon: 'layerAdd' },
    ...(objs.length === 1 ? previewItem(o, 6, objAudio(o, store.getState().shown[o.id] ?? 0)) : []),
  ];
}

function lineItems(objs: Obj[]): QItem[] {
  const ids = objs.map((o) => o.id);
  const st = styleOf(objs[0]);
  return [
    colorItem(objs, 'color', 'Màu', 1),
    {
      id: 'strokeW',
      label: 'Độ dày',
      text: 'Độ dày ▾',
      prio: 2,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => ({
            label: `${w}`,
            pressed: st.strokeW === w,
            run: () => setStyle(ids, { strokeW: w }),
          }))}
        />
      )),
    },
    {
      id: 'cap',
      label: 'Đầu nét',
      text: 'Đầu nét ▾',
      prio: 3,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[
            {
              label: 'Tròn',
              pressed: st.cap !== 'butt',
              run: () => setStyle(ids, { cap: 'round' }),
            },
            {
              label: 'Vuông',
              pressed: st.cap === 'butt',
              run: () => setStyle(ids, { cap: 'butt' }),
            },
          ]}
        />
      )),
    },
  ];
}

function backdropItems(objs: Obj[]): QItem[] {
  const ids = objs.map((o) => o.id);
  const o = objs[0];
  const op = styleOf(o).opacity;
  const frame = store.course.frame;
  const covered = o.x <= 0 && o.y <= 0 && o.w >= frame.w && o.h >= frame.h;
  return [
    colorItem(objs, 'fill', 'Màu', 1),
    {
      id: 'opacity',
      label: 'Độ đậm',
      text: 'Độ đậm ▾',
      prio: 2,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[0.25, 0.5, 0.75, 1].map((v) => ({
            label: `${v * 100}%`,
            pressed: op === v,
            run: () => setStyle(ids, { opacity: v }),
          }))}
        />
      )),
    },
    {
      id: 'cover',
      label: 'Phủ kín khung',
      prio: 3,
      pressed: covered,
      off: covered,
      run: () => coverFrame(o.id),
    },
  ];
}

function mediaItems(objs: Obj[]): QItem[] {
  const o = objs[0];
  const video = o.type === 'video';
  const cfg = (patch: Record<string, unknown>) =>
    setProps([o.id], { config: { ...o.config, ...patch } });
  const src = typeof o.config?.src === 'string' && o.config.src ? o.config.src : null;
  const list: QItem[] = [
    ...(video ? [] : previewItem(o, 1, src)),
    {
      id: 'mediaFile',
      icon: 'upload',
      label: video ? 'Tải video lên…' : 'Tải âm thanh lên…',
      text: 'Tải lên',
      prio: 1,
      run: () =>
        pickFile(video ? 'video/*' : 'audio/*', (f) =>
          attachAsset(f, video ? 'video' : 'audio', 'Đổi tệp media', o.id, (d, ref) => {
            d.config = { ...d.config, src: ref };
          }),
        ),
    },
    {
      id: 'mediaLink',
      label: 'Link…',
      prio: 2,
      run: () =>
        void confirmDialog({
          title: 'Link media',
          input: {
            label: 'Link',
            value:
              typeof o.config?.src === 'string' && !o.config.src.startsWith('asset:')
                ? o.config.src
                : '',
          },
          confirmLabel: 'Đặt link',
        }).then((r) => r.ok && cfg({ src: r.value.trim() || null })),
    },
  ];
  if (!video) list.push(badgePosItem(o, 3));
  return list;
}

/** Vị trí biểu tượng media ở góc đối tượng. */
function badgePosItem(o: Obj, prio: number): QItem {
  return {
    id: 'badgePos',
    label: 'Vị trí biểu tượng',
    text: 'Vị trí ▾',
    prio,
    pop: pop((close) => (
      <Choices
        close={close}
        list={(
          [
            ['tl', '↖ Trên trái'],
            ['tr', '↗ Trên phải'],
            ['bl', '↙ Dưới trái'],
            ['br', '↘ Dưới phải'],
          ] as const
        ).map(([v, l]) => ({
          label: l,
          pressed: (o.config?.badgePos ?? 'tr') === v,
          run: () => setConfig(o.id, { badgePos: v }),
        }))}
      />
    )),
  };
}

/** Quick menu của biểu tượng loa (âm của hình / nội dung đang hiện). */
function badgeItems(o: Obj, at: number): QItem[] {
  const list = o.audios ?? [];
  // Âm đang dùng: âm riêng của hình / nội dung này, không có thì âm đầu (dùng chung).
  const index = list[at] ? at : 0;
  return [
    ...previewItem(o, 1, objAudio(o, at)),
    {
      id: 'badgeFile',
      icon: 'upload',
      label: 'Đổi âm thanh…',
      prio: 2,
      run: () => pickFile('audio/*', (f) => setAudioFileAt(o.id, index, f)),
    },
    badgePosItem(o, 3),
    {
      id: 'badgeRemove',
      label: 'Gỡ âm',
      prio: 4,
      danger: true,
      run: () => void removeAudioAt(o.id, index),
    },
    {
      id: 'badgeBack',
      label: '← Đối tượng',
      title: 'Về quick menu của đối tượng',
      prio: 5,
      run: () => store.ui({ part: null }),
    },
  ];
}

function iconItems(objs: Obj[]): QItem[] {
  return [
    {
      id: 'iconPick',
      label: 'Đổi icon',
      text: 'Icon ▾',
      prio: 1,
      multi: true,
      pop: pop((close) => (
        <div className="qm-icons" role="group" aria-label="Biểu tượng" data-lecture="icons">
          {LECTURE_ICON_NAMES.map((n) => (
            <button
              key={n}
              type="button"
              className="pn-iconbtn"
              aria-label={`Biểu tượng ${n}`}
              aria-pressed={objs.every((o) => o.config?.icon === n)}
              onClick={() => {
                objs.forEach((o) => setProps([o.id], { config: { ...o.config, icon: n } }));
                close();
              }}
            >
              <LectureIcon name={n} />
            </button>
          ))}
        </div>
      )),
    },
    colorItem(objs, 'color', 'Màu', 2),
  ];
}

/** Quiz vùng bấm chứa Hotspot này (Hotspot là đáp án của quiz: G7). */
function zoneQuiz(o: Obj): Obj | null {
  for (const l of store.slide.layers)
    for (const q of l.objects)
      if (
        q.type === 'hotspotQuiz' &&
        Array.isArray(q.config?.zones) &&
        (q.config.zones as string[]).includes(o.id)
      )
        return q;
  return null;
}

function hotspotItems(objs: Obj[]): QItem[] {
  const o = objs[0];
  const shape = String(o.config?.shape ?? 'rect');
  const list: QItem[] = [];
  const quiz = objs.length === 1 ? zoneQuiz(o) : null;
  if (quiz) {
    const correct = (Array.isArray(quiz.config?.correct) ? quiz.config.correct : []) as string[];
    const right = correct.includes(o.id);
    list.push(
      {
        id: 'zoneRight',
        label: right ? 'Vùng đúng ✓' : 'Đặt là vùng đúng',
        prio: 1,
        pressed: right,
        run: () =>
          editCard(quiz.id, 'Sửa quiz', (d) => {
            d.correct = right ? correct.filter((z) => z !== o.id) : [...correct, o.id];
          }),
      },
      {
        id: 'toQuiz',
        label: `→ ${quiz.name}`,
        title: 'Chọn quiz chứa vùng này',
        prio: 2,
        run: () => selectAnywhere(quiz.id),
      },
    );
  }
  list.push(
    {
      id: 'hsShape',
      label: 'Dạng vùng bấm',
      text: shape === 'circle' ? 'Tròn ▾' : 'Chữ nhật ▾',
      prio: 3,
      multi: true,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[
            {
              label: 'Chữ nhật',
              pressed: shape !== 'circle',
              run: () => objs.forEach((x) => setConfig(x.id, { shape: 'rect' })),
            },
            {
              label: 'Tròn',
              pressed: shape === 'circle',
              run: () => objs.forEach((x) => setConfig(x.id, { shape: 'circle' })),
            },
          ]}
        />
      )),
    },
    triggerItem(o, 4),
    layerItem(o, 5),
  );
  return list;
}

/** Chọn một đối tượng ở bất kỳ layer nào của slide đang mở (chuyển layer nếu cần). */
function selectAnywhere(id: string) {
  const layer = store.slide.layers.find((l) => l.objects.some((x) => x.id === id));
  if (!layer) return;
  if (layer.id !== store.getState().layerId) store.gotoLayer(layer.id);
  const o = findObj(store.layer, id);
  store.select([id], { scope: o?.parent ?? null, groupScope: null });
}

/** Ô số Khoảng cách của Block trong quick menu (đợt dùng thử B1-06): số hiện tại, tăng / giảm, đặt lại. */
function QuickGap({ o }: { o: Obj }) {
  const course = store.course;
  const u = Math.min(course.frame.w, course.frame.h) / 1080;
  const lay = store.layer.objects.find((x) => x.id === o.id)?.layout ?? o.layout!;
  const gap = Math.round(gapOf(course.theme, lay, u));
  const set = (v: number) =>
    void setLayout(o.id, { gap: Math.max(0, Math.min(400, v)) }, `gap:${o.id}`);
  return (
    <div className="qm-gap" data-testid="quick-gap">
      <button
        type="button"
        className="qm-choice"
        aria-label="Giảm khoảng cách"
        onClick={() => set(gap - 4)}
      >
        −
      </button>
      <input
        className="ui-input"
        aria-label="Khoảng cách"
        inputMode="numeric"
        key={gap}
        defaultValue={gap}
        onBlur={(e) => {
          const n = Number(e.currentTarget.value);
          if (Number.isFinite(n) && n !== gap) set(Math.round(n));
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button
        type="button"
        className="qm-choice"
        aria-label="Tăng khoảng cách"
        onClick={() => set(gap + 4)}
      >
        +
      </button>
      <button
        type="button"
        className="qm-choice"
        disabled={lay.gap === BLOCK_SPACING.gap && lay.padding === BLOCK_SPACING.padding}
        title="Đưa khoảng cách và lề về thông số gốc của Block (khoảng cách 20, lề 0)"
        onClick={() => void resetBlockSpacing(o.id)}
      >
        Đặt lại
      </button>
    </div>
  );
}

function blockItems(objs: Obj[]): QItem[] {
  const o = objs[0];
  const lay = o.layout ?? { mode: 'flex' as const };
  const grid = lay.mode === 'grid';
  const row = (lay.dir ?? 'row') === 'row';
  const course = store.course;
  const u = Math.min(course.frame.w, course.frame.h) / 1080;
  const gap = Math.round(gapOf(course.theme, lay, u));
  // Đợt dùng thử B1-06: thanh của Block = Ngang / Dọc, Căn, + Cột, + Hàng, Khoảng cách; còn lại vào ⋯.
  const list: QItem[] = [];
  if (!grid)
    list.push({
      id: 'dir',
      label: 'Hướng dàn',
      text: row ? '⇄ Ngang ▾' : '⇅ Dọc ▾',
      prio: 1,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[
            { label: '⇄ Ngang', pressed: row, run: () => setLayout(o.id, { dir: 'row' }) },
            { label: '⇅ Dọc', pressed: !row, run: () => setLayout(o.id, { dir: 'column' }) },
          ]}
        />
      )),
    });
  // Trong Task: mẫu bố cục cho mọi Block con (0.7.32, SPEC §6.5), cùng bộ mẫu với Block gốc.
  const task = store.layer;
  if (task.kind === 'task' && o.id !== rootBlockOf(task)?.id) {
    const now = rootPresetOf(task, o.id);
    list.push({
      id: 'blockLayout',
      label: 'Bố cục Block',
      text: 'Bố cục ▾',
      title: 'Mẫu bố cục cho Block này: 1 màn, 2 màn theo tỉ lệ, 3 hàng, lưới',
      prio: 2,
      pop: pop((close) => (
        <Choices
          close={close}
          list={ROOT_PRESETS.map((p) => ({
            label: p.label,
            pressed: now === p.id,
            run: () => void setRootLayout(task.id, p.id, o.id),
          }))}
        />
      )),
    });
  }
  list.push({
    id: 'blockAlign',
    label: 'Căn trong Block',
    text: 'Căn ▾',
    prio: 2,
    pop: pop((close) => (
      <Choices
        close={close}
        list={[
          ...(['start', 'center', 'end'] as const).map((v) => ({
            label: `Dòng: ${{ start: 'đầu', center: 'giữa', end: 'cuối' }[v]}`,
            pressed: (lay.justify ?? 'start') === v,
            run: () => setLayout(o.id, { justify: v }),
          })),
          ...(['start', 'center', 'end', 'stretch'] as const).map((v) => ({
            label: `Chiều kia: ${{ start: 'đầu', center: 'giữa', end: 'cuối', stretch: 'giãn' }[v]}`,
            pressed: (lay.align ?? 'stretch') === v,
            run: () => setLayout(o.id, { align: v }),
          })),
        ]}
      />
    )),
  });
  // Đồng bộ 10, B1.6: luôn có "+ Cột" và "+ Hàng". Lưới: thêm cột / hàng ô trống. Block ngang: "+ Cột" thêm
  // một con, "+ Hàng" chuyển thành lưới 2 hàng; Block dọc ngược lại.
  const flowKids = childrenOf(store.layer, o.id).filter((c) => !c.free).length;
  const canGrid = !grid && flowKids > 0 && flowKids <= 12;
  list.push({
    id: grid ? 'addCol' : row ? 'addChild' : 'toGridCol',
    label: '+ Cột',
    title: grid
      ? 'Thêm một cột ô trống vào bên phải lưới'
      : row
        ? 'Thêm một cột vào cuối Block'
        : 'Thêm cột: Block thành lưới 2 cột (nội dung cũ ở cột 1)',
    prio: 3,
    off: !grid && !row && !canGrid,
    run: () =>
      grid ? void addGridLine(o.id, 'col') : row ? void addBlockChild(o.id) : void flexToGrid(o.id),
  });
  list.push({
    id: grid ? 'addRow' : !row ? 'addChild' : 'toGridRow',
    label: '+ Hàng',
    title: grid
      ? 'Thêm một hàng ô trống vào cuối lưới'
      : !row
        ? 'Thêm một hàng vào cuối Block'
        : 'Thêm hàng: Block thành lưới 2 hàng (nội dung cũ ở hàng 1)',
    prio: 3,
    off: !grid && row && !canGrid,
    run: () =>
      grid
        ? void addGridLine(o.id, 'row')
        : !row
          ? void addBlockChild(o.id)
          : void flexToGrid(o.id),
  });
  list.push(
    {
      id: 'gap',
      label: 'Khoảng cách',
      text: `Khoảng cách ${gap} ▾`,
      title: 'Khoảng cách giữa các con của Block',
      prio: 4,
      pop: pop(() => <QuickGap o={o} />),
    },
    { ...fillItem([o], 11, 'Nền của Block: màu theme, không nền, hoặc theo theme'), more: true },
    {
      id: 'saveTpl',
      label: 'Lưu vào Mẫu của tôi…',
      prio: 12,
      more: true,
      run: () => void saveBlockTemplate(o.id),
    },
    {
      id: 'unwrap',
      label: 'Bỏ Block',
      title: 'Bỏ Block, giữ các con',
      prio: 13,
      more: true,
      run: () => unwrapBlock(o.id),
    },
    {
      id: 'clip',
      label: 'Cắt phần tràn',
      prio: 13,
      more: true,
      pressed: !!o.clip,
      run: () => setProps([o.id], { clip: !o.clip }),
    },
  );
  if (!grid)
    list.push({
      id: 'wrap',
      label: 'Xuống dòng',
      prio: 13,
      more: true,
      pressed: !!lay.wrap,
      run: () => setLayout(o.id, { wrap: !lay.wrap }),
    });
  return list;
}

/** Căn 6 hướng và chia đều (nhiều đối tượng, nhóm). */
function arrangeItem(n: number, prio: number): QItem {
  return {
    id: 'arrange',
    label: 'Căn và chia đều',
    icon: 'alignLeft',
    title: 'Căn và chia đều',
    prio,
    // Đồng bộ 10, B3: mục sổ xuống là lưới icon, rê chuột có chú thích.
    pop: pop((close) => (
      <IconChoices
        close={close}
        label="Căn và chia đều"
        list={[
          { icon: 'alignLeft', label: 'Căn trái', run: () => alignSelection('left') },
          { icon: 'alignHCenter', label: 'Căn giữa ngang', run: () => alignSelection('hcenter') },
          { icon: 'alignRight', label: 'Căn phải', run: () => alignSelection('right') },
          { icon: 'alignTop', label: 'Căn trên', run: () => alignSelection('top') },
          { icon: 'alignVCenter', label: 'Căn giữa dọc', run: () => alignSelection('vcenter') },
          { icon: 'alignBottom', label: 'Căn dưới', run: () => alignSelection('bottom') },
          ...(n >= 3
            ? [
                {
                  icon: 'distH' as const,
                  label: 'Chia đều ngang',
                  run: () => distributeSelection('h'),
                },
                {
                  icon: 'distV' as const,
                  label: 'Chia đều dọc',
                  run: () => distributeSelection('v'),
                },
              ]
            : []),
        ]}
      />
    )),
  };
}

/** Lưới icon trong bảng sổ của quick menu; mỗi icon có tên đọc và chú thích khi rê chuột. */
function IconChoices({
  list,
  close,
  label,
}: {
  list: { icon: IconName; label: string; run: () => void }[];
  close: () => void;
  label: string;
}) {
  return (
    <div className="qm-iconchoices" role="group" aria-label={label}>
      {list.map((c) => (
        <button
          key={c.label}
          type="button"
          className="qm-btn qm-btn--icon"
          aria-label={c.label}
          title={c.label}
          onClick={() => {
            c.run();
            close();
          }}
        >
          <Icon name={c.icon} />
        </button>
      ))}
    </div>
  );
}

/** Hạ độ ưu tiên (nút của cấp ngoài khi đang ở một phần). */
const later = (items: QItem[]): QItem[] => items.map((i) => ({ ...i, prio: i.prio + 10 }));

function cardItems(o: Obj, part: string | null): { kind: string; items: QItem[] } {
  const card = o.card as unknown as CardData;
  const def = part ? FORM_PARTS[card.form]?.find((d) => d.key === part) : null;
  // Phần đang chọn: nút của phần trước, nút của cả card lùi sau (thường vào `⋯`).
  if (part)
    return {
      kind: 'card-part',
      items: [
        ...partItems(o, part, def?.label ?? part, !!def, def?.kind),
        // Card Đọc: bôi chữ trong Nội dung (đang sửa tại chỗ) rồi đánh dấu là Từ mới.
        ...(card.form === 'read' && part === 'body'
          ? [
              {
                id: 'markVocab',
                label: 'Đánh dấu từ (chữ đang bôi là Từ mới)',
                text: 'Đánh dấu từ',
                prio: 2,
                run: () => {
                  const sel = (window.getSelection()?.toString() ?? '').trim();
                  if (!markVocab(o, sel))
                    toast('Bôi chữ trong Nội dung trước (bấm đúp để sửa).', 'warn');
                },
              } satisfies QItem,
            ]
          : []),
        ...later(cardItems(o, null).items),
      ],
    };
  const items: QItem[] = [
    {
      id: 'preset',
      label: 'Đổi mẫu',
      text: 'Đổi mẫu ▾',
      prio: 1,
      pop: pop(() => <QuickPresets o={o} />),
    },
    { id: 'parts', label: 'Phần', text: 'Phần ▾', prio: 2, pop: pop(() => <QuickParts o={o} />) },
  ];
  // Card Đọc (0.10.27): chế độ phát âm Đoạn / Câu / Từ ngay trên thanh.
  if (card.form === 'read')
    items.push({
      id: 'readMode',
      label: 'Chế độ phát âm',
      text: `${READ_MODES.find((m) => m.id === readModeOf(card.read))?.label ?? 'Đoạn'} ▾`,
      prio: 2,
      pop: pop(() => <QuickReadMode o={o} />),
    });
  if (hasFormFields(o))
    items.push({
      id: 'form',
      label: 'Riêng của dạng',
      text: 'Dạng ▾',
      prio: 3,
      pop: pop(() => <QuickForm o={o} />),
    });
  items.push({
    id: 'saveTpl',
    label: 'Lưu vào Mẫu của tôi…',
    text: 'Lưu mẫu',
    prio: 4,
    run: () => void saveCardTemplate(o.id),
  });
  return { kind: 'card', items };
}

/** Một phần của card / quiz đang chọn: sửa chữ, tắt phần, về card. */
/**
 * Phần của card / quiz đang chọn (0.10.26): Khung hình, Nút Audio, Text trong card dùng cùng nút, biểu tượng và
 * thứ tự như khi là khối độc lập (`imageItems`, `textItems`, `previewItem`), trừ cỡ chữ (−A A +A) của Text.
 * Chỉ có nút mà dữ liệu card hỗ trợ (card không có màu nền / hình dạng riêng từng phần).
 */
function partItems(
  o: Obj,
  part: string,
  label: string,
  switchable: boolean,
  kind?: string,
): QItem[] {
  const textEl = () =>
    document.querySelector<HTMLElement>(
      `[data-testid="canvas"] [data-oid="${CSS.escape(o.id)}"] [data-part="${CSS.escape(part)}"] [data-edit], [data-testid="canvas"] [data-oid="${CSS.escape(o.id)}"] [data-edit][data-part="${CSS.escape(part)}"]`,
    );
  const items: QItem[] = [];
  const quiz = o.type === 'quizCard';
  const at = Math.max(0, store.getState().shown[o.id] ?? 0);
  const base = quiz ? `questions.${at}.media` : 'media';
  const imgPath = `${base}.img`;
  const audPath = quiz ? `${base}.audio` : 'media.aud';
  const data = (quiz ? o.quiz : o.card) as unknown as Record<string, unknown> | undefined;
  const dig = (path: string) =>
    path
      .split('.')
      .reduce<unknown>((c, k) => (c as Record<string, unknown> | undefined)?.[k], data);
  const upload = (type: 'image' | 'audio', path: string, what: string, partKey: string) =>
    pickFile(`${type}/*`, (f) =>
      attachAsset(f, type, what, o.id, (d, ref) => {
        const dd = (d.type === 'quizCard' ? d.quiz : d.card) as unknown as Record<string, unknown>;
        setPath(dd, path, ref);
        const c = dd as { parts?: Record<string, boolean> };
        c.parts = { ...(c.parts ?? {}), [partKey]: true };
      }),
    );
  if (kind === 'img') {
    const src = dig(imgPath);
    items.push({
      id: 'changeImage',
      icon: 'image',
      label: src ? 'Đổi ảnh…' : 'Tải ảnh lên…',
      prio: 1,
      run: () => upload('image', imgPath, 'Đổi ảnh', part),
    });
    if (!quiz) {
      const ratio = (o.card as unknown as CardData).ratio ?? '';
      items.push({
        id: 'ratio',
        label: 'Tỉ lệ',
        icon: 'ratio',
        title: `Tỉ lệ hình: ${ratio || 'theo mẫu'}`,
        prio: 1,
        pop: pop((close) => (
          <Choices
            close={close}
            list={IMG_RATIOS.map((r) => ({
              label: r,
              pressed: ratio === r,
              run: () => setCardPath(o.id, 'ratio', r),
            }))}
          />
        )),
      });
    }
    if (src)
      items.push({
        id: 'crop',
        label: 'Chỉnh khung ảnh',
        prio: 4,
        run: () => store.select([o.id], { cropping: o.id, part: 'img' }),
      });
  }
  if (kind === 'audio') {
    items.push({
      id: 'imageAudio',
      icon: 'volume',
      label: dig(audPath) ? 'Đổi audio…' : '+ Audio',
      title: 'Tải audio cho nút này',
      prio: 1,
      run: () => upload('audio', audPath, 'Đổi audio', part),
    });
    const ref = dig(audPath);
    if (typeof ref === 'string' && ref) items.push(...previewItem(o, 2, ref));
  }
  if (textEl())
    items.push({
      id: 'editPart',
      label: 'Sửa chữ',
      icon: 'text',
      prio: 1,
      run: () => {
        const el = textEl();
        if (el) store.select([o.id], { editing: o.id, editPath: el.dataset.edit!, part });
      },
    });
  if (switchable)
    items.push({
      id: 'partOff',
      label: `Tắt phần ${label}`,
      prio: 2,
      run: () => {
        editCard<{ parts?: Record<string, boolean> }>(o.id, 'Bật / tắt phần', (c) => {
          c.parts = { ...(c.parts ?? {}), [part]: false };
        });
        store.ui({ part: null });
      },
    });
  items.push({
    id: 'backCard',
    label: o.type === 'quizCard' ? '← Quiz' : '← Card',
    title: 'Về cả card (Esc)',
    keys: 'Esc',
    prio: 3,
    run: () => store.ui({ part: null }),
  });
  return items;
}

/** Quiz Card: ngữ cảnh theo câu đang hiện (G6) + Chấm, Đổi mẫu, Phần (G4). */
function quizCardItems(
  o: Obj,
  part: string | null,
  shown: Record<string, number>,
): { kind: string; items: QItem[] } {
  const quiz = o.quiz as unknown as QuizData;
  // Cấp Câu (SPEC §8.5.1) = ngữ cảnh "câu đang hiện"; cấp Đáp án có nút riêng chỉ ở mẫu "chọn hình".
  if (part === QUESTION_LEVEL) part = null;
  const picOpts = quiz.optView?.content
    ? optNeedsPic(quiz.optView.content)
    : variantOf(quiz).opts === 'image';
  if (part?.startsWith('opt:') && !picOpts) part = 'opts';
  if (part?.startsWith('opt:')) {
    const at = Math.min(quiz.questions.length - 1, Math.max(0, shown[o.id] ?? 0));
    const q = quiz.questions[at];
    const j = (q?.options ?? []).findIndex((x) => x.id === part!.slice(4));
    const op = q?.options?.[j];
    if (op)
      return {
        kind: 'quiz-option',
        items: [
          {
            id: 'optPic',
            label: `Hình đáp án ${j + 1}`,
            text: 'Hình ▾',
            title: 'Tải ảnh, chọn icon hoặc emoji',
            prio: 1,
            pop: pop((close) => (
              <OptionPicMenu
                o={o}
                base={`questions.${at}.options.${j}`}
                op={op}
                n={j + 1}
                close={close}
              />
            )),
          },
          {
            id: 'backQuiz',
            label: '← Câu',
            title: 'Về câu đang hiện (Esc)',
            keys: 'Esc',
            prio: 2,
            run: () => store.ui({ part: QUESTION_LEVEL }),
          },
        ],
      };
  }
  if (part && part !== 'opts') {
    const def = QUIZ_PARTS.find((d) => d.key === part);
    return {
      kind: 'card-part',
      items: [
        ...partItems(o, part, def?.label ?? part, !!def, def?.kind),
        ...later(quizCardItems(o, null, shown).items),
      ],
    };
  }
  const n = quiz.questions.length;
  const at = Math.min(n - 1, Math.max(0, shown[o.id] ?? 0));
  const q = quiz.questions[at];
  const editQ = (label: string, fn: (d: NonNullable<typeof q>) => void) =>
    editCard<QuizData>(o.id, label, (d) => d.questions[at] && fn(d.questions[at]));
  // Bộ chuyển ‹ Câu x / y › (SPEC §5.1, bản 1.4): nút ‹ › nằm hai bên ô câu.
  const items: QItem[] = [
    ...(n > 1
      ? [
          {
            id: 'prevQ',
            label: 'Câu trước',
            icon: 'chevronLeft' as const,
            prio: 1,
            off: at === 0,
            run: () => showItem(o.id, at - 1),
          },
        ]
      : []),
    {
      id: 'question',
      label: `Câu ${at + 1} / ${n}`,
      text: `Câu ${at + 1}/${n} ▾`,
      title: 'Kiểu câu, câu hỏi, đáp án, đáp án đúng',
      prio: 1,
      pop: pop(() => <QuickQuestion o={o} />),
    },
    ...(n > 1
      ? [
          {
            id: 'nextQ',
            label: 'Câu sau',
            icon: 'chevronRight' as const,
            prio: 1,
            off: at >= n - 1,
            run: () => showItem(o.id, at + 1),
          },
        ]
      : []),
  ];
  if (q) {
    const choice = q.kind === 'one' || q.kind === 'many' || q.kind === 'tf';
    const paired = q.kind === 'dnd-pairs' || q.kind === 'dnd-topbottom' || q.kind === 'link';
    if (choice)
      items.push({
        id: 'addOption',
        label: q.kind === 'tf' ? '+ Dòng' : '+ Đáp án',
        prio: 2,
        off: (q.options ?? []).length >= 8,
        run: () =>
          editQ(
            'Thêm đáp án',
            (d) =>
              void (d.options = [
                ...(d.options ?? []),
                { id: newId('op'), text: 'Đáp án', img: null, emoji: null },
              ]),
          ),
      });
    if (paired)
      items.push({
        id: 'addPair',
        label: '+ Cặp',
        prio: 2,
        off: (q.pairs ?? []).length >= 8,
        run: () =>
          editQ(
            'Thêm cặp',
            (d) => void (d.pairs = [...(d.pairs ?? []), { item: 'Thẻ', target: 'Đích' }]),
          ),
      });
  }
  items.push(
    {
      id: 'addQuestion',
      label: '+ Câu',
      prio: 3,
      off: n >= 20,
      run: () => {
        editCard<QuizData>(o.id, 'Thêm câu', (d) => {
          d.questions.push(newQuestion(quizPreset(d.preset)?.kinds[0] ?? 'one', d.preset));
        });
        showItem(o.id, n);
      },
    },
    {
      id: 'grade',
      label: 'Chấm',
      text: 'Chấm ▾',
      title: 'Bài kiểm tra, lượt thử, ngưỡng đạt, xáo đáp án',
      prio: 4,
      pop: pop(() => <QuickGrade o={o} />),
    },
    {
      id: 'preset',
      label: 'Đổi mẫu',
      text: 'Đổi mẫu ▾',
      prio: 5,
      pop: pop(() => <QuickPresets o={o} />),
    },
    { id: 'parts', label: 'Phần', text: 'Phần ▾', prio: 6, pop: pop(() => <QuickParts o={o} />) },
  );
  if (n > 1)
    items.push({
      id: 'delQuestion',
      label: `Xóa câu ${at + 1}`,
      prio: 9,
      danger: true,
      run: () =>
        void confirmDialog({
          title: `Xóa câu ${at + 1}?`,
          body: 'Câu này và các đáp án của nó sẽ bị xóa (hoàn tác được).',
          confirmLabel: 'Xóa',
          danger: true,
        }).then((r) => {
          if (!r.ok) return;
          editCard<QuizData>(o.id, 'Xóa câu', (d) => void d.questions.splice(at, 1));
          showItem(o.id, Math.max(0, Math.min(at, n - 2)));
        }),
    });
  items.push({
    id: 'saveTpl',
    label: 'Lưu vào Mẫu của tôi…',
    prio: 9,
    run: () => void saveCardTemplate(o.id),
  });
  return { kind: 'quiz', items };
}

/** Quiz đối tượng: cả quiz, hoặc một đáp án đang chọn (part = "opt:<chỉ số>", G7). */
/**
 * Quick menu của FreeQuiz (phiên 20): ‹ Câu x/y › chuyển câu đang soạn; [Panel] đưa phần của câu đó lên
 * đầu Panel. Cách Submit chỉ đổi ở Panel (mục Cấu hình).
 */
/** Thêm một câu Chọn một vào FreeQuiz rồi chuyển tới câu đó (Quick menu "+ Câu mới"). */
function addFreeQuizQuestion(id: string, n: number) {
  const qid = newId('fq');
  editFreeQuiz(id, 'Thêm câu', (c) => {
    c.questions = [...c.questions, newFQuestion('pickOne', qid)];
  });
  showItem(id, n);
  revealInPanel('Câu hỏi', `[data-fq="${CSS.escape(qid)}"]`, 'start');
}

function freeQuizItems(o: Obj): { kind: string; items: QItem[] } {
  const cfg = freeQuizOf(o);
  const n = cfg.questions.length;
  const at = Math.min(n - 1, Math.max(0, store.getState().shown[o.id] ?? 0));
  const q = cfg.questions[at];
  const toPanel = () =>
    q
      ? revealInPanel('Câu hỏi', `[data-fq="${CSS.escape(q.id)}"]`, 'start')
      : revealInPanel('Câu hỏi', '[data-testid="freequiz-add-question"]', 'start');
  const items: QItem[] = [];
  if (n > 0)
    items.push(
      {
        id: 'prevQ',
        nav: true,
        label: 'Câu trước',
        icon: 'chevronLeft',
        prio: 0,
        off: at <= 0,
        run: () => showItem(o.id, at - 1),
      },
      {
        id: 'freeQuizAt',
        nav: true,
        label: `Câu ${at + 1} / ${n}`,
        text: `Câu ${at + 1}/${n} ▾`,
        title: 'Chọn câu, thêm câu mới',
        prio: 0,
        // 0.7.32 (SPEC §5.3): danh sách các câu hiện có và "+ Câu mới" ở cuối.
        pop: pop((close) => (
          <Choices
            close={close}
            list={[
              ...cfg.questions.map((x, i) => ({
                label: `Câu ${i + 1}`,
                pressed: i === at,
                run: () => {
                  showItem(o.id, i);
                  revealInPanel('Câu hỏi', `[data-fq="${CSS.escape(x.id)}"]`, 'start');
                },
              })),
              { label: '+ Câu mới', pressed: false, run: () => addFreeQuizQuestion(o.id, n) },
            ]}
          />
        )),
      },
      {
        id: 'nextQ',
        nav: true,
        label: 'Câu sau',
        icon: 'chevronRight',
        prio: 0,
        off: at >= n - 1,
        run: () => showItem(o.id, at + 1),
      },
    );
  if (n === 0)
    items.push({
      id: 'freeQuizAdd',
      label: '+ Câu mới',
      text: '+ Câu mới',
      prio: 0,
      run: () => addFreeQuizQuestion(o.id, 0),
    });
  items.push({
    id: 'freeQuizPanel',
    label: n ? `Đưa câu ${at + 1} lên đầu Panel` : 'Thêm câu ở Panel',
    text: 'Panel',
    prio: 1,
    run: toPanel,
  });
  return { kind: 'freequiz', items };
}

function quizObjItems(o: Obj, part: string | null): { kind: string; items: QItem[] } {
  const c = o.config ?? {};
  const options = (Array.isArray(c.options) ? c.options : []) as string[];
  const answer = (Array.isArray(c.answer) ? c.answer : []).map(Number);
  const multi = o.type === 'pickMany';
  const opt = part?.startsWith('opt:') ? Number(part.slice(4)) : -1;
  if (opt >= 0 && opt < options.length) {
    const right = answer.includes(opt);
    return {
      kind: 'quiz-answer',
      items: [
        {
          id: 'answerRight',
          label: right ? 'Đáp án đúng ✓' : 'Đặt là đáp án đúng',
          prio: 1,
          pressed: right,
          run: () =>
            editCard(o.id, 'Sửa quiz', (d) => {
              const rest = answer.filter((a) => a !== opt);
              d.answer = right ? rest : multi ? [...rest, opt].sort() : [opt];
            }),
        },
        {
          id: 'addOption',
          label: '+ Thêm đáp án',
          prio: 2,
          off: options.length >= 12,
          run: () => editCard(o.id, 'Sửa quiz', (d) => void (d.options = [...options, 'Đáp án'])),
        },
        {
          id: 'delOption',
          label: 'Xóa đáp án',
          prio: 3,
          danger: true,
          off: options.length <= 2,
          run: () =>
            void confirmDialog({
              title: `Xóa đáp án "${options[opt]}"?`,
              body: 'Hoàn tác được bằng Ctrl Z.',
              confirmLabel: 'Xóa',
              danger: true,
            }).then((r) => {
              if (!r.ok) return;
              editCard(o.id, 'Sửa quiz', (d) => {
                d.options = options.filter((_, k) => k !== opt);
                d.answer = answer.filter((a) => a !== opt).map((a) => (a > opt ? a - 1 : a));
              });
              store.ui({ part: null });
            }),
        },
        {
          id: 'backQuiz',
          label: '← Quiz',
          title: 'Về cả quiz (Esc)',
          keys: 'Esc',
          prio: 4,
          run: () => store.ui({ part: null }),
        },
      ],
    };
  }
  const items: QItem[] = [
    {
      id: 'answers',
      label: 'Đáp án',
      text: 'Đáp án ▾',
      title: 'Đáp án, đáp án đúng, lượt thử, điểm',
      prio: 1,
      pop: pop(() => <QuickQuizObj o={o} />),
    },
  ];
  if (o.type === 'pickOne' || multi)
    items.push({
      id: 'addOption',
      label: '+ Thêm đáp án',
      prio: 2,
      off: options.length >= 12,
      run: () => editCard(o.id, 'Sửa quiz', (d) => void (d.options = [...options, 'Đáp án'])),
    });
  if (o.type === 'dragDrop') {
    const pairs = (Array.isArray(c.pairs) ? c.pairs : []) as unknown[];
    items.push({
      id: 'addPair',
      label: '+ Cặp',
      prio: 2,
      off: pairs.length >= 8,
      run: () =>
        editCard(
          o.id,
          'Sửa quiz',
          (d) => void (d.pairs = [...pairs, { item: 'Thẻ', target: 'Đích' }]),
        ),
    });
  }
  if (o.type !== 'dragDrop')
    items.push({
      id: 'tries',
      label: 'Lượt thử',
      text: `Lượt ${typeof c.tries === 'number' && c.tries > 0 ? c.tries : '∞'} ▾`,
      prio: 3,
      pop: pop((close) => (
        <Choices
          close={close}
          list={[1, 2, 3, 5, 0].map((t) => ({
            label: t ? String(t) : 'Không giới hạn',
            pressed: c.tries === t,
            run: () => editCard(o.id, 'Sửa quiz', (d) => void (d.tries = t)),
          }))}
        />
      )),
    });
  return { kind: 'quiz-obj', items };
}

/** Nút riêng của một loại (chọn một hoặc nhiều đối tượng cùng loại). */
function typeItems(type: Obj['type'], objs: Obj[], shown: Record<string, number>): QItem[] {
  switch (type) {
    case 'text':
      return textItems(objs);
    case 'image':
      return imageItems(objs, shown);
    case 'button':
      return buttonItems(objs);
    case 'line':
      return lineItems(objs);
    case 'backdrop':
      return backdropItems(objs);
    case 'audio':
    case 'video':
      return mediaItems(objs);
    case 'icon':
      return iconItems(objs);
    case 'hotspot':
      return hotspotItems(objs);
    case 'block':
      return blockItems(objs);
    default:
      return [];
  }
}

/** Ngữ cảnh của thứ đang chọn; null = không hiện quick menu. */
/**
 * Quick menu của Task: Bố cục Block gốc, Đổi bên, Nhân đôi, Ẩn khỏi menu, Lưu vào Mẫu của tôi; `⋯` có Áp
 * mẫu và Xóa. Mọi lệnh gọi đúng hàm mà Panel Task đang gọi.
 */
function taskContext(task: Layer): QuickCtx {
  const preset = rootPresetOf(task);
  const panes = rootPanes(task);
  const hidden = !!task.task?.hidden;
  // Task dạng có khối (mốc 10 đợt 6): "Bố cục" là bố cục theo khối; không có Đổi bên.
  const blocks = hasBlocks(task);
  const items: QItem[] = [
    blocks
      ? {
          id: 'task-layout',
          label: 'Bố cục',
          text: 'Bố cục',
          title: 'Bố cục: Ảnh trên, Ảnh trái, Ảnh phải, Không ảnh',
          prio: 1,
          pop: pop((close) => (
            <Choices
              close={close}
              list={layoutsFor(task).map((l) => ({
                label: l.label,
                pressed: activeLayout(task) === l.id,
                run: () => changeTaskLayout(task.id, l.id),
              }))}
            />
          )),
        }
      : {
          id: 'task-layout',
          label: 'Bố cục Block gốc',
          text: 'Bố cục',
          title: 'Bố cục Block gốc: 1 màn, 2 màn theo tỉ lệ, 3 hàng, lưới',
          prio: 1,
          pop: pop((close) => (
            <Choices
              close={close}
              list={ROOT_PRESETS.map((p) => ({
                label: p.label,
                pressed: preset === p.id,
                run: () => void setRootLayout(task.id, p.id),
              }))}
            />
          )),
        },
    {
      id: 'task-swap',
      label: 'Đổi bên',
      text: '⇄ Đổi bên',
      title: 'Đổi chỗ hai màn (chỉ khi Task có 2 màn)',
      prio: 2,
      off: blocks || panes?.length !== 2,
      run: () => swapPanes(task.id),
    },
    {
      id: 'task-dup',
      label: 'Nhân đôi Task',
      icon: 'copy',
      prio: 3,
      run: () => duplicateLayer(task.id),
    },
    {
      id: 'task-hide',
      label: hidden ? 'Hiện Task trên menu' : 'Ẩn Task khỏi menu',
      icon: hidden ? 'eyeOff' : 'eye',
      pressed: hidden,
      prio: 4,
      run: () => toggleTaskHidden(task.id),
    },
    {
      id: 'task-save',
      label: 'Lưu vào Mẫu của tôi…',
      text: 'Lưu mẫu',
      title: 'Lưu Task này vào Mẫu của tôi',
      prio: 5,
      run: () => void saveTaskTemplate(task.id),
    },
  ];
  const menu: MenuEntry[] = [
    {
      id: 'task-apply',
      label: 'Áp mẫu…',
      pop: pop((close) => (
        <TaskTemplateGrid
          lessonId={task.parent ?? ''}
          title="Áp mẫu"
          onPick={(key) => void applyTaskTemplate(task.id, key)}
          onClose={close}
        />
      )),
    },
    { id: 'task-sep', label: '', sep: true },
    { id: 'task-del', label: 'Xóa Task', danger: true, run: () => void deleteLayer(task.id) },
  ];
  return { kind: 'task', title: `Task: ${task.name}`, items, menu };
}

export function quickContext(): QuickCtx | null {
  const s = store.getState();
  if (!s.course || s.preview || s.course.status === 'done' || s.viewOnly || s.cropping) return null;
  const layer = store.layer;
  const objs = s.sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  // Đang soạn một Task mà chưa chọn đối tượng nào: quick menu của Task (đợt D–L 4, SPEC §8.4.1).
  if (!objs.length) return layer.kind === 'task' ? taskContext(layer) : null;
  const ids = objs.map((o) => o.id);
  const one = objs.length === 1 ? objs[0] : null;
  const menu = objectMenu(objs);
  const title = one ? one.name : `${objs.length} đối tượng`;

  // Đối tượng khóa: chỉ "Mở khóa" (và `⋯`).
  if (every(objs, (o) => !!o.locked))
    return {
      kind: 'locked',
      title,
      items: [
        {
          id: 'unlock',
          label: 'Mở khóa',
          icon: 'unlock',
          prio: 1,
          run: () => void setProps(ids, { locked: false }),
        },
      ],
      menu,
    };

  if (one) {
    let kind: string = one.type;
    let items: QItem[];
    // Biểu tượng loa ở góc đối tượng có âm (bấm vào loa khi soạn).
    if ((s.part === 'badge' || s.part === CARD_SOUND) && objAudio(one, s.shown[one.id] ?? 0))
      return {
        kind: 'badge',
        title: `Âm của ${one.name}`,
        items: badgeItems(one, s.shown[one.id] ?? 0),
        menu,
      };
    if (one.type === 'contentCard') ({ kind, items } = cardItems(one, s.part));
    else if (one.type === 'quizCard') ({ kind, items } = quizCardItems(one, s.part, s.shown));
    else if (one.type === 'freequiz') ({ kind, items } = freeQuizItems(one));
    else if (isQuizType(one.type)) ({ kind, items } = quizObjItems(one, s.part));
    else items = typeItems(one.type, [one], s.shown);
    const inBlock = inBlockItem([one]);
    if (inBlock) items = [...items, inBlock];
    return {
      kind,
      title,
      items,
      menu,
      max: one.type === 'image' || one.type === 'text' ? 8 : undefined,
    };
  }

  // Nhiều đối tượng: cả nhóm (cùng `group`), cùng loại, hay lẫn loại.
  const g = objs[0].group;
  const wholeGroup =
    !!g &&
    !s.groupScope &&
    every(objs, (o) => o.group === g) &&
    layer.objects.filter((o) => o.group === g).length === objs.length;
  const sameType = every(objs, (o) => o.type === objs[0].type);
  // Đợt dùng thử B3 / B4: thanh của nhóm và của nhiều đối tượng = Căn, Nhóm / Bỏ nhóm, Đồng dạng,
  // Đồng cỡ, Gói vào Block (icon, rê chuột hiện tên); nút riêng của loại lùi vào ⋯.
  const shared = (grouped: boolean): QItem[] => [
    arrangeItem(objs.length, 1),
    grouped
      ? {
          id: 'ungroup',
          label: 'Bỏ nhóm',
          icon: 'ungroup',
          keys: 'Ctrl Shift G',
          prio: 2,
          run: ungroupSelection,
        }
      : {
          id: 'group',
          label: 'Nhóm lại',
          icon: 'group',
          keys: 'Ctrl G',
          prio: 2,
          run: groupSelection,
        },
    {
      id: 'matchLook',
      label: 'Đồng dạng',
      icon: 'matchLook',
      title: 'Đồng dạng: lấy hình dạng, viền, bóng và màu của đối tượng chọn đầu tiên',
      prio: 3,
      run: matchLook,
    },
    {
      id: 'matchSize',
      label: 'Đồng cỡ',
      icon: 'matchSize',
      title: 'Đồng cỡ: lấy rộng, cao của đối tượng chọn đầu tiên',
      prio: 4,
      run: matchSize,
    },
    {
      id: 'wrap',
      label: 'Gói vào Block',
      icon: 'wrapBlock',
      keys: 'Ctrl Alt G',
      prio: 5,
      run: wrapInBlock,
    },
    // FreeQuiz (phiên 19): các đối tượng đang chọn thành đáp án một câu Chọn một.
    {
      id: 'freequiz',
      label: 'FreeQuiz: tạo câu Chọn một từ các đối tượng đang chọn',
      text: 'FreeQuiz',
      prio: 6,
      off: !objs.some(canBeAnswer),
      run: () => void insertFreeQuiz(),
    },
  ];
  if (wholeGroup) {
    const name = objs[0].groupName ?? 'Nhóm';
    return {
      kind: 'group',
      title: name,
      menu,
      items: [
        ...shared(true),
        {
          id: 'renameGroup',
          label: 'Đổi tên nhóm…',
          text: 'Đổi tên',
          prio: 11,
          more: true,
          run: () =>
            void confirmDialog({
              title: 'Đổi tên nhóm',
              input: { label: 'Tên nhóm', value: objs[0].groupName ?? '' },
              confirmLabel: 'Đổi tên',
            }).then((r) => r.ok && renameGroup(g, r.value.trim())),
        },
        {
          id: 'enterGroup',
          label: 'Vào trong',
          title: 'Chọn từng đối tượng trong nhóm (bấm đúp)',
          prio: 12,
          more: true,
          run: () => store.select([ids[0]], { groupScope: g }),
        },
      ],
    };
  }
  const own = sameType
    ? later(multiOnly(typeItems(objs[0].type, objs, s.shown))).map((i) => ({ ...i, more: true }))
    : [];
  const inBlock = inBlockItem(objs);
  return {
    kind: sameType ? `multi-${objs[0].type}` : 'multi',
    title: sameType ? `${objs.length} ${typeName(objs[0].type)}` : title,
    menu,
    items: [...shared(false), ...own, ...(inBlock ? [{ ...inBlock, prio: 9, more: true }] : [])],
  };
}

/** Hiệu ứng vào: popover chọn `fx.enter` (mở từ menu dọc). */
function enterFxPop(objs: Obj[]) {
  const ids = objs.map((o) => o.id);
  const cur = String(objs[0]?.fx?.enter ?? 'none');
  return pop((close) => (
    <Choices
      close={close}
      list={ENTER_FX.map((f) => ({
        label: ENTER_LABEL[f] ?? f,
        pressed: cur === f,
        run: () => setFx(ids, { enter: f === 'none' ? undefined : f }),
      }))}
    />
  ));
}

/** Menu dọc của đối tượng (nút `⋯` và chuột phải): đủ lệnh, kèm phím tắt. */
export function objectMenu(objs: Obj[]): MenuEntry[] {
  const ids = objs.map((o) => o.id);
  const one = objs.length === 1 ? objs[0] : null;
  const locked = every(objs, (o) => !!o.locked);
  const grouped = objs.some((o) => !!o.group);
  const sep = (id: string): MenuEntry => ({ id, label: '', sep: true });
  const list: MenuEntry[] = [
    { id: 'copy', label: 'Sao chép', keys: 'Ctrl C', run: () => void copySelection() },
    { id: 'cut', label: 'Cắt', keys: 'Ctrl X', run: () => void cutSelection(), off: locked },
    { id: 'paste', label: 'Dán', keys: 'Ctrl V', run: paste, off: !hasClip() },
    {
      id: 'pasteStyle',
      label: 'Dán kiểu',
      keys: 'Ctrl Alt V',
      run: () => void pasteStyle(),
      off: !hasClip() || locked,
    },
    { id: 'duplicate', label: 'Nhân đôi', keys: 'Ctrl D', run: () => duplicateSelection() },
    sep('s1'),
    { id: 'top', label: 'Đưa lên trên cùng', run: () => reorderSelection('top') },
    { id: 'up', label: 'Đưa lên một bậc', run: () => reorderSelection('up') },
    { id: 'down', label: 'Đưa xuống một bậc', run: () => reorderSelection('down') },
    { id: 'bottom', label: 'Đưa xuống dưới cùng', run: () => reorderSelection('bottom') },
    sep('s2'),
  ];
  if (objs.length > 1)
    list.push({ id: 'group', label: 'Nhóm lại', keys: 'Ctrl G', run: groupSelection });
  if (grouped)
    list.push({ id: 'ungroup', label: 'Bỏ nhóm', keys: 'Ctrl Shift G', run: ungroupSelection });
  if (one?.type === 'block') {
    list.push({ id: 'unwrap', label: 'Bỏ Block', run: () => unwrapBlock(one.id) });
    if (!typeOf(store.course.theme))
      list.push({
        id: 'syncText',
        label: 'Đồng bộ cỡ chữ trong Block',
        run: () => syncTextSizes(one.id),
      });
  } else list.push({ id: 'wrap', label: 'Gói vào Block', keys: 'Ctrl Alt G', run: wrapInBlock });
  if (one) {
    list.push(
      { id: 'ownLayer', label: 'Tạo layer từ đối tượng', run: () => createOwnedLayer(one.id) },
      { id: 'trigger', label: 'Thêm trigger khi bấm', run: () => void addClickTrigger(one.id) },
    );
    if (one.type === 'block')
      list.push({
        id: 'saveTpl',
        label: 'Lưu vào Mẫu của tôi…',
        run: () => void saveBlockTemplate(one.id),
      });
    if (one.type === 'contentCard' || one.type === 'quizCard')
      list.push({
        id: 'saveTpl',
        label: 'Lưu vào Mẫu của tôi…',
        run: () => void saveCardTemplate(one.id),
      });
  }
  const free = objs.every((o) => !o.parent);
  list.push(
    sep('s3'),
    {
      id: 'hidden',
      label: 'Ẩn lúc bắt đầu',
      checked: every(objs, (o) => !!o.hidden),
      run: () => void toggleHidden(ids),
    },
    { id: 'enterFx', label: 'Hiệu ứng vào…', pop: enterFxPop(objs) },
    {
      id: 'centerH',
      label: 'Căn giữa khung (ngang)',
      run: () => centerInFrame('h'),
      off: !free || locked,
    },
    {
      id: 'centerV',
      label: 'Căn giữa khung (dọc)',
      run: () => centerInFrame('v'),
      off: !free || locked,
    },
    sep('s4'),
    { id: 'theme', label: 'Về theme', run: () => void resetToTheme(ids) },
  );
  if (one)
    list.push({ id: 'rename', label: 'Đổi tên', keys: 'F2', run: () => requestRename(one.id) });
  list.push(
    {
      id: 'lock',
      label: locked ? 'Mở khóa' : 'Khóa',
      checked: locked,
      run: () => void setProps(ids, { locked: !locked }),
    },
    { id: 'delete', label: 'Xóa', keys: 'Delete', danger: true, run: () => void deleteSelection() },
  );
  return list;
}

/** Menu chuột phải vào chỗ trống của màn thao tác (`at` = điểm bấm, đơn vị logic). */
export function canvasMenu(at: { x: number; y: number }): MenuEntry[] {
  const locked = store.locked;
  return [
    { id: 'paste', label: 'Dán', keys: 'Ctrl V', run: paste, off: !hasClip() || locked },
    { id: 'selectAll', label: 'Chọn tất cả', keys: 'Ctrl A', run: selectAll },
    { id: 's1', label: '', sep: true },
    {
      id: 'insText',
      label: 'Chèn Text tại đây',
      run: () => void insertObject('text', at),
      off: locked,
    },
    {
      id: 'insImage',
      label: 'Chèn Hình tại đây',
      run: () => void insertObject('image', at),
      off: locked,
    },
    {
      id: 'insBlock',
      label: 'Chèn Block tại đây',
      run: () => insertBlockTemplate('empty', at),
      off: locked,
    },
  ];
}
