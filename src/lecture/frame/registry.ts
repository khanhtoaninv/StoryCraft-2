// Sổ đăng ký khung tương tác theo loại tài nguyên (SPEC §11.7). Audio làm đầu tiên.
import { AUDIO_FRAME } from './audioFrame';
import { VIDEO_FRAME } from './videoFrame';

export const FRAMES = { audio: AUDIO_FRAME, video: VIDEO_FRAME } as const;
export type FrameType = keyof typeof FRAMES;
