// Địa chỉ các màn tài khoản (mốc 11). Nằm trên hash như các màn khác của app (#/c/…, #/play/…).
import { SESSION_TABS, type SessionTab } from './sessionLinks';
export type AccountRoute =
  | { k: 'login' }
  | { k: 'invite'; token: string }
  | { k: 'hub' }
  | { k: 'profile'; uid: string }
  | { k: 'sys' }
  | { k: 'school'; sid: string; tab?: SchoolTab }
  | { k: 'student'; sid: string; stid: string }
  | { k: 'myStudents' }
  | { k: 'class'; sid: string; cid: string; seid?: string; tab?: SessionTab }
  | { k: 'teach' }
  | { k: 'today' }
  | { k: 'cards' }
  | { k: 'kho'; mine?: boolean; system?: boolean }
  | { k: 'resource'; id: string }
  | { k: 'resourceEdit'; id: string }
  | { k: 'review' }
  | { k: 'curricula'; running?: boolean }
  | { k: 'storyline'; id: string }
  | { k: 'import' }
  | { k: 'audio'; id: string }
  | { k: 'reading'; id: string }
  | { k: 'readingPrint'; id: string }
  | { k: 'video'; id: string }
  | { k: 'pdf'; id: string }
  | { k: 'pdfEdit'; id: string }
  | { k: 'image'; id: string }
  | { k: 'maptour'; id: string }
  | { k: 'accessLog'; sid: string }
  | { k: 'teacher'; sid: string; uid: string }
  | { k: 'sysTab'; tab: SysTab }
  | { k: 'reset'; token: string };

/** Mục của trang Admin (S4): mỗi mục một địa chỉ. */
export const SYS_TABS = [
  'truong',
  'tai-khoan',
  'giao-vien',
  'hoc-sinh',
  'lop',
  'thung-rac',
  'nhat-ky',
  'cai-dat',
] as const;
export type SysTab = (typeof SYS_TABS)[number];

/** Mục của trang trường (Vận hành; phiên 47): mỗi mục một địa chỉ, menu bên trái trỏ tới. */
export const SCHOOL_TABS = [
  'lop',
  'hoc-sinh',
  'giao-vien',
  'lich',
  'giao-bai',
  'nhap',
  'lap-lop',
] as const;
export type SchoolTab = (typeof SCHOOL_TABS)[number];

