// Lệnh sửa bài Hình ảnh `v:2` ở màn sửa (SPEC §11.8). Hàm thuần: nhận bản đang sửa, trả bản mới. Trong màn sửa,
// ảnh 1 cũng giữ tệp (`joinSet`); khi ghi thì tách ra làm tệp chính của mục (`splitSet`).
import {
  asType,
  AUDIO_MIN_OPTIONS,
  MAX_QUESTIONS,
  OPTION_COUNT,
  type AudioQuestion,
  type QuestionType,
} from './audioKit';
import { clampPinX, clampPinY, readFraming, type Framing } from './imageFraming';
import { youtubeOf, type ImageQuestion, type PinFile } from './imageKit';
import {
  allPins,
  emptySound,
  imageOf,
  MAX_IMAGE_PINS,
  MAX_IMAGES,
  pinLabel,
  quizMissing,
  type ImageSet,
  type Picture,
  type SetKind,
  type SetPin,
} from './imageSet';

/** Đưa tệp chính của mục vào ảnh 1 để màn sửa xử lý mọi ảnh như nhau. */
export function joinSet(data: ImageSet, main: PinFile | null): ImageSet {
  const [first, ...rest] = data.images.length ? data.images : [{ pins: [] } as Picture];
  const head: Picture = { ...first };
  if (main) head.file = main;
  else delete head.file;
  return { ...data, images: [head, ...rest] };
}

/** Phần ghi lên máy chủ: tệp chính (ảnh 1) và phần tương tác không kèm tệp đó. */
export function splitSet(set: ImageSet): { file: PinFile | null; data: ImageSet } {
  const [first, ...rest] = set.images;
  const head: Picture = { ...first };
  delete head.file;
  const data: ImageSet = { ...set, images: [head, ...rest] };
  if (!data.quiz?.length) {
    delete data.quiz;
    delete data.qtype;
  }
  return { file: first.file ?? null, data };
}

const mapImage = (s: ImageSet, i: number, fn: (m: Picture) => Picture): ImageSet => ({
  ...s,
  images: s.images.map((m, n) => (n === i ? fn(m) : m)),
});

export const mapPinIn = (s: ImageSet, id: string, fn: (p: SetPin) => SetPin): ImageSet => ({
  ...s,
  images: s.images.map((m) =>
    m.pins.some((p) => p.id === id)
      ? { ...m, pins: m.pins.map((p) => (p.id === id ? fn(p) : p)) }
      : m,
  ),
});

export const findPin = (s: ImageSet, id: string | null) =>
  id ? (allPins(s).find((p) => p.id === id) ?? null) : null;
export const questionOf = (s: ImageSet, pin: string) => s.quiz?.find((q) => q.pin === pin) ?? null;

export const newPin = (id: string, kind: SetKind, x: number, y: number): SetPin => ({
  id,
  kind,
  x: clampPinX(x),
  y: clampPinY(y),
  name: '',
  ...(kind === 'info' ? { info: { title: '', content: '' } } : {}),
  ...(kind === 'audio' ? { sound: emptySound() } : {}),
  ...(kind === 'map' ? { map: { view: null } } : {}),
});

/** Lý do chưa thêm được icon loại này vào ảnh (null = thêm được). */
export function addBlock(s: ImageSet, image: number, kind: SetKind): string | null {
  const m = s.images[image];
  if (!m?.file) return 'Tải ảnh lên trước.';
  if (kind === 'quiz')
    return allPins(s).filter((p) => p.kind === 'quiz').length >= MAX_QUESTIONS
      ? `Tối đa ${MAX_QUESTIONS} câu cả bài.`
      : null;
  if (kind === 'map' && m.pins.some((p) => p.kind === 'map')) return 'Mỗi ảnh một bản đồ.';
  return m.pins.filter((p) => p.kind !== 'quiz').length >= MAX_IMAGE_PINS
    ? `Tối đa ${MAX_IMAGE_PINS} icon Info, Audio, Map mỗi ảnh.`
    : null;
}

