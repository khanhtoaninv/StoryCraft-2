// Cây giáo trình chung (SPEC §11.5 bản 3.0; mốc 12 đợt 3): Giáo trình › Unit › Lesson; lesson là tham chiếu
// tới một dòng bài đã duyệt của thư viện chung (dùng bản duyệt mới nhất). Tạo, đổi tên, kéo xếp (hoặc nút
// lên / xuống), gỡ bài (hỏi), đặt mốc giữa / cuối kỳ sau một unit; Dạy từ giáo trình. Học vụ sửa (Admin thay
// khi cần); giáo viên, Điều hành xem. Mục bị gỡ khỏi thư viện thì lesson báo "Thiếu bài". Mỗi thay đổi ghi
// cả giáo trình lên máy chủ.
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ResourcePicker } from './ResourcePicker';
import { newId } from '../core/ids';
import {
  KIND_NAME,
  type Curriculum,
  type KhoItem,
  type Milestone,
  type Unit,
} from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { libApi } from './ctx';
import { NeedSchool, teach, viewItem } from './KhoBai';

/** Dời phần tử `from` tới vị trí `to` (chỉ số sau khi bỏ phần tử ra). */
function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

type Drag = { kind: 'unit'; ui: number } | { kind: 'lesson'; ui: number; li: number };
const DRAG_MIME = 'application/x-sc-curriculum';

