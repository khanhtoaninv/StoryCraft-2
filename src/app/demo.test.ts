import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../core/storage';
import { addDemo, DEMO_ID } from './demo';

describe('course thử nghiệm đi kèm app', () => {
  it('thêm được, hợp lệ; lần thêm sau thành bản sao với id mới', async () => {
    const storage = new MemoryStorage();
    const first = await addDemo(storage);
    expect(first).toBe(DEMO_ID);
    const c = await storage.load(DEMO_ID);
    expect(c?.formatVersion).toBe(11);
    // Đủ minh họa: nhiều scene (nền tảng, tương tác, 5 dạng Content Card, 5 dạng Quiz Card).
    expect(c!.scenes.length).toBeGreaterThanOrEqual(12);
    const slides = c!.scenes.flatMap((s) => s.slides);
    expect(slides.length).toBeGreaterThanOrEqual(30);
    const types = new Set(
      slides.flatMap((s) => s.layers.flatMap((l) => l.objects.map((o) => o.type))),
    );
    for (const t of [
      'text',
      'image',
      'button',
      'line',
      'backdrop',
      'hotspot',
      'icon',
      'audio',
      'video',
      'block',
      'contentCard',
      'quizCard',
      'pickOne',
      'pickMany',
      'dragDrop',
      'textEntry',
      'hotspotQuiz',
      'freequiz',
    ])
      expect(types.has(t as never), t).toBe(true);
    const second = await addDemo(storage);
    expect(second).not.toBe(DEMO_ID);
    expect((await storage.list()).length).toBe(2);
  });
});
