// Một lối dạy (S1c phiên 47; SPEC 3.1, kéo phần nhẹ của mốc 13 mục 8): "Bắt đầu buổi" mở thẳng mục đầu của buổi
// toàn màn hình; góc có mã buổi + QR; thanh buổi nhỏ: các mục của buổi (bấm để chuyển), số học sinh đã vào,
// "Thoát" (về Trang buổi; buổi tự kết thúc khi hết khung giờ). Chiếu PDF / Storyline trong khung có
// thanh công cụ là mốc 13: ở đây PDF, video mở trong khung xem của trình duyệt.
import { youtubeEmbed } from './linkEmbed';
import { WebFrame } from './WebStage';
import { goBack, keepSessionPage } from './navBack';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import type { ItemInfo } from '../core/serverLib';
import { Teach } from '../player/Teach';
import { themed } from './systemTheme';
import { go } from './accountRoutes';
import { AudioPlay } from './AudioPlay';
import { whenText } from './ClassSchedule';
import { ImagePlay } from './ImagePlay';
import { MapTourPlay } from './MapTourPlay';
import { isFramed } from './KhoBai';
import { ReadingPlay } from './ReadingPlay';
import { VideoPlay } from './VideoPlay';
import { PdfPlay } from './PdfPlay';
import { sessionHash } from './sessionLinks';
import { eventSink, libApi, notes, storage } from './ctx';
import type { Journey, JourneySession } from './journeyTypes';
import { Qr } from './QrCode';
import { TeachCode } from './TeachCode';
import { ScreenHead } from './ScreenHead';
import { enterFullscreen, leaveFullscreen } from './ShowScreen';
import { TeachDialogs } from '../teach/TeachDialogs';
import { TeachDock } from '../teach/TeachDock';
import { TeachDrawer } from '../teach/TeachDrawer';
import { TeachLayer } from '../teach/TeachLayer';
import { makeTeachStore, MemoryTeachStore } from '../teach/inkStore';
import { TeachModel } from '../teach/teachModel';
import { useTeachRoster } from '../teach/useTeachRoster';
import './ops.css';
import './account.css';
import '../teach/teach.css';

export interface Entry {
  key: string;
  title: string;
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
  /** Nhóm trong tab Bài giảng của ngăn Quản lớp (mốc 13a): Giáo trình (bài theo lộ trình) hoặc Thư viện. */
  group?: 'curriculum' | 'library';
}

/** Các mục của buổi theo thứ tự: bài theo lộ trình trước, rồi mục thêm. */
export function entriesOf(s: JourneySession): Entry[] {
  const path = s.lesson.items
    .filter((i) => i.itemId)
    .map((i) => ({
      key: `p:${i.branch}`,
      title: i.title ?? 'Bài',
      kind: (i.kind === 'course' ? 'lesson' : 'item') as Entry['kind'],
      ref: i.itemId!,
      group: 'curriculum' as const,
    }));
  // Tài nguyên trên cùng của lesson đã thêm vào buổi không hiện hai lần.
  const added = new Set(s.items.map((i) => i.ref));
  return [
    ...path.filter((p) => !added.has(p.ref)),
    // Mục bị vô hiệu không chiếu được.
    ...s.items
      .filter((i) => !i.disabled)
      .map((i) => ({
        key: `i:${i.id}`,
        title: i.title,
        kind: i.kind,
        ref: i.ref,
        group: i.group === 'curriculum' ? ('curriculum' as const) : ('library' as const),
      })),
  ];
}

/** Dạy thử một tài nguyên của Thư viện (không có buổi, lớp, học sinh; không lưu vào buổi nào). */
export interface Trial {
  /** Mã mục thư viện. */
  id: string;
  /** Nơi "Thoát" về khi không còn bước lùi. */
  back: string;
  /** Dạy thử ngay trên màn sửa (không đổi màn): thoát thì gọi hàm này, không đi đâu. */
  onClose?: () => void;
  /** Dạy thử bản đang sửa: phần nội dung dựng từ bản nháp, thay cho bản đang dùng. */
  draft?: { title: string; headed: boolean; node: ReactNode };
}

