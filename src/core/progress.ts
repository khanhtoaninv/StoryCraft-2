// Tiến độ theo Unit (mốc 12 bản 3.2 đợt 5; SPEC §11.5). Logic thuần. 0.13.9: bỏ tick "Đã dạy xong lesson" và
// gợi ý bài kế tiếp; chỉ còn đếm "Unit 1 · buổi 3/6" theo định mức (vượt thì đổi màu, không chặn) và vắng liên tiếp.

export interface UnitInfo {
  unitId: string;
  unitName: string;
  quota: number | null;
}
/**
 * Đếm buổi theo Unit: buổi thứ mấy của Unit (theo thứ tự giờ, không tính buổi nghỉ), so với định mức. Vào: các
 * buổi theo thứ tự với lesson chính của buổi.
 */
export function unitTally(
  sessions: { id: string; ref: string | null }[],
  unitOf: Map<string, UnitInfo>,
): Map<string, { unitName: string; n: number; quota: number | null; over: boolean }> {
  const count = new Map<string, number>();
  const out = new Map<
    string,
    { unitName: string; n: number; quota: number | null; over: boolean }
  >();
  for (const s of sessions) {
    const u = s.ref ? unitOf.get(s.ref) : undefined;
    if (!u) continue;
    const n = (count.get(u.unitId) ?? 0) + 1;
    count.set(u.unitId, n);
    out.set(s.id, {
      unitName: u.unitName,
      n,
      quota: u.quota,
      over: u.quota !== null && n > u.quota,
    });
  }
  return out;
}

/** Các em vắng `k` buổi liên tiếp gần nhất (cảnh báo "Cần biết trước khi dạy"). */
export function absentStreak(
  sessions: { id: string; at: number }[],
  att: { sessionId: string; studentId: string; state: string }[],
  k = 2,
): string[] {
  const last = [...sessions].sort((a, b) => b.at - a.at).slice(0, k);
  if (last.length < k) return [];
  const ids = new Set(att.map((a) => a.studentId));
  return [...ids].filter((sid) =>
    last.every((s) =>
      att.some((a) => a.sessionId === s.id && a.studentId === sid && a.state === 'absent'),
    ),
  );
}
