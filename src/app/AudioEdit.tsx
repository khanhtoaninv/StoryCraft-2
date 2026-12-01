// Màn sửa một mục Audio theo cách lưu mới (SPEC §11.8; bố cục cũ đến khi làm màn sửa mới): mọi thay đổi tự lưu
// vào bản đang sửa; "Thoát" (cả Esc, đường dẫn) áp dụng; "Xem thử" mở khung theo bản đang sửa.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { audioQuestionError } from '../core/audioKit';
import { api } from '../core/apiClient';
import { Offline, StaleItem, type AudioDraftView, type LibApi } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { audioDraft, draftData, type AudioDraft } from './audioDraft';
import { AudioEditor, type PreviewStart } from './AudioEditor';
import { AudioPreview } from './AudioPreview';
import { editingElsewhere, useDraftSync, useTabLock } from './draftSync';
import { editHash } from './editEntry';
import { record, redo, startHistory, undo, type History } from './editHistory';
import { dropKept, readKept } from './keepLocal';
import { useLeaveGate } from './leaveGuard';
import { Card } from './OpsKit';
import { placeCrumbs } from './libPlace';
import { ScreenHead } from './ScreenHead';
import { dropSessionLink, readSessionLink, takeSelectName } from './newItem';
import { useItemPlace } from './useLibPlace';
import { guard, resourceHash } from './resourceActions';
import { askStale } from './staleAsk';
import './ops.css';

/** Một bước Hoàn tác: tên và phần soạn. */
interface Snap {
  title: string;
  d: AudioDraft;
}

export const APPLIED = 'Đã áp dụng. Người đang mở nhận bản mới khi mở lại.';

const snapOf = (v: AudioDraftView): Snap => ({
  title: v.title,
  d: { ...audioDraft(v), file: v.file },
});
/** Thứ gửi lên máy chủ. Tên trống thì không gửi tên. */
const bodyOf = (s: Snap) => ({
  title: s.title.trim() || undefined,
  file: s.d.file,
  data: draftData(s.d),
});
const sigOf = (s: Snap) => JSON.stringify([s.title.trim(), s.d.file?.hash, draftData(s.d)]);

/** Phần chưa lưu thành một mục mới: nhân bản mục rồi ghi phần đó làm bản đang sửa của mục mới. Trả mã mục mới. */
async function saveCopy(lib: LibApi, id: string, s: Snap, oldTitle: string) {
  const made = await lib.copyItem(id);
  const v = await lib.draft(made.id);
  const body = bodyOf(s);
  await lib.putDraft(made.id, {
    ...body,
    // Không đổi tên ở đây thì bản sao giữ tên "(bản sao)".
    title: body.title === oldTitle ? undefined : body.title,
    editRev: v.editRev,
  });
  toast('Đã lưu thành bản sao.');
  return made.id;
}

type Loaded =
  { locked: string; title: string } | { view: AudioDraftView; user: string; reloaded: boolean };

