// Nơi một tài nguyên nằm trong Thư viện (tab, thư mục): đường dẫn của màn xem, màn sửa, và "Thoát" về đúng
// thư mục đã mở (SPEC §11.8).
import { folderPath } from '../core/folderKit';
import type { FolderInfo } from '../core/serverLib';
import type { LibTab } from './libTabs';
import { cameFrom, goBack } from './navBack';
import type { Crumb } from './ScreenHead';

export const TAB_NAME: Record<LibTab, string> = {
  sys: 'Chung',
  mine: 'Của tôi',
  system: 'Hệ thống',
};
export const TAB_HASH: Record<LibTab, string> = {
  sys: '#/kho',
  mine: '#/kho/cua-toi',
  system: '#/kho/he-thong',
};

const KEY = 'sc.libOpen';

/** Nhớ thư mục sẽ mở khi về trang Thư viện (đọc một lần). */
export function openFolderNext(tab: LibTab, folder: string | null) {
  try {
    if (folder) sessionStorage.setItem(KEY, JSON.stringify({ tab, folder }));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* không nhớ được thì về gốc của tab */
  }
}

export function peekFolder(tab: LibTab): string | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as {
      tab?: string;
      folder?: string;
    } | null;
    return v?.tab === tab ? (v.folder ?? null) : null;
  } catch {
    return null;
  }
}

export function forgetFolder() {
  openFolderNext('sys', null);
}

export interface Place {
  tab: LibTab;
  folder: string | null;
  folders: FolderInfo[];
}

/** Địa chỉ "về nơi để": tab của mục, kèm nhớ thư mục. */
export function goPlace(p: Place) {
  openFolderNext(p.tab, p.folder);
  location.hash = TAB_HASH[p.tab];
}

/** Thư viện › tab › thư mục…: mọi cấp bấm được. */
export function placeCrumbs(p: Place): Crumb[] {
  const path = folderPath(p.folders, p.folder);
  const to = (folder: string | null) => () => goPlace({ ...p, folder });
  return [
    { label: 'Thư viện', href: '#/kho' },
    { label: TAB_NAME[p.tab], onGo: to(null), testId: 'head-tab' },
    ...path.map((f) => ({ label: f.name, onGo: to(f.id), testId: 'head-folder' })),
  ];
}

/** "Thoát" khỏi trang của một mục: vào từ đúng tab đó thì lùi về (còn chữ tìm, bộ lọc), không thì tới nơi để. */
export function leaveToPlace(p: Place) {
  if (cameFrom() !== TAB_HASH[p.tab]) return goPlace(p);
  openFolderNext(p.tab, p.folder);
  goBack(TAB_HASH[p.tab]);
}
