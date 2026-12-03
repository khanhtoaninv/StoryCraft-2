// Phần dùng trong trang Thư viện: nút khóa, ngăn xem (kèm set), chọn mục cha / con, gắn tag, tạo bài app.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { newCourse, RATIOS } from '../core/courseOps';
import type { Me } from '../core/apiClient';
import { type LibApi, type MyItem, type SetBrief, type SetInfo } from '../core/serverLib';
import type { Ratio } from '../core/types';
import { DEFAULT_THEME } from '../lecture/theme';
import { systemTheme } from './systemTheme';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { clientId, setWhere, storage } from './ctx';
import { lockState, ownsEntry, toggleLock, type LibEntry } from './libActions';
import { Drawer, Empty } from './OpsKit';
import { PendingBanner } from './PendingBanner';
import { guard, resourceHash } from './resourceActions';
import { ResourceLine } from './ResourceLine';
import { ReviewPreview } from './ReviewPreview';

/** Icon khóa của một mục: bấm được (chủ mục, Học vụ) hoặc chỉ để xem. */
export function LockButton({
  lib,
  me,
  item,
  onChanged,
  card,
}: {
  lib: LibApi;
  me: Me | null;
  item: LibEntry;
  onChanged: () => void;
  /** Trên thẻ / hàng (0.12.172): luôn khóa đóng; chỉ chủ mục có nút đổi, Học vụ / Admin đổi ở trang chi tiết. */
  card?: boolean;
}) {
  const base = lockState(me, item);
  const own = !!me && !item.system && ownsEntry(me, item);
  const cardState = card && {
    ...base,
    button: own && base.button,
    icon: item.visibility === 'curriculum' ? ('book' as const) : ('lock' as const),
  };
  // 0.12.171: mục công khai của người khác chỉ xem được: khóa đóng (chỉ đọc với người xem).
  const readOnlyShared = !base.button && item.visibility === 'public';
  const s = cardState
    ? cardState.button
      ? cardState
      : { ...cardState, label: `${base.label.split('. ')[0]}. Chỉ xem, không sửa được` }
    : readOnlyShared
      ? { ...base, icon: 'lock' as const, label: `${base.label}. Chỉ xem, không sửa được` }
      : base;
  const data = { 'data-testid': 'lib-lock', 'data-state': s.icon };
  if (!s.button)
    return (
      <span className="lib-lock" role="img" aria-label={s.label} title={s.label} {...data}>
        <Icon name={s.icon} size={20} />
      </span>
    );
  return (
    <button
      type="button"
      className="lib-lock lib-lock--btn"
      aria-label={s.label}
      title={s.label}
      {...data}
      onClick={() =>
        void guard(async () => {
          if (await toggleLock(lib, me, item)) onChanged();
        })
      }
    >
      <Icon name={s.icon} size={20} />
    </button>
  );
}

export function Tags({ tags, onPick }: { tags: string[]; onPick: (t: string) => void }) {
  return (
    <>
      {tags.map((t) => (
        <button
          key={t}
          type="button"
          className="lib-tag"
          data-testid="lib-tag"
          onClick={() => onPick(t)}
        >
          #{t}
        </button>
      ))}
    </>
  );
}

const Grip = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[3, 8, 13].flatMap((y) =>
      [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
    )}
  </svg>
);

