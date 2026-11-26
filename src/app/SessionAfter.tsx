// Trang "Sau buổi" (màn 15 bản phác; SPEC §12, §15 bản 3.2; Q4: trang riêng): thanh Lưu nháp / Chốt buổi luôn
// thấy; "Bài đã dạy" theo 3 nhóm; ô "Đã dạy xong lesson chính", nhận xét chung; một bảng mỗi em một hàng (điểm
// danh ba biểu tượng, bài về nhà, điểm nếu có kiểm tra, nhận xét ngắn, gửi phụ huynh: sao chép, chia sẻ ảnh);
// sản phẩm học sinh.
// 0.12.46 (màn 15): hai cột: trái điểm danh, bài về nhà, nhận xét ngắn từng em (nhận xét nằm dưới tên); phải "Bài
// đã dạy" (giáo trình, thư viện, sản phẩm, hoạt động), nhận xét chung và gửi phụ huynh. "Sao chép / Chia sẻ ảnh"
// của từng em vào "⋯" của hàng; nút chung "Sao chép cả lớp". Tiêu đề "Báo cáo buổi · <lesson>".
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { toast, confirmDialog } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { AttIcons, AttLegend, Seg } from './attKit';
import { whenText } from './ClassSchedule';
import type { Journey, JourneySession } from './journeyTypes';
import {
  ATT_NAME,
  ATT_TONE,
  Avatar,
  Badge,
  Card,
  HW_NAME,
  HW_TONE,
  MoreMenu,
  SoonList,
  useGet,
  type AttState,
  type HwState,
} from './OpsKit';
import { drawShareCard, shareOrDownload } from './shareCard';
import { StudentWorks } from './StudentWorks';
import './ops.css';
import './account.css';

interface Row {
  studentId: string;
  name: string;
  att: AttState | null;
  hw: { state: HwState; score: number | null; note: string | null } | null;
  score: { score: number | null; max: number | null } | null;
  comment: string | null;
}
interface Summary {
  summary: string;
  closedAt: number | null;
  taught: { curriculum: number; library: number; student: number };
}
interface Mark {
  branch: string;
  ref: string;
  role: string;
  done: boolean;
  shown: string[];
}

export const afterHash = (sid: string, cid: string, seid: string) =>
  `#/truong/${sid}/lop/${cid}/sau-buoi/${seid}`;

export function SessionAfterPage({ sid, cid, seid }: { sid: string; cid: string; seid: string }) {
  return (
    <NeedLogin title="Sau buổi">
      {(me) => <After sid={sid} cid={cid} seid={seid} uid={me.user.id} />}
    </NeedLogin>
  );
}

function After({ sid, cid, seid, uid }: { sid: string; cid: string; seid: string; uid: string }) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${seid}`;
  const school = useGet<{ roles: string[] }>(`/schools/${sid}`);
  const roster = useGet<{ className: string }>(`/schools/${sid}/classes/${cid}/students`);
  const journey = useGet<Journey>(`/schools/${sid}/classes/${cid}/journey`);
  const whole = useGet<unknown>(`/schools/${sid}/classes/${cid}/book`);
  const book = useGet<{ session: { isExam: boolean; rows: Row[] } | null }>(
    `/schools/${sid}/classes/${cid}/book?session=${seid}`,
  );
  const s: JourneySession | undefined = journey.data?.sessions.find((x) => x.id === seid);
  const back = `#/truong/${sid}/lop/${cid}`;
  const err = book.err ?? journey.err;
  if (err) return <Denied title="Sau buổi" message={err.message} />;
  if (!school.data || !roster.data || !journey.data || !book.data)
    return <Shell title="Sau buổi">Đang tải…</Shell>;
  if (!s || !book.data.session)
    return (
      <Shell title="Sau buổi">
        <p className="acc-muted">Không có buổi này.</p>
        <a href={back}>Về trang lớp</a>
      </Shell>
    );
  if (s.status !== 'live' && s.status !== 'done')
    return (
      <Shell title="Sau buổi">
        <p className="acc-muted">Buổi chưa dạy: chưa có gì để ghi.</p>
        <a href={`${back}?buoi=${seid}`}>Mở ngăn buổi</a>
      </Shell>
    );
  // Chủ nhiệm (đọc được sổ cả lớp mà không phải Vận hành) hoặc người dạy thay buổi này; máy chủ kiểm lại.
  const homeroom = !school.data.roles.includes('ops') && !whole.err;
  return (
    <AfterBody
      key={seid}
      sid={sid}
      cid={cid}
      base={base}
      className={roster.data.className}
      session={s}
      isExam={book.data.session.isExam}
      initial={book.data.session.rows}
      editable={homeroom || s.substituteId === uid}
    />
  );
}

