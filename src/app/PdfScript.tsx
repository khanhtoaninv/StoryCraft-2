// Khung nổi script của Audio trên phiếu PDF (SPEC §10.4, §11.7 "PDF"): dùng đúng khung Script của app
// (`QuickScript`: giữa màn hình, thanh phát, −A A +A, toàn màn hình, bấm dòng để nhảy tới). Esc đóng.
import { useEffect, useState } from 'react';
import type { AudioScript, Course } from '../core/types';
import '../lecture/lecture.css';
import { QuickScript } from '../lecture/ScriptView';
import type { ScriptAudio } from '../lecture/track';
import { DEFAULT_THEME } from '../lecture/theme';

export function PdfScript({
  script,
  audio,
  host,
  onClose,
}: {
  script: AudioScript;
  audio: ScriptAudio;
  /** Nút gốc màn Dạy: khung theo cỡ của nó (như khung slide của app). */
  host: HTMLElement | null;
  onClose: () => void;
}) {
  const [full, setFull] = useState(false);
  const [size, setSize] = useState({ w: host?.clientWidth ?? 1280, h: host?.clientHeight ?? 720 });
  useEffect(() => {
    if (!host) return;
    const fit = () => setSize({ w: host.clientWidth, h: host.clientHeight });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    return () => ro.disconnect();
  }, [host]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  // Khung bài giảng chỉ cần chủ đề và cỡ khung; cỡ lấy theo màn hình đang dạy.
  const course = { theme: DEFAULT_THEME, frame: size } as unknown as Course;
  return (
    <div className="pf-scriptwrap" data-testid="pdf-script">
      <QuickScript
        course={course}
        name="Audio"
        script={script}
        audio={audio}
        full={full}
        onFull={setFull}
        onClose={onClose}
      />
    </div>
  );
}