/** Set: mục cha ở trên, mục con thụt vào; bấm để xem; chủ kéo (hoặc phím lên, xuống) xếp thứ tự; ✕ gỡ con, ✕ trên cha giải tán set. */
export function SetTree({
  lib,
  item,
  set,
  setSet,
  own,
  current,
  onPick,
  onChanged,
  bare,
}: {
  lib: LibApi;
  item: Pick<SetBrief, 'id' | 'originId' | 'kind' | 'title' | 'visibility'> & {
    ownerName?: string | null;
    ownerId?: string | null;
  };
  set: SetInfo;
  setSet: (f: (s: SetInfo | null) => SetInfo | null) => void;
  /** Chủ mục: kéo xếp, ✕ gỡ / giải tán. Không phải chủ (hoặc chỉ xem): chỉ bấm để xem. */
  own: boolean;
  /** Không tiêu đề "Set" và không đường ngăn (dùng trong hộp nổi có tiêu đề riêng). */
  bare?: boolean;
  /** Mục đang xem trong cây. */
  current: string;
  onPick: (id: string) => void;
  onChanged: () => void;
}) {
  const dragged = useRef<string | null>(null);
  const kids = set.children;
  if (!kids.length) return null;
  const list: (Pick<SetBrief, 'id' | 'originId' | 'kind' | 'title' | 'ownerName' | 'visibility'> & {
    ownerId?: string | null;
  })[] = [{ ...item, ownerName: '' }, ...kids];
  const save = (order: string[]) =>
    void guard(async () => {
      await lib.setChildren(item.id, order, clientId());
      onChanged();
    });
  /** Chuyển mục con tới vị trí `to` trong danh sách mục con. */
  const move = (origin: string, to: number) => {
    const order = kids.map((k) => k.originId).filter((o) => o !== origin);
    order.splice(Math.max(0, Math.min(to, order.length)), 0, origin);
    setSet((s) =>
      s ? { ...s, children: order.map((o) => kids.find((k) => k.originId === o)!) } : s,
    );
    save(order);
  };
  /** ✕ trên mục cha: giải tán set (các mục con vẫn còn, thành tài nguyên đơn). */
  const dissolve = () =>
    void guard(async () => {
      const r = await confirmDialog({
        title: `Giải tán set của "${item.title}"?`,
        body: `${kids.length} mục con vẫn còn trong Thư viện, chỉ mất liên kết với mục cha. Không xóa mục nào.`,
        confirmLabel: 'Giải tán',
        danger: true,
      });
      if (!r.ok) return;
      await lib.setChildren(item.id, [], clientId());
      onChanged();
    });
  return (
    <section
      className={bare ? 'lib-setbox lib-setbox--bare' : 'lib-setbox'}
      data-testid="lib-setbox"
    >
      {!bare && <h3 className="acc-h3">Set</h3>}
      <ul className="lib-set lib-set--tree" data-testid="lib-set">
        {list.map((x, i) => {
          const movable = own && i > 0;
          const by = i === 0 ? item.ownerName : x.ownerName;
          return (
            <li
              key={x.id}
              draggable={movable}
              onDragStart={() => (dragged.current = x.originId)}
              onDragOver={(e) => movable && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragged.current;
                dragged.current = null;
                if (movable && from && from !== x.originId) move(from, i - 1);
              }}
              data-testid="lib-set-row"
            >
              {i > 0 && (
                <span className="lib-grip-slot">
                  {movable && (
                    <button
                      type="button"
                      className="lib-grip"
                      aria-label={`Đổi thứ tự: ${x.title}`}
                      onKeyDown={(e) => {
                        const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                        if (!step) return;
                        e.preventDefault();
                        move(x.originId, i - 1 + step);
                      }}
                    >
                      <Grip />
                    </button>
                  )}
                </span>
              )}
              <span className="lib-set__card">
                <button
                  type="button"
                  className={i === 0 ? 'lib-set__item lib-set__item--parent' : 'lib-set__item'}
                  aria-current={x.id === current ? 'true' : undefined}
                  onClick={() => onPick(x.id)}
                >
                  <ResourceLine
                    kind={x.kind}
                    title={x.title}
                    by={by}
                    byId={x.ownerId}
                    extra={x.visibility === 'private' ? 'đang khóa' : undefined}
                  />
                </button>
                {own && (
                  <button
                    type="button"
                    className="lib-set__x"
                    aria-label={i === 0 ? `Giải tán set: ${x.title}` : `Gỡ khỏi set: ${x.title}`}
                    onClick={() =>
                      i === 0
                        ? dissolve()
                        : save(kids.map((k) => k.originId).filter((o) => o !== x.originId))
                    }
                  >
                    ✕
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Ngăn xem: ô xem thử, tag, set (mục cha / con), "Dùng cho buổi", "Chi tiết". */
export function LibDrawer({
  lib,
  me,
  item,
  rev,
  onClose,
  onOpen,
  onTag,
  onChanged,
  onAddChild,
  onUse,
  readOnly,
  intro,
  footer,
}: {
  lib: LibApi;
  me: Me | null;
  item: LibEntry;
  /** Đổi sau mỗi lần dữ liệu thư viện đổi (đọc lại set). */
  rev: number;
  onClose: () => void;
  /** Mở ngăn của mục khác (mục cha). */
  onOpen: (id: string) => void;
  onTag: (t: string) => void;
  onChanged: () => void;
  onAddChild: () => void;
  /** Không có: người gọi không dạy lớp nào. */
  onUse?: () => void;
  /** Chỉ xem (trang Kiểm duyệt): không đổi set. */
  readOnly?: boolean;
  /** Dòng thông tin ở đầu ngăn. */
  intro?: ReactNode;
  /** Nút quyết định ở chân ngăn. */
  footer?: ReactNode;
}) {
  const [set, setSet] = useState<SetInfo | null>(null);
  const [classes, setClasses] = useState<number | null>(null);
  const [pick, setPick] = useState(item.id);
  useEffect(() => {
    let stale = false;
    void lib.setOf(item.id).then(
      (s) => !stale && setSet(s),
      () => !stale && setSet({ parent: null, children: [], hidden: 0 }),
    );
    void lib.usage(item.id).then(
      (u) => !stale && setClasses(u.classes.length),
      () => undefined,
    );
    return () => {
      stale = true;
    };
  }, [lib, item.id, rev]);

  const own = !readOnly && ownsEntry(me, item);
  const kids = set?.children ?? [];
  const list: Pick<SetBrief, 'id' | 'originId' | 'kind' | 'title' | 'ownerName' | 'visibility'>[] =
    [{ ...item, ownerName: '' }, ...kids];
  const cur = list.find((x) => x.id === pick) ?? list[0];
  return (
    <Drawer
      title={item.title}
      onClose={onClose}
      testId={readOnly ? 'review-drawer' : 'lib-drawer'}
      footer={footer}
      wide
    >
      {intro}
      {!readOnly && item.pending && (
        <PendingBanner
          lib={lib}
          id={item.id}
          title={item.title}
          editRev={item.editRev ?? 0}
          onDone={onChanged}
        />
      )}
      {!!item.tags?.length && (
        <div className="lib-tagrow">
          <Tags tags={item.tags} onPick={onTag} />
        </div>
      )}
      {set?.parent && (
        <p className="acc-row">
          <span className="acc-muted">Set:</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="lib-drawer-parent"
            onClick={() => onOpen(set.parent!.id)}
          >
            {set.parent.title}
          </button>
        </p>
      )}
      {classes !== null && (
        <p className="acc-muted" data-testid="lib-drawer-usage">
          {classes ? `Đang dùng ở ${classes} lớp` : 'Chưa lớp nào dùng'}
        </p>
      )}
      <div className="lib-preview">
        <ReviewPreview key={cur.id} item={cur} />
      </div>
      {set && (
        <SetTree
          lib={lib}
          item={item}
          set={set}
          setSet={setSet}
          own={own}
          current={cur.id}
          onPick={setPick}
          onChanged={onChanged}
        />
      )}
      {!!set?.hidden && <p className="acc-muted">{set.hidden} mục con đang khóa nên không hiện.</p>}
      {own && !item.hasParent && (
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="lib-add-child"
            onClick={onAddChild}
          >
            + Thêm mục con
          </button>
        </p>
      )}
      <p className="acc-row">
        {onUse && (
          <button type="button" className="ui-btn ui-btn--primary" onClick={onUse}>
            Dùng cho buổi
          </button>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="lib-detail"
          onClick={() => go(resourceHash(cur.id))}
        >
          Chi tiết
        </button>
      </p>
    </Drawer>
  );
}

/** Mỗi dòng bài một mục (bản cao nhất). */
function byOrigin(list: MyItem[]) {
  const out = new Map<string, MyItem>();
  for (const x of list) {
    const had = out.get(x.originId);
    if (!had || x.rev > had.rev) out.set(x.originId, x);
  }
  return [...out.values()];
}

/** Chọn mục con (`child`, chọn nhiều) hoặc mục cha (`parent`, một) trong mục của mình. Lưu ngay khi bấm. */
export function SetPicker({
  lib,
  mode,
  item,
  onClose,
  onChanged,
}: {
  lib: LibApi;
  mode: 'child' | 'parent';
  item: LibEntry;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [mine, setMine] = useState<MyItem[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [list, set] = await Promise.all([lib.mine(), lib.setOf(item.id)]);
    // Bài mới chưa áp dụng chưa vào set được.
    setMine(byOrigin(list.filter((x) => !x.fresh)));
    setChosen(
      mode === 'child'
        ? set.children.map((c) => c.originId)
        : set.parent
          ? [set.parent.originId]
          : [],
    );
  }, [lib, item.id, mode]);
  useEffect(() => {
    void guard(load);
  }, [load]);
  const rows = (mine ?? []).filter(
    (x) =>
      x.originId !== item.originId &&
      (mode === 'child'
        ? !x.allChildren && (!x.hasParent || x.parent?.originId === item.originId)
        : !x.hasParent),
  );
  const toggle = (origin: string) =>
    void guard(async () => {
      const on = chosen.includes(origin);
      setBusy(true);
      try {
        if (mode === 'child')
          await lib.setChildren(
            item.id,
            on ? chosen.filter((o) => o !== origin) : [...chosen, origin],
            clientId(),
          );
        else await lib.setParent(item.id, on ? null : origin, clientId());
        await load();
        onChanged();
      } finally {
        setBusy(false);
      }
    });
  return (
    <Drawer
      title={
        mode === 'child' ? `Thêm mục con cho "${item.title}"` : `"${item.title}" là mục con của…`
      }
      label="Chọn mục của set"
      onClose={onClose}
      testId="lib-set-picker"
    >
      <p className="acc-muted">
        {mode === 'child'
          ? 'Chọn từ tài nguyên của bạn chưa thuộc set nào. Mục đang có con không làm mục con được.'
          : 'Chọn một mục cha trong tài nguyên của bạn. Mục đang là con không làm mục cha được.'}
      </p>
      {mine === null && <p className="acc-muted">Đang tải…</p>}
      {mine && !rows.length && <Empty title="Không còn mục nào chọn được" />}
      <ul className="lib-set">
        {rows.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className="lib-set__item"
              aria-pressed={chosen.includes(x.originId)}
              disabled={busy}
              data-testid="lib-set-choice"
              onClick={() => toggle(x.originId)}
            >
              <ResourceLine
                kind={x.kind}
                title={x.title}
                by={x.ownerName}
                byId={x.ownerId}
                extra={chosen.includes(x.originId) ? 'đã chọn' : undefined}
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="acc-row">
        <button type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
          Xong
        </button>
      </p>
    </Drawer>
  );
}

export const MAX_TAGS = 10;

export function TagDialog({
  lib,
  item,
  onClose,
  onChanged,
}: {
  lib: LibApi;
  item: LibEntry;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [tags, setTags] = useState(item.tags ?? []);
  const [all, setAll] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  useEffect(() => {
    void lib.allTags().then(setAll, () => undefined);
  }, [lib]);
  const save = (next: string[]) =>
    guard(async () => {
      if (next.length > MAX_TAGS) return toast(`Mỗi mục tối đa ${MAX_TAGS} tag.`, 'warn');
      setTags(await lib.setTags(item.id, next));
      setDraft('');
      onChanged();
    });
  return (
    <Drawer title={`Gắn tag: ${item.title}`} label="Gắn tag" onClose={onClose} testId="lib-tags">
      <div className="lib-tagrow">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            className="lib-tag"
            aria-label={`Bỏ tag ${t}`}
            onClick={() => void save(tags.filter((x) => x !== t))}
          >
            #{t} ✕
          </button>
        ))}
        {!tags.length && <span className="acc-muted">Chưa có tag.</span>}
      </div>
      <form
        className="acc-inline"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) void save([...tags, draft]);
        }}
      >
        <input
          className="ui-input"
          aria-label="Tag mới"
          placeholder="Gõ tag mới"
          maxLength={30}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="ui-btn ui-btn--line">
          Thêm
        </button>
      </form>
      {all.some((t) => !tags.includes(t)) && (
        <>
          <p className="acc-muted">Tag đã có (bấm để gắn)</p>
          <div className="lib-tagrow">
            {all
              .filter((t) => !tags.includes(t))
              .map((t) => (
                <button
                  key={t}
                  type="button"
                  className="lib-tag lib-tag--add"
                  onClick={() => void save([...tags, t])}
                >
                  + {t}
                </button>
              ))}
          </div>
        </>
      )}
      <p className="acc-row">
        <button type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
          Xong
        </button>
      </p>
    </Drawer>
  );
}

/** "+ Tạo mới" → Bài app: tên, tỉ lệ rồi mở trình soạn (bài vào "Của tôi", đang khóa). */
export function NewCourseDrawer({
  onClose,
  onMade,
}: {
  onClose: () => void;
  /** Có thì gọi thay cho việc mở trình soạn (tạo ngay trong một buổi). */
  onMade?: (course: { id: string; title: string }) => void | Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [ratio, setRatio] = useState<Ratio>('16:9');
  const [busy, setBusy] = useState(false);
  const create = () =>
    guard(async () => {
      setBusy(true);
      try {
        await setWhere('account');
        const theme = (await systemTheme()) ?? DEFAULT_THEME;
        const course = newCourse(title.trim() || 'Course chưa đặt tên', ratio, theme);
        await storage.save(course);
        if (onMade) await onMade(course);
        else go(`#/c/${encodeURIComponent(course.id)}`);
      } finally {
        setBusy(false);
      }
    });
  return (
    <Drawer title="Tạo bài app" onClose={onClose} testId="lib-new-course">
      <form
        className="lib-form"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <label className="ops-field">
          <span className="ops-field__label">Tên bài</span>
          <input
            className="ui-input"
            aria-label="Tên course mới"
            placeholder="Unit 3 – Animals"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-field__label">Tỉ lệ khung</span>
          <select
            className="ui-input"
            aria-label="Tỉ lệ khung"
            value={ratio}
            onChange={(e) => setRatio(e.target.value as Ratio)}
          >
            {RATIOS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <p className="acc-row">
          <button type="submit" className="ui-btn ui-btn--primary" disabled={busy}>
            Tạo và mở trình soạn
          </button>
        </p>
      </form>
    </Drawer>
  );
}
