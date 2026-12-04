// Màn xem của loại đã chuyển (SPEC §11.8 "Vận hành: màn xem"): gộp hộp "Xem" và trang "Chi tiết". Giữa là bản
// đang dùng, đúng khung dạy; phải là panel ba thẻ Thông tin · Chia sẻ · Nơi dùng (hẹp hơn 1280 thì thu sẵn).
// Thanh đầu: ⋯ · Dùng cho buổi · Sửa · Toàn màn hình.
import { useEffect, useState } from 'react';
import type { Me } from '../core/apiClient';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type FolderInfo,
  type ItemInfo,
  type ItemUsage,
  type LibApi,
  type SetInfo,
  type Visibility,
} from '../core/serverLib';
import { isWebKind } from '../core/draftKit';
import { HashStage } from './HashStage';
import { ReadingGradeBox } from './ReadingGradeBox';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { Shell } from './AccountShell';
import { go, printHash } from './accountRoutes';
import { MediaStage } from './MediaStage';
import { canAuthor } from './ctx';
import { editEntry } from './editEntry';
import { hasMineMe, isManagerMe, submitEntry, trashEntry, withdrawEntry } from './libActions';
import { leaveToPlace, placeCrumbs, TAB_NAME } from './libPlace';
import { LockButton, SetPicker, SetTree } from './LibParts';
import { MoveDialog } from './LibFolders';
import { LibStatusBadge } from './libTabs';
import { ChoiceCards, MoreMenu, Tabs } from './OpsKit';
import { PendingBanner } from './PendingBanner';
import {
  cloneCourse,
  editCourse,
  editItemInfo,
  guard,
  newRevision,
  resourceHash,
} from './resourceActions';
import { ResourceInfoForm } from './ResourceInfo';
import type { Picked } from './ResourcePicker';
import { ScreenHead } from './ScreenHead';
import { ShowScreen } from './ShowScreen';
import { UseForSession } from './UseForSession';
import { WebStage } from './WebStage';
import { useLibPlace } from './useLibPlace';
import { day, size, VISIBILITY_HINT, type LessonPlace } from './resourceText';
import './ops.css';

type PanelTab = 'thong-tin' | 'chia-se' | 'noi-dung';
const WIDE = 1280;