const blankQuestion = (id: string, pin: string): ImageQuestion => ({
  id,
  pin,
  q: '',
  options: Array<string>(OPTION_COUNT).fill(''),
  answer: -1,
});

/** Thêm icon; icon Quiz kèm một câu trống. */
export function addPin(s: ImageSet, image: number, pin: SetPin, questionId?: string): ImageSet {
  const next = mapImage(s, image, (m) => ({ ...m, pins: [...m.pins, pin] }));
  if (pin.kind !== 'quiz') return next;
  const qtype = next.qtype ?? 'one';
  const q = blankQuestion(questionId ?? `q_${pin.id}`.slice(0, 40), pin.id);
  if (qtype === 'many') q.answer = [];
  return { ...next, qtype, quiz: [...(next.quiz ?? []), q] };
}

export function removePin(s: ImageSet, id: string): ImageSet {
  return {
    ...s,
    images: s.images.map((m) => ({ ...m, pins: m.pins.filter((p) => p.id !== id) })),
    ...(s.quiz ? { quiz: s.quiz.filter((q) => q.pin !== id) } : {}),
  };
}

export const movePin = (s: ImageSet, id: string, x: number, y: number) =>
  mapPinIn(s, id, (p) => ({ ...p, x: clampPinX(x), y: clampPinY(y) }));

/** Sửa câu của một icon Quiz; icon cũ chưa có câu thì tạo câu. */
export function setQuestion(s: ImageSet, pin: string, patch: Partial<AudioQuestion>): ImageSet {
  const quiz = s.quiz ?? [];
  const at = quiz.findIndex((q) => q.pin === pin);
  const base = at < 0 ? blankQuestion(`q_${pin}`.slice(0, 40), pin) : quiz[at];
  const next = { ...base, ...patch, pin };
  return {
    ...s,
    qtype: s.qtype ?? 'one',
    quiz: at < 0 ? [...quiz, next] : quiz.map((q, i) => (i === at ? next : q)),
  };
}

const marksOf = (q: AudioQuestion) => [q.answer].flat().filter((a) => a >= 0);

/** Bấm đánh dấu đáp án đúng. */
export function markAnswer(s: ImageSet, pin: string, option: number): ImageSet {
  const q = questionOf(s, pin);
  if (!q) return setQuestion(s, pin, { answer: option });
  if ((s.qtype ?? 'one') === 'one') return setQuestion(s, pin, { answer: option });
  const marks = marksOf(q);
  const answer = marks.includes(option)
    ? marks.filter((a) => a !== option)
    : [...marks, option].sort((a, b) => a - b);
  return setQuestion(s, pin, { answer });
}

export function removeOption(s: ImageSet, pin: string, option: number): ImageSet {
  const q = questionOf(s, pin);
  if (!q || q.options.length <= AUDIO_MIN_OPTIONS) return s;
  const marks = marksOf(q)
    .filter((a) => a !== option)
    .map((a) => (a > option ? a - 1 : a));
  return setQuestion(s, pin, {
    options: q.options.filter((_, i) => i !== option),
    answer: s.qtype === 'many' ? marks : (marks[0] ?? -1),
  });
}

/** Đổi dạng câu cả bài; về "Chọn một" thì câu giữ đáp án đúng đầu tiên. */
export function setQtype(s: ImageSet, qtype: QuestionType): ImageSet {
  return {
    ...s,
    qtype,
    quiz: s.quiz?.map((q) => {
      const marks = marksOf(q);
      return { ...q, answer: marks.length ? asType(marks, qtype) : qtype === 'many' ? [] : -1 };
    }),
  };
}

export const manyMarked = (s: ImageSet) => !!s.quiz?.some((q) => marksOf(q).length > 1);

/**
 * "Gen Quiz": thay mọi câu của một ảnh. Câu mới nhận chỗ của icon cũ theo thứ tự; câu dư xếp hàng dưới ảnh.
 */
