// "Mẫu của tôi" trên máy (SPEC §11.4; mốc 10 đợt 1, `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 9.4): kho `templates`
// của IndexedDB, mỗi mẫu kèm tài nguyên nó trỏ tới (`Template.assets`) nên dùng được ở course khác đủ ảnh / âm.
// Đọc đồng bộ từ bản đệm (nạp một lần lúc mở app); ghi vào bản đệm ngay rồi ghi xuống kho.
import { useSyncExternalStore } from 'react';
import { pickAssets } from '../core/assetHash';
import type { TemplateStorage } from '../core/storage';
import type { Asset, Template } from '../core/types';
import { toast } from '../ui/overlay';

/** Khóa localStorage của Mẫu của tôi trước bản 0.10.4 (`readPref('templates')`). */
export const LEGACY_KEY = 'sc.templates';

let storage: TemplateStorage | null = null;
let cache: Template[] = [];
/** Mẫu lưu trong lúc kho đang nạp (hiếm): giữ lại sau khi nạp xong. */
let early: Template[] | null = null;
let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version += 1;
  for (const f of listeners) f();
};

function readLegacy(): Template[] | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (raw === null) return null;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list)
      ? (list.filter((t) => t && typeof t === 'object' && 'id' in t && 'kind' in t) as Template[])
      : [];
  } catch {
    return null;
  }
}

/**
 * Nạp Mẫu của tôi từ kho; lần đầu chạy bản mới thì chép mẫu cũ ở localStorage sang. Chép xong hết mới xóa
 * khóa cũ; chép lỗi thì mẫu cũ vẫn ở chỗ cũ và lần mở sau chép lại (cùng id nên không sinh bản trùng).
 */
export async function initTemplateLib(st: TemplateStorage, legacy = true): Promise<void> {
  storage = st;
  early = [];
  cache = [];
  changed();
  let list: Template[];
  try {
    list = await st.list();
  } catch {
    list = [];
  }
  // Mẫu cũ ở localStorage chỉ chép vào kho trên máy (mẫu trên máy chủ đưa lên ở đợt 8).
  const old = legacy ? readLegacy() : null;
  if (storage !== st) return;
  if (old) {
    const have = new Set(list.map((t) => t.id));
    let ok = true;
    for (const t of old) {
      if (have.has(t.id)) continue;
      try {
        await st.put(t);
        list.push(t);
      } catch {
        ok = false;
      }
    }
    if (ok && st.persistent) {
      try {
        localStorage.removeItem(LEGACY_KEY);
      } catch {
        /* bỏ qua */
      }
    }
  }
  if (storage !== st) return;
  const ids = new Set(list.map((t) => t.id));
  cache = [...list, ...(early ?? []).filter((t) => !ids.has(t.id))];
  early = null;
  changed();
}

/** Mẫu của tôi trên máy (bản đệm). */
export const myTemplates = (): Template[] => cache;

/**
 * Thêm mẫu vào Mẫu của tôi trên máy, kèm bản sao các tài nguyên mẫu trỏ tới (lấy từ thư viện của course
 * đang mở). Trả về false khi ghi xuống kho lỗi (mẫu vẫn còn trong course).
 */
export async function saveMyTemplate(
  tpl: Template,
  library: Record<string, Asset>,
): Promise<boolean> {
  const assets = pickAssets(library, [tpl.objects, tpl.slide, tpl.lesson]);
  const row: Template = structuredClone({
    ...tpl,
    ...(Object.keys(assets).length ? { assets } : {}),
  });
  cache = [...cache.filter((t) => t.id !== row.id), row];
  early?.push(row);
  changed();
  if (!storage) return false;
  try {
    await storage.put(row);
    return true;
  } catch {
    return false;
  }
}

/** Kho mẫu đang dùng (trên máy, hoặc trên máy chủ của trường). */
export const templateStore = (): TemplateStorage | null => storage;

/** Đổi tên / thẻ của mẫu trên máy (mốc 10 đợt 3). Không có trên máy thì bỏ qua. */
export async function updateMyTemplate(
  id: string,
  patch: Partial<Pick<Template, 'name' | 'tags'>>,
): Promise<boolean> {
  const old = cache.find((t) => t.id === id);
  if (!old) return true;
  const row = { ...old, ...patch };
  cache = cache.map((t) => (t.id === id ? row : t));
  changed();
  try {
    await storage?.put(row);
    return true;
  } catch {
    return false;
  }
}

/**
 * Chia sẻ / thôi chia sẻ mẫu với cả trường (mốc 11 đợt 7; chỉ khi kho là máy chủ của trường). Trả false nếu
 * không làm được (đã báo lỗi).
 */
export async function shareTemplate(id: string, on: boolean): Promise<boolean> {
  const row = cache.find((t) => t.id === id);
  const st = storage as
    (TemplateStorage & { put(t: Template, scope?: string): Promise<void> }) | null;
  if (!row || !st) return false;
  try {
    await st.put(row, on ? 'school' : 'teacher');
    changed();
    toast(on ? `Đã chia sẻ "${row.name}" cho cả trường.` : `Đã thôi chia sẻ "${row.name}".`);
    return true;
  } catch (e) {
    toast(`Không chia sẻ được: ${(e as Error).message}`, 'error');
    return false;
  }
}

/** Gỡ mẫu khỏi Mẫu của tôi trên máy (người gọi đã hỏi xác nhận). */
export async function removeMyTemplate(id: string): Promise<void> {
  if (!cache.some((t) => t.id === id)) return;
  cache = cache.filter((t) => t.id !== id);
  changed();
  try {
    await storage?.remove(id);
  } catch {
    /* lần mở sau mẫu còn trong kho; người dùng xóa lại được */
  }
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
/** Số lần Mẫu của tôi đổi: gọi trong component để vẽ lại khi kho nạp xong hoặc có mẫu mới. */
export const useTemplateLib = (): number => useSyncExternalStore(subscribe, () => version);
