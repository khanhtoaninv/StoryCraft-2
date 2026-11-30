// Bộ đường biên các nước đóng gói trong app (Natural Earth, tỉ lệ 1:10 triệu): chỉ tải khi cần, tải một lần.
import atlasUrl from 'world-atlas/countries-10m.json?url';
import type { Atlas } from '../../core/countries';

let loading: Promise<Atlas> | null = null;

export function loadAtlas(): Promise<Atlas> {
  loading ??= fetch(atlasUrl)
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as Atlas;
    })
    .catch((e: unknown) => {
      // Lần sau thử lại.
      loading = null;
      throw e;
    });
  return loading;
}
