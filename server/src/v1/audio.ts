// Audio, Video tương tác (SPEC §11.7): đọc / lưu phần tương tác của một mục (ảnh hoặc ảnh bìa, script, quiz,
// mốc); gọi dịch vụ chuyển giọng nói thành chữ và gợi ý câu hỏi bằng khóa Admin nhập (`aiService.ts`); khóa không bao giờ trả về trình duyệt. Script và câu gợi ý trả về cho app xem trước, KHÔNG tự lưu.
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
import { STT_MAX_BYTES } from '../../../src/core/stt';
import { readPdf } from '../../../src/core/pdfKit';
import { CONTENT_MAX, imageQuizPrompt, TITLE_MAX } from '../../../src/core/imageKit';
import { MAX_IMAGE_PINS, MAX_IMAGES, readStored } from '../../../src/core/imageSet';
import { readTour, tourQuizPrompt } from '../../../src/core/mapTourKit';
import { readVideo } from '../../../src/core/videoKit';
import { readReading, type ReadingData } from '../../../src/core/readingKit';
import { filesOf, nextPrev, usesDraft } from '../../../src/core/draftKit';
import { randomHex } from '../secret';
import { askQuiz, speak, transcribeBytes } from './aiService';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { checkedInteractive, editable, itemOf, notWaiting, sys, type ItemRow } from './library';
import { readFile, serveBlob } from './libItems';
import { checkRev, servableFile, STALE } from './libVersion';
import { owns } from './libShare';
import { adoptGrade } from './readingGrades';
import { savedKey } from './settings';

export interface FileInfo {
  hash: string;
  name: string;
  mime: string;
  size: number;
}

/** Mục có phần tương tác: Audio, Video… có tệp, hoặc Reading, Map tour (không có tệp chính). */
async function mediaItem(c: Ctx): Promise<{ row: ItemRow; file: FileInfo | null }> {
  const row = await itemOf(c, c.params.iid);
  if (row.kind === 'reading' || row.kind === 'maptour') return { row, file: null };
  if (!['audio', 'video', 'pdf', 'image'].includes(row.kind) || !row.file)
    throw fail(400, 'kind', 'Mục này không có phần tương tác.');
  return { row, file: JSON.parse(row.file) as FileInfo };
}

/** Mục Audio, Video có tệp. */
async function fileItem(c: Ctx): Promise<{ row: ItemRow; file: FileInfo }> {
  const got = await mediaItem(c);
  if (!got.file) throw fail(400, 'kind', 'Mục này không phải Audio hay Video.');
  return { row: got.row, file: got.file };
}

/** Phần tương tác đang lưu và ảnh đi kèm (ảnh của Audio, ảnh bìa tải lên của Video). */
function partsOf(row: ItemRow) {
  if (row.kind === 'pdf') return { data: readPdf(row.interactive), image: null };
  // Hình ảnh: ảnh chính là tệp của mục; tệp của icon đọc qua `/part/:hash`.
  if (row.kind === 'image') return { data: readStored(row.interactive), image: null };
  if (row.kind === 'video') {
    const data = readVideo(row.interactive);
    return { data, image: data.cover ?? null };
  }
  const data = readInteractive(row.interactive);
  return { data, image: data.image ?? null };
}

/**
 * Được sửa phần tương tác: chủ mục (Hệ thống thì Học vụ / Admin), mục không chờ duyệt. Ghi thẳng bản đang dùng
 * (`live`) hoặc loại chưa chuyển sang bản đang sửa thì mục còn phải đang khóa.
 */
export async function canEdit(c: Ctx, row: ItemRow, live = false): Promise<string | null> {
  if (!(await owns(c, row))) return 'Bạn không có quyền với mục này.';
  const flag = await sys(c).first<{ system: number; submit_state: string | null }>(
    'SELECT system, submit_state FROM library_flags WHERE origin_id = ?',
    [row.origin_id],
  );
  if (flag?.submit_state === 'wait') return 'Mục đang chờ duyệt, chưa sửa được.';
  if ((live || !usesDraft(row.kind)) && !flag?.system && !editable(row))
    return 'Mục đang chia sẻ: khóa lại rồi sửa.';
  return null;
}

/** Mục có phần tương tác mà người gọi đang sửa được. */
export async function editItem(c: Ctx, live = false): Promise<ItemRow> {
  const { row } = await mediaItem(c);
  if (!(await owns(c, row))) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
  await notWaiting(c, row.origin_id);
  const why = await canEdit(c, row, live);
  if (why) throw fail(409, 'done', why);
  return row;
}

const base = (c: Ctx) => `/api/v1/lib/items/${encodeURIComponent(c.params.iid)}`;
/** Admin đã nhập khóa dịch vụ chưa. */
export const services = async (c: Ctx) => ({ ready: !!(await savedKey(c.env)) });

