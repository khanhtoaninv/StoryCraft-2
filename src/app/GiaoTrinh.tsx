// Giáo trình (kế hoạch Giáo trình và Kiểm duyệt, mục 3): Giáo trình › Unit (mã, tên, định mức buổi) › Lesson (mã,
// tên). Đơn vị giảng dạy là mục lá (Lesson, hoặc Unit không chia lesson); bấm "Khởi tạo Bài giảng" thì có hai tab
// Nội dung (một ô soạn) và Bài giảng (tài nguyên); "Gỡ Bài giảng" xóa cả hai. Unit có lesson là nhóm: không khởi tạo
// được. Học vụ (Admin) soạn: tài nguyên đầu tiên trên cùng, các mục sau thụt một cấp,
// chỉ lấy từ Hệ thống và Chung; giáo viên xem giáo trình của lớp mình, "Xem" / "Dạy" tài nguyên; Vận hành xem.
// Mỗi thay đổi ghi cả giáo trình lên máy chủ; buổi đã thêm lesson đổi theo.
import { useEffect, useState, type DragEvent } from 'react';
import type { CLesson, CMilestone, CUnit } from '../core/curriculumData';
import { allEntries, QUOTA_MAX, QUOTA_MIN, unitEntries, unitEntryId } from '../core/curriculumData';
import { newId } from '../core/ids';
import type { Curriculum, LessonItem } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { libApi } from './ctx';
import { ContentEditor } from './ContentEditor';
import { CurriculaTabs } from './curriculaTabs';
import { CurriculumTree, parseSel, selText, type GtSel } from './CurriculumTree';
import { NeedSchool, teach, viewItem } from './KhoBai';
import { LessonPicker } from './LessonPicker';
import { Badge, MoreMenu } from './OpsKit';
import { PlanEditor } from './PlanEditor';
import { ResourceLine } from './ResourceLine';

/** Mục đang chọn ghi trên địa chỉ (`?gt=<giáo trình>&muc=<mục>`). */
const fromHash = () => new URLSearchParams(location.hash.split('?')[1] ?? '');

/** Dời phần tử `from` tới vị trí `to`. */
function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

type Drag = { kind: 'unit'; ui: number } | { kind: 'lesson'; ui: number; li: number };
type Draft = Pick<Curriculum, 'name' | 'code' | 'units' | 'milestones'>;

/** Ghi lần lượt (không đảo thứ tự); trả thêm cờ "đây là lần ghi mới nhất". */
function writeQueue() {
  let latest = 0;
  let chain: Promise<unknown> = Promise.resolve();
  return async <T,>(write: () => Promise<T>) => {
    const mine = ++latest;
    const task = chain.catch(() => undefined).then(write);
    chain = task;
    const value = await task;
    return { value, newest: mine === latest };
  };
}

/** Hỏi mã và tên (Unit, lesson, giáo trình); trống một trong hai thì không nhận. */
async function askCodeName(title: string, code: string, name: string, confirmLabel: string) {
  const d = await confirmDialog({
    title,
    fields: [
      { label: 'Mã', value: code },
      { label: 'Tên', value: name },
    ],
    confirmLabel,
  });
  if (!d.ok) return null;
  const [c = '', n = ''] = (d.values ?? []).map((x) => x.trim());
  if (!c || !n) {
    toast('Cần nhập cả mã và tên.', 'warn');
    return null;
  }
  return { code: c, name: n };
}

/**
 * Thân của một đơn vị giảng dạy (Lesson, hoặc Unit không chia lesson). Chưa khởi tạo: chỉ nút "Khởi tạo Bài giảng".
 * Đã khởi tạo: hai tab Nội dung và Bài giảng, nút "Gỡ Bài giảng".
 */
