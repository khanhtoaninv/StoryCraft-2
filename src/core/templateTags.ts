// Thẻ chia nhóm của mẫu (mốc 10 đợt 3; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 8.4, T14) và tìm mẫu.
// Không đụng DOM.
import { htmlToPlain } from './templateSlots';
import type { TemplateTag } from './types';

export const TAG_GROUPS: { id: TemplateTag['group']; label: string }[] = [
  { id: 'skill', label: 'Kỹ năng' },
  { id: 'form', label: 'Dạng bài' },
  { id: 'level', label: 'Cấp' },
  { id: 'stage', label: 'Hành trình' },
  { id: 'free', label: 'Tự do' },
];

const fold = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');

/** Khóa so sánh của thẻ: nhóm + chữ không phân biệt hoa thường, khoảng trắng thừa. */
export const tagKey = (t: TemplateTag) => `${t.group}:${fold(t.value)}`;

/**
 * Chữ người dùng gõ (cách nhau dấu phẩy) thành thẻ tự do: thẻ trùng thẻ đã có (khác hoa thường, khoảng trắng)
 * dùng đúng cách viết của thẻ đã có; bỏ ô rỗng và thẻ lặp.
 */
export function parseFreeTags(input: string, existing: TemplateTag[]): TemplateTag[] {
  const known = new Map<string, string>();
  for (const t of existing) {
    const k = fold(t.value);
    if (k && !known.has(k)) known.set(k, t.value.trim());
  }
  const out: TemplateTag[] = [];
  const seen = new Set<string>();
  for (const raw of input.split(',')) {
    const k = fold(raw);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push({ group: 'free', value: known.get(k) ?? raw.trim().replace(/\s+/g, ' ') });
  }
  return out;
}

/** Thẻ khác nhau (theo `tagKey`) của nhiều mẫu, giữ cách viết gặp trước; xếp theo nhóm rồi chữ. */
export function distinctTags(lists: (TemplateTag[] | undefined)[]): TemplateTag[] {
  const map = new Map<string, TemplateTag>();
  for (const list of lists)
    for (const t of list ?? []) if (!map.has(tagKey(t))) map.set(tagKey(t), t);
  const order = TAG_GROUPS.map((g) => g.id);
  return [...map.values()].sort(
    (a, b) =>
      order.indexOf(a.group) - order.indexOf(b.group) || a.value.localeCompare(b.value, 'vi'),
  );
}

/** Chữ nội dung của mẫu để tìm: mọi chuỗi trong đối tượng (bỏ thẻ HTML, bỏ tham chiếu tài nguyên, id). */
export function contentText(value: unknown): string {
  const out: string[] = [];
  const walk = (v: unknown, key: string) => {
    if (typeof v === 'string') {
      if (/^(id|parent|group|type|preset|form|layout|src|img|aud|audio|video|kind)$/.test(key))
        return;
      if (v.startsWith('asset:') || v.startsWith('data:') || /^#[0-9a-f]{3,8}$/i.test(v)) return;
      const t = htmlToPlain(v).trim();
      if (t) out.push(t);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v as Record<string, unknown>))
        if (!['style', 'looks', 'states', 'fx', 'look', 'parts', 'sizing', 'slots'].includes(k))
          walk(x, k);
  };
  walk(value, '');
  return out.join(' ');
}

/** Mục khớp ô tìm: mọi từ của ô tìm có trong tên, thẻ hoặc nội dung (không phân biệt hoa thường, dấu). */
export function matchesQuery(
  q: string,
  item: { name: string; tags?: TemplateTag[]; text?: string },
): boolean {
  const strip = (s: string) =>
    fold(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  const words = strip(q).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = strip(
    [item.name, ...(item.tags ?? []).map((t) => t.value), item.text ?? ''].join(' '),
  );
  return words.every((w) => hay.includes(w));
}

/** Mục có đủ mọi thẻ đang chọn ở thanh lọc. */
export const hasTags = (tags: TemplateTag[] | undefined, picked: string[]) =>
  picked.every((k) => (tags ?? []).some((t) => tagKey(t) === k));
