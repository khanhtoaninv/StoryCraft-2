// Audio tương tác (SPEC §11.7): đọc / lưu ảnh, script, quiz của một mục Audio; gọi dịch vụ chuyển giọng nói
// thành chữ và gợi ý câu hỏi bằng khóa Admin nhập (`aiService.ts`); khóa không bao giờ trả về trình duyệt. Script và câu gợi ý trả về cho app xem trước, KHÔNG tự lưu.
import {
  alignPasted,
  checkScript,
  filterSuggestions,
  readInteractive,
  SUGGEST_COUNTS,
  suggestPrompt,
  type QuestionType,
  type SuggestLevel,
} from '../../../src/core/audioKit';
import { stripMarks } from '../../../src/core/scriptMask';
import { randomHex } from '../secret';
import { askQuiz, transcribeBytes } from './aiService';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { checkedInteractive, editable, itemOf, notWaiting, sys, type ItemRow } from './library';
import { readFile } from './libItems';
import { owns } from './libShare';
import { savedKey } from './settings';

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
/** Admin đã nhập khóa dịch vụ chưa. */
const services = async (c: Ctx) => ({ ready: !!(await savedKey(c.env)) });

async function transcribeFile(c: Ctx, file: FileInfo) {
  const obj = await c.env.R2.get(`assets/${file.hash}`);
  if (!obj) throw fail(404, 'file', 'Không có tệp âm.');
  return transcribeBytes(c, await obj.arrayBuffer(), file.name, file.mime);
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
      services: editReason ? null : await services(c),
      updatedAt: row.updated_at,
    };
  },

  /** Lưu toàn bộ phần tương tác. Đổi nội dung nên đổi dấu `content_mark`. */
  async libAudioPut(c) {
    const { row } = await editItem(c);
    const data = await checkedInteractive(c, row, c.body.data);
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

  /**
   * Tạo script: `auto` từ âm thanh; `paste` canh chữ người dùng dán theo âm. `file`: tệp âm vừa chọn ở màn sửa,
   * chưa lưu vào mục.
   */
  async libAudioScript(c) {
    const got = await editItem(c);
    const file = c.body.file ? await readFile(c, 'audio', c.body.file) : got.file;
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
    const type = (str(c.body.type, 10) || 'one') as QuestionType;
    if (!['one', 'many'].includes(type)) throw fail(400, 'type', 'Dạng câu không hợp lệ.');
    const avoid = Array.isArray(c.body.avoid)
      ? c.body.avoid
          .slice(0, 60)
          .map((x: unknown) => str(x, 300))
          .filter(Boolean)
      : [];
    // Dấu ngoặc của chữ che không gửi sang dịch vụ.
    const lines = script.value.lines.map((l) => stripMarks(l.html.replace(/<[^>]*>/g, '')));
    if (lines.join(' ').length > 60_000)
      throw fail(413, 'size', 'Script quá dài để gợi ý câu hỏi.');
    const prompt = suggestPrompt(lines, count, level, avoid, type);
    const raw = await askQuiz(c, prompt);
    const questions = filterSuggestions(raw, {
      lines: lines.length,
      count,
      type,
      newId: () => `q_${randomHex(6)}`,
    });
    if (!questions.length)
      throw fail(502, 'service', 'Dịch vụ không trả về câu nào dùng được. Thử lại.');
    return { questions };
  },
};
