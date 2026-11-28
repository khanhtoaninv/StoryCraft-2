// Mốc 12 đợt 7: trang đầu theo vai khi đăng nhập.
import { describe, expect, it } from 'vitest';
import { homeOf, parseAccountHash, printHash } from './accountRoutes';

const me = (o: { admin?: boolean; academic?: boolean; schools?: [string, string[]][] }) => ({
  user: { sysAdmin: !!o.admin, academic: !!o.academic },
  schools: (o.schools ?? []).map(([id, roles]) => ({ id, roles })),
});

describe('trang đầu theo vai', () => {
  it('giáo viên → Hôm nay; Vận hành → trường; Học vụ → Giáo trình đang chạy; Admin → Hệ thống', () => {
    expect(homeOf(me({ schools: [['a', ['teacher']]] }))).toBe('#/hom-nay');
    expect(
      homeOf(
        me({
          schools: [
            ['a', ['ops']],
            ['b', ['teacher']],
          ],
        }),
      ),
    ).toBe('#/hom-nay');
    expect(homeOf(me({ schools: [['a', ['ops']]] }))).toBe('#/truong/a');
    expect(homeOf(me({ academic: true, schools: [['a', ['ops']]] }))).toBe('#/truong/a');
    expect(homeOf(me({ academic: true }))).toBe('#/giao-trinh/dang-chay');
    expect(parseAccountHash('#/cho-duyet')).toEqual({ k: 'curricula', running: true });
    expect(parseAccountHash('#/kiem-duyet')).toEqual({ k: 'review' });
    expect(parseAccountHash('#/kho/he-thong')).toEqual({ k: 'kho', system: true });
    expect(homeOf(me({ admin: true }))).toBe('#/he-thong');
    expect(homeOf(me({}))).toBe('#/tai-khoan');
    expect(parseAccountHash('#/hom-nay')).toEqual({ k: 'today' });
  });
});

describe('bài đọc', () => {
  it('khung dạy và màn xem trước bản in', () => {
    expect(parseAccountHash('#/rd/li_1')).toEqual({ k: 'reading', id: 'li_1' });
    expect(parseAccountHash(printHash('li_1'))).toEqual({ k: 'readingPrint', id: 'li_1' });
  });
});