export function TeachShell({
  sid,
  cid,
  seid,
  trial,
}: {
  sid: string;
  cid: string;
  seid: string;
  trial?: Trial;
}) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${seid}`;
  const [s, setS] = useState<JourneySession | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cur, setCur] = useState(0);
  const [joined, setJoined] = useState(0);
  const [codeOpen, setCodeOpen] = useState(true);
  const [help, setHelp] = useState(false);
  // Ghi chú, công cụ dạy, ngăn Quản lớp (mốc 13a): trạng thái nằm ở mô hình riêng, lưu theo buổi.
  const m = useMemo(() => {
    const model = new TeachModel(
      trial ? `thu-${trial.id}` : seid,
      trial ? new MemoryTeachStore() : makeTeachStore(),
    );
    // Dạy thử: ngăn Quản lớp mở ở Bài giảng; vòng quay dùng dãy số (không có học sinh).
    if (trial) {
      model.tab = 'les';
      model.wh.kind = 'num';
    }
    return model;
  }, [seid, trial]);
  useEffect(() => {
    void m.hydrate();
    return () => m.flushSave();
  }, [m]);
  const ctl = useRef<{ step: (dir: 'prev' | 'next') => void } | null>(null);
  const onCtl = useCallback((c: { step: (dir: 'prev' | 'next') => void } | null) => {
    ctl.current = c;
  }, []);
  const roster = useTeachRoster(trial ? '' : sid, cid, seid, s?.scheduledAt ?? null);
  const [trialTitle, setTrialTitle] = useState('');
  const [info, setInfo] = useState<ItemInfo | null>(null);
  const [klass, setKlass] = useState('');
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  // Tên lớp cho đường dẫn của thanh đầu.
  useEffect(() => {
    if (trial) return;
    void api<{ className: string }>('GET', `/schools/${sid}/classes/${cid}/students`).then(
      (r) => r.ok && setKlass(r.data.className),
    );
  }, [sid, cid, trial]);
  const loadJourney = useCallback(() => {
    if (trial) return;
    void api<Journey>('GET', `/schools/${sid}/classes/${cid}/journey`).then((r) => {
      if (!r.ok) return setErr(r.message);
      const x = r.data.sessions.find((y) => y.id === seid);
      if (!x) setErr('Không có buổi này.');
      else setS(x);
    });
  }, [sid, cid, seid, trial]);
  useEffect(loadJourney, [loadJourney]);
  const list = useMemo<Entry[]>(
    () =>
      trial
        ? [
            {
              key: 'thu',
              title: trialTitle || 'Tài nguyên đang thử',
              kind: 'item',
              ref: trial.id,
              group: 'library',
            },
          ]
        : s
          ? entriesOf(s)
          : [],
    [s, trial, trialTitle],
  );
  const item = list[cur] ?? null;
  // Số học sinh đã vào, đọc lại 5 giây một lần.
  useEffect(() => {
    if (trial) return;
    const tick = () =>
      void api<{ joined: number }>('GET', `${base}/joined`).then(
        (r) => r.ok && setJoined(r.data.joined),
      );
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [base, trial]);
  // Mục không phải bài app: một trang duy nhất (nét vẽ theo mục). Bài app báo trang qua `onPage` của trình dạy.
  useEffect(() => {
    if (item && item.kind !== 'lesson')
      m.setContent(item.key, { id: '0', at: 0, count: 1, name: item.title });
  }, [item, m]);
  // Báo mục đang chiếu (màn chờ học sinh hiện tên bài).
  useEffect(() => {
    if (item && !trial) void api('PUT', `${base}/current`, { title: item.title });
  }, [base, item, trial]);
  // Tài nguyên ngoài app: đọc đường xem.
  useEffect(() => {
    if (!item || item.kind !== 'item') return;
    let stale = false;
    void libApi()
      ?.item(item.ref)
      .then(
        (x) => {
          if (stale) return;
          setInfo(x);
          if (trial) setTrialTitle(x.title);
        },
        () => !stale && setInfo(null),
      );
    return () => {
      stale = true;
    };
  }, [item, trial]);
  if (err)
    return (
      <div className="teach-shell teach-shell--msg">
        <p>{err}</p>
        <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${cid}`}>
          Về trang lớp
        </a>
      </div>
    );
  if (!s && !trial) return <div className="loading">Đang mở buổi…</div>;
  const code = s?.joinCode ?? null;
  const viewUrl =
    item?.kind === 'item'
      ? (info?.launchUrl ?? info?.fileUrl ?? info?.url ?? null)
      : item?.kind === 'file'
        ? `/api/v1/schools/${sid}/classes/${cid}/files/${item.ref}/raw`
        : item?.kind === 'link'
          ? item.ref
          : null;
  // Link ngoài không nhúng được (không phải YouTube): hiện địa chỉ và nút mở ở tab mới, không khung trắng.
  const linkCard =
    !!viewUrl &&
    (item?.kind === 'link' || (info?.kind === 'link' && info.id === item?.ref)) &&
    !youtubeEmbed(viewUrl);
  // Mục có khung tương tác mở ở khung của app (SPEC §11.7).
  const mine = item?.kind === 'item' && info?.id === item.ref ? info : null;
  const framed = mine && isFramed(mine.kind) ? mine : null;
  const Framed =
    framed?.kind === 'video'
      ? VideoPlay
      : framed?.kind === 'reading'
        ? ReadingPlay
        : framed?.kind === 'pdf'
          ? PdfPlay
          : framed?.kind === 'image'
            ? ImagePlay
            : framed?.kind === 'maptour'
              ? MapTourPlay
              : AudioPlay;
  // Loại đã chuyển sang §11.8 (Audio, Video, Hình ảnh): thanh đầu "Đang dạy"; loại khác làm đúng lượt.
  const draft = trial?.draft ?? null;
  const headed = draft
    ? draft.headed
      ? { title: draft.title }
      : null
    : framed && ['audio', 'video', 'image'].includes(framed.kind)
      ? framed
      : null;
  const sessionPage = sessionHash(sid, cid, seid);
  /** Rời màn dạy về nơi đã vào (Hôm nay, Trang buổi); buổi vẫn đang dạy. */
  const leave = () => {
    m.flushSave();
    leaveFullscreen();
    if (trial?.onClose) trial.onClose();
    else goBack(trial ? trial.back : sessionPage);
  };
  // Sản phẩm học sinh đang chiếu thay nội dung của mục (từ tab Bài giảng / BTVN).
  const work = m.work;
  return (
    <div
      className={`teach-shell${headed ? ' teach-shell--headed' : ''}${trial?.onClose ? ' teach-shell--over' : ''}`}
      data-testid="teach-shell"
    >
      {headed && (
        <ScreenHead
          testId="teach-head"
          backTest="teach-exit"
          back={leave}
          crumbs={
            trial
              ? trial.onClose
                ? []
                : [{ label: 'Thư viện', href: trial.back }]
              : [
                  { label: klass ? `Lớp ${klass}` : 'Lớp', href: `#/truong/${sid}/lop/${cid}` },
                  { label: whenText(s!.scheduledAt), href: sessionPage },
                ]
          }
          leaf={draft?.title ?? headed.title}
        >
          {code && <TeachCode code={code} joined={joined} />}
          <span className="shead__tag">{trial ? 'Dạy thử' : 'Đang dạy'}</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="teach-full"
            onClick={full ? leaveFullscreen : enterFullscreen}
          >
            {full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          </button>
        </ScreenHead>
      )}
      <div className="teach-shell__main">
        <div className="teach-shell__stage">
          <TeachLayer m={m}>
            {work ? (
              <iframe
                key={work.id}
                className="teach-shell__frame"
                src={work.url}
                title={work.title}
              />
            ) : (
              <>
                {!item && (
                  <div className="teach-shell--msg">
                    <p>Buổi chưa có bài nào. Thêm bài, tài nguyên ở thẻ buổi.</p>
                  </div>
                )}
                {item?.kind === 'lesson' && (
                  <Teach
                    key={item.key}
                    id={item.ref}
                    storage={storage}
                    notes={notes}
                    events={eventSink}
                    prepare={themed}
                    onExit={() => undefined}
                    onPage={(p) =>
                      m.setContent(item.key, {
                        ...p,
                        step: (d) => ctl.current?.step(d > 0 ? 'next' : 'prev'),
                      })
                    }
                    onCtl={onCtl}
                    noBar
                    embedded
                  />
                )}
                {draft && item && (
                  <div className="teach-shell__draft" key={item.key}>
                    {draft.node}
                  </div>
                )}
                {!draft && framed && (
                  <Framed key={item!.key} id={framed.id} embedded onExit={() => undefined} />
                )}
                {!draft && item && item.kind !== 'lesson' && viewUrl && !framed && linkCard && (
                  <WebFrame
                    key={item.key}
                    kind="link"
                    title={item.title}
                    url={viewUrl}
                    external={viewUrl}
                  />
                )}
                {!draft && item && item.kind !== 'lesson' && viewUrl && !framed && !linkCard && (
                  <iframe
                    key={item.key}
                    className="teach-shell__frame"
                    // YouTube chặn trang xem trong khung: chiếu bản nhúng (0.13.4).
                    src={youtubeEmbed(viewUrl) ?? viewUrl}
                    title={item.title}
                    allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                  />
                )}
                {!draft && item && item.kind !== 'lesson' && !viewUrl && !framed && (
                  <div className="loading">Đang mở…</div>
                )}
              </>
            )}
          </TeachLayer>
          {/* Màn có thanh đầu thì mã buổi nằm trên thanh. */}
          {code && !headed && (
            <div
              className={
                codeOpen ? 'teach-shell__code' : 'teach-shell__code teach-shell__code--min'
              }
              data-testid="shell-code"
            >
              {codeOpen && (
                <Qr text={sessionLink(location.origin, code)} width={84} testId="session-qr" />
              )}
              <span>
                Mã buổi
                <b className="acc-code" data-testid="session-code">
                  {code}
                </b>
                <small data-testid="code-joined">Đã vào {joined}</small>
              </span>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => setCodeOpen(!codeOpen)}
                aria-expanded={codeOpen}
                data-testid="code-toggle"
              >
                {codeOpen ? 'Thu nhỏ' : 'Hiện QR'}
              </button>
            </div>
          )}
        </div>
        <TeachDrawer
          m={m}
          base={base}
          list={list}
          cur={cur}
          onPick={setCur}
          onChange={loadJourney}
          roster={roster}
          joined={joined}
          trial={!!trial}
          session={s}
        />
      </div>
      <TeachDock m={m} onExit={leave} onHelp={() => setHelp(true)} />
      <TeachDialogs m={m} help={help} onHelp={setHelp} />
    </div>
  );
}

/**
 * Mở màn dạy của buổi (nút "Giảng bài", 0.13.9): mặc định Trình chiếu, không cấp mã, không đổi trạng thái buổi.
 * Live bật riêng ở tab Live.
 */
export function openTeach(sid: string, cid: string, seid: string) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  keepSessionPage(sid, cid, seid);
  go(`#/day/${sid}/${cid}/${seid}`);
}
