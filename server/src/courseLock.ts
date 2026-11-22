// Khóa sửa bài (KIEN-TRUC.md 4.4, 5.2; mốc 11 đợt 5): mỗi bài một Durable Object `CourseLock`, tên
// `<trường>:<bài>`. Giữ ai đang sửa (máy `client`, người, tên) và nhịp tín hiệu cuối. Không có tín hiệu
// 2 phút thì khóa tự hết. Chỉ Worker gọi tới (RPC), sau khi đã kiểm quyền.
import { DurableObject } from 'cloudflare:workers';

export const LOCK_TTL_MS = 2 * 60_000;

export interface Holder {
  client: string;
  userId: string;
  name: string;
  at: number;
}
export type Claim = { ok: true } | { ok: false; holder: Holder };

export class CourseLock extends DurableObject {
  private async read(now: number): Promise<Holder | null> {
    const h = (await this.ctx.storage.get<Holder>('h')) ?? null;
    return h && now - h.at <= LOCK_TTL_MS ? h : null;
  }
  /** Xin khóa hoặc gửi tín hiệu (cùng máy thì gia hạn). Người khác đang giữ thì trả người đó. */
  async claim(client: string, userId: string, name: string): Promise<Claim> {
    const now = Date.now();
    const h = await this.read(now);
    if (h && h.client !== client) return { ok: false, holder: h };
    await this.ctx.storage.put('h', { client, userId, name, at: now } satisfies Holder);
    return { ok: true };
  }
  /** Nhả khóa nếu đúng máy đang giữ. */
  async release(client: string): Promise<void> {
    const h = await this.read(Date.now());
    if (h?.client === client) await this.ctx.storage.delete('h');
  }
  async peek(): Promise<Holder | null> {
    return this.read(Date.now());
  }
  /** Chỉ cho kiểm (đường dev): lùi giờ tín hiệu cuối `ms` mili giây, như đồng hồ chạy nhanh. */
  async age(ms: number): Promise<void> {
    const h = await this.ctx.storage.get<Holder>('h');
    if (h) await this.ctx.storage.put('h', { ...h, at: h.at - ms });
  }
}

export const lockOf = (
  ns: DurableObjectNamespace<CourseLock>,
  schoolId: string,
  courseId: string,
) => ns.get(ns.idFromName(`${schoolId}:${courseId}`));
