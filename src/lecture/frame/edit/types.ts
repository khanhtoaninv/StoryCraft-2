// Chọn trên khung sửa (SPEC §11.8 "Liên kết hai chiều").
export type AudioPick =
  | { part: 'file' }
  | { part: 'image' }
  | { part: 'line'; i: number }
  | { part: 'q'; i: number }
  | { part: 'opt'; i: number; k: number };
