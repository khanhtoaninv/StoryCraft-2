// Kho giáo trình (bản 3.2 đợt 3, KIEN-TRUC 12.8 D2): Giáo trình › Level › Unit (định mức buổi) › Lesson (mã,
// bài chính, set con trỏ "Trỏ tới thư viện" / "Riêng của giáo trình"); danh sách lớp đang dùng.
// Cây giáo trình chung (SPEC §11.5 bản 3.0; mốc 12 đợt 3): Giáo trình › Unit › Lesson; lesson là tham chiếu
// tới một dòng bài đã duyệt của thư viện chung (dùng bản duyệt mới nhất). Tạo, đổi tên, kéo xếp (hoặc nút
// lên / xuống), gỡ bài (hỏi), đặt mốc giữa / cuối kỳ sau một unit; Dạy từ giáo trình. Học vụ sửa (Admin thay
// khi cần); giáo viên, Vận hành xem. Mục bị gỡ khỏi thư viện thì lesson báo "Thiếu bài". Mỗi thay đổi ghi
// cả giáo trình lên máy chủ.
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ResourcePicker } from './ResourcePicker';
import { newId } from '../core/ids';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type Curriculum,
  type KhoItem,
  type LessonInfo,
  type Level,
  type Milestone,
  type SetEntry,
  type Unit,
} from '../core/serverLib';
import { QUOTA_MAX, QUOTA_MIN } from '../core/curriculumData';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { libApi } from './ctx';
import { NeedSchool, teach, viewItem } from './KhoBai';
import { CurriculumTree, parseSel, selText, type GtSel } from './CurriculumTree';
import { kindOfFile, uploadFileItem } from './MyFiles';
import { resourceHash } from './resourceActions';
import { Badge } from './OpsKit';