export function parseAccountHash(hash: string): AccountRoute | null {
  const h = hash.replace(/^#/, '');
  if (h === '/dang-nhap') return { k: 'login' };
  if (h === '/tai-khoan') return { k: 'hub' };
  if (h === '/he-thong') return { k: 'sys' };
  const pm = /^\/ho-so\/([\w-]+)$/.exec(h);
  if (pm) return { k: 'profile', uid: pm[1] };
  if (h === '/lop') return { k: 'teach' };
  if (h === '/hom-nay') return { k: 'today' };
  if (h === '/the') return { k: 'cards' };
  if (h === '/kho') return { k: 'kho' };
  if (h === '/kho/cua-toi') return { k: 'kho', mine: true };
  if (h === '/kho/he-thong') return { k: 'kho', system: true };
  if (h === '/kiem-duyet') return { k: 'review' };
  // Địa chỉ cũ của trang Học vụ.
  if (h === '/cho-duyet' || h === '/giao-trinh/dang-chay') return { k: 'curricula', running: true };
  if (h === '/giao-trinh' || h.startsWith('/giao-trinh?')) return { k: 'curricula' };
  if (h === '/dua-len') return { k: 'import' };
  if (h === '/hoc-sinh') return { k: 'myStudents' };
  let m = /^\/moi\/([\w-]+)$/.exec(h);
  if (m) return { k: 'invite', token: m[1] };
  m = /^\/thu-vien\/([\w-]+)$/.exec(h);
  if (m) return { k: 'resource', id: m[1] };
  m = /^\/thu-vien\/([\w-]+)\/sua$/.exec(h);
  if (m) return { k: 'resourceEdit', id: m[1] };
  m = /^\/sl\/([\w-]+)$/.exec(h);
  if (m) return { k: 'storyline', id: m[1] };
  m = /^\/au\/([\w-]+)$/.exec(h);
  if (m) return { k: 'audio', id: m[1] };
  m = /^\/rd\/([\w-]+)$/.exec(h);
  if (m) return { k: 'reading', id: m[1] };
  m = /^\/rd\/([\w-]+)\/in$/.exec(h);
  if (m) return { k: 'readingPrint', id: m[1] };
  m = /^\/vd\/([\w-]+)$/.exec(h);
  if (m) return { k: 'video', id: m[1] };
  m = /^\/im\/([\w-]+)$/.exec(h);
  if (m) return { k: 'image', id: m[1] };
  m = /^\/mt\/([\w-]+)$/.exec(h);
  if (m) return { k: 'maptour', id: m[1] };
  m = /^\/pf\/([\w-]+)(?:\?p=\d+)?$/.exec(h);
  if (m) return { k: 'pdf', id: m[1] };
  m = /^\/thu-vien\/([\w-]+)\/phieu$/.exec(h);
  if (m) return { k: 'pdfEdit', id: m[1] };
  m = /^\/truong\/([\w-]+)\/nhat-ky$/.exec(h);
  if (m) return { k: 'accessLog', sid: m[1] };
  // Địa chỉ "Sau buổi" cũ mở tab Hoạt động của Trang buổi.
  m = /^\/truong\/([\w-]+)\/lop\/([\w-]+)\/sau-buoi\/([\w-]+)$/.exec(h);
  if (m) return { k: 'class', sid: m[1], cid: m[2], seid: m[3], tab: 'hoat-dong' };
  m = /^\/truong\/([\w-]+)\/lop\/([\w-]+)(?:\?buoi=([\w-]+)(?:&tab=([\w-]+))?)?$/.exec(h);
  if (m) {
    const tab = SESSION_TABS.find((t) => t === m![4]);
    return {
      k: 'class',
      sid: m[1],
      cid: m[2],
      ...(m[3] ? { seid: m[3] } : {}),
      ...(tab ? { tab } : {}),
    };
  }
  m = /^\/truong\/([\w-]+)\/giao-vien\/([\w-]+)$/.exec(h);
  if (m) return { k: 'teacher', sid: m[1], uid: m[2] };
  m = /^\/he-thong\/([\w-]+)$/.exec(h);
  if (m && (SYS_TABS as readonly string[]).includes(m[1]))
    return { k: 'sysTab', tab: m[1] as SysTab };
  m = /^\/dat-lai\/([\w-]+)$/.exec(h);
  if (m) return { k: 'reset', token: m[1] };
  m = /^\/truong\/([\w-]+)\/hs\/([\w-]+)$/.exec(h);
  if (m) return { k: 'student', sid: m[1], stid: m[2] };
  m = /^\/truong\/([\w-]+)\/([\w-]+)$/.exec(h);
  if (m && (SCHOOL_TABS as readonly string[]).includes(m[2]))
    return { k: 'school', sid: m[1], tab: m[2] as SchoolTab };
  m = /^\/truong\/([\w-]+)$/.exec(h);
  if (m) return { k: 'school', sid: m[1] };
  return null;
}

/**
 * Trang đầu theo vai khi đăng nhập (mốc 12 đợt 7): giáo viên → Hôm nay; Vận hành → trường của mình (lớp,
 * lịch); Học vụ → Giáo trình đang chạy; Admin → Hệ thống; còn lại → trang tài khoản. Một người nhiều vai: theo thứ
 * tự đó.
 */
export function homeOf(me: {
  user: { sysAdmin: boolean; academic: boolean };
  schools: { id: string; roles: string[] }[];
}): string {
  if (me.schools.some((s) => s.roles.includes('teacher'))) return '#/hom-nay';
  const ops = me.schools.find((s) => s.roles.includes('ops'));
  if (ops) return `#/truong/${ops.id}`;
  if (me.user.academic) return '#/giao-trinh/dang-chay';
  if (me.user.sysAdmin) return '#/he-thong';
  return '#/tai-khoan';
}

/** Màn xem trước bản in của một bài đọc. */
export const printHash = (id: string) => `#/rd/${id}/in`;

export const go = (hash: string) => {
  location.hash = hash;
};
