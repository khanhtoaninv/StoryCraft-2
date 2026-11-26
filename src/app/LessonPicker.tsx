// "+ Nội dung" của lesson (Học vụ, Admin; kế hoạch GT-6, GT-23, GT-24): chỉ lấy ở "Hệ thống" và "Chung" (ở Chung
// chỉ mục đã được chấp nhận). Chọn mục cha lấy cả mục con. Mục của người khác thêm vào lesson sẽ thành tài nguyên
// Hệ thống: hộp báo trước.
import { useEffect, useState } from 'react';
import { KIND_NAME, type ItemKind, type KhoItem, type LibApi } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { Drawer, Empty } from './OpsKit';
import { guard } from './resourceActions';

const fold = (x: string) =>
  x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
const originOf = (x: KhoItem) => x.originId ?? x.id;

export function LessonPicker({
  lib,
  have,
  onPick,
  onClose,
}: {
  lib: LibApi;
  /** Dòng bài đã có trong lesson. */
  have: string[];
  onPick: (list: KhoItem[]) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'system' | 'public'>('system');
  const [lists, setLists] = useState<{ system: KhoItem[]; public: KhoItem[] } | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [chosen, setChosen] = useState<KhoItem[]>([]);
  useEffect(() => {
    void Promise.all([lib.library('', '', { scope: 'system' }), lib.library()]).then(
      ([system, open]) =>
        setLists({
          system: system.filter((x) => x.accepted),
          public: open.filter((x) => x.accepted && !x.system && x.visibility === 'public'),
        }),
      (e: Error) => {
        toast(e.message, 'error');
        setLists({ system: [], public: [] });
      },
    );
  }, [lib]);

  const needle = fold(q.trim().replace(/^#/, ''));
  const rows = (lists?.[tab] ?? []).filter(
    (x) =>
      (!kind || x.kind === kind) &&
      (!needle || [x.title, x.ownerName, ...(x.tags ?? [])].some((s) => fold(s).includes(needle))),
  );
  const on = (x: KhoItem) => chosen.some((c) => c.id === x.id);
  const moved = chosen.filter((x) => !x.system).length;

  const add = () =>
    void guard(async () => {
      const pool = [...(lists?.system ?? []), ...(lists?.public ?? [])];
      const out: KhoItem[] = [];
      let skipped = 0;
      for (const x of chosen) {
        out.push(x);
        if (!x.allChildren) continue;
        const set = await lib.setOf(x.id);
        for (const child of set.children) {
          const found = pool.find((p) => originOf(p) === child.originId);
          if (found) out.push(found);
          else skipped++;
        }
      }
      if (skipped) toast(`${skipped} mục con chưa được chấp nhận nên chưa thêm.`, 'warn');
      const seen = new Set(have);
      onPick(out.filter((x) => !seen.has(originOf(x)) && !!seen.add(originOf(x))));
      onClose();
    });

  return (
    <Drawer title="Thêm nội dung vào lesson" onClose={onClose} testId="lesson-picker" wide>
      <div className="acc-chips" role="tablist" aria-label="Nguồn">
        {(
          [
            ['system', 'Hệ thống'],
            ['public', 'Chung'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="acc-tab"
            aria-selected={tab === id}
            data-testid={`pick-tab-${id}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="lib-bar">
        <input
          className="ui-input"
          type="search"
          aria-label="Tìm theo tên, tag, tác giả"
          placeholder="Tìm theo tên, #tag, tác giả"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="ui-input"
          aria-label="Loại"
          value={kind}
          onChange={(e) => setKind(e.target.value as ItemKind | '')}
        >
          <option value="">Mọi loại</option>
          {(Object.keys(KIND_NAME) as ItemKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_NAME[k]}
            </option>
          ))}
        </select>
      </div>
      {!lists ? (
        <p className="acc-muted">Đang tải…</p>
      ) : rows.length === 0 ? (
        <Empty title="Không có mục nào" />
      ) : (
        <ul className="ops-list">
          {rows.map((x) => {
            const had = have.includes(originOf(x));
            return (
              <li key={x.id} data-testid="pick-row" data-id={originOf(x)}>
                <label className="acc-row acc-check">
                  <input
                    type="checkbox"
                    checked={had || on(x)}
                    disabled={had}
                    onChange={() =>
                      setChosen((c) => (on(x) ? c.filter((y) => y.id !== x.id) : [...c, x]))
                    }
                  />
                  <span>
                    <b>{x.title}</b>{' '}
                    <span className="acc-muted">
                      {[
                        KIND_NAME[x.kind],
                        x.ownerName,
                        x.parent ? `trong set ${x.parent.title}` : '',
                        x.allChildren ? `${x.allChildren} mục con` : '',
                        had ? 'đã có' : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {moved > 0 && (
        <p className="acc-warn" role="status" data-testid="pick-moved">
          {moved} mục ở Chung sẽ chuyển vào Hệ thống (cả set): rời "Của tôi" của tác giả, tác giả
          không sửa được nữa. Mục đang công khai vẫn công khai.
        </p>
      )}
      <button
        type="button"
        className="ui-btn ui-btn--primary"
        data-testid="pick-add"
        disabled={!chosen.length}
        onClick={add}
      >
        Thêm {chosen.length || ''} mục
      </button>
    </Drawer>
  );
}
