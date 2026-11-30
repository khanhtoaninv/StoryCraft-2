// Cài đặt của hệ thống (SPEC §15): theme chung (§7.6) và khóa dịch vụ OpenAI (§12.4). Khóa mã hóa bằng bí mật máy chủ `SETTINGS_KEY`
// trước khi ghi; sau khi lưu chỉ trả 4 ký tự cuối. Khóa không gửi xuống trình duyệt, không vào nhật ký.
import { checkTheme } from '../../../src/lecture/theme';
import { openSecret, sealSecret } from '../secret';
import type { Ctx, Handler, V1Env } from './api';
import { checkKey } from './aiService';
import { fail, str } from './http';
import { sysLog } from './sysAdmin';

const OPENAI = 'openai.key';
const THEME = 'theme';
const MAP = 'map.style';
const THEME_MAX = 200_000;
const SECRET_MIN = 16;

interface Stored {
  sealed: string;
  last4: string;
}

export async function readSetting<T>(env: V1Env, key: string) {
  const r = await env.SYS.prepare('SELECT value, updated_at FROM system_settings WHERE key = ?')
    .bind(key)
    .first<{ value: string; updated_at: number }>();
  return r ? { value: JSON.parse(r.value) as T, updatedAt: r.updated_at } : null;
}

export async function writeSetting(c: Ctx, key: string, value: unknown) {
  await c.env.SYS.prepare(
    `INSERT INTO system_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at,
     updated_by = excluded.updated_by`,
  )
    .bind(key, JSON.stringify(value), Date.now(), c.user!.id)
    .run();
}

const secretOf = (env: V1Env) =>
  env.SETTINGS_KEY && env.SETTINGS_KEY.length >= SECRET_MIN ? env.SETTINGS_KEY : null;

/** Khóa OpenAI đang dùng; null khi chưa nhập, thiếu `SETTINGS_KEY` hoặc bí mật đã đổi. */
export async function savedKey(env: V1Env): Promise<string | null> {
  const secret = secretOf(env);
  const s = await readSetting<Stored>(env, OPENAI);
  return secret && s ? openSecret(secret, s.value.sealed) : null;
}

async function status(c: Ctx) {
  const s = await readSetting<Stored>(c.env, OPENAI);
  const usable = !!(await savedKey(c.env));
  return {
    /** Máy chủ đã có bí mật để mã hóa. */
    ready: !!secretOf(c.env),
    saved: !!s,
    last4: s?.value.last4 ?? null,
    /** Đã lưu nhưng không giải mã được (bí mật máy chủ đã đổi): cần nhập lại. */
    broken: !!s && !!secretOf(c.env) && !usable,
    updatedAt: s?.updatedAt ?? null,
  };
}

const TARGET = { kind: 'setting', id: 'OpenAI' };

export const SETTINGS_H: Record<string, Handler> = {
  /** Theme chung; null khi Admin chưa chọn (app dùng Soft Mono). */
  async themeGet(c) {
    return { theme: (await readSetting<unknown>(c.env, THEME))?.value ?? null };
  },

  async sysThemePut(c) {
    const input = c.body.theme as { palette?: unknown } | undefined;
    if (JSON.stringify(input ?? null).length > THEME_MAX) throw fail(413, 'size', 'Theme quá lớn.');
    const checked = checkTheme(input);
    if (!checked.ok) throw fail(422, 'theme', `Theme không hợp lệ: ${checked.errors[0]}`);
    const palette = str(input?.palette, 80);
    const theme = { ...checked.theme, ...(palette ? { palette } : {}) };
    await writeSetting(c, THEME, theme);
    await sysLog(c, 'settings.theme.save', { kind: 'setting', id: theme.name });
    return { theme };
  },

  /** Địa chỉ kiểu bản đồ đang dùng; null = nguồn mặc định (OpenFreeMap). */
  async mapGet(c) {
    return { url: (await readSetting<string>(c.env, MAP))?.value ?? null };
  },

  /** Đổi nguồn bản đồ; để trống là về mặc định. Chỉ nhận `https`. */
  async sysMapPut(c) {
    const url = str(c.body.url, 600).trim();
    if (url && (url.length > 500 || !/^https:\/\/[^\s"'<>]+$/.test(url)))
      throw fail(400, 'url', 'Địa chỉ nguồn bản đồ phải bắt đầu bằng https://.');
    if (url) await writeSetting(c, MAP, url);
    else await c.env.SYS.prepare('DELETE FROM system_settings WHERE key = ?').bind(MAP).run();
    await sysLog(c, 'settings.map.save', { kind: 'setting', id: 'map' });
    return { url: url || null };
  },

  sysApiGet: (c) => status(c),

  async sysApiPut(c) {
    const secret = secretOf(c.env);
    if (!secret)
      throw fail(
        503,
        'nosecret',
        `Máy chủ chưa có SETTINGS_KEY (chuỗi ngẫu nhiên từ ${SECRET_MIN} ký tự) nên chưa lưu khóa được.`,
      );
    const key = str(c.body.key, 400).trim();
    if (!/^[\x21-\x7e]{12,300}$/.test(key))
      throw fail(400, 'key', 'Khóa không hợp lệ (không có dấu cách, từ 12 ký tự).');
    await writeSetting(c, OPENAI, {
      sealed: await sealSecret(secret, key),
      last4: key.slice(-4),
    } satisfies Stored);
    await sysLog(c, 'settings.openai.save', TARGET);
    return status(c);
  },

  async sysApiDelete(c) {
    await c.env.SYS.prepare('DELETE FROM system_settings WHERE key = ?').bind(OPENAI).run();
    await sysLog(c, 'settings.openai.remove', TARGET);
    return status(c);
  },

  /** "Thử khóa": gọi một lệnh đọc của dịch vụ, không tốn phí. */
  async sysApiTest(c) {
    await checkKey(c);
    return { ok: true };
  },
};
