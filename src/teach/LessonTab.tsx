// Tab Bài giảng của ngăn Quản lớp (mốc 13a; bản phác; thay tên "Nội dung buổi"): nút gọi nhanh các bài đã thêm vào buổi
// lúc chuẩn bị, chia nhóm Giáo trình / Thư viện / Học sinh. Bấm một mục là chiếu và ghi "Đã chiếu". Ô tìm trong thư viện
// (khung nổi kết quả, "+ Thêm" đưa vào cuối nhóm Thư viện). Nhóm Học sinh hiện lưới avatar của em đã nộp sản phẩm;
// em có nhiều sản phẩm thì avatar có số, bấm ra khung liệt kê để chọn bài chiếu; có một bài thì bấm là chiếu.
import { useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import type { KhoItem } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { libApi } from '../app/ctx';
import type { Entry } from '../app/TeachShell';
import { TIcon } from './TIcon';
import { TAv } from './teachParts';
import { hwText, type Stu } from './teachLogic';
import type { TeachModel } from './teachModel';
import type { Work } from './useTeachRoster';

const norm = (t: string) =>
  t.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').toLowerCase();

export function LessonTab({
  m,
  base,
  list,
  cur,
  onPick,
  onChange,
  stu,
  works,
  trial,
}: {
  m: TeachModel;
  base: string;
  list: Entry[];
  cur: number;
  onPick: (i: number) => void;
  onChange: () => void;
  stu: Stu[];
  works: Work[];
  /** Dạy thử: chỉ có tài nguyên đang thử, không tìm thêm, không nhóm Học sinh. */
  trial?: boolean;
}) {
  const [q, setQ] = useState(m.q);
  const [res, setRes] = useState<KhoItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Tìm trong thư viện (trễ nhẹ khi gõ).
  useEffect(() => {
    m.q = q;
    if (!q.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRes(null);
      return;
    }
    const k = norm(q.trim());
    const id = setTimeout(() => {
      void libApi()
        ?.library(q.trim())
        .then(
          (r) =>
            setRes(
              r
                .filter(
                  (x) =>
                    norm(x.title).includes(k) || (x.ownerName && norm(x.ownerName).includes(k)),
                )
                .slice(0, 30),
            ),
          () => setRes([]),
        );
    }, 250);
    return () => clearTimeout(id);
  }, [q, m]);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', down);
    return () => window.removeEventListener('mousedown', down);
  }, []);

  const have = (ref: string) => list.some((e) => e.ref === ref);
  const add = async (x: KhoItem) => {
    setBusy(true);
    const r = await api<{ id: string }>('POST', `${base}/items`, {
      kind: x.kind === 'course' ? 'lesson' : 'item',
      ref: x.id,
      title: x.title,
      group: 'library',
      only: true,
    });
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
    m.say(`Đã thêm "${x.title}" vào cuối Thư viện`, () => {
      void api('DELETE', `${base}/items/${r.data.id}`).then(() => onChange());
    });
  };

  const groups: [string, string, Entry[]][] = [
    ['curriculum', 'Giáo trình', list.filter((e) => e.group === 'curriculum')],
    ['library', 'Thư viện', list.filter((e) => e.group !== 'curriculum')],
  ];
  const project = (w: Work) => {
    m.work = { id: w.id, title: `Bài của ${w.name}`, url: w.url };
    m.board = 0;
    m.zoom = null;
    m.markShown(`w:${w.id}`);
    setPick(null);
    m.hh();
    m.emit();
  };
  const withWorks = stu
    .map((s, i) => ({ s, i, w: works.filter((x) => x.studentId === s.id) }))
    .filter((x) => x.w.length);
  return (
    <>
      {!trial && (
        <div className="tw-sch" ref={box}>
          <TIcon name="search" />
          <input
            type="search"
            value={q}
            placeholder="Tìm trong thư viện để thêm vào buổi…"
            autoComplete="off"
            aria-label="Tìm nội dung trong thư viện"
            data-testid="lib-search"
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setQ('');
                setOpen(false);
                e.currentTarget.blur();
              }
            }}
          />
          {open && q.trim() && res && (
            <div className="tw-sres" data-testid="lib-results">
              {res.length ? (
                res.map((x) => (
                  <div key={x.id} className="tw-sr">
                    <div className="tw-grow">
                      <div className="tw-sr__t">{x.title}</div>
                      <div className="tw-sr__m">{x.ownerName}</div>
                    </div>
                    <button
                      type="button"
                      className="tw-btn tw-btn--sm"
                      disabled={busy || have(x.id)}
                      data-testid="lib-add"
                      onClick={() => void add(x)}
                    >
                      {have(x.id) ? (
                        'Đã thêm'
                      ) : (
                        <>
                          <TIcon name="plus" />
                          Thêm
                        </>
                      )}
                    </button>
                  </div>
                ))
              ) : (
                <div className="tw-sres__none">Không thấy "{q}" trong thư viện.</div>
              )}
            </div>
          )}
        </div>
      )}
      {groups.map(([g, name, items]) => (
        <div key={g}>
          <div className="tw-gh">
            {name} <span className="tw-pill">{items.length}</span>
          </div>
          {items.map((e) => {
            const i = list.indexOf(e);
            const shown = m.shown.has(e.key);
            return (
              <button
                key={e.key}
                type="button"
                className={`tw-li${i === cur && !m.work ? ' tw-li--cur' : ''}`}
                data-testid="bar-item"
                aria-pressed={i === cur && !m.work}
                onClick={() => {
                  m.markShown(e.key);
                  m.work = null;
                  m.board = 0;
                  m.zoom = null;
                  onPick(i);
                  m.emit();
                }}
              >
                <span className="tw-grow">{e.title}</span>
                {i === cur && !m.work ? (
                  <span className="tw-pill tw-pill--d">Đang chiếu</span>
                ) : shown ? (
                  <span className="tw-pill tw-pill--g">Đã chiếu</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
      {!trial && (
        <>
          <div className="tw-gh">
            Học sinh{' '}
            <span className="tw-pill">
              {withWorks.length}/{stu.length} đã nộp
            </span>
          </div>
          <div className="tw-grid">
            {stu.map((s, i) => {
              const w = works.filter((x) => x.studentId === s.id);
              const ok = w.length > 0;
              return (
                <div key={s.id} className="tw-pickwrap">
                  <button
                    type="button"
                    className={`tw-stu${ok ? '' : ' tw-stu--no'}${m.work && w.some((x) => x.id === m.work!.id) ? ' tw-stu--cur' : ''}`}
                    disabled={!ok}
                    aria-label={`${s.name}${ok ? `, ${w.length} sản phẩm` : ' (chưa nộp)'}`}
                    data-testid="work-stu"
                    onClick={() =>
                      w.length === 1 ? project(w[0]!) : setPick(pick === s.id ? null : s.id)
                    }
                  >
                    <TAv i={i} name={s.name}>
                      {ok && <span className="tw-nsub">{w.length}</span>}
                    </TAv>
                    <small>{s.name}</small>
                    <small className="tw-sc">{ok ? hwText(s) : 'chưa nộp'}</small>
                  </button>
                  {pick === s.id && w.length > 1 && (
                    <div className="tw-pk" data-testid="work-pick">
                      {w.map((x, j) => (
                        <div key={x.id} className="tw-sr">
                          <span className="tw-grow tw-sr__t">{x.note || `Sản phẩm ${j + 1}`}</span>
                          <button
                            type="button"
                            className="tw-btn tw-btn--sm tw-btn--s"
                            onClick={() => project(x)}
                          >
                            Chiếu
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      {m.work && (
        <button
          type="button"
          className="tw-btn tw-btn--sm tw-btn--s"
          onClick={() => {
            m.work = null;
            m.hh();
            m.emit();
          }}
        >
          Quay lại bài
        </button>
      )}
    </>
  );
}
