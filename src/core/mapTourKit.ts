// Map tour (SPEC §11.7 "Map tour"): dạng dữ liệu phần tương tác của một mục Map tour (điểm tham quan, góc nhìn,
// nội dung thẻ, quiz), kiểm dữ liệu, quy đổi góc nhìn và lời nhắc gợi ý câu hỏi. Hàm thuần, dùng chung cho app và
// máy chủ.
import {
  asType,
  checkQuiz,
  MAX_INTERACTIVE_BYTES,
  MAX_QUESTIONS,
  quizType,
  type AudioQuestion,
  type Checked,
  type QuestionType,
  type SuggestLevel,
} from './audioKit';
import { checkInfo, imageQuizPrompt, speechText, type PinFile, type PinInfo } from './imageKit';
import { checkPoint, type MapPoint } from './mapKit';

export const MAX_STOPS = 30;
export const STOP_NAME_MAX = 60;
/** Nghiêng tối đa (độ). */
export const MAX_PITCH = 75;
/** Độ nghiêng khi bật lại 3D mà chưa có góc nào đã lưu. */
export const TILT = 60;
/** Bề rộng của khung chuẩn 16:10 mà mức phóng được lưu theo. */
export const REF_W = 1000;
export const TOUR_TEMP_NAME = 'Map tour mới';

/** Góc nhìn: tâm, mức phóng theo khung chuẩn, hướng, độ nghiêng. */
export interface TourView extends MapPoint {
  zoom: number;
  bearing: number;
  pitch: number;
}
export interface TourStop {
  id: string;
  name: string;
  /** Vị trí điểm trên bản đồ, tách khỏi tâm góc nhìn. */
  pin: MapPoint;
  view: TourView;
  /** Nội dung thẻ, cùng dạng với icon Thông tin của ảnh. */
  info?: PinInfo;
}
export interface TourQuestion extends AudioQuestion {
  /** Điểm chứa câu. */
  stop: string;
}
export interface MapTour {
  v: 1;
  /** Dạng câu chung cả bài (có câu thì luôn ghi). */
  qtype?: QuestionType;
  /** Góc Toàn cảnh; chưa đặt thì dùng góc điểm 1. */
  overview?: TourView | null;
  stops: TourStop[];
  quiz?: TourQuestion[];
}

export const emptyTour = (): MapTour => ({ v: 1, stops: [] });
export const emptyCard = (): PinInfo => ({ title: '', content: '' });

/** Góc mở bản đồ khi bài chưa có điểm: cả Việt Nam. */
export const VIETNAM: TourView = { lat: 16.2, lng: 107.5, zoom: 5.4, bearing: 0, pitch: 0 };

/**
 * Phần bù mức phóng khi vùng bản đồ thấy được có cỡ `w` × `h` (điểm ảnh) thay vì khung chuẩn 16:10 rộng 1000.
 * Lấy chiều chật hơn để vẫn thấy đủ vùng đã chọn.
 */
export const fitZoom = (w: number, h: number) =>
  Math.log2(Math.max(100, Math.min(w, h * 1.6)) / REF_W);

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
const wrap = (v: number, half: number) =>
  ((((v + half) % (2 * half)) + 2 * half) % (2 * half)) - half;

/** Góc đang thấy trên bản đồ → góc lưu (quy về khung chuẩn). */
export function saveView(
  now: { lat: number; lng: number; zoom: number; bearing: number; pitch: number },
  w: number,
  h: number,
): TourView {
  return {
    lat: round(Math.min(85, Math.max(-85, now.lat)), 6),
    lng: round(wrap(now.lng, 180), 6),
    zoom: round(now.zoom - fitZoom(w, h), 2),
    bearing: Math.round(wrap(now.bearing, 180)),
    pitch: Math.round(Math.min(MAX_PITCH, Math.max(0, now.pitch))),
  };
}

/** Chiều rộng thẻ nội dung theo bề rộng khung (đơn vị logic 1920): khoảng một phần ba. */
export const cardShare = (frameWidth: number) => Math.round(frameWidth * 0.32);

/** Chữ được đọc thành âm của một điểm (Tiêu đề rồi Nội dung). */
export const stopText = (s: Pick<TourStop, 'info'>) => (s.info ? speechText(s.info) : '');

/** Câu của một điểm, đúng thứ tự. */
export const stopQuiz = <Q extends { stop: string }>(quiz: Q[] | undefined, stop: string): Q[] =>
  (quiz ?? []).filter((q) => q.stop === stop);

// ---------- Kiểm dữ liệu ----------

const ID = /^[\w-]{1,40}$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const finite = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

export function checkView(v: unknown): TourView | null {
  const x = isObj(v) ? v : {};
  const lat = finite(x.lat, -85, 85);
  const lng = finite(x.lng, -180, 180);
  const zoom = finite(x.zoom, -5, 30);
  const bearing = finite(x.bearing, -360, 360);
  const pitch = finite(x.pitch, 0, 90);
  if (lat === null || lng === null || zoom === null || bearing === null || pitch === null)
    return null;
  return {
    lat: round(lat, 6),
    lng: round(lng, 6),
    zoom: round(zoom, 2),
    bearing: Math.round(bearing),
    pitch: Math.round(Math.min(MAX_PITCH, pitch)),
  };
}

