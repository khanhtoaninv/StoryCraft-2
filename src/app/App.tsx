import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { resourceHash } from './resourceActions';
import { validateCourse } from '../core/validate';
import { OverlayHost, toast } from '../ui/overlay';
import { applyMode, initMode, initMotion, writePref, type UiMode } from '../ui/prefs';
import { eventSink, libApi, notes, openForEdit, storage, store, useEditor, whereNow } from './ctx';
import { askReshare, leftEditing } from './editEntry';
import { blockLeave } from './leaveGuard';
import { themed } from './systemTheme';
import { Editor } from './Editor';
import { Teach } from '../player/Teach';
import { Home } from './Home';
import { goBack, replaceHash } from './navBack';
import { PlayLayer } from './PlayLayer';
import { homeOf, parseAccountHash, type AccountRoute } from './accountRoutes';
import { useAccount } from './accountState';
import { ForcePassword } from './ForcePassword';

// Màn tài khoản / quản trị trường (mốc 11) tải riêng khi mở.
const AccountPages = lazy(() =>
  import('./AccountPages').then((m) => ({ default: m.AccountPages })),
);
const TeachShell = lazy(() => import('./TeachShell').then((m) => ({ default: m.TeachShell })));
import { installImageIntake } from './imageIntake';
import './app.css';

/** Course đang mở nằm trên địa chỉ (#/c/<id>) để tải lại trang vẫn mở đúng course. */
const idFromHash = () => /^#\/c\/(.+)$/.exec(location.hash)?.[1] ?? null;
/** Chế độ Dạy của một course: #/play/<id>. */
const playFromHash = () => /^#\/play\/(.+)$/.exec(location.hash)?.[1] ?? null;
/** Một lối dạy (S1c): #/day/<trường>/<lớp>/<buổi>. */
const dayFromHash = () => {
  const m = /^#\/day\/([\w-]+)\/([\w-]+)\/([\w-]+)$/.exec(location.hash);
  return m ? { sid: m[1], cid: m[2], seid: m[3] } : null;
};

