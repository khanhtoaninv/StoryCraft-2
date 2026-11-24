// Kiểu dữ liệu Hành trình lớp (S1a) dùng chung giữa Trang lớp, thẻ buổi và ngăn buổi.
import type { SessionView } from './ClassSchedule';

export interface SessionItem {
  id: string;
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
  title: string;
  pos: number;
}
export interface SessionResult {
  came: number;
  marked: number;
  students: number;
  hwDone: number;
  hwTotal: number;
  avg10: number | null;
  works: number;
}
export interface JourneySession extends SessionView {
  items: SessionItem[];
  prep: string;
  result: SessionResult | null;
  joinCode?: string | null;
  teacherId?: string | null;
}
export interface Journey {
  now: number;
  students: number;
  sessions: JourneySession[];
}

export const ITEM_KIND_NAME: Record<SessionItem['kind'], string> = {
  lesson: 'Bài',
  item: 'Tài nguyên',
  file: 'Tệp của lớp',
  link: 'Link',
};