/** Mô tả tệp chính và ảnh cho app. `?v=` đổi khi đổi tệp: trình duyệt không dùng bản đệm của tệp cũ. */
export function fileViews(c: Ctx, file: FileInfo, image: { hash: string } | null | undefined) {
  return {
    media: {
      url: `${base(c)}/file?v=${file.hash.slice(0, 12)}`,
      name: file.name,
      mime: file.mime,
      size: file.size,
    },
    imageUrl: image ? `${base(c)}/image?v=${image.hash.slice(0, 12)}` : null,
  };
}

async function transcribeFile(c: Ctx, file: FileInfo) {
  const obj = await c.env.R2.get(`assets/${file.hash}`);
  if (!obj) throw fail(404, 'file', 'Không có tệp âm.');
  return transcribeBytes(c, await obj.arrayBuffer(), file.name, file.mime);
}

/** Số câu, độ khó, dạng câu và các câu cần tránh của một lần gợi ý. */
function askOf(c: Ctx) {
  const count = Number(c.body.count);
  if (!Number.isInteger(count) || count < 1 || count > Math.max(...SUGGEST_COUNTS))
    throw fail(400, 'count', 'Số câu không hợp lệ.');
  const level = str(c.body.level, 10) as SuggestLevel;
  if (!['easy', 'medium', 'hard'].includes(level)) throw fail(400, 'level', 'Độ khó không hợp lệ.');
  const type = (str(c.body.type, 10) || 'one') as QuestionType;
  if (!['one', 'many'].includes(type)) throw fail(400, 'type', 'Dạng câu không hợp lệ.');
  const avoid = Array.isArray(c.body.avoid)
    ? c.body.avoid
        .slice(0, 60)
        .map((x: unknown) => str(x, 300))
        .filter(Boolean)
    : [];
  return { count, level, type, avoid };
}

