// Task chung khi dạy (mốc 10 đợt 9–10; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 4.1, 4.3, T12): vẽ Task chung theo
// chế độ hiện trong khung bài học, kèm thanh của Task chung (đổi chế độ, A− / A+, nhảy đoạn, Nghe, Tô từ khóa,
// đóng). Màu, bo, cỡ chỉ lấy từ token theme (`lesson.*`, màu theme).
//   - Khung nổi: đè lên Task đang mở, nền tối quanh khung; đổi Task thì đóng (bộ máy lo).
//   - Ghim cạnh: Task chung bên trái nửa khung, Task đang mở co sang nửa phải; giữ khi đổi Task.
//   - Thay khung: phủ kín khung như Lesson plan; Task đang mở vẫn ở dưới (bài làm giữ nguyên).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { rootBlockOf } from '../core/courseOps';
import { paragraphLabel, SHARED_MODES, type MarkView, type SharedMode } from '../core/sharedTask';
import type { Box, Course, Layer } from '../core/types';
import { usesTypeScale } from '../core/typeScale';
import { LectureIcon } from './icons';
import {
  HeaderName,
  HeaderTag,
  headerPx,
  headerStyle,
  headName,
  SizeButton,
  useSpill,
  type SizeCtl,
} from './LessonHeader';
import { lessonLayout } from './lessonLayout';
import type { ViewCtx } from './ObjectView';
import { LayerView } from './SlideView';
import { labelledParagraphs, paint, paintKeywords, paintTargets, sentencesIn } from './textMarks';
import { colorOf, fontFamily, unit } from './theme';

interface LessonTokens {
  menuBg?: string;
  menuText?: string;
  menuActiveBg?: string;
  menuActiveText?: string;
  frameBg?: string;
  frameRadius?: number;
}

/** Hai vùng của chế độ Ghim cạnh trong khung Block gốc: Task chung bên trái, Task bên phải. */
export function pinBoxes(root: Box, gap: number): { shared: Box; task: Box } {
  // Task chung 40 %, Task 60 %: Task có nhiều cột / thẻ cần chỗ hơn bài đọc (bài đọc cuộn được).
  const w = (root.w - gap) * 0.4;
  const tw = root.w - gap - w;
  return {
    shared: { ...root, w },
    task: { ...root, x: root.x + w + gap, w: tw },
  };
}
/** Khung của chế độ Khung nổi: thu vào 6 % mỗi cạnh của khung Block gốc. */
export function floatBox(root: Box): Box {
  const dx = root.w * 0.06;
  const dy = root.h * 0.06;
  return { x: root.x + dx, y: root.y + dy, w: root.w - dx * 2, h: root.h - dy * 2 };
}

/**
 * Bản vẽ của layer với Block gốc đặt vào `box` (không đổi dữ liệu): đối tượng tự do ngoài Block gốc dời và co
 * ngang theo cùng tỉ lệ.
 */
export function placeRoot(layer: Layer, box: Box): Layer {
  const root = rootBlockOf(layer);
  if (!root) return layer;
  const kx = box.w / Math.max(1, root.w);
  const ky = box.h / Math.max(1, root.h);
  return {
    ...layer,
    objects: layer.objects.map((o) => {
      if (o.id === root.id) return { ...o, x: box.x, y: box.y, w: box.w, h: box.h };
      if (o.parent) return o;
      return {
        ...o,
        x: box.x + (o.x - root.x) * kx,
        y: box.y + (o.y - root.y) * ky,
        w: o.w * kx,
      };
    }),
  };
}

export interface SharedPlay {
  mode: SharedMode;
  onMode: (m: SharedMode) => void;
  zoom: number;
  onZoom: (dir: 1 | -1) => void;
  onClose: () => void;
  /** Chỗ đang tô (bằng chứng, gợi ý). */
  marks: string[];
  /** Từ khóa của Task chung và trạng thái "Tô từ khóa". */
  keywords: string[];
  keywordsOn: boolean;
  onKeywords: (on: boolean) => void;
  /** Nghe từng câu: đang nghe không; câu đang đọc (chỉ số trong danh sách câu của Task chung). */
  listening: boolean;
  reading: number | null;
  onListen: (sentences: string[]) => void;
  /** Bấm đúp một câu: nghe từ câu đó. */
  onSentence: (i: number, sentences: string[]) => void;
  /** Đợt 22: course có thang chữ: nút "Aa" (A1–A4) thay A− / A+. */
  size?: SizeCtl;
  /** Course đã đổi cỡ gốc theo bậc đang chọn (vẽ Task chung). */
  sizedCourse?: Course;
}

