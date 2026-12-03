// Tab Điểm danh của ngăn Quản lớp (mốc 13a; bản phác): lưới avatar, ảnh xám = chưa đến; bấm lần 1 có mặt (dấu
// tích xanh), lần 2 muộn (đồng hồ cam), lần 3 về chưa đến. Không có bước "chốt buổi": hệ thống lưu kết quả cuối,
// em chưa đến tính là Vắng; giáo viên bổ sung sau ở Trang buổi. Thanh tiến độ chuyển xanh khi đủ lớp; Reset có Hoàn tác.
// Bạn có sinh nhật trong tuần có icon pháo giấy ở avatar; bấm vào phủ màn đen, avatar và tên giữa màn, pháo giấy, nhạc.
import { useEffect, useRef, useState } from 'react';
import type { AttState } from '../app/OpsKit';
import { TIcon } from './TIcon';
import { TAv } from './teachParts';
import { birthdayThisWeek, isIn, nextAtt, type Stu } from './teachLogic';
import { birthdayMusic, confetti } from './teachAudio';
import type { TeachModel } from './teachModel';

export function AttendTab({
  m,
  stu,
  setAtt,
}: {
  m: TeachModel;
  stu: Stu[];
  setAtt: (list: { id: string; state: AttState | null }[]) => void;
}) {
  const [bday, setBday] = useState<number | null>(null);
  const n = stu.filter((s) => isIn(s.att)).length;
  const full = stu.length > 0 && n === stu.length;
  const reset = () => {
    const old = stu.map((s) => ({ id: s.id, state: s.att }));
    setAtt(stu.map((s) => ({ id: s.id, state: null })));
    m.say('Đã đưa cả lớp về chưa đến', () => setAtt(old));
  };
  return (
    <>
      <div className="tw-row">
        <div className="tw-grow">
          <div className="tw-big" data-testid="att-count">
            {n}/{stu.length}
          </div>
          <div className="tw-mu">đi học</div>
        </div>
        <button
          type="button"
          className="tw-btn tw-btn--sm tw-btn--s"
          onClick={reset}
          title="Đưa tất cả về chưa đến"
          data-testid="att-reset"
        >
          <TIcon name="undo" />
          Reset
        </button>
        <button
          type="button"
          className="tw-btn tw-btn--sm"
          data-testid="att-all"
          onClick={() =>
            setAtt(
              stu
                .filter((s) => s.att !== 'present')
                .map((s) => ({ id: s.id, state: 'present' as const })),
            )
          }
        >
          Có mặt hết
        </button>
      </div>
      <div
        className="tw-bar"
        role="progressbar"
        aria-valuenow={n}
        aria-valuemax={stu.length}
        aria-label="Sĩ số"
      >
        <i
          className={full ? 'tw-bar--full' : ''}
          style={{ width: `${stu.length ? (n / stu.length) * 100 : 0}%` }}
        />
      </div>
      <div className="tw-grid">
        {stu.map((s, i) => {
          const bd = birthdayThisWeek(s.birth);
          return (
            <button
              key={s.id}
              type="button"
              className={`tw-stu${isIn(s.att) ? '' : ' tw-stu--no'}`}
              aria-label={s.name}
              data-testid="att-stu"
              data-state={s.att ?? ''}
              onClick={() => setAtt([{ id: s.id, state: nextAtt(s.att) }])}
            >
              <TAv i={i} name={s.name}>
                {isIn(s.att) && (
                  <span className={`tw-tick${s.att === 'late' ? ' tw-tick--late' : ''}`}>
                    <TIcon name={s.att === 'late' ? 'timer' : 'check'} />
                  </span>
                )}
                {bd && (
                  <span
                    className="tw-bdg"
                    role="button"
                    tabIndex={0}
                    title={`Sinh nhật ${s.name} · ${bd}`}
                    aria-label={`Chúc mừng sinh nhật ${s.name}`}
                    data-testid="bday-icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBday(i);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.stopPropagation();
                        setBday(i);
                      }
                    }}
                  >
                    <TIcon name="party" />
                  </span>
                )}
              </TAv>
              <small>{s.name}</small>
            </button>
          );
        })}
      </div>
      {stu.length === 0 && <p className="tw-mu">Lớp chưa có học sinh.</p>}
      {bday != null && stu[bday] && (
        <Birthday s={stu[bday]!} i={bday} onClose={() => setBday(null)} />
      )}
    </>
  );
}

/** Phủ màn đen: avatar và tên giữa màn, pháo giấy rơi, nhạc ngắn (mặc định tắt). Bấm hoặc Esc để đóng. */
function Birthday({ s, i, onClose }: { s: Stu; i: number; onClose: () => void }) {
  const [sound, setSound] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = root.current ? confetti(70, root.current, true) : null;
    return () => c?.remove();
  }, []);
  useEffect(() => {
    if (!sound) return;
    return birthdayMusic();
  }, [sound]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  const bd = birthdayThisWeek(s.birth) ?? '';
  return (
    <div ref={root} className="tw-bday" onClick={onClose} data-testid="bday">
      <button
        type="button"
        className="tw-bday__snd"
        title="Bật / tắt nhạc"
        aria-label="Bật hoặc tắt nhạc"
        onClick={(e) => {
          e.stopPropagation();
          setSound((v) => !v);
        }}
      >
        <TIcon name={sound ? 'vol' : 'mute'} />
      </button>
      <TAv i={i} name={s.name} />
      <div className="tw-bday__nm">{s.name}</div>
      <div className="tw-bday__sb">Chúc mừng sinh nhật! · {bd}</div>
      <div className="tw-bday__hint">Bấm bất kỳ đâu hoặc nhấn Esc để đóng</div>
    </div>
  );
}
