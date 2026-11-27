// Tự sinh script cho tệp âm (SPEC §12.4): đọc kết quả, gửi qua máy chủ, báo lỗi.
import { afterEach, describe, expect, it, vi } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { dataUrlToBlob, parseTranscription, SttError, STT_MAX_BYTES, transcribe } from './stt';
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
      { t0: 1.6, t1: 3.2, html: 'I like <cats>.' },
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

  it('đổi data URL thành Blob', async () => {
    const b = dataUrlToBlob('data:audio/mpeg;base64,AAEC')!;
    expect(b.type).toBe('audio/mpeg');
    expect(new Uint8Array(await b.arrayBuffer())).toEqual(new Uint8Array([0, 1, 2]));
    expect(dataUrlToBlob('https://x')).toBeNull();
  });
});

describe('gọi qua máy chủ', () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/mpeg' });

  it('gửi tệp tới máy chủ, không kèm khóa; trả script', async () => {
    const script = { lines: [{ t0: 0, t1: 1, html: 'Hi' }] };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ script })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await transcribe(blob, 'tom a.mp3')).toEqual(script);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/v1/ai/transcribe?name=tom%20a.mp3');
    expect(init.headers).toEqual({ 'content-type': 'audio/mpeg' });
    expect(init.body).toBe(blob);
  });

  it('chưa có khóa, lỗi máy chủ, mất mạng, tệp quá lớn: báo lỗi rõ', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'nokey', message: 'Admin chưa nhập khóa.' }), {
            status: 503,
          }),
      ),
    );
    await expect(transcribe(blob, 'a.mp3')).rejects.toMatchObject({
      code: 'nokey',
      message: 'Admin chưa nhập khóa.',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 500 })),
    );
    await expect(transcribe(blob, 'a.mp3')).rejects.toThrow(/500/);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(transcribe(blob, 'a.mp3')).rejects.toMatchObject({ code: 'network' });
    const big = { size: STT_MAX_BYTES + 1 } as Blob;
    await expect(transcribe(big, 'a.mp3')).rejects.toBeInstanceOf(SttError);
  });
});
