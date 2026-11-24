// Khớp dòng "tên em – link" giáo viên dán vào với danh sách lớp (S3 phiên 47; SPEC §16.0). Logic thuần, dùng
// chung ở app và máy chủ. Mỗi dòng có link http(s); phần chữ trước link là tên (có thể chỉ tên gọi, có dấu
// hay không dấu). Khớp: trùng cả họ tên → trùng tên gọi (chữ cuối) duy nhất → chứa trong họ tên duy nhất.

export interface WorkLine {
  /** Dòng gốc (1-based) trong đoạn dán. */
  line: number;
  raw: string;
  name: string;
  url: string;
  /** Học sinh khớp được (null = chưa khớp, giáo viên chọn tay). */
  studentId: string | null;
}

export const fold = (x: string) =>
  x
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const URL_RE = /https?:\/\/[^\s<>"']+/i;

/** Link hợp lệ để lưu: chỉ `http(s)`, tối đa 1000 ký tự. */
export function okUrl(u: string): boolean {
  if (u.length > 1000) return false;
  try {
    const x = new URL(u);
    return x.protocol === 'http:' || x.protocol === 'https:';
  } catch {
    return false;
  }
}

export function matchStudent(name: string, roster: { id: string; name: string }[]): string | null {
  const n = fold(name);
  if (!n) return null;
  const full = roster.filter((r) => fold(r.name) === n);
  if (full.length === 1) return full[0].id;
  const last = roster.filter((r) => fold(r.name).split(' ').at(-1) === n.split(' ').at(-1));
  if (last.length === 1 && n.split(' ').length === 1) return last[0].id;
  const part = roster.filter((r) => ` ${fold(r.name)} `.includes(` ${n} `));
  if (part.length === 1) return part[0].id;
  if (last.length === 1) return last[0].id;
  return null;
}

/** Tách đoạn dán thành các dòng có link và khớp tên. Dòng không có link bị bỏ. */
export function parseWorks(text: string, roster: { id: string; name: string }[]): WorkLine[] {
  const out: WorkLine[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const m = URL_RE.exec(raw);
    if (!m) return;
    const url = m[0].replace(/[),.;]+$/, '');
    const name = raw
      .slice(0, m.index)
      .replace(/^\s*\[?[\d/:, ]*\]?\s*/, '')
      .replace(/[:\-–—|]+\s*$/, '')
      .trim();
    out.push({ line: i + 1, raw, name, url, studentId: matchStudent(name, roster) });
  });
  return out;
}
