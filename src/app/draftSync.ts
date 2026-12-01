// Tự lưu bản đang sửa của một tài nguyên (SPEC §11.8): giữ trên máy rồi gửi máy chủ theo nhịp, mất mạng thì thử
// lại, bản đã đổi nơi khác thì dừng gửi; và khóa "một thẻ sửa".
import { useEffect, useRef, useState } from 'react';
import { LOCAL_MS, RETRY_MS, sendAt } from '../core/saveRhythm';
import { Offline, StaleItem } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { dropKept, writeKept } from './keepLocal';

export type Trouble = '' | 'offline' | 'stale' | 'failed';

interface Version<S> {
  state: S;
  /** Dấu nội dung của `state`: bằng bản đã gửi thì không còn gì để gửi. */
  sig: string;
  /** Gửi được (ví dụ tên không trống). */
  valid: boolean;
}

export function useDraftSync<S>({
  user,
  id,
  state,
  sig,
  valid,
  initialRev,
  initialPending,
  active,
  put,
}: Version<S> & {
  user: string;
  id: string;
  initialRev: number;
  initialPending: boolean;
  /** Thẻ này được sửa. */
  active: boolean;
  put: (state: S, rev: number) => Promise<{ editRev: number; pending: boolean }>;
}) {
  const [first] = useState(sig);
  const rev = useRef(initialRev);
  const sent = useRef(first);
  const [sentSig, setSentSig] = useState(first);
  const pending = useRef(initialPending);
  const [isPending, setPending] = useState(initialPending);
  const [sending, setSending] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>('');
  const failed = useRef('');
  const times = useRef<{ first: number | null; last: number; sent: number | null }>({
    first: null,
    last: 0,
    sent: null,
  });
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  /** Đã bỏ phần ở đây: không giữ, không gửi nữa. */
  const gone = useRef(false);
  const live = useRef<Version<S>>({ state, sig, valid });
  const api = useRef(put);
  useEffect(() => {
    live.current = { state, sig, valid };
    api.current = put;
  });

  const keep = () =>
    writeKept(user, id, { editRev: rev.current, data: live.current.state as unknown });
  /** Gửi ngay (`now`: bản khác bản trên màn, ví dụ dùng lại tên cũ). Các lần gửi nối tiếp nhau. */
  const send = (now?: Version<S>) => {
    const run = chain.current.then(async () => {
      const v = now ?? live.current;
      if (!v.valid || v.sig === sent.current || gone.current) return;
      times.current = { ...times.current, first: null, sent: Date.now() };
      setSending(true);
      try {
        const r = await api.current(v.state, rev.current);
        rev.current = r.editRev;
        sent.current = v.sig;
        pending.current = r.pending;
        failed.current = '';
        setSentSig(v.sig);
        setPending(r.pending);
        setTrouble('');
        if (live.current.sig === v.sig) dropKept(user, id);
      } catch (e) {
        failed.current = v.sig;
        keep();
        setTrouble(e instanceof StaleItem ? 'stale' : e instanceof Offline ? 'offline' : 'failed');
        throw e;
      } finally {
        setSending(false);
      }
    });
    chain.current = run.catch(() => undefined);
    return run;
  };
  const sendRef = useRef(send);
  const keepRef = useRef(keep);
  useEffect(() => {
    sendRef.current = send;
    keepRef.current = keep;
  });

  /* Mỗi lần sửa: ghi giờ, giữ trên máy sau 0,5 giây. Thẻ chỉ xem không đụng phần giữ của thẻ đang sửa. */
  useEffect(() => {
    if (gone.current || !active) return;
    if (sig === sent.current) {
      times.current.first = null;
      dropKept(user, id);
      return;
    }
    const at = Date.now();
    times.current = { ...times.current, first: times.current.first ?? at, last: at };
    const t = setTimeout(() => keepRef.current(), LOCAL_MS);
    return () => clearTimeout(t);
  }, [active, sig, user, id]);
  /* Gửi máy chủ theo nhịp. */
  useEffect(() => {
    if (!active || !valid || sig === sent.current) return;
    if (trouble === 'stale' || trouble === 'offline') return;
    if (trouble === 'failed' && failed.current === sig) return;
    const at = sendAt({
      first: times.current.first ?? Date.now(),
      last: times.current.last,
      sent: times.current.sent,
    });
    const t = setTimeout(
      () =>
        void sendRef.current().catch((e: Error) => {
          // Mất mạng, bản đã đổi: đã có trạng thái riêng ở đầu màn.
          if (!(e instanceof Offline) && !(e instanceof StaleItem)) toast(e.message, 'error');
        }),
      Math.max(0, at - Date.now()),
    );
    return () => clearTimeout(t);
  }, [active, valid, sig, sentSig, trouble]);
  /* Mất mạng: có mạng lại thì tự lưu (máy chủ tắt không báo "có mạng" nên thử thêm theo giờ). */
  useEffect(() => {
    if (!active || trouble !== 'offline') return;
    const again = () => {
      if (!live.current.valid) return;
      if (live.current.sig === sent.current) setTrouble('');
      else void sendRef.current().catch(() => undefined);
    };
    addEventListener('online', again);
    const t = setInterval(again, RETRY_MS);
    return () => {
      removeEventListener('online', again);
      clearInterval(t);
    };
  }, [active, trouble]);
  /* Đóng thẻ khi chưa gửi: giữ trên máy và cảnh báo; rời màn thì gửi nốt. */
  useEffect(() => {
    if (!active) return;
    const unsent = () => !gone.current && live.current.sig !== sent.current;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!unsent()) return;
      keepRef.current();
      e.preventDefault();
    };
    addEventListener('beforeunload', onUnload);
    return () => {
      removeEventListener('beforeunload', onUnload);
      if (!unsent()) return;
      keepRef.current();
      if (live.current.valid) void sendRef.current().catch(() => undefined);
    };
  }, [active]);

  return {
    unsent: sig !== sentSig,
    sending,
    trouble,
    pending: isPending,
    flush: send,
    /** Số phiên bản và "còn chờ áp dụng" mới nhất (đọc sau `flush`). */
    latest: () => ({ rev: rev.current, pending: pending.current }),
    drop: () => {
      gone.current = true;
      dropKept(user, id);
    },
  };
}

const lockName = (id: string) => `sc-sua:${id}`;

/** Đang có thẻ giữ quyền sửa mục này. */
export async function editingElsewhere(id: string) {
  const all = await navigator.locks?.query();
  return !!all?.held?.some((l) => l.name === lockName(id));
}

/** Một thẻ sửa một mục: thẻ mở sau chỉ xem. Trình duyệt không có khóa (mạng thường) thì mọi thẻ đều sửa được. */
export function useTabLock(id: string): 'wait' | 'own' | 'other' {
  const [state, setState] = useState<'wait' | 'own' | 'other'>(() =>
    navigator.locks ? 'wait' : 'own',
  );
  useEffect(() => {
    if (!navigator.locks) return;
    let release: (() => void) | null = null;
    let off = false;
    // Chờ một nhịp: màn dựng lại ngay (khóa cũ chưa kịp trả) không bị coi là thẻ khác.
    const t = setTimeout(() => {
      void navigator.locks.request(lockName(id), { ifAvailable: true }, (lock) => {
        if (off) return;
        setState(lock ? 'own' : 'other');
        if (!lock) return;
        return new Promise<void>((done) => (release = done));
      });
    }, 50);
    return () => {
      off = true;
      clearTimeout(t);
      release?.();
    };
  }, [id]);
  return state;
}