/** Mục đang chọn ghi trên địa chỉ (`?gt=<giáo trình>&muc=<mục>`). */
const fromHash = () => new URLSearchParams(location.hash.split('?')[1] ?? '');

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
  const [openId, setOpenId] = useState<string | null>(() => fromHash().get('gt'));
  const [chosen, setChosen] = useState<GtSel | null>(() => parseSel(fromHash().get('muc')));
  const [pickSet, setPickSet] = useState<{ ui: number; li: number } | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [pickUnit, setPickUnit] = useState<number | null>(null);
  const [used, setUsed] = useState<{
    id: string;
    rows: { school: string; name: string; done: number }[];
  } | null>(null);
  const latest = useRef(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  // Bảng 12.4: giáo trình do Học vụ quản (Admin thay khi cần); giáo viên, Vận hành chỉ xem.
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

  const cur = list?.find((c) => c.id === openId) ?? list?.[0] ?? null;
  // Mục đang chọn không còn (đã xóa / đổi giáo trình) thì về Unit đầu, chưa có Unit thì về giáo trình.
  const valid =
    chosen &&
    cur &&
    (chosen.k === 'gt' ||
      cur.units.some(
        (u) => u.id === chosen.uid && (chosen.k === 'unit' || chosen.li < u.lessons.length),
      ));
  const sel: GtSel = valid
    ? chosen
    : cur?.units[0]
      ? { k: 'unit', uid: cur.units[0].id }
      : { k: 'gt' };
  const select = (s: GtSel, gt = cur?.id) => {
    setChosen(s);
    if (gt) history.replaceState(null, '', `#/giao-trinh?gt=${gt}&muc=${selText(s)}`);
  };
  const curId = cur?.id;
  // "Lớp đang dùng" hiện sẵn ở chi tiết giáo trình (đường này chỉ Học vụ / Admin đọc được).
  useEffect(() => {
    if (!lib || !curId || !canEdit) return;
    let stale = false;
    void lib.curriculumClasses(curId).then(
      (r) => !stale && setUsed({ id: curId, rows: r }),
      () => undefined,
    );
    return () => {
      stale = true;
    };
  }, [lib, curId, canEdit]);

  const users = used && used.id === curId ? used.rows : null;

  if (!lib) return <NeedSchool title="Giáo trình" />;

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
  const save = (
    next: Pick<Curriculum, 'name' | 'units' | 'milestones'> & Partial<Pick<Curriculum, 'levels'>>,
  ) =>
    run(async () => {
      if (!cur || !list) return;
      const old = list;
      // Lesson mới thêm hiện ngay theo bài trong thư viện (máy chủ trả lại bản đầy đủ).
      const items = { ...cur.items };
      for (const ref of next.units.flatMap((u) => [
        ...u.lessons,
        ...(u.sets ?? []).flatMap((s) => s.map((x) => x.ref)),
      ]))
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
          .then(() =>
            lib.saveCurriculum({ id: cur.id, code: cur.code, levels: cur.levels, ...next }),
          );
        chain.current = task;
        const saved = await task;
        if (mine === latest.current)
          setList((l) => l?.map((c) => (c.id === saved.id ? saved : c)) ?? l);
      } catch (e) {
        setList(old);
        throw e;
      }
    });
  // Bản 3.2 D2: mã lesson, set, mã nội bộ đi theo bài chính (giữ đúng khi kéo thả, đổi thứ tự).
  type Meta = { code?: string; set: SetEntry[]; id?: string; info?: LessonInfo | null };
  const metaMap = (extra: Record<string, Meta> = {}) => {
    const m: Record<string, Meta> = {};
    for (const u of cur?.units ?? [])
      u.lessons.forEach(
        (r, i) =>
          (m[r] = {
            code: u.codes?.[i],
            set: u.sets?.[i] ?? [],
            id: u.lessonIds?.[i],
            info: u.infos?.[i] ?? null,
          }),
      );
    return { ...m, ...extra };
  };
  const setUnits = (units: Unit[], extra: Record<string, Meta> = {}, levels?: Level[]) => {
    if (!cur) return;
    const m = metaMap(extra);
    const withMeta = units.map((u) => ({
      ...u,
      counts: undefined,
      quota: u.quota ?? null,
      codes: u.lessons.map((r) => m[r]?.code ?? ''),
      sets: u.lessons.map((r) => m[r]?.set ?? []),
      lessonIds: u.lessons.map((r) => m[r]?.id ?? ''),
      infos: u.lessons.map((r) => m[r]?.info ?? null),
    }));
    return save({
      name: cur.name,
      units: withMeta,
      milestones: cur.milestones.filter((x) => units.some((u) => u.id === x.after)),
      ...(levels ? { levels } : {}),
    });
  };
  /** Định mức buổi của Unit (tham khảo; 4–8 theo đặc tả, trống = chưa đặt). */
  const setQuota = (ui: number, n: number) =>
    cur &&
    void setUnits(
      cur.units.map((x, i) =>
        i === ui ? { ...x, quota: Number.isInteger(n) && n >= 1 && n <= 20 ? n : null } : x,
      ),
    );
  const setOf = (ui: number, li: number) => cur?.units[ui].sets?.[li] ?? [];
  const setLessonSet = (ui: number, li: number, set: SetEntry[]) =>
    cur &&
    void setUnits(cur.units, {
      [cur.units[ui].lessons[li]]: { ...metaMap()[cur.units[ui].lessons[li]], set },
    });
  const setLessonInfo = (ui: number, li: number, key: keyof LessonInfo, value: string) => {
    if (!cur) return;
    const ref = cur.units[ui].lessons[li];
    const old = cur.units[ui].infos?.[li] ?? { objective: '', content: '', activities: '' };
    if (value.trim() === old[key]) return;
    void setUnits(cur.units, {
      [ref]: { ...metaMap()[ref], info: { ...old, [key]: value.trim() } },
    });
  };
  /** "Đưa ra thư viện" một mục riêng của giáo trình: thành Công khai, set vẫn chỉ trỏ tới (một nơi lưu). */
  const publishOwn = (ui: number, li: number, ref: string) =>
    run(async () => {
      const it = itemOf(ref);
      if (!it) return;
      await lib.setVisibility(it.id, 'public');
      setLessonSet(
        ui,
        li,
        setOf(ui, li).map((x) => (x.ref === ref ? { ...x, kind: 'pointer' as const } : x)),
      );
      toast(`Đã đưa "${it.title}" ra thư viện.`);
    });
  const addLevel = () =>
    run(async () => {
      if (!cur) return;
      const levels = cur.levels ?? [];
      const r = await confirmDialog({
        title: 'Level mới',
        input: { label: 'Tên Level', value: `Level ${levels.length + 1}` },
        confirmLabel: 'Thêm',
      });
      if (r.ok && r.value.trim())
        await setUnits(cur.units, {}, [
          ...levels,
          { id: newId('L'), code: '', name: r.value.trim() },
        ]);
    });
  const setUnitLevel = (ui: number, levelId: string) =>
    cur && void setUnits(cur.units.map((x, i) => (i === ui ? { ...x, levelId } : x)));
  /** Gắn link riêng của giáo trình vào set (mục Theo giáo trình, lưu một nơi; "Đưa ra thư viện" sau được). */
  const addOwnLink = (ui: number, li: number) =>
    run(async () => {
      const d = await confirmDialog({
        title: 'Gắn link riêng của giáo trình',
        fields: [
          { label: 'Tên hiển thị', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Gắn',
      });
      if (!d.ok) return;
      const [title, url] = d.values ?? [];
      const it = await lib.createItem({
        kind: 'link',
        title: (title ?? '').trim() || (url ?? '').trim(),
        url: (url ?? '').trim(),
        visibility: 'curriculum',
      });
      setLessonSet(ui, li, [...setOf(ui, li), { ref: it.originId, kind: 'own' }]);
    });
  const removeFromSet = (ui: number, li: number, si: number) =>
    run(async () => {
      const x = setOf(ui, li)[si];
      const r = await confirmDialog({
        title: `Gỡ "${itemOf(x.ref)?.title ?? 'mục'}" khỏi set?`,
        body: 'Chỉ gỡ khỏi lesson này; tài nguyên không bị xóa.',
        confirmLabel: 'Gỡ',
        danger: true,
      });
      if (r.ok)
        setLessonSet(
          ui,
          li,
          setOf(ui, li).filter((_, j) => j !== si),
        );
    });
  /** Tải tệp riêng của giáo trình rồi thêm vào set của lesson đang mở. */
  const uploadOwn = (ui: number, li: number, file: File) =>
    run(async () => {
      const kind = kindOfFile(file);
      if (!kind) throw new Error('Chỉ nhận PDF, video, audio, HTML.');
      toast(`Đang tải "${file.name}"…`);
      const it = await uploadFileItem(lib, file, kind, 'curriculum');
      setLessonSet(ui, li, [...setOf(ui, li), { ref: it.originId, kind: 'own' }]);
    });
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
      select({ k: 'gt' }, c.id);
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
      const uid = newId('u');
      if (r.ok && r.value.trim()) {
        select({ k: 'unit', uid });
        await setUnits([
          ...cur.units,
          {
            id: uid,
            name: r.value.trim(),
            lessons: [],
            levelId: cur.levels?.at(-1)?.id,
            quota: 6,
          },
        ]);
      }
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

  const unitIndex = sel.k === 'gt' ? -1 : (cur?.units.findIndex((u) => u.id === sel.uid) ?? -1);

  /** Nút Dạy / Xem của một tài nguyên. */
  const openButton = (it: ReturnType<typeof itemOf>) => (
    <button
      type="button"
      className="ui-btn ui-btn--line"
      disabled={!it}
      title={it ? undefined : 'Bài không còn trong thư viện chung'}
      onClick={() =>
        it && (it.kind === 'course' || it.kind === 'storyline' ? teach(it) : void viewItem(it.id))
      }
    >
      {it && it.kind !== 'course' && it.kind !== 'storyline' ? 'Xem' : 'Dạy'}
    </button>
  );

  return (
    <Shell title="Giáo trình">
      <div className="acc-row acc-row--between">
        <p className="acc-muted">
          Giáo trình › Level › Unit › Lesson.
          {!canEdit && ' Bạn xem và dạy được; Học vụ sửa giáo trình.'}
        </p>
        <span className="acc-actions">
          <a className="ui-btn ui-btn--line" href="#/kho">
            Thư viện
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
        <div className="acc-tabs gt-tabs" role="tablist" aria-label="Giáo trình">
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              className="acc-tab"
              aria-selected={c.id === cur?.id}
              data-testid="gt-tab"
              onClick={() => {
                setOpenId(c.id);
                setChosen(null);
                history.replaceState(null, '', `#/giao-trinh?gt=${c.id}`);
              }}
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
              <span className="gt-acts">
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
                  data-testid="gt-add-level"
                  onClick={() => void addLevel()}
                >
                  Thêm Level…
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
                  data-testid="gt-users"
                  onClick={() => select({ k: 'gt' })}
                >
                  Lớp đang dùng
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  onClick={() => void removeCur()}
                >
                  Xóa
                </button>
              </span>
            )}
          </div>
          <div className="gt-two">
            <CurriculumTree key={cur.id} cur={cur} sel={sel} onSelect={(s) => select(s)} />
            <div className="gt-pane" data-testid="gt-pane">
              {(sel.k === 'gt' || unitIndex < 0) && (
                <div className="acc-group gt-detail" data-testid="gt-info">
                  <dl className="ops-kv">
                    <dt>Mã</dt>
                    <dd>{cur.code || 'chưa có'}</dd>
                    <dt>Cấu trúc</dt>
                    <dd>
                      {cur.levels?.length ?? 0} Level · {cur.units.length} Unit ·{' '}
                      {cur.units.reduce((n, x) => n + x.lessons.length, 0)} lesson
                    </dd>
                  </dl>
                  {canEdit && (
                    <div data-testid="gt-users-list">
                      <h3 className="acc-h3">Lớp đang dùng giáo trình</h3>
                      {users === null ? (
                        <p className="acc-muted">Đang tải…</p>
                      ) : users.length ? (
                        <ul className="ops-uses">
                          {users.map((x, i) => (
                            <li key={i}>
                              <span>
                                {x.name} <span className="acc-muted">· {x.school}</span>
                              </span>
                              <Badge tone={x.done ? 'ok' : 'muted'}>{x.done} buổi đã dạy</Badge>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="acc-muted">Chưa lớp nào dùng.</p>
                      )}
                    </div>
                  )}
                  {cur.units.length === 0 && <p className="acc-muted">Chưa có Unit nào.</p>}
                </div>
              )}
              {(sel.k === 'unit' && unitIndex >= 0 ? [unitIndex] : []).map((ui) => {
                const u = cur.units[ui];
                return (
                  <div
                    key={u.id}
                    className="acc-group gt-unit"
                    data-testid="gt-unit"
                    aria-label={u.name}
                    {...dropUnit(ui)}
                  >
                    <div className="acc-row acc-row--between" {...dragProps({ kind: 'unit', ui })}>
                      <h3 className="acc-h3">
                        {u.name} <span className="acc-muted">· {u.lessons.length} lesson</span>
                      </h3>
                      {!canEdit && (
                        <span className="acc-muted" data-testid="gt-quota">
                          {u.quota ? `Định mức ${u.quota} buổi` : 'Chưa đặt định mức'}
                        </span>
                      )}
                      {canEdit && (
                        <label
                          className="acc-inline"
                          data-testid="gt-quota"
                          title={`Định mức buổi của Unit (${QUOTA_MIN}–${QUOTA_MAX}, tham khảo)`}
                        >
                          <span className="acc-muted">Định mức</span>
                          <input
                            key={`${u.id}-${u.quota ?? ''}`}
                            className="ui-input gt-count"
                            type="number"
                            min={1}
                            max={20}
                            aria-label={`Định mức buổi của ${u.name}`}
                            defaultValue={u.quota ?? ''}
                            data-testid="gt-quota-input"
                            onBlur={(e) => {
                              const n = Number(e.target.value);
                              if (n !== (u.quota ?? 0)) setQuota(ui, n);
                            }}
                          />
                          <span className="acc-muted">buổi</span>
                        </label>
                      )}
                      {canEdit && (cur.levels?.length ?? 0) > 1 && (
                        <select
                          className="ui-input"
                          aria-label={`Level của ${u.name}`}
                          value={u.levelId ?? ''}
                          onChange={(e) => setUnitLevel(ui, e.target.value)}
                        >
                          {cur.levels!.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {canEdit && (
                        <span className="gt-acts">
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
                    <ol className="gt-lessons">
                      {u.lessons.map((id, li) => {
                        const it = itemOf(id);
                        const n = setOf(ui, li).length;
                        return (
                          <li
                            key={`${id}-${li}`}
                            className="gt-lesson"
                            data-testid="gt-lesson"
                            data-id={id}
                            {...dragProps({ kind: 'lesson', ui, li })}
                            {...dropLesson(ui, li)}
                          >
                            {/* 0.12.45: một dòng cố định: mã, tên (bấm mở chi tiết), số mục, nút gọn. */}
                            <span className="gt-lesson__code" data-testid="gt-code">
                              {u.codes?.[li] || `Lesson ${li + 1}`}
                            </span>
                            <button
                              type="button"
                              className="gt-lesson__name"
                              data-testid="gt-lesson-open"
                              title={it ? `${it.title} · ${KIND_NAME[it.kind]}` : 'Thiếu bài'}
                              onClick={() => select({ k: 'lesson', uid: u.id, li })}
                            >
                              <b>{it?.title ?? 'Thiếu bài'}</b>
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
                            </button>
                            <span className="gt-lesson__count acc-muted">{1 + n} mục</span>
                            <span className="gt-acts gt-acts--row">
                              {openButton(it)}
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
                    {!u.lessons.length && <p className="acc-muted">Unit chưa có lesson nào.</p>}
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
                          onChange={(e) =>
                            setMilestone(u.id, e.target.value as Milestone['kind'] | '')
                          }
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
                );
              })}
              {(sel.k === 'lesson' && unitIndex >= 0 ? [{ ui: unitIndex, li: sel.li }] : []).map(
                ({ ui, li }) => {
                  const u = cur.units[ui];
                  const ref = u.lessons[li];
                  const it = itemOf(ref);
                  const set = setOf(ui, li);
                  const level = cur.levels?.find((l) => l.id === u.levelId);
                  return (
                    <div className="acc-group gt-detail" data-testid="gt-lesson-detail">
                      <p className="ops-crumbs" data-testid="gt-crumbs">
                        <button
                          type="button"
                          className="acc-link"
                          onClick={() => select({ k: 'gt' })}
                        >
                          {cur.name}
                        </button>
                        {level && (
                          <>
                            <span aria-hidden="true">›</span>
                            <span>{level.name}</span>
                          </>
                        )}
                        <span aria-hidden="true">›</span>
                        <button
                          type="button"
                          className="acc-link"
                          onClick={() => select({ k: 'unit', uid: u.id })}
                        >
                          {u.name}
                        </button>
                        <span aria-hidden="true">›</span>
                        <span>{u.codes?.[li] || `Lesson ${li + 1}`}</span>
                      </p>
                      <h3 className="acc-h2">
                        <span data-testid="gt-detail-code">
                          {u.codes?.[li] || `Lesson ${li + 1}`}
                        </span>{' '}
                        · {it?.title ?? 'Thiếu bài'}{' '}
                        {it?.visibility && (
                          <Badge tone="info">{VISIBILITY_NAME[it.visibility]}</Badge>
                        )}
                      </h3>
                      <p className="acc-muted" data-testid="gt-lesson-hint">
                        Lesson gồm bài chính và set tài nguyên đi kèm. Set chỉ trỏ tới tài nguyên
                        (một nơi lưu): giáo viên thêm lesson vào buổi thì thêm đủ cả set.
                      </p>
                      <div className="gt-row">
                        <span className="gt-row__name">
                          <b>Bài chính</b>
                          <span className="acc-muted">
                            {it
                              ? `${KIND_NAME[it.kind]}${it.kind === 'course' ? ` · bản ${it.rev}` : ''}`
                              : 'bài đã gỡ khỏi thư viện chung'}
                          </span>
                        </span>
                        <span className="gt-acts">
                          {openButton(it)}
                          {it && (
                            <a className="ui-btn ui-btn--line" href={resourceHash(it.id)}>
                              Chi tiết tài nguyên
                            </a>
                          )}
                        </span>
                      </div>
                      <div className="gt-info-fields" data-testid="gt-lesson-info">
                        {(
                          [
                            ['objective', 'Mục tiêu'],
                            ['content', 'Nội dung'],
                            ['activities', 'Hoạt động'],
                          ] as const
                        ).map(([key, label]) => {
                          const value = u.infos?.[li]?.[key] ?? '';
                          if (!canEdit)
                            return value ? (
                              <div key={key}>
                                <b>{label}</b>
                                <p className="pre-line">{value}</p>
                              </div>
                            ) : null;
                          return (
                            <label key={`${ref}-${key}-${value}`} className="ops-field">
                              <span className="ops-field__label">{label}</span>
                              <textarea
                                className="ui-input ops-note-input"
                                defaultValue={value}
                                maxLength={key === 'objective' ? 2000 : 4000}
                                data-testid={`gt-info-${key}`}
                                onBlur={(e) => setLessonInfo(ui, li, key, e.target.value)}
                              />
                            </label>
                          );
                        })}
                      </div>
                      <h3 className="acc-h3">Set của lesson ({set.length})</h3>
                      {!set.length && (
                        <p className="acc-muted">
                          Lesson đứng một mình, chưa có tài nguyên đi kèm.
                        </p>
                      )}
                      <ul className="ops-list" data-testid="gt-set">
                        {set.map((x, si) => {
                          const st = itemOf(x.ref);
                          return (
                            <li key={`${x.ref}-${si}`} className="gt-row" data-testid="gt-set-item">
                              <span className="gt-row__name">
                                <span title={st?.title}>{st?.title ?? 'Thiếu bài'}</span>
                                {st && <Badge>{KIND_NAME[st.kind]}</Badge>}
                                <Badge tone={x.kind === 'own' ? 'warn' : 'info'}>
                                  {x.kind === 'own' ? 'Riêng của giáo trình' : 'Trỏ tới thư viện'}
                                </Badge>
                              </span>
                              <span className="gt-acts">
                                {openButton(st)}
                                {canEdit && x.kind === 'own' && (
                                  <button
                                    type="button"
                                    className="ui-btn ui-btn--line"
                                    onClick={() => void publishOwn(ui, li, x.ref)}
                                  >
                                    Đưa ra thư viện
                                  </button>
                                )}
                                {canEdit && (
                                  <IconButton
                                    icon="close"
                                    label={`Gỡ ${st?.title ?? 'mục'} khỏi set`}
                                    onClick={() => void removeFromSet(ui, li, si)}
                                  />
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      {canEdit && (
                        <div className="acc-row">
                          <button
                            type="button"
                            className="ui-btn ui-btn--primary"
                            data-testid="gt-set-add"
                            onClick={() => setPickSet({ ui, li })}
                          >
                            + Thêm từ thư viện
                          </button>
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            data-testid="gt-own-file"
                            onClick={() => upload.current?.click()}
                          >
                            Tải lên…
                          </button>
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            data-testid="gt-own-link"
                            onClick={() => void addOwnLink(ui, li)}
                          >
                            Gắn link…
                          </button>
                          <input
                            ref={upload}
                            type="file"
                            hidden
                            accept=".pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg,.html,.htm"
                            data-testid="gt-file"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void uploadOwn(ui, li, f);
                              e.target.value = '';
                            }}
                          />
                        </div>
                      )}
                      {canEdit && (
                        <div data-testid="gt-lesson-users">
                          <h3 className="acc-h3">Lớp đang dùng giáo trình</h3>
                          {users === null ? (
                            <p className="acc-muted">Đang tải…</p>
                          ) : users.length ? (
                            <ul className="ops-uses">
                              {users.map((x, i) => (
                                <li key={i}>
                                  <span>
                                    {x.name} <span className="acc-muted">· {x.school}</span>
                                  </span>
                                  <Badge tone={x.done ? 'ok' : 'muted'}>
                                    {x.done ? `${x.done} buổi đã dạy` : 'chưa dạy buổi nào'}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="acc-muted">Chưa lớp nào dùng.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                },
              )}
            </div>
          </div>
        </section>
      )}
      {pickSet && cur && (
        <ResourcePicker
          title="Thêm vào set của lesson"
          sources={['library']}
          onClose={() => setPickSet(null)}
          onPick={(picked) => {
            const have = new Set(setOf(pickSet.ui, pickSet.li).map((x) => x.ref));
            const add = picked
              .map((p) => kho.find((k) => k.id === p.ref)?.originId ?? p.ref)
              .filter((r) => !have.has(r))
              .map((ref) => ({ ref, kind: 'pointer' as const }));
            setLessonSet(pickSet.ui, pickSet.li, [...setOf(pickSet.ui, pickSet.li), ...add]);
          }}
        />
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
