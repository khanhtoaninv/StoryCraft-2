// Audio tương tác (SPEC §11.7): đọc / lưu ảnh, script, quiz của một mục Audio; gọi dịch vụ chuyển giọng nói
// thành chữ và gợi ý câu hỏi bằng khóa của chủ sản phẩm. Khóa chỉ nằm ở biến bí mật của Worker, không bao giờ
// trả về trình duyệt. Script và câu gợi ý trả về cho app xem trước, KHÔNG tự lưu.
import Anthropic from '@anthropic-ai/sdk';
import {
  alignPasted,
  checkInteractive,
  checkScript,
  filterSuggestions,
  readInteractive,
  SUGGEST_COUNTS,
  SUGGEST_SCHEMA,
  suggestPrompt,
  type SuggestLevel,
} from '../../../src/core/audioKit';
import { parseTranscription, STT_MAX_BYTES, STT_MODEL } from '../../../src/core/stt';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { editable, itemOf, notWaiting, registerAsset, sys, type ItemRow } from './library';
import { owns } from './libShare';

const OPENAI_URL = 'https://api.openai.com';
/** Mô hình gợi ý câu hỏi mặc định (chi phí thấp); đổi bằng biến `OPENAI_QUIZ_MODEL`, `CLAUDE_QUIZ_MODEL`. */
export const OPENAI_QUIZ_MODEL = 'gpt-6-luna';
export const CLAUDE_QUIZ_MODEL = 'claude-haiku-5-5';

interface FileInfo {
  hash: string;
  name: string;
  mime: string;
  size: number;
}

async function audioItem(c: Ctx): Promise<{ row: ItemRow; file: FileInfo }> {
  const row = await itemOf(c, c.params.iid);
  if (row.kind !== 'audio' || !row.file) throw fail(400, 'kind', 'Mục này không phải Audio.');
  return { row, file: JSON.parse(row.file) as FileInfo };
}

/** Được sửa phần tương tác: như sửa tệp của mục (chủ mục khi đang khóa; Hệ thống thì Học vụ / Admin). */
async function canEdit(c: Ctx, row: ItemRow): Promise<string | null> {
  if (!(await owns(c, row))) return 'Bạn không có quyền với mục này.';
  const flag = await sys(c).first<{ system: number; submit_state: string | null }>(
    'SELECT system, submit_state FROM library_flags WHERE origin_id = ?',
    [row.origin_id],
  );
  if (flag?.submit_state === 'wait') return 'Mục đang chờ duyệt, chưa sửa được.';
  if (!flag?.system && !editable(row)) return 'Mục đang chia sẻ: khóa lại rồi sửa.';
  return null;
}

async function editItem(c: Ctx) {
  const got = await audioItem(c);
  if (!(await owns(c, got.row))) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
  await notWaiting(c, got.row.origin_id);
  const why = await canEdit(c, got.row);
  if (why) throw fail(409, 'done', why);
  return got;
}

const base = (c: Ctx) => `/api/v1/lib/items/${encodeURIComponent(c.params.iid)}`;
const services = (c: Ctx) => ({
  stt: !!c.env.OPENAI_API_KEY,
  openai: !!c.env.OPENAI_API_KEY,
  claude: !!c.env.ANTHROPIC_API_KEY,
});

const openaiUrl = (c: Ctx, path: string) =>
  `${(c.env.OPENAI_BASE_URL || OPENAI_URL).replace(/\/+$/, '')}${path}`;

const NO_KEY = (name: string, variable: string) =>
  fail(503, 'nokey', `Máy chủ chưa cài khóa ${name} (biến ${variable}). Báo người quản trị.`);

/** Gọi một dịch vụ ngoài; lỗi mạng và mã lỗi đổi thành thông báo tiếng Việt, không kèm khóa. */
async function callService(url: string, init: RequestInit, who: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw fail(502, 'service', `Không gọi được dịch vụ ${who}. Thử lại sau.`);
  }
  if (res.status === 401 || res.status === 403)
    throw fail(502, 'serviceAuth', `Khóa ${who} ở máy chủ không đúng hoặc không có quyền.`);
  if (!res.ok) throw fail(502, 'service', `Dịch vụ ${who} báo lỗi ${res.status}. Thử lại sau.`);
  try {
    return await res.json();
  } catch {
    throw fail(502, 'service', `Dịch vụ ${who} trả về dữ liệu không đọc được.`);
  }
}

