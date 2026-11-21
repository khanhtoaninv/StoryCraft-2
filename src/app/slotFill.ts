// Ô thay khi chèn và khi lưu mẫu (mốc 10 đợt 2; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 10 đợt 2, Q2, Q3, T5).
// Chèn mẫu có `slots`: hộp "Điền nội dung" (Tab đi tiếp, Enter ô cuối = Xong, "Bỏ qua" giữ nội dung mẫu).
// Lưu Mẫu của tôi: app đề xuất ô thay, người dùng bỏ tích.
import { findSameAsset, withHash } from '../core/assetHash';
import { newId } from '../core/ids';
import { readSlot, suggestSlots, writeSlot } from '../core/templateSlots';
import type { Asset, Obj, Template, TemplateSlot } from '../core/types';
import { confirmDialog, type DialogField } from '../ui/overlay';

const ACCEPT: Record<string, string> = { image: 'image/*', audio: 'audio/*' };

/** Tên hiển thị của giá trị ảnh / âm (tên tài nguyên trong thư viện, mẫu, hoặc link). */
function refName(ref: string, ...libs: (Record<string, Asset> | undefined)[]): string {
  if (!ref) return '';
  if (!ref.startsWith('asset:')) return ref;
  for (const lib of libs) {
    const a = lib?.[ref.slice(6)];
    if (a) return a.name;
  }
  return 'Tệp đã mất';
}

/** Các ô của hộp điền cho danh sách ô thay. */
export function slotFields(
  slots: TemplateSlot[],
  objs: Obj[],
  ...libs: (Record<string, Asset> | undefined)[]
): DialogField[] {
  return slots.map((s) => {
    const v = readSlot(objs, s);
    if (s.kind === 'image' || s.kind === 'audio')
      return { label: s.label, value: refName(v, ...libs), type: 'file', accept: ACCEPT[s.kind] };
    return {
      label: s.label,
      value: v,
      type: s.kind === 'answers' || v.includes('\n') ? 'textarea' : 'text',
      hint: s.hint ?? (s.kind === 'answers' ? 'Mỗi dòng một mục' : undefined),
    };
  });
}

const readFile = (f: File) =>
  new Promise<string>((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => fail(r.error);
    r.readAsDataURL(f);
  });

/**
 * Tệp chọn ở ô ảnh / âm thành tài nguyên (trùng nội dung với thư viện hoặc `add` thì dùng lại; tài nguyên mới
 * ghi vào `add`). Trả về "asset:<id>", hoặc null khi không có tệp / đọc lỗi.
 */
export async function fileAsset(
  f: File | null | undefined,
  type: 'image' | 'audio',
  library: Record<string, Asset>,
  add: Record<string, Asset>,
): Promise<string | null> {
  if (!f) return null;
  let src: string;
  try {
    src = await readFile(f);
  } catch {
    return null;
  }
  const a = withHash({ name: f.name, type, src, added: Date.now() });
  const id = findSameAsset({ ...library, ...add }, a.hash!) ?? newId('a');
  if (!library[id]) add[id] = a;
  return `asset:${id}`;
}

/**
 * Ghi kết quả hộp điền vào `objs` (sửa thẳng; người gọi đưa bản sao hoặc bản nháp). Tệp chọn ở ô ảnh / âm
 * thành tài nguyên mới, trùng nội dung với thư viện thì dùng lại. Trả về tài nguyên cần thêm vào thư viện.
 */
export async function applyFill(
  objs: Obj[],
  slots: TemplateSlot[],
  values: string[],
  files: (File | null)[],
  library: Record<string, Asset>,
): Promise<Record<string, Asset>> {
  const add: Record<string, Asset> = {};
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (s.kind === 'image' || s.kind === 'audio') {
      const ref = await fileAsset(files[i], s.kind, library, add);
      if (ref) writeSlot(objs, s, ref);
    } else writeSlot(objs, s, values[i] ?? '');
  }
  return add;
}

/**
 * Hỏi nội dung cho mẫu có ô thay. Trả về null khi người dùng thôi (không chèn); mẫu đã điền (bản sao) kèm
 * tài nguyên mới khi bấm Xong; chính mẫu khi bấm "Bỏ qua" hoặc mẫu không có ô thay.
 */
export async function fillTemplate(
  tpl: Template,
  library: Record<string, Asset>,
  /**
   * Mốc 10 đợt 8: hộp mở từ ô "Tạo Task từ nội dung": lời dẫn riêng và thẻ gợi ý (ô tích, người soạn bỏ tích
   * thẻ không cần). Kết quả trả về trạng thái các ô tích ở `checks`.
   */
  extra?: { body?: string; checks?: { label: string; checked: boolean }[] },
): Promise<{ tpl: Template; assets: Record<string, Asset>; checks?: boolean[] } | null> {
  const slots = (tpl.slots ?? []).filter((s) => 'obj' in s.target);
  if (!slots.length || !tpl.objects?.length) return { tpl, assets: {} };
  const r = await confirmDialog({
    title: `Điền nội dung: ${tpl.name}`,
    body:
      extra?.body ?? 'Ô để nguyên giữ nội dung của mẫu. Sửa lại sau ở Panel, mục "Nội dung mẫu".',
    fields: slotFields(slots, tpl.objects, tpl.assets, library),
    ...(extra?.checks?.length ? { checks: extra.checks, checksLabel: 'Thẻ gợi ý' } : {}),
    confirmLabel: 'Xong',
    extraLabel: 'Bỏ qua',
  });
  if (!r.ok) return null;
  if (r.extra) return { tpl, assets: {}, checks: r.checks };
  const objects = structuredClone(tpl.objects);
  const assets = await applyFill(objects, slots, r.values ?? [], r.files ?? [], library);
  return { tpl: { ...tpl, objects }, assets, checks: r.checks };
}

/**
 * Hộp lưu Mẫu của tôi: tên mẫu và các ô thay app đề xuất (tích sẵn, người dùng bỏ tích). Trả về null khi thôi.
 */
export async function askSaveTemplate(opts: {
  title: string;
  body?: string;
  name: string;
  objects: Obj[];
}): Promise<{ name: string; slots: TemplateSlot[] } | null> {
  const suggested = suggestSlots(opts.objects);
  const r = await confirmDialog({
    title: opts.title,
    body: [
      opts.body,
      suggested.length ? 'Ô thay (hỏi nội dung mỗi khi chèn mẫu): bỏ tích ô không cần.' : '',
    ]
      .filter(Boolean)
      .join(' '),
    input: { label: 'Tên mẫu', value: opts.name },
    checks: suggested.map((s) => ({ label: s.label, checked: true })),
    confirmLabel: 'Lưu',
  });
  if (!r.ok || !r.value.trim()) return null;
  const slots = suggested.filter((_, i) => r.checks?.[i] ?? true);
  return { name: r.value.trim(), slots };
}
