// Tự sinh script bằng dịch vụ OpenAI (SPEC §12.4): đọc kết quả, gửi yêu cầu, báo lỗi.
import { afterEach, describe, expect, it, vi } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import {
  dataUrlToBlob,
  maskKey,
  parseTranscription,
  SttError,
  STT_MAX_BYTES,
  transcribe,
  transcriptionUrl,
} from './stt';
import type { Course } from './types';
import { validateCourse } from './validate';

afterEach(() => vi.unstubAllGlobals());

describe('script của tệp âm', () => {
  it('đọc verbose_json: mỗi đoạn một dòng, kèm thời gian từng từ', () => {
    const s = parseTranscription({
      text: 'Hello, I am Tom. I like cats.',
      segments: [
        { start: 0, end: 1.6, text: ' Hello, I am Tom.' },
        { start: 1.6, end: 3.2, text: ' I like <cats>.' },
      ],
      words: [
        { word: 'Hello', start: 0, end: 0.4 },
        { word: 'Tom', start: 1, end: 1.5 },
      ],
    });
    expect(s.lines).toEqual([
      { t0: 0, t1: 1.6, html: 'Hello, I am Tom.' },
      { t0: 1.6, t1: 3.2, html: 'I like &lt;cats&gt;.' },
    ]);
    expect(s.words).toEqual([
      { w: 'Hello', t0: 0, t1: 0.4 },
      { w: 'Tom', t0: 1, t1: 1.5 },
    ]);
  });

  it('không có đoạn thì cả chữ là một dòng; không có từ thì bỏ khóa words', () => {
    const s = parseTranscription({ text: 'Hi there', duration: 2 });
    expect(s).toEqual({ lines: [{ t0: 0, t1: 2, html: 'Hi there' }] });
    expect(parseTranscription(null)).toEqual({ lines: [] });
  });

  it('course có script ở tài nguyên âm vẫn hợp lệ với schema', () => {
    const c = structuredClone(sample) as unknown as Course;
    c.library.a_test = {
      name: 'tom.mp3',
      type: 'audio',
      src: 'data:audio/mpeg;base64,AAAA',
      script: { lines: [{ t0: 0, t1: 1, html: 'Hi' }], words: [{ w: 'Hi', t0: 0, t1: 1 }] },
    };
    expect(validateCourse(c).ok).toBe(true);
  });

  it('đổi data URL thành Blob; địa chỉ lệnh; che khóa', async () => {
    const b = dataUrlToBlob('data:audio/mpeg;base64,AAEC')!;
    expect(b.type).toBe('audio/mpeg');
    expect(new Uint8Array(await b.arrayBuffer())).toEqual(new Uint8Array([0, 1, 2]));
    expect(dataUrlToBlob('https://x')).toBeNull();
    expect(transcriptionUrl('https://api.openai.com/')).toBe(
      'https://api.openai.com/v1/audio/transcriptions',
    );
    expect(maskKey('sk-abcdefghijklmn')).toBe('sk-…klmn');
  });
});

describe('gọi dịch vụ', () => {
  const cfg = { url: 'https://api.openai.com', key: 'sk-test-123456' };
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/mpeg' });

  it('gửi đúng khóa, mô hình, định dạng và trả script', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ text: 'Hi', segments: [{ start: 0, end: 1, text: 'Hi' }] }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const s = await transcribe(blob, 'tom.mp3', cfg);
    expect(s.lines).toEqual([{ t0: 0, t1: 1, html: 'Hi' }]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/audio/transcriptions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test-123456');
    const form = init.body as FormData;
    expect(form.get('model')).toBe('whisper-1');
    expect(form.get('response_format')).toBe('verbose_json');
    expect(form.getAll('timestamp_granularities[]')).toEqual(['segment', 'word']);
  });

  it('khóa sai, lỗi máy chủ, mất mạng, tệp quá lớn: báo lỗi rõ', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 })),
    );
    await expect(transcribe(blob, 'a.mp3', cfg)).rejects.toMatchObject({ code: 'auth' });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response(JSON.stringify({ error: { message: 'quota' } }), { status: 429 }),
      ),
    );
    await expect(transcribe(blob, 'a.mp3', cfg)).rejects.toThrow(/429: quota/);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(transcribe(blob, 'a.mp3', cfg)).rejects.toMatchObject({ code: 'network' });
    const big = { size: STT_MAX_BYTES + 1 } as Blob;
    await expect(transcribe(big, 'a.mp3', cfg)).rejects.toBeInstanceOf(SttError);
    await expect(transcribe(blob, 'a.mp3', { ...cfg, key: '' })).rejects.toMatchObject({
      code: 'nokey',
    });
  });
});
