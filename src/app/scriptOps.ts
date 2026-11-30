// Lệnh của script tệp âm (SPEC §12.4): tự sinh script, Tạo âm (gọi qua máy chủ), xóa script.
// Script lưu vào course qua hàm chỉnh sửa trung tâm.
import { resolveSrc } from '../core/assetUrl';
import { withHash } from '../core/assetHash';
import { useSyncExternalStore } from 'react';
import { dataUrlToBlob, SttError, transcribe } from '../core/stt';
import { blobToDataUrl, speechFileName, synthesize, TTS_MAX_CHARS } from '../core/tts';
import { newId } from '../core/ids';
import { draftLayer } from '../core/store';
import type { ScriptLine } from '../core/types';
import { setPath } from '../lecture/card/model';
import { linesFromText } from '../lecture/script';
import { confirmDialog, toast } from '../ui/overlay';
import { store } from './ctx';

/* ---- Trạng thái đang tạo (theo id tài nguyên), để Panel hiện "Đang tạo… Hủy" ---- */
const running = new Map<string, AbortController>();
let version = 0;
const subs = new Set<() => void>();
const emit = () => {
  version++;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export function useScriptRunning(assetId: string): boolean {
  useSyncExternalStore(subscribe, () => version);
  return running.has(assetId);
}

/* ---- Đồng ý gửi ra ngoài (hỏi lần đầu, nhớ theo máy) ---- */
const CONSENT = 'sc.ai.consent';
type Sent = 'stt' | 'tts';
export async function consent(kinds: Sent[], title: string, body: string, confirmLabel: string) {
  let done: Partial<Record<Sent, boolean>> = {};
  try {
    done = JSON.parse(localStorage.getItem(CONSENT) ?? '{}') as typeof done;
  } catch {
    /* không đọc được thì hỏi */
  }
  if (kinds.every((k) => done[k])) return true;
  const r = await confirmDialog({ title, body, confirmLabel });
  if (!r.ok) return false;
  try {
    for (const k of kinds) done[k] = true;
    localStorage.setItem(CONSENT, JSON.stringify(done));
  } catch {
    /* lần sau hỏi lại */
  }
  return true;
}

/** Tự sinh script cho tài nguyên âm `assetId` bằng OpenAI. */
export async function generateScript(assetId: string): Promise<void> {
  if (running.has(assetId)) return;
  const asset = store.course.library[assetId];
  if (!asset || asset.type !== 'audio') return toast('Không tìm thấy tệp âm.', 'error');
  if (
    !(await consent(
      ['stt'],
      'Gửi âm thanh tới OpenAI?',
      `Tệp "${asset.name}" sẽ được gửi tới dịch vụ của OpenAI để chuyển thành chữ.`,
      'Đồng ý, tạo script',
    ))
  )
    return;
  if (asset.script?.lines.length) {
    const again = await confirmDialog({
      title: 'Tạo lại script?',
      body: 'Script hiện có sẽ bị thay bằng script mới (hoàn tác được bằng Ctrl Z).',
      confirmLabel: 'Tạo lại',
    });
    if (!again.ok) return;
  }
  const blob = asset.src.startsWith('r2:')
    ? await fetch(resolveSrc(asset.src)).then(
        (r) => (r.ok ? r.blob() : null),
        () => null,
      )
    : dataUrlToBlob(asset.src);
  if (!blob) return toast('Chỉ tạo được script cho tệp âm đã tải lên (không phải link).', 'error');
  const ctrl = new AbortController();
  running.set(assetId, ctrl);
  emit();
  try {
    const script = await transcribe(blob, asset.name, ctrl.signal);
    if (!script.lines.length) {
      toast('Dịch vụ không nghe được lời nào trong tệp này.', 'warn');
      return;
    }
    store.edit('Tạo script', (d) => {
      const a = d.library[assetId];
      if (a) a.script = script;
    });
    toast(`Đã tạo script: ${script.lines.length} dòng.`);
  } catch (e) {
    const err = e as SttError;
    if (err.code === 'aborted') toast('Đã hủy tạo script.');
    else toast(`Không tạo được script: ${err.message ?? String(e)}`, 'error');
  } finally {
    running.delete(assetId);
    emit();
  }
}

export function cancelScript(assetId: string) {
  running.get(assetId)?.abort();
}

/** Xóa script của tài nguyên âm (luôn hỏi, SPEC §8.8). */
export async function clearScript(assetId: string) {
  const r = await confirmDialog({
    title: 'Xóa script?',
    body: 'Script của tệp âm này sẽ bị xóa ở mọi nơi dùng tệp. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  store.edit('Xóa script', (d) => {
    const a = d.library[assetId];
    if (a) delete a.script;
  });
}

/**
 * Sửa các dòng script của tài nguyên âm qua hàm chỉnh sửa trung tâm (một bước hoàn tác).
 * Còn 0 dòng thì bỏ hẳn script. Thời gian từng từ giữ nguyên (tô từng từ chỉ khi chữ còn khớp).
 */
export function editScript(
  assetId: string,
  label: string,
  fn: (lines: ScriptLine[]) => ScriptLine[],
) {
  store.edit(label, (d) => {
    const a = d.library[assetId];
    if (!a) return;
    const lines = fn(a.script?.lines.map((l) => ({ ...l })) ?? []);
    if (!lines.length) delete a.script;
    else a.script = a.script?.words ? { lines, words: a.script.words } : { lines };
  });
}

/** Nhập hoặc dán script bằng tay: mỗi dòng chữ một dòng script (chưa có thời gian). */
export async function pasteScript(assetId: string) {
  const has = !!store.course.library[assetId]?.script?.lines.length;
  const r = await confirmDialog({
    title: 'Nhập / dán script',
    body:
      'Mỗi dòng là một dòng script. Thời gian chưa có thì khi dạy tô chữ theo ước lượng độ dài chữ.' +
      (has ? ' Script hiện có sẽ bị thay (hoàn tác được bằng Ctrl Z).' : ''),
    input: {
      label: 'Nội dung script',
      value: '',
      type: 'textarea',
      placeholder: 'Dán lời của bài nghe…',
    },
    confirmLabel: has ? 'Thay script' : 'Lưu script',
  });
  if (!r.ok) return;
  const lines = linesFromText(r.value);
  if (!lines.length) return toast('Chưa có chữ nào.', 'warn');
  store.edit('Nhập script', (d) => {
    const a = d.library[assetId];
    if (a) a.script = { lines };
  });
}

/** Định dạng giây thành m:ss. */
export const fmtTime = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Khóa trạng thái "đang tạo âm" của đối tượng (dùng chung bảng trạng thái với tạo script). */
export const speechKey = (objId: string, tag = '') => `tts:${objId}${tag ? `:${tag}` : ''}`;

/**
 * Chỗ nhận âm vừa tạo (0.6.26): `config` = nút Audio (`config.src`); `audios` = âm thứ `index` của
 * Hình / Text; `card` = một đường dẫn trong dữ liệu Content Card / Quiz Card (kèm phần cần bật).
 */
export type SpeechTarget =
  | { kind: 'config' }
  | { kind: 'audios'; index: number }
  | { kind: 'card'; path: string; partOn?: string };

/**
 * Tạo âm từ chữ (Gen Âm, SPEC §12.4) cho một chỗ gán âm của đối tượng `objId`: gửi chữ tới OpenAI
 * (tts-1, mp3), lưu tệp vào thư viện như tệp tải lên và gán vào `target`; chữ đã nhập thành script
 * nhập tay của tệp mới (Script trình chiếu). Một bước hoàn tác. Trả về true nếu xong.
 */
export async function generateSpeech(
  objId: string,
  text: string,
  voice: string,
  target: SpeechTarget = { kind: 'config' },
  tag = '',
): Promise<boolean> {
  const key = speechKey(objId, tag);
  if (running.has(key)) return false;
  const input = text.trim();
  if (!input) {
    toast('Chưa có chữ để tạo âm.', 'warn');
    return false;
  }
  if (input.length > TTS_MAX_CHARS) {
    toast(`Chữ dài ${input.length} ký tự, tối đa ${TTS_MAX_CHARS}: chưa gửi đi.`, 'error');
    return false;
  }
  if (
    !(await consent(
      ['tts'],
      'Gửi chữ tới OpenAI?',
      `Đoạn chữ (${input.length} ký tự) sẽ được gửi tới dịch vụ của OpenAI để đọc thành âm thanh.`,
      'Đồng ý, tạo âm',
    ))
  )
    return false;
  const { slideId, layerId } = store.getState();
  const ctrl = new AbortController();
  running.set(key, ctrl);
  emit();
  try {
    const blob = await synthesize(input, voice, ctrl.signal);
    const src = await blobToDataUrl(blob);
    const lines = linesFromText(input);
    let done = false;
    store.edit('Tạo âm từ chữ', (d) => {
      const o = draftLayer(d, slideId, layerId).objects.find((x) => x.id === objId);
      if (!o) return;
      const assetId = newId('a');
      d.library[assetId] = withHash({
        name: speechFileName(input),
        type: 'audio',
        src,
        ...(lines.length ? { script: { lines } } : {}),
      });
      const ref = `asset:${assetId}`;
      if (target.kind === 'config') o.config = { ...(o.config ?? {}), src: ref };
      else if (target.kind === 'audios') {
        const list = [...(o.audios ?? [])];
        while (list.length < target.index) list.push(null);
        list[target.index] = ref;
        o.audios = list;
      } else {
        const data = (
          o.type === 'quizCard' ? o.quiz : o.type === 'contentCard' ? o.card : (o.config ??= {})
        ) as Record<string, unknown> | undefined;
        if (!data) return;
        setPath(data, target.path, ref);
        // Tạo âm là để nghe: phần đang tắt thì bật luôn (như tải lên).
        if (target.partOn)
          data.parts = {
            ...((data.parts as Record<string, boolean>) ?? {}),
            [target.partOn]: true,
          };
      }
      done = true;
    });
    if (!done) {
      toast('Đối tượng không còn trên slide này: chưa gán âm.', 'warn');
      return false;
    }
    toast('Đã tạo âm. Chữ đã nhập là Script trình chiếu của âm này.');
    return true;
  } catch (e) {
    const err = e as SttError;
    if (err.code === 'aborted') toast('Đã hủy tạo âm.');
    else toast(`Không tạo được âm: ${err.message ?? String(e)}`, 'error');
    return false;
  } finally {
    running.delete(key);
    emit();
  }
}

/**
 * Card Đọc (0.10.27): Gen âm cho cả bài một lần (giọng đọc nhất quán), rồi gửi chính tệp vừa tạo cho Whisper để
 * lấy thời gian từng từ. Chữ và định dạng của bài giữ nguyên; thời gian khớp vào chữ gốc khi vẽ (`alignWords`).
 * Whisper lỗi thì vẫn giữ âm (chưa có thời gian: đoạn / câu do máy đọc). Một bước hoàn tác.
 */
export async function generateReadAudio(
  objId: string,
  text: string,
  voice: string,
): Promise<boolean> {
  const key = speechKey(objId, 'read');
  if (running.has(key)) return false;
  const input = text.trim();
  if (!input) {
    toast('Bài đọc chưa có chữ.', 'warn');
    return false;
  }
  if (input.length > TTS_MAX_CHARS) {
    toast(`Bài đọc dài ${input.length} ký tự, tối đa ${TTS_MAX_CHARS}: chưa gửi đi.`, 'error');
    return false;
  }
  if (
    !(await consent(
      ['tts', 'stt'],
      'Gửi bài đọc tới OpenAI?',
      `Chữ của bài (${input.length} ký tự) được gửi tới OpenAI để đọc thành âm (một lần cho cả bài), rồi âm vừa tạo được gửi lại để lấy thời gian từng từ.`,
      'Đồng ý, tạo âm',
    ))
  )
    return false;
  const { slideId, layerId } = store.getState();
  const ctrl = new AbortController();
  running.set(key, ctrl);
  emit();
  try {
    const blob = await synthesize(input, voice, ctrl.signal);
    const src = await blobToDataUrl(blob);
    const name = speechFileName(input);
    let script: Awaited<ReturnType<typeof transcribe>> | null = null;
    try {
      script = await transcribe(blob, name, ctrl.signal);
    } catch (e) {
      if ((e as SttError).code === 'aborted') throw e;
      toast(`Đã có âm nhưng chưa lấy được thời gian: ${(e as Error).message}`, 'warn');
    }
    let done = false;
    store.edit('Gen âm bài đọc', (d) => {
      const o = draftLayer(d, slideId, layerId).objects.find((x) => x.id === objId);
      const card = o?.card as Record<string, unknown> | undefined;
      if (!card) return;
      const assetId = newId('a');
      d.library[assetId] = withHash({
        name,
        type: 'audio',
        src,
        ...(script?.lines.length ? { script } : {}),
      });
      setPath(card, 'media.aud', `asset:${assetId}`);
      card.parts = { ...((card.parts as Record<string, boolean>) ?? {}), aud: true };
      done = true;
    });
    if (!done) {
      toast('Card không còn trên slide này: chưa gán âm.', 'warn');
      return false;
    }
    if (script?.words?.length) toast('Đã tạo âm và thời gian từng từ cho bài đọc.');
    return true;
  } catch (e) {
    const err = e as SttError;
    if (err.code === 'aborted') toast('Đã hủy tạo âm.');
    else toast(`Không tạo được âm: ${err.message ?? String(e)}`, 'error');
    return false;
  } finally {
    running.delete(key);
    emit();
  }
}

export function cancelRunning(key: string) {
  running.get(key)?.abort();
}
