import { useRef, useState } from 'react';
import { RATIOS } from '../core/courseOps';
import { downloadText, exportCourseJson, safeFilename } from '../core/io';
import type { Ratio } from '../core/types';
import { PALETTES, paletteTokens, seedFromPrimary } from '../core/palette';
import { BUILTIN_THEMES, DEFAULT_THEME, parseThemeJson, WARM_THEME } from '../lecture/theme';
import { EditableName } from '../ui/EditableName';
import { Menu, type MenuItem } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { readPref, setMotion, type MotionPref, type UiMode } from '../ui/prefs';
import { Version } from '../ui/Version';
import {
  changePalette,
  changeTheme,
  changeRatio,
  overrideCount,
  renameCourse,
  resetScopeToTheme,
  setTypeBase,
  setTypeFar,
  suggestTypeBase,
  normalizeText,
} from './commands';
import { TYPE_BASES, typeOf } from '../core/typeScale';
import { AssetLibrary } from './AssetLibrary';
import { assetLib, useAssetLib } from './assetLibState';
import { go } from './accountRoutes';
import { retryEdit, store, useEditor, useWhere } from './ctx';
import { inlineAssets } from '../core/assetUrl';
import { setupSttKey } from './scriptOps';
import { openPreview } from './interact';

const STATUS = {
  idle: '',
  saved: 'Đã lưu',
  saving: 'Đang lưu…',
  error: 'Lỗi lưu',
  offline: 'Mất mạng · đã giữ trên máy',
};

interface Props {
  mode: UiMode;
  onToggleMode: () => void;
  sbOpen: boolean;
  pnOpen: boolean;
  onSidebar: () => void;
  onPanel: () => void;
  onHome: () => void;
}

