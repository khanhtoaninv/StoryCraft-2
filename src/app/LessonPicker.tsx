// "+ Nội dung" của lesson (Học vụ, Admin; kế hoạch GT-6, GT-23, GT-24): chỉ lấy ở "Hệ thống" và "Chung" (ở Chung
// chỉ mục đã được chấp nhận). Tick mục cha thì mục con được tick theo (bỏ lại từng mục được). Mục của người khác
// thêm vào lesson sẽ thành tài nguyên Hệ thống: hộp báo trước. Khung chung `ContentPicker`.
import { useEffect, useState } from 'react';
import type { KhoItem, LibApi } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { ContentPicker, type PickEntry } from './ContentPicker';

type Tab = 'system' | 'public';
const TABS: { id: Tab; label: string }[] = [
  { id: 'system', label: 'Hệ thống' },
  { id: 'public', label: 'Chung' },
];
const originOf = (x: KhoItem) => x.originId ?? x.id;

export function LessonPicker({
  lib,
  have,
  context,
  onPick,
  onClose,
}: {
  lib: LibApi;
  /** Dòng bài đã có trong lesson. */
  have: string[];
  /** Lesson đang thêm (mã, tên). */
  context?: string;
  onPick: (list: KhoItem[]) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>('system');
  const [lists, setLists] = useState<Record<Tab, KhoItem[]> | null>(null);
  const [chosen, setChosen] = useState<KhoItem[]>([]);
  /** Số set đang chờ tải thứ tự: chưa cho bấm thêm. */
  const [sorting, setSorting] = useState(0);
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

  const pool = [...(lists?.system ?? []), ...(lists?.public ?? [])];
  const entryOf = (x: KhoItem): PickEntry => ({
    key: x.id,
    ref: x.id,
    origin: originOf(x),
    kind: x.kind,
    title: x.title,
    by: x.ownerName,
    byId: x.system ? null : x.ownerId,
    at: x.doneAt,
    tags: x.tags ?? [],
    parent: x.parent,
    had: have.includes(originOf(x)),
  });
  const kidsOf = (origin: string) => pool.filter((p) => p.parent?.originId === origin);
  /** Mục con đã tick của set nào còn thiếu mục chưa được chấp nhận. */
  const skipped = chosen.reduce(
    (n, x) => n + (x.allChildren ? Math.max(0, x.allChildren - kidsOf(originOf(x)).length) : 0),
    0,
  );
  const moved = chosen.filter((x) => !x.system).length;

  const toggle = (e: PickEntry) => {
    const x = pool.find((p) => p.id === e.key);
    if (!x) return;
    const kids = kidsOf(originOf(x));
    if (chosen.some((c) => c.id === x.id)) {
      const drop = new Set([x.id, ...kids.map((k) => k.id)]);
      return setChosen((c) => c.filter((y) => !drop.has(y.id)));
    }
    const take = (list: KhoItem[]) =>
      setChosen((c) => [
        ...c,
        ...list.filter((y) => !have.includes(originOf(y)) && !c.some((z) => z.id === y.id)),
      ]);
    // Tick ngay cả cha lẫn con; thứ tự của set tải sau rồi xếp lại tại chỗ.
    take([x, ...kids]);
    if (kids.length < 2) return;
    setSorting((n) => n + 1);
    void lib
      .setOf(x.id)
      .then(
        (s) => {
          const order = s.children.map((k) => k.originId);
          const ids = new Set(kids.map((k) => k.id));
          setChosen((c) => {
            const sorted = c
              .filter((y) => ids.has(y.id))
              .sort((a, b) => order.indexOf(originOf(a)) - order.indexOf(originOf(b)));
            let i = 0;
            return c.map((y) => (ids.has(y.id) ? sorted[i++]! : y));
          });
        },
        () => {}, // không tải được thì giữ thứ tự đang có
      )
      .finally(() => setSorting((n) => n - 1));
  };

  const add = () => {
    const seen = new Set(have);
    onPick(chosen.filter((x) => !seen.has(originOf(x)) && !!seen.add(originOf(x))));
    onClose();
  };

  return (
    <ContentPicker
      title="Thêm nội dung vào lesson"
      context={context}
      testId="lesson-picker"
      tabs={TABS}
      tab={tab}
      onTab={(id) => setTab(id as Tab)}
      tabTest="pick-tab"
      entries={lists ? lists[tab].map(entryOf) : null}
      chosen={chosen.map((x) => ({
        entry: entryOf(x),
        from: x.system ? 'Hệ thống' : 'Chung',
      }))}
      onToggle={toggle}
      notice={
        <>
          {skipped > 0 && (
            <p className="acc-warn" role="status">
              {skipped} mục con chưa được chấp nhận nên không thêm được.
            </p>
          )}
          {moved > 0 && (
            <p className="acc-warn" role="status" data-testid="pick-moved">
              {moved} mục ở Chung sẽ chuyển vào Hệ thống (cả set): rời "Của tôi" của tác giả, tác
              giả không sửa được nữa. Mục đang công khai vẫn công khai.
            </p>
          )}
        </>
      }
      addTest="pick-add"
      busy={sorting > 0}
      onAdd={add}
      onClose={onClose}
    />
  );
}
