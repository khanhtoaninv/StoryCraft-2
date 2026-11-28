// Reading tương tác (SPEC §11.7): phát tệp của bài (âm, ảnh từ mới) và các việc gọi dịch vụ ngoài từ máy chủ bằng
// khóa Admin nhập: tạo âm, lấy mốc thời gian, ước lượng cấp, chuyển cấp, nội dung và ảnh từ mới, sinh quiz. Kết quả
// trả về cho app xem trước, KHÔNG tự lưu. Đọc / lưu phần tương tác dùng chung đường của Audio (`audio.ts`).
import { SUGGEST_COUNTS, type QuestionType, type SuggestLevel } from '../../../src/core/audioKit';
import {
  imagePrompt,
  levelPrompt,
  readingQuizPrompt,
  readLevel,
  readQuiz,
  readRewrite,
  readVocab,
  rewritePrompt,
  ROLE_NAME,
  vocabPrompt,
  type QuizRole,
} from '../../../src/core/readingAi';
import {
  keyOf,
  readingFiles,
  readReading,
  stripReading,
  TARGETS,
  TEXT_MAX,
  VOCAB_MAX,
  type TargetLevel,
} from '../../../src/core/readingKit';
import { randomHex } from '../secret';
import { askJson, drawImage, speak, transcribeBytes } from './aiService';
import type { Ctx, Handler } from './api';
import { editItem } from './audio';
import { fail, str } from './http';
import { itemOf, type ItemRow } from './library';
import { serveBlob } from './libItems';

/** Người sửa được mục Reading đang gọi dịch vụ. */
async function editReading(c: Ctx): Promise<ItemRow> {
  const row = await editItem(c);
  if (row.kind !== 'reading') throw fail(400, 'kind', 'Mục này không phải Reading.');
  return row;
}

/** Chữ bài gửi dịch vụ: có chữ, trong giới hạn. */
function textOf(v: unknown): string {
  const text = str(v, TEXT_MAX + 1).trim();
  if (!text) throw fail(400, 'text', 'Chưa có chữ của bài.');
  if (text.length > TEXT_MAX) throw fail(413, 'size', `Bài quá ${TEXT_MAX} ký tự.`);
  return stripReading(text);
}

const empty = () => fail(502, 'service', 'Dịch vụ không trả về nội dung dùng được. Thử lại.');