export function AudioEdit({ lib, id }: { lib: LibApi; id: string }) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const [got, setGot] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Đổi sau mỗi lần "Tải bản mới". */
  const [round, setRound] = useState(0);
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const live = await lib.audio(id);
        if (off) return;
        if (!live.canEdit) {
          setGot({
            locked: live.editReason ?? 'Bạn không có quyền sửa mục này.',
            title: live.title,
          });
          return;
        }
        let view = await lib.draft(id);
        // Thẻ khác đang sửa thì phần giữ trên máy là của thẻ đó.
        const kept = (await editingElsewhere(id)) ? null : readKept<Snap>(user, id);
        if (off) return;
        // Máy còn bản chưa gửi: cùng phiên bản thì gửi tiếp; khác thì hỏi.
        if (kept && sigOf(kept.data) !== sigOf(snapOf(view))) {
          if (kept.editRev === view.editRev) {
            try {
              await lib.putDraft(id, { ...bodyOf(kept.data), editRev: view.editRev });
            } catch (e) {
              if (e instanceof Offline) throw e;
              toast(`Không gửi được phần giữ trên máy: ${(e as Error).message}`, 'error');
            }
          } else {
            const choice = await askStale();
            if (off) return;
            if (choice === null) return go(resourceHash(id));
            if (choice === 'copy') {
              const made = await saveCopy(lib, id, kept.data, view.liveTitle);
              dropKept(user, id);
              go(editHash(made));
              return;
            }
          }
          dropKept(user, id);
          view = await lib.draft(id);
        }
        if (!off) setGot({ view, user, reloaded: round > 0 });
      } catch (e) {
        if (!off) setError((e as Error).message);
      }
    })();
    return () => {
      off = true;
    };
  }, [lib, id, user, round]);
  const reload = useCallback(() => {
    setGot(null);
    setRound((n) => n + 1);
  }, []);

  if (error || !got)
    return (
      <Shell title="Sửa tài nguyên">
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
  if ('locked' in got)
    return (
      <Shell title={`Sửa: ${got.title}`}>
        <Card title="Chưa sửa được" testId="edit-locked">
          <p className="acc-muted">{got.locked}</p>
          <p className="acc-row">
            <a className="ui-btn ui-btn--line" href={resourceHash(id)}>
              Về trang Chi tiết
            </a>
          </p>
        </Card>
      </Shell>
    );
  return (
    <Screen
      key={`${id}:${round}`}
      lib={lib}
      id={id}
      view={got.view}
      user={got.user}
      reloaded={got.reloaded}
      reload={reload}
    />
  );
}