async function transcribeFile(c: Ctx, file: FileInfo) {
  const key = c.env.OPENAI_API_KEY;
  if (!key) throw NO_KEY('OpenAI', 'OPENAI_API_KEY');
  if (file.size > STT_MAX_BYTES)
    throw fail(
      413,
      'toolarge',
      'Tệp âm lớn hơn 25 MB: dịch vụ không nhận. Hãy cắt ngắn tệp rồi thử lại.',
    );
  const obj = await c.env.R2.get(`assets/${file.hash}`);
  if (!obj) throw fail(404, 'file', 'Không có tệp âm.');
  const form = new FormData();
  form.append('file', new Blob([await obj.arrayBuffer()], { type: file.mime }), file.name);
  form.append('model', STT_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');
  form.append('timestamp_granularities[]', 'word');
  const json = await callService(
    openaiUrl(c, '/v1/audio/transcriptions'),
    { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: form },
    'OpenAI',
  );
  return parseTranscription(json);
}

type Prompt = ReturnType<typeof suggestPrompt>;

async function askOpenAi(c: Ctx, p: Prompt): Promise<unknown> {
  const key = c.env.OPENAI_API_KEY;
  if (!key) throw NO_KEY('OpenAI', 'OPENAI_API_KEY');
  const json = (await callService(
    openaiUrl(c, '/v1/chat/completions'),
    {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: c.env.OPENAI_QUIZ_MODEL || OPENAI_QUIZ_MODEL,
        messages: [
          { role: 'system', content: p.system },
          { role: 'user', content: p.user },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'quiz', strict: true, schema: SUGGEST_SCHEMA },
        },
      }),
    },
    'OpenAI',
  )) as { choices?: { message?: { content?: string } }[] };
  return parseJson(json.choices?.[0]?.message?.content, 'OpenAI');
}

async function askClaude(c: Ctx, p: Prompt): Promise<unknown> {
  const apiKey = c.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw NO_KEY('Claude', 'ANTHROPIC_API_KEY');
  const client = new Anthropic({
    apiKey,
    ...(c.env.ANTHROPIC_BASE_URL ? { baseURL: c.env.ANTHROPIC_BASE_URL } : {}),
    maxRetries: 1,
  });
  try {
    const res = await client.messages.create({
      model: c.env.CLAUDE_QUIZ_MODEL || CLAUDE_QUIZ_MODEL,
      max_tokens: 16000,
      system: p.system,
      messages: [{ role: 'user', content: p.user }],
      output_config: {
        format: {
          type: 'json_schema',
          schema: SUGGEST_SCHEMA as unknown as Record<string, unknown>,
        },
      },
    });
    if (res.stop_reason === 'refusal')
      throw fail(502, 'service', 'Claude từ chối tạo câu hỏi cho nội dung này.');
    if (res.stop_reason === 'max_tokens')
      throw fail(502, 'service', 'Claude trả lời bị cắt ngang. Thử giảm số câu.');
    const block = res.content.find((b) => b.type === 'text');
    return parseJson(block?.type === 'text' ? block.text : undefined, 'Claude');
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
      throw fail(502, 'serviceAuth', 'Khóa Claude ở máy chủ không đúng hoặc không có quyền.');
    if (e instanceof Anthropic.APIConnectionError)
      throw fail(502, 'service', 'Không gọi được dịch vụ Claude. Thử lại sau.');
    if (e instanceof Anthropic.APIError)
      throw fail(502, 'service', `Dịch vụ Claude báo lỗi ${e.status}. Thử lại sau.`);
    throw e;
  }
}

function parseJson(s: string | undefined, who: string): unknown {
  try {
    return JSON.parse(s ?? '');
  } catch {
    throw fail(502, 'service', `Dịch vụ ${who} trả về dữ liệu không đọc được.`);
  }
}

