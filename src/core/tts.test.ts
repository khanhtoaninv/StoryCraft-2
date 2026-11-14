// Tạo âm từ chữ (Gen Âm, SPEC §12.4 bản 1.4): địa chỉ, tên tệp, giới hạn chữ, lỗi của dịch vụ.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { speechFileName, speechUrl, synthesize, TTS_MAX_CHARS } from './tts';

const cfg = { url: 'https://api.openai.com/', key: 'sk-test' };

afterEach(() => vi.unstubAllGlobals());

describe('Gen Âm', () => {
  it('địa chỉ lệnh và tên tệp', () => {
    expect(speechUrl('https://api.openai.com/')).toBe('https://api.openai.com/v1/audio/speech');
    expect(speechFileName('  Hello, I am Tom. I like cats a lot ')).toBe('Hello, I am Tom. I.mp3');
    expect(speechFileName('a/b:c')).toBe('abc.mp3');
    expect(speechFileName('   ')).toBe('giong-may.mp3');
  });

  it('chữ trống hoặc dài quá 4096 ký tự: báo lỗi, không gửi đi', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    await expect(synthesize('  ', 'alloy', cfg)).rejects.toMatchObject({ code: 'nofile' });
    await expect(synthesize('a'.repeat(TTS_MAX_CHARS + 1), 'alloy', cfg)).rejects.toMatchObject({
      code: 'toolarge',
    });
    expect(f).not.toHaveBeenCalled();
  });

  it('gửi đúng mô hình, giọng, định dạng; nhận tệp âm', async () => {
    const f = vi.fn(async () => new Response(new Blob(['ID3'], { type: 'audio/mpeg' })));
    vi.stubGlobal('fetch', f);
    const blob = await synthesize(' Hello ', 'nova', cfg);
    expect(blob.type).toBe('audio/mpeg');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/audio/speech');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'tts-1',
      input: 'Hello',
      voice: 'nova',
      response_format: 'mp3',
    });
  });

  it('khóa sai và lỗi dịch vụ có thông báo rõ', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 })),
    );
    await expect(synthesize('Hi', 'alloy', cfg)).rejects.toMatchObject({ code: 'auth' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"error":{"message":"quota"}}', { status: 429 })),
    );
    await expect(synthesize('Hi', 'alloy', cfg)).rejects.toThrow(/429: quota/);
  });
});
