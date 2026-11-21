// "Chuẩn hóa chữ" (SPEC §8.5, §7.5; mốc 10 đợt 18): gán vai trò chữ theo luật (kế hoạch Q4), đưa cỡ về thang.
// Hàm thuần, sửa thẳng bản nháp layer (gọi trong hàm chỉnh sửa trung tâm).
import { ancestorIds, childrenOf, rootBlockOf } from '../core/courseOps';
import { isDocLayer, isTypeRole, type TextRoleKey, type TypeRole } from '../core/typeScale';
import type { Layer, Obj } from '../core/types';
import { parseRich, plainText } from '../lecture/rich';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const textOfObj = (o: Obj) =>
  plainText(Array.isArray(o.text) ? (o.text[0] ?? '') : String(o.text ?? ''));

/** Toàn bộ chữ (bỏ khoảng trắng) mang định dạng `k` (đậm / nghiêng), hoặc kiểu chung của đối tượng có nó. */
function allRuns(o: Obj, k: 'b' | 'i'): boolean {
  if (k === 'b' ? o.style?.bold : o.style?.italic) return true;
  const raw = Array.isArray(o.text) ? (o.text[0] ?? '') : String(o.text ?? '');
  const runs = parseRich(raw).filter((r) => r.text.trim());
  return runs.length > 0 && runs.every((r) => r[k]);
}

/** Text có chỉnh cỡ tay (cỡ số riêng). */
export const hasManualSize = (o: Obj) =>
  (o.type === 'text' || o.type === 'button') && typeof o.style?.size === 'number';

/** Vai trò của khối Task (dạng phổ thông, `task.blocks`) → vai trò chữ. */
const BLOCK_ROLE: Record<string, TypeRole | undefined> = {
  title: 'h1',
  prompt: 'cmd',
  caption: 'aux',
  extra: 'aux',
};

/**
 * Vai trò gợi ý cho một Text theo luật (kế hoạch Q4):
 * 1. Text đầu của khối "Tiêu đề", hoặc Text đầu của Block gốc → Tiêu đề 1 (Task) / Tiêu đề lớn (layer thường).
 * 2. Text ở khối "Đề" / "Lệnh", hoặc nghiêng toàn bộ và ngay dưới tiêu đề → Lệnh.
 * 3. Đậm toàn bộ, ngắn (≤ 6 từ), đứng đầu một Block con → Tiêu đề 3.
 * 4. Cỡ cũ S, có Text khác cùng Block → Phụ nếu ≤ 12 từ, không thì Thân. Cỡ cũ L / XL ngắn → Tiêu đề 3 / 2.
 * 5. Còn lại → Thân.
 */
export function suggestRole(layer: Layer, o: Obj): TypeRole {
  const isTask = layer.kind === 'task';
  const top: TypeRole = isTask ? 'h1' : 'lg';
  const blockRole = new Map((layer.task?.blocks ?? []).map((b) => [b.obj, b.role]));
  // Vai trò khối của chính nó hoặc Block tổ tiên gần nhất.
  const chain = [o.id, ...ancestorIds(layer, o.id)];
  const owner = chain.find((id) => blockRole.has(id));
  const br = owner ? blockRole.get(owner) : undefined;
  const sibs = childrenOf(layer, o.parent ?? null).filter((x) => !x.hidden || x.id === o.id);
  const texts = sibs.filter((x) => x.type === 'text');
  const firstText = texts[0]?.id === o.id;
  if (br === 'title') return owner === o.id || firstText ? top : 'body';
  if (br && BLOCK_ROLE[br]) return BLOCK_ROLE[br]!;
  const root = rootBlockOf(layer);
  const parent = o.parent ? layer.objects.find((x) => x.id === o.parent) : null;
  if (root && o.parent === root.id && firstText) return top;
  // Ngay dưới tiêu đề (Text đứng trước nó trong cùng Block là tiêu đề) và nghiêng toàn bộ.
  const idx = sibs.findIndex((x) => x.id === o.id);
  const prev = idx > 0 ? sibs[idx - 1] : null;
  const prevTitle =
    !!prev &&
    prev.type === 'text' &&
    (blockRole.get(prev.id) === 'title' ||
      prev.style?.role === 'h1' ||
      prev.style?.role === 'lg' ||
      (root && prev.parent === root.id && texts[0]?.id === prev.id));
  const text = textOfObj(o);
  if (allRuns(o, 'i') && prevTitle) return 'cmd';
  const inChildBlock = !!parent && parent.type === 'block' && parent.id !== root?.id;
  if (allRuns(o, 'b') && words(text) <= 6 && inChildBlock && idx === 0) return 'h3';
  const size = o.style?.size;
  if (size === 'S' && texts.length > 1) return words(text) <= 12 ? 'aux' : 'body';
  if ((size === 'XL' || size === 'L') && words(text) <= 10) return size === 'XL' ? 'h2' : 'h3';
  return 'body';
}

