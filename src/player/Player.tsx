// Trình dạy (SPEC §10): chạy bài từ một slide, xử lý bấm / phím, layer phụ, media, hiệu ứng.
// Nội dung slide dùng theme bài giảng; thanh điều khiển là khung của app nên dùng token UI.
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from 'react';
import { layerTree, lessonRootBox, zoomBlocksOf } from '../core/courseOps';
import { hasCloseButton, layerKind, layerRevisit } from '../core/layerKinds';
import { keywordsOf, matchSentence, taskMarks } from '../core/sharedTask';
import type { SessionLog } from '../core/events';
import type { NoteBox } from '../core/storage';
import type { Course, Layer } from '../core/types';
import type { QuizAction } from '../lecture/card/quiz';
import { playEmphasis } from '../lecture/fx';
import type { NoteData } from '../core/types';
import { NotePeek, QuickNote, QuickVideo } from '../lecture/FloatView';
import { LayerClose, LayerMedia } from '../lecture/LayerMedia';
import {
  BlockZoom,
  lessonBounds,
  LessonFloat,
  LessonFrame,
  LessonInfoPanel,
  LessonShell,
} from '../lecture/LessonView';
import { assetSrc, imageItemAt, pressFxOf } from '../lecture/ObjectView';
import { pressSoundOf } from '../lecture/Scene';
import { assetIdOf } from '../lecture/script';
import { QuickScript, type ScriptAudio } from '../lecture/ScriptView';
import { floatBox, pinBoxes, placeRoot, SharedView } from '../lecture/SharedView';
import { LayerView } from '../lecture/SlideView';
import {
  courseAtBase,
  hasHeader,
  SIZE_LEVELS,
  type SizeCtl,
  type SizeLevel,
} from '../lecture/LessonHeader';
import { LevelProbe } from '../lecture/SlideView';
import { CuePopup } from '../lecture/frame/CuePopup';
import { FrameMenu } from '../lecture/frame/FrameMenu';
import { FramePanels } from '../lecture/frame/FramePanels';
import { PinPopup } from '../lecture/frame/PinPopup';
import { FRAMES, type FrameType } from '../lecture/frame/registry';
import type { FrameKind } from '../lecture/frame/types';
import type { TrackAudio } from '../lecture/track';
import { videoTrack } from './videoTrack';
import { densityK, TYPE_BASES, typeOf } from '../core/typeScale';
import { densityInfo } from '../lecture/density';
import { LESSON_BTN, LESSON_MENU_INSET } from '../lecture/lessonLayout';
import { Sound } from './media';
import { basePaused, clickAudio, isSlot, mediaBadges, Runtime, slotChildren } from './runtime';
import { toolsFor } from './tools';
import { Confetti, ZoomView } from './Zoom';
import './player.css';

/** Trạng thái Click giữ tối thiểu 180 ms (SPEC §2.4). */
const CLICK_MIN_MS = 180;
const HOLD_MS = 600;

declare global {
  interface Window {
    /** Cửa cho kiểm tự động khi đang dạy / xem trước. */
    __scPlay?: { rt: Runtime; sound: Sound; links: string[]; events: string[] };
  }
}

/** Khung hẹp hơn tỉ lệ này (rộng / cao) thì khung tương tác không chia đôi màn (SPEC §11.7). */
const NARROW_RATIO = 1.1;

function useFit(frame: Course['frame']) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      setScale(Math.min(el.clientWidth / frame.w, el.clientHeight / frame.h));
      setNarrow(el.clientHeight > 0 && el.clientWidth / el.clientHeight < NARROW_RATIO);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frame.w, frame.h]);
  return { ref, scale, narrow };
}