export const AUDIO_H: Record<string, Handler> = {
  /** Phần tương tác của mục (theo quyền đọc mục), kèm đường tệp âm, ảnh. */
  async libAudioGet(c) {
    const { row, file } = await audioItem(c);
    const data = readInteractive(row.interactive);
    const editReason = await canEdit(c, row);
    return {
      id: row.id,
      title: row.title,
      audio: {
        // `?v=` đổi khi đổi tệp: trình duyệt không dùng bản đệm của tệp cũ.
        url: `${base(c)}/file?v=${file.hash.slice(0, 12)}`,
        name: file.name,
        mime: file.mime,
        size: file.size,
      },
      imageUrl: data.image ? `${base(c)}/image?v=${data.image.hash.slice(0, 12)}` : null,
      data,
      canEdit: !editReason,
      /** Người quản mục nhưng đang bị chặn sửa: lý do để hiện. */
      editReason: (await owns(c, row)) ? editReason : null,
      services: editReason ? null : services(c),
      updatedAt: row.updated_at,
    };
  },

  /** Lưu toàn bộ phần tương tác. Đổi nội dung nên đổi dấu `content_mark`. */
  async libAudioPut(c) {
    const { row } = await editItem(c);
    const checked = checkInteractive(c.body.data);
    if (!checked.ok) throw fail(422, 'invalid', checked.error);
    const data = checked.value;
    if (data.image) {
      const { hash, name, mime } = data.image;
      const head = await c.env.R2.head(`assets/${hash}`);
      if (!head) throw fail(422, 'blob', 'Ảnh chưa tải lên xong. Thử lại.');
      // Chỉ gắn ảnh mà người gọi vừa tải hoặc mục đã có (không mượn băm của người khác).
      const old = readInteractive(row.interactive).image?.hash;
      data.image.size = head.size;
      if (hash !== old)
        await registerAsset(c, row.id, hash, { name, kind: 'image', size: head.size, mime });
    }
    await sys(c).run(
      'UPDATE library_items SET interactive = ?, content_mark = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(data), `m_${randomHex(8)}`, Date.now(), row.id],
    );
    return { ok: true };
  },

  async libAudioImage(c) {
    const { row } = await audioItem(c);
    const image = readInteractive(row.interactive).image;
    const obj = image ? await c.env.R2.get(`assets/${image.hash}`) : null;
    if (!image || !obj) throw fail(404, 'file', 'Không có ảnh.');
    return new Response(obj.body, {
      headers: {
        'content-type': image.mime,
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=3600',
      },
    });
  },

  /** Tạo script: `auto` từ âm thanh; `paste` canh chữ người dùng dán theo âm. */
  async libAudioScript(c) {
    const { file } = await editItem(c);
    const mode = str(c.body.mode, 10);
    if (mode !== 'auto' && mode !== 'paste') throw fail(400, 'mode', 'Cách tạo script không có.');
    const pasted = str(c.body.text, 60_000);
    if (mode === 'paste' && !pasted.trim()) throw fail(400, 'text', 'Chưa có chữ để canh.');
    const heard = await transcribeFile(c, file);
    if (!heard.lines.length)
      throw fail(422, 'empty', 'Dịch vụ không nghe được lời nào trong tệp này.');
    if (mode === 'auto') return { script: heard };
    // Không có thời gian từng từ thì lấy dòng của dịch vụ làm mốc.
    const words =
      heard.words ??
      heard.lines.flatMap((l) => {
        const parts = l.html.split(/\s+/).filter(Boolean);
        const step = (l.t1 - l.t0) / Math.max(1, parts.length);
        return parts.map((w, i) => ({ w, t0: l.t0 + step * i, t1: l.t0 + step * (i + 1) }));
      });
    try {
      return { script: alignPasted(pasted, words, heard.lines[heard.lines.length - 1].t1) };
    } catch (e) {
      throw fail(422, 'align', (e as Error).message);
    }
  },

  /** Gợi ý câu hỏi từ script người dùng đang soạn (câu trả về là nháp, chưa lưu). */
  async libAudioSuggest(c) {
    await editItem(c);
    const script = checkScript(c.body.script);
    if (!script.ok) throw fail(422, 'invalid', script.error);
    if (!script.value) throw fail(400, 'script', 'Chưa có script để gợi ý câu hỏi.');
    const count = Number(c.body.count);
    if (!Number.isInteger(count) || count < 1 || count > Math.max(...SUGGEST_COUNTS))
      throw fail(400, 'count', 'Số câu không hợp lệ.');
    const level = str(c.body.level, 10) as SuggestLevel;
    if (!['easy', 'medium', 'hard'].includes(level))
      throw fail(400, 'level', 'Độ khó không hợp lệ.');
    const provider = str(c.body.provider, 10);
    if (provider !== 'openai' && provider !== 'claude')
      throw fail(400, 'provider', 'Dịch vụ không có.');
    const avoid = Array.isArray(c.body.avoid)
      ? c.body.avoid
          .slice(0, 60)
          .map((x: unknown) => str(x, 300))
          .filter(Boolean)
      : [];
    const lines = script.value.lines.map((l) => l.html.replace(/<[^>]*>/g, ''));
    if (lines.join(' ').length > 60_000)
      throw fail(413, 'size', 'Script quá dài để gợi ý câu hỏi.');
    const prompt = suggestPrompt(lines, count, level, avoid);
    const raw = provider === 'claude' ? await askClaude(c, prompt) : await askOpenAi(c, prompt);
    const questions = filterSuggestions(raw, {
      lines: lines.length,
      count,
      newId: () => `q_${randomHex(6)}`,
    });
    if (!questions.length)
      throw fail(502, 'service', 'Dịch vụ không trả về câu nào dùng được. Thử lại.');
    return { questions };
  },
};
