// Tạo âm từ chữ (Gen Âm, SPEC §12.4): tên tệp, giới hạn chữ, gửi qua máy chủ, báo lỗi.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { speechFileName, synthesize, TTS_MAX_CHARS } from './tts';

afterEach(() => vi.unstubAllGlobals());

describe('Gen Âm', () => {
  it('tên tệp', () => {
    expect(speechFileName('  Hello, I am Tom. I like cats a lot ')).toBe('Hello, I am Tom. I.mp3');
    expect(speechFileName('a/b:c')).toBe('abc.mp3');
    expect(speechFileName('   ')).toBe('giong-may.mp3');
  });

  it('chữ trống hoặc dài quá 4096 ký tự: báo lỗi, không gửi đi', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    await expect(synthesize('  ', 'alloy')).rejects.toMatchObject({ code: 'nofile' });
    await expect(synthesize('a'.repeat(TTS_MAX_CHARS + 1), 'alloy')).rejects.toMatchObject({
      code: 'toolarge',
    });
    expect(f).not.toHaveBeenCalled();
  });

  it('gửi chữ và giọng tới máy chủ, không kèm khóa; nhận tệp âm', async () => {
    const f = vi.fn(async () => new Response(new Blob(['ID3'], { type: 'audio/mpeg' })));
    vi.stubGlobal('fetch', f);
    const blob = await synthesize(' Hello ', 'nova');
    expect(blob.type).toBe('audio/mpeg');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/v1/ai/speech');
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
    expect(JSON.parse(String(init.body))).toEqual({ text: 'Hello', voice: 'nova' });
  });

  it('lỗi dịch vụ có thông báo rõ', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"message":"Dịch vụ OpenAI báo lỗi 429."}', { status: 502 })),
    );
    await expect(synthesize('Hi', 'alloy')).rejects.toThrow(/429/);
  });
});
