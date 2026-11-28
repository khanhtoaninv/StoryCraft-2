// Tiêu chí soạn bài đọc (SPEC §11.7, §15): Admin sửa ở Cài đặt › Soạn bài đọc, giữ 20 bản gần nhất, thử trước khi
// lưu. Lưu một dòng ở `system_settings`; bản `null` nghĩa là dùng mặc định.
import {
  checkByCode,
  checkCriteria,
  COMPOSE_LEVELS,
  composePrompt,
  DEFAULT_CRITERIA,
  FOCUS_MAX,
  readCompose,
  readReview,
  reviewPrompt,
  SECTION_NAME,
  SECTIONS,
  TRY_MAX,
  VERSIONS_MAX,
  withDefault,
  type ComposeAsk,
  type ComposeLevel,
  type Criteria,
  type Section,
  type SourceText,
} from '../../../src/core/readingCompose';
import { readQuiz, readingQuizPrompt } from '../../../src/core/readingAi';
import { gradePrompt, readGrade, targetList } from '../../../src/core/readingGrade';
import {
  keyOf,
  MATERIAL_TOTAL,
  MATERIALS_MAX,
  sentencesOf,
  stripReading,
  textToBlocks,
} from '../../../src/core/readingKit';
import { randomHex } from '../secret';
import { askJson, textModel } from './aiService';
import type { Ctx, Handler, V1Env } from './api';
import { fail, str } from './http';
import { readSetting, writeSetting } from './settings';
import { sysLog } from './sysAdmin';

const KEY = 'reading.criteria';

interface Version {
  id: string;
  at: number;
  by: string;
  criteria: Criteria | null;
}

/** Bản lưu từ trước chưa có mục mới thì mục đó lấy mặc định. */
function filled(c: Criteria | null): Criteria | null {
  if (!c) return null;
  const r = checkCriteria(c);
  return r.ok ? r.value : DEFAULT_CRITERIA;
}

const versionsOf = async (env: V1Env) =>
  ((await readSetting<{ versions: Version[] }>(env, KEY))?.value.versions ?? []).map((v) => ({
    ...v,
    criteria: filled(v.criteria),
  }));

/** Bản đang dùng. */
export const criteriaOf = async (env: V1Env): Promise<Criteria> =>
  (await versionsOf(env))[0]?.criteria ?? DEFAULT_CRITERIA;

/** Tư liệu gửi lên: 1–5 nguồn có chữ, trong giới hạn tổng. */
export function sourcesOf(v: unknown): SourceText[] {
  const list = (Array.isArray(v) ? v : []).map((x: unknown) => {
    const o = (x ?? {}) as Record<string, unknown>;
    return {
      name: str(o.name, 200),
      text: stripReading(str(o.text, MATERIAL_TOTAL + 1)).trim(),
    };
  });
  if (!list.length || list.some((s) => !s.text))
    throw fail(400, 'text', 'Chưa có tư liệu để soạn.');
  if (list.length > MATERIALS_MAX) throw fail(400, 'sources', `Tối đa ${MATERIALS_MAX} nguồn.`);
  if (list.reduce((n, s) => n + s.text.length, 0) > MATERIAL_TOTAL)
    throw fail(413, 'size', `Tư liệu quá ${MATERIAL_TOTAL} ký tự.`);
  return list;
}

export function composeAsk(body: Record<string, unknown>, c: Criteria): ComposeAsk {
  const level = str(body.level, 10) as ComposeLevel;
  if (!COMPOSE_LEVELS.includes(level)) throw fail(400, 'level', 'Cấp không hợp lệ.');
  const genre = str(body.genre, 40);
  if (!c.genres.some((g) => g.id === genre && !g.hidden))
    throw fail(400, 'genre', 'Thể loại này không còn dùng. Chọn thể loại khác.');
  return {
    sources: sourcesOf(body.sources),
    level,
    genre,
    focus: str(body.focus, FOCUS_MAX)
      .replace(/[\r\n]+/g, ' ')
      .trim(),
    targets: targetList(body.targets),
  };
}

function checked(v: unknown): Criteria {
  const r = checkCriteria(v);
  if (!r.ok) throw fail(422, 'criteria', r.error);
  return r.value;
}

async function state(c: Ctx) {
  const versions = await versionsOf(c.env);
  const criteria = versions[0]?.criteria ?? DEFAULT_CRITERIA;
  return {
    criteria,
    isDefault: JSON.stringify(criteria) === JSON.stringify(checked(DEFAULT_CRITERIA)),
    versions,
    serverModel: textModel(c),
  };
}

