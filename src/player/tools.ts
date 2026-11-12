// Thanh công cụ dạy (SPEC §10.3, KHUNG): cơ chế đăng ký công cụ. Chưa có công cụ nào được đăng ký.
import type { ReactNode } from 'react';
import type { Slide } from '../core/types';

export interface TeacherTool {
  /** Trùng với khóa cờ trong `slide.settings.tools` (pen, spotlight, scoring, contest…). */
  id: string;
  label: string;
  /** Nút trên thanh công cụ dạy. */
  render: (ctx: { slideId: string }) => ReactNode;
}

const registry = new Map<string, TeacherTool>();

export function registerTool(tool: TeacherTool): () => void {
  registry.set(tool.id, tool);
  return () => registry.delete(tool.id);
}

/** Công cụ đã đăng ký và được slide bật cờ. */
export function toolsFor(slide: Slide): TeacherTool[] {
  const flags = slide.settings?.tools ?? {};
  return [...registry.values()].filter((t) => flags[t.id]);
}