export function TopBar({ mode, onToggleMode, sbOpen, pnOpen, onSidebar, onPanel, onHome }: Props) {
  const course = useEditor((s) => s.course)!;
  const where = useWhere();
  const canUndo = useEditor((s) => s.canUndo);
  const canRedo = useEditor((s) => s.canRedo);
  const status = useEditor((s) => s.saveStatus);
  const viewOnly = useEditor((s) => s.viewOnly);
  const [menu, setMenu] = useState(false);
  const [themeMenu, setThemeMenu] = useState(false);
  const assets = useAssetLib();
  const themeFile = useRef<HTMLInputElement>(null);
  const paletteInput = useRef<HTMLInputElement>(null);
  const paletteName = (course.theme as { palette?: string }).palette;
  const typeBase = typeOf(course.theme)?.base ?? null;
  const typeFar = typeOf(course.theme)?.far ?? false;
  const [motion, setMotionPref] = useState<MotionPref>(() =>
    readPref<MotionPref>('motion', 'auto'),
  );
  /** Báo sau khi đổi theme: ô đã chỉnh riêng giữ nguyên, chỉ ô chưa chạm đổi theo. */
  const themeToast = (name: string) => {
    const n = overrideCount('course');
    toast(
      n
        ? `Đã đổi sang theme "${name}". ${n} đối tượng có chỉnh riêng giữ nguyên (muốn đổi theo: Menu course › Đưa cả course về theme).`
        : `Đã đổi sang theme "${name}".`,
    );
  };

  const themeItems: MenuItem[] = [
    ...BUILTIN_THEMES.map((t) => ({
      id: `theme:${t.id}`,
      label: `Theme: ${t.name}${course.theme.id === t.id ? ' ✓' : ''}`,
    })),
    { id: 'theme-import', label: 'Nhập theme (JSON)…' },
    { id: 'theme-export', label: 'Xuất theme (JSON)' },
    // Đồng bộ 10, C1 / K4: bộ màu chủ đạo (đổi màu của theme course, giữ phông và kiểu).
    ...PALETTES.map((p) => ({
      id: `palette:${p.id}`,
      group: 'Bộ màu',
      label: `${p.name}${paletteName === p.name ? ' ✓' : ''}`,
      swatches: [p.seed.primary, p.seed.secondary, p.seed.accent],
    })),
    {
      id: 'palette-custom',
      group: 'Bộ màu',
      label: `Tự chọn màu chủ đạo…${paletteName && !PALETTES.some((p) => p.name === paletteName) ? ' ✓' : ''}`,
    },
    // Mốc 10 đợt 14 (SPEC §7.5): cỡ chữ gốc của course; mọi chữ bài giảng suy từ cỡ này.
    ...(typeBase === null
      ? [
          {
            id: 'type-old',
            group: 'Cỡ chữ gốc',
            label: 'Course đang dùng cỡ chữ cũ (S / M / L / XL)',
            disabled: true,
            hint: 'Chọn một cỡ gốc dưới đây để dùng thang chữ theo vai trò.',
          },
        ]
      : []),
    ...TYPE_BASES.map((b) => ({
      id: `type-base:${b}`,
      group: 'Cỡ chữ gốc',
      label: `Cỡ gốc ${b}${b === 32 ? ' (mặc định)' : ''}${typeBase === b ? ' ✓' : ''}`,
      hint: 'Cỡ chữ thân ở khung 1080; tiêu đề, nhãn, chữ phụ tính theo cỡ này.',
    })),
    ...(typeBase === null
      ? []
      : [
          {
            id: 'type-far',
            group: 'Cỡ chữ gốc',
            label: `Chữ chiếu xa (đậm hơn)${typeFar ? ' ✓' : ''}`,
            hint: 'Thân, Lệnh, Phụ đậm 500 và Nhấn đậm 700, cho phòng học lớn. Mặc định tắt (400).',
          },
        ]),
    {
      id: 'type-room',
      group: 'Cỡ chữ gốc',
      label: 'Gợi ý theo phòng học…',
      hint: 'Tính cỡ gốc theo màn và hàng ghế cuối (AVIXA DISCAS); chỉ là gợi ý.',
    },
    {
      id: 'type-normalize',
      group: 'Cỡ chữ gốc',
      label: 'Chuẩn hóa chữ cả course…',
      hint: 'Gán vai trò chữ theo luật, đưa cỡ về thang; một bước hoàn tác.',
    },
  ];
  const items: MenuItem[] = [
    ...themeItems,
    ...RATIOS.map((r) => ({
      id: `ratio:${r}`,
      label: `Tỉ lệ khung ${r}${course.frame.ratio === r ? ' ✓' : ''}`,
    })),
    { id: 'theme-reset', label: 'Đưa cả course về theme…' },
    ...(
      [
        ['auto', 'Theo hệ điều hành'],
        ['reduce', 'Luôn giảm'],
        ['full', 'Không giảm'],
      ] as const
    ).map(([v, l]) => ({
      id: `motion:${v}`,
      group: 'Giảm chuyển động (hiệu ứng bài giảng)',
      label: `${l}${motion === v ? ' ✓' : ''}`,
      ariaLabel: `Giảm chuyển động: ${l.toLowerCase()}${motion === v ? ' ✓' : ''}`,
      hint: 'Hiệu ứng của bài giảng. "Theo hệ điều hành": Windows › Cài đặt › Trợ năng › Hiệu ứng hình ảnh; macOS › Cài đặt › Trợ năng › Màn hình › Giảm chuyển động.',
    })),
    {
      id: 'stt-key',
      group: 'Cài đặt app',
      label: 'Khóa OpenAI (tạo script)…',
      hint: 'Khóa API để tự sinh script cho âm thanh; chỉ lưu trong trình duyệt trên máy này.',
    },
    { id: 'export', label: 'Xuất course (JSON)' },
    {
      id: 'assets',
      label: 'Thư viện tài nguyên…',
      hint: 'Ảnh, âm, video của course: tải lên, đổi tên, xem nơi dùng, xóa tài nguyên không dùng',
    },
    // Thư viện chung, Giáo trình (mốc 12): chỉ có khi lưu ở tài khoản trên máy chủ.
    {
      id: 'kho',
      label: 'Thư viện',
      disabled: where.kind !== 'account',
      hint:
        where.kind === 'account'
          ? 'Bài và tài nguyên đã chia sẻ, dùng cho mọi trường'
          : 'Có với bài của tài khoản (mở từ "Của tôi")',
    },
    {
      id: 'giaotrinh',
      label: 'Giáo trình',
      disabled: where.kind !== 'account',
      hint:
        where.kind === 'account'
          ? 'Cây giáo trình chung'
          : 'Có với bài của tài khoản (mở từ "Của tôi")',
    },
  ];
  const pick = (id: string) => {
    if (id.startsWith('palette:')) {
      const p = PALETTES.find((x) => x.id === id.slice(8));
      if (!p) return;
      const exact = p.id === 'default' ? DEFAULT_THEME : p.id === 'warm' ? WARM_THEME : null;
      const colors = exact ? { ...exact.tokens.color } : paletteTokens(p.seed);
      void changePalette(p.name, colors).then(
        (ok) => ok && toast(`Đã đổi sang bộ màu "${p.name}".`),
      );
    } else if (id === 'palette-custom') paletteInput.current?.click();
    else if (id.startsWith('type-base:')) {
      const b = Number(id.slice(10));
      if (setTypeBase(b)) toast(`Đã đặt cỡ chữ gốc ${b}.`);
    } else if (id === 'type-far') {
      if (setTypeFar(!typeFar)) toast(typeFar ? 'Đã tắt chữ chiếu xa.' : 'Đã bật chữ chiếu xa.');
    } else if (id === 'type-room') void suggestTypeBase();
    else if (id === 'type-normalize') void normalizeText({ kind: 'course' });
    else if (id.startsWith('theme:')) {
      const t = BUILTIN_THEMES.find((x) => x.id === id.slice(6));
      if (t) void changeTheme(t).then((ok) => ok && themeToast(t.name));
    } else if (id === 'theme-import') themeFile.current?.click();
    else if (id === 'theme-export')
      downloadText(
        `theme-${safeFilename(course.theme.name)}.json`,
        JSON.stringify(course.theme, null, 2),
      );
    else if (id.startsWith('ratio:')) void changeRatio(id.slice(6) as Ratio);
    else if (id === 'theme-reset') void resetScopeToTheme('course');
    else if (id.startsWith('motion:')) {
      const next = id.slice(7) as MotionPref;
      setMotion(next);
      setMotionPref(next);
    } else if (id === 'stt-key') void setupSttKey();
    else if (id === 'assets') assetLib.open();
    else if (id === 'kho') go('#/kho');
    else if (id === 'giaotrinh') go('#/giao-trinh');
    else if (id === 'export') void exportFile();
  };
  /** Xuất tệp tự đủ: tài nguyên trên máy chủ được tải về nhúng lại (mốc 11 đợt 6, chỗ hở H4). */
  const exportFile = async () => {
    const { course: full, missing } = await inlineAssets(store.course);
    downloadText(`${safeFilename(full.title)}.json`, exportCourseJson(full));
    if (missing.length)
      toast(
        `Không tải được ${missing.length} tài nguyên: ${missing.slice(0, 3).join(', ')}.`,
        'warn',
      );
  };
  const importTheme = async (file: File) => {
    const res = parseThemeJson(await file.text());
    if (!res.ok) return toast(`Không nhập được theme: ${res.errors[0]}`, 'error');
    if (!(await changeTheme(res.theme))) return;
    if (res.filled.length) {
      toast(
        `Theme thiếu ${res.filled.length} khóa (${res.filled.slice(0, 3).join(', ')}${res.filled.length > 3 ? '…' : ''}): đã lấy từ theme mặc định.`,
        'warn',
      );
    } else themeToast(res.theme.name);
  };

  return (
    <header className="topbar" data-testid="topbar">
      <IconButton icon="home" label="Về danh sách course" onClick={onHome} />
      <IconButton
        icon="panelLeft"
        label={sbOpen ? 'Thu thanh bên' : 'Mở thanh bên'}
        pressed={sbOpen}
        onClick={onSidebar}
      />
      <EditableName
        id="course-title"
        className="topbar__title"
        value={course.title}
        onCommit={renameCourse}
      />
      {viewOnly ? (
        <span className="topbar__viewonly" data-testid="view-only" role="status">
          <span className="topbar__badge">Chỉ xem</span>
          <span className="topbar__status">{viewOnly} đang sửa</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            title="Xin quyền sửa lại (được khi người kia đã đóng bài hoặc mất tín hiệu 2 phút)"
            onClick={() =>
              void retryEdit().then(
                (ok) => !ok && toast(`${store.getState().viewOnly ?? 'Người khác'} vẫn đang sửa.`),
              )
            }
          >
            Thử sửa lại
          </button>
        </span>
      ) : (
        <span className="topbar__status" data-testid="save-status" data-status={status}>
          {STATUS[status]}
        </span>
      )}
      <Version />
      <span className="topbar__spacer" />
      <IconButton
        icon="undo"
        label="Hoàn tác (Ctrl Z)"
        disabled={!canUndo}
        onClick={() => store.undo()}
      />
      <IconButton
        icon="redo"
        label="Làm lại (Ctrl Y)"
        disabled={!canRedo}
        onClick={() => store.redo()}
      />
      {/* Đổi theme của course: nút riêng để dễ thấy (cũng có trong Menu course). */}
      <span className="topbar__menu">
        <button
          type="button"
          className="ui-btn ui-btn--line topbar__theme"
          title={`Theme của course: ${course.theme.name}. Bấm để đổi, nhập hoặc xuất theme.`}
          data-testid="theme-btn"
          aria-haspopup="menu"
          aria-expanded={themeMenu}
          onClick={() => setThemeMenu(!themeMenu)}
        >
          <span className="topbar__short-hide">Theme: </span>
          {course.theme.name}
        </button>
        {themeMenu && (
          <div className="ui-menu--right-wrap">
            <Menu items={themeItems} onPick={pick} onClose={() => setThemeMenu(false)} />
          </div>
        )}
      </span>
      <button
        type="button"
        className="ui-btn ui-btn--soft"
        title="Chạy bài từ slide đang mở (Esc để thoát)"
        data-testid="preview-btn"
        onClick={openPreview}
      >
        Xem trước
      </button>
      <button type="button" className="ui-btn ui-btn--primary" disabled title="Làm ở mốc 8">
        Hoàn thành
      </button>
      <IconButton
        icon={mode === 'dark' ? 'sun' : 'moon'}
        label={mode === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        onClick={onToggleMode}
        data-testid="theme-toggle"
      />
      <span className="topbar__menu">
        <IconButton
          icon="menu"
          label="Menu course"
          className="topbar__more"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        />
        {menu && (
          <div className="ui-menu--right-wrap">
            <Menu items={items} onPick={pick} onClose={() => setMenu(false)} />
          </div>
        )}
      </span>
      {/* Tự chọn màu chủ đạo: chọn xong (sự kiện change) mới đổi bộ màu. */}
      <input
        ref={(el) => {
          paletteInput.current = el;
          if (!el || el.dataset.bound) return;
          el.dataset.bound = '1';
          el.addEventListener('change', () => {
            const colors = paletteTokens(seedFromPrimary(el.value.toUpperCase()));
            void changePalette(`Màu ${el.value.toUpperCase()}`, colors).then(
              (ok) => ok && toast('Đã đổi bộ màu theo màu chủ đạo đã chọn.'),
            );
          });
        }}
        type="color"
        className="topbar__palette-input"
        aria-label="Màu chủ đạo"
        tabIndex={-1}
        data-testid="palette-color"
        defaultValue={course.theme.tokens.color.primary}
      />
      <input
        ref={themeFile}
        type="file"
        accept="application/json,.json"
        hidden
        data-testid="theme-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importTheme(f);
          e.target.value = '';
        }}
      />
      <IconButton
        icon="panelRight"
        label={pnOpen ? 'Thu Panel' : 'Mở Panel'}
        pressed={pnOpen}
        onClick={onPanel}
      />
      {assets.open && (
        <AssetLibrary
          key={`${assets.focus ?? ''}|${assets.pick ? 'pick' : ''}`}
          focus={assets.focus}
          pick={assets.pick}
          onClose={() => assetLib.close()}
        />
      )}
    </header>
  );
}
