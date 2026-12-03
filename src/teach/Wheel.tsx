// Vòng quay may mắn (mốc 13a; bản phác): chia múi theo học sinh có mặt (avatar + tên) hoặc dãy số 1–n. Bấm vào tâm
// vòng để quay. Mỗi lần kim chạm que cắm có tiếng "tích" và kim giật nhẹ; dừng thì vỗ tay và pháo giấy. Tùy chọn
// không quay trùng. Vòng không tính điểm.
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { hue, spinAngle, wheelItems, type WheelItem } from './teachLogic';
import { pegTrack, winFx } from './teachAudio';
import { TAv } from './teachParts';
import { useTeach, type TeachModel } from './teachModel';
import type { Stu } from './teachLogic';

const R = 140;
const C = 150;

function Slices({ items, kind }: { items: WheelItem[]; kind: 'stu' | 'num' }) {
  const N = items.length;
  const a = 360 / N;
  return (
    <svg className="tw-wsvg" viewBox="0 0 300 300" data-testid="wheel-svg">
      {items.map((x, k) => {
        const a0 = ((k * a - 90) * Math.PI) / 180;
        const a1 = (((k + 1) * a - 90) * Math.PI) / 180;
        const x0 = C + R * Math.cos(a0);
        const y0 = C + R * Math.sin(a0);
        const x1 = C + R * Math.cos(a1);
        const y1 = C + R * Math.sin(a1);
        const mid = (k + 0.5) * a;
        const col = kind === 'stu' ? hue(x.i ?? k) : `hsl(${(k * 47) % 360} 45% 48%)`;
        const d = `M${C},${C} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${a > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}Z`;
        if (kind === 'stu') {
          const r = Math.min(13, Math.max(5, (Math.PI * (R - 30)) / N - 1.5));
          const fs = N > 26 ? 7 : N > 18 ? 9 : N > 10 ? 10.5 : 12;
          const size = Math.min(fs, (47 / Math.max(3, x.t.length)) * 1.55);
          const ini = (x.name ?? x.t)
            .split(/\s+/)
            .map((q) => q[0] ?? '')
            .join('')
            .slice(-2);
          return (
            <g key={x.id}>
              <path d={d} fill={col} stroke="#fff" strokeWidth="1.5" />
              <g transform={`rotate(${(mid - 90).toFixed(2)},${C},${C})`}>
                <text
                  x={C + 44}
                  y={C}
                  fill="#fff"
                  fontSize={size.toFixed(1)}
                  fontWeight="600"
                  dominantBaseline="middle"
                >
                  {x.t}
                </text>
                <circle cx={C + R - 30} cy={C} r={r.toFixed(1)} fill="#fff" />
                {r >= 8 && (
                  <text
                    x={C + R - 30}
                    y={C}
                    fill={col}
                    fontSize={Math.max(6, r * 0.78).toFixed(1)}
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {ini}
                  </text>
                )}
              </g>
            </g>
          );
        }
        const fs = N > 40 ? 8 : N > 24 ? 11 : N > 14 ? 15 : 20;
        return (
          <g key={x.id}>
            <path d={d} fill={col} stroke="#fff" strokeWidth="1.5" />
            <text
              x={C + R * 0.62}
              y={C}
              transform={`rotate(${(mid - 90).toFixed(2)},${C},${C})`}
              fill="#fff"
              fontSize={fs}
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {x.t}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Wheel({ m, stu, big }: { m: TeachModel; stu: Stu[]; big?: boolean }) {
  useTeach(m);
  const w = m.wh;
  const present = stu
    .map((s, i) => ({ id: s.id, name: s.name, i, here: s.att === 'present' || s.att === 'late' }))
    .filter((x) => x.here);
  const presentKey = present.map((p) => p.id).join(',');
  const compute = useCallback(
    () => wheelItems(w.kind, w.n, w.noRep, w.won, present),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [w.kind, w.n, w.noRep, w.won.length, presentKey],
  );
  const [snap, setSnap] = useState<WheelItem[]>(compute);
  const frozen = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const ptr = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (frozen.current && w.won.length > 0) return;
    frozen.current = false;
    setSnap(compute());
  }, [compute, w.won.length]);

  const spin = () => {
    const items = compute();
    if (!items.length || w.spin) return;
    w.spin = true;
    flushSync(() => setSnap(items));
    m.emit();
    const k = Math.floor(Math.random() * items.length);
    const a = 360 / items.length;
    const svg = wrap.current?.querySelector('svg');
    if (!svg) return;
    const fin = spinAngle(k, items.length, Math.random() - 0.5);
    svg.style.transition = 'none';
    svg.style.transform = 'rotate(0deg)';
    svg.getBoundingClientRect();
    svg.style.transition = 'transform 4.2s cubic-bezier(.12,.7,.1,1)';
    svg.style.transform = `rotate(${fin.toFixed(1)}deg)`;
    pegTrack(
      svg,
      a,
      () => m.wh.spin,
      () => {
        const p = ptr.current;
        if (!p) return;
        p.classList.remove('tw-fl');
        void p.offsetWidth;
        p.classList.add('tw-fl');
      },
    );
    setTimeout(() => {
      w.spin = false;
      frozen.current = true;
      winFx();
      const win = items[k]!;
      w.last = win;
      w.hist.push(win.t);
      if (w.noRep) w.won.push(win.id);
      m.emit();
    }, 4400);
  };

  const left = compute().length;
  const last = w.last;
  const lastIdx = last?.i;
  return (
    <div className="tw-whp" style={big ? { ['--ws' as string]: 'min(66vh, 640px)' } : undefined}>
      <div className="tw-wh">
        <div className="tw-wheel" ref={wrap}>
          {snap.length ? (
            <Slices items={snap} kind={w.kind} />
          ) : (
            <div className="tw-wempty">
              {w.kind === 'stu' && !present.length
                ? 'Chưa có em nào có mặt. Điểm danh trước.'
                : 'Đã quay hết. Bấm "Làm lại vòng quay".'}
            </div>
          )}
        </div>
        <div className="tw-wptr" ref={ptr} />
        <button
          type="button"
          className="tw-whub"
          disabled={!left || w.spin}
          aria-label="Quay vòng quay"
          title="Bấm vào giữa vòng để quay"
          data-testid="wheel-spin"
          onClick={spin}
        />
      </div>
      <div className="tw-box tw-wres" data-testid="wheel-result">
        {!last ? (
          <span className="tw-mu">Chưa quay lần nào</span>
        ) : lastIdx != null ? (
          <div className="tw-row">
            <TAv i={lastIdx} name={last.name ?? last.t} />
            <b className="tw-wres__nm">{last.name ?? last.t}</b>
          </div>
        ) : (
          <div className="tw-wn">{last.t}</div>
        )}
      </div>
    </div>
  );
}