/** Kiểm toàn bộ phần tương tác trước khi ghi; bỏ khóa lạ. */
export function checkTour(v: unknown): Checked<MapTour> {
  if (!isObj(v) || v.v !== 1 || !Array.isArray(v.stops))
    return bad('Dữ liệu tương tác không đúng dạng.');
  if (v.stops.length > MAX_STOPS) return bad(`Tối đa ${MAX_STOPS} điểm tham quan.`);
  const seen = new Set<string>();
  const stops: TourStop[] = [];
  for (const [i, s] of v.stops.entries()) {
    const at = `Điểm ${i + 1}`;
    if (!isObj(s) || typeof s.id !== 'string' || !ID.test(s.id) || seen.has(s.id))
      return bad(`${at}: mã điểm không hợp lệ.`);
    seen.add(s.id);
    const pin = checkPoint(s.pin);
    if (!pin) return bad(`${at}: vị trí ghim không đúng.`);
    const view = checkView(s.view);
    if (!view) return bad(`${at}: góc nhìn không đúng.`);
    const name = typeof s.name === 'string' ? s.name.trim().slice(0, STOP_NAME_MAX) : '';
    const stop: TourStop = { id: s.id, name: name || at, pin, view };
    if (s.info !== null && s.info !== undefined) {
      const info = checkInfo(s.info, at);
      if (!info.ok) return bad(info.error.replace('Content', 'Nội dung'));
      const x = info.value;
      if (x.title || x.content || x.media || x.audio) stop.info = x;
    }
    stops.push(stop);
  }
  const out: MapTour = { v: 1, stops };
  if (v.overview !== null && v.overview !== undefined) {
    const overview = checkView(v.overview);
    if (!overview) return bad('Góc Toàn cảnh không đúng.');
    out.overview = overview;
  }
  const qtype = v.qtype === 'one' || v.qtype === 'many' ? v.qtype : undefined;
  if (qtype) out.qtype = qtype;
  if (Array.isArray(v.quiz) && v.quiz.length > MAX_QUESTIONS)
    return bad(`Tối đa ${MAX_QUESTIONS} câu cả bài.`);
  const quiz = checkQuiz(v.quiz);
  if (!quiz.ok) return quiz;
  if (quiz.value.length) {
    const source = v.quiz as Record<string, unknown>[];
    const list: TourQuestion[] = [];
    for (const [i, q] of quiz.value.entries()) {
      const stop = source[i]?.stop;
      if (typeof stop !== 'string' || !seen.has(stop))
        return bad(`Câu ${i + 1}: không thuộc điểm nào.`);
      list.push({ ...q, stop });
    }
    const type = qtype ?? quizType(list);
    if (type === 'one' && list.some((q) => [q.answer].flat().length > 1))
      return bad('Quiz "Chọn một" không nhận câu có nhiều đáp án đúng.');
    out.qtype = type;
    out.quiz = list.map((q) => ({ ...q, answer: asType(q.answer, type) }));
  }
  if (new TextEncoder().encode(JSON.stringify(out)).length > MAX_INTERACTIVE_BYTES)
    return bad('Nội dung điểm và quiz quá dài.');
  return { ok: true, value: out };
}

/** Đọc cột `interactive` của mục Map tour (rỗng hoặc hỏng thì coi như chưa có điểm). */
export function readTour(raw: string | null | undefined): MapTour {
  if (!raw) return emptyTour();
  try {
    const v = checkTour(JSON.parse(raw));
    return v.ok ? v.value : emptyTour();
  } catch {
    return emptyTour();
  }
}

/** Tệp của các điểm (ảnh, video, âm), để ghi vào kho của mục. */
export function tourFiles(data: MapTour): (PinFile & { kind: 'image' | 'video' | 'audio' })[] {
  return data.stops.flatMap((s) => {
    const out: (PinFile & { kind: 'image' | 'video' | 'audio' })[] = [];
    const m = s.info?.media;
    if (m && m.type !== 'youtube') out.push({ ...m.file, kind: m.type });
    if (s.info?.audio) out.push({ ...s.info.audio.file, kind: 'audio' });
    return out;
  });
}

// ---------- Câu hỏi gợi ý (AI) ----------

/** Lời nhắc gợi ý câu hỏi từ chữ của một điểm. */
export function tourQuizPrompt(
  text: string,
  count: number,
  level: SuggestLevel,
  avoid: string[],
  type: QuestionType = 'one',
) {
  const base = imageQuizPrompt([text], count, level, avoid, type);
  return {
    ...base,
    system: base.system
      .replace('notes attached to a picture', 'notes about one stop of a guided map tour')
      .replace('Students cannot see which note a question comes from, so each', 'Each'),
  };
}