export const READING_H: Record<string, Handler> = {
  /** Một tệp của bài Reading (âm, ảnh, âm từ mới), theo quyền đọc mục. */
  async libReadingFile(c) {
    const row = await itemOf(c, c.params.iid);
    if (row.kind !== 'reading') throw fail(404, 'file', 'Không có tệp này.');
    const file = readingFiles(readReading(row.interactive)).find((f) => f.hash === c.params.hash);
    if (!file) throw fail(404, 'file', 'Không có tệp này.');
    return serveBlob(c, file.hash, file.mime);
  },

  /** Tạo âm cho một phần chữ (app tự cắt bài dài và ghép tệp); trả mp3. */
  async libReadingSpeech(c) {
    await editReading(c);
    return speak(c, c.body.text, c.body.voice);
  },

  /** Lấy mốc thời gian: chép lời tệp âm đã tải lên (kể cả chưa lưu vào mục). */
  async libReadingTimes(c) {
    await editReading(c);
    const hash = str(c.body.hash, 64);
    const mime = str(c.body.mime, 100);
    if (!/^[0-9a-f]{64}$/.test(hash) || !mime.startsWith('audio/'))
      throw fail(400, 'file', 'Tệp âm không hợp lệ.');
    const obj = await c.env.R2.get(`assets/${hash}`);
    if (!obj) throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
    const heard = await transcribeBytes(
      c,
      await obj.arrayBuffer(),
      str(c.body.name, 200) || 'reading.mp3',
      mime,
    );
    // Không có thời gian từng từ thì chia đều thời gian của dòng.
    const words =
      heard.words ??
      heard.lines.flatMap((l) => {
        const parts = l.html.split(/\s+/).filter(Boolean);
        const step = (l.t1 - l.t0) / Math.max(1, parts.length);
        return parts.map((w, i) => ({ w, t0: l.t0 + step * i, t1: l.t0 + step * (i + 1) }));
      });
    if (!words.length) throw fail(422, 'empty', 'Dịch vụ không nghe được lời nào trong tệp này.');
    return { words };
  },

  /** Ước lượng cấp của bài gốc. */
  async libReadingLevel(c) {
    await editReading(c);
    const level = readLevel(await askJson(c, levelPrompt(textOf(c.body.text))));
    if (!level) throw empty();
    return { level };
  },

  /** Viết lại bài gốc theo cấp. */
  async libReadingRewrite(c) {
    await editReading(c);
    const level = str(c.body.level, 10) as TargetLevel;
    if (!TARGETS.some((t) => t.level === level)) throw fail(400, 'level', 'Cấp không hợp lệ.');
    const text = readRewrite(await askJson(c, rewritePrompt(textOf(c.body.text), level)));
    if (!text) throw empty();
    return { text };
  },

  /** Phiên âm và giải thích cho các từ mới. */
  async libReadingVocab(c) {
    await editReading(c);
    const list = (Array.isArray(c.body.words) ? c.body.words : [])
      .slice(0, VOCAB_MAX)
      .map((x: unknown) => {
        const o = (x ?? {}) as Record<string, unknown>;
        return { word: str(o.word, 200).trim(), sentence: stripReading(str(o.sentence, 1000)) };
      });
    if (!list.length || list.some((x: { word: string }) => !x.word))
      throw fail(400, 'words', 'Chưa có từ để tạo nội dung.');
    const raw = await askJson(c, vocabPrompt(list, str(c.body.level, 10)));
    const items = readVocab(raw, list.length);
    if (items.every((x) => !x.ipa && !x.explain)) throw empty();
    return { items };
  },

  /** Ảnh minh họa của một từ; trả tệp ảnh, app tải lên kho như ảnh thường. */
  async libReadingImage(c) {
    await editReading(c);
    const word = str(c.body.word, 200).trim();
    if (!word) throw fail(400, 'words', 'Chưa có từ để tạo ảnh.');
    return drawImage(c, imagePrompt(word, str(c.body.explain, 500).trim()));
  },

  /** Sinh quiz từ các câu của bài đọc đang soạn (câu trả về là nháp, chưa lưu). */
  async libReadingQuiz(c) {
    await editReading(c);
    const sentences = (Array.isArray(c.body.sentences) ? c.body.sentences : [])
      .slice(0, 2000)
      .map((x: unknown) => stripReading(str(x, 2000)).trim())
      .filter(Boolean);
    if (!sentences.length) throw fail(400, 'text', 'Chưa có bài đọc để sinh câu hỏi.');
    if (sentences.join(' ').length > TEXT_MAX * 2)
      throw fail(413, 'size', 'Bài quá dài để sinh câu hỏi.');
    const count = Number(c.body.count);
    if (!Number.isInteger(count) || count < 1 || count > Math.max(...SUGGEST_COUNTS))
      throw fail(400, 'count', 'Số câu không hợp lệ.');
    const level = str(c.body.level, 10) as SuggestLevel;
    if (!['easy', 'medium', 'hard'].includes(level))
      throw fail(400, 'level', 'Độ khó không hợp lệ.');
    const type = (str(c.body.type, 10) || 'one') as QuestionType;
    if (!['one', 'many'].includes(type)) throw fail(400, 'type', 'Dạng câu không hợp lệ.');
    const role = str(c.body.role, 10) as QuizRole | '';
    if (role && !Object.hasOwn(ROLE_NAME, role)) throw fail(400, 'role', 'Vai câu không hợp lệ.');
    const avoid = Array.isArray(c.body.avoid)
      ? c.body.avoid
          .slice(0, 60)
          .map((x: unknown) => str(x, 300))
          .filter(Boolean)
      : [];
    const prompt = readingQuizPrompt(sentences, {
      count,
      level,
      type,
      avoid,
      role: role || undefined,
    });
    const questions = readQuiz(await askJson(c, prompt), {
      keys: sentences.map(keyOf),
      count,
      type,
      newId: () => `q_${randomHex(6)}`,
    });
    if (!questions.length) throw empty();
    return { questions };
  },
};
