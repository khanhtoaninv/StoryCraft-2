// Menu theo vai (phiên 47, đợt A).
import { describe, expect, it } from 'vitest';
import type { Me } from '../core/apiClient';
import { parseAccountHash } from './accountRoutes';
import { activeHref, navOf, opsSchoolOf } from './opsNav';

const me = (p: Partial<Me['user']>, schools: Me['schools'] = []): Me => ({
  user: { id: 'u', email: 'a@b', name: 'A', sysAdmin: false, academic: false, ...p },
  schools,
});
const sc = (id: string, roles: ('ops' | 'teacher')[]) => ({
  id,
  name: id,
  status: 'active',
  roles,
});

describe('menu theo vai', () => {
  it('giáo viên: Lịch dạy, Lớp của tôi, Học sinh; không có mục Vận hành', () => {
    const g = navOf(me({}, [sc('s1', ['teacher'])]), '#/hom-nay');
    expect(g.map((x) => x.title)).toEqual(['Giảng dạy', 'Cá nhân']);
    expect(g[0].items.map((i) => i.href)).toContain('#/hoc-sinh');
  });
  it('Vận hành: mục theo trường đang xem; nhiều trường thì theo địa chỉ', () => {
    const m = me({}, [sc('a', ['ops']), sc('b', ['ops'])]);
    expect(opsSchoolOf(m, '#/truong/b/lop')?.id).toBe('b');
    expect(opsSchoolOf(m, '#/hom-nay')?.id).toBe('a');
    const g = navOf(m, '#/truong/b');
    expect(g[0].items[0].href).toBe('#/truong/b');
  });
  it('Học vụ kiêm giáo viên: "Thư viện" chỉ hiện một lần', () => {
    const g = navOf(me({ academic: true }, [sc('s', ['teacher'])]), '#/kho');
    const all = g.flatMap((x) => x.items.map((i) => i.href));
    expect(all.filter((h) => h === '#/kho')).toHaveLength(1);
  });
  it('cụm Thư viện theo vai (TV-5)', () => {
    const hrefs = (m: Me) => navOf(m, '#/kho').flatMap((x) => x.items.map((i) => i.href));
    for (const m of [me({}, [sc('s', ['teacher'])]), me({}, [sc('s', ['ops'])])]) {
      expect(hrefs(m)).toContain('#/kho/cua-toi');
      expect(hrefs(m)).not.toContain('#/kho/he-thong');
      expect(hrefs(m)).not.toContain('#/kiem-duyet');
    }
    const many = hrefs(me({ academic: true, sysAdmin: true }, [sc('s', ['teacher', 'ops'])]));
    for (const h of ['#/kho', '#/kho/he-thong', '#/kho/cua-toi', '#/kiem-duyet', '#/giao-trinh'])
      expect(many.filter((x) => x === h)).toHaveLength(1);
  });
  it('mục đang mở: khớp dài nhất thắng', () => {
    const g = navOf(me({}, [sc('a', ['ops'])]), '#/truong/a/lop');
    expect(activeHref(g, '#/truong/a/lop')).toBe('#/truong/a/lop');
    expect(activeHref(g, '#/truong/a')).toBe('#/truong/a');
    expect(activeHref(g, '#/truong/a/hs/st1')).toBe('#/truong/a/hoc-sinh');
    expect(activeHref(g, '#/truong/a/lap-lop')).toBe('#/truong/a/lop');
  });
});

describe('địa chỉ mới', () => {
  it('mục trường, hồ sơ học sinh, buổi trong trang lớp, học sinh của tôi', () => {
    expect(parseAccountHash('#/truong/a/giao-bai')).toEqual({
      k: 'school',
      sid: 'a',
      tab: 'giao-bai',
    });
    expect(parseAccountHash('#/truong/a/khong-co')).toBeNull();
    expect(parseAccountHash('#/truong/a/hs/st1')).toEqual({ k: 'student', sid: 'a', stid: 'st1' });
    expect(parseAccountHash('#/truong/a/lop/c1?buoi=se1')).toEqual({
      k: 'class',
      sid: 'a',
      cid: 'c1',
      seid: 'se1',
    });
    expect(parseAccountHash('#/truong/a/lop/c1')).toEqual({ k: 'class', sid: 'a', cid: 'c1' });
    expect(parseAccountHash('#/truong/a/lop/c1?buoi=se1&tab=bao-cao')).toEqual({
      k: 'class',
      sid: 'a',
      cid: 'c1',
      seid: 'se1',
      tab: 'bao-cao',
    });
    // Địa chỉ "Sau buổi" cũ mở tab Hoạt động.
    expect(parseAccountHash('#/truong/a/lop/c1/sau-buoi/se1')).toMatchObject({
      k: 'class',
      seid: 'se1',
      tab: 'hoat-dong',
    });
    expect(parseAccountHash('#/hoc-sinh')).toEqual({ k: 'myStudents' });
    expect(parseAccountHash('#/truong/a/nhat-ky')).toEqual({ k: 'accessLog', sid: 'a' });
  });
});
