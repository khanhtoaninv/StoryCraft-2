// Mốc 12 đợt 7: trang đầu theo vai khi đăng nhập.
import { describe, expect, it } from 'vitest';
import { homeOf, parseAccountHash } from './accountRoutes';

const me = (o: { admin?: boolean; academic?: boolean; schools?: [string, string[]][] }) => ({
  user: { sysAdmin: !!o.admin, academic: !!o.academic },
  schools: (o.schools ?? []).map(([id, roles]) => ({ id, roles })),
});

describe('trang đầu theo vai', () => {
  it('giáo viên → Hôm nay; Điều hành → trường; Học vụ → chờ duyệt; Admin → Hệ thống', () => {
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
    expect(homeOf(me({ academic: true }))).toBe('#/cho-duyet');
    expect(homeOf(me({ admin: true }))).toBe('#/he-thong');
    expect(homeOf(me({}))).toBe('#/tai-khoan');
    expect(parseAccountHash('#/hom-nay')).toEqual({ k: 'today' });
  });
});
