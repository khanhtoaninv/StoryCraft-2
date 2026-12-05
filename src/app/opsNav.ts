// Menu điều hướng theo vai của các màn vận hành (phiên 47, đợt A; DE-XUAT-GIAO-DIEN-VAN-HANH §2.1). Logic
// thuần để kiểm đơn vị: vào là tài khoản và địa chỉ hiện tại, ra là các nhóm mục.
import type { Me } from '../core/apiClient';

export interface NavItem {
  label: string;
  href: string;
  /** Mục đang mở: địa chỉ hiện tại khớp `href` hoặc bắt đầu bằng một trong các tiền tố này. */
  match?: string[];
  testId?: string;
  /** Mục con: thụt một cấp dưới mục đứng trước. */
  sub?: boolean;
  /** Kèm số việc chờ (menu "Kiểm duyệt"). */
  count?: 'review';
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

/**
 * Cụm "Thư viện" (kế hoạch TV-5; mục "Giáo trình" đứng trước cụm để không giống mục con của Thư viện): mọi tài khoản có "Của tôi"; Học vụ, Admin thêm "Hệ thống", "Kiểm duyệt".
 * Người nhiều vai chỉ có một cụm, đặt ở nhóm Học vụ nếu có, không thì Giảng dạy, không thì Vận hành.
 */
function libraryItems(manager: boolean): NavItem[] {
  return [
    { label: 'Thư viện', href: '#/kho', testId: 'nav-library' },
    ...(manager
      ? [{ label: 'Hệ thống', href: '#/kho/he-thong', testId: 'nav-system', sub: true }]
      : []),
    { label: 'Của tôi', href: '#/kho/cua-toi', testId: 'nav-mine', sub: true },
    ...(manager
      ? [
          {
            label: 'Kiểm duyệt',
            href: '#/kiem-duyet',
            testId: 'nav-review',
            sub: true,
            count: 'review' as const,
          },
        ]
      : []),
  ];
}

const curriculumItem: NavItem = {
  label: 'Giáo trình',
  href: '#/giao-trinh',
  match: ['#/cho-duyet'],
  testId: 'nav-curricula',
};

export function navOf(me: Me, hash: string): NavGroup[] {
  const out: NavGroup[] = [];
  const teacher = me.schools.some((s) => s.roles.includes('teacher'));
  const sc = opsSchoolOf(me, hash);
  const manager = me.user.academic || me.user.sysAdmin;
  const lib = libraryItems(manager);
  if (teacher)
    out.push({
      title: 'Giảng dạy',
      items: [
        { label: 'Lịch dạy', href: '#/hom-nay', testId: 'nav-today' },
        { label: 'Lớp học', href: '#/lop', match: ['#/lop'], testId: 'nav-my-classes' },
        { label: 'Học sinh', href: '#/hoc-sinh', testId: 'nav-my-students' },
        ...(manager ? [] : [curriculumItem]),
        ...(manager ? [] : lib),
      ],
    });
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
        ...(teacher || manager ? [] : lib),
      ],
    });
  }
  if (me.user.academic) out.push({ title: 'Học vụ', items: [curriculumItem, ...lib] });
  if (me.user.sysAdmin)
    out.push({
      title: 'Hệ thống',
      items: [
        { label: 'Quản trị', href: '#/he-thong', testId: 'nav-sys' },
        { label: 'Trường', href: '#/he-thong/truong', testId: 'nav-sys-schools' },
        { label: 'Tài khoản', href: '#/he-thong/tai-khoan', testId: 'nav-sys-users' },
        { label: 'Giáo viên', href: '#/he-thong/giao-vien', testId: 'nav-sys-teachers' },
        { label: 'Học sinh', href: '#/he-thong/hoc-sinh', testId: 'nav-sys-students' },
        { label: 'Lớp', href: '#/he-thong/lop', testId: 'nav-sys-classes' },
        { label: 'Thùng rác', href: '#/he-thong/thung-rac', testId: 'nav-sys-trash' },
        ...(me.user.academic ? [] : [curriculumItem, ...lib]),
        { label: 'Nhật ký', href: '#/he-thong/nhat-ky', testId: 'nav-sys-log' },
        { label: 'Cài đặt', href: '#/he-thong/cai-dat', testId: 'nav-sys-settings' },
      ],
    });
  out.push({ title: 'Cá nhân', items: [{ label: 'Hồ sơ của tôi', href: '#/tai-khoan' }] });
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
