// Hàng chờ duyệt chung (mốc 12 đợt 2; SPEC §11.3 bản 3.2; bảng 12.4 hàng 2; màn 9 bản phác): ba thẻ Chờ duyệt /
// Đã đề nghị sửa / Đã duyệt; chọn mục là xem trước hiện ngay; chọn một trong ba quyết định rồi "Xác nhận"
// ("Đề nghị sửa" bắt buộc có ghi chú). Học vụ, Admin không thấy dữ liệu học sinh của lớp đang dùng bài (K4).
import { RunningCurricula } from './RunningCurricula';
import { useEffect, useState } from 'react';
import {
  KIND_NAME,
  REVIEW_ON,
  VISIBILITY_NAME,
  type ItemUsage,
  type MyItem,
} from '../core/serverLib';
import { toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { Badge, ChoiceCards, Empty, Stat, Stats, Tabs, type Tone } from './OpsKit';
import { openPreview, ReviewPreview } from './ReviewPreview';
import { libApi } from './ctx';

type Decision = 'approve' | 'curriculum' | 'fix';
const DECISIONS: { value: Decision; label: string; hint: string; tone?: Tone }[] = [
  { value: 'approve', label: 'Duyệt, hiện Công khai', hint: 'Mọi giáo viên thấy và dùng được.' },
  {
    value: 'curriculum',
    label: 'Duyệt chỉ Theo giáo trình',
    hint: 'Chỉ lớp được gán giáo trình chứa bài mới thấy.',
  },
  {
    value: 'fix',
    label: 'Đề nghị sửa',
    hint: 'Trả người soạn kèm ghi chú (bắt buộc); bài chưa vào thư viện.',
    tone: 'warn',
  },
];
const day = (t: number | null | undefined) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');

export function ChoDuyet() {
  const title = REVIEW_ON ? 'Chờ duyệt' : 'Giáo trình đang chạy';
  return (
    <NeedLogin title={title}>
      {(me) =>
        me.user.academic || me.user.sysAdmin ? (
          REVIEW_ON ? (
            <Queue />
          ) : (
            <Running />
          )
        ) : (
          <Denied title={title} message="Trang này của Học vụ (hoặc Admin)." />
        )
      }
    </NeedLogin>
  );
}

/** Luồng duyệt tạm bỏ: trang chỉ còn "Giáo trình đang chạy". */
function Running() {
  return (
    <Shell title="Giáo trình đang chạy">
      <RunningCurricula />
    </Shell>
  );
}

function Queue() {
  const lib = libApi();
  const [list, setList] = useState<MyItem[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const [kind, setKind] = useState('');
  const [owner, setOwner] = useState('');
  const [tab, setTab] = useState('pending');
  const [choice, setChoice] = useState<Decision | null>(null);
  const [past, setPast] = useState<{ needs_fix: MyItem[]; approved: MyItem[] }>({
    needs_fix: [],
    approved: [],
  });
  const load = () => {
    if (!lib) return;
    void Promise.all([lib.queue('needs_fix'), lib.queue('approved')]).then(
      ([needs_fix, approved]) => setPast({ needs_fix, approved }),
      () => undefined,
    );
    void lib.queue().then(
      (r) => {
        setList(r);
        setErr(null);
        if (!r.some((x) => x.id === pick)) setPick(r[0]?.id ?? null);
      },
      (e: Error) => setErr(e.message),
    );
  };
  useEffect(load, [lib]);
  const cur = list?.find((x) => x.id === pick) ?? null;
  // Dòng "Chủ bài · đã dùng cho N lớp" (bài sửa của bài cũ thì lớp đang dùng bản cũ).
  const [usage, setUsage] = useState<{ id: string; u: ItemUsage | null } | null>(null);
  useEffect(() => {
    if (!lib || !cur) return;
    let stale = false;
    void lib.usage(cur.id).then(
      (u) => !stale && setUsage({ id: cur.id, u }),
      () => !stale && setUsage({ id: cur.id, u: null }),
    );
    return () => {
      stale = true;
    };
  }, [lib, cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- chỉ đọc lại khi đổi mục
  const used = usage?.id === cur?.id ? usage?.u : undefined;
  const owners = [...new Set((list ?? []).map((x) => x.ownerName))];
  const kinds = [...new Set((list ?? []).map((x) => x.kind))];
  const shown = (list ?? []).filter(
    (x) => (!kind || x.kind === kind) && (!owner || x.ownerName === owner),
  );
  const oldest = (list ?? []).reduce((m, x) => Math.min(m, x.submittedAt ?? Infinity), Infinity);
  const select = (id: string) => {
    setPick(id);
    setChoice(null);
    setNote('');
  };
  const decide = async () => {
    if (!lib || !cur || !choice) return;
    if (choice === 'fix' && !note.trim())
      return toast('Đề nghị sửa cần ghi chú cho người soạn.', 'warn');
    try {
      await lib.review(cur.id, choice, note.trim());
      toast(
        choice === 'approve'
          ? `Đã duyệt "${cur.title}": Công khai.`
          : choice === 'curriculum'
            ? `Đã duyệt "${cur.title}": chỉ Theo giáo trình.`
            : `Đã gửi đề nghị sửa "${cur.title}".`,
      );
      setNote('');
      setChoice(null);
      load();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  const history = tab === 'needs_fix' ? past.needs_fix : past.approved;
  return (
    <Shell title="Chờ duyệt">
      {err && (
        <p className="acc-warn" role="alert">
          {err}
        </p>
      )}
      <Tabs
        label="Trạng thái duyệt"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'pending', label: 'Chờ duyệt', count: list?.length },
          { id: 'needs_fix', label: 'Đã đề nghị sửa', count: past.needs_fix.length },
          { id: 'approved', label: 'Đã duyệt', count: past.approved.length },
        ]}
      />
      {tab !== 'pending' && (
        <section className="acc-card" data-testid="review-history">
          {!history.length && <p className="acc-muted">Chưa có mục nào.</p>}
          <ul className="ops-list">
            {history.map((d) => (
              <li key={d.id} data-testid="review-past">
                <span>
                  <b>{d.title}</b>{' '}
                  <span className="acc-muted">
                    {KIND_NAME[d.kind]} · {d.ownerName}
                    {d.reviewNote ? ` · "${d.reviewNote}"` : ''}
                  </span>
                </span>
                <span className="acc-row">
                  {tab === 'approved' && d.visibility && (
                    <Badge tone="ok">{VISIBILITY_NAME[d.visibility]}</Badge>
                  )}
                  <span className="acc-muted">{day(d.reviewedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tab === 'pending' && (
        <>
          {list === null && !err && <p className="acc-muted">Đang tải…</p>}
          {list?.length === 0 && (
            <Empty
              title="Không có mục nào chờ duyệt"
              hint="Bài giáo viên trình duyệt sẽ hiện ở đây."
            />
          )}
          {!!list?.length && (
            <div className="review-two">
              <div className="acc-card">
                <div className="acc-row">
                  <select
                    className="ui-input ops-table__filter"
                    aria-label="Lọc theo loại"
                    value={kind}
                    onChange={(e) => setKind(e.target.value)}
                  >
                    <option value="">Loại: tất cả</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {KIND_NAME[k]}
                      </option>
                    ))}
                  </select>
                  <select
                    className="ui-input ops-table__filter"
                    aria-label="Lọc theo người soạn"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                  >
                    <option value="">Người soạn: tất cả</option>
                    {owners.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <ul className="ops-list review-queue" data-testid="queue-list">
                  {shown.map((it) => (
                    <li key={it.id}>
                      <button
                        type="button"
                        className="review-item"
                        aria-current={it.id === pick ? 'true' : undefined}
                        data-testid="queue-item"
                        data-id={it.id}
                        onClick={() => select(it.id)}
                      >
                        <b>{it.title}</b>
                        <span className="acc-muted">
                          {KIND_NAME[it.kind]} · {it.ownerName} · {day(it.submittedAt)}
                          {it.fromRev ? ` · bản sửa của bản ${it.fromRev}` : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {cur && (
                <section className="acc-card acc-form review-detail" data-testid="queue-detail">
                  <div className="ops-pagehead">
                    <h2 className="acc-h2">
                      {cur.title} <span className="acc-muted">· {KIND_NAME[cur.kind]}</span>
                    </h2>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="review-open"
                      onClick={() => openPreview(cur)}
                    >
                      {cur.kind === 'course' || cur.kind === 'storyline'
                        ? 'Mở xem thử'
                        : 'Mở thẻ mới'}
                    </button>
                  </div>
                  <p className="acc-row" data-testid="review-owner">
                    <span className="acc-muted">
                      Chủ bài {cur.ownerName} · bản {cur.rev} · trình {day(cur.submittedAt)} ·{' '}
                      {used === undefined
                        ? 'đang đếm lớp…'
                        : used
                          ? `đã dùng cho ${used.classes.length} lớp`
                          : 'chưa rõ số lớp'}
                    </span>
                    {cur.fromRev ? (
                      <Badge tone="info">Bản sửa của bản {cur.fromRev}</Badge>
                    ) : (
                      <Badge>Bài mới</Badge>
                    )}
                  </p>
                  <ReviewPreview key={cur.id} item={cur} bare />
                  <div data-testid="review-choices">
                    <h3 className="acc-h3">Quyết định</h3>
                    <ChoiceCards
                      name="review-decision"
                      legend="Quyết định"
                      testId="review"
                      value={choice ?? ''}
                      onChange={setChoice}
                      options={DECISIONS}
                    />
                  </div>
                  <label className="acc-field">
                    <span>Ghi chú cho người soạn (bắt buộc khi đề nghị sửa)</span>
                    <textarea
                      className="ui-input"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      data-testid="review-note"
                    />
                  </label>
                  <div className="acc-row">
                    <button
                      type="button"
                      className="ui-btn ui-btn--primary"
                      data-testid="review-confirm"
                      disabled={!choice || (choice === 'fix' && !note.trim())}
                      onClick={() => void decide()}
                    >
                      Xác nhận
                    </button>
                    {choice === 'fix' && !note.trim() && (
                      <span className="acc-warn">Đề nghị sửa cần ghi chú cho người soạn.</span>
                    )}
                  </div>
                  <p className="acc-muted">
                    Học vụ và Admin không xem dữ liệu học sinh của lớp đang dùng bài (K4).
                  </p>
                </section>
              )}
            </div>
          )}
          {list && (
            <Stats>
              <Stat label="Đang chờ duyệt" value={list.length} testId="queue-count" />
              <Stat label="Bài giảng" value={list.filter((x) => x.kind === 'course').length} />
              <Stat label="Bản sửa của bài cũ" value={list.filter((x) => x.fromRev).length} />
              <Stat
                label="Chờ lâu nhất"
                value={
                  Number.isFinite(oldest)
                    ? `${Math.max(0, Math.floor((now - oldest) / 86_400_000))} ngày`
                    : '—'
                }
              />
            </Stats>
          )}
        </>
      )}
      <RunningCurricula />
    </Shell>
  );
}
