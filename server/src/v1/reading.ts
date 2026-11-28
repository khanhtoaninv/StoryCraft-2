// Reading tương tác (SPEC §11.7): phát tệp của bài (âm, ảnh từ mới) và các việc gọi dịch vụ ngoài từ máy chủ bằng
// khóa Admin nhập: lấy tư liệu (link báo, trang PDF, link tệp âm / video, chia câu bản chép lời), ước lượng cấp, soạn
// và soát bài đọc, tạo âm, lấy mốc thời gian, nội dung và ảnh từ mới, ảnh minh họa, sinh quiz. Kết quả trả về cho app
// xem trước, KHÔNG tự lưu. Đọc / lưu phần tương tác dùng chung đường của Audio (`audio.ts`).
import { SUGGEST_COUNTS, type QuestionType, type SuggestLevel } from '../../../src/core/audioKit';
import {
  illustrationPrompt,
  imagePrompt,
  levelPrompt,
  pdfPrompt,
  punctuatePrompt,
  readingQuizPrompt,
  readLevel,
  readQuiz,
  readText,
  readVocab,
  ROLE_NAME,
  vocabPrompt,
  type QuizRole,
} from '../../../src/core/readingAi';
import {
  composePrompt,
  readCompose,
  readReview,
  reviewPrompt,
} from '../../../src/core/readingCompose';
import {
  keyOf,
  MATERIAL_TOTAL,
  readingFiles,
  readReading,
  stripReading,
  TEXT_MAX,
  VOCAB_MAX,
} from '../../../src/core/readingKit';
import { PAGE_MAX_BYTES, PDF_MAX_BYTES, sameWords } from '../../../src/core/readingSources';
import { STT_MAX_BYTES } from '../../../src/core/stt';
import { randomHex } from '../secret';
import { askJson, drawImage, speak, transcribeBytes } from './aiService';
import type { Ctx, Handler } from './api';
import { editItem } from './audio';
import { fail, str } from './http';
import { itemOf, type ItemRow } from './library';
import { serveBlob } from './libItems';
import { composeAsk, criteriaOf, sourcesOf } from './readingSettings';
import { decodePage, fetchPublic } from './webFetch';

/** Người sửa được mục Reading đang gọi dịch vụ. */
async function editReading(c: Ctx): Promise<ItemRow> {
  const row = await editItem(c);
  if (row.kind !== 'reading') throw fail(400, 'kind', 'Mục này không phải Reading.');
  return row;
}

const empty = () => fail(502, 'service', 'Dịch vụ không trả về nội dung dùng được. Thử lại.');