export function GiaoTrinh() {
  const lib = libApi();
  const account = useAccount();
  const [list, setList] = useState<Curriculum[] | null>(null);
  const [kho, setKho] = useState<KhoItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [pickUnit, setPickUnit] = useState<number | null>(null);
  const latest = useRef(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  // Bảng 12.4: giáo trình do Học vụ quản (Admin thay khi cần); giáo viên, Điều hành chỉ xem.
  const canEdit = account.status === 'in' && (account.me.user.academic || account.me.user.sysAdmin);

  useEffect(() => {
    if (!lib) return;
    void Promise.all([lib.curricula(), lib.library()]).then(
      ([cs, k]) => {
        setError(null);
        // Giáo trình vừa tạo trong lúc đang tải (tải chậm) vẫn giữ: gộp, không ghi đè.
        setList((l) => [...cs, ...(l ?? []).filter((c) => !cs.some((x) => x.id === c.id))]);
        setKho(k);
        setOpenId((id) => id ?? cs[0]?.id ?? null);
      },
      (e: Error) => {
        setError(e.message);
        setList([]);
      },
    );
  }, [lib]);

  if (!lib) return <NeedSchool title="Giáo trình" />;

  const cur = list?.find((c) => c.id === openId) ?? null;
  /** Bản đang dùng của một lesson (theo mã dòng bài). */
  const itemOf = (ref: string) => cur?.items[ref] ?? null;

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  /** Ghi giáo trình đang mở (tên, các Unit, mốc kỳ); hiện ngay, lỗi thì trả lại bản cũ. */
  const save = (next: Pick<Curriculum, 'name' | 'units' | 'milestones'>) =>
    run(async () => {
      if (!cur || !list) return;
      const old = list;
      // Lesson mới thêm hiện ngay theo bài trong thư viện (máy chủ trả lại bản đầy đủ).
      const items = { ...cur.items };
      for (const ref of next.units.flatMap((u) => u.lessons))
        if (!(ref in items)) {
          const k = kho.find((x) => x.originId === ref);
          items[ref] = k ? { id: k.id, title: k.title, kind: k.kind, rev: k.rev } : null;
        }
      setList(list.map((c) => (c.id === cur.id ? { ...c, ...next, items } : c)));
      // Ghi lần lượt (không đảo thứ tự); chỉ lần ghi mới nhất được cập nhật lại màn hình.
      const mine = ++latest.current;
      try {
        const task = chain.current
          .catch(() => undefined)
          .then(() => lib.saveCurriculum({ id: cur.id, ...next }));
        chain.current = task;
        const saved = await task;
        if (mine === latest.current)
          setList((l) => l?.map((c) => (c.id === saved.id ? saved : c)) ?? l);
      } catch (e) {
        setList(old);
        throw e;
      }
    });
  // S2b: số buổi của lesson theo mã bài (giữ đúng khi kéo thả, đổi thứ tự).
  const countMap = (extra: Record<string, number> = {}) => {
    const m: Record<string, number> = {};
    for (const u of cur?.units ?? []) u.lessons.forEach((r, i) => (m[r] = u.counts?.[i] ?? 1));
    return { ...m, ...extra };
  };
  const setUnits = (units: Unit[], extra: Record<string, number> = {}) => {
    if (!cur) return;
    const m = countMap(extra);
    const withCounts = units.map((u) => ({ ...u, counts: u.lessons.map((r) => m[r] ?? 1) }));
    return save({
      name: cur.name,
      units: withCounts,
      milestones: cur.milestones.filter((x) => units.some((u) => u.id === x.after)),
    });
  };
  const setCount = (ref: string, n: number) =>
    cur && void setUnits(cur.units, { [ref]: Math.min(10, Math.max(1, Math.round(n) || 1)) });
  /** Đặt / bỏ mốc giữa hoặc cuối kỳ ngay sau unit `after`. */
  const setMilestone = (after: string, kind: Milestone['kind'] | '') =>
    cur &&
    void save({
      name: cur.name,
      units: cur.units,
      milestones: [
        ...cur.milestones.filter((m) => m.after !== after && m.kind !== kind),
        ...(kind ? [{ kind, after }] : []),
      ],
    });

  const create = () =>
    run(async () => {
      const r = await confirmDialog({
        title: 'Giáo trình mới',
        input: { label: 'Tên giáo trình', value: '' },
        confirmLabel: 'Tạo',
      });
      if (!r.ok || !r.value.trim()) return;
      const c = await lib.createCurriculum(r.value.trim());
      setList((l) => [...(l ?? []), c]);
      setOpenId(c.id);
    });
  const renameCur = () =>
    run(async () => {
      if (!cur) return;
      const r = await confirmDialog({
        title: 'Đổi tên giáo trình',
        input: { label: 'Tên giáo trình', value: cur.name },
        confirmLabel: 'Lưu',
      });
      if (r.ok && r.value.trim())
        await save({ name: r.value.trim(), units: cur.units, milestones: cur.milestones });
    });
  const removeCur = () =>
    run(async () => {
      if (!cur) return;
      const r = await confirmDialog({
        title: `Xóa giáo trình "${cur.name}"?`,
        body: 'Giáo trình bị xóa hẳn, không khôi phục được. Bài trong thư viện chung giữ nguyên.',
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (!r.ok) return;
      await lib.deleteCurriculum(cur.id);
      setList((l) => l?.filter((c) => c.id !== cur.id) ?? l);
      setOpenId(null);
    });
  const addUnit = () =>
    run(async () => {
      if (!cur) return;
      const r = await confirmDialog({
        title: 'Unit mới',
        input: { label: 'Tên Unit', value: `Unit ${cur.units.length + 1}` },
        confirmLabel: 'Thêm',
      });
      if (r.ok && r.value.trim())
        await setUnits([...cur.units, { id: newId('u'), name: r.value.trim(), lessons: [] }]);
    });
  const renameUnit = (ui: number) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      const r = await confirmDialog({
        title: 'Đổi tên Unit',
        input: { label: 'Tên Unit', value: u.name },
        confirmLabel: 'Lưu',
      });
      if (r.ok && r.value.trim())
        await setUnits(cur.units.map((x, i) => (i === ui ? { ...x, name: r.value.trim() } : x)));
    });
  const removeUnit = (ui: number) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      const r = await confirmDialog({
        title: `Xóa Unit "${u.name}"?`,
        body: `Unit và ${u.lessons.length} bài trong đó bị gỡ khỏi giáo trình. Bài trong thư viện chung giữ nguyên.`,
        confirmLabel: 'Xóa',
        danger: true,
      });
      if (r.ok) await setUnits(cur.units.filter((_, i) => i !== ui));
    });
  const addLesson = (ui: number, id: string) => {
    if (!cur || !id) return;
    void setUnits(cur.units.map((x, i) => (i === ui ? { ...x, lessons: [...x.lessons, id] } : x)));
  };
  const removeLesson = (ui: number, li: number) =>
    run(async () => {
      if (!cur) return;
      const id = cur.units[ui].lessons[li];
      const r = await confirmDialog({
        title: `Gỡ "${itemOf(id)?.title ?? 'bài'}" khỏi Unit?`,
        body: 'Chỉ gỡ khỏi giáo trình; bài vẫn ở thư viện chung.',
        confirmLabel: 'Gỡ',
        danger: true,
      });
      if (r.ok)
        await setUnits(
          cur.units.map((x, i) =>
            i === ui ? { ...x, lessons: x.lessons.filter((_, j) => j !== li) } : x,
          ),
        );
    });
  const moveUnit = (from: number, to: number) => cur && void setUnits(move(cur.units, from, to));
  const moveLesson = (ui: number, from: number, toUi: number, to: number) => {
    if (!cur) return;
    const id = cur.units[ui].lessons[from];
    const units = cur.units.map((u) => ({ ...u, lessons: u.lessons.slice() }));
    units[ui].lessons.splice(from, 1);
    const dest = units[toUi].lessons;
    dest.splice(Math.max(0, Math.min(to, dest.length)), 0, id);
    void setUnits(units);
  };

  const dragProps = (d: Drag) =>
    canEdit
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.stopPropagation();
            e.dataTransfer.setData(DRAG_MIME, JSON.stringify(d));
            e.dataTransfer.effectAllowed = 'move';
            setDrag(d);
          },
          onDragEnd: () => setDrag(null),
        }
      : {};
  const dropUnit = (ui: number) =>
    canEdit
      ? {
          onDragOver: (e: DragEvent) => drag && e.preventDefault(),
          onDrop: (e: DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const d = drag;
            setDrag(null);
            if (!d) return;
            if (d.kind === 'unit') moveUnit(d.ui, ui);
            else moveLesson(d.ui, d.li, ui, cur?.units[ui].lessons.length ?? 0);
          },
        }
      : {};
  const dropLesson = (ui: number, li: number) =>
    canEdit
      ? {
          onDragOver: (e: DragEvent) => drag?.kind === 'lesson' && e.preventDefault(),
          onDrop: (e: DragEvent) => {
            if (drag?.kind !== 'lesson') return;
            e.preventDefault();
            e.stopPropagation();
            const d = drag;
            setDrag(null);
            moveLesson(d.ui, d.li, ui, li);
          },
        }
      : {};

  return (
    <Shell title="Giáo trình">
      <div className="acc-row acc-row--between">
        <p className="acc-muted">
          Giáo trình: Unit › bài trong thư viện chung.
          {!canEdit && ' Bạn xem và dạy được; Học vụ sửa giáo trình.'}
        </p>
        <span className="acc-actions">
          <a className="ui-btn ui-btn--line" href="#/kho">
            Thư viện chung
          </a>
          {canEdit && (
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => void create()}>
              Giáo trình mới…
            </button>
          )}
        </span>
      </div>
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      {list === null && <p className="acc-muted">Đang tải…</p>}
      {list?.length === 0 && !error && <p className="acc-muted">Chưa có giáo trình nào.</p>}
      {!!list?.length && (
        <div className="acc-tabs" role="tablist" aria-label="Giáo trình">
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              className="acc-tab"
              aria-selected={c.id === openId}
              data-testid="gt-tab"
              onClick={() => setOpenId(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      {cur && (
        <section className="acc-card" aria-label={`Giáo trình ${cur.name}`} data-testid="gt">
          <div className="acc-row acc-row--between">
            <h2 className="acc-h2">{cur.name}</h2>
            {canEdit && (
              <span className="acc-actions">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void renameCur()}
                >
                  Đổi tên
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void addUnit()}
                >
                  Thêm Unit…
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void removeCur()}
                >
                  Xóa
                </button>
              </span>
            )}
          </div>
          {cur.units.length === 0 && <p className="acc-muted">Chưa có Unit nào.</p>}
          {cur.units.map((u, ui) => (
            <div
              key={u.id}
              className="acc-group gt-unit"
              data-testid="gt-unit"
              aria-label={u.name}
              {...dropUnit(ui)}
            >
              <div className="acc-row acc-row--between" {...dragProps({ kind: 'unit', ui })}>
                <h3 className="acc-h3">{u.name}</h3>
                {canEdit && (
                  <span className="acc-actions">
                    <IconButton
                      icon="up"
                      label={`Đưa ${u.name} lên`}
                      disabled={ui === 0}
                      onClick={() => moveUnit(ui, ui - 1)}
                    />
                    <IconButton
                      icon="down"
                      label={`Đưa ${u.name} xuống`}
                      disabled={ui === cur.units.length - 1}
                      onClick={() => moveUnit(ui, ui + 1)}
                    />
                    <IconButton
                      icon="edit"
                      label={`Đổi tên ${u.name}`}
                      onClick={() => void renameUnit(ui)}
                    />
                    <IconButton
                      icon="trash"
                      label={`Xóa ${u.name}`}
                      onClick={() => void removeUnit(ui)}
                    />
                  </span>
                )}
              </div>
              <ol className="acc-list">
                {u.lessons.map((id, li) => {
                  const it = itemOf(id);
                  return (
                    <li
                      key={`${id}-${li}`}
                      className="acc-row acc-row--between"
                      data-testid="gt-lesson"
                      data-id={id}
                      {...dragProps({ kind: 'lesson', ui, li })}
                      {...dropLesson(ui, li)}
                    >
                      <span>
                        <b>
                          Lesson {li + 1} · {it?.title ?? 'Thiếu bài'}
                        </b>
                        {it ? (
                          <span className="acc-muted">
                            {' · '}
                            {KIND_NAME[it.kind]}
                            {it.kind === 'course' ? ` · bản ${it.rev}` : ''}
                          </span>
                        ) : (
                          <span className="acc-warn" data-testid="gt-missing">
                            {' '}
                            · bài đã gỡ khỏi thư viện chung
                          </span>
                        )}
                      </span>
                      <span className="acc-actions">
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          disabled={!it}
                          title={it ? undefined : 'Bài không còn trong thư viện chung'}
                          onClick={() =>
                            it &&
                            (it.kind === 'course' || it.kind === 'storyline'
                              ? teach(it)
                              : void viewItem(it.id))
                          }
                        >
                          {it && it.kind !== 'course' && it.kind !== 'storyline' ? 'Xem' : 'Dạy'}
                        </button>
                        {canEdit && (
                          <label className="acc-inline" title="Số buổi dạy lesson này">
                            <input
                              className="ui-input gt-count"
                              type="number"
                              min={1}
                              max={10}
                              aria-label={`Số buổi của ${it?.title ?? 'bài'}`}
                              defaultValue={u.counts?.[li] ?? 1}
                              data-testid="gt-count"
                              onBlur={(e) => {
                                const n = Number(e.target.value);
                                if (n !== (u.counts?.[li] ?? 1)) setCount(id, n);
                              }}
                            />
                            <span className="acc-muted">buổi</span>
                          </label>
                        )}
                        {!canEdit && (u.counts?.[li] ?? 1) > 1 && (
                          <span className="acc-muted">{u.counts![li]} buổi</span>
                        )}
                        {canEdit && (
                          <>
                            <IconButton
                              icon="up"
                              label={`Đưa ${it?.title ?? 'bài'} lên`}
                              disabled={li === 0}
                              onClick={() => moveLesson(ui, li, ui, li - 1)}
                            />
                            <IconButton
                              icon="down"
                              label={`Đưa ${it?.title ?? 'bài'} xuống`}
                              disabled={li === u.lessons.length - 1}
                              onClick={() => moveLesson(ui, li, ui, li + 1)}
                            />
                            <IconButton
                              icon="close"
                              label={`Gỡ ${it?.title ?? 'bài'} khỏi ${u.name}`}
                              onClick={() => void removeLesson(ui, li)}
                            />
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {canEdit && (
                <label className="acc-inline">
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="gt-pick"
                    onClick={() => setPickUnit(ui)}
                  >
                    Chọn bài (tìm, xem trước)…
                  </button>
                  <span className="acc-muted">hoặc</span>
                  <select
                    className="ui-input"
                    aria-label={`Thêm bài vào ${u.name}`}
                    value=""
                    onChange={(e) => addLesson(ui, e.target.value)}
                  >
                    <option value="">Chọn từ thư viện chung…</option>
                    {kho.map((k) => (
                      <option key={k.id} value={k.originId ?? k.id}>
                        {k.title} ({KIND_NAME[k.kind]}
                        {k.kind === 'course' ? `, bản ${k.rev}` : ''})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {canEdit ? (
                <label className="acc-inline">
                  <span className="acc-muted">Mốc sau {u.name}</span>
                  <select
                    className="ui-input"
                    aria-label={`Mốc kỳ sau ${u.name}`}
                    value={cur.milestones.find((m) => m.after === u.id)?.kind ?? ''}
                    onChange={(e) => setMilestone(u.id, e.target.value as Milestone['kind'] | '')}
                  >
                    <option value="">Không có mốc</option>
                    <option value="mid">Mốc giữa kỳ</option>
                    <option value="final">Mốc cuối kỳ</option>
                  </select>
                </label>
              ) : null}
              {cur.milestones
                .filter((m) => m.after === u.id)
                .map((m) => (
                  <p key={m.kind} className="gt-mark" data-testid="gt-milestone">
                    {m.kind === 'mid' ? 'Mốc giữa kỳ' : 'Mốc cuối kỳ'} (sau {u.name})
                  </p>
                ))}
            </div>
          ))}
        </section>
      )}
      {pickUnit !== null && cur && (
        <ResourcePicker
          title={`Thêm bài vào ${cur.units[pickUnit]?.name ?? 'unit'}`}
          sources={['library']}
          onClose={() => setPickUnit(null)}
          onPick={(list) => {
            const refs = list.map((p) => kho.find((k) => k.id === p.ref)?.originId ?? p.ref);
            void setUnits(
              cur.units.map((x, i) =>
                i === pickUnit ? { ...x, lessons: [...x.lessons, ...refs] } : x,
              ),
            );
          }}
        />
      )}
    </Shell>
  );
}
