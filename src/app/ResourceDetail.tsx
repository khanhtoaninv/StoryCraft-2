// Chi tiết một tài nguyên (màn 2 bản phác; SPEC §11.3, §11.6 bản 3.2): trái là xem trước, thông tin, "Đang dùng
// ở" (lesson của giáo trình, lớp; chỉ là con trỏ); phải là chế độ hiển thị và thao tác. Chủ bài chỉ "Trình
// duyệt công khai"; Học vụ / Admin đổi chế độ trực tiếp. Máy chủ chỉ trả tên trường và lớp (K4), không có buổi.
import { useCallback, useEffect, useState } from 'react';
import { unitEntryId } from '../core/curriculumData';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type Curriculum,
  type ItemInfo,
  type ItemUsage,
  type Visibility,
} from '../core/serverLib';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go, printHash } from './accountRoutes';
import { canAuthor, libApi } from './ctx';
import { LibStatusBadge } from './libTabs';
import { isFramed, NeedSchool, teach } from './KhoBai';
import { submitEntry, trashEntry, withdrawEntry } from './libActions';
import { LockButton } from './LibParts';
import { Badge, Card, ChoiceCards, MoreMenu } from './OpsKit';
import type { Picked } from './ResourcePicker';
import { editEntry, isDraft } from './editEntry';
import { PendingBanner } from './PendingBanner';
import { cloneCourse, editCourse, editItemInfo, guard, newRevision } from './resourceActions';
import { ReadingGradeBox } from './ReadingGradeBox';
import { ResourceInfoForm } from './ResourceInfo';
import { ReviewPreview } from './ReviewPreview';
import { UseForSession } from './UseForSession';
import { ScreenHead } from './ScreenHead';
import { leaveToPlace, placeCrumbs } from './libPlace';
import { useLibPlace } from './useLibPlace';
import { day, size, VISIBILITY_HINT, type LessonPlace } from './resourceText';
import { ResourceView } from './ResourceView';
import { usesView } from '../core/draftKit';
import './ops.css';

/** Mọi lesson trỏ tới dòng bài. */
export function lessonPlaces(list: Curriculum[], originId: string): LessonPlace[] {
  return list.flatMap((c) =>
    c.units.flatMap((u) => [
      // Nội dung riêng của Unit.
      ...(u.items.includes(originId)
        ? [
            {
              key: `${c.id}:${unitEntryId(u.id)}`,
              top: u.items[0] === originId,
              text: `${c.name} › ${u.name}`,
              href: `#/giao-trinh?gt=${encodeURIComponent(c.id)}&muc=u.${encodeURIComponent(u.id)}`,
            },
          ]
        : []),
      ...u.lessons.flatMap((k, li) =>
        k.items.includes(originId)
          ? [
              {
                key: `${c.id}:${k.id}`,
                top: k.items[0] === originId,
                text: `${c.name} › ${u.name} › ${k.code}`,
                href: `#/giao-trinh?gt=${encodeURIComponent(c.id)}&muc=l.${encodeURIComponent(u.id)}.${li}`,
              },
            ]
          : [],
      ),
    ]),
  );
}

