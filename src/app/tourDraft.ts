// Bản nháp của màn sửa Map tour (SPEC §11.7 "Map tour: màn sửa") và phần dữ liệu sẽ ghi. Không đụng DOM.
import { asType, questionError, type QuestionType } from '../core/audioKit';
import {
  checkTour,
  emptyCard,
  emptyTour,
  type MapTour,
  type TourQuestion,
  type TourStop,
  type TourView,
} from '../core/mapTourKit';

/** Câu đang soạn: `draft` = câu AI gợi ý chưa lưu. */
export type DraftTourQuestion = TourQuestion & { draft?: boolean };

export interface TourDraft {
  qtype: QuestionType;
  overview: TourView | null;
  stops: TourStop[];
  quiz: DraftTourQuestion[];
}

export const tourDraft = (data: MapTour): TourDraft => ({
  qtype: data.qtype ?? 'one',
  overview: data.overview ?? null,
  stops: data.stops,
  quiz: data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ cờ nháp, bỏ phần trống). */
export function tourData(d: TourDraft): MapTour {
  const out = emptyTour();
  out.stops = d.stops.map((s) => {
    const { info, ...stop } = s;
    if (!info) return stop;
    const { media, audio, ...card } = info;
    const keep = media && !(media.type === 'youtube' && !media.url.trim());
    if (!keep && !audio && !card.title && !card.content) return stop;
    return {
      ...stop,
      info: { ...card, ...(keep ? { media } : {}), ...(audio ? { audio } : {}) },
    };
  });
  if (d.overview) out.overview = d.overview;
  // Dạng câu chọn trước khi có câu cũng được giữ.
  if (d.quiz.length || d.qtype === 'many') out.qtype = d.qtype;
  if (d.quiz.length) {
    out.quiz = d.quiz.map((q) => {
      const x: DraftTourQuestion = { ...q };
      delete x.draft;
      return x;
    });
  }
  return out;
}

/** Lý do chưa lưu được (null = lưu được). */
export function tourProblem(d: TourDraft): string | null {
  const open = d.quiz.find((q) => questionError(q));
  if (open) {
    const at = d.stops.findIndex((s) => s.id === open.stop);
    return `Điểm ${at + 1} có câu hỏi chưa đủ nội dung.`;
  }
  const checked = checkTour(tourData(d));
  return checked.ok ? null : checked.error;
}

/** Nội dung cho "Xem khi dạy": theo bản đang sửa, bỏ câu nháp, câu dở và link chưa đúng. */
export function tourPreviewData(d: TourDraft): MapTour {
  const data = tourData({
    ...d,
    quiz: d.quiz.filter((q) => !q.draft && !questionError(q)),
  });
  const stops = data.stops.map((s) =>
    checkTour({ v: 1, stops: [s] }).ok || !s.info
      ? s
      : { ...s, info: { ...s.info, media: undefined, audio: undefined } },
  );
  return { ...data, stops };
}

// ---------- Thao tác trên bản nháp ----------

export const changeStop = (d: TourDraft, id: string, f: (s: TourStop) => TourStop): TourDraft => ({
  ...d,
  stops: d.stops.map((s) => (s.id === id ? f(s) : s)),
});

export const cardOfStop = (s: TourStop) => s.info ?? emptyCard();

/** Đưa điểm ở vị trí `from` tới vị trí `to`. */
export function moveStop(d: TourDraft, from: number, to: number): TourDraft {
  if (from === to || from < 0 || to < 0 || from >= d.stops.length || to >= d.stops.length) return d;
  const stops = [...d.stops];
  stops.splice(to, 0, ...stops.splice(from, 1));
  return { ...d, stops };
}

export const dropStop = (d: TourDraft, id: string): TourDraft => ({
  ...d,
  stops: d.stops.filter((s) => s.id !== id),
  quiz: d.quiz.filter((q) => q.stop !== id),
});

export const retype = (d: TourDraft, qtype: QuestionType): TourDraft => ({
  ...d,
  qtype,
  quiz: d.quiz.map((q) => ({ ...q, answer: asType(q.answer, qtype) })),
});
