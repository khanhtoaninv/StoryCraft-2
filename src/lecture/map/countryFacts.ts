// Số liệu và đặc điểm các nước đóng gói trong app: chỉ tải khi bấm "Get Info", tải một lần.
import { parseNotes, type StatsFile } from '../../core/countryInfo';

export interface Facts {
  file: StatsFile;
  notes: Record<string, string[]>;
}

let loading: Promise<Facts> | null = null;

export function loadFacts(): Promise<Facts> {
  loading ??= Promise.all([
    import('../../core/countryStats.json'),
    import('../../core/countryNotes.txt?raw'),
  ])
    .then(([stats, notes]) => ({
      file: stats.default as unknown as StatsFile,
      notes: parseNotes(notes.default),
    }))
    .catch((e: unknown) => {
      // Lần sau thử lại.
      loading = null;
      throw e;
    });
  return loading;
}
