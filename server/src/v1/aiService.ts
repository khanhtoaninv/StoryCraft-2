// Mọi lời gọi dịch vụ OpenAI đi từ máy chủ bằng khóa Admin nhập (SPEC §12.4, §11.7): tạo script (Whisper),
// Tạo âm, gợi ý câu hỏi. Lỗi đổi thành thông báo tiếng Việt, không kèm khóa. Địa chỉ dịch vụ và tên mô hình là
// cấu hình máy chủ.
import type { suggestPrompt } from '../../../src/core/audioKit';
import type { Prompt } from '../../../src/core/readingAi';
import {
  parseTranscription,
  STT_MAX_BYTES,
  STT_MODEL,
  TTS_FORMAT,
  TTS_MAX_CHARS,
  TTS_MODEL,
  TTS_VOICES,
} from '../../../src/core/stt';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { savedKey } from './settings';

const OPENAI_URL = 'https://api.openai.com';
/** Mô hình gợi ý câu hỏi mặc định (chi phí thấp); đổi bằng biến `OPENAI_QUIZ_MODEL`. */
export const OPENAI_QUIZ_MODEL = 'gpt-6-luna';
/** Mô hình tạo ảnh từ mới của Reading; đổi bằng biến `OPENAI_IMAGE_MODEL`. */
export const OPENAI_IMAGE_MODEL = 'gpt-image-2.6-flare';
const TOO_BIG = 'Tệp âm lớn hơn 25 MB: dịch vụ không nhận. Hãy cắt ngắn tệp rồi thử lại.';

const openaiUrl = (c: Ctx, path: string) =>
  `${(c.env.OPENAI_BASE_URL || OPENAI_URL).replace(/\/+$/, '')}${path}`;

async function openaiKey(c: Ctx) {
  const key = await savedKey(c.env);
  if (!key) throw fail(503, 'nokey', 'Admin chưa nhập khóa dịch vụ (Cài đặt › API).');
  return key;
}

/** Gọi dịch vụ; trả phản hồi khi thành công. */
async function callOpenAi(c: Ctx, path: string, init: RequestInit = {}): Promise<Response> {
  const key = await openaiKey(c);
  let res: Response;
  try {
    res = await fetch(openaiUrl(c, path), {
      ...init,
      headers: { ...(init.headers as Record<string, string>), authorization: `Bearer ${key}` },
    });
  } catch {
    throw fail(502, 'service', 'Không gọi được dịch vụ OpenAI. Thử lại sau.');
  }
  if (res.status === 401 || res.status === 403)
    throw fail(502, 'serviceAuth', 'Khóa OpenAI không đúng hoặc không có quyền. Báo Admin.');
  if (!res.ok) throw fail(502, 'service', `Dịch vụ OpenAI báo lỗi ${res.status}. Thử lại sau.`);
  return res;
}

const unreadable = () => fail(502, 'service', 'Dịch vụ OpenAI trả về dữ liệu không đọc được.');
async function jsonOf(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    throw unreadable();
  }
}

export async function checkKey(c: Ctx) {
  await callOpenAi(c, '/v1/models');
}

export async function transcribeBytes(c: Ctx, bytes: ArrayBuffer, name: string, mime: string) {
  if (bytes.byteLength > STT_MAX_BYTES) throw fail(413, 'toolarge', TOO_BIG);
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: mime }), name);
  form.append('model', STT_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');
  form.append('timestamp_granularities[]', 'word');
  const res = await callOpenAi(c, '/v1/audio/transcriptions', { method: 'POST', body: form });
  return parseTranscription(await jsonOf(res));
}

export const askQuiz = (
  c: Ctx,
  p: Pick<ReturnType<typeof suggestPrompt>, 'system' | 'user' | 'schema'>,
): Promise<unknown> => askJson(c, { name: 'quiz', ...p });

/** Mô hình viết chữ theo cấu hình máy chủ. */
export const textModel = (c: Ctx) => c.env.OPENAI_QUIZ_MODEL || OPENAI_QUIZ_MODEL;

/** Hỏi mô hình viết chữ, nhận về đúng dạng JSON đã khai. `model` trống thì theo máy chủ. */
export async function askJson(c: Ctx, p: Prompt, model = ''): Promise<unknown> {
  const user = p.pdf
    ? [
        { type: 'text', text: p.user },
        {
          type: 'file',
          file: { filename: p.pdf.name, file_data: `data:application/pdf;base64,${p.pdf.data}` },
        },
      ]
    : p.user;
  const res = await callOpenAi(c, '/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: model || textModel(c),
      messages: [
        { role: 'system', content: p.system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: p.name, strict: true, schema: p.schema },
      },
    }),
  });
  const json = (await jsonOf(res)) as { choices?: { message?: { content?: string } }[] };
  try {
    return JSON.parse(json.choices?.[0]?.message?.content ?? '');
  } catch {
    throw unreadable();
  }
}

/** Tạo âm từ chữ: trả tệp mp3. */
export async function speak(c: Ctx, text: unknown, voiceName: unknown): Promise<Response> {
  const input = str(text, TTS_MAX_CHARS + 1).trim();
  if (!input) throw fail(400, 'text', 'Chưa có chữ để tạo âm.');
  if (input.length > TTS_MAX_CHARS)
    throw fail(413, 'toolarge', `Chữ dài quá ${TTS_MAX_CHARS} ký tự: hãy chia nhỏ.`);
  const voice = str(voiceName, 20);
  if (!(TTS_VOICES as readonly string[]).includes(voice))
    throw fail(400, 'voice', 'Giọng đọc không có.');
  const res = await callOpenAi(c, '/v1/audio/speech', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: TTS_MODEL, input, voice, response_format: TTS_FORMAT }),
  });
  return new Response(await res.arrayBuffer(), {
    headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' },
  });
}

/** Tạo một ảnh từ mô tả (mặc định vuông): trả tệp webp. */
export async function drawImage(c: Ctx, prompt: string, size = '1024x1024'): Promise<Response> {
  const res = await callOpenAi(c, '/v1/images/generations', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: c.env.OPENAI_IMAGE_MODEL || OPENAI_IMAGE_MODEL,
      prompt,
      n: 1,
      size,
      quality: 'low',
      output_format: 'webp',
      output_compression: 80,
    }),
  });
  const json = (await jsonOf(res)) as { data?: { b64_json?: string }[] };
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(json.data?.[0]?.b64_json ?? ''), (ch) => ch.charCodeAt(0));
  } catch {
    throw unreadable();
  }
  if (!bytes.length) throw unreadable();
  return new Response(bytes as BodyInit, {
    headers: { 'content-type': 'image/webp', 'cache-control': 'no-store' },
  });
}

/** Hai đường của trình soạn bài app. */
export const AI_H: Record<string, Handler> = {
  /** Tạo script cho một tệp âm của bài (thân là dữ liệu tệp). */
  async aiTranscribe(c) {
    if (Number(c.req.headers.get('content-length') ?? 0) > STT_MAX_BYTES)
      throw fail(413, 'toolarge', TOO_BIG);
    const bytes = await c.req.arrayBuffer();
    if (!bytes.byteLength) throw fail(400, 'file', 'Chưa có tệp âm.');
    const name = str(c.url.searchParams.get('name'), 200) || 'audio';
    const mime = c.req.headers.get('content-type') || 'application/octet-stream';
    return { script: await transcribeBytes(c, bytes, name, mime) };
  },

  async aiSpeech(c) {
    return speak(c, c.body.text, c.body.voice);
  },
};