export interface NormalizeOpts {
  /** true = "Đưa tất cả về chuẩn": gán lại cả Text đã có vai trò, bỏ cỡ số riêng. false = giữ chỉnh tay. */
  reset: boolean;
  /** Chỉ đối tượng này (và con của nó); vắng mặt = cả layer. */
  only?: Set<string>;
}

/**
 * Chuẩn hóa chữ một layer: Text chưa có vai trò (hoặc mọi Text khi `reset`) nhận vai trò theo luật; bỏ bậc
 * S–XL cũ; `reset` thì bỏ cả cỡ số riêng của Text, Nút. Trang tự do (layer thường ít chữ) không đổi
 * (chữ ở đó là chế độ 3). Trả về số đối tượng đã đổi.
 */
export function normalizeLayer(layer: Layer, opts: NormalizeOpts): number {
  if (!isDocLayer(layer)) return 0;
  const inScope = (o: Obj) =>
    !opts.only || opts.only.has(o.id) || ancestorIds(layer, o.id).some((id) => opts.only!.has(id));
  // Tính vai trò trước rồi mới ghi (luật "ngay dưới tiêu đề" đọc vai trò cũ của Text đứng trước).
  const plan: [Obj, TextRoleKey | null][] = [];
  for (const o of layer.objects) {
    if (!inScope(o)) continue;
    if (o.type === 'text') {
      const cur = o.style?.role;
      if (cur === 'free' && !opts.reset) continue;
      const keep = !opts.reset && isTypeRole(cur);
      plan.push([o, keep ? null : suggestRole(layer, o)]);
    } else if (o.type === 'button' && opts.reset && (hasManualSize(o) || o.style?.role)) {
      plan.push([o, null]);
    }
  }
  let n = 0;
  // Đợt 21: "Đưa tất cả về chuẩn" chuyển Content Card / Quiz Card Theo khung về Cỡ chữ "Theo slide".
  if (opts.reset)
    for (const o of layer.objects) {
      const data = o.type === 'contentCard' ? o.card : o.type === 'quizCard' ? o.quiz : null;
      if (!data || !inScope(o) || (data as { textSize?: unknown }).textSize !== undefined) continue;
      (data as { textSize?: unknown }).textSize = 'slide';
      n++;
    }
  for (const [o, role] of plan) {
    const st = { ...(o.style ?? {}) };
    const before = JSON.stringify(st);
    if (o.type === 'text') {
      if (role) st.role = role;
      if (typeof st.size === 'string' || (opts.reset && typeof st.size === 'number'))
        delete st.size;
    } else {
      delete st.role;
      if (opts.reset) delete st.size;
    }
    if (JSON.stringify(st) === before) continue;
    o.style = st;
    n++;
  }
  return n;
}

/** Card Theo khung (chưa có Cỡ chữ riêng, đợt 21): tính như chỉnh cỡ tay. */
const oldCard = (o: Obj) => {
  const data = o.type === 'contentCard' ? o.card : o.type === 'quizCard' ? o.quiz : null;
  return !!data && (data as { textSize?: unknown }).textSize === undefined;
};
/** Số Text / Nút có chỉnh cỡ tay trong phạm vi (để hỏi "Giữ chỉnh tay" / "Đưa tất cả về chuẩn"). */
export function manualCount(layer: Layer, only?: Set<string>): number {
  return layer.objects.filter(
    (o) =>
      (hasManualSize(o) || oldCard(o)) &&
      (!only || only.has(o.id) || ancestorIds(layer, o.id).some((id) => only.has(id))),
  ).length;
}