export function ResourceDetail({ id }: { id: string }) {
  const lib = libApi();
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const [item, setItem] = useState<ItemInfo | null>(null);
  const [usage, setUsage] = useState<ItemUsage | null>(null);
  const [places, setPlaces] = useState<LessonPlace[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [using, setUsing] = useState<Picked | null>(null);
  const [pickVis, setPickVis] = useState<Visibility | ''>('');
  const load = useCallback(() => {
    if (!lib) return;
    void lib.item(id).then(
      (it) => {
        setItem(it);
        setError(null);
        void lib.curricula().then(
          (cs) => setPlaces(lessonPlaces(cs, it.originId)),
          () => setPlaces([]),
        );
        void lib.usage(it.id).then(setUsage, () => setUsage({ curricula: [], classes: [] }));
      },
      (e: Error) => setError(e.message),
    );
  }, [lib, id]);
  useEffect(load, [load]);
  const place = useLibPlace(lib!, me, item);

  if (!lib) return <NeedSchool title="Tài nguyên" />;
  if (error || !item)
    return (
      <Shell title="Tài nguyên">
        {error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
        <a href="#/kho">Về Thư viện</a>
      </Shell>
    );

  // Loại đã chuyển sang §11.8: màn xem chung thay trang Chi tiết.
  if (usesView(item.kind))
    return (
      <ResourceView
        key={item.id}
        lib={lib}
        me={me}
        item={item}
        usage={usage}
        places={places}
        reload={load}
      />
    );

  const manager = !!me && (me.user.academic || me.user.sysAdmin);
  const author = canAuthor(me);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  // Mục đã thành Hệ thống thì tác giả không còn quyền chủ; Học vụ, Admin quản.
  const mine = !item.system && item.ownerId === me?.user.id;
  const keeper = item.system ? manager : mine;
  const waiting = item.submit === 'wait';
  const draft = isDraft(item);
  const visibility: Visibility = item.visibility ?? 'private';

  const submit = () =>
    guard(async () => {
      if (await submitEntry(lib, entry)) load();
    });
  const withdraw = () =>
    guard(async () => {
      if (await withdrawEntry(lib, entry)) load();
    });
  const setVisibility = (v: Visibility) =>
    guard(async () => {
      if (v === visibility) return;
      await lib.setVisibility(item.id, v);
      toast(`"${item.title}": ${VISIBILITY_NAME[v]}.`);
      setPickVis('');
      load();
    });
  const entry = { ...item, visibility };
  const remove = () =>
    guard(async () => {
      if (await trashEntry(lib, entry)) go('#/kho/cua-toi');
    });

  const chosen: Visibility = pickVis || visibility;
  const sessions = usage?.sessions ?? [];
  const use = () =>
    setUsing({
      kind: item.kind === 'course' ? 'lesson' : 'item',
      ref: item.id,
      title: item.title,
      itemKind: item.kind,
    });
  const canClone = item.kind === 'course' && !mine && author;
  const canEdit = keeper && !waiting;
  // Bài app Hệ thống đang dùng: chỉ mở xem trong trình soạn, sửa qua "Bản mới".
  const viewOnly = item.kind === 'course' && item.system && !draft;
  const canRev =
    item.kind === 'course' &&
    keeper &&
    (author || manager) &&
    !waiting &&
    item.libStatus === 'approved';
  const canDelete = keeper && !waiting;
  const facts = [item.grade, item.topic, item.minutes ? `${item.minutes} phút` : null]
    .filter(Boolean)
    .join(' · ');
  const description = item.description || facts;

  return (
    <Shell
      title={item.title}
      bare
      head={
        <ScreenHead
          back={() => leaveToPlace(place)}
          crumbs={placeCrumbs(place)}
          leaf={item.title}
          version
        >
          <span className="shead__acts" data-testid="res-head">
            <Badge tone="info">{VISIBILITY_NAME[visibility]}</Badge>
            {item.system && <Badge>Hệ thống</Badge>}
            {item.kind === 'course' && <Badge>bản {item.rev}</Badge>}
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
            {canEdit && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="res-edit-open"
                onClick={() =>
                  void guard(async () => {
                    if (viewOnly) await editCourse(item.id);
                    else if (await editEntry(lib, me, item.id)) load();
                  })
                }
              >
                {viewOnly ? 'Mở soạn' : 'Sửa'}
              </button>
            )}
            {isFramed(item.kind) && author && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="res-teach"
                onClick={() => teach(item)}
              >
                Dạy
              </button>
            )}
            {item.kind === 'reading' && (
              <a className="ui-btn ui-btn--line" data-testid="res-print" href={printHash(item.id)}>
                In / PDF
              </a>
            )}
            {teacher && !waiting && item.rejected == null && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="kho-use"
                onClick={use}
              >
                Dùng cho buổi…
              </button>
            )}
            {(canRev || canDelete) && (
              <MoreMenu label={`Thao tác khác: ${item.title}`}>
                {canRev && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void guard(() => newRevision(item))}
                  >
                    Bản mới
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--danger-line"
                    data-testid="res-delete"
                    onClick={() => void remove()}
                  >
                    Xóa…
                  </button>
                )}
              </MoreMenu>
            )}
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
          onDone={() => void load()}
        />
      )}
      <div className="res-two" data-testid="resource-detail">
        <div className="res-main">
          <section className="acc-card res-preview" data-testid="res-preview">
            <ReviewPreview key={`${item.id}:${item.updatedAt}`} item={item} />
          </section>
          <Card title="Thông tin">
            {keeper ? (
              <ResourceInfoForm
                key={`${item.id}:${JSON.stringify([item.title, item.url, item.description, item.grade, item.topic, item.minutes, item.tags, item.submit])}`}
                lib={lib}
                item={item}
                onSaved={load}
              />
            ) : (
              <p className={description ? undefined : 'acc-muted'} data-testid="res-desc">
                {description || 'Chưa có mô tả.'}
              </p>
            )}
            <dl className="ops-kv" data-testid="res-info">
              <dt>Loại</dt>
              <dd>
                {KIND_NAME[item.kind]}
                {item.kind === 'course' ? ` · bản ${item.rev}` : ''}
              </dd>
              <dt>Chủ bài</dt>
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
          </Card>
          {item.kind === 'reading' && (
            <Card title="Đánh giá" testId="res-grade">
              <ReadingGradeBox
                key={`${item.id}:${item.updatedAt}`}
                lib={lib}
                id={item.id}
                canRun={(keeper || manager) && !(waiting && !manager)}
              />
            </Card>
          )}
          <Card title="Đang dùng ở" testId="res-usage">
            <p className="acc-muted">
              Lesson và buổi chỉ trỏ tới mục này: sửa mục thì mọi nơi thấy bản mới.
            </p>
            <h3 className="acc-h3">Lesson của giáo trình ({places?.length ?? '…'})</h3>
            <ul className="ops-uses">
              {(places ?? []).map((p) => (
                <li key={p.key} data-testid="res-lesson">
                  <a href={p.href}>{p.text}</a>
                  <Badge tone={p.top ? 'info' : 'muted'}>
                    {p.top ? 'trên cùng' : 'trong lesson'}
                  </Badge>
                </li>
              ))}
              {places && !places.length && <li className="acc-muted">Chưa lesson nào trỏ tới.</li>}
            </ul>
            <h3 className="acc-h3">Buổi đã thêm ({usage ? sessions.length : '…'})</h3>
            <ul className="ops-uses" data-testid="res-sessions">
              {sessions.map((x) => (
                <li key={`${x.schoolId}:${x.id}`} data-testid="res-session">
                  <a
                    href={`#/truong/${x.schoolId}/lop/${x.classId}?buoi=${encodeURIComponent(x.id)}`}
                  >
                    {x.klass} · {x.at ? day(x.at) : 'chưa xếp ngày'}
                    <span className="acc-muted"> · {x.school}</span>
                  </a>
                  <Badge tone={x.group === 'curriculum' ? 'info' : 'muted'}>
                    {x.group === 'curriculum' ? 'theo lesson' : 'thêm vào buổi'}
                  </Badge>
                </li>
              ))}
              {usage && !sessions.length && (
                <li className="acc-muted">Chưa buổi nào thêm mục này.</li>
              )}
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
          </Card>
        </div>
        <aside className="res-side">
          <Card title="Chế độ hiển thị" testId="res-visibility">
            <p className="acc-row">
              <LockButton lib={lib} me={me} item={entry} onChanged={load} />
              <span className="acc-muted">Icon khóa: chia sẻ hoặc khóa mục.</span>
            </p>
            <ChoiceCards
              name="res-visibility"
              legend="Chế độ hiển thị"
              testId="res-vis"
              disabled={!manager || waiting}
              value={chosen}
              onChange={setPickVis}
              options={(Object.keys(VISIBILITY_NAME) as Visibility[]).map((v) => ({
                value: v,
                label: VISIBILITY_NAME[v],
                hint: VISIBILITY_HINT[v],
                current: v === visibility,
              }))}
            />
            {manager && waiting ? (
              <p className="acc-muted" data-testid="res-vis-wait">
                Mục đang chờ duyệt: duyệt hoặc trả lại ở Kiểm duyệt rồi mới đổi được.
              </p>
            ) : manager ? (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                data-testid="res-vis-apply"
                disabled={chosen === visibility}
                onClick={() => void setVisibility(chosen)}
              >
                {chosen === visibility
                  ? 'Đang dùng chế độ này'
                  : `Đổi sang "${VISIBILITY_NAME[chosen]}"`}
              </button>
            ) : (
              <p className="acc-muted">
                Chủ mục đổi bằng icon khóa; chọn chế độ là việc của Học vụ.
              </p>
            )}
            <LibStatusBadge item={item} />
            {mine && author && !waiting && !item.hasParent && item.rejected == null && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="res-submit"
                onClick={() => void submit()}
              >
                Trình duyệt
              </button>
            )}
            {mine && waiting && (
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void withdraw()}>
                Rút lại
              </button>
            )}
          </Card>
          {manager && !keeper && item.libStatus === 'approved' && (
            <Card title="Học vụ" testId="res-academic">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="kho-info"
                onClick={() =>
                  void guard(async () => {
                    if (await editItemInfo(lib, item)) load();
                  })
                }
              >
                Sửa mô tả
              </button>
            </Card>
          )}
        </aside>
      </div>
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}