function AfterBody({
  sid,
  cid,
  base,
  className,
  session,
  isExam,
  initial,
  editable,
}: {
  sid: string;
  cid: string;
  base: string;
  className: string;
  session: JourneySession;
  isExam: boolean;
  initial: Row[];
  editable: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [sum, setSum] = useState<Summary | null>(null);
  const [text, setText] = useState('');
  const [marks, setMarks] = useState<Mark[]>([]);
  const load = useCallback(() => {
    void api<Summary>('GET', `${base}/summary`).then((r) => {
      if (!r.ok) return;
      setSum(r.data);
      setText(r.data.summary);
    });
    void api<Mark[]>('GET', `${base}/lessons`).then((r) => r.ok && setMarks(r.data));
  }, [base]);
  useEffect(load, [load]);

  const mains = session.lesson.items.filter((m) => m.ref);
  const done = mains.length > 0 && mains.every((m) => marks.find((x) => x.ref === m.ref)?.done);
  const items = (g: string) =>
    (session.items ?? []).filter((x) => (x.group ?? 'library') === g).map((x) => x.title);
  const shownCount = marks.reduce((n, m) => n + m.shown.length, 0);

  /** Ghi một ô sổ; hiện ngay, lỗi thì đọc lại. */
  const record = async (body: Record<string, unknown>, id: string, patch: Partial<Row>) => {
    const before = rows.find((r) => r.studentId === id);
    setRows((list) => list.map((r) => (r.studentId === id ? { ...r, ...patch } : r)));
    const r = await api('PUT', `${base}/records`, body);
    if (!r.ok) {
      toast(r.message, 'error');
      // Ghi lỗi thì trả dòng về như trước.
      if (before) setRows((list) => list.map((x) => (x.studentId === id ? before : x)));
    }
  };
  const setAtt = (r: Row, v: AttState | null) =>
    void record({ attendance: [{ studentId: r.studentId, state: v }] }, r.studentId, { att: v });
  const setHw = (r: Row, v: HwState | null) =>
    void record({ homework: [{ studentId: r.studentId, state: v }] }, r.studentId, {
      hw: v ? { state: v, score: null, note: null } : null,
    });
  const setScore = (r: Row, raw: string) => {
    const v = raw.trim() === '' ? null : Number(raw.replace(',', '.'));
    if (v !== null && !Number.isFinite(v)) return toast('Điểm phải là số.', 'warn');
    void record({ scores: [{ studentId: r.studentId, score: v, max: 10 }] }, r.studentId, {
      score: v === null ? null : { score: v, max: 10 },
    });
  };
  const setComment = (r: Row, value: string) => {
    const v = value.trim();
    if (v === (r.comment ?? '')) return;
    void record({ comments: [{ studentId: r.studentId, text: v }] }, r.studentId, {
      comment: v || null,
    });
  };
  const allPresent = async () => {
    const left = rows.filter((r) => !r.att);
    if (!left.length) return;
    const r = await api('PUT', `${base}/records`, {
      attendance: left.map((x) => ({ studentId: x.studentId, state: 'present' })),
    });
    if (!r.ok) return toast(r.message, 'error');
    setRows((list) => list.map((x) => (x.att ? x : { ...x, att: 'present' })));
  };
  const setDone = async (v: boolean) => {
    const list = [
      ...mains.map((m) => ({
        branch: m.branch,
        ref: m.ref!,
        role: 'main',
        done: v,
        shown: marks.find((x) => x.ref === m.ref)?.shown,
      })),
      ...marks.filter((x) => x.role !== 'main'),
    ];
    const r = await api('PUT', `${base}/lessons`, { items: list });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const save = async (close: boolean) => {
    const r = await api('PUT', `${base}/summary`, { text, close });
    if (!r.ok) return toast(r.message, 'error');
    toast(close ? 'Đã chốt buổi.' : 'Đã lưu nháp.');
    load();
  };
  const note = async (r: Row) => {
    const d = await confirmDialog({
      title: `Ghi chú cho ${r.name}`,
      body: 'Ghi chú chỉ thêm, không sửa, không xóa; hiện ở hồ sơ học sinh kèm tên bạn và giờ ghi.',
      input: { label: 'Nội dung', value: '', type: 'textarea' },
      confirmLabel: 'Thêm ghi chú',
    });
    if (!d.ok || !d.value?.trim()) return;
    const res = await api('POST', `/schools/${sid}/students/${r.studentId}/notes`, {
      text: d.value,
    });
    if (!res.ok) return toast(res.message, 'error');
    toast('Đã thêm ghi chú.');
  };

  /** Phần gửi phụ huynh của một em. */
  const parentLines = (r: Row) => [
    { label: 'Điểm danh', text: r.att ? ATT_NAME[r.att] : 'chưa ghi' },
    ...(mains.length
      ? [{ label: 'Bài học', text: mains.map((m) => m.title ?? '').join(', ') }]
      : []),
    ...(r.hw ? [{ label: 'Bài về nhà', text: HW_NAME[r.hw.state] }] : []),
    ...(r.score?.score != null ? [{ label: 'Điểm kiểm tra', text: `${r.score.score}/10` }] : []),
    ...(r.comment ? [{ label: 'Nhận xét', text: r.comment }] : []),
    ...(text.trim() ? [{ label: 'Nhận xét chung của buổi', text: text.trim() }] : []),
  ];
  const copy = async (r: Row) => {
    const out = [
      `${r.name} · lớp ${className}`,
      ...parentLines(r).map((l) => `${l.label}: ${l.text}`),
    ];
    try {
      await navigator.clipboard.writeText(out.join('\n'));
      toast(`Đã sao chép phần của ${r.name}.`);
    } catch {
      toast('Không sao chép được trên trình duyệt này.', 'warn');
    }
  };
  const shareImage = async (r: Row) => {
    try {
      const blob = await drawShareCard(
        r.name,
        `Lớp ${className} · ${whenText(session.scheduledAt)}`,
        parentLines(r),
      );
      const how = await shareOrDownload(blob, `nhan-xet-${r.studentId}.png`);
      if (how === 'saved') toast(`Đã tải ảnh nhận xét của ${r.name}.`);
    } catch (e) {
      toast(`Không tạo được ảnh: ${(e as Error).message}`, 'error');
    }
  };

  const copyAll = async () => {
    const out = rows.flatMap((r) => [
      `${r.name} · lớp ${className}`,
      ...parentLines(r).map((l) => `${l.label}: ${l.text}`),
      '',
    ]);
    try {
      await navigator.clipboard.writeText(out.join('\n').trim());
      toast(`Đã sao chép phần của ${rows.length} em.`);
    } catch {
      toast('Không sao chép được trên trình duyệt này.', 'warn');
    }
  };
  const lessonName = mains
    .map((m) => m.title)
    .filter(Boolean)
    .join(', ');
  const unmarked = rows.filter((r) => !r.att).length;
  return (
    <Shell title={`Sau buổi · Lớp ${className}`}>
      <div className="session-actions after-bar" data-testid="after-bar">
        <span className="acc-row">
          <a href={`#/truong/${sid}/lop/${cid}`}>← Trang lớp</a>
          <b>{whenText(session.scheduledAt)}</b>
          {session.late && <Badge>Đã dạy (ghi bù)</Badge>}
          {sum?.closedAt ? <Badge tone="ok">Đã chốt</Badge> : <Badge tone="warn">Nháp</Badge>}
        </span>
        {editable && (
          <span className="acc-row">
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void save(false)}>
              Lưu nháp
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="after-close"
              onClick={() => void save(true)}
            >
              Chốt buổi
            </button>
          </span>
        )}
      </div>
      <div data-testid="session-after-page" className="after-page after-two">
        <div className="after-two__side">
          <Card
            title={lessonName ? `Báo cáo buổi · ${lessonName}` : 'Báo cáo buổi'}
            testId="session-after"
          >
            <div className="after-taught" data-testid="after-taught">
              {(
                [
                  [
                    'Giáo trình',
                    `${sum?.taught.curriculum ?? 0} mục · ${shownCount} mục set đã chiếu`,
                    [...mains.map((m) => m.title ?? ''), ...items('curriculum')],
                  ],
                  ['Thư viện', `${sum?.taught.library ?? 0} mục`, items('library')],
                  ['Sản phẩm học sinh', `${sum?.taught.student ?? 0} bài đã chữa`, []],
                  [
                    'Hoạt động',
                    session.result?.avg10 != null
                      ? `điểm trung bình ${session.result.avg10}/10`
                      : 'chưa có kết quả hoạt động (quiz có ở mốc 14)',
                    [],
                  ],
                ] as [string, string, string[]][]
              ).map(([name, count, list]) => (
                <section key={name} className="after-taught__group">
                  <b>{name}</b>
                  <span className="acc-muted">{count}</span>
                  {list.length > 0 && <span>{list.join(', ')}</span>}
                </section>
              ))}
            </div>
            {mains.length > 0 && (
              <label className="ui-check acc-check">
                <input
                  type="checkbox"
                  data-testid="after-main-done"
                  checked={done}
                  disabled={!editable}
                  onChange={(e) => void setDone(e.target.checked)}
                />
                <span>Đã dạy xong lesson chính ({mains.map((m) => m.title).join(', ')})</span>
              </label>
            )}
            <label className="ops-field">
              <span className="ops-field__label">Nhận xét chung của buổi</span>
              <textarea
                className="ui-input ops-note-input"
                value={text}
                disabled={!editable}
                data-testid="after-summary"
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <div className="after-parents" data-testid="after-parents">
              <b>Gửi phụ huynh</b>
              <span className="acc-muted">
                Mỗi em một đoạn: điểm danh, bài học, bài về nhà, nhận xét. Gửi riêng từng em ở "⋯"
                của hàng.
              </span>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="after-copy-all"
                onClick={() => void copyAll()}
              >
                Sao chép cả lớp
              </button>
            </div>
          </Card>
        </div>
        <div className="after-two__main">
          <Card title={`Học sinh (${rows.length})`} testId="after-students">
            <div className="acc-row acc-row--between">
              <span className="acc-row">
                {(Object.keys(ATT_NAME) as AttState[]).map((k) => (
                  <Badge key={k} tone={ATT_TONE[k]}>
                    {ATT_NAME[k]} {rows.filter((r) => r.att === k).length}
                  </Badge>
                ))}
                {unmarked > 0 && <Badge>Chưa điểm danh {unmarked}</Badge>}
              </span>
              {editable && unmarked > 0 && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void allPresent()}
                >
                  Đánh dấu {unmarked} em còn lại là có mặt
                </button>
              )}
            </div>
            <div className="acc-scroll">
              <table className="acc-table after-table">
                <thead>
                  <tr>
                    <th>Học sinh · nhận xét ngắn</th>
                    <th>Điểm danh</th>
                    <th>Bài về nhà</th>
                    {isExam && <th>Điểm /10</th>}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.studentId} data-testid="after-row" data-state={r.att ?? ''}>
                      <td className="after-who">
                        <a className="ops-person" href={`#/truong/${sid}/hs/${r.studentId}`}>
                          <Avatar name={r.name} size={24} />
                          <span className="ops-nowrap" title={r.name}>
                            {r.name}
                          </span>
                        </a>
                        <input
                          className="ui-input"
                          aria-label={`Nhận xét ngắn cho ${r.name}`}
                          placeholder="Nhận xét ngắn"
                          data-testid="after-comment"
                          maxLength={300}
                          defaultValue={r.comment ?? ''}
                          disabled={!editable}
                          onBlur={(e) => setComment(r, e.target.value)}
                        />
                      </td>
                      <td>
                        <AttIcons
                          label={`Điểm danh ${r.name}`}
                          value={r.att}
                          disabled={!editable}
                          onPick={(v) => setAtt(r, v)}
                        />
                      </td>
                      <td data-testid="hw-row">
                        <Seg
                          label={`Bài về nhà của ${r.name}`}
                          value={r.hw?.state ?? null}
                          names={HW_NAME}
                          tones={HW_TONE}
                          disabled={!editable}
                          onPick={(v) => setHw(r, v)}
                        />
                      </td>
                      {isExam && (
                        <td>
                          <input
                            className="ui-input ops-score"
                            inputMode="decimal"
                            aria-label={`Điểm của ${r.name} (thang 10)`}
                            defaultValue={r.score?.score ?? ''}
                            disabled={!editable}
                            onBlur={(e) => {
                              if (e.target.value !== String(r.score?.score ?? ''))
                                setScore(r, e.target.value);
                            }}
                          />
                        </td>
                      )}
                      <td>
                        <MoreMenu label={`Gửi phụ huynh, ghi chú: ${r.name}`}>
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            onClick={() => void copy(r)}
                          >
                            Sao chép cho phụ huynh
                          </button>
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            data-testid="after-share"
                            onClick={() => void shareImage(r)}
                          >
                            Chia sẻ ảnh
                          </button>
                          {editable && (
                            <button
                              type="button"
                              className="ui-btn ui-btn--line"
                              onClick={() => void note(r)}
                            >
                              Ghi chú vào hồ sơ
                            </button>
                          )}
                        </MoreMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AttLegend />
            {!isExam && (
              <p className="acc-muted">Buổi kiểm tra (chọn lesson "Kiểm tra") có thêm cột điểm.</p>
            )}
          </Card>
          <StudentWorks
            base={base}
            roster={rows.map((r) => ({ id: r.studentId, name: r.name }))}
            editable={editable}
          />
        </div>
      </div>
      <SoonList
        items={[
          ['Kết quả hoạt động (quiz) trong báo cáo', 'Mốc 14'],
          ['Báo cáo buổi tự điền, gửi phụ huynh theo mẫu', 'Mốc 15'],
        ]}
      />
    </Shell>
  );
}
