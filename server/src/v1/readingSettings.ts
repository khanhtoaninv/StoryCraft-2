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
  TRY_MAX,
  VERSIONS_MAX,
  type ComposeAsk,
  type ComposeLevel,
  type Criteria,
  type SourceText,
} from '../../../src/core/readingCompose';
import { MATERIAL_TOTAL, MATERIALS_MAX, stripReading } from '../../../src/core/readingKit';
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

const versionsOf = async (env: V1Env) =>
  (await readSetting<{ versions: Version[] }>(env, KEY))?.value.versions ?? [];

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
  };
}

function checked(v: unknown): Criteria {
  const r = checkCriteria(v);
  if (!r.ok) throw fail(422, 'criteria', r.error);
  return r.value;
}

async function state(c: Ctx) {
  const versions = await versionsOf(c.env);
  return {
    criteria: versions[0]?.criteria ?? DEFAULT_CRITERIA,
    isDefault: !versions[0]?.criteria,
    versions,
    serverModel: textModel(c),
  };
}

export const CRITERIA_H: Record<string, Handler> = {
  /** Giáo viên: tên thể loại đang hiện và bảng độ dài theo cấp. */
  async readingCriteria(c) {
    const now = await criteriaOf(c.env);
    return {
      genres: now.genres.filter((g) => !g.hidden).map(({ id, name }) => ({ id, name })),
      levels: now.levels,
    };
  },

  sysReadingGet: (c) => state(c),

  /** Lưu bản mới; `criteria: null` là "Về mặc định". */
  async sysReadingPut(c) {
    const next = c.body.criteria === null ? null : checked(c.body.criteria);
    const old = await versionsOf(c.env);
    const version: Version = {
      id: `rc_${randomHex(6)}`,
      at: Date.now(),
      by: c.user!.name,
      criteria: next,
    };
    await writeSetting(c, KEY, { versions: [version, ...old].slice(0, VERSIONS_MAX) });
    await sysLog(c, next ? 'settings.reading.save' : 'settings.reading.default', {
      kind: 'setting',
      id: 'Soạn bài đọc',
    });
    return state(c);
  },

  /** "Thử": soạn và soát tư liệu mẫu bằng bản gửi lên (`null`: bản đang dùng). Không lưu vào bài nào. */
  async sysReadingTry(c) {
    const criteria = c.body.criteria ? checked(c.body.criteria) : await criteriaOf(c.env);
    const text = str(c.body.text, TRY_MAX + 1).trim();
    if (text.length > TRY_MAX) throw fail(413, 'size', `Tư liệu thử tối đa ${TRY_MAX} ký tự.`);
    const ask = composeAsk({ ...c.body, sources: [{ name: 'Mẫu', text }] }, criteria);
    const out = readCompose(await askJson(c, composePrompt(ask, criteria), criteria.model));
    if (!out.text) throw fail(502, 'service', 'Dịch vụ không trả về nội dung dùng được. Thử lại.');
    const rule = criteria.levels[COMPOSE_LEVELS.indexOf(ask.level)];
    const sentences = checkByCode(out.text, ask.sources, rule).sentences.map((s) => s.text);
    const genre = criteria.genres.find((g) => g.id === ask.genre)!;
    const review = readReview(
      await askJson(c, reviewPrompt(ask.sources, sentences, genre, ask.focus)),
      sentences.length,
      1,
    );
    return { ...out, review };
  },
};
