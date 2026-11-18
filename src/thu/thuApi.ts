// Gọi máy chủ thử (`server/`, mốc 8 đợt 4). Cùng gốc với app: Vite chuyển `/api` sang `wrangler dev`.

export interface Joined {
  token: string;
  sessionId: string;
  actor: string;
  school: string;
  classId: string;
  course: string;
  rev: number;
}
export interface Opened extends Joined {
  classCode: string;
  className: string;
}
export interface RosterRow {
  id: string;
  name: string;
  online?: boolean;
}
/** Câu trả lời phòng báo cho giáo viên (tin `answer` / `answers`). */
export interface AnswerMsg {
  student: string;
  verb: 'answer' | 'submit';
  obj: string | null;
  q: string | null;
  resp: unknown;
  ok: boolean | null;
  attempt: number | null;
  t: number;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; message: string };

async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const r = await fetch(`/api/thu/${path}`, {
      ...init,
      headers: { 'content-type': 'application/json' },
    });
    const body = (await r.json()) as T & { error?: string; message?: string };
    if (!r.ok) return { ok: false, error: body.error ?? 'loi', message: body.message ?? 'Có lỗi.' };
    return { ok: true, data: body };
  } catch {
    return { ok: false, error: 'mang', message: 'Không nối được máy chủ thử.' };
  }
}

export const openSession = () => call<Opened>('buoi', { method: 'POST', body: '{}' });
export const endSession = (id: string, token: string) =>
  call<{ ok: true }>(`buoi/${id}/ket-thuc`, { method: 'POST', body: JSON.stringify({ token }) });
export const classRoster = (code: string) =>
  call<{ className: string; students: RosterRow[] }>(`lop/${encodeURIComponent(code)}`);
export const join = (code: string, student: string, pin: string) =>
  call<Joined>('vao', { method: 'POST', body: JSON.stringify({ code, student, pin }) });

/** Địa chỉ WebSocket của phòng. */
export const roomUrl = (sessionId: string, token: string) => {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/api/thu/phong/${sessionId}?token=${encodeURIComponent(token)}`;
};
