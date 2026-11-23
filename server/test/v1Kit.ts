// Dụng cụ cho kiểm API v1 (mốc 11): một "máy" giữ cookie phiên như trình duyệt; nạp dữ liệu thử.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import type { Server } from './serverKit';

export interface Res {
  status: number;
  data: any;
  text: string;
  cookies: string[];
}

export class V1 {
  cookie = '';
  constructor(
    readonly base: string,
    readonly headers: Record<string, string> = {},
  ) {}
  async call(method: string, path: string, body?: unknown): Promise<Res> {
    const r = await fetch(`${this.base}/api/v1${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...this.headers,
      },
      body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body),
    });
    const cookies = r.headers.getSetCookie();
    for (const c of cookies) {
      const [kv] = c.split(';');
      const [k, v] = kv.split('=');
      if (k === 'sc_sid') this.cookie = v && !/Max-Age=0/.test(c) ? `sc_sid=${v}` : '';
    }
    const text = await r.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* không phải JSON */
    }
    return { status: r.status, data, text, cookies };
  }
  get = (p: string) => this.call('GET', p);
  post = (p: string, b: unknown = {}) => this.call('POST', p, b);
}

export const PASSWORD = 'matkhau123';

export async function login(srv: Server, email: string, password = PASSWORD, shared = false) {
  const c = new V1(srv.base);
  const r = await c.post('/auth/login', { email, password, shared });
  if (r.status !== 200) throw new Error(`Không đăng nhập được ${email}: ${r.text}`);
  return c;
}

export interface SeedSchool {
  id: string;
  name: string;
  users: Record<'ops' | 'teacher' | 'teacher2', string>;
  userIds: Record<'ops' | 'teacher' | 'teacher2', string>;
  gradeId: string;
  classId: string;
  joinCode: string;
  students: { id: string; name: string; pin: string }[];
}
export interface Seed {
  password: string;
  sysAdmin: string;
  academic: string;
  schools: SeedSchool[];
}

export async function seed(srv: Server): Promise<Seed> {
  const r = await new V1(srv.base).post('/dev/seed');
  if (r.status !== 200) throw new Error(`Nạp dữ liệu thử lỗi: ${r.text}`);
  return r.data;
}
