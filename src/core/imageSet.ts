// Hình ảnh nhiều ảnh (SPEC §11.7 "Ảnh tương tác", §11.8), phần tương tác `v:2`: tối đa 5 ảnh, mỗi ảnh một khung đã
// lưu và các icon Info, Audio, Quiz, Map; mỗi icon Quiz một câu. Ảnh 1 là tệp chính của mục nên không ghi tệp ở đây.
// Bài cũ (`v:1`) đọc được và đổi sang `v:2` khi biết tỉ lệ ảnh. Hàm thuần, dùng chung cho app và máy chủ.
import {
  asType,
  checkQuiz,
  checkScript,
  MAX_INTERACTIVE_BYTES,
  MAX_QUESTIONS,
  AUDIO_MIN_OPTIONS,
  questionError,
  quizType,
  type Checked,
  type QuestionType,
} from './audioKit';
import { isCountry } from './countries';
import {
  clampPinX,
  clampPinY,
  FRAME_RATIO,
  PIN_Y,
  readFraming,
  type Framing,
} from './imageFraming';
import {
  checkImage,
  checkInfo,
  CONTENT_MAX,
  imageFiles,
  NAME_MAX,
  readFile,
  readImage,
  speechText,
  youtubeOf,
  type ImageInteractive,
  type ImageQuestion,
  type PinFile,
  type PinInfo,
  type PinMap,
} from './imageKit';
import { checkBox, checkPoint } from './mapKit';
import { plainText } from './rich';
import type { ScriptLine } from './types';

export const SET_KINDS = ['info', 'audio', 'quiz', 'map'] as const;
export type SetKind = (typeof SET_KINDS)[number];
export const KIND_LABEL: Record<SetKind, string> = {
  info: 'Info',
  audio: 'Audio',
  quiz: 'Quiz',
  map: 'Map',
};
/** Hình trong icon. */
export const KIND_MARK: Record<SetKind, string> = { info: 'i', audio: '♪', quiz: '?', map: '⌖' };
export const MAX_IMAGES = 5;
/** Icon Info, Audio, Map mỗi ảnh (icon Quiz chỉ theo trần số câu cả bài). */
export const MAX_IMAGE_PINS = 30;
export const MAX_SOUND_LINES = 500;

/** Âm của icon Audio. */
export interface PinSound {
  /** Tải tệp âm lên, hoặc tạo từ chữ. Chưa chọn thì chưa ghi. */
  mode?: 'upload' | 'gen';
  file?: PinFile;
  voice: string;
  /** Chữ gõ để tạo âm (`gen`). */
  text: string;
  /** Chữ đã đọc thành tệp âm hiện có: khác `text` thì âm không còn khớp. */
  spoken?: string;
  /** Dòng có mốc giờ. */
  lines: ScriptLine[];
}

export interface SetPin {
  id: string;
  kind: SetKind;
  /** Vị trí theo % của khung khi dạy. */
  x: number;
  y: number;
  name: string;
  info?: PinInfo;
  /** Khung đã lưu của ảnh trong thẻ Info. */
  crop?: Framing;
  sound?: PinSound;
  map?: PinMap;
}

export interface Picture {
  /** Tệp ảnh; ảnh 1 khi ghi thì bỏ (là tệp chính của mục). */
  file?: PinFile;
  crop?: Framing;
  pins: SetPin[];
}

export interface ImageSet {
  v: 2;
  images: Picture[];
  /** Dạng câu chung cả bài (có câu thì luôn ghi). */
  qtype?: QuestionType;
  quiz?: ImageQuestion[];
}

export type StoredImage = ImageInteractive | ImageSet;
export const isSet = (v: StoredImage): v is ImageSet => v.v === 2;

export const emptySet = (): ImageSet => ({ v: 2, images: [{ pins: [] }] });
export const emptySound = (): PinSound => ({ voice: '', text: '', lines: [] });

export const allPins = (s: Pick<ImageSet, 'images'>) => s.images.flatMap((m) => m.pins);

/** Âm của icon Audio so với chữ gõ. */
export const soundStale = (s: PinSound) =>
  s.mode === 'gen' && !!s.file && s.text.trim() !== (s.spoken ?? '').trim();

/** Chữ của mọi icon Info (nguồn để Gen Quiz). */
export const setTexts = (s: Pick<ImageSet, 'images'>): string[] =>
  allPins(s).flatMap((p) => {
    const t = p.kind === 'info' && p.info ? speechText(p.info) : '';
    return t ? [t] : [];
  });

// ---------- Kiểm dữ liệu ----------

const ID = /^[\w-]{1,40}$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const isImage = (m: string) => ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(m);

