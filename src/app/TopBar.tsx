import { useState } from 'react';
import { RATIOS } from '../core/courseOps';
import { downloadText, exportCourseJson, safeFilename } from '../core/io';
import type { Ratio } from '../core/types';
import { EditableName } from '../ui/EditableName';
import { Menu, type MenuItem } from '../ui/fields';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { readPref, setMotion, type MotionPref, type UiMode } from '../ui/prefs';
import { Version } from '../ui/Version';
import { changeRatio, renameCourse, resetScopeToTheme, normalizeText } from './commands';
import { AssetLibrary } from './AssetLibrary';
import { assetLib, useAssetLib } from './assetLibState';
import { go } from './accountRoutes';
import { retryEdit, store, useEditor, useWhere } from './ctx';
import { inlineAssets } from '../core/assetUrl';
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
  const assets = useAssetLib();
  const [motion, setMotionPref] = useState<MotionPref>(() =>
    readPref<MotionPref>('motion', 'auto'),
  );
  const items: MenuItem[] = [
    {
      id: 'type-normalize',
      label: 'Chuẩn hóa chữ cả course…',
      hint: 'Gán vai trò chữ theo luật, đưa cỡ về thang; một bước hoàn tác.',
    },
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
    if (id === 'type-normalize') void normalizeText({ kind: 'course' });
    else if (id.startsWith('ratio:')) void changeRatio(id.slice(6) as Ratio);
    else if (id === 'theme-reset') void resetScopeToTheme('course');
    else if (id.startsWith('motion:')) {
      const next = id.slice(7) as MotionPref;
      setMotion(next);
      setMotionPref(next);
    } else if (id === 'assets') assetLib.open();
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