function LeafPane({
  ready,
  canEdit,
  body,
  plan,
  lead,
  hint,
  lecture,
  onInit,
  onRemove,
  onBody,
  onPlan,
}: {
  ready: boolean;
  canEdit: boolean;
  body: string;
  plan: string;
  /** Bên trái hàng phụ (định mức của Unit). */
  lead?: React.ReactNode;
  /** Gợi ý ở khung trống. */
  hint: string;
  /** Nội dung tab Bài giảng. */
  lecture: React.ReactNode;
  onInit: () => void;
  onRemove: () => void;
  onBody: (html: string) => void;
  onPlan: (html: string) => void;
}) {
  const [tab, setTab] = useState<'body' | 'lecture'>('body');
  if (!ready)
    return (
      <>
        {lead}
        <div className="gt-empty" data-testid="gt-leaf-empty">
          <p>{canEdit ? hint : 'Mục này chưa có nội dung giảng dạy.'}</p>
          {canEdit && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="gt-init"
              onClick={onInit}
            >
              Khởi tạo Bài giảng
            </button>
          )}
        </div>
      </>
    );
  return (
    <>
      <div className="gt-meta">
        {lead}
        <span className="gt-meta__fill" />
        {canEdit && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="gt-drop"
            onClick={onRemove}
          >
            Gỡ Bài giảng
          </button>
        )}
      </div>
      <div className="gt-subtabs" role="tablist" aria-label="Nội dung đơn vị giảng dạy">
        {(
          [
            ['body', 'Thông tin'],
            ['lecture', 'Bài giảng'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="gt-subtab"
            aria-selected={tab === id}
            data-testid={`gt-tab-${id}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'body' ? (
        <div className="gt-info" data-testid="gt-lesson-info">
          <div className="ops-field">
            <span className="ops-field__label">Nội dung buổi học</span>
            <ContentEditor value={body} editable={canEdit} onSave={onBody} />
          </div>
          <PlanEditor value={plan} editable={canEdit} onSave={onPlan} />
        </div>
      ) : (
        <section data-testid="gt-lesson-lecture">{lecture}</section>
      )}
    </>
  );
}

export function GiaoTrinh() {
  const lib = libApi();
  const account = useAccount();
  const [list, setList] = useState<Curriculum[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(() => fromHash().get('gt'));
  const [chosen, setChosen] = useState<GtSel | null>(() => parseSel(fromHash().get('muc')));
  /** Đang chọn nội dung cho: Unit (`li` null) hoặc lesson. */
  const [picking, setPicking] = useState<{ ui: number; li: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Tài nguyên đang kéo trong danh sách (Unit `li` null, hoặc lesson). */
  const [dragRes, setDragRes] = useState<{ ui: number; li: number | null; i: number } | null>(null);
  const [used, setUsed] = useState<{
    id: string;
    rows: { school: string; name: string; done: number }[];
  } | null>(null);
  const [queued] = useState(writeQueue);
  // Bảng 12.4: giáo trình do Học vụ quản (Admin thay khi cần); giáo viên, Vận hành chỉ xem.
  const canEdit = account.status === 'in' && (account.me.user.academic || account.me.user.sysAdmin);

  useEffect(() => {
    if (!lib) return;
    void lib.curricula().then(
      (cs) => {
        setError(null);
        // Giáo trình vừa tạo trong lúc đang tải (tải chậm) vẫn giữ: gộp, không ghi đè.
        setList((l) => [...cs, ...(l ?? []).filter((c) => !cs.some((x) => x.id === c.id))]);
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
    if (gt) history.replaceState(history.state, '', `#/giao-trinh?gt=${gt}&muc=${selText(s)}`);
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

  /** Bản đang dùng của một tài nguyên (theo mã dòng bài). */
  const itemOf = (ref: string | undefined) => (ref ? (cur?.items[ref] ?? null) : null);

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  /** Ghi giáo trình đang mở; hiện ngay, lỗi thì trả lại bản cũ. `added`: mục vừa chọn (để hiện tên ngay). */
  const save = (patch: Partial<Draft>, added: Record<string, LessonItem> = {}) =>
    run(async () => {
      if (!cur || !list) return;
      const old = list;
      const next: Draft = {
        name: cur.name,
        code: cur.code,
        units: cur.units,
        milestones: cur.milestones,
        ...patch,
      };
      const items = { ...cur.items, ...added };
      setList(list.map((c) => (c.id === cur.id ? { ...c, ...next, items } : c)));
      // Chỉ lần ghi mới nhất được cập nhật lại màn hình.
      try {
        const { value, newest } = await queued(() => lib.saveCurriculum({ id: cur.id, ...next }));
        if (newest) setList((l) => l?.map((c) => (c.id === value.id ? value : c)) ?? l);
      } catch (e) {
        setList(old);
        throw e;
      }
    });
  const setUnits = (units: CUnit[], added: Record<string, LessonItem> = {}) =>
    cur
      ? save(
          { units, milestones: cur.milestones.filter((x) => units.some((u) => u.id === x.after)) },
          added,
        )
      : Promise.resolve();
  const setUnit = (ui: number, patch: Partial<CUnit>) =>
    cur && void setUnits(cur.units.map((u, i) => (i === ui ? { ...u, ...patch } : u)));
  const setLesson = (
    ui: number,
    li: number,
    patch: Partial<CLesson>,
    added: Record<string, LessonItem> = {},
  ) =>
    cur &&
    void setUnits(
      cur.units.map((u, i) =>
        i === ui
          ? { ...u, lessons: u.lessons.map((k, j) => (j === li ? { ...k, ...patch } : k)) }
          : u,
      ),
      added,
    );
  /** Đặt Nội dung của Unit (`li` null) hoặc lesson; trống thì bỏ. */
  const setBody = (ui: number, li: number | null, html: string) => {
    const old = li === null ? cur?.units[ui].body : cur?.units[ui].lessons[li].body;
    if (html === (old ?? '')) return;
    if (li === null) setUnit(ui, { body: html || undefined });
    else setLesson(ui, li, { body: html || undefined });
  };
  /** Đặt Lesson Plan của Unit (`li` null) hoặc lesson; trống thì bỏ. */
  const setPlan = (ui: number, li: number | null, html: string) => {
    const old = li === null ? cur?.units[ui].plan : cur?.units[ui].lessons[li].plan;
    if (html === (old ?? '')) return;
    if (li === null) setUnit(ui, { plan: html || undefined });
    else setLesson(ui, li, { plan: html || undefined });
  };
  const initLeaf = (ui: number, li: number | null) =>
    li === null ? setUnit(ui, { ready: true }) : setLesson(ui, li, { ready: true });
  /** Gỡ Bài giảng = xóa nội dung và bài giảng; hỏi kèm số buổi bị ảnh hưởng. */
  const dropLeaf = (ui: number, li: number | null) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      const k = li === null ? null : u.lessons[li];
      const id = k ? k.id : unitEntryId(u.id);
      const name = k ? k.name : u.name;
      const items = (k ?? u).items.length;
      const use = await lib.curriculumUse(cur.id).catch(() => null);
      const n = use?.[id] ?? 0;
      const r = await confirmDialog({
        title: `Gỡ Bài giảng của "${name}"?`,
        body: [
          `Sẽ xóa Thông tin (Nội dung buổi học, Lesson Plan) và ${items} mục bài giảng.`,
          n
            ? `${n} lượt buổi đã thêm mục này (đã dạy hoặc đã lên lịch) mất tài nguyên gắn vào; giáo viên phải tự tìm lại tài nguyên để dùng.`
            : '',
          'Tài nguyên trong thư viện giữ nguyên. Không hoàn tác được.',
        ]
          .filter(Boolean)
          .join(' '),
        confirmLabel: 'Gỡ Bài giảng',
        danger: true,
      });
      if (!r.ok) return;
      const clear = { ready: undefined, body: undefined, plan: undefined, items: [] };
      if (li === null) setUnit(ui, clear);
      else setLesson(ui, li, clear);
    });
  /** Đặt danh sách nội dung của Unit (`li` null) hoặc của lesson. */
  const setItems = (
    ui: number,
    li: number | null,
    items: string[],
    added: Record<string, LessonItem> = {},
  ) =>
    li === null
      ? cur &&
        void setUnits(
          cur.units.map((u, i) => (i === ui ? { ...u, items } : u)),
          added,
        )
      : setLesson(ui, li, { items }, added);
  /** Đặt / bỏ mốc giữa hoặc cuối kỳ ngay sau unit `after`. */
  const setMilestone = (after: string, kind: CMilestone['kind'] | '') =>
    cur &&
    void save({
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
      const r = await askCodeName('Mã và tên giáo trình', cur.code, cur.name, 'Lưu');
      if (r) await save(r);
    });
  /** "n buổi đã thêm … giữ tài nguyên" cho hộp xóa. */
  const usage = async (lessons: CLesson[]) => {
    const use = cur ? await lib.curriculumUse(cur.id).catch(() => null) : null;
    const n = use ? lessons.reduce((sum, k) => sum + (use[k.id] ?? 0), 0) : 0;
    return n
      ? `${n} lượt buổi đã thêm lesson: buổi giữ tài nguyên và báo cáo, ghi "Lesson không còn".`
      : '';
  };
  const confirmRemove = async (title: string, lessons: CLesson[], what: string) =>
    (
      await confirmDialog({
        title,
        body: [what, await usage(lessons), 'Tài nguyên trong thư viện giữ nguyên.']
          .filter(Boolean)
          .join(' '),
        confirmLabel: 'Xóa',
        danger: true,
      })
    ).ok;
  const removeCur = () =>
    run(async () => {
      if (!cur) return;
      const lessons = allEntries(cur);
      if (
        !(await confirmRemove(
          `Xóa giáo trình "${cur.name}"?`,
          lessons,
          'Giáo trình bị xóa hẳn, không khôi phục được.',
        ))
      )
        return;
      await lib.deleteCurriculum(cur.id);
      setList((l) => l?.filter((c) => c.id !== cur.id) ?? l);
      setOpenId(null);
    });
  const addUnit = () =>
    run(async () => {
      if (!cur) return;
      const n = cur.units.length + 1;
      const r = await askCodeName('Unit mới', `${cur.code}-${n}`, `Unit ${n}`, 'Thêm');
      if (!r) return;
      const uid = newId('u');
      select({ k: 'unit', uid });
      await setUnits([...cur.units, { id: uid, ...r, quota: 6, items: [], lessons: [] }]);
    });
  const renameUnit = (ui: number) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      const r = await askCodeName('Mã và tên Unit', u.code, u.name, 'Lưu');
      if (r) setUnit(ui, r);
    });
  const removeUnit = (ui: number) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      if (
        await confirmRemove(
          `Xóa Unit "${u.name}"?`,
          unitEntries(u),
          `Unit, ${u.items.length} mục riêng và ${u.lessons.length} lesson trong đó bị xóa.`,
        )
      )
        await setUnits(cur.units.filter((_, i) => i !== ui));
    });
  const addLesson = (ui: number) =>
    run(async () => {
      if (!cur) return;
      const u = cur.units[ui];
      const n = u.lessons.length + 1;
      const r = await askCodeName('Lesson mới', `${u.code}-${n}`, '', 'Thêm');
      if (!r) return;
      select({ k: 'lesson', uid: u.id, li: u.lessons.length });
      await setUnits(
        cur.units.map((x, i) =>
          i === ui ? { ...x, lessons: [...x.lessons, { id: newId('ls'), ...r, items: [] }] } : x,
        ),
      );
    });
  const renameLesson = (ui: number, li: number) =>
    run(async () => {
      if (!cur) return;
      const k = cur.units[ui].lessons[li];
      const r = await askCodeName('Mã và tên lesson', k.code, k.name, 'Lưu');
      if (r) setLesson(ui, li, r);
    });
  const removeLesson = (ui: number, li: number) =>
    run(async () => {
      if (!cur) return;
      const k = cur.units[ui].lessons[li];
      if (await confirmRemove(`Xóa lesson "${k.name}"?`, [k], 'Lesson bị xóa khỏi Unit.'))
        await setUnits(
          cur.units.map((x, i) =>
            i === ui ? { ...x, lessons: x.lessons.filter((_, j) => j !== li) } : x,
          ),
        );
    });
  const removeItem = (ui: number, li: number | null, ref: string) =>
    run(async () => {
      if (!cur) return;
      const list = li === null ? cur.units[ui].items : cur.units[ui].lessons[li].items;
      const r = await confirmDialog({
        title: `Gỡ "${itemOf(ref)?.title ?? 'mục'}" khỏi ${li === null ? 'Unit' : 'lesson'}?`,
        body: `Mục mất ở mọi buổi đã thêm ${li === null ? 'Unit' : 'lesson'} này, kể cả buổi đã dạy. Tài nguyên không bị xóa.`,
        confirmLabel: 'Gỡ',
        danger: true,
      });
      if (r.ok)
        setItems(
          ui,
          li,
          list.filter((x) => x !== ref),
        );
    });
  const moveUnit = (from: number, to: number) => cur && void setUnits(move(cur.units, from, to));
  const moveLesson = (ui: number, from: number, toUi: number, to: number) => {
    if (!cur) return;
    const units = cur.units.map((u) => ({ ...u, lessons: u.lessons.slice() }));
    const [k] = units[ui].lessons.splice(from, 1);
    const dest = units[toUi].lessons;
    dest.splice(Math.max(0, Math.min(to, dest.length)), 0, k);
    void setUnits(units);
  };

  const dragProps = (d: Drag) =>
    canEdit
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.stopPropagation();
            e.dataTransfer.setData('application/x-sc-curriculum', JSON.stringify(d));
            e.dataTransfer.effectAllowed = 'move';
            setDrag(d);
          },
          onDragEnd: () => setDrag(null),
        }
      : {};
  const dropOn = (ui: number, li: number | null) =>
    canEdit
      ? {
          onDragOver: (e: DragEvent) => {
            if (drag && (li === null || drag.kind === 'lesson')) e.preventDefault();
          },
          onDrop: (e: DragEvent) => {
            if (!drag || (li !== null && drag.kind !== 'lesson')) return;
            e.preventDefault();
            e.stopPropagation();
            const d = drag;
            setDrag(null);
            if (d.kind === 'unit') moveUnit(d.ui, ui);
            else moveLesson(d.ui, d.li, ui, li ?? cur?.units[ui].lessons.length ?? 0);
          },
        }
      : {};

  const unitIndex = sel.k === 'gt' ? -1 : (cur?.units.findIndex((u) => u.id === sel.uid) ?? -1);

  /** Nút "Xem" của một tài nguyên (0.12.168: bài app, Storyline vẫn mở màn dạy, nhưng nút đề "Xem"). */
  const openButton = (it: LessonItem | null) => {
    const play = !it || it.kind === 'course' || it.kind === 'storyline';
    return (
      <button
        type="button"
        className="ui-btn ui-btn--line"
        disabled={!it}
        title={it ? undefined : 'Lesson chưa có tài nguyên dùng được'}
        onClick={() => it && (play ? teach(it) : void viewItem(it.id))}
      >
        Xem
      </button>
    );
  };

  const usersList = (testId: string) =>
    canEdit && (
      <div data-testid={testId}>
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
    );

  /** Danh sách nội dung của Unit (`li` null) hoặc lesson, kèm Dạy / Xem, đổi chỗ, gỡ. */
  const itemsList = (ui: number, li: number | null, items: string[], testId: string) => (
    <>
      {!items.length && (
        <p className="acc-muted">
          {li === null ? 'Unit chưa có nội dung.' : 'Lesson chưa có tài nguyên.'}
        </p>
      )}
      <ul className="ops-list" data-testid={testId}>
        {items.map((ref, i) => {
          const it = itemOf(ref);
          return (
            <li
              key={ref}
              className={i ? 'gt-row gt-row--sub' : 'gt-row'}
              data-testid={`${testId}-item`}
              {...(canEdit
                ? {
                    draggable: true,
                    onDragStart: (e: DragEvent) => {
                      e.dataTransfer.setData('text/plain', ref);
                      e.dataTransfer.effectAllowed = 'move';
                      setDragRes({ ui, li, i });
                    },
                    onDragEnd: () => setDragRes(null),
                    onDragOver: (e: DragEvent) => {
                      if (dragRes && dragRes.ui === ui && dragRes.li === li) e.preventDefault();
                    },
                    onDrop: (e: DragEvent) => {
                      if (!dragRes || dragRes.ui !== ui || dragRes.li !== li) return;
                      e.preventDefault();
                      const from = dragRes.i;
                      setDragRes(null);
                      setItems(ui, li, move(items, from, i));
                    },
                  }
                : {})}
            >
              {canEdit && (
                <span
                  className="gt-grip"
                  data-testid="gt-grip"
                  aria-hidden="true"
                  title="Kéo để đổi chỗ"
                >
                  <Icon name="grip" />
                </span>
              )}
              <ResourceLine
                kind={it?.kind}
                title={it?.title ?? 'Mục không còn'}
                by={it?.ownerName}
                byId={it?.ownerId}
              />
              <span className="gt-acts">
                {openButton(it)}
                {canEdit && (
                  <>
                    <IconButton
                      icon="close"
                      label={`Gỡ ${it?.title ?? 'mục'} khỏi ${li === null ? 'Unit' : 'lesson'}`}
                      onClick={() => void removeItem(ui, li, ref)}
                    />
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
  /** Đầu một khối của trang chi tiết: tiêu đề bên trái, nút bên phải. */
  const sectionHead = (title: string, action?: React.ReactNode) => (
    <div className="gt-sec">
      <h3 className="acc-h3">{title}</h3>
      {action}
    </div>
  );
  const addContentButton = (ui: number, li: number | null, primary: boolean, testId: string) =>
    canEdit && (
      <button
        type="button"
        className={primary ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
        data-testid={testId}
        onClick={() => setPicking({ ui, li })}
      >
        + Nội dung
      </button>
    );

  const pickList = picking
    ? picking.li === null
      ? cur?.units[picking.ui].items
      : cur?.units[picking.ui].lessons[picking.li].items
    : undefined;
  const pickTitle = picking
    ? picking.li === null
      ? cur?.units[picking.ui]
      : cur?.units[picking.ui].lessons[picking.li]
    : undefined;

  return (
    <Shell title="Giáo trình">
      {canEdit && <CurriculaTabs running={false} />}
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      {list === null && <p className="acc-muted">Đang tải…</p>}
      {list?.length === 0 && !error && (
        <p className="acc-muted">
          {canEdit ? 'Chưa có giáo trình nào.' : 'Chưa lớp nào của bạn được gán giáo trình.'}
        </p>
      )}
      {(canEdit || !!list?.length) && (
        <div className="gt-bar">
          {!!list?.length && (
            <select
              className="ui-input gt-select"
              aria-label="Giáo trình"
              data-testid="gt-select"
              value={cur?.id ?? ''}
              onChange={(e) => {
                setOpenId(e.target.value);
                setChosen(null);
                history.replaceState(history.state, '', `#/giao-trinh?gt=${e.target.value}`);
              }}
            >
              {list.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {cur && !canEdit && !!cur.classNames?.length && (
            <span className="acc-muted">Lớp {cur.classNames.join(', ')}</span>
          )}
          {cur && canEdit && (
            <MoreMenu label="Thao tác giáo trình" testId="gt-more">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="gt-rename"
                onClick={() => void renameCur()}
              >
                Đổi mã, tên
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
                data-testid="gt-delete"
                onClick={() => void removeCur()}
              >
                Xóa giáo trình
              </button>
            </MoreMenu>
          )}
          <span className="gt-bar__fill" />
          {canEdit && (
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => void create()}>
              Giáo trình mới…
            </button>
          )}
        </div>
      )}
      {cur && (
        <section className="acc-card" aria-label={`Giáo trình ${cur.name}`} data-testid="gt">
          <div className="gt-two">
            <CurriculumTree
              key={cur.id}
              cur={cur}
              sel={sel}
              onSelect={(s) => select(s)}
              onAddUnit={canEdit ? () => void addUnit() : undefined}
              onAddLesson={canEdit ? (ui) => void addLesson(ui) : undefined}
              onMoveUnit={canEdit ? moveUnit : undefined}
              onMoveLesson={canEdit ? moveLesson : undefined}
            />
            <div className="gt-pane" data-testid="gt-pane">
              {(sel.k === 'gt' || unitIndex < 0) && (
                <div className="acc-group gt-detail" data-testid="gt-info">
                  <h2 className="acc-h2">
                    <span className="acc-muted">{cur.code}</span> {cur.name}
                  </h2>
                  <dl className="ops-kv">
                    <dt>Mã</dt>
                    <dd>{cur.code || 'chưa có'}</dd>
                    <dt>Cấu trúc</dt>
                    <dd>
                      {cur.units.length} Unit ·{' '}
                      {cur.units.reduce((n, x) => n + x.lessons.length, 0)} lesson
                    </dd>
                    {!canEdit && !!cur.classNames?.length && (
                      <>
                        <dt>Lớp của bạn</dt>
                        <dd>{cur.classNames.join(', ')}</dd>
                      </>
                    )}
                  </dl>
                  {usersList('gt-users-list')}
                  {cur.units.length === 0 && <p className="acc-muted">Chưa có Unit nào.</p>}
                </div>
              )}
              {sel.k === 'unit' &&
                unitIndex >= 0 &&
                [cur.units[unitIndex]].map((u) => {
                  const ui = unitIndex;
                  const group = u.lessons.length > 0;
                  const quotaEl = canEdit ? (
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
                          if (n !== (u.quota ?? 0))
                            setUnit(ui, {
                              quota: Number.isInteger(n) && n >= 1 && n <= 20 ? n : null,
                            });
                        }}
                      />
                      <span className="acc-muted">buổi</span>
                    </label>
                  ) : (
                    <span className="acc-muted" data-testid="gt-quota">
                      {u.quota ? `Định mức ${u.quota} buổi` : 'Chưa đặt định mức'}
                    </span>
                  );
                  const milestoneEl = canEdit ? (
                    <label className="acc-inline">
                      <span className="acc-muted">Mốc sau {u.name}</span>
                      <select
                        className="ui-input"
                        aria-label={`Mốc kỳ sau ${u.name}`}
                        value={cur.milestones.find((m) => m.after === u.id)?.kind ?? ''}
                        onChange={(e) =>
                          setMilestone(u.id, e.target.value as CMilestone['kind'] | '')
                        }
                      >
                        <option value="">Không có mốc</option>
                        <option value="mid">Mốc giữa kỳ</option>
                        <option value="final">Mốc cuối kỳ</option>
                      </select>
                    </label>
                  ) : null;
                  return (
                    <div
                      key={u.id}
                      className="acc-group gt-unit"
                      data-testid="gt-unit"
                      aria-label={u.name}
                      {...dropOn(ui, null)}
                    >
                      <p className="ops-crumbs">
                        <button
                          type="button"
                          className="acc-link"
                          onClick={() => select({ k: 'gt' })}
                        >
                          {cur.name}
                        </button>
                        <span aria-hidden="true">›</span>
                        <span>{u.code}</span>
                      </p>
                      <div
                        className="acc-row acc-row--between"
                        {...dragProps({ kind: 'unit', ui })}
                      >
                        <h3 className="acc-h2">
                          <span className="acc-muted">{u.code}</span> · {u.name}
                        </h3>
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
                              label={`Đổi mã, tên ${u.name}`}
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
                      {group ? (
                        <>
                          <div className="gt-meta">
                            {quotaEl}
                            {milestoneEl}
                          </div>
                          {sectionHead(
                            `Lesson (${u.lessons.length})`,
                            canEdit && (
                              <button
                                type="button"
                                className="ui-btn ui-btn--line"
                                data-testid="gt-add-lesson"
                                onClick={() => void addLesson(ui)}
                              >
                                + Lesson…
                              </button>
                            ),
                          )}
                          <ol className="gt-lessons">
                            {u.lessons.map((k, li) => (
                              <li
                                key={k.id}
                                className="gt-lesson"
                                data-testid="gt-lesson"
                                data-id={k.id}
                                {...dragProps({ kind: 'lesson', ui, li })}
                                {...dropOn(ui, li)}
                              >
                                <span className="gt-lesson__code" data-testid="gt-code">
                                  {k.code}
                                </span>
                                <button
                                  type="button"
                                  className="gt-lesson__name"
                                  data-testid="gt-lesson-open"
                                  title={k.name}
                                  onClick={() => select({ k: 'lesson', uid: u.id, li })}
                                >
                                  <span>{k.name}</span>
                                  {k.items.some((r) => !itemOf(r)) && (
                                    <span className="acc-warn" data-testid="gt-missing">
                                      {' '}
                                      · có mục không còn trong thư viện
                                    </span>
                                  )}
                                </button>
                                <span className="gt-lesson__count acc-muted">
                                  {k.ready ? `${k.items.length} mục` : 'chưa khởi tạo'}
                                </span>
                                <span className="gt-acts gt-acts--row">
                                  {k.ready && openButton(itemOf(k.items[0]))}
                                  {canEdit && (
                                    <>
                                      <IconButton
                                        icon="up"
                                        label={`Đưa ${k.name} lên`}
                                        disabled={li === 0}
                                        onClick={() => moveLesson(ui, li, ui, li - 1)}
                                      />
                                      <IconButton
                                        icon="down"
                                        label={`Đưa ${k.name} xuống`}
                                        disabled={li === u.lessons.length - 1}
                                        onClick={() => moveLesson(ui, li, ui, li + 1)}
                                      />
                                      <IconButton
                                        icon="close"
                                        label={`Xóa lesson ${k.name}`}
                                        onClick={() => void removeLesson(ui, li)}
                                      />
                                    </>
                                  )}
                                </span>
                              </li>
                            ))}
                          </ol>
                          <p className="acc-muted">
                            Unit có lesson là nhóm: nội dung và bài giảng nằm ở từng lesson. Muốn
                            dạy thẳng Unit thì xóa hết lesson trước.
                          </p>
                        </>
                      ) : (
                        <LeafPane
                          key={u.id}
                          ready={!!u.ready}
                          canEdit={canEdit}
                          body={u.body ?? ''}
                          plan={u.plan ?? ''}
                          lead={
                            <>
                              {u.ready && quotaEl}
                              {milestoneEl}
                            </>
                          }
                          hint="Mục này chưa có nội dung giảng dạy. Khởi tạo Bài giảng để soạn Nội dung và Bài giảng, hoặc bấm + ở hàng Unit để chia thành lesson."
                          lecture={
                            <>
                              {sectionHead(
                                `Bài giảng (${u.items.length} mục)`,
                                addContentButton(ui, null, true, 'gt-unit-set-add'),
                              )}
                              {itemsList(ui, null, u.items, 'gt-unit-set')}
                            </>
                          }
                          onInit={() => initLeaf(ui, null)}
                          onRemove={() => void dropLeaf(ui, null)}
                          onBody={(html) => setBody(ui, null, html)}
                          onPlan={(html) => setPlan(ui, null, html)}
                        />
                      )}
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
              {sel.k === 'lesson' &&
                unitIndex >= 0 &&
                [cur.units[unitIndex].lessons[sel.li]].map((k) => {
                  const ui = unitIndex;
                  const li = sel.li;
                  const u = cur.units[ui];
                  return (
                    <div key={k.id} className="acc-group gt-detail" data-testid="gt-lesson-detail">
                      <p className="ops-crumbs" data-testid="gt-crumbs">
                        <button
                          type="button"
                          className="acc-link"
                          onClick={() => select({ k: 'gt' })}
                        >
                          {cur.name}
                        </button>
                        <span aria-hidden="true">›</span>
                        <button
                          type="button"
                          className="acc-link"
                          onClick={() => select({ k: 'unit', uid: u.id })}
                        >
                          {u.name}
                        </button>
                        <span aria-hidden="true">›</span>
                        <span>{k.code}</span>
                      </p>
                      <div className="acc-row acc-row--between">
                        <h3 className="acc-h2">
                          <span data-testid="gt-detail-code">{k.code}</span> · {k.name}
                        </h3>
                        {canEdit && (
                          <IconButton
                            icon="edit"
                            label="Đổi mã, tên lesson"
                            data-testid="gt-lesson-rename"
                            onClick={() => void renameLesson(ui, li)}
                          />
                        )}
                      </div>
                      <LeafPane
                        key={k.id}
                        ready={!!k.ready}
                        canEdit={canEdit}
                        body={k.body ?? ''}
                        plan={k.plan ?? ''}
                        hint="Mục này chưa có nội dung giảng dạy. Khởi tạo Bài giảng để soạn Nội dung và Bài giảng."
                        lecture={
                          <>
                            {sectionHead(
                              `Bài giảng (${k.items.length} mục)`,
                              addContentButton(ui, li, true, 'gt-set-add'),
                            )}
                            {itemsList(ui, li, k.items, 'gt-set')}
                          </>
                        }
                        onInit={() => initLeaf(ui, li)}
                        onRemove={() => void dropLeaf(ui, li)}
                        onBody={(html) => setBody(ui, li, html)}
                        onPlan={(html) => setPlan(ui, li, html)}
                      />
                    </div>
                  );
                })}
            </div>
          </div>
        </section>
      )}
      {picking && cur && pickList && pickTitle && (
        <LessonPicker
          lib={lib}
          have={pickList}
          context={[pickTitle.code, pickTitle.name].filter(Boolean).join(' · ')}
          onClose={() => setPicking(null)}
          onPick={(picked) => {
            const added: Record<string, LessonItem> = {};
            for (const x of picked)
              added[x.originId ?? x.id] = {
                id: x.id,
                title: x.title,
                kind: x.kind,
                rev: x.rev,
              };
            setItems(
              picking.ui,
              picking.li,
              [...new Set([...pickList, ...Object.keys(added)])],
              added,
            );
          }}
        />
      )}
    </Shell>
  );
}