function checkSound(v: unknown, at: string): Checked<PinSound> {
  const x = isObj(v) ? v : {};
  const out: PinSound = {
    voice: text(x.voice, 20),
    text: typeof x.text === 'string' ? x.text.slice(0, CONTENT_MAX) : '',
    lines: [],
  };
  if (x.mode === 'upload' || x.mode === 'gen') out.mode = x.mode;
  if (x.file !== null && x.file !== undefined) {
    const file = readFile(x.file, (t) => t.startsWith('audio/'));
    if (!file) return bad(`${at}: tệp âm không hợp lệ.`);
    out.file = file;
  }
  if (typeof x.spoken === 'string') out.spoken = x.spoken.slice(0, CONTENT_MAX);
  if (Array.isArray(x.lines) && x.lines.length) {
    if (x.lines.length > MAX_SOUND_LINES) return bad(`${at}: script quá ${MAX_SOUND_LINES} dòng.`);
    const script = checkScript({ lines: x.lines });
    if (!script.ok) return bad(`${at}: ${script.error}`);
    out.lines = script.value?.lines ?? [];
  }
  return { ok: true, value: out };
}

function checkPin(v: unknown, at: string, seen: Set<string>, draft?: boolean): Checked<SetPin> {
  if (!isObj(v) || typeof v.id !== 'string' || !ID.test(v.id) || seen.has(v.id))
    return bad(`${at}: mã icon không hợp lệ.`);
  seen.add(v.id);
  const kind = SET_KINDS.find((k) => k === v.kind);
  if (!kind) return bad(`${at}: loại icon không có.`);
  if (typeof v.x !== 'number' || typeof v.y !== 'number') return bad(`${at}: thiếu vị trí.`);
  const pin: SetPin = {
    id: v.id,
    kind,
    x: clampPinX(v.x),
    y: clampPinY(v.y),
    name: kind === 'quiz' ? '' : text(v.name, NAME_MAX),
  };
  if (kind === 'info') {
    // Âm đọc, ảnh / video, Title, Content: cùng phép kiểm của icon Thông tin.
    // Bản đang sửa: link YouTube đang gõ dở thì chưa ghi media (màn sửa chặn áp dụng).
    const raw = v.info as { media?: { type?: unknown; url?: unknown } } | undefined;
    const typing = draft && raw?.media?.type === 'youtube' && !youtubeOf(String(raw.media.url));
    const info = checkInfo(typing ? { ...raw, media: null } : v.info, at, true);
    if (!info.ok) return info;
    pin.info = info.value;
    const crop = readFraming(v.crop);
    if (crop && pin.info.media?.type === 'image') pin.crop = crop;
  }
  if (kind === 'audio') {
    const sound = checkSound(v.sound, at);
    if (!sound.ok) return sound;
    pin.sound = sound.value;
  }
  if (kind === 'map') {
    const m = isObj(v.map) ? v.map : {};
    const map: PinMap = { view: null };
    if (m.view !== null && m.view !== undefined) {
      map.view = checkBox(m.view);
      if (!map.view) return bad(`${at}: khung nhìn bản đồ không đúng.`);
    }
    if (m.marker !== null && m.marker !== undefined) {
      const marker = checkPoint(m.marker);
      if (!marker) return bad(`${at}: tọa độ ghim không đúng.`);
      map.marker = marker;
    }
    if (m.country !== null && m.country !== undefined) {
      if (!isCountry(m.country)) return bad(`${at}: quốc gia không có trong danh sách.`);
      map.country = m.country;
    }
    pin.map = map;
  }
  return { ok: true, value: pin };
}