export const CRITERIA_H: Record<string, Handler> = {
  /** Giáo viên, người duyệt: thể loại đang hiện, độ dài theo cấp, tiêu chí chấm (chỉ xem). */
  async readingCriteria(c) {
    const now = await criteriaOf(c.env);
    return {
      genres: now.genres
        .filter((g) => !g.hidden)
        .map(({ id, name, elements }) => ({ id, name, elements })),
      levels: now.levels,
      score: now.score,
    };
  },

  sysReadingGet: (c) => state(c),

  /**
   * Lưu bản mới. `section`: "Tiêu chí mặc định" của một mục (đưa riêng mục đó về mặc định, giữ các mục khác);
   * `criteria: null`: mọi mục về mặc định.
   */
  async sysReadingPut(c) {
    const section = str(c.body.section, 20) as Section | '';
    if (section && !SECTIONS.includes(section)) throw fail(400, 'section', 'Mục không có.');
    const next = section
      ? checked(withDefault(await criteriaOf(c.env), section))
      : c.body.criteria === null
        ? null
        : checked(c.body.criteria);
    const old = await versionsOf(c.env);
    const version: Version = {
      id: `rc_${randomHex(6)}`,
      at: Date.now(),
      by: c.user!.name,
      criteria: next,
    };
    await writeSetting(c, KEY, { versions: [version, ...old].slice(0, VERSIONS_MAX) });
    await sysLog(c, next && !section ? 'settings.reading.save' : 'settings.reading.default', {
      kind: 'setting',
      id: section ? `Dạng bài: ${SECTION_NAME[section]}` : 'Dạng bài: Reading',
    });
    return state(c);
  },

  /**
   * "Thử" bằng bản gửi lên (`null`: bản đang dùng), không lưu vào bài nào. `what`: `compose` soạn và soát tư liệu
   * mẫu; `grade` chấm bài mẫu; `quiz` tạo câu hỏi cho bài mẫu.
   */
  async sysReadingTry(c) {
    const criteria = c.body.criteria ? checked(c.body.criteria) : await criteriaOf(c.env);
    const what = str(c.body.what, 10) || 'compose';
    if (!['compose', 'grade', 'quiz'].includes(what)) throw fail(400, 'what', 'Cách thử không có.');
    const text = str(c.body.text, TRY_MAX + 1).trim();
    if (text.length > TRY_MAX) throw fail(413, 'size', `Bài mẫu tối đa ${TRY_MAX} ký tự.`);
    const empty = () => fail(502, 'service', 'Dịch vụ không trả về nội dung dùng được. Thử lại.');
    const ask = composeAsk({ ...c.body, sources: [{ name: 'Mẫu', text }] }, criteria);
    const genre = criteria.genres.find((g) => g.id === ask.genre)!;
    if (what === 'grade') {
      const material = str(c.body.material, TRY_MAX).trim();
      const gradeAsk = {
        blocks: textToBlocks(text),
        level: ask.level,
        genre: ask.genre,
        targets: ask.targets ?? [],
        sources: material ? [{ name: 'Tư liệu mẫu', text: material }] : [],
        warnings: [],
      };
      const grade = readGrade(
        await askJson(c, gradePrompt(gradeAsk, criteria)),
        gradeAsk,
        criteria,
        { at: Date.now(), by: c.user!.name },
      );
      if (!grade) throw empty();
      return { grade };
    }
    if (what === 'quiz') {
      const sentences = sentencesOf(textToBlocks(text)).map((s) => s.text);
      const count = [3, 5, 8].includes(Number(c.body.count)) ? Number(c.body.count) : 5;
      const asked = str(c.body.difficulty, 10);
      const prompt = readingQuizPrompt(sentences, {
        count,
        level: asked === 'easy' || asked === 'hard' ? asked : 'medium',
        type: 'one',
        avoid: [],
        rules: criteria.question,
        cefr: ask.level,
        genre,
      });
      const questions = readQuiz(await askJson(c, prompt), {
        keys: sentences.map(keyOf),
        count,
        type: 'one',
        newId: () => `q_${randomHex(6)}`,
      });
      if (!questions.length) throw empty();
      return { questions };
    }
    const out = readCompose(await askJson(c, composePrompt(ask, criteria), criteria.model));
    if (!out.text) throw empty();
    const rule = criteria.levels[COMPOSE_LEVELS.indexOf(ask.level)];
    const sentences = checkByCode(out.text, ask.sources, rule).sentences.map((s) => s.text);
    const review = readReview(
      await askJson(c, reviewPrompt(ask.sources, sentences, genre, ask.focus)),
      sentences.length,
      1,
    );
    return { ...out, review };
  },
};
