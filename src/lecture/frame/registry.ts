// Sổ đăng ký khung tương tác theo loại tài nguyên (SPEC §11.7). Audio làm đầu tiên.
import { AUDIO_FRAME } from './audioFrame';
import { IMAGE_FRAME } from './imageFrame';
import { MAP_TOUR_FRAME } from './mapTourFrame';
import { READING_FRAME } from './readingFrame';
import { VIDEO_FRAME } from './videoFrame';

export const FRAMES = {
  audio: AUDIO_FRAME,
  video: VIDEO_FRAME,
  reading: READING_FRAME,
  image: IMAGE_FRAME,
  maptour: MAP_TOUR_FRAME,
} as const;
export type FrameType = keyof typeof FRAMES;