/** Dạy thử một tài nguyên của Thư viện: #/day-thu/<mã mục>. */
const trialFromHash = () => {
  const m = /^#\/day-thu\/([\w-]+)(?:\?ve=([^&]*))?$/.exec(location.hash);
  if (!m) return null;
  // `ve`: nơi quay về khi thoát (trang buổi); chỉ nhận đường trong app.
  const ve = m[2] ? decodeURIComponent(m[2]) : '';
  return { id: m[1], ve: /^#\/[\w\-./?=&%]*$/.test(ve) ? ve : '' };
};

export function App() {
  const [mode, setMode] = useState<UiMode>(initMode);
  useState(initMotion);
  const [route, setRoute] = useState<string | null>(idFromHash);
  const [playId, setPlayId] = useState<string | null>(playFromHash);
  const [day, setDay] = useState(dayFromHash);
  const [trial, setTrial] = useState(trialFromHash);
  const trialId = trial?.id;
  const trialVe = trial?.ve;
  const trialProp = useMemo(
    () => (trialId ? { id: trialId, back: trialVe || resourceHash(trialId) } : undefined),
    [trialId, trialVe],
  );
  const [account, setAccount] = useState<AccountRoute | null>(() =>
    parseAccountHash(location.hash),
  );
  const openId = useEditor((s) => s.course?.id ?? null);

  const toggleMode = () => {
    const next: UiMode = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    applyMode(next);
    writePref('mode', next);
  };

  useEffect(() => installImageIntake(), []);

  useEffect(() => {
    const onHash = (e: HashChangeEvent) => {
      // Màn sửa còn thay đổi chưa lưu: hỏi trước, chưa đổi màn.
      if (blockLeave(e.oldURL)) return;
      // Rời nơi sửa một mục đã "khóa lại để sửa" thì hỏi chia sẻ lại.
      const left = leftEditing(new URL(e.oldURL).hash, location.hash);
      const lib = libApi();
      if (left && lib) void askReshare(lib, left);
      setRoute(idFromHash());
      setPlayId(playFromHash());
      setDay(dayFromHash());
      setTrial(trialFromHash());
      setAccount(parseAccountHash(location.hash));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Bài của tài khoản về "Của tôi" ở Thư viện; bài trên máy về "Course trên máy".
  const goHome = useCallback(() => {
    location.hash = whereNow().kind === 'account' ? '#/kho/cua-toi' : '#/soan';
  }, []);

  // "Thoát" của màn Dạy: về nơi đã vào; mở thẳng từ ngoài thì về Thư viện (bài trên máy: Course trên máy).
  const leavePlay = useCallback(
    () => goBack(whereNow().kind === 'account' ? '#/kho' : '#/soan'),
    [],
  );

  useEffect(() => {
    let stale = false;
    void (async () => {
      if (!route) {
        if (store.getState().course) await store.close();
        return;
      }
      if (store.getState().course?.id === route) return;
      await store.flush();
      // Bài trên máy chủ (mốc 11 đợt 5): xin khóa trước khi mở; người khác đang sửa thì chỉ xem.
      const opened = await openForEdit(decodeURIComponent(route)).catch((e: Error) => {
        toast(`Không mở được bài: ${e.message}`, 'error');
        return undefined;
      });
      if (stale) return;
      if (opened === undefined) {
        goHome();
        return;
      }
      // Vẽ theo theme chung của hệ thống; chưa tính là thay đổi của bài (SPEC §7.6).
      const data = opened?.course ? await themed(opened.course) : null;
      if (stale) return;
      const v = data ? validateCourse(data) : null;
      if (!v?.ok) {
        toast(
          data
            ? `Course bị lỗi dữ liệu: ${v && !v.ok ? v.errors[0] : ''}`
            : 'Không tìm thấy course.',
          'error',
        );
        goHome();
        return;
      }
      store.open(v.course, {
        seq: opened?.seq,
        viewOnly: opened?.viewOnly ?? null,
        lockDone: opened?.seq !== undefined,
      });
      if (v.mergedAssets)
        toast(
          `Đã gộp ${v.mergedAssets} tài nguyên trùng nội dung (ảnh, âm, video giống hệt nhau).`,
        );
    })();
    return () => {
      stale = true;
    };
  }, [route, goHome]);

  // S0: địa chỉ gốc đưa người đã đăng nhập về trang đầu theo vai; course trên máy ở `#/soan`.
  const acc = useAccount();
  useEffect(() => {
    const root = !location.hash || location.hash === '#' || location.hash === '#/';
    if (root && acc.status === 'in' && !acc.offline) replaceHash(homeOf(acc.me));
  }, [acc]);

  // Mật khẩu tạm: chỉ màn đặt mật khẩu mới cho tới khi đổi xong.
  if (acc.status === 'in' && acc.me.user.mustChangePassword)
    return (
      <>
        <ForcePassword />
        <OverlayHost />
      </>
    );

  return (
    <>
      {trial ? (
        <Suspense fallback={<div className="loading">Đang tải…</div>}>
          <TeachShell key={trial.id} sid="" cid="" seid="" trial={trialProp!} />
        </Suspense>
      ) : day ? (
        <Suspense fallback={<div className="loading">Đang tải…</div>}>
          <TeachShell key={day.seid} sid={day.sid} cid={day.cid} seid={day.seid} />
        </Suspense>
      ) : account ? (
        <Suspense fallback={<div className="loading">Đang tải…</div>}>
          <AccountPages route={account} />
        </Suspense>
      ) : playId ? (
        <Teach
          id={decodeURIComponent(playId)}
          storage={storage}
          notes={notes}
          events={eventSink}
          prepare={themed}
          onExit={leavePlay}
        />
      ) : route && openId === decodeURIComponent(route) ? (
        <Editor mode={mode} onToggleMode={toggleMode} onHome={goHome} />
      ) : route ? (
        <div className="loading">Đang mở course…</div>
      ) : (
        <Home
          mode={mode}
          onToggleMode={toggleMode}
          onOpen={(id) => (location.hash = `#/c/${encodeURIComponent(id)}`)}
          onTeach={(id) => {
            // Toàn màn hình phải xin ngay trong lúc bấm; bị từ chối thì vẫn dạy trong cửa sổ.
            void document.documentElement.requestFullscreen?.().catch(() => undefined);
            location.hash = `#/play/${encodeURIComponent(id)}`;
          }}
        />
      )}
      <PlayLayer />
      <OverlayHost />
    </>
  );
}
