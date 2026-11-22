// Giáo trình của trường (SPEC §11.5; mốc 11 đợt 7): Giáo trình › Unit › bài (bài trong Kho bài). Tạo, đổi tên,
// kéo xếp (hoặc nút lên / xuống), gỡ bài; Dạy từ giáo trình. Sửa: quản trị trường, người soạn; giáo viên
// xem và dạy. Mỗi thay đổi ghi cả giáo trình lên máy chủ.
import { useEffect, useState, type DragEvent } from 'react';
import { newId } from '../core/ids';
import type { Curriculum, KhoItem, Unit } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { schoolLib, useWhere } from './ctx';
import { NeedSchool, teach } from './KhoBai';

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
  const where = useWhere();
  const lib = schoolLib();
  const account = useAccount();
  const [list, setList] = useState<Curriculum[] | null>(null);
  const [kho, setKho] = useState<KhoItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const schoolId = where.kind === 'school' ? where.schoolId : null;
  const roles =
    account.status === 'in' ? (account.me.schools.find((s) => s.id === schoolId)?.roles ?? []) : [];
  const canEdit = roles.includes('school_admin') || roles.includes('author');

  useEffect(() => {
    if (!lib) return;
    void Promise.all([lib.curricula(), lib.kho()]).then(
      ([cs, k]) => {
        setError(null);
        setList(cs);
        setKho(k);
        setOpenId((id) => id ?? cs[0]?.id ?? null);
      },
      (e: Error) => {
        setError(e.message);
        setList([]);
      },
    );
  }, [lib]);

  if (where.kind !== 'school' || !lib) return <NeedSchool title="Giáo trình" />;

  const cur = list?.find((c) => c.id === openId) ?? null;
  const byId = new Map(kho.map((k) => [k.id, k]));

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  /** Ghi giáo trình đang mở (tên, các Unit); hiện ngay, lỗi thì trả lại bản cũ. */
  const save = (next: Pick<Curriculum, 'name' | 'units'>) =>
    run(async () => {
      if (!cur || !list) return;
      const old = list;
      setList(list.map((c) => (c.id === cur.id ? { ...c, ...next } : c)));
      try {
        const saved = await lib.saveCurriculum({ id: cur.id, ...next });
        setList((l) => l?.map((c) => (c.id === saved.id ? saved : c)) ?? l);
      } catch (e) {
        setList(old);
        throw e;
      }
    });
  const setUnits = (units: Unit[]) => cur && save({ name: cur.name, units });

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
      if (r.ok && r.value.trim()) await save({ name: r.value.trim(), units: cur.units });
    });
  const removeCur = () =>
    run(async () => {
      if (!cur) return;
      const r = await confirmDialog({
        title: `Xóa giáo trình "${cur.name}"?`,
        body: 'Giáo trình bị xóa hẳn, không khôi phục được. Bài trong Kho bài giữ nguyên.',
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
        body: `Unit và ${u.lessons.length} bài trong đó bị gỡ khỏi giáo trình. Bài trong Kho bài giữ nguyên.`,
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
        title: `Gỡ "${byId.get(id)?.title ?? 'bài'}" khỏi Unit?`,
        body: 'Chỉ gỡ khỏi giáo trình; bài vẫn ở Kho bài.',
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
          Giáo trình của {where.schoolName}: Unit › bài trong Kho bài.
          {!canEdit && ' Bạn xem và dạy được; người soạn sửa giáo trình.'}
        </p>
        <span className="acc-actions">
          <a className="ui-btn ui-btn--line" href="#/kho">
            Kho bài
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
                  const it = byId.get(id);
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
                        <b>{it?.title ?? 'Bài đang mở khóa hoặc đã xóa'}</b>
                        {it && (
                          <span className="acc-muted">
                            {it.kind === 'storyline' ? ' · Storyline' : ` · bản ${it.rev}`}
                          </span>
                        )}
                      </span>
                      <span className="acc-actions">
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          disabled={!it}
                          title={it ? undefined : 'Bài không có trong Kho bài (chưa Hoàn thành)'}
                          onClick={() => it && teach(it)}
                        >
                          Dạy
                        </button>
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
                  <span className="acc-muted">Thêm bài</span>
                  <select
                    className="ui-input"
                    aria-label={`Thêm bài vào ${u.name}`}
                    value=""
                    onChange={(e) => addLesson(ui, e.target.value)}
                  >
                    <option value="">Chọn bài trong Kho bài…</option>
                    {kho.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.title}
                        {k.kind === 'storyline' ? ' (Storyline)' : ` (bản ${k.rev})`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ))}
        </section>
      )}
    </Shell>
  );
}
