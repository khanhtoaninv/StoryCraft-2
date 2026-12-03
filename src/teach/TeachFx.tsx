// Hiệu ứng khi cộng / trừ điểm hai đội (mốc 13a; Gamify): thẻ nổi giữa màn chiếu kèm âm ngắn.
// Ảnh và âm lấy từ kho do Admin quản lý là việc sau; ở 13a âm làm bằng WebAudio, chữ chọn ngẫu nhiên.
import { useEffect } from 'react';
import { applause } from './teachAudio';
import type { TeachModel } from './teachModel';

const POS = ['Hoan hô!', 'Giỏi quá!', 'Tuyệt vời!'];
const NEG = ['Ối, tiếc quá!', 'Cố lên nào!'];

/** Tiếng "ơ" trầm khi trừ điểm: hai nốt đi xuống. */
function oops() {
  try {
    const a = new AudioContext();
    const T = a.currentTime;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(330, T);
    o.frequency.exponentialRampToValueAtTime(200, T + 0.35);
    g.gain.setValueAtTime(0.0001, T);
    g.gain.exponentialRampToValueAtTime(0.16, T + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, T + 0.4);
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(T + 0.42);
    setTimeout(() => void a.close(), 700);
  } catch {
    /* bỏ qua */
  }
}

export function TeachFx({ m }: { m: TeachModel }) {
  const fx = m.fx;
  useEffect(() => {
    if (!fx) return;
    if (fx.pos) applause();
    else oops();
    const id = setTimeout(() => {
      if (m.fx?.id === fx.id) {
        m.fx = null;
        m.emit();
      }
    }, 2300);
    return () => clearTimeout(id);
  }, [fx, m]);
  if (!fx) return null;
  const list = fx.pos ? POS : NEG;
  return (
    <div
      className={`tw-fx ${fx.pos ? 'tw-fx--pos' : 'tw-fx--neg'}`}
      role="status"
      data-testid="teach-fx"
    >
      <h3>{list[fx.id % list.length]}</h3>
    </div>
  );
}
