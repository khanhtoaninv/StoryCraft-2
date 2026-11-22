// Đồng ý (SPEC §20; KIEN-TRUC 7.4; mốc 11 đợt 8). Luật thuần, dùng chung cho máy chủ và app:
// - Trạng thái hiện hành của một học sinh cho một loại = lần ghi nhận gần nhất (chưa ghi lần nào = chưa có).
// - Thiếu `interaction`: máy học sinh vẫn chạy bài, sự kiện mang `actor = "anon"`.
// - Thiếu `audio` / `photo`: không bật được ghi âm / chụp ảnh lớp (mốc 14).

export const CONSENT_KINDS = ['interaction', 'audio', 'photo'] as const;
export type ConsentKind = (typeof CONSENT_KINDS)[number];
export const CONSENT_LABEL: Record<ConsentKind, string> = {
  interaction: 'Ghi nhận tương tác',
  audio: 'Ghi âm lớp',
  photo: 'Chụp ảnh lớp',
};
export const isConsentKind = (v: unknown): v is ConsentKind =>
  typeof v === 'string' && (CONSENT_KINDS as readonly string[]).includes(v);

/** Bằng chứng ghi kèm (ví dụ: "Phiếu đồng ý số 12, lưu ở văn phòng"): bắt buộc, tối đa chừng này ký tự. */
export const EVIDENCE_MAX = 500;
export const ANON_ACTOR = 'anon';

export interface ConsentRow {
  subject_id: string;
  kind: string;
  granted: number | boolean;
  at: number;
  recorded_by?: string;
  evidence?: string | null;
}

export interface ConsentLast {
  granted: boolean;
  at: number;
  by: string;
  evidence: string;
}

/** Lần ghi gần nhất theo học sinh và loại. `rows` theo thứ tự ghi (cùng `at` thì dòng sau thắng). */
export function foldConsents(
  rows: ConsentRow[],
): Map<string, Partial<Record<ConsentKind, ConsentLast>>> {
  const out = new Map<string, Partial<Record<ConsentKind, ConsentLast>>>();
  for (const r of rows) {
    if (!isConsentKind(r.kind)) continue;
    const m = out.get(r.subject_id) ?? {};
    const old = m[r.kind];
    if (!old || r.at >= old.at)
      m[r.kind] = {
        granted: r.granted === true || r.granted === 1,
        at: r.at,
        by: r.recorded_by ?? '',
        evidence: r.evidence ?? '',
      };
    out.set(r.subject_id, m);
  }
  return out;
}

/** Có đồng ý loại này chưa (chưa ghi lần nào = chưa có). */
export const hasConsent = (
  m: Partial<Record<ConsentKind, ConsentLast>> | undefined,
  k: ConsentKind,
) => m?.[k]?.granted === true;

/** Người gắn với sự kiện học tập của học sinh: chính em nếu có đồng ý `interaction`, không thì ẩn danh. */
export const eventActor = (
  studentId: string,
  m: Partial<Record<ConsentKind, ConsentLast>> | undefined,
): string => (hasConsent(m, 'interaction') ? studentId : ANON_ACTOR);

/** Bật được ghi âm / chụp ảnh cả lớp khi mọi học sinh đều có đồng ý loại đó (lớp trống: không bật). */
export function classRecording(
  ids: string[],
  state: Map<string, Partial<Record<ConsentKind, ConsentLast>>>,
): { audio: boolean; photo: boolean } {
  const all = (k: ConsentKind) => ids.length > 0 && ids.every((id) => hasConsent(state.get(id), k));
  return { audio: all('audio'), photo: all('photo') };
}

/** Kiểm bằng chứng nhập vào; trả chữ đã gọn hoặc lời báo lỗi. */
export function cleanEvidence(
  v: unknown,
): { ok: true; text: string } | { ok: false; message: string } {
  const text = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (!text)
    return {
      ok: false,
      message: 'Thiếu bằng chứng (ví dụ: "Phiếu đồng ý số 12, lưu ở văn phòng").',
    };
  if (text.length > EVIDENCE_MAX)
    return { ok: false, message: `Bằng chứng dài quá ${EVIDENCE_MAX} ký tự.` };
  return { ok: true, text };
}
