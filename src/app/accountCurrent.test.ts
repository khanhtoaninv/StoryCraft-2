// Lỗi "Thư viện có khi dùng tài khoản": mở app lúc chưa đăng nhập, đăng nhập rồi vào Thư viện không tải lại
// trang thì phải thấy tài khoản mới, không phải kết quả đọc lúc mở app.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.fn();
vi.mock('../core/apiClient', () => ({ api: (...a: unknown[]) => api(...a) }));

const me = (id: string) => ({ user: { id, name: id }, schools: [] }) as never;

describe('currentMe', () => {
  beforeEach(() => {
    vi.resetModules();
    api.mockReset();
  });

  it('đăng nhập sau khi mở app: thấy tài khoản mới, không dùng kết quả cũ', async () => {
    api.mockResolvedValueOnce({ ok: false, status: 401 });
    const s = await import('./accountState');
    expect(await s.ensureAccount()).toBeNull();
    s.setMe(me('lan'));
    expect(await s.ensureAccount()).toBeNull(); // kết quả lúc mở app giữ nguyên
    expect((await s.currentMe())?.user.id).toBe('lan');
  });

  it('đổi tài khoản không tải lại trang: thấy tài khoản mới', async () => {
    api.mockResolvedValueOnce({ ok: true, status: 200, data: me('lan') });
    const s = await import('./accountState');
    expect((await s.currentMe())?.user.id).toBe('lan');
    s.setMe(me('minh'));
    expect((await s.currentMe())?.user.id).toBe('minh');
  });

  it('chưa đăng nhập: null', async () => {
    api.mockResolvedValueOnce({ ok: false, status: 401 });
    const s = await import('./accountState');
    expect(await s.currentMe()).toBeNull();
  });
});