/** Kiểm toàn bộ `v:2`; bỏ khóa lạ. `draft`: bản đang sửa nhận ảnh trống và câu chưa đủ. */
export function checkSet(v: unknown, opts: { draft?: boolean } = {}): Checked<ImageSet> {
  if (!isObj(v) || v.v !== 2 || !Array.isArray(v.images) || !v.images.length)
    return bad('Dữ liệu tương tác không đúng dạng.');
  if (v.images.length > MAX_IMAGES) return bad(`Tối đa ${MAX_IMAGES} ảnh.`);
  const seen = new Set<string>();
  const images: Picture[] = [];
  for (const [n, m] of v.images.entries()) {
    const name = `Ảnh ${n + 1}`;
    if (!isObj(m) || !Array.isArray(m.pins)) return bad(`${name}: không đúng dạng.`);
    const picture: Picture = { pins: [] };
    if (n && m.file !== null && m.file !== undefined) {
      const file = readFile(m.file, isImage);
      if (!file) return bad(`${name}: ảnh không hợp lệ (PNG, JPG, GIF, WebP).`);
      picture.file = file;
    }
    if (n && !picture.file && !opts.draft) return bad(`${name} chưa có tệp ảnh.`);
    const crop = readFraming(m.crop);
    if (crop) picture.crop = crop;
    for (const [i, p] of m.pins.entries()) {
      const pin = checkPin(p, `${name}, icon ${i + 1}`, seen, opts.draft);
      if (!pin.ok) return pin;
      picture.pins.push(pin.value);
    }
    if (picture.pins.filter((p) => p.kind !== 'quiz').length > MAX_IMAGE_PINS)
      return bad(`${name}: tối đa ${MAX_IMAGE_PINS} icon Info, Audio, Map.`);
    images.push(picture);
  }
  const out: ImageSet = { v: 2, images };
  const homes = new Set(
    allPins(out)
      .filter((p) => p.kind === 'quiz')
      .map((p) => p.id),
  );
  if (homes.size > MAX_QUESTIONS) return bad(`Quiz quá ${MAX_QUESTIONS} câu.`);
  const quiz = checkQuiz(v.quiz, { draft: opts.draft, min: AUDIO_MIN_OPTIONS });
  if (!quiz.ok) return quiz;
  const source = (v.quiz ?? []) as Record<string, unknown>[];
  const used = new Set<string>();
  const list: ImageQuestion[] = [];
  for (const [i, q] of quiz.value.entries()) {
    const pin = source[i]?.pin;
    if (typeof pin !== 'string' || !homes.has(pin) || used.has(pin))
      return bad(`Câu ${i + 1}: không thuộc icon Quiz nào.`);
    used.add(pin);
    list.push({ ...q, pin });
  }
  if (!opts.draft && used.size < homes.size) return bad('Còn icon Quiz chưa có câu hỏi.');
  if (list.length) {
    const qtype = v.qtype === 'one' || v.qtype === 'many' ? v.qtype : quizType(list);
    if (qtype === 'one' && list.some((q) => [q.answer].flat().length > 1))
      return bad('Quiz "Chọn một" không nhận câu có nhiều đáp án đúng.');
    out.qtype = qtype;
    // Bản đang sửa giữ nguyên "chưa chọn đáp án" (-1 hoặc rỗng).
    out.quiz = opts.draft ? list : list.map((q) => ({ ...q, answer: asType(q.answer, qtype) }));
  }
  if (new TextEncoder().encode(JSON.stringify(out)).length > MAX_INTERACTIVE_BYTES)
    return bad('Nội dung icon và quiz quá dài.');
  return { ok: true, value: out };
}

/** Kiểm phần tương tác của mục Hình ảnh ở cả hai dạng. */
export function checkStored(v: unknown, opts: { draft?: boolean } = {}): Checked<StoredImage> {
  return isObj(v) && v.v === 2 ? checkSet(v, opts) : checkImage(v);
}

/** Đọc cột `interactive` (rỗng hoặc hỏng thì coi như chưa có icon). */
export function readStored(raw: string | null | undefined): StoredImage {
  if (!raw) return readImage(raw);
  try {
    const v = JSON.parse(raw) as unknown;
    if (isObj(v) && v.v === 2) {
      const set = checkSet(v, { draft: true });
      return set.ok ? set.value : emptySet();
    }
  } catch {
    return readImage(null);
  }
  return readImage(raw);
}

/** Mọi tệp trong phần tương tác (ảnh 2 trở đi, tệp của icon), để ghi vào kho của mục. */
export function storedFiles(
  data: StoredImage,
): (PinFile & { kind: 'image' | 'video' | 'audio' })[] {
  if (!isSet(data)) return imageFiles(data);
  return data.images.flatMap((m) => [
    ...(m.file ? [{ ...m.file, kind: 'image' as const }] : []),
    ...m.pins.flatMap((p) => {
      const out: (PinFile & { kind: 'image' | 'video' | 'audio' })[] = [];
      const media = p.info?.media;
      if (media && media.type !== 'youtube') out.push({ ...media.file, kind: media.type });
      if (p.info?.audio) out.push({ ...p.info.audio.file, kind: 'audio' });
      if (p.sound?.file) out.push({ ...p.sound.file, kind: 'audio' });
      return out;
    }),
  ]);
}

// ---------- Đổi bài cũ ----------

