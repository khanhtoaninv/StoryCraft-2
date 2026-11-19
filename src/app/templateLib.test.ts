// Mốc 10 đợt 1 (0.10.4): Mẫu của tôi sang kho trên máy (IndexedDB), chép mẫu cũ ở localStorage, kèm tài nguyên.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryTemplateStorage, type TemplateStorage } from '../core/storage';
import type { Asset, Template } from '../core/types';
import {
  LEGACY_KEY,
  initTemplateLib,
  myTemplates,
  removeMyTemplate,
  saveMyTemplate,
} from './templateLib';

const box = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => box.get(k) ?? null,
  setItem: (k: string, v: string) => void box.set(k, v),
  removeItem: (k: string) => void box.delete(k),
});

const tpl = (id: string, src = 'asset:a1'): Template => ({
  id,
  name: id,
  kind: 'contentCard',
  objects: [
    { id: 'o1', type: 'image', name: 'Ảnh', x: 0, y: 0, w: 10, h: 10, img: { items: [{ src }] } },
  ],
});
const lib: Record<string, Asset> = {
  a1: { name: 'meo.png', type: 'image', src: 'data:image/png;base64,bWVv' },
  a2: { name: 'cho.png', type: 'image', src: 'data:image/png;base64,Y2hv' },
};

/** Persistent giả: kho bộ nhớ nhưng báo là lưu bền (để kiểm đường xóa khóa cũ). */
class FakeIdb extends MemoryTemplateStorage {
  override readonly persistent = true;
}

beforeEach(() => box.clear());

describe('Mẫu của tôi trên máy', () => {
  it('lần đầu chép mẫu cũ ở localStorage sang kho rồi xóa khóa cũ', async () => {
    box.set(LEGACY_KEY, JSON.stringify([tpl('t1'), tpl('t2')]));
    const st = new FakeIdb();
    await initTemplateLib(st);
    expect((await st.list()).map((t) => t.id).sort()).toEqual(['t1', 't2']);
    expect(
      myTemplates()
        .map((t) => t.id)
        .sort(),
    ).toEqual(['t1', 't2']);
    expect(box.has(LEGACY_KEY)).toBe(false);
  });

  it('chép lỗi thì mẫu cũ vẫn ở chỗ cũ; lần sau chép lại không sinh bản trùng', async () => {
    box.set(LEGACY_KEY, JSON.stringify([tpl('t1'), tpl('t2')]));
    const st = new FakeIdb();
    const put = st.put.bind(st);
    let fail = true;
    st.put = async (t: Template) => {
      if (fail && t.id === 't2') throw new Error('đầy');
      return put(t);
    };
    await initTemplateLib(st);
    expect(box.has(LEGACY_KEY)).toBe(true);
    fail = false;
    await initTemplateLib(st);
    expect((await st.list()).map((t) => t.id).sort()).toEqual(['t1', 't2']);
    expect(box.has(LEGACY_KEY)).toBe(false);
  });

  it('lưu mẫu kèm đúng tài nguyên nó trỏ tới; xóa thì mất khỏi kho', async () => {
    const st: TemplateStorage = new FakeIdb();
    await initTemplateLib(st);
    expect(await saveMyTemplate(tpl('t3'), lib)).toBe(true);
    const [row] = await st.list();
    expect(Object.keys(row.assets ?? {})).toEqual(['a1']);
    expect(row.assets!.a1.src).toBe(lib.a1.src);
    expect(row.assets!.a1.hash).toMatch(/^[0-9a-f]{64}$/);
    await removeMyTemplate('t3');
    expect(await st.list()).toEqual([]);
    expect(myTemplates()).toEqual([]);
  });

  it('ghi xuống kho lỗi: báo false, mẫu vẫn có trong phiên', async () => {
    const st = new FakeIdb();
    await initTemplateLib(st);
    st.put = async () => {
      throw new Error('chặn');
    };
    expect(await saveMyTemplate(tpl('t4'), lib)).toBe(false);
    expect(myTemplates().map((t) => t.id)).toEqual(['t4']);
  });
});
