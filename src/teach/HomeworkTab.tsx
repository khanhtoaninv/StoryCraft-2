// Tab BTVN của ngăn Quản lớp (mốc 13a; bản phác): mỗi bài giao một thẻ thống kê (mở một thẻ một lúc: đã nộp, đã chấm,
// điểm trung bình, cột phân bố), bên dưới danh sách em kèm điểm trung bình các tài nguyên. Số tròn trên avatar là số tài
// nguyên em đã nộp; bấm số để xem tài nguyên, điểm (giáo viên nhập tay ở 13a) và nút Chiếu. Danh sách chính không có
// nút Chiếu. Nhận bài và chấm trên ảnh là mốc 13b.
import { useState } from 'react';
import { HW_NAME } from '../app/OpsKit';
import { TIcon } from './TIcon';
import { TAv } from './teachParts';
import { fmtScore, hwStats, hwText, submitted, type Stu } from './teachLogic';
import type { TeachModel } from './teachModel';
import type { Work } from './useTeachRoster';

const BIN = ['0–1', '2–3', '4–5', '6–7', '8–9', '10'];

export function HomeworkTab({
  m,
  stu,
  works,
  homework,
  setHwScore,
  setHwState,
}: {
  m: TeachModel;
  stu: Stu[];
  works: Work[];
  /** Nội dung bài về nhà giao ở buổi trước (có thể trống). */
  homework: string | null;
  setHwScore: (id: string, v: number | null) => void;
  setHwState: (id: string, s: 'done' | 'partial' | 'missing' | null) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const st = hwStats(stu);
  const open = m.hwOpen === 'prev';
  const title = homework?.split('\n')[0]?.slice(0, 80) || 'Bài về nhà buổi trước';
  const nSub = stu.filter(submitted).length;
  const who = pick ? stu.findIndex((s) => s.id === pick) : -1;
  const ps = who >= 0 ? stu[who]! : null;
  return (
    <>
      <div className="tw-ac" data-testid="hw-card">
        <button
          type="button"
          className="tw-ach"
          aria-expanded={open}
          onClick={() => {
            m.hwOpen = open ? null : 'prev';
            setPick(null);
            m.emit();
          }}
        >
          <span className="tw-grow">
            <div className="tw-ach__t">{title}</div>
            <div className="tw-ach__m">
              Giao ở buổi trước · {nSub}/{stu.length} đã nộp
            </div>
          </span>
          <TIcon name={open ? 'up' : 'down'} />
        </button>
        {open && (
          <div className="tw-acb">
            <div className="tw-row">
              <div className="tw-box tw-grow">
                <div className="tw-big">
                  {st.sub}/{stu.length}
                </div>
                <div className="tw-mu">đã nộp</div>
              </div>
              <div className="tw-box tw-grow">
                <div className="tw-big">{st.graded}</div>
                <div className="tw-mu">đã chấm</div>
              </div>
              <div className="tw-box tw-grow">
                <div className="tw-big">{st.avg == null ? '–' : fmtScore(st.avg)}</div>
                <div className="tw-mu">điểm TB</div>
              </div>
            </div>
            <div>
              <div className="tw-hist">
                {st.bins.map((b, i) => (
                  <i
                    key={i}
                    style={{ height: Math.max(4, Math.round((b / Math.max(1, ...st.bins)) * 44)) }}
                  />
                ))}
              </div>
              <div className="tw-row tw-mu tw-hist__lb">
                {BIN.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="tw-gh">
        Học sinh{' '}
        <span className="tw-pill">
          {nSub}/{stu.length} đã nộp
        </span>
      </div>
      <div className="tw-pickwrap">
        {stu.map((s, i) => {
          const n = submitted(s) ? 1 : 0;
          return (
            <div key={s.id} className={`tw-rw${n ? '' : ' tw-rw--no'}`} data-testid="hw-row">
              <button
                type="button"
                className="tw-rwb"
                aria-label={`${s.name}${n ? `, ${n} tài nguyên` : ' (chưa nộp)'}`}
                onClick={() => setPick(pick === s.id ? null : s.id)}
              >
                <TAv i={i} name={s.name} small>
                  {n > 0 && <span className="tw-nsub tw-nsub--sm">{n}</span>}
                </TAv>
                <span className="tw-nm tw-grow">{s.name}</span>
              </button>
              <span className="tw-avg">{n ? hwText(s) : ''}</span>
              {!n && <span className="tw-mu">chưa nộp</span>}
            </div>
          );
        })}
        {ps && (
          <div className="tw-pk tw-pk--hw" data-testid="hw-pick">
            <div className="tw-pk__h">{ps.name}</div>
            <div className="tw-seg">
              {(Object.keys(HW_NAME) as (keyof typeof HW_NAME)[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={ps.hw === k}
                  onClick={() => setHwState(ps.id, ps.hw === k ? null : k)}
                >
                  {HW_NAME[k]}
                </button>
              ))}
            </div>
            <div className="tw-sr tw-pr">
              <span className="tw-grow tw-sr__t">{title}</span>
              <input
                className="tw-wnum"
                type="number"
                min={0}
                max={10}
                step={0.5}
                inputMode="decimal"
                aria-label={`Điểm của ${ps.name} (thang 10)`}
                key={`${ps.id}:${ps.hwScore ?? ''}`}
                defaultValue={ps.hwScore ?? ''}
                data-testid="hw-score"
                onBlur={(e) => {
                  const t = e.target.value.trim();
                  const v = t === '' ? null : Number(t.replace(',', '.'));
                  if (v === ps.hwScore) return;
                  if (v !== null && (!Number.isFinite(v) || v < 0 || v > 10))
                    return void (e.target.value = String(ps.hwScore ?? ''));
                  setHwScore(ps.id, v);
                }}
              />
              {works.some((w) => w.studentId === ps.id) && (
                <button
                  type="button"
                  className="tw-btn tw-btn--sm tw-btn--s"
                  onClick={() => {
                    const w = works.find((x) => x.studentId === ps.id)!;
                    m.work = { id: w.id, title: `Bài của ${w.name}`, url: w.url };
                    m.board = 0;
                    m.zoom = null;
                    m.hh();
                    m.emit();
                    setPick(null);
                  }}
                >
                  Chiếu
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