export const AUDIO_H: Record<string, Handler> = {
  /** Phần tương tác của mục (theo quyền đọc mục), kèm đường tệp âm, ảnh. */
  async libAudioGet(c) {
    const { row, file } = await mediaItem(c);
    const editReason = await canEdit(c, row);
    const common = {
      id: row.id,
      title: row.title,
      canEdit: !editReason,
      /** Người quản mục nhưng đang bị chặn sửa: lý do để hiện. */
      editReason: (await owns(c, row)) ? editReason : null,
      services: editReason ? null : await services(c),
      updatedAt: row.updated_at,
      editRev: row.edit_rev ?? 0,
      // Chỉ người sửa được biết còn thay đổi chưa áp dụng.
      ...(!editReason && usesDraft(row.kind) ? { pending: !!row.draft || !!row.fresh } : {}),
    };
    if (!file)
      return {
        ...common,
        data: row.kind === 'maptour' ? readTour(row.interactive) : readReading(row.interactive),
      };
    const { data, image } = partsOf(row);
    const view = fileViews(c, file, image);
    return {
      ...common,
      // Khóa theo loại mục: `audio`, `video`, `pdf` hoặc `image`.
      [row.kind]: view.media,
      imageUrl: view.imageUrl,
      data,
    };
  },

  /** Lưu toàn bộ phần tương tác. Đổi nội dung nên đổi dấu `content_mark`. */
  async libAudioPut(c) {
    const row = await editItem(c, true);
    const guard = checkRev(c, row);
    const data = await checkedInteractive(c, row, c.body.data);
    const text = JSON.stringify(data);
    const done = await sys(c).run(
      `UPDATE library_items SET interactive = ?, content_mark = ?, updated_at = ?, prev_files = ?,
       edit_rev = edit_rev + 1 WHERE id = ? AND (? IS NULL OR edit_rev = ?)`,
      [
        text,
        `m_${randomHex(8)}`,
        Date.now(),
        nextPrev(
          row.prev_files,
          filesOf(row.kind, row.file, row.interactive),
          filesOf(row.kind, row.file, text),
          Date.now(),
        ),
        row.id,
        guard,
        guard,
      ],
    );
    if (!done) throw STALE();
    if (row.kind === 'reading') await adoptGrade(c, row, data as ReadingData);
    return { ok: true, editRev: (row.edit_rev ?? 0) + 1 };
  },

  async libAudioImage(c) {
    const { row } = await fileItem(c);
    const { image } = partsOf(row);
    const want = c.url.searchParams.get('v');
    const other =
      want && !image?.hash.startsWith(want) ? await servableFile(c, row, want, 'image/') : null;
    if (other) return serveBlob(c, other.hash, other.mime);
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
    await editItem(c);
    // Video: trình duyệt tách tiếng rồi gửi từng đoạn (`libTranscribe`).
    const got = await fileItem(c);
    // Hình ảnh: script của một icon Audio, app luôn gửi tệp âm của icon.
    const pinSound = got.row.kind === 'image';
    if (got.row.kind !== 'audio' && !pinSound)
      throw fail(400, 'kind', 'Mục này không phải Audio hay Hình ảnh.');
    if (pinSound && !c.body.file) throw fail(400, 'file', 'Chưa có tệp âm.');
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

  /**
   * Tạo âm từ chữ cho một mục PDF, Hình ảnh hoặc Map tour: quyền như sửa mục (Vận hành dùng được với mục của mình); trả
   * mp3, app tải lên kho rồi lưu cùng phần tương tác.
   */
  async libItemSpeech(c) {
    const row = await editItem(c);
    if (!['pdf', 'image', 'maptour'].includes(row.kind))
      throw fail(400, 'kind', 'Mục này không phải PDF, Hình ảnh hay Map tour.');
    return speak(c, c.body.text, c.body.voice);
  },

  /** Gợi ý câu hỏi cho icon Quiz từ chữ của các icon Thông tin đang soạn (câu trả về là nháp, chưa lưu). */
  async libImageSuggest(c) {
    const row = await editItem(c);
    if (row.kind !== 'image') throw fail(400, 'kind', 'Mục này không phải Hình ảnh.');
    const texts = (Array.isArray(c.body.texts) ? c.body.texts : [])
      .slice(0, MAX_IMAGES * MAX_IMAGE_PINS)
      .map((x: unknown) => str(x, TITLE_MAX + CONTENT_MAX + 10).trim())
      .filter(Boolean);
    if (!texts.length) throw fail(400, 'text', 'Chưa có chữ ở icon Thông tin để gợi ý câu hỏi.');
    if (texts.join(' ').length > 60_000)
      throw fail(413, 'size', 'Chữ của các icon quá dài để gợi ý câu hỏi.');
    const { count, level, type, avoid } = askOf(c);
    const raw = await askQuiz(c, imageQuizPrompt(texts, count, level, avoid, type));
    const questions = filterSuggestions(raw, {
      lines: 0,
      count,
      type,
      newId: () => `q_${randomHex(6)}`,
    });
    if (!questions.length)
      throw fail(502, 'service', 'Dịch vụ không trả về câu nào dùng được. Thử lại.');
    return { questions };
  },

  /** Gợi ý câu hỏi cho một điểm của Map tour từ chữ của điểm đó (câu trả về là nháp, chưa lưu). */
  async libMapSuggest(c) {
    const row = await editItem(c);
    if (row.kind !== 'maptour') throw fail(400, 'kind', 'Mục này không phải Map tour.');
    const text = str(c.body.text, TITLE_MAX + CONTENT_MAX + 10).trim();
    if (!text) throw fail(400, 'text', 'Điểm chưa có chữ để gợi ý câu hỏi.');
    const { count, level, type, avoid } = askOf(c);
    const raw = await askQuiz(c, tourQuizPrompt(text, count, level, avoid, type));
    const questions = filterSuggestions(raw, {
      lines: 0,
      count,
      type,
      newId: () => `q_${randomHex(6)}`,
    });
    if (!questions.length)
      throw fail(502, 'service', 'Dịch vụ không trả về câu nào dùng được. Thử lại.');
    return { questions };
  },

  /**
   * Chép lời một đoạn tiếng của mục (thân là dữ liệu tệp, trình duyệt tách từ video); trả script của đoạn,
   * không lưu tệp, không lưu script. Quyền như sửa mục.
   */
  async libTranscribe(c) {
    await editItem(c);
    const tooBig = () => fail(413, 'toolarge', 'Đoạn tiếng quá lớn (tối đa 25 MB).');
    if (Number(c.req.headers.get('content-length') ?? 0) > STT_MAX_BYTES) throw tooBig();
    const bytes = await c.req.arrayBuffer();
    if (!bytes.byteLength) throw fail(400, 'file', 'Chưa có tệp âm.');
    if (bytes.byteLength > STT_MAX_BYTES) throw tooBig();
    const mime = c.req.headers.get('content-type') || 'audio/wav';
    return { script: await transcribeBytes(c, bytes, 'audio.wav', mime) };
  },

  /** Gợi ý câu hỏi từ script người dùng đang soạn (câu trả về là nháp, chưa lưu). */
  async libAudioSuggest(c) {
    await editItem(c);
    const script = checkScript(c.body.script);
    if (!script.ok) throw fail(422, 'invalid', script.error);
    if (!script.value) throw fail(400, 'script', 'Chưa có script để gợi ý câu hỏi.');
    const { count, level, type, avoid } = askOf(c);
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