export function Player({
  course,
  startSlideId,
  mode,
  onExit,
  exitLabel,
  notes,
  log,
  frame: frameType,
  inline,
  noBar,
}: {
  course: Course;
  startSlideId?: string | null;
  mode: 'preview' | 'teach';
  onExit: () => void;
  /** Nhãn nút thoát ở thanh dưới (màn buổi nhúng trình dạy đổi nhãn theo toàn màn hình). */
  exitLabel?: string;
  /** Kho Take note và tài khoản hiện hành (SPEC §6.12). */
  notes: NoteBox;
  /** Nhật ký sự kiện học tập của buổi dạy (mốc 8); chỉ chế độ Dạy truyền. */
  log?: SessionLog;
  /** Khung tương tác của tài nguyên (SPEC §11.7): menu khung, bố cục đổi khi dạy. */
  frame?: FrameType;
  /** Đặt trong trang (màn xem, §11.8): không phủ màn, không thanh công cụ. */
  inline?: boolean;
  /** Không có thanh công cụ dưới: màn chứa đã có thanh đầu (§11.8 "Dạy"). */
  noBar?: boolean;
}) {
  const { rt, sound, links, events } = useMemo(() => {
    const sound = new Sound();
    const links: string[] = [];
    const events: string[] = [];
    const rt: Runtime = new Runtime(course, startSlideId ?? null, {
      playAudio: (ref, source) =>
        sound.play(
          ref,
          (r) => assetSrc(course, r),
          source,
          () => source && rt.fire('mediaEnd', source),
        ),
      stopAudio: () => sound.stop(),
      stopAudioUnless: (keep) => {
        const src = sound.playing?.split(':')[0];
        if (src && keep(src)) return;
        sound.stop();
      },
      stopAudioOf: (id) => {
        if (sound.playing === id) sound.stop();
      },
      openLink: (url) => {
        links.push(url);
        window.open(url, '_blank', 'noopener');
      },
      emphasize: (id, name) => {
        const el = document.querySelector(`[data-play] [data-oid="${CSS.escape(id)}"]`);
        if (el) playEmphasis(el, name, course.theme);
      },
      quizSound: (_kind, _id, ref) =>
        ref.startsWith('sfx:') ? sound.sfx(ref.slice(4)) : sound.clip(assetSrc(course, ref)),
      emit: (name, detail) => {
        events.push(name);
        window.dispatchEvent(new CustomEvent('storycraft:event', { detail: { name, ...detail } }));
      },
      log,
    });
    // Âm của đối tượng bắt đầu / thôi phát: báo bộ máy để ghi `media.play` / `media.stop`.
    if (log)
      sound.subscribe(() =>
        rt.audioChanged(sound.playing, sound.ref, sound.log.at(-1)?.kind === 'end'),
      );
    return { rt, sound, links, events };
  }, [course, startSlideId, log]);

  const st = useSyncExternalStore(rt.subscribe, rt.getState);
  const playing = useSyncExternalStore(sound.subscribe, sound.getPlaying);
  const [pressed, setPressed] = useState<string | null>(null);
  // Khung nổi (Video / Note) đang ở chế độ toàn màn hình: chỉnh tay theo id đối tượng; chưa chỉnh thì
  // theo cài đặt của Note ("Mở ở"). Esc lùi từng tầng (SPEC §10.4).
  const [fullOf, setFullOf] = useState<{ id: string; full: boolean } | null>(null);
  const quickObj = st.quick ? rt.findObj(st.quick)?.obj : null;
  const note =
    quickObj?.type === 'icon' ? (quickObj.config?.note as NoteData | undefined) : undefined;
  // Khóa của khung nổi đang mở: kèm `floatGen` để khung bị đóng do đổi Task không nhớ trạng thái cũ
  // (toàn màn hình, Note đã phóng to) khi mở lại (SPEC §6.11).
  const quickKey = st.quick ? `${st.floatGen}:${st.quick}` : null;
  const quickFull = fullOf && fullOf.id === quickKey ? fullOf.full : !!note && note.view === 'full';
  const setQuickFull = (full: boolean) => quickKey && setFullOf({ id: quickKey, full });
  // Icon Note mở hai bước (SPEC §10.4, bản 1.4): khung nhỏ cạnh nút, bấm phóng to mới mở khung Note.
  const [bigNote, setBigNote] = useState<string | null>(null);
  const noteBig = !!note && bigNote === quickKey;
  // Chỗ thật trên slide của đối tượng vừa mở khung nổi (đo lúc bấm): đối tượng nằm trong Block không
  // có tọa độ riêng, nên khung nhỏ của Note lấy chỗ đo được.
  const [peekAt, setPeekAt] = useState<{
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  // Khung nổi mở từ đối tượng trong Task: giới hạn trong khung nội dung của bài học (SPEC §6.11).
  const boundsOf = (objId: string | null) => {
    const lesson = rt.hostLesson(objId);
    return lesson ? lessonBounds(course, lesson) : null;
  };
  const quickBounds = boundsOf(st.quick);
  const zoomBounds = boundsOf(st.zoom);
  // Ảnh phóng to trong Task: có thêm chế độ toàn màn hình (ngoài Task khung đã phủ cả slide).
  const zoomKey = st.zoom ? `${st.floatGen}:${st.zoom}` : null;
  const [zoomFullOf, setZoomFullOf] = useState<string | null>(null);
  const zoomFull = !!zoomBounds && !!zoomKey && zoomFullOf === zoomKey;
  // 0.10.24: ảnh của card / Quiz Card phóng to (bấm ảnh nội dung, hoặc nút ở góc ảnh đáp án). Cùng khung xem ảnh
  // của Hình; đổi slide / Task thì tự đóng.
  const [imgZ, setImgZ] = useState<{
    src: string;
    obj: string;
    slide: string;
    gen: number;
    full: boolean;
  } | null>(null);
  const imgView = imgZ && imgZ.slide === st.slideId && imgZ.gen === st.floatGen ? imgZ : null;
  const imgBounds = imgView ? boundsOf(imgView.obj) : null;
  const imgOpen = useRef(false);
  const imgFull = useRef(false);
  // Khung Script (SPEC §10.4, §12.4): tệp âm đang mở script, đối tượng phát âm đó, slide mở khung.
  // Sang slide khác hoặc đổi / rời Task (`floatGen` đổi) thì khung tự đóng, không tự mở lại.
  const [scriptOf, setScriptOf] = useState<{
    ref: string;
    source: string | null;
    slide: string;
    gen: number;
    full: boolean;
  } | null>(null);
  const scriptView =
    scriptOf && scriptOf.slide === st.slideId && scriptOf.gen === st.floatGen ? scriptOf : null;
  const scriptAsset = scriptView ? course.library[assetIdOf(scriptView.ref) ?? ''] : undefined;
  const scriptOpen = !!scriptAsset?.script?.lines.length;
  // Nguồn phát của Script là id đối tượng, hoặc "id:khóa" với âm của card.
  const scriptBounds = scriptView ? boundsOf(scriptView.source?.split(':')[0] ?? null) : null;
  // Một khung nổi đang toàn màn hình: không đổi Task được (SPEC §6.11).
  const anyFull =
    (scriptOpen && !!scriptView?.full) ||
    (!!st.quick && quickFull && (!note || noteBig)) ||
    (!!imgView && !!imgBounds && imgView.full) ||
    zoomFull;
  // Mốc 10 đợt 10: "Nghe" của Task chung: tô câu đang đọc. Có tệp âm kèm Script thì theo thời gian của Script;
  // chưa có thì giọng máy đọc từng câu (tạm).
  const [listen, setListen] = useState<{
    shared: string;
    sentences: string[];
    reading: number | null;
    audio: { obj: string; ref: string; lines: { t0: number; t1: number; at: number }[] } | null;
  } | null>(null);
  const press = useRef<{ at: number; hold: ReturnType<typeof setTimeout> | null; held: boolean }>({
    at: 0,
    hold: null,
    held: false,
  });
  // Đợt 22: bậc cỡ chữ A1–A4 chọn khi dạy, theo id Task (không lưu vào course). Đổi Task: Task mới ở cỡ mặc
  // định; Task "Giữ nguyên" giữ bậc khi quay lại, Task "Đặt lại" thì bỏ. Đổi slide, đóng bài học thì bỏ hết.
  const [aaMap, setAaMap] = useState<Record<string, SizeLevel>>({});
  const [aaProbe, setAaProbe] = useState(false);
  const [aaOver, setAaOver] = useState<Record<string, boolean>>({});
  // Task chung giữ bậc khi đổi Task (nó mở xuyên các Task); đóng Task chung thì bỏ.
  const [sharedAa, setSharedAa] = useState<{ id: string; level: SizeLevel } | null>(null);
  // Đợt 23: Block đang phóng to (id, lượt khung nổi lúc mở, cỡ đo trên trang). Đổi Task (lượt đổi) thì đóng.
  const [bz, setBz] = useState<{ id: string; gen: number; w: number; h: number } | null>(null);
  const bzOpen = useRef(false);
  const { ref: fitRef, scale, narrow } = useFit(course.frame);
  // Mỗi khung có kiểu trạng thái riêng; trình dạy chỉ chuyển nó qua lại cho đúng khung đó.
  const frameKind = frameType ? (FRAMES[frameType] as unknown as FrameKind<object>) : null;
  const [frameState, setFrameState] = useState<object | null>(() => frameKind?.initial ?? null);
  // Bản mới nhất của trạng thái cho vòng đọc đồng hồ video và phím Esc.
  const frameNow = useRef(frameState);
  useEffect(() => {
    frameNow.current = frameState;
  }, [frameState]);
  // Thẻ video đang gắn trong khung (theo tham chiếu tài nguyên): thanh phát, script điều khiển chính nó.
  const [videos] = useState(() => new Map<string, HTMLVideoElement>());
  const [videoOff] = useState(() => new Map<string, () => void>());
  const mountVideo = useCallback(
    (ref: string, el: HTMLVideoElement | null) => {
      videoOff.get(ref)?.();
      videoOff.delete(ref);
      videos.delete(ref);
      if (!el) return;
      videos.set(ref, el);
      // Một âm một lúc: video phát thì âm khác dừng.
      const onPlay = () => sound.claim(el, () => el.pause());
      el.addEventListener('play', onPlay);
      videoOff.set(ref, () => el.removeEventListener('play', onPlay));
    },
    [sound, videos, videoOff],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  // Đưa tiêu điểm vào trình dạy để phím không rơi vào nút của trình soạn phía dưới.
  useEffect(() => rootRef.current?.focus(), []);

  useEffect(() => {
    rt.start();
    window.__scPlay = { rt, sound, links, events };
    return () => {
      sound.dispose();
      if (window.__scPlay?.rt === rt) delete window.__scPlay;
    };
  }, [rt, sound, links, events]);

  // ----- Nghe từng câu của Task chung (mốc 10 đợt 10) -----
  const listenGen = useRef(0);
  const stopListen = () => {
    listenGen.current++;
    const cur = listen;
    setListen(null);
    if (!cur) return;
    const mine = cur.audio
      ? sound.playing === cur.audio.obj
      : sound.playing === `shared:${cur.shared}`;
    if (mine) sound.stop();
  };
  /** Nghe từ câu `from`: theo Script của Audio trong Task chung, không có thì giọng máy đọc từng câu. */
  const startListen = (shared: Layer, sentences: string[], from: number) => {
    const gen = ++listenGen.current;
    const objs = layerTree(rt.slide, shared.id).flatMap((l) => l.objects);
    let audio: NonNullable<typeof listen>['audio'] = null;
    for (const o of objs) {
      const ref = o.type === 'audio' && typeof o.config?.src === 'string' ? o.config.src : null;
      const lines = ref ? course.library[assetIdOf(ref) ?? '']?.script?.lines : undefined;
      if (ref && lines?.length) {
        audio = {
          obj: o.id,
          ref,
          lines: lines.map((l) => ({ t0: l.t0, t1: l.t1, at: matchSentence(l.html, sentences) })),
        };
        break;
      }
    }
    if (audio) {
      const line = audio.lines.find((l) => l.at >= from) ?? audio.lines[0];
      if (sound.playing !== audio.obj)
        sound.play(
          audio.ref,
          (r) => assetSrc(course, r),
          audio.obj,
          () => listenGen.current === gen && setListen(null),
        );
      if (from > 0 && line) sound.seekTime(line.t0);
      setListen({ shared: shared.id, sentences, reading: from > 0 ? line.at : null, audio });
      return;
    }
    const speak = (i: number) => {
      if (listenGen.current !== gen) return;
      if (i >= sentences.length) return setListen(null);
      setListen({ shared: shared.id, sentences, reading: i, audio: null });
      sound.stop();
      sound.play(
        { tts: sentences[i] },
        (r) => assetSrc(course, r),
        `shared:${shared.id}`,
        () => speak(i + 1),
      );
    };
    speak(from);
  };
  // Theo thời gian của tệp âm: câu đang đọc là câu khớp với dòng Script đang phát.
  useEffect(() => {
    if (!listen?.audio) return;
    const lines = listen.audio.lines;
    const id = setInterval(() => {
      const p = sound.position();
      if (!p) return;
      const line = lines.find((l) => p.t >= l.t0 && p.t < l.t1);
      const at = line && line.at >= 0 ? line.at : null;
      setListen((v) => (v && v.reading !== at ? { ...v, reading: at } : v));
    }, 200);
    return () => clearInterval(id);
  }, [listen?.audio, sound]);
  // Task chung đóng (hoặc đổi sang Task chung khác): thôi nghe.
  const openSharedId = (() => {
    const les = rt.curLesson();
    return les ? (rt.getState().runs[st.slideId]?.shared[les.id] ?? null) : null;
  })();
  useEffect(() => {
    // Đồng bộ với bộ máy dạy (Task chung đóng ở nhiều nơi: ✕, Esc, đổi Task, trigger).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (listen && listen.shared !== openSharedId) stopListen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSharedId]);

  const stepRef = useRef<(dir: 'prev' | 'next') => void>((dir) => rt.goSlide(dir));

  const closeQuick = useCallback(() => {
    setFullOf(null);
    setBigNote(null);
    rt.closeQuick();
  }, [rt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      // Đặt trong trang: Esc mà hộp phía trên đã dùng thì thôi.
      if (inline && e.key === 'Escape' && e.defaultPrevented) return;
      // Alt + ↑ / ↓: Task trước / sau (lựa chọn thêm bên cạnh bấm menu, SPEC §6.11).
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && rt.curTask()) {
        e.preventDefault();
        if (!anyFull) rt.stepTask(e.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      // Khung Script đang mở: Esc lùi một tầng; phím khác không chuyển slide.
      if (scriptOpen) {
        if (e.key === 'Escape') setScriptOf((v) => (v && v.full ? { ...v, full: false } : null));
        return;
      }
      if (e.key === 'Escape' && imgOpen.current) {
        e.preventDefault();
        if (imgFull.current) setImgZ((v) => v && { ...v, full: false });
        else setImgZ(null);
        return;
      }
      if (e.key === 'Escape' && bzOpen.current) {
        e.preventDefault();
        setBz(null);
        return;
      }
      // Khung tương tác lùi một tầng (đóng popup, rồi thu video).
      if (e.key === 'Escape' && frameNow.current) {
        const back = frameKind?.escape?.(frameNow.current);
        if (back) {
          e.preventDefault();
          frameNow.current = back;
          setFrameState(back);
          return;
        }
      }
      if (e.key === 'Escape') {
        // Báo cho nơi khác biết phím đã dùng để đóng một lớp của khung.
        let used = true;
        if (rt.getState().quick) {
          if (quickFull && (!note || noteBig) && quickKey) setFullOf({ id: quickKey, full: false });
          else closeQuick();
        } else if (rt.getState().zoom) {
          if (zoomFull) setZoomFullOf(null);
          else rt.closeZoom();
        } else if (rt.closeTopFloat()) {
          // Đã đóng khung nổi tự dựng trên cùng của Task.
        } else if (rt.curLesson() && rt.closeShared(rt.curLesson()!.id)) {
          // Đã đóng Task chung đang mở.
        } else if (rt.curLesson() && rt.focusOn(rt.curLesson()!.id)) {
          rt.setFocus(rt.curLesson()!.id, false);
        } else {
          used = false;
          if (mode === 'preview') onExit();
        }
        if (used) e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key === ' ' ? 'Space' : e.key;
      const own = rt.slide.triggers.some(
        (x) => x.event === 'key' && (!x.source || x.source.toLowerCase() === key.toLowerCase()),
      );
      // Phím có trigger riêng thì trigger được ưu tiên hơn chuyển slide.
      if (own) {
        e.preventDefault();
        rt.fire('key', key);
        return;
      }
      const onControl = ['BUTTON', 'A'].includes(t.tagName);
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !onControl)) {
        e.preventDefault();
        stepRef.current('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepRef.current('prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    rt,
    mode,
    onExit,
    quickFull,
    quickKey,
    scriptOpen,
    note,
    noteBig,
    anyFull,
    zoomFull,
    closeQuick,
    frameKind,
    inline,
  ]);

  const slide = rt.slide;
  const run = st.runs[st.slideId] ?? rt.run;
  const layers = rt.layers();
  const badges = useMemo(() => mediaBadges(slide), [slide]);
  const paused = basePaused(layers);

  // `pauseBase`: video của layer nền dừng khi layer phụ mở, phát tiếp khi layer đó đóng.
  const frameRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!paused) return;
    const stopped: HTMLVideoElement[] = [];
    frameRef.current
      ?.querySelectorAll<HTMLVideoElement>('.lt-layer[data-paused] video')
      .forEach((v) => {
        if (v.paused) return;
        v.pause();
        stopped.push(v);
      });
    return () => stopped.forEach((v) => void v.play().catch(() => undefined));
  }, [paused, st.slideId]);

  /** Âm bấm chung của theme: đối tượng có kiểu bấm và không có âm riêng. */
  const pressSound = (id: string) => {
    const obj = rt.findObj(id)?.obj;
    if (!obj || pressFxOf(obj, course.theme) === 'none') return;
    if (clickAudio(obj)) return;
    sound.press(pressSoundOf(course.theme));
  };

  /** Đối tượng nhận sự kiện: từ chỗ bấm đi ngược lên các Block cha, lấy cái đầu tiên có phản ứng. */
  const pick = (target: EventTarget, events: string[]): string | null => {
    let el = (target as HTMLElement).closest?.<HTMLElement>('[data-oid]') ?? null;
    while (el) {
      const id = el.dataset.oid!;
      if (rt.stateOf(id) === 'disabled') return null;
      if (events.some((ev) => rt.handles(ev, id))) return id;
      el = el.parentElement?.closest<HTMLElement>('[data-oid]') ?? null;
    }
    return null;
  };
  /** Đối tượng có kiểu bấm ở chỗ bấm (đi ngược lên Block cha), dù có trigger hay không. */
  const pressTarget = (target: EventTarget): string | null => {
    let el = (target as HTMLElement).closest?.<HTMLElement>('[data-oid]') ?? null;
    while (el) {
      const id = el.dataset.oid!;
      if (rt.stateOf(id) === 'disabled') return null;
      const obj = rt.findObj(id)?.obj;
      if (obj && pressFxOf(obj, course.theme) !== 'none') return id;
      el = el.parentElement?.closest<HTMLElement>('[data-oid]') ?? null;
    }
    return null;
  };
  const release = () => {
    const p = press.current;
    if (p.hold) clearTimeout(p.hold);
    p.hold = null;
    const wait = Math.max(0, CLICK_MIN_MS - (Date.now() - p.at));
    setTimeout(() => setPressed(null), wait);
  };
  const onPointerDown = (e: PointerEvent) => {
    const p = press.current;
    p.held = false;
    const id = pick(e.target, ['click', 'dblclick', 'hold']) ?? pressTarget(e.target);
    if (!id) return;
    p.at = Date.now();
    setPressed(id);
    const holdId = pick(e.target, ['hold']);
    if (holdId) {
      p.hold = setTimeout(() => {
        p.held = true;
        rt.interact('hold', holdId);
      }, HOLD_MS);
    }
  };
  const onLayerMedia = (layer: Layer, ev: 'play' | 'end', el: HTMLMediaElement) => {
    if (ev === 'play') return sound.claim(el, () => el.pause());
    rt.fire('mediaEnd', layer.id);
    if ((layer.media as { closeOnEnd?: boolean } | null)?.closeOnEnd) rt.closeLayer(layer.id);
  };

  const ctx = {
    course,
    play: true,
    ambient: true,
    shown: run.shown,
    states: run.states,
    vis: run.vis,
    vars: run.vars,
    pressed,
    badges,
    playing,
    onBadge: (id: string) => rt.badge(id),
    onZoomImage: (src: string, obj: string) =>
      setImgZ({ src, obj, slide: rt.getState().slideId, gen: rt.getState().floatGen, full: false }),
    audioCtl: {
      position: sound.position,
      seek: sound.seek,
      restart: sound.restart,
      togglePause: sound.togglePause,
      isPaused: sound.isPaused,
      hasScript: () => {
        const id = assetIdOf(sound.current);
        return !!id && !!course.library[id]?.script?.lines.length;
      },
      openScript: () => {
        if (sound.current)
          setScriptOf({
            ref: sound.current,
            source: sound.playing,
            slide: rt.getState().slideId,
            gen: rt.getState().floatGen,
            full: false,
          });
      },
    },
    clickable: (id: string) => ['click', 'dblclick', 'hold'].some((ev) => rt.handles(ev, id)),
    quizRuns: run.quiz,
    quizReveal: rt.quizReveal(),
    onQuiz: (id: string, action: QuizAction) => rt.quizAct(id, action),
    onSound: (id: string, key: string, ref: string | { tts: string }) =>
      sound.play(
        ref,
        (r) => assetSrc(course, r),
        `${id}:${key}`,
        () => undefined,
      ),
    onSoundRange: (id: string, key: string, ref: string, t0: number, t1: number) =>
      sound.play(
        ref,
        (r) => assetSrc(course, r),
        `${id}:${key}`,
        () => undefined,
        [t0, t1],
      ),
    onMedia: (id: string, ev: 'play' | 'end', el: HTMLMediaElement) => {
      if (ev === 'play') sound.claim(el, () => el.pause());
      else rt.fire('mediaEnd', id);
    },
  };

  /** Điều khiển một tệp âm: dùng chung bộ phát (một âm một lúc). */
  const trackOf = useCallback(
    (ref: string, source: string | null): TrackAudio => {
      // Video của khung tương tác: điều khiển chính thẻ video đang hiện.
      if (course.library[assetIdOf(ref) ?? '']?.type === 'video' && frameType === 'video')
        return videoTrack(() => videos.get(ref) ?? null, sound, ref);
      const mine = () => sound.current === ref;
      const play = () =>
        sound.play(
          ref,
          (r) => assetSrc(course, r),
          source,
          () => source && rt.fire('mediaEnd', source),
        );
      return {
        state: () => {
          if (!mine()) return null;
          const p = sound.position();
          return { paused: sound.isPaused(), t: p?.t ?? 0, d: p?.d ?? 0 };
        },
        play: () => {
          if (!mine()) play();
          else if (sound.isPaused()) sound.togglePause();
        },
        pause: () => {
          if (mine() && !sound.isPaused()) sound.togglePause();
        },
        stop: () => {
          if (mine()) sound.stop();
        },
        reset: () => (mine() ? sound.restart() : play()),
        seek: (frac) => {
          if (mine()) sound.seek(frac);
        },
        jump: (t) => {
          if (!mine()) play();
          sound.seekTime(t);
        },
        rate: () => sound.rateOf(ref),
        setRate: (rate) => sound.setRate(ref, rate),
      };
    },
    [sound, course, rt, frameType, videos],
  );
  const scriptAudio = useMemo<ScriptAudio | null>(
    () => (scriptView ? trackOf(scriptView.ref, scriptView.source) : null),
    // Khung mới (tệp / nguồn khác) thì điều khiển mới; đổi toàn màn hình không tạo lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scriptView?.ref, scriptView?.source, trackOf],
  );

  /** ✕ của menu dọc bên phải: đóng khung nổi trên cùng; không có khung nổi thì trả false. */
  function closeFloatFirst(): boolean {
    if (imgOpen.current) {
      if (imgFull.current) setImgZ((v) => v && { ...v, full: false });
      else setImgZ(null);
      return true;
    }
    if (bzOpen.current) {
      setBz(null);
      return true;
    }
    const les = rt.curLesson();
    if (les && rt.sharedOpen(les.id) && rt.sharedModeOf(rt.sharedOpen(les.id)!.id) !== 'pin') {
      rt.closeShared(les.id);
      return true;
    }
    if (rt.getState().quick) {
      closeQuick();
      return true;
    }
    if (rt.getState().zoom) {
      rt.closeZoom();
      return true;
    }
    if (scriptOpen) {
      setScriptOf(null);
      return true;
    }
    return rt.closeTopFloat();
  }
  const zoomObj = st.zoom ? rt.findObj(st.zoom)?.obj : null;
  const zoomItem = zoomObj ? imageItemAt(zoomObj, run.shown[zoomObj.id] ?? 0) : null;
  const zoomSrc = zoomItem?.src ? assetSrc(course, zoomItem.src) : null;
  // Trình chiếu: thumbnail các hình của đối tượng; bấm thumbnail đổi hình đang xem.
  const zoomThumbs =
    st.zoomShow && zoomObj
      ? (zoomObj.img?.items ?? []).flatMap((it, i) => {
          const url = it.src ? assetSrc(course, it.src) : null;
          return url
            ? [
                {
                  src: url,
                  active: i === (run.shown[zoomObj.id] ?? 0),
                  onPick: () => rt.setShown(zoomObj.id, i),
                },
              ]
            : [];
        })
      : undefined;
  const { w, h } = course.frame;
  const index = rt.slideIndex;
  const tools = toolsFor(slide);
  const baseLayerNow = layers.find((l) => l.base) ?? null;
  const framed = frameKind && frameState && baseLayerNow ? frameKind : null;
  const framePages = framed ? framed.pages(baseLayerNow!, frameState!, narrow) : null;
  const framedLayer = framed
    ? framed.layer(course, baseLayerNow!, frameState!, narrow, run.quiz)
    : null;
  const popup = framed ? (framed.popup?.(baseLayerNow!, frameState!) ?? null) : null;
  const pinPopup = framed ? (framed.pinPopup?.(baseLayerNow!, frameState!) ?? null) : null;
  const mustPause = framed?.mustPause?.(baseLayerNow!, frameState!, narrow) ?? false;
  const frameBase = useRef(baseLayerNow);
  useEffect(() => {
    frameBase.current = baseLayerNow;
  });
  // Sang trang khác thì video tạm dừng, giữ vị trí.
  useEffect(() => {
    if (mustPause && frameKind?.media) videos.get(frameKind.media)?.pause();
  }, [mustPause, frameKind, videos]);
  // Mở popup: đưa Quiz Card tới đúng câu.
  const popupKey = popup?.key ?? null;
  useEffect(() => {
    if (popup) rt.quizAct(popup.card.id, { t: 'go', at: popup.at });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popupKey]);
  // Đồng hồ video đọc theo từng khung hình để dừng đúng mốc ở mọi tốc độ.
  useEffect(() => {
    const media = frameKind?.media;
    if (!frameKind?.tick || !media) return;
    let raf = 0;
    let prev: number | null = null;
    const read = () => {
      raf = requestAnimationFrame(read);
      const el = videos.get(media);
      const base = frameBase.current;
      const state = frameNow.current;
      if (!el || !base || !state) return;
      const t = el.currentTime;
      const out = frameKind.tick!(
        base,
        state,
        { prev: prev ?? t, t, playing: !el.paused, seeking: el.seeking, ended: el.ended },
        rt.run.quiz,
      );
      prev = t;
      if (!out) return;
      if (out.stopAt !== undefined) {
        el.pause();
        el.currentTime = out.stopAt;
        prev = out.stopAt;
      }
      frameNow.current = out.state;
      setFrameState(out.state);
    };
    read();
    return () => cancelAnimationFrame(raf);
  }, [frameKind, rt, videos]);
  const playCtx = {
    ...ctx,
    track: trackOf,
    ...(framed
      ? {
          mountVideo,
          frameRun: (id: string) => runFrame(id),
          textZoom: framed.zoom(frameState!),
          scriptMask: {
            ...framed.mask(frameState!),
            open: (key: string) => setFrameState((v) => v && framed.openMask(v, key)),
          },
          quizReveal: {
            ...ctx.quizReveal,
            ...Object.fromEntries(
              framed.reveal(frameState!, baseLayerNow!).map((id) => [id, true]),
            ),
          },
        }
      : {}),
  };
  const runFrame = (id: string) => {
    if (!framed) return;
    // Toàn màn hình là việc của trình duyệt, khung không giữ trạng thái.
    if (id === 'fullscreen') {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void rootRef.current?.requestFullscreen?.();
      return;
    }
    const out = framed.run(baseLayerNow!, frameState!, id, narrow, run.quiz);
    for (const q of [out.resetQuiz ?? []].flat()) rt.quizAct(q, { t: 'reset' });
    frameNow.current = out.state;
    setFrameState(out.state);
    const el = framed.media ? videos.get(framed.media) : null;
    if (el && out.media) {
      if (out.media.play === false) el.pause();
      if (out.media.seek !== undefined) el.currentTime = out.media.seek;
      // Video đã hết thì không tự chạy lại từ đầu.
      if (out.media.play && !el.ended) void el.play().catch(() => undefined);
    }
  };
  /** Trước / sau: trang của khung tương tác nếu có, không thì slide. */
  const nav = framePages
    ? { at: framePages.page, count: framePages.count }
    : { at: index, count: rt.slideCount };
  const step = (dir: 'prev' | 'next') => {
    if (!framed) return rt.goSlide(dir);
    const to = nav.at + (dir === 'prev' ? -1 : 1);
    if (to >= 0 && to < nav.count) setFrameState(framed.goPage(frameState!, to));
  };
  useEffect(() => {
    stepRef.current = step;
  });

  // Khung bài học khi dạy (SPEC §6.11): bài học đang thấy, Task đang hiện và các khung nổi tự dựng
  // của Task. Khung (tên bài, hai menu, ✕, Focus, thanh Task) vẽ ngay trên nhóm layer đó; layer
  // thường mở sau bài học nằm trên khung như mọi layer phụ.
  const lesson = layers.find((l) => !l.base && layerKind(l.kind).box === 'frame') ?? null;
  const task = lesson ? (layers.find((l) => isSlot(l) && l.parent === lesson.id) ?? null) : null;
  const floatIds = new Set(lesson ? rt.taskFloats().map((l) => l.id) : []);
  const shellAt = lesson
    ? layers.reduce(
        (at, l, i) => (l.id === lesson.id || l.id === task?.id || floatIds.has(l.id) ? i : at),
        -1,
      )
    : -1;
  const info = lesson ? rt.infoOf(lesson.id) : null;
  // Task chung đang mở (mốc 10 đợt 9) và vùng của nó theo chế độ hiện.
  const sharedL = lesson ? rt.sharedOpen(lesson.id) : null;
  const sharedMode = sharedL ? rt.sharedModeOf(sharedL.id) : null;
  const rootBox = lesson ? lessonRootBox(lesson, course.frame) : null;
  const pin =
    rootBox && sharedMode === 'pin' ? pinBoxes(rootBox, 20 * (course.frame.h / 1080)) : null;
  const sharedBox =
    rootBox && sharedMode
      ? pin
        ? pin.shared
        : sharedMode === 'float'
          ? floatBox(rootBox)
          : rootBox
      : null;
  const menuTasks = lesson ? slotChildren(slide, lesson.id).filter((t) => !t.task?.hidden) : [];
  const taskNo = task ? menuTasks.findIndex((t) => t.id === task.id) + 1 : 0;
  const listenOn = !!listen && !!sharedL && listen.shared === sharedL.id;
  // Đợt 20: course mới có header chung; Task chung lấy ký hiệu trên menu số làm hộp nhận diện.
  const head = hasHeader(lesson);
  const sharedAt = sharedL ? menuTasks.findIndex((t) => t.id === sharedL.id) : -1;
  const sharedMark = sharedAt >= 0 ? taskMarks(menuTasks)[sharedAt] : null;
  const fu = Math.min(course.frame.w, course.frame.h) / 1080;
  // Đợt 22: nút cỡ chữ "Aa" (A1–A4 = cỡ gốc 32 / 40 / 48 / 56) của Task đang hiện và của Task chung.
  const typeTk = typeOf(course.theme);
  const defLevel = typeTk
    ? (((TYPE_BASES as readonly number[]).indexOf(typeTk.base) + 1 || null) as SizeLevel | null)
    : null;
  const baseOf = (l: SizeLevel | null) => (l ? TYPE_BASES[l - 1] : null);
  const taskId = task?.id ?? null;
  const aaLevel = taskId ? (aaMap[taskId] ?? null) : null;
  const prevTask = useRef<Layer | null>(null);
  useEffect(() => {
    const prev = prevTask.current;
    prevTask.current = task;
    if (prev && prev.id !== taskId && layerRevisit(prev) !== 'keep')
      setAaMap((m) => {
        if (!(prev.id in m)) return m;
        const n = { ...m };
        delete n[prev.id];
        return n;
      });
    setAaProbe(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);
  const lessonId = lesson?.id ?? null;
  useEffect(() => {
    // Đổi slide hoặc đóng bài học: bỏ mọi bậc đã chọn.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAaMap({});
  }, [st.slideId, lessonId]);
  const sharedId = sharedL?.id ?? null;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSharedAa((v) => (v && v.id === sharedId ? v : null));
  }, [sharedId]);
  const taskView = task && pin ? placeRoot(task, pin.task) : task;
  // Đợt 23: phóng to Block. Mỗi lúc chỉ một khung nổi: khung khác mở thì khung Block đóng (✕ của khung mới về
  // thẳng Task); mở khung Block thì đóng khung đang mở.
  const otherFloat = !!st.quick || !!st.zoom || scriptOpen || floatIds.size > 0;
  const bzOn = bz && task && bz.gen === st.floatGen && !otherFloat ? bz : null;
  const bzIsOpen = !!bzOn;
  const imgIsOpen = !!imgView;
  const imgIsFull = !!imgView?.full && !!imgBounds;
  useEffect(() => {
    imgOpen.current = imgIsOpen;
    imgFull.current = imgIsFull;
  }, [imgIsOpen, imgIsFull]);
  useEffect(() => {
    bzOpen.current = bzIsOpen;
  }, [bzIsOpen]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (bz && otherFloat) setBz(null);
  }, [bz, otherFloat]);
  const zoomList = taskView ? zoomBlocksOf(taskView) : [];
  const zoomIds = new Set(zoomList.map((b) => b.id));
  /** Đo cỡ Block trên trang (đơn vị logic) rồi mở khung phóng to. */
  const openBlockZoom = (id: string, el?: HTMLElement | null) => {
    const node =
      el ??
      frameRef.current?.querySelector<HTMLElement>(`.lt-slide [data-oid="${CSS.escape(id)}"]`);
    const fr = frameRef.current?.getBoundingClientRect();
    if (!node || !fr?.width) return;
    const r = node.getBoundingClientRect();
    const k = course.frame.w / fr.width;
    closeQuick();
    rt.closeZoom();
    setScriptOf(null);
    while (rt.closeTopFloat()) {
      // Đóng hết khung nổi tự dựng của Task.
    }
    setBz({ id, gen: rt.getState().floatGen, w: r.width * k, h: r.height * k });
  };
  const aaCtx = aaLevel ? { ...playCtx, course: courseAtBase(course, baseOf(aaLevel)) } : playCtx;
  const taskCtx = {
    ...aaCtx,
    zoomable: zoomIds,
    onZoomBlock: openBlockZoom,
    zoomHidden: bzOn?.id ?? null,
  };
  const sizeCtl: SizeCtl | null =
    typeTk && task && !info
      ? {
          level: aaLevel,
          def: defLevel,
          over: Object.fromEntries(SIZE_LEVELS.map((l) => [l, !!aaOver[`${task.id}:${l}`]])),
          onLevel: (l) => setAaMap((m) => ({ ...m, [task.id]: l })),
          onOpen: setAaProbe,
        }
      : null;
  const sharedLevel = sharedAa && sharedAa.id === sharedId ? sharedAa.level : null;
  // Khung phóng to Block (đợt 23): header của Task, Block cùng trạng thái, cùng bậc cỡ chữ và mật độ.
  const bzAt = bzOn ? zoomList.findIndex((b) => b.id === bzOn.id) : -1;
  const bzBlock = bzAt >= 0 ? zoomList[bzAt] : null;
  const bzDens = task && typeTk ? densityInfo(task.id)?.d : undefined;
  const blockZoom = lesson && task && taskView && bzOn && bzBlock && (
    <BlockZoom
      key="block-zoom"
      course={taskCtx.course}
      lesson={lesson}
      block={bzBlock}
      size={bzOn}
      ctx={{
        ...taskCtx,
        layer: taskView,
        density: bzDens && typeTk ? densityK(typeTk, bzDens) : undefined,
      }}
      onClose={() => setBz(null)}
      onPrev={bzAt > 0 ? () => openBlockZoom(zoomList[bzAt - 1].id) : undefined}
      onNext={
        bzAt >= 0 && bzAt < zoomList.length - 1
          ? () => openBlockZoom(zoomList[bzAt + 1].id)
          : undefined
      }
    />
  );
  const shell = lesson && (
    <Fragment key="lesson-shell">
      {sharedL && sharedBox && sharedMode && !info && (
        <SharedView
          key={sharedL.id}
          course={course}
          lesson={lesson}
          shared={sharedL}
          box={sharedBox}
          ctx={playCtx}
          head={
            head ? { mark: sharedMark, menuRoom: (LESSON_MENU_INSET + LESSON_BTN + 12) * fu } : null
          }
          play={{
            mode: sharedMode,
            onMode: (m) => rt.setSharedMode(sharedL.id, m),
            zoom: rt.sharedZoom(sharedL.id),
            onZoom: (d) => rt.zoomShared(sharedL.id, d),
            onClose: () => rt.closeShared(lesson.id),
            marks: rt.marksOf(sharedL.id),
            keywords: keywordsOf(sharedL),
            keywordsOn: rt.keywordsOn(sharedL.id),
            onKeywords: (on) => rt.setKeywords(sharedL.id, on),
            listening: listenOn,
            reading: listenOn ? listen!.reading : null,
            onListen: (sentences) => (listenOn ? stopListen() : startListen(sharedL, sentences, 0)),
            onSentence: (i, sentences) => startListen(sharedL, sentences, i),
            size: typeTk
              ? {
                  level: sharedLevel,
                  def: defLevel,
                  over: {},
                  onLevel: (l) => setSharedAa({ id: sharedL.id, level: l }),
                }
              : undefined,
            sizedCourse: sharedLevel ? courseAtBase(course, baseOf(sharedLevel)) : undefined,
          }}
        />
      )}
      {info && <LessonInfoPanel course={course} lesson={lesson} which={info} notes={notes} />}
      <LessonShell
        course={course}
        lesson={lesson}
        tasks={menuTasks}
        current={task?.id ?? null}
        sharedOn={sharedL?.id ?? null}
        onTask={(id) => {
          const t = menuTasks.find((x) => x.id === id);
          // Task chung: một chạm mở / đóng theo chế độ của nó (mốc 10 đợt 9).
          if (t?.task?.shared) {
            rt.setInfo(lesson.id, null);
            rt.openShared(id);
            return;
          }
          // Bấm số của Task đang hiện khi đang xem Task thông tin / Task chung thay khung: chỉ rời phần đó.
          rt.setInfo(lesson.id, null);
          if (id === task?.id && sharedL && sharedMode !== 'pin') rt.closeShared(lesson.id);
          rt.showLayer(id);
        }}
        onInfo={(which) => rt.setInfo(lesson.id, info === which ? null : which)}
        onClose={() => {
          // Có khung nổi đang mở (ảnh phóng to, Video, Note, Script, layer phụ): ✕ đóng khung nổi trước.
          if (closeFloatFirst()) return;
          rt.closeLayer(lesson.id);
        }}
        play={{
          focus: rt.focusOn(lesson.id),
          onFocus: (on) => rt.setFocus(lesson.id, on),
          info,
          headOff: !!sharedL && sharedMode === 'replace' && !info,
          size: sizeCtl,
          // Đang xem Task thông tin thì thanh Task (lệnh của Task) tạm ẩn.
          bar:
            task && !info
              ? {
                  name: taskNo ? `${taskNo} · ${task.name}` : task.name,
                  commands: rt.taskCommands(task).map((c) => ({
                    id: c.id,
                    label: c.label,
                    icon: c.icon,
                    active: c.active?.(rt, task),
                  })),
                  onCommand: (id) => rt.runTaskCommand(id),
                  timer: task.task?.timer,
                  onNext: () => {
                    const at = menuTasks.findIndex((t) => t.id === task.id);
                    const nx = menuTasks[at + 1];
                    if (nx) rt.showLayer(nx.id);
                  },
                }
              : null,
        }}
      />
    </Fragment>
  );

  return (
    <div
      className={inline ? 'pl pl--inline' : 'pl'}
      ref={rootRef}
      tabIndex={-1}
      data-testid="player"
      data-mode={mode}
      data-slide={st.slideId}
      role={inline || noBar ? 'region' : 'dialog'}
      aria-label={inline ? 'Nội dung' : mode === 'preview' ? 'Xem trước' : 'Dạy'}
    >
      <div className="pl__stage" ref={fitRef}>
        <div className="pl__fit" style={{ width: w * scale, height: h * scale }}>
          <div
            className="lt-frame"
            ref={frameRef}
            data-play="1"
            data-lecture="play"
            data-testid="play-frame"
            style={{ width: w, height: h, transform: `scale(${scale})` }}
            onPointerDown={onPointerDown}
            onPointerUp={release}
            onPointerCancel={release}
            onClick={(e) => {
              if (press.current.held) {
                press.current.held = false;
                return;
              }
              const id = pick(e.target, ['click']);
              // Âm bấm chung phát theo đối tượng có kiểu bấm, không phụ thuộc trigger.
              const pressId = id ?? pressTarget(e.target);
              if (pressId) pressSound(pressId);
              if (!id) return;
              rt.interact('click', id);
              // Vừa mở khung nổi: ghi chỗ thật của đối tượng trên slide (đơn vị logic).
              const el = frameRef.current?.querySelector(`[data-oid="${CSS.escape(id)}"]`);
              const fr = frameRef.current?.getBoundingClientRect();
              if (rt.getState().quick !== id || !el || !fr?.width) return;
              const r = el.getBoundingClientRect();
              const k = course.frame.w / fr.width;
              setPeekAt({
                id,
                x: (r.left - fr.left) * k,
                y: (r.top - fr.top) * k,
                w: r.width * k,
                h: r.height * k,
              });
            }}
            onDoubleClick={(e) => {
              const id = pick(e.target, ['dblclick']);
              if (id) rt.interact('dblclick', id);
            }}
          >
            <div
              className="lt-slide"
              key={st.slideId}
              data-transition={slide.settings?.transition ?? 'none'}
            >
              {layers.map((l, i) => {
                const media = !l.base && (
                  <LayerMedia
                    course={course}
                    layer={l}
                    play
                    onMedia={(ev, el) => onLayerMedia(l, ev, el)}
                  />
                );
                const float = !!lesson && floatIds.has(l.id);
                let view;
                if (l.id === lesson?.id) {
                  // Layer bài học: nền khung nội dung (và màn rỗng khi chưa có Task); ✕ nằm ở khung.
                  view = (
                    <LayerView key={l.id} layer={l} ctx={ctx} pass={l.props?.blockBelow === false}>
                      {media}
                      <LessonFrame course={course} lesson={l} task={task} empty={!task} />
                    </LayerView>
                  );
                } else if (isSlot(l)) {
                  // Task: vẽ trên khung nội dung, bị cắt theo khung (SPEC §6.5). Task chung đang ghim cạnh thì
                  // Task co sang nửa phải (mốc 10 đợt 9).
                  view = (
                    <LayerView
                      key={l.id}
                      layer={l.id === task?.id && taskView ? taskView : l}
                      ctx={l.id === task?.id ? taskCtx : playCtx}
                      pass
                      clip={
                        lesson && l.parent === lesson.id ? lessonBounds(course, lesson) : undefined
                      }
                    >
                      {media}
                    </LayerView>
                  );
                } else {
                  view = (
                    <LayerView
                      key={l.id}
                      layer={l.base && framedLayer ? framedLayer : l}
                      ctx={playCtx}
                      pass={float || (!l.base && l.props?.blockBelow === false)}
                      paused={l.base && paused}
                      under={
                        l.base &&
                        framed?.panels && (
                          <FramePanels
                            course={course}
                            rects={framed.panels(baseLayerNow!, frameState!, narrow)}
                          />
                        )
                      }
                    >
                      {media}
                      {!float && hasCloseButton(l) && (
                        <LayerClose course={course} layer={l} onClose={() => rt.closeLayer(l.id)} />
                      )}
                    </LayerView>
                  );
                  // Layer phụ của Task đang hiện: khung nổi tự dựng trong khung bài học, luôn có ✕.
                  if (float)
                    view = (
                      <LessonFloat
                        key={l.id}
                        course={course}
                        lesson={lesson}
                        layer={l}
                        onClose={() => rt.closeLayer(l.id)}
                      >
                        {view}
                      </LessonFloat>
                    );
                }
                return i === shellAt ? [view, shell, blockZoom] : view;
              })}
            </div>
            {zoomSrc && (
              <ZoomView
                key={zoomKey}
                course={course}
                src={zoomSrc}
                onClose={() => rt.closeZoom()}
                bounds={zoomBounds}
                full={zoomFull}
                onFull={(full) => setZoomFullOf(full ? zoomKey : null)}
                thumbs={zoomThumbs}
              />
            )}
            {imgView && (
              <ZoomView
                key={`img:${imgView.gen}:${imgView.src}`}
                course={course}
                src={assetSrc(course, imgView.src) ?? imgView.src}
                onClose={() => setImgZ(null)}
                bounds={imgBounds}
                full={!!imgBounds && imgView.full}
                cover={!!framed}
                onFull={(full) => setImgZ((v) => v && { ...v, full })}
              />
            )}
            {note && !noteBig && quickObj && (
              <NotePeek
                key={`peek:${quickObj.id}`}
                course={course}
                bounds={quickBounds}
                obj={quickObj.parent && peekAt?.id === quickObj.id ? peekAt : quickObj}
                title={String(note.title ?? '')}
                body={String(note.body ?? '')}
                onOpen={() => setBigNote(quickKey)}
                onClose={closeQuick}
              />
            )}
            {note && noteBig && (
              <QuickNote
                key={quickObj!.id}
                course={course}
                bounds={quickBounds}
                title={String(note.title ?? '')}
                body={String(note.body ?? '')}
                full={quickFull}
                onFull={setQuickFull}
                onClose={closeQuick}
              />
            )}
            {quickObj?.type === 'video' && typeof quickObj.config?.src === 'string' && (
              <QuickVideo
                key={quickObj.id}
                course={course}
                bounds={quickBounds}
                src={quickObj.config.src}
                name={quickObj.name}
                full={quickFull}
                onFull={setQuickFull}
                onClose={closeQuick}
                onMedia={(ev, el) => ctx.onMedia(quickObj.id, ev, el)}
              />
            )}
            {scriptOpen && scriptAudio && (
              <QuickScript
                key={scriptView!.ref}
                course={course}
                bounds={scriptBounds}
                name={scriptAsset!.name}
                script={scriptAsset!.script!}
                audio={scriptAudio}
                full={scriptView!.full}
                onFull={(full) => setScriptOf((v) => v && { ...v, full })}
                onClose={() => setScriptOf(null)}
              />
            )}
            {/* Đợt 22: viên thuốc "Aa" đang mở: đo ẩn các bậc khác để mờ bậc tràn. */}
            {aaProbe &&
              taskView &&
              typeTk &&
              SIZE_LEVELS.filter((l) => l !== (aaLevel ?? defLevel)).map((l) => {
                const k = `${taskView.id}:${l}`;
                return (
                  <LevelProbe
                    key={k}
                    layer={taskView}
                    ctx={{ ...ctx, course: courseAtBase(course, baseOf(l)) }}
                    onResult={(o) => setAaOver((m) => (m[k] === o ? m : { ...m, [k]: o }))}
                  />
                );
              })}
            {framed && (
              <FrameMenu
                course={course}
                commands={framed.commands(baseLayerNow!, frameState!, narrow)}
                onRun={runFrame}
                empty={framed.empty(baseLayerNow!, frameState!, narrow)}
                pages={nav}
                onStep={step}
                picture={framed.picture(framedLayer!)}
                onPicture={(p) => ctx.onZoomImage(p.src, p.id)}
                bare={framed.bare?.(frameState!)}
                subtitle={framed.subtitle?.(baseLayerNow!, frameState!, run.quiz)}
                noPager={framed.noPager}
              />
            )}
            {popup && (
              <CuePopup
                popup={popup}
                layer={baseLayerNow!}
                ctx={playCtx}
                onClose={() => runFrame('close')}
              />
            )}
            {pinPopup && (
              <PinPopup
                key={pinPopup.id}
                course={course}
                popup={pinPopup}
                zoom={framed!.zoom(frameState!)}
                onRun={runFrame}
              />
            )}
            <Confetti course={course} n={st.celebrate} />
          </div>
        </div>
      </div>
      {!inline && !noBar && (
        <div
          className="pl__bar"
          data-testid="play-bar"
          role="toolbar"
          aria-label="Thanh công cụ dạy"
        >
          {mode === 'preview' && <span className="pl__tag">Xem trước</span>}
          {/* Khung tương tác chuyển trang ở hàng chân của khung. */}
          {!framed && (
            <>
              <button
                type="button"
                className="ui-btn"
                disabled={nav.at <= 0}
                onClick={() => step('prev')}
              >
                ‹ Trước
              </button>
              <span className="pl__count" data-testid="play-count">
                {nav.at + 1} / {nav.count}
              </span>
              <button
                type="button"
                className="ui-btn"
                disabled={nav.at >= nav.count - 1}
                onClick={() => step('next')}
              >
                Sau ›
              </button>
            </>
          )}
          <span className="pl__name">{slide.name}</span>
          <span className="pl__spacer" />
          {tools.map((t) => (
            <span key={t.id} title={t.label}>
              {t.render({ slideId: slide.id })}
            </span>
          ))}
          <button type="button" className="ui-btn" onClick={onExit}>
            {exitLabel ?? (mode === 'preview' ? 'Thoát (Esc)' : 'Thoát')}
          </button>
        </div>
      )}
    </div>
  );
}
