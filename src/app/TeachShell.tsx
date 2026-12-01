// Một lối dạy (S1c phiên 47; SPEC 3.1, kéo phần nhẹ của mốc 13 mục 8): "Bắt đầu buổi" mở thẳng mục đầu của buổi
// toàn màn hình; góc có mã buổi + QR; thanh buổi nhỏ: các mục của buổi (bấm để chuyển), số học sinh đã vào,
// "Kết thúc". Kết thúc → Trang buổi, tab Hoạt động để ghi sổ. Chiếu PDF / Storyline trong khung có
// thanh công cụ là mốc 13: ở đây PDF, video mở trong khung xem của trình duyệt.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import type { ItemInfo } from '../core/serverLib';
import { Teach } from '../player/Teach';
import { themed } from './systemTheme';
import { confirmDialog, toast } from '../ui/overlay';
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
import './ops.css';
import './account.css';

interface Entry {
  key: string;
  title: string;
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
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
    }));
  // Tài nguyên trên cùng của lesson đã thêm vào buổi không hiện hai lần.
  const added = new Set(s.items.map((i) => i.ref));
  return [
    ...path.filter((p) => !added.has(p.ref)),
    // Mục bị vô hiệu không chiếu được.
    ...s.items
      .filter((i) => !i.disabled)
      .map((i) => ({ key: `i:${i.id}`, title: i.title, kind: i.kind, ref: i.ref })),
  ];
}

export function TeachShell({ sid, cid, seid }: { sid: string; cid: string; seid: string }) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${seid}`;
  const [s, setS] = useState<JourneySession | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cur, setCur] = useState(0);
  const [joined, setJoined] = useState(0);
  const [bar, setBar] = useState(true);
  const [codeOpen, setCodeOpen] = useState(true);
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
    void api<{ className: string }>('GET', `/schools/${sid}/classes/${cid}/students`).then(
      (r) => r.ok && setKlass(r.data.className),
    );
  }, [sid, cid]);
  useEffect(() => {
    void api<Journey>('GET', `/schools/${sid}/classes/${cid}/journey`).then((r) => {
      if (!r.ok) return setErr(r.message);
      const x = r.data.sessions.find((y) => y.id === seid);
      if (!x) setErr('Không có buổi này.');
      else setS(x);
    });
  }, [sid, cid, seid]);
  const list = useMemo(() => (s ? entriesOf(s) : []), [s]);
  const item = list[cur] ?? null;
  // Số học sinh đã vào, đọc lại 5 giây một lần.
  useEffect(() => {
    const tick = () =>
      void api<{ joined: number }>('GET', `${base}/joined`).then(
        (r) => r.ok && setJoined(r.data.joined),
      );
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [base]);
  // Báo mục đang chiếu (màn chờ học sinh hiện tên bài).
  useEffect(() => {
    if (item) void api('PUT', `${base}/current`, { title: item.title });
  }, [base, item]);
  // Tài nguyên ngoài app: đọc đường xem.
  useEffect(() => {
    if (!item || item.kind !== 'item') return;
    let stale = false;
    void libApi()
      ?.item(item.ref)
      .then(
        (x) => !stale && setInfo(x),
        () => !stale && setInfo(null),
      );
    return () => {
      stale = true;
    };
  }, [item]);
  const end = useCallback(async () => {
    const ok = await confirmDialog({
      title: 'Kết thúc buổi?',
      body: 'Mã buổi hết hiệu lực. Sang tab Hoạt động để ghi điểm danh, điểm; viết ở tab Báo cáo.',
      confirmLabel: 'Kết thúc buổi',
    });
    if (!ok.ok) return;
    const r = await api('POST', `${base}/end`);
    if (!r.ok) return toast(r.message, 'error');
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    go(sessionHash(sid, cid, seid, 'hoat-dong'));
  }, [base, sid, cid, seid]);

  if (err)
    return (
      <div className="teach-shell teach-shell--msg">
        <p>{err}</p>
        <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${cid}`}>
          Về trang lớp
        </a>
      </div>
    );
  if (!s) return <div className="loading">Đang mở buổi…</div>;
  const code = s.joinCode ?? null;
  const viewUrl =
    item?.kind === 'item'
      ? (info?.launchUrl ?? info?.fileUrl ?? info?.url ?? null)
      : item?.kind === 'file'
        ? `/api/v1/schools/${sid}/classes/${cid}/files/${item.ref}/raw`
        : item?.kind === 'link'
          ? item.ref
          : null;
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
  const headed = framed && ['audio', 'video', 'image'].includes(framed.kind) ? framed : null;
  const sessionPage = sessionHash(sid, cid, seid);
  /** Rời màn dạy; buổi vẫn đang dạy. */
  const leave = () => {
    leaveFullscreen();
    go(sessionPage);
  };
  return (
    <div
      className={headed ? 'teach-shell teach-shell--headed' : 'teach-shell'}
      data-testid="teach-shell"
    >
      {headed && (
        <ScreenHead
          testId="teach-head"
          backTest="teach-exit"
          back={leave}
          crumbs={[
            { label: klass ? `Lớp ${klass}` : 'Lớp', href: `#/truong/${sid}/lop/${cid}` },
            { label: whenText(s.scheduledAt), href: sessionPage },
          ]}
          leaf={headed.title}
        >
          {code && <TeachCode code={code} joined={joined} />}
          <span className="shead__tag">Đang dạy</span>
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
      <div className="teach-shell__stage">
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
            onExit={() => setBar(true)}
            embedded
          />
        )}
        {framed && <Framed key={item!.key} id={framed.id} embedded onExit={() => setBar(true)} />}
        {item && item.kind !== 'lesson' && viewUrl && !framed && (
          <iframe key={item.key} className="teach-shell__frame" src={viewUrl} title={item.title} />
        )}
        {item && item.kind !== 'lesson' && !viewUrl && !framed && (
          <div className="loading">Đang mở…</div>
        )}
      </div>
      {/* Màn có thanh đầu thì mã buổi nằm trên thanh. */}
      {code && !headed && (
        <div
          className={codeOpen ? 'teach-shell__code' : 'teach-shell__code teach-shell__code--min'}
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
      <nav className={bar ? 'teach-bar' : 'teach-bar teach-bar--min'} data-testid="teach-bar">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => setBar(!bar)}
          aria-expanded={bar}
        >
          {bar ? 'Thu gọn' : 'Thanh buổi'}
        </button>
        {bar && (
          <>
            {list.map((e, i) => (
              <button
                key={e.key}
                type="button"
                className="ui-btn ui-btn--line"
                aria-pressed={i === cur}
                data-testid="bar-item"
                onClick={() => setCur(i)}
              >
                {e.title}
              </button>
            ))}
            <span className="teach-bar__joined" data-testid="bar-joined">
              Đã vào {joined}
            </span>
            {item && item.kind !== 'lesson' && viewUrl && !framed && (
              <a
                className="ui-btn ui-btn--line"
                href={viewUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Mở thẻ mới
              </a>
            )}
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => void end()}
              data-testid="bar-end"
            >
              Kết thúc
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

/** Bắt đầu buổi rồi mở thẳng màn dạy (từ Lịch dạy / Trang buổi). Buổi đang dạy thì chỉ mở. */
export async function startAndTeach(sid: string, cid: string, seid: string, live = false) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  if (!live) {
    const r = await api('POST', `/schools/${sid}/classes/${cid}/sessions/${seid}/start`);
    if (!r.ok) {
      toast(r.message, 'error');
      return false;
    }
  }
  go(`#/day/${sid}/${cid}/${seid}`);
  return true;
}