export function replaceQuestions(
  s: ImageSet,
  image: number,
  made: AudioQuestion[],
  newId: () => string,
): ImageSet {
  const old = s.images[image].pins.filter((p) => p.kind === 'quiz');
  const gone = new Set(old.map((p) => p.id));
  const rest = allPins(s).filter((p) => p.kind === 'quiz' && !gone.has(p.id)).length;
  const list = made.slice(0, MAX_QUESTIONS - rest);
  const pins = list.map((_, i) => old[i] ?? newPin(newId(), 'quiz', 10 + (i % 8) * 11, 90));
  const next = mapImage(s, image, (m) => ({
    ...m,
    pins: [...m.pins.filter((p) => p.kind !== 'quiz'), ...pins],
  }));
  return {
    ...next,
    qtype: next.qtype ?? 'one',
    quiz: [
      ...(next.quiz ?? []).filter((q) => !gone.has(q.pin)),
      ...list.map((q, i) => ({ ...q, pin: pins[i].id })),
    ],
  };
}

export const addImage = (s: ImageSet): ImageSet =>
  s.images.length >= MAX_IMAGES ? s : { ...s, images: [...s.images, { pins: [] }] };

/** Gỡ ảnh: còn nhiều ảnh thì bỏ cả thẻ; ảnh duy nhất thì chỉ còn ô trống. Icon và câu của ảnh mất theo. */
export function removeImage(s: ImageSet, i: number): ImageSet {
  const gone = new Set(s.images[i]?.pins.map((p) => p.id));
  const images = s.images.length > 1 ? s.images.filter((_, n) => n !== i) : [{ pins: [] }];
  return { ...s, images, ...(s.quiz ? { quiz: s.quiz.filter((q) => !gone.has(q.pin)) } : {}) };
}

/** Đặt tệp ảnh; `keep` = false thì bỏ icon và câu của ảnh này. Khung đã lưu về giữa. */
export function setImageFile(s: ImageSet, i: number, file: PinFile, keep: boolean): ImageSet {
  const gone = new Set(keep ? [] : s.images[i]?.pins.map((p) => p.id));
  const next = mapImage(s, i, (m) => ({ file, pins: keep ? m.pins : [] }));
  return { ...next, ...(next.quiz ? { quiz: next.quiz.filter((q) => !gone.has(q.pin)) } : {}) };
}

export function setImageCrop(s: ImageSet, i: number, f: Framing | null): ImageSet {
  const crop = readFraming(f);
  return mapImage(s, i, (m) => {
    const next = { ...m };
    if (crop) next.crop = crop;
    else delete next.crop;
    return next;
  });
}

export function setPinCrop(s: ImageSet, id: string, f: Framing | null): ImageSet {
  const crop = readFraming(f);
  return mapPinIn(s, id, (p) => {
    const next = { ...p };
    if (crop) next.crop = crop;
    else delete next.crop;
    return next;
  });
}

/** Điều chặn áp dụng đầu tiên: ảnh chưa có tệp, rồi câu hỏi chưa đủ. */
export function firstBlock(s: ImageSet): { image: number; pin?: string; text: string } | null {
  const empty = s.images.findIndex((m) => !m.file);
  if (empty >= 0) return { image: empty, text: `Ảnh ${empty + 1} chưa có tệp ảnh` };
  for (const p of allPins(s)) {
    const media = p.info?.media;
    const badLink = media?.type === 'youtube' && !!media.url.trim() && !youtubeOf(media.url);
    const missing =
      p.kind === 'quiz' ? quizMissing(s, p.id) : badLink ? 'Link YouTube chưa đúng.' : null;
    if (!missing) continue;
    const image = imageOf(s, p.id);
    const where = s.images.length > 1 ? `Ảnh ${image + 1}, ` : '';
    return {
      image,
      pin: p.id,
      text: `${where}${pinLabel(s, p)}: ${missing.replace(/\.$/, '').toLowerCase()}`,
    };
  }
  return null;
}