export function SharedView({
  course,
  lesson,
  shared,
  box,
  ctx,
  play,
  head,
}: {
  course: Course;
  lesson: Layer;
  shared: Layer;
  /**
   * Đợt 20: course mới, thanh của Task chung là header ở đầu khung của nó. `mark` = ký hiệu trên menu số;
   * `menuRoom` = chỗ chừa bên phải cho Focus của header bài học (chế độ Thay khung).
   */
  head?: { mark: MarkView | null; menuRoom: number } | null;
  /** Vùng của Block gốc theo chế độ (đã tính ở nơi gọi). */
  box: Box;
  ctx: Omit<ViewCtx, 'layer'>;
  play: SharedPlay;
}) {
  const theme = course.theme;
  const tk = (theme.tokens.lesson ?? {}) as LessonTokens;
  const u = unit(course.frame);
  const L = lessonLayout(course.frame);
  const ref = useRef<HTMLDivElement>(null);
  const lbox = lesson.box ?? { x: 0, y: 0, w: course.frame.w, h: course.frame.h };
  const radius = (tk.frameRadius ?? 0) * u;
  const frameBg = colorOf(theme, tk.frameBg, 'card');
  const menuBg = colorOf(theme, tk.menuBg, 'card');
  const menuText = colorOf(theme, tk.menuText, 'ink');
  const activeBg = colorOf(theme, tk.menuActiveBg, 'primary');
  const activeText = colorOf(theme, tk.menuActiveText, 'onPrimary');
  const size = L.btn * 0.8;
  const [paras, setParas] = useState<string[]>([]);
  const [hasText, setHasText] = useState(false);

  // Tô bằng chứng / từ khóa / câu đang đọc sau mỗi lần vẽ; dọn khi Task chung đóng.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const first = paintTargets(root, play.marks);
    first?.scrollIntoView?.({ block: 'nearest' });
  }, [play.marks, play.zoom, shared]);
  useEffect(() => {
    const root = ref.current;
    if (root) paintKeywords(root, play.keywordsOn ? play.keywords : []);
  }, [play.keywordsOn, play.keywords, play.zoom, shared]);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const list = sentencesIn(root);
    setHasText(list.length > 0);
    const cur = play.reading !== null ? list[play.reading] : undefined;
    paint('lt-reading', cur?.range ? [cur.range] : []);
    root.querySelectorAll('[data-reading]').forEach((el) => el.removeAttribute('data-reading'));
    if (cur) {
      const host = root.querySelector(`[data-oid="${CSS.escape(cur.obj)}"]`);
      host?.setAttribute('data-reading', String(cur.n));
      host?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [play.reading, play.zoom, shared]);
  useEffect(() => {
    const root = ref.current;
    if (root) setParas(labelledParagraphs(root, paragraphLabel).map((p) => p.label));
  }, [shared, play.zoom]);
  // `::highlight` lấy biến từ gốc tài liệu ở một số trình duyệt: đặt cả ở đó.
  useEffect(() => {
    const st = document.documentElement.style;
    const vars: [string, string][] = [
      ['--lt-mark', colorOf(theme, 'accent')],
      ['--lt-mark-ink', colorOf(theme, 'onAccent')],
      ['--lt-reading', colorOf(theme, 'secondary')],
      ['--lt-reading-ink', colorOf(theme, 'onSecondary')],
    ];
    for (const [k, v] of vars) st.setProperty(k, v);
    return () => vars.forEach(([k]) => st.removeProperty(k));
  }, [theme]);
  useEffect(
    () => () => {
      paint('lt-evidence', []);
      paint('lt-keyword', []);
      paint('lt-reading', []);
    },
    [],
  );

  const jump = (label: string) => {
    const root = ref.current;
    const p = root ? labelledParagraphs(root, paragraphLabel).find((x) => x.label === label) : null;
    if (!p) return;
    p.el.scrollIntoView?.({ block: 'start' });
    paint('lt-evidence', p.range ? [p.range] : []);
  };
  const sentences = () => (ref.current ? sentencesIn(ref.current).map((s) => s.text) : []);

  const btn = (on?: boolean): CSSProperties => ({
    width: size,
    height: size,
    padding: size * 0.22,
    borderRadius: '50%',
    background: on ? activeBg : 'transparent',
    color: on ? activeText : menuText,
    fontFamily: fontFamily(theme.tokens.font.body),
    fontWeight: theme.tokens.weight?.button ?? 700,
    fontSize: size * 0.36,
  });
  // Thang chữ mới (mốc 10 đợt 17): A− / A+ đổi mật độ của khung (mỗi lần một bậc, tối đa 3 bậc), không phóng chữ.
  const byDensity = usesTypeScale(theme);
  const shift = byDensity && !play.size ? Math.round((play.zoom - 1) * 10) : 0;
  const panel = play.mode === 'replace' ? lbox : box;
  const tagText =
    head?.mark?.kind === 'num' ? `Task ${head.mark.n}` : (head?.mark?.label ?? 'Task chung');

  // Thanh công cụ nằm ở dải riêng dưới đáy khung: nội dung (và vùng cắt) dừng trên dải này, không bị thanh đè.
  const strip = size + L.pad * 5;
  const headH = head ? headerPx(course) : 0;
  const hp = 20 * u;
  const content = head
    ? play.mode === 'replace'
      ? box
      : {
          x: panel.x + hp,
          y: panel.y + headH + hp,
          w: Math.max(size, panel.w - hp * 2),
          h: Math.max(size, panel.h - headH - hp * 2),
        }
    : { ...box, h: Math.max(size, box.h - strip) };
  const clipBox = head
    ? { ...panel, y: panel.y + headH, h: Math.max(size, panel.h - headH) }
    : { ...panel, h: Math.max(size, panel.h - strip) };
  const bar = { left: panel.x + L.pad * 2, top: panel.y + panel.h - size - L.pad * 3 };
  const rowRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const spill = useSpill(rowRef, more);
  return (
    <div
      className="lt-shared"
      ref={ref}
      data-testid="shared-view"
      data-shared={shared.id}
      data-mode={play.mode}
      data-zoom={!byDensity && play.zoom !== 1 ? String(play.zoom) : undefined}
      style={
        {
          '--lt-shared-zoom': play.zoom,
          '--lt-mark': colorOf(theme, 'accent'),
          '--lt-mark-ink': colorOf(theme, 'onAccent'),
          '--lt-reading': colorOf(theme, 'secondary'),
          '--lt-reading-ink': colorOf(theme, 'onSecondary'),
        } as CSSProperties
      }
      onDoubleClick={(e) => {
        // Bấm đúp một câu: nghe từ câu đó (câu gần chỗ bấm nhất trong Text được bấm).
        const root = ref.current;
        const host = (e.target as HTMLElement).closest<HTMLElement>('[data-oid][data-type="text"]');
        if (!root || !host) return;
        const list = sentencesIn(root);
        const pick = list.findIndex((s) => {
          if (s.obj !== host.dataset.oid || !s.range) return false;
          const r = s.range.getBoundingClientRect();
          return e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2;
        });
        if (pick >= 0)
          play.onSentence(
            pick,
            list.map((s) => s.text),
          );
      }}
    >
      {play.mode === 'float' && (
        <div
          className="lt-shared__dim"
          data-testid="shared-dim"
          onClick={play.onClose}
          style={{
            clipPath: `inset(${lbox.y}px ${course.frame.w - lbox.x - lbox.w}px ${course.frame.h - lbox.y - lbox.h}px ${lbox.x}px${radius ? ` round ${radius}px` : ''})`,
            background: colorOf(theme, 'overlay'),
            opacity: 0.6,
          }}
        />
      )}
      <div
        className="lt-shared__panel"
        style={{
          left: panel.x,
          top: panel.y,
          width: panel.w,
          height: panel.h,
          borderRadius: radius,
          background: frameBg,
          boxShadow:
            play.mode === 'pin'
              ? `inset 0 0 0 ${(theme.tokens.border?.thin ?? 2) * u}px ${colorOf(theme, 'line')}`
              : undefined,
        }}
      />
      <LayerView
        layer={placeRoot(shared, content)}
        ctx={play.sizedCourse ? { ...ctx, course: play.sizedCourse } : ctx}
        pass
        clip={{ box: clipBox, radius }}
        shift={shift}
      />
      {head ? (
        <div
          className="lt-shared__head"
          role="toolbar"
          aria-label={`Task chung: ${shared.name}`}
          data-testid="shared-bar"
          data-head="1"
          data-more={more ? '' : undefined}
          style={
            {
              left: panel.x,
              top: panel.y,
              width: panel.w,
              ...headerStyle(course, L.pad * 2),
              paddingRight: 20 * u + (play.mode === 'replace' ? head.menuRoom : 0),
              background: frameBg,
              borderRadius: `${radius}px ${radius}px 0 0`,
              '--lt-head-h': `${headH}px`,
            } as CSSProperties
          }
        >
          <HeaderTag
            course={course}
            text={tagText}
            icon={head.mark?.kind === 'icon' ? head.mark.icon : head.mark ? undefined : 'book'}
          />
          {headName(tagText, shared.name) && <HeaderName course={course} name={shared.name} />}
          <div className="lt-shared__row" ref={rowRef} style={{ gap: L.pad }}>
            {SHARED_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className="lt-btn"
                data-testid="shared-mode"
                data-mode={m.id}
                aria-label={m.label}
                aria-pressed={play.mode === m.id}
                title={m.label}
                onClick={() => play.onMode(m.id)}
                style={btn(play.mode === m.id)}
              >
                <LectureIcon name={m.icon} />
              </button>
            ))}
            {play.size ? (
              <SizeButton
                course={course}
                ctl={play.size}
                style={(on) => ({ ...btn(on), background: on ? activeBg : 'transparent' })}
                on={{ bg: menuBg, text: menuText, activeBg, activeText }}
              />
            ) : (
              <>
                <button
                  type="button"
                  className="lt-btn"
                  data-testid="shared-zoom-out"
                  aria-label="Chữ nhỏ hơn"
                  title="A−: chữ nhỏ hơn"
                  disabled={byDensity ? shift <= -3 : play.zoom <= 0.7}
                  onClick={() => play.onZoom(-1)}
                  style={btn()}
                >
                  A−
                </button>
                <button
                  type="button"
                  className="lt-btn"
                  data-testid="shared-zoom-in"
                  aria-label="Chữ lớn hơn"
                  title="A+: chữ lớn hơn"
                  disabled={byDensity ? shift >= 3 : play.zoom >= 2}
                  onClick={() => play.onZoom(1)}
                  style={btn()}
                >
                  A+
                </button>
              </>
            )}
            {paras.map((p) => (
              <button
                key={p}
                type="button"
                className="lt-btn"
                data-testid="shared-jump"
                data-para={p}
                aria-label={`Tới đoạn ${p}`}
                title={`Tới đoạn ${p}`}
                onClick={() => jump(p)}
                style={btn()}
              >
                {p}
              </button>
            ))}
            {hasText && (
              <button
                type="button"
                className="lt-btn"
                data-testid="shared-listen"
                aria-label="Nghe từng câu"
                aria-pressed={play.listening}
                title="Nghe: tô câu đang đọc; bấm đúp một câu để nghe từ câu đó"
                onClick={() => play.onListen(sentences())}
                style={btn(play.listening)}
              >
                <LectureIcon name={play.listening ? 'stop' : 'volume'} />
              </button>
            )}
            {play.keywords.length > 0 && (
              <button
                type="button"
                className="lt-btn"
                data-testid="shared-keywords"
                aria-label="Tô từ khóa"
                aria-pressed={play.keywordsOn}
                title="Tô từ khóa"
                onClick={() => play.onKeywords(!play.keywordsOn)}
                style={btn(play.keywordsOn)}
              >
                <LectureIcon name="marker" />
              </button>
            )}
          </div>
          {spill && (
            <button
              type="button"
              className="lt-btn"
              data-testid="shared-more"
              aria-label={more ? 'Thu gọn công cụ' : 'Thêm công cụ'}
              aria-expanded={more}
              title={more ? 'Thu gọn công cụ' : 'Thêm công cụ'}
              onClick={() => setMore((v) => !v)}
              style={btn(more)}
            >
              …
            </button>
          )}
          <button
            type="button"
            className="lt-btn"
            data-testid="shared-close"
            aria-label="Đóng Task chung"
            title="Đóng Task chung"
            onClick={play.onClose}
            style={btn()}
          >
            <LectureIcon name="close" />
          </button>
        </div>
      ) : (
        <div
          className="lt-shared__bar"
          role="toolbar"
          aria-label={`Task chung: ${shared.name}`}
          data-testid="shared-bar"
          style={{ ...bar, gap: L.pad, padding: L.pad, borderRadius: size, background: menuBg }}
        >
          {SHARED_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="lt-btn"
              data-testid="shared-mode"
              data-mode={m.id}
              aria-label={m.label}
              aria-pressed={play.mode === m.id}
              title={m.label}
              onClick={() => play.onMode(m.id)}
              style={btn(play.mode === m.id)}
            >
              <LectureIcon name={m.icon} />
            </button>
          ))}
          {play.size ? (
            <SizeButton
              course={course}
              ctl={play.size}
              style={(on) => ({ ...btn(on), background: on ? activeBg : 'transparent' })}
              on={{ bg: menuBg, text: menuText, activeBg, activeText }}
            />
          ) : (
            <>
              <button
                type="button"
                className="lt-btn"
                data-testid="shared-zoom-out"
                aria-label="Chữ nhỏ hơn"
                title="A−: chữ nhỏ hơn"
                disabled={byDensity ? shift <= -3 : play.zoom <= 0.7}
                onClick={() => play.onZoom(-1)}
                style={btn()}
              >
                A−
              </button>
              <button
                type="button"
                className="lt-btn"
                data-testid="shared-zoom-in"
                aria-label="Chữ lớn hơn"
                title="A+: chữ lớn hơn"
                disabled={byDensity ? shift >= 3 : play.zoom >= 2}
                onClick={() => play.onZoom(1)}
                style={btn()}
              >
                A+
              </button>
            </>
          )}
          {paras.map((p) => (
            <button
              key={p}
              type="button"
              className="lt-btn"
              data-testid="shared-jump"
              data-para={p}
              aria-label={`Tới đoạn ${p}`}
              title={`Tới đoạn ${p}`}
              onClick={() => jump(p)}
              style={btn()}
            >
              {p}
            </button>
          ))}
          {hasText && (
            <button
              type="button"
              className="lt-btn"
              data-testid="shared-listen"
              aria-label="Nghe từng câu"
              aria-pressed={play.listening}
              title="Nghe: tô câu đang đọc; bấm đúp một câu để nghe từ câu đó"
              onClick={() => play.onListen(sentences())}
              style={btn(play.listening)}
            >
              <LectureIcon name={play.listening ? 'stop' : 'volume'} />
            </button>
          )}
          {play.keywords.length > 0 && (
            <button
              type="button"
              className="lt-btn"
              data-testid="shared-keywords"
              aria-label="Tô từ khóa"
              aria-pressed={play.keywordsOn}
              title="Tô từ khóa"
              onClick={() => play.onKeywords(!play.keywordsOn)}
              style={btn(play.keywordsOn)}
            >
              <LectureIcon name="marker" />
            </button>
          )}
          <button
            type="button"
            className="lt-btn"
            data-testid="shared-close"
            aria-label="Đóng Task chung"
            title="Đóng Task chung"
            onClick={play.onClose}
            style={btn()}
          >
            <LectureIcon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