/** Chọn tâm khung (% chiều cao ảnh) chứa nhiều icon nhất; ảnh thấp hơn khung thì luôn ở giữa. */
function bestCenter(ys: number[], ratio: number): number {
  if (ratio >= FRAME_RATIO || !ys.length) return 50;
  // Nửa chiều cao khung và nửa vùng đặt icon, theo % chiều cao ảnh.
  const half = (50 * ratio) / FRAME_RATIO;
  const reach = (half * (PIN_Y[1] - PIN_Y[0])) / 100;
  const fit = (c: number) => Math.min(100 - half, Math.max(half, c));
  const inside = (c: number) => ys.filter((y) => Math.abs(y - c) <= reach + 0.001);
  let best = fit(50);
  for (const y of ys) {
    const group = inside(fit(y + reach));
    if (group.length <= inside(best).length) continue;
    best = fit((Math.min(...group) + Math.max(...group)) / 2);
  }
  return Math.round(best * 100) / 100;
}

/**
 * Bài `v:1` sang `v:2`: icon Quiz nhiều câu tách thành các icon cạnh nhau; vị trí đổi từ "theo ảnh" sang "theo
 * khung" với tâm khung tự chọn, icon còn nằm ngoài thì kéo vào mép.
 */
export function upgradeImage(old: ImageInteractive, ratio: number): ImageSet {
  const r = ratio > 0 ? ratio : 4 / 3;
  const taken = new Set(old.pins.map((p) => p.id));
  const fresh = (base: string) => {
    for (let n = 2; ; n++) {
      const id = `${base.slice(0, 36)}_${n}`;
      if (!taken.has(id)) {
        taken.add(id);
        return id;
      }
    }
  };
  const cy = bestCenter(
    old.pins.map((p) => p.y),
    r,
  );
  const quiz: ImageQuestion[] = [];
  const pins: SetPin[] = [];
  for (const p of old.pins) {
    const y = clampPinY(50 + ((p.y - cy) * FRAME_RATIO) / r);
    const base: SetPin = { ...p, x: clampPinX(p.x), y, name: p.kind === 'quiz' ? '' : p.name };
    if (p.kind !== 'quiz') {
      pins.push(base);
      continue;
    }
    const list = (old.quiz ?? []).filter((q) => q.pin === p.id);
    // Xếp sang phải; hết chỗ thì sang trái.
    const step = base.x + 4 * (list.length - 1) > 97 ? -4 : 4;
    pins.push(base);
    if (list[0]) quiz.push(list[0]);
    list.slice(1).forEach((q, i) => {
      const id = fresh(p.id);
      pins.push({ ...base, id, x: clampPinX(base.x + step * (i + 1)) });
      quiz.push({ ...q, pin: id });
    });
  }
  const picture: Picture = { pins };
  if (cy !== 50) picture.crop = { z: 1, x: 50, y: cy };
  const out: ImageSet = { v: 2, images: [picture] };
  if (quiz.length) {
    out.qtype = old.qtype ?? quizType(quiz);
    out.quiz = quiz;
  }
  return out;
}

/** Bản `v:2` của dữ liệu đang lưu. */
export const openSet = (data: StoredImage, ratio: number): ImageSet =>
  isSet(data) ? data : upgradeImage(data, ratio);

// ---------- Mục chưa đủ ----------

export const pinsOfKind = (m: Picture, kind: SetKind) => m.pins.filter((p) => p.kind === kind);
/** Số của icon trong các icon cùng loại của ảnh chứa nó (từ 1). */
export function pinNo(s: Pick<ImageSet, 'images'>, id: string): number {
  for (const m of s.images) {
    const p = m.pins.find((x) => x.id === id);
    if (p) return pinsOfKind(m, p.kind).indexOf(p) + 1;
  }
  return 0;
}
export const imageOf = (s: Pick<ImageSet, 'images'>, id: string) =>
  s.images.findIndex((m) => m.pins.some((p) => p.id === id));
export function pinLabel(s: Pick<ImageSet, 'images'>, p: Pick<SetPin, 'id' | 'kind'>): string {
  if (p.kind === 'map') return 'Map';
  return p.kind === 'quiz' ? `Q${pinNo(s, p.id)}` : `${KIND_LABEL[p.kind]} ${pinNo(s, p.id)}`;
}

/** Câu của icon Quiz còn thiếu gì (null = đủ). */
export function quizMissing(s: Pick<ImageSet, 'quiz'>, pin: string): string | null {
  const q = s.quiz?.find((x) => x.pin === pin);
  return q ? questionError(q, AUDIO_MIN_OPTIONS) : 'Thiếu câu hỏi.';
}

/** Nhắc nhẹ (không chặn áp dụng). */
export function pinSoft(p: SetPin): string {
  if (p.kind === 'audio' && !p.sound?.file) return 'Chưa có âm';
  if (p.info && !p.info.title && !plainText(p.info.content) && !p.info.media)
    return 'Chưa có nội dung';
  return '';
}