function Screen({
  lib,
  id,
  view,
  user,
  reloaded,
  reload,
}: {
  lib: LibApi;
  id: string;
  view: AudioDraftView;
  user: string;
  /** Vừa "Tải bản mới": chưa sửa gì thì thoát không tự áp dụng. */
  reloaded: boolean;
  reload: () => void;
}) {
  const account = useAccount();
  const place = useItemPlace(lib, account.status === 'in' ? account.me : null, id);
  const [history, setHistory] = useState<History<Snap>>(() => startHistory(snapOf(view)));
  const { title, d: draft } = history.present;
  const tab = useTabLock(id);
  const own = tab === 'own';
  const sync = useDraftSync<Snap>({
    user,
    id,
    state: history.present,
    sig: sigOf(history.present),
    valid: !!title.trim(),
    initialRev: view.editRev,
    initialPending: view.pending,
    active: own,
    put: (s, editRev) => lib.putDraft(id, { ...bodyOf(s), editRev }),
  });
  const [preview, setPreview] = useState<Snap | null>(null);
  /** Phần mở sẵn khi "Xem thử", theo thẻ đang sửa. */
  const [previewStart, setPreviewStart] = useState<PreviewStart>({});
  /** Bài tạo từ bộ chọn của buổi: "Thoát" thì thêm vào buổi rồi về buổi. */
  const [inSession] = useState(() => readSessionLink(id));
  const nameBox = useRef<HTMLInputElement>(null);
  // Bài vừa tạo: ô tên chọn sẵn (ô mở khóa khi thẻ này được quyền sửa).
  useEffect(() => {
    if (!own || !takeSelectName(id)) return;
    nameBox.current?.focus();
    nameBox.current?.select();
  }, [id, own]);
  const [leaving, setLeaving] = useState(false);
  const edited = history.past.length + history.future.length > 0;
  const noApply = reloaded && !edited;

  const change = (f: (s: Snap) => Snap) => {
    const at = Date.now();
    setHistory((h) => record(h, f(h.present), at));
  };
  const setDraft: Dispatch<SetStateAction<AudioDraft>> = (v) =>
    change((s) => {
      const d = typeof v === 'function' ? v(s.d) : v;
      return d === s.d ? s : { ...s, d };
    });

  /** Đổi địa chỉ khi còn gì chờ: đi qua cửa rời màn. */
  const gate = useRef<(to: string) => void>(() => undefined);
  const release = useLeaveGate(
    own && !noApply && (sync.pending || sync.unsent || !title.trim()),
    (to) => gate.current(to),
  );

  const solveStale = async () => {
    if (!sync.unsent) {
      sync.drop();
      reload();
      return;
    }
    const choice = await askStale();
    if (!choice) return;
    if (choice === 'reload') {
      sync.drop();
      reload();
      return;
    }
    const made = await saveCopy(lib, id, history.present, view.liveTitle);
    sync.drop();
    release();
    go(editHash(made));
  };

  /** Một cửa rời màn: tên trống, bản đã đổi, mục chưa đủ, mất mạng; rồi áp dụng. */
  const leave = async (to: string) => {
    if (leaving) return;
    const out = () => {
      release();
      location.hash = to;
    };
    const offline = async () => {
      const r = await confirmDialog({
        title: 'Mất mạng',
        body: 'Phần đang sửa đã giữ trên máy này, chưa áp dụng. Có mạng lại thì mở màn sửa để gửi tiếp.',
        confirmLabel: 'Rời màn',
        cancelLabel: 'Ở lại',
      });
      if (r.ok) out();
    };
    if (!own || noApply) return out();
    setLeaving(true);
    try {
      let snap = history.present;
      if (!snap.title.trim()) {
        const r = await confirmDialog({
          title: 'Tên đang trống',
          body: `Dùng lại tên "${view.title}" rồi rời màn?`,
          confirmLabel: 'Dùng tên cũ và rời',
          cancelLabel: 'Ở lại',
        });
        if (!r.ok) return;
        snap = { ...snap, title: view.title };
        setHistory((h) => record(h, snap, Date.now()));
      }
      if (sync.trouble === 'stale') return await solveStale();
      await sync.flush({ state: snap, sig: sigOf(snap), valid: true });
      const now = sync.latest();
      if (!now.pending) return out();
      const bad = snap.d.quiz.findIndex((q) => audioQuestionError(q));
      if (bad >= 0) {
        const r = await confirmDialog({
          title: `Câu ${bad + 1} chưa đủ`,
          body: `${audioQuestionError(snap.d.quiz[bad])} Bài đã tự lưu nhưng chưa áp dụng được.`,
          confirmLabel: 'Ở lại sửa',
          extraLabel: 'Rời màn, chưa áp dụng',
          cancelLabel: 'Đóng',
        });
        if (r.ok && r.extra) out();
        return;
      }
      await lib.applyDraft(id, now.rev);
      if (!view.fresh) toast(APPLIED);
      else if (!inSession) toast('Đã tạo, đang để riêng tư.');
      if (view.fresh && inSession) {
        const added = await api('POST', `${inSession.base}/items`, {
          kind: 'item',
          ref: id,
          title: snap.title.trim(),
          group: 'library',
          only: true,
        });
        dropSessionLink(id);
        if (added.ok) toast('Đã tạo, lưu ở Của tôi và thêm vào buổi.');
        else toast(`Đã tạo, lưu ở Của tôi. Chưa thêm được vào buổi: ${added.message}`, 'error');
        // "Thoát" về buổi; bấm đường dẫn thì đi theo đường dẫn.
        if (to === resourceHash(id)) to = inSession.back;
      }
      out();
    } catch (e) {
      if (e instanceof Offline) await offline();
      else if (e instanceof StaleItem) await solveStale();
      else toast((e as Error).message, 'error');
    } finally {
      setLeaving(false);
    }
  };

  const step = (back: boolean) => setHistory(back ? undo : redo);
  const openPreview = () =>
    void guard(async () => {
      // Gửi trước để khung đọc được tệp mới chọn; chưa gửi được vẫn xem phần đang có.
      if (own && title.trim()) await sync.flush().catch(() => undefined);
      setPreview(history.present);
    });
  const keys = useRef({ step, flush: sync.flush, exit: () => undefined as void });
  /* Bản đã đổi nơi khác: hỏi ngay (cửa rời màn tự lo khi đang thoát). */
  const stale = useRef(() => undefined as void);
  useEffect(() => {
    stale.current = () => {
      if (!leaving) void guard(solveStale);
    };
  });
  useEffect(() => {
    if (sync.trouble === 'stale' && sync.unsent) stale.current();
  }, [sync.trouble, sync.unsent]);
  useEffect(() => {
    gate.current = (to) => void guard(() => leave(to));
    keys.current = {
      step,
      flush: sync.flush,
      exit: () => void guard(() => leave(resourceHash(id))),
    };
  });
  const listening = own && !preview && !leaving;
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      // Hộp thoại đang mở: để hộp thoại xử lý. Esc ("Thoát") do thanh đầu lo.
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 's') {
        e.preventDefault();
        void keys.current.flush().catch((x: Error) => toast(x.message, 'error'));
        return;
      }
      const back = k === 'z' && !e.shiftKey;
      if (!back && k !== 'y' && !(k === 'z' && e.shiftKey)) return;
      // Ô nằm ngoài bản đang sửa (ô "Dán chữ"): để trình duyệt xử lý.
      if (el?.closest('.aud-paste, [data-own-undo]')) return;
      e.preventDefault();
      keys.current.step(back);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [listening]);

  const status =
    tab === 'other'
      ? 'Đang sửa ở thẻ khác'
      : sync.trouble === 'stale'
        ? 'Bản đã đổi nơi khác'
        : !title.trim()
          ? 'Chưa lưu: tên đang trống'
          : sync.trouble === 'offline'
            ? 'Mất mạng · đã giữ trên máy'
            : sync.trouble === 'failed'
              ? 'Chưa lưu'
              : sync.sending || sync.unsent
                ? 'Đang lưu…'
                : sync.pending
                  ? 'Đã tự lưu · Thoát để áp dụng'
                  : 'Đã tự lưu';

  const crumbs =
    inSession && view.fresh
      ? [
          { label: inSession.klass, href: inSession.back },
          { label: inSession.session, href: inSession.back },
        ]
      : placeCrumbs(place);

  return (
    <Shell
      title={`Sửa: ${view.liveTitle}`}
      bare
      head={
        <ScreenHead
          testId="edit-bar"
          backTest="edit-exit"
          back={leaving ? null : () => keys.current.exit()}
          esc={!preview}
          crumbs={crumbs}
          version
          leaf={
            <input
              ref={nameBox}
              className="shead__title"
              aria-label="Tên tài nguyên"
              aria-invalid={!title.trim()}
              maxLength={200}
              disabled={!own || leaving}
              value={title}
              data-testid="edit-title"
              onChange={(e) => {
                const next = e.target.value;
                change((s) => ({ ...s, title: next }));
              }}
            />
          }
        >
          <span className="shead__state" role="status" data-testid="edit-state">
            {status}
          </span>
          {(sync.trouble === 'offline' || sync.trouble === 'failed') && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="edit-retry"
              disabled={sync.sending}
              onClick={() => void sync.flush().catch((e: Error) => toast(e.message, 'error'))}
            >
              Thử lại
            </button>
          )}
          {sync.trouble === 'stale' && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="edit-reload"
              onClick={() => void guard(solveStale)}
            >
              Tải bản mới
            </button>
          )}
          {(['undo', 'redo'] as const).map((k) => (
            <IconButton
              key={k}
              icon={k}
              label={k === 'undo' ? 'Hoàn tác (Ctrl+Z)' : 'Làm lại (Ctrl+Y)'}
              data-testid={`edit-${k}`}
              disabled={!own || leaving || !(k === 'undo' ? history.past : history.future).length}
              onClick={() => step(k === 'undo')}
            />
          ))}
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="edit-teach"
            onClick={openPreview}
          >
            Xem thử
          </button>
        </ScreenHead>
      }
    >
      <AudioEditor
        lib={lib}
        id={id}
        view={view}
        title={title}
        draft={draft}
        setDraft={setDraft}
        locked={!own || leaving}
        listening={listening}
        previewing={!!preview}
        onPreviewStart={setPreviewStart}
        onName={() => nameBox.current?.focus()}
      />
      {preview && (
        <AudioPreview
          id={id}
          title={preview.title.trim() || view.title}
          draft={preview.d}
          crumbs={crumbs}
          start={previewStart}
          onExit={() => setPreview(null)}
        />
      )}
    </Shell>
  );
}