export function ResourceView({
  lib,
  me,
  item,
  usage,
  places,
  reload,
}: {
  lib: LibApi;
  me: Me | null;
  item: ItemInfo;
  usage: ItemUsage | null;
  places: LessonPlace[] | null;
  reload: () => void;
}) {
  const place = useLibPlace(lib, me, item);
  const media =
    item.kind === 'video' ||
    item.kind === 'image' ||
    item.kind === 'reading' ||
    item.kind === 'maptour'
      ? item.kind
      : 'audio';
  /** PDF, Bài app: màn chạy riêng nhúng trong khung. */
  const hashAt = item.kind === 'pdf' ? 'pf' : item.kind === 'course' ? 'play' : null;
  /** Link, HTML: khung xem riêng (trang web, khung chạy bài). */
  const web = isWebKind(item.kind);
  const [tab, setTab] = useState<PanelTab>('thong-tin');
  const [slim, setSlim] = useState(() => window.innerWidth < WIDE);
  const [using, setUsing] = useState<Picked | null>(null);
  /** Đang xem "Toàn màn hình" (tại chỗ, không đổi địa chỉ, không ghi sự kiện học tập). */
  const [full, setFull] = useState(false);
  const [pickVis, setPickVis] = useState<Visibility | ''>('');
  /** Danh sách thư mục khi đang mở hộp "Chuyển vào thư mục". */
  const [moving, setMoving] = useState<FolderInfo[] | null>(null);
  const [adding, setAdding] = useState<'child' | 'parent' | null>(null);
  const [set, setSet] = useState<SetInfo | null>(null);
  /** Đổi sau khi đổi set: đọc lại. */
  const [rev, setRev] = useState(0);
  useEffect(() => {
    let off = false;
    void lib.setOf(item.id).then(
      (s) => !off && setSet(s),
      () => !off && setSet({ parent: null, children: [], hidden: 0 }),
    );
    return () => {
      off = true;
    };
  }, [lib, item.id, rev]);
  const changed = () => {
    setRev((n) => n + 1);
    reload();
  };

  const manager = isManagerMe(me);
  const author = canAuthor(me);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  const mine = !item.system && item.ownerId === me?.user.id && hasMineMe(me);
  const keeper = item.system ? manager : mine;
  const waiting = item.submit === 'wait';
  const visibility: Visibility = item.visibility ?? 'private';
  const entry = { ...item, visibility };
  const chosen: Visibility = pickVis || visibility;
  const sessions = usage?.sessions ?? [];
  const facts = [item.grade, item.topic, item.minutes ? `${item.minutes} phút` : null]
    .filter(Boolean)
    .join(' · ');
  const fresh = !!item.fresh;
  const canUse = teacher && !waiting && item.rejected == null;
  const canMove = keeper && !item.hasParent && place.tab !== 'sys';
  const shelf = place.tab === 'system' ? 'system' : 'mine';
  const isCourse = item.kind === 'course';
  /** Bài app Hệ thống đang dùng: chỉ mở xem trong trình soạn, sửa qua "Bản mới". */
  const viewOnly = isCourse && item.system && !item.fresh && item.libStatus === 'approved';
  const canClone = isCourse && !mine && author;
  const canRev =
    isCourse && keeper && (author || manager) && !waiting && item.libStatus === 'approved';
  /** Khung của mục: một chỗ chọn cho giữa màn và "Toàn màn hình". */
  const stageOf = (onEscape: () => void, key?: string) =>
    hashAt ? (
      <HashStage key={key} at={hashAt} id={item.id} title={item.title} />
    ) : web ? (
      <WebStage key={key} lib={lib} id={item.id} onEscape={onEscape} />
    ) : (
      <MediaStage key={key} lib={lib} id={item.id} kind={media} onEscape={onEscape} />
    );

  const setVisibility = (v: Visibility) =>
    guard(async () => {
      if (v === visibility) return;
      await lib.setVisibility(item.id, v);
      toast(`"${item.title}": ${VISIBILITY_NAME[v]}.`);
      setPickVis('');
      reload();
    });
  const back = () => leaveToPlace(place);
  const move = (folder: string | null) => {
    setMoving(null);
    void guard(async () => {
      await lib.moveToFolder([item.id], folder);
      toast('Đã chuyển.');
      reload();
    });
  };

  const info = (
    <>
      {keeper ? (
        <ResourceInfoForm
          key={`${item.id}:${JSON.stringify([item.url, item.description, item.grade, item.topic, item.minutes, item.tags, item.submit])}`}
          lib={lib}
          item={item}
          noTitle
          inView
          onSaved={reload}
        />
      ) : (
        <>
          <p className={item.description || facts ? undefined : 'acc-muted'} data-testid="res-desc">
            {item.description || facts || 'Chưa có mô tả.'}
          </p>
          {!!item.tags?.length && (
            <p className="acc-muted">{item.tags.map((t) => `#${t}`).join(' ')}</p>
          )}
        </>
      )}
      {item.kind === 'reading' && (
        <div className="rview__block" data-testid="res-grade">
          <h3 className="acc-h3">Đánh giá</h3>
          <ReadingGradeBox
            key={`${item.id}:${item.updatedAt}`}
            lib={lib}
            id={item.id}
            canRun={(keeper || manager) && !(waiting && !manager)}
          />
        </div>
      )}
      {manager && !keeper && item.libStatus === 'approved' && (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="kho-info"
          onClick={() =>
            void guard(async () => {
              if (await editItemInfo(lib, item)) reload();
            })
          }
        >
          Sửa mô tả
        </button>
      )}
      <dl className="ops-kv" data-testid="res-info">
        <dt>Loại</dt>
        <dd>{KIND_NAME[item.kind]}</dd>
        {item.url && (
          <>
            <dt>Địa chỉ</dt>
            <dd className="rview__url" data-testid="res-url">
              {item.url}
            </dd>
          </>
        )}
        <dt>Người tạo</dt>
        <dd>{item.ownerName || 'không rõ'}</dd>
        <dt>Sửa lần cuối</dt>
        <dd>{day(item.updatedAt)}</dd>
        {item.size > 0 && (
          <>
            <dt>Dung lượng</dt>
            <dd>{size(item.size)}</dd>
          </>
        )}
        {!keeper && item.description && facts && (
          <>
            <dt>Khối · chủ đề</dt>
            <dd>{facts}</dd>
          </>
        )}
      </dl>
      {set?.parent && (
        <p className="acc-row">
          <span className="acc-muted">Set:</span>
          <a className="ui-btn ui-btn--line" href={resourceHash(set.parent.id)}>
            {set.parent.title}
          </a>
        </p>
      )}
      {set && (
        <SetTree
          lib={lib}
          item={entry}
          set={set}
          setSet={setSet}
          own={keeper}
          current={item.id}
          onPick={(id) => go(resourceHash(id))}
          onChanged={changed}
        />
      )}
      {!!set?.hidden && <p className="acc-muted">{set.hidden} mục con đang khóa nên không hiện.</p>}
      {keeper && !waiting && !item.hasParent && !fresh && (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="lib-add-child"
          onClick={() => setAdding('child')}
        >
          + Thêm mục con
        </button>
      )}
    </>
  );

  const canSubmit = mine && author && !waiting && !item.hasParent && item.rejected == null;
  const share = fresh ? (
    <div className="rview__block" data-testid="res-visibility">
      <p className="acc-muted">Tài nguyên mới, chưa áp dụng: chỉ bạn thấy, chưa chia sẻ được.</p>
    </div>
  ) : (
    <div className="rview__block" data-testid="res-visibility">
      <h3 className="acc-h3">Đang là</h3>
      <p className="acc-row">
        {(keeper || manager) && <LockButton lib={lib} me={me} item={entry} onChanged={reload} />}
        <b>{VISIBILITY_NAME[visibility]}</b>
      </p>
      <p className="acc-muted">{VISIBILITY_HINT[visibility]}</p>
      {manager && !waiting && (
        <>
          <ChoiceCards
            name="res-visibility"
            legend="Chế độ hiển thị"
            testId="res-vis"
            value={chosen}
            onChange={setPickVis}
            options={(Object.keys(VISIBILITY_NAME) as Visibility[]).map((v) => ({
              value: v,
              label: VISIBILITY_NAME[v],
              hint: VISIBILITY_HINT[v],
              current: v === visibility,
            }))}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="res-vis-apply"
            disabled={chosen === visibility}
            onClick={() => void setVisibility(chosen)}
          >
            {chosen === visibility
              ? 'Đang dùng chế độ này'
              : `Đổi sang "${VISIBILITY_NAME[chosen]}"`}
          </button>
        </>
      )}
      {manager && waiting && (
        <p className="acc-muted" data-testid="res-vis-wait">
          Mục đang chờ duyệt: duyệt hoặc trả lại ở Kiểm duyệt rồi mới đổi được.
        </p>
      )}
      <LibStatusBadge item={item} />
      {canSubmit && (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="res-submit"
          onClick={() =>
            void guard(async () => {
              if (await submitEntry(lib, entry)) reload();
            })
          }
        >
          Trình duyệt
        </button>
      )}
      {mine && waiting && (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() =>
            void guard(async () => {
              if (await withdrawEntry(lib, entry)) reload();
            })
          }
        >
          Rút lại
        </button>
      )}
    </div>
  );

  const uses = (
    <div className="rview__block" data-testid="res-usage">
      <p className="acc-muted">
        Lesson và buổi chỉ trỏ tới mục này: sửa mục thì mọi nơi thấy bản mới.
      </p>
      <h3 className="acc-h3">Lesson của giáo trình ({places?.length ?? '…'})</h3>
      <ul className="ops-uses">
        {(places ?? []).map((p) => (
          <li key={p.key} data-testid="res-lesson">
            <a href={p.href}>{p.text}</a>
            <span className="acc-muted">{p.top ? 'trên cùng' : 'trong lesson'}</span>
          </li>
        ))}
        {places && !places.length && <li className="acc-muted">Chưa lesson nào trỏ tới.</li>}
      </ul>
      <h3 className="acc-h3">Buổi đã thêm ({usage ? sessions.length : '…'})</h3>
      <ul className="ops-uses" data-testid="res-sessions">
        {sessions.map((x) => (
          <li key={`${x.schoolId}:${x.id}`} data-testid="res-session">
            <a href={`#/truong/${x.schoolId}/lop/${x.classId}?buoi=${encodeURIComponent(x.id)}`}>
              {x.klass} · {x.at ? day(x.at) : 'chưa xếp ngày'}
              <span className="acc-muted"> · {x.school}</span>
            </a>
            <span className="acc-muted">
              {x.group === 'curriculum' ? 'theo lesson' : 'thêm vào buổi'}
            </span>
          </li>
        ))}
        {usage && !sessions.length && <li className="acc-muted">Chưa buổi nào thêm mục này.</li>}
      </ul>
      <h3 className="acc-h3">Lớp ({usage?.classes.length ?? '…'})</h3>
      <ul className="ops-uses">
        {(usage?.classes ?? []).map((k, i) => (
          <li key={i}>
            <span>
              {k.name} <span className="acc-muted">· {k.school}</span>
            </span>
          </li>
        ))}
        {usage && !usage.classes.length && <li className="acc-muted">Chưa lớp nào dùng.</li>}
      </ul>
    </div>
  );

  return (
    <Shell
      title={item.title}
      bare
      head={
        <ScreenHead back={back} esc={false} crumbs={placeCrumbs(place)} leaf={item.title} version>
          <span className="shead__acts" data-testid="res-head">
            {(canClone || canRev || (keeper && !waiting)) && (
              <MoreMenu label={`Thao tác khác: ${item.title}`}>
                {canClone && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="kho-clone"
                    onClick={() => void guard(() => cloneCourse(item))}
                  >
                    Nhân bản về Của tôi
                  </button>
                )}
                {canRev && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="res-rev"
                    onClick={() => void guard(() => newRevision(item))}
                  >
                    Bản mới (để sửa)
                  </button>
                )}
                {keeper && !waiting && (
                  <>
                    {!isCourse && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="res-copy"
                        disabled={fresh}
                        onClick={() =>
                          void guard(async () => {
                            const d = await confirmDialog({
                              title: `Nhân bản "${item.title}"?`,
                              body: 'Tạo một bản sao trong Của tôi. Bản gốc không đổi.',
                              confirmLabel: 'Nhân bản',
                              cancelLabel: 'Thôi',
                            });
                            if (!d.ok) return;
                            const made = await lib.copyItem(item.id);
                            toast(`Đã nhân bản "${item.title}".`);
                            go(resourceHash(made.id));
                          })
                        }
                      >
                        Nhân bản
                      </button>
                    )}
                    {canMove && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="res-move"
                        onClick={() => void guard(async () => setMoving(await lib.folders(shelf)))}
                      >
                        Chuyển vào thư mục…
                      </button>
                    )}
                    <button
                      type="button"
                      className="ui-btn ui-btn--danger-line"
                      data-testid="res-delete"
                      onClick={() =>
                        void guard(async () => {
                          if (await trashEntry(lib, { ...entry, id: item.id })) back();
                        })
                      }
                    >
                      Xóa…
                    </button>
                  </>
                )}
              </MoreMenu>
            )}
            {canUse && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="kho-use"
                disabled={fresh}
                title={fresh ? 'Áp dụng trước' : undefined}
                onClick={() =>
                  setUsing({ kind: 'item', ref: item.id, title: item.title, itemKind: item.kind })
                }
              >
                Dùng cho buổi
              </button>
            )}
            {keeper && !waiting && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="res-edit-open"
                onClick={() =>
                  void guard(async () => {
                    if (viewOnly) await editCourse(item.id);
                    else if (await editEntry(lib, me, item.id)) reload();
                  })
                }
              >
                {viewOnly ? 'Mở soạn' : 'Sửa'}
              </button>
            )}
            {item.kind === 'reading' && (
              <a className="ui-btn ui-btn--line" data-testid="res-print" href={printHash(item.id)}>
                In / PDF
              </a>
            )}
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="res-teach"
              title="Dạy thử: màn dạy đủ công cụ, không lưu vào buổi nào"
              onClick={() => go(`#/day-thu/${encodeURIComponent(item.id)}`)}
            >
              Dạy thử
            </button>
          </span>
        </ScreenHead>
      }
    >
      {item.pending && (
        <PendingBanner
          lib={lib}
          id={item.id}
          title={item.title}
          editRev={item.editRev}
          fresh={fresh}
          onDone={reload}
          onRemoved={back}
        />
      )}
      <div className={slim ? 'rview rview--slim' : 'rview'} data-testid="resource-detail">
        <div className="rview__stage" data-testid="res-preview">
          {/* Đang toàn màn hình thì bỏ khung bên dưới: không để hai trình chiếu cùng nghe phím. */}
          {!full && stageOf(back, `${item.id}:${item.updatedAt}`)}
        </div>
        <aside className="rview__panel" aria-label="Về tài nguyên">
          {slim ? (
            <IconButton
              icon="chevronLeft"
              label="Mở panel"
              aria-expanded={false}
              data-testid="rview-panel"
              onClick={() => setSlim(false)}
            />
          ) : (
            <>
              <div className="rview__phead">
                <Tabs
                  label="Về tài nguyên"
                  value={tab}
                  onChange={(v) => setTab(v as PanelTab)}
                  items={[
                    { id: 'thong-tin', label: 'Thông tin' },
                    { id: 'chia-se', label: 'Chia sẻ' },
                    { id: 'noi-dung', label: 'Nơi dùng' },
                  ]}
                />
                <IconButton
                  icon="chevronRight"
                  label="Thu gọn panel"
                  aria-expanded
                  data-testid="rview-panel"
                  onClick={() => setSlim(true)}
                />
              </div>
              <div className="rview__body">
                {tab === 'thong-tin' ? info : tab === 'chia-se' ? share : uses}
              </div>
            </>
          )}
        </aside>
      </div>
      {full && (
        <ShowScreen
          crumbs={placeCrumbs(place)}
          leaf={item.title}
          label="Toàn màn hình"
          fullscreen
          onExit={() => setFull(false)}
        >
          {stageOf(() => setFull(false))}
        </ShowScreen>
      )}
      {using && me && (
        <UseForSession
          me={me}
          item={using}
          onClose={() => {
            setUsing(null);
            // Thẻ "Nơi dùng" thấy buổi vừa thêm.
            reload();
          }}
        />
      )}
      {adding && (
        <SetPicker
          lib={lib}
          mode={adding}
          item={entry}
          onClose={() => setAdding(null)}
          onChanged={changed}
        />
      )}
      {moving && (
        <MoveDialog
          title="Chuyển 1 mục vào thư mục…"
          root={TAB_NAME[shelf]}
          folders={moving}
          allowed={[null, ...moving.map((f) => f.id)]}
          current={item.folder ?? null}
          onPick={move}
          onClose={() => setMoving(null)}
        />
      )}
    </Shell>
  );
}