/** Mã base64 của dữ liệu tệp (chia khúc để không tràn ngăn xếp). */
function base64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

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

  /** Link báo: tải trang, trả HTML cho app tách phần thân bài (không dùng AI). */
  async libReadingFetch(c) {
    await editReading(c);
    const page = await fetchPublic(c, str(c.body.url, 2000).trim(), {
      max: PAGE_MAX_BYTES,
      wait: 15_000,
      tooBig: 'Trang lớn hơn 2 MB. Hãy dán tay.',
      accept: (mime) =>
        !mime || mime === 'text/html' || mime === 'application/xhtml+xml' || mime === 'text/plain'
          ? null
          : 'Link này không phải trang chữ. Chọn đúng loại nguồn hoặc dán tay.',
    });
    return {
      html: decodePage(page.bytes, page.type),
      url: page.url,
      plain: page.mime === 'text/plain',
    };
  },

  /** Link trỏ thẳng tới tệp âm, video: tải rồi chép lời. Tệp không lưu lại. */
  async libReadingMedia(c) {
    await editReading(c);
    const file = await fetchPublic(c, str(c.body.url, 2000).trim(), {
      max: STT_MAX_BYTES,
      wait: 60_000,
      tooBig: 'Tệp lớn hơn 25 MB: dịch vụ không nhận.',
      accept: (mime) =>
        /^(audio|video)\//.test(mime) ||
        mime === 'application/octet-stream' ||
        mime === 'application/ogg'
          ? null
          : 'Link này không trỏ thẳng tới tệp âm hay video.',
    });
    const name = new URL(file.url).pathname.split('/').pop() || 'media.mp3';
    const heard = await transcribeBytes(c, file.bytes.buffer as ArrayBuffer, name, file.mime);
    const text = heard.lines
      .map((l) => l.html.replace(/<[^>]*>/g, '').trim())
      .filter(Boolean)
      .join(' ');
    if (!text) throw fail(422, 'empty', 'Dịch vụ không nghe được lời nào trong tệp này.');
    return { text };
  },

  /** Một trang PDF (app đã tách; thân là dữ liệu tệp): AI chép chữ. Tệp không lưu lại. */
  async libReadingPdf(c) {
    await editReading(c);
    const tooBig = () => fail(413, 'toolarge', 'Tệp PDF tối đa 20 MB.');
    if (Number(c.req.headers.get('content-length') ?? 0) > PDF_MAX_BYTES) throw tooBig();
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length > PDF_MAX_BYTES) throw tooBig();
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-')
      throw fail(400, 'file', 'Tệp không phải PDF.');
    const text = readText(await askJson(c, pdfPrompt(base64(bytes))), MATERIAL_TOTAL);
    if (!text) throw fail(422, 'empty', 'Không đọc được chữ nào trên trang này.');
    return { text };
  },

  /** "Chia câu, đoạn" cho bản chép lời; AI đổi từ thì bỏ kết quả. */
  async libReadingPunctuate(c) {
    await editReading(c);
    const input = str(c.body.text, MATERIAL_TOTAL + 1).trim();
    if (!input) throw fail(400, 'text', 'Chưa có chữ để chia câu.');
    if (input.length > MATERIAL_TOTAL)
      throw fail(413, 'size', `Bản chép lời quá ${MATERIAL_TOTAL} ký tự.`);
    const text = readText(await askJson(c, punctuatePrompt(input)), MATERIAL_TOTAL * 2);
    if (!text) throw empty();
    if (!sameWords(input, text))
      throw fail(422, 'changed', 'AI đã đổi từ trong bản chép lời nên kết quả bị bỏ. Thử lại.');
    return { text };
  },

  /** Ước lượng cấp của một nguồn. */
  async libReadingLevel(c) {
    await editReading(c);
    const text = str(c.body.text, TEXT_MAX).trim();
    if (!text) throw fail(400, 'text', 'Chưa có chữ để đánh giá.');
    const level = readLevel(await askJson(c, levelPrompt(stripReading(text))));
    if (!level) throw empty();
    return { level };
  },

  /** "Soạn bài đọc": AI viết từ tư liệu theo tiêu chí đang dùng. */
  async libReadingCompose(c) {
    await editReading(c);
    const criteria = await criteriaOf(c.env);
    const ask = composeAsk(c.body, criteria);
    const out = readCompose(await askJson(c, composePrompt(ask, criteria), criteria.model));
    if (!out.text) throw empty();
    return out;
  },

  /** AI soát lần hai: căn cứ, mức chắc chắn, thiếu ý, mâu thuẫn, nguồn lạc chủ đề, nguồn của từng câu. */
  async libReadingCheck(c) {
    await editReading(c);
    const sources = sourcesOf(c.body.sources);
    const sentences = (Array.isArray(c.body.sentences) ? c.body.sentences : [])
      .slice(0, 2000)
      .map((x: unknown) => str(x, 2000).trim());
    if (!sentences.length) throw fail(400, 'text', 'Chưa có bài để soát.');
    if (sentences.join(' ').length > TEXT_MAX * 2) throw fail(413, 'size', 'Bài quá dài để soát.');
    const criteria = await criteriaOf(c.env);
    const genre = criteria.genres.find((g) => g.id === c.body.genre) ?? criteria.genres[0];
    const prompt = reviewPrompt(sources, sentences, genre, str(c.body.focus, 200).trim());
    const review = readReview(await askJson(c, prompt), sentences.length, sources.length);
    if (!review) throw empty();
    return { review };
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

  /** Ảnh của một từ, hoặc ảnh minh họa theo mô tả; trả tệp ảnh, app tải lên kho như ảnh thường. */
  async libReadingImage(c) {
    await editReading(c);
    const description = str(c.body.description, 500).trim();
    if (description) return drawImage(c, illustrationPrompt(description), '1536x1024');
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
