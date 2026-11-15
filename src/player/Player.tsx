// Trình dạy (SPEC §10): chạy bài từ một slide, xử lý bấm / phím, layer phụ, media, hiệu ứng.
// Nội dung slide dùng theme bài giảng; thanh điều khiển là khung của app nên dùng token UI.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from 'react';
import { hasCloseButton } from '../core/layerKinds';
import type { Course, Layer } from '../core/types';
import type { QuizAction } from '../lecture/card/quiz';
import { playEmphasis } from '../lecture/fx';
import type { NoteData } from '../core/types';
import { NotePeek, QuickNote, QuickVideo } from '../lecture/FloatView';
import { LayerClose, LayerMedia } from '../lecture/LayerMedia';
import { assetSrc, imageItemAt, pressFxOf } from '../lecture/ObjectView';
import { pressSoundOf } from '../lecture/Scene';
import { assetIdOf } from '../lecture/script';
import { QuickScript, type ScriptAudio } from '../lecture/ScriptView';
import { LayerView } from '../lecture/SlideView';
import { Sound } from './media';
import { basePaused, clickAudio, isSlot, mediaBadges, Runtime } from './runtime';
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

function useFit(frame: Course['frame']) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / frame.w, el.clientHeight / frame.h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frame.w, frame.h]);
  return { ref, scale };
}

export function Player({
  course,
  startSlideId,
  mode,
  onExit,
}: {
  course: Course;
  startSlideId?: string | null;
  mode: 'preview' | 'teach';
  onExit: () => void;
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
      quizSound: (kind) => sound.press(kind),
      emit: (name, detail) => {
        events.push(name);
        window.dispatchEvent(new CustomEvent('storycraft:event', { detail: { name, ...detail } }));
      },
    });
    return { rt, sound, links, events };
  }, [course, startSlideId]);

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
  const press = useRef<{ at: number; hold: ReturnType<typeof setTimeout> | null; held: boolean }>({
    at: 0,
    hold: null,
    held: false,
  });
  const { ref: fitRef, scale } = useFit(course.frame);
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      // Khung Script đang mở: Esc lùi một tầng; phím khác không chuyển slide.
      if (scriptOpen) {
        if (e.key === 'Escape') setScriptOf((v) => (v && v.full ? { ...v, full: false } : null));
        return;
      }
      if (e.key === 'Escape') {
        if (rt.getState().quick) {
          if (quickFull && (!note || noteBig) && quickKey) setFullOf({ id: quickKey, full: false });
          else closeQuick();
        } else if (rt.getState().zoom) rt.closeZoom();
        else if (mode === 'preview') onExit();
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
        rt.goSlide('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        rt.goSlide('prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rt, mode, onExit, quickFull, quickKey, scriptOpen, note, noteBig]);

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
    onMedia: (id: string, ev: 'play' | 'end', el: HTMLMediaElement) => {
      if (ev === 'play') sound.claim(el, () => el.pause());
      else rt.fire('mediaEnd', id);
    },
  };

  /** Tệp âm của khung Script: dùng chung bộ phát (một âm một lúc). */
  const scriptAudio = useMemo<ScriptAudio | null>(() => {
    if (!scriptView) return null;
    const { ref, source } = scriptView;
    const mine = () => sound.current === ref;
    const start = () =>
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
        if (!mine()) start();
        else if (sound.isPaused()) sound.togglePause();
      },
      pause: () => {
        if (mine() && !sound.isPaused()) sound.togglePause();
      },
      stop: () => {
        if (mine()) sound.stop();
      },
      reset: () => (mine() ? sound.restart() : start()),
      seek: (frac) => {
        if (mine()) sound.seek(frac);
      },
      jump: (t) => {
        if (!mine()) start();
        sound.seekTime(t);
      },
    };
    // Khung mới (tệp / nguồn khác) thì điều khiển mới; đổi toàn màn hình không tạo lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptView?.ref, scriptView?.source, sound, course, rt]);

  function closeQuick() {
    setFullOf(null);
    setBigNote(null);
    rt.closeQuick();
  }
  const zoomObj = st.zoom ? rt.findObj(st.zoom)?.obj : null;
  const zoomItem = zoomObj ? imageItemAt(zoomObj, run.shown[zoomObj.id] ?? 0) : null;
  const zoomSrc = zoomItem?.kind === 'image' ? assetSrc(course, zoomItem.src) : null;
  const { w, h } = course.frame;
  const index = rt.slideIndex;
  const tools = toolsFor(slide);

  return (
    <div
      className="pl"
      ref={rootRef}
      tabIndex={-1}
      data-testid="player"
      data-mode={mode}
      data-slide={st.slideId}
      role="dialog"
      aria-label={mode === 'preview' ? 'Xem trước' : 'Dạy'}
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
              if (id) rt.interact('click', id);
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
                // Task vẽ ngay trên layer bài học và phủ khung nội dung, nên nút ✕ của bài học được vẽ
                // trong lớp của Task đang hiện để vẫn bấm được (khung bài học đầy đủ: đợt 7.4).
                const next = layers[i + 1];
                const covered = !!next && isSlot(next) && next.parent === l.id;
                const closes = isSlot(l) ? layers.find((x) => x.id === l.parent) : l;
                return (
                  <LayerView
                    key={l.id}
                    layer={l}
                    ctx={ctx}
                    pass={!l.base && (isSlot(l) || l.props?.blockBelow === false)}
                    paused={l.base && paused}
                  >
                    {!l.base && (
                      <LayerMedia
                        course={course}
                        layer={l}
                        play
                        onMedia={(ev, el) => onLayerMedia(l, ev, el)}
                      />
                    )}
                    {closes && !covered && hasCloseButton(closes) && (
                      <LayerClose
                        course={course}
                        layer={closes}
                        onClose={() => rt.closeLayer(closes.id)}
                      />
                    )}
                  </LayerView>
                );
              })}
            </div>
            {zoomSrc && <ZoomView course={course} src={zoomSrc} onClose={() => rt.closeZoom()} />}
            {note && !noteBig && quickObj && (
              <NotePeek
                key={`peek:${quickObj.id}`}
                course={course}
                obj={quickObj}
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
                name={scriptAsset!.name}
                script={scriptAsset!.script!}
                audio={scriptAudio}
                full={scriptView!.full}
                onFull={(full) => setScriptOf((v) => v && { ...v, full })}
                onClose={() => setScriptOf(null)}
              />
            )}
            <Confetti course={course} n={st.celebrate} />
          </div>
        </div>
      </div>
      <div className="pl__bar" data-testid="play-bar" role="toolbar" aria-label="Thanh công cụ dạy">
        {mode === 'preview' && <span className="pl__tag">Xem trước</span>}
        <button
          type="button"
          className="ui-btn"
          disabled={index <= 0}
          onClick={() => rt.goSlide('prev')}
        >
          ‹ Trước
        </button>
        <span className="pl__count" data-testid="play-count">
          {index + 1} / {rt.slideCount}
        </span>
        <button
          type="button"
          className="ui-btn"
          disabled={index >= rt.slideCount - 1}
          onClick={() => rt.goSlide('next')}
        >
          Sau ›
        </button>
        <span className="pl__name">{slide.name}</span>
        <span className="pl__spacer" />
        {tools.map((t) => (
          <span key={t.id} title={t.label}>
            {t.render({ slideId: slide.id })}
          </span>
        ))}
        <button type="button" className="ui-btn" onClick={onExit}>
          {mode === 'preview' ? 'Thoát (Esc)' : 'Thoát'}
        </button>
      </div>
    </div>
  );
}
