// Menu điều hướng theo vai của các màn vận hành (phiên 47, đợt A; DE-XUAT-GIAO-DIEN-VAN-HANH §2.1). Logic
// thuần để kiểm đơn vị: vào là tài khoản và địa chỉ hiện tại, ra là các nhóm mục.
import type { Me } from '../core/apiClient';
import { REVIEW_ON } from '../core/serverLib';

export interface NavItem {
  label: string;
  href: string;
  /** Mục đang mở: địa chỉ hiện tại khớp `href` hoặc bắt đầu bằng một trong các tiền tố này. */
  match?: string[];
  testId?: string;
  /** Mục con: thụt một cấp dưới mục đứng trước. */
  sub?: boolean;
}
export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Trường Vận hành đang xem: lấy từ địa chỉ `#/truong/:sid…`, không thì trường đầu tiên có vai Vận hành. */
export function opsSchoolOf(me: Me, hash: string): Me['schools'][number] | null {
  const ops = me.schools.filter((s) => s.roles.includes('ops'));
  const m = /^#\/truong\/([\w-]+)/.exec(hash);
  return ops.find((s) => s.id === m?.[1]) ?? ops[0] ?? null;
}

/** Luồng duyệt tạm bỏ: trang của Học vụ còn phần "Giáo trình đang chạy". */
const reviewItem: NavItem = {
  label: REVIEW_ON ? 'Chờ duyệt' : 'Giáo trình đang chạy',
  href: '#/cho-duyet',
  testId: 'nav-review',
};

export function navOf(me: Me, hash: string): NavGroup[] {
  const out: NavGroup[] = [];
  if (me.schools.some((s) => s.roles.includes('teacher')))
    out.push({
      title: 'Giảng dạy',
      items: [
        { label: 'Lịch dạy', href: '#/hom-nay', testId: 'nav-today' },
        { label: 'Lớp của tôi', href: '#/lop', match: ['#/lop'], testId: 'nav-my-classes' },
        { label: 'Học sinh', href: '#/hoc-sinh', testId: 'nav-my-students' },
        { label: 'Thư viện', href: '#/kho' },
        { label: 'Của tôi', href: '#/kho/cua-toi', testId: 'nav-mine', sub: true },
      ],
    });
  const sc = opsSchoolOf(me, hash);
  if (sc) {
    const b = `#/truong/${sc.id}`;
    out.push({
      title: 'Vận hành',
      items: [
        { label: 'Tổng quan trường', href: b, testId: 'nav-school' },
        {
          label: 'Lớp',
          href: `${b}/lop`,
          match: [`${b}/lop`, `${b}/lap-lop`],
          testId: 'nav-classes',
        },
        {
          label: 'Học sinh',
          href: `${b}/hoc-sinh`,
          match: [`${b}/hoc-sinh`, `${b}/hs/`],
          testId: 'nav-students',
        },
        { label: 'Giáo viên', href: `${b}/giao-vien`, testId: 'nav-staff' },
        { label: 'Lịch tuần', href: `${b}/lich`, testId: 'nav-week' },
        { label: 'Lịch và giao bài', href: `${b}/giao-bai`, testId: 'nav-grid' },
        { label: 'Nhập từ Excel', href: `${b}/nhap`, testId: 'nav-import' },
        { label: 'Nhật ký truy cập', href: `${b}/nhat-ky` },
      ],
    });
  }
  if (me.user.academic)
    out.push({
      title: 'Học vụ',
      items: [
        reviewItem,
        { label: 'Thư viện', href: '#/kho' },
        { label: 'Giáo trình', href: '#/giao-trinh' },
      ],
    });
  if (me.user.sysAdmin)
    out.push({
      title: 'Hệ thống',
      items: [
        { label: 'Quản trị hệ thống', href: '#/he-thong', testId: 'nav-sys' },
        { label: 'Trường', href: '#/he-thong/truong', testId: 'nav-sys-schools' },
        { label: 'Tài khoản người dùng', href: '#/he-thong/tai-khoan', testId: 'nav-sys-users' },
        { label: 'Nhật ký hệ thống', href: '#/he-thong/nhat-ky', testId: 'nav-sys-log' },
        reviewItem,
        { label: 'Thư viện', href: '#/kho' },
        { label: 'Giáo trình', href: '#/giao-trinh' },
      ],
    });
  out.push({ title: 'Cá nhân', items: [{ label: 'Tài khoản', href: '#/tai-khoan' }] });
  // Một mục xuất hiện ở hai vai (Thư viện) chỉ giữ lần đầu.
  const seen = new Set<string>();
  for (const g of out) {
    g.items = g.items.filter((i) => !seen.has(i.href) && !!seen.add(i.href));
  }
  return out.filter((g) => g.items.length);
}

/** Mục đang mở: khớp dài nhất thắng (`#/truong/x/lop` thắng `#/truong/x`). */
export function activeHref(groups: NavGroup[], hash: string): string | null {
  let best: string | null = null;
  let len = -1;
  const h = hash || '#';
  for (const g of groups)
    for (const i of g.items)
      for (const p of [i.href, ...(i.match ?? [])]) {
        const hit = h === p || (p.length > 1 && h.startsWith(p.endsWith('/') ? p : `${p}/`));
        if (hit && p.length > len) {
          best = i.href;
          len = p.length;
        }
      }
  return best;
}
