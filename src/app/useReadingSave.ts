// Tự lưu của màn sửa Reading (SPEC §11.8): sau khi ngừng gõ một lúc thì gửi phần đã đổi (tên, phần tương tác) lên máy
// chủ, kèm số phiên bản đã đọc (bản đã đổi nơi khác thì báo, không đè). Câu hỏi chưa đủ hoặc tư liệu quá dài thì chưa
// lưu được phần tương tác (tên vẫn lưu).
import { useCallback, useEffect, useRef, useState } from 'react';
import { StaleItem, type LibApi } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { readingData, type ReadingDraft } from './readingDraft';

/** Mốc đã lưu gần nhất. */
export interface ReadingBase {
  title: string;
  /** Phần tương tác đã lưu, dạng chuỗi để so. */
  data: string;
  rev: number;
}

export type SaveState = '' | 'saving' | 'error' | 'stale';

export function useReadingSave({
  lib,
  id,
  title,
  draft,
  base,
  setBase,
  blocked,
  enabled,
}: {
  lib: LibApi;
  id: string;
  title: string;
  draft: ReadingDraft | null;
  base: ReadingBase;
  setBase: (f: (b: ReadingBase) => ReadingBase) => void;
  /** Phần tương tác chưa lưu được (câu hỏi chưa đủ, tư liệu quá dài). */
  blocked: boolean;
  enabled: boolean;
}) {
  const [state, setState] = useState<SaveState>('');
  const [tick, setTick] = useState(0);
  const live = useRef({ title, draft, base, blocked });
  const running = useRef<Promise<boolean> | null>(null);
  const saved = useRef(false);
  useEffect(() => {
    live.current = { title, draft, base, blocked };
  });

  const run = useCallback(async (): Promise<boolean> => {
    const s = live.current;
    if (!s.draft) return true;
    const name = s.title.trim();
    const patch: Parameters<LibApi['patchItem']>[1] = {};
    if (name && name !== s.base.title) patch.title = name;
    let json = s.base.data;
    if (!s.blocked) {
      const data = readingData(s.draft);
      json = JSON.stringify(data);
      if (json !== s.base.data) {
        patch.interactive = data;
        patch.editRev = s.base.rev;
      }
    }
    if (!Object.keys(patch).length) return true;
    setState('saving');
    try {
      const r = await lib.patchItem(id, patch);
      saved.current = true;
      setBase((b) => ({
        title: patch.title ?? b.title,
        data: patch.interactive ? json : b.data,
        rev: patch.interactive ? (r.editRev ?? b.rev + 1) : b.rev,
      }));
      setState('');
      setTick((n) => n + 1);
      return true;
    } catch (e) {
      if (e instanceof StaleItem) setState('stale');
      else {
        setState('error');
        toast((e as Error).message, 'error');
      }
      return false;
    }
  }, [lib, id, setBase]);

  /** Chờ lần lưu đang chạy rồi lưu nốt phần còn lại. true: đã lưu hết. */
  const flush = useCallback(async () => {
    while (running.current) await running.current;
    const p = run();
    running.current = p;
    try {
      return await p;
    } finally {
      running.current = null;
    }
  }, [run]);

  useEffect(() => {
    if (!enabled || state === 'stale') return;
    const t = setTimeout(() => void flush(), 1200);
    return () => clearTimeout(t);
  }, [enabled, title, draft, tick, state, flush]);

  const hasSaved = useCallback(() => saved.current, []);
  return { state, flush, hasSaved };
}
