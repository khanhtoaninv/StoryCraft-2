// Khung nổi giữa màn hình dùng chung cho xem nhanh Video, Note, Script (SPEC §10.4).
// Nằm ngoài layer (không bị `box` cắt), nền tối theo token `overlay` chặn bấm xuống dưới,
// có nút toàn màn hình và nút đóng. Màu, cỡ lấy từ theme.
// Mở từ đối tượng trong Task thì giới hạn trong khung nội dung của bài học (`bounds`, SPEC §6.11).
import { roleSize, typeOf } from '../core/typeScale';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Box, Course } from '../core/types';

/** Vùng giới hạn của khung nổi mở từ Task: khung nội dung của bài học và bo góc của nó. */
export interface FloatBounds {
  box: Box;
  radius: number;
}
import { hasHtml, isList, parseDoc, type DocBlock, type FigBlock } from './doc';
import { ControlButton } from './LayerMedia';
import { assetSrc, youtubeId } from './ObjectView';
import { plainText } from './rich';
import { RichText } from './RichText';
import { colorOf, fontFamily, unit } from './theme';

export function FloatFrame({
  course,
  ratio,
  full,
  onFull,
  onClose,
  label,
  testId,
  bounds,
  bare,
  children,
}: {
  course: Course;
  /** Khung không có nền riêng (Video: khung co đúng bằng hình, không còn viền tối quanh video). */
  bare?: boolean;
  /** Khung nổi của Task: nền tối và khung chỉ nằm trong vùng này khi chưa toàn màn hình. */
  bounds?: FloatBounds | null;
  /** Tỉ lệ rộng / cao của khung khi chưa toàn màn hình (16:9 cho video, 3:4 cho Note). */
  ratio: number;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
  label: string;
  testId?: string;
  children: ReactNode;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const { w, h } = course.frame;
  const pad = theme.tokens.space.md * u;
  // Khung: mở từ Task thì bằng khung bài học (giữ tỉ lệ nội dung); nơi khác vừa trong 80 % khung slide; toàn màn hình: phủ kín cả slide, chừa lề cho nút.
  const lim = !full && bounds ? bounds.box : null;
  const maxW = full ? w : lim ? lim.w : w * 0.8;
  const maxH = full ? h : lim ? lim.h : h * 0.8;
  const bw = Math.min(maxW, maxH * ratio);
  const bh = bw / ratio;
  return (
    <div
      className="lt-float"
      role="dialog"
      aria-label={label}
      data-testid={testId}
      data-full={full ? '1' : undefined}
      data-bounded={bounds ? '1' : undefined}
      style={
        lim ? { inset: 'auto', left: lim.x, top: lim.y, width: lim.w, height: lim.h } : undefined
      }
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Nền tối (token overlay): bấm vào thì đóng. */}
      <div
        className="lt-float__dim"
        data-testid="float-dim"
        style={{
          background: colorOf(theme, 'overlay'),
          opacity: full ? 1 : 0.8,
          borderRadius: lim ? bounds!.radius : undefined,
        }}
        onClick={onClose}
      />
      <div
        className="lt-float__box"
        style={{
          width: full ? w : bw,
          height: full ? h : bh,
          borderRadius: full ? 0 : (theme.tokens.radius.card ?? 0) * u,
          background: bare && !full ? 'transparent' : colorOf(theme, 'overlay'),
        }}
      >
        {children}
      </div>
      <div
        className="lt-float__bar"
        style={{ right: pad, top: pad, gap: theme.tokens.space.sm * u }}
      >
        <ControlButton
          theme={theme}
          u={u}
          icon={full ? 'shrink' : 'expand'}
          label={full ? 'Thu nhỏ' : 'Toàn màn hình'}
          plain
          onClick={() => onFull(!full)}
          testId="float-full"
        />
        {/* Khung nổi trong Task: không có ✕ riêng; đóng bằng ✕ của menu dọc bên phải hoặc bấm vùng tối. */}
        {!bounds && (
          <ControlButton
            theme={theme}
            u={u}
            icon="close"
            label="Đóng"
            plain
            onClick={onClose}
            testId="float-close"
          />
        )}
      </div>
    </div>
  );
}

/** Khung xem nhanh của đối tượng Video: tệp tải lên hoặc YouTube, tự phát, có nút điều khiển. */
export function QuickVideo({
  course,
  src,
  name,
  full,
  onFull,
  onClose,
  onMedia,
  bounds,
}: {
  course: Course;
  bounds?: FloatBounds | null;
  src: string;
  name: string;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
  onMedia?: (ev: 'play' | 'end', el: HTMLMediaElement) => void;
}) {
  const url = assetSrc(course, src);
  const yt = youtubeId(url);
  // Đồng bộ 10, H2: khung nổi co theo tỉ lệ thật của video (đọc khi tải xong), không dải trống, không cắt hình.
  const [ratio, setRatio] = useState(16 / 9);
  // Đóng khung thì dừng video ngay: trình duyệt chỉ tự dừng phần tử bị gỡ ở một nhịp sau (0.12.41).
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    return () => v?.pause();
  }, [url]);
  return (
    <FloatFrame
      course={course}
      ratio={ratio}
      full={full}
      onFull={onFull}
      onClose={onClose}
      label={`Video: ${name}`}
      testId="quick-video"
      bounds={bounds}
      bare
    >
      {yt ? (
        <iframe
          title={name}
          src={`https://www.youtube.com/embed/${yt}?autoplay=1`}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      ) : url ? (
        <video
          ref={videoRef}
          src={url}
          autoPlay
          controls
          playsInline
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.videoWidth > 0 && v.videoHeight > 0) setRatio(v.videoWidth / v.videoHeight);
          }}
          onPlay={(e) => onMedia?.('play', e.currentTarget)}
          onEnded={(e) => onMedia?.('end', e.currentTarget)}
        />
      ) : null}
    </FloatFrame>
  );
}

/** Cỡ chữ (đơn vị logic) theo khối: đoạn theo cỡ S của theme, tiêu đề lớn dần. */
export function docSizes(course: Course) {
  const u = unit(course.frame);
  // Thang chữ theo vai trò (SPEC §7.5, mốc 10 đợt 18): Note, Lesson plan, Take note dùng Thân / Tiêu đề 1–3.
  const type = typeOf(course.theme);
  if (type)
    return {
      p: roleSize(type, 'body') * u,
      h3: roleSize(type, 'h3') * u,
      h2: roleSize(type, 'h2') * u,
      h1: roleSize(type, 'h1') * u,
    };
  const t = (course.theme.tokens as { text?: Record<string, { pct?: number }> }).text ?? {};
  const s = (t.S?.pct ?? 33) * u;
  const m = (t.M?.pct ?? 50) * u;
  // Thang cỡ (đợt D–L 3): Đoạn = S, Tiêu đề 3 = 1,1 S, Tiêu đề 2 = 1,25 S, Tiêu đề 1 = M.
  return { p: s, h3: s * 1.1, h2: s * 1.25, h1: m };
}

/**
 * Kiểu của khung ảnh có chiều cao (`h` = phần trăm bề rộng trang) và của ảnh bên trong (cắt vừa
 * khung, phóng và dời tâm theo `crop`). Dùng chung cho trình soạn và lúc xem.
 */
export function figFrameCss(b: Pick<FigBlock, 'h' | 'crop'>): {
  frame: CSSProperties;
  img: CSSProperties;
} {
  const c = b.crop ?? { zoom: 1, cx: 50, cy: 50 };
  return {
    frame: { width: '100%', aspectRatio: `100 / ${b.h ?? 56}`, overflow: 'hidden' },
    img: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: `${c.cx}% ${c.cy}%`,
      transform: c.zoom === 1 ? undefined : `scale(${c.zoom})`,
      transformOrigin: `${c.cx}% ${c.cy}%`,
    },
  };
}

/** Vẽ nội dung kiểu blog (tiêu đề, đoạn, danh sách, ảnh / video / audio), chỉ đọc. */
export function DocContent({ course, body }: { course: Course; body: string }) {
  const theme = course.theme;
  const u = unit(course.frame);
  const sz = docSizes(course);
  const gap = theme.tokens.space.sm * u;
  const head: CSSProperties = {
    fontFamily: fontFamily(theme.tokens.font.heading),
    fontWeight: 700,
    margin: `${gap}px 0 ${gap / 2}px`,
    lineHeight: 1.2,
  };
  const text: CSSProperties = { fontSize: sz.p, lineHeight: 1.45, margin: `0 0 ${gap}px` };
  const block = (b: DocBlock, i: number): ReactNode => {
    if (b.t === 'fig') {
      const url = assetSrc(course, b.src);
      if (!url) return null;
      const framed = b.kind === 'image' && b.h ? figFrameCss(b) : null;
      const fig: CSSProperties = {
        margin: `0 0 ${gap}px`,
        width: b.kind === 'image' && !b.h && b.w ? `${b.w}%` : undefined,
        ...framed?.frame,
        borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.5,
        overflow: 'hidden',
      };
      if (b.kind === 'image')
        return (
          <figure key={i} className="lt-doc__fig" data-kind="image" style={fig}>
            <img src={url} alt="" draggable={false} style={framed?.img} />
          </figure>
        );
      if (b.kind === 'audio')
        return (
          <figure key={i} className="lt-doc__fig" data-kind="audio" style={fig}>
            <audio src={url} controls preload="metadata" />
          </figure>
        );
      const yt = youtubeId(url);
      return (
        <figure key={i} className="lt-doc__fig lt-doc__video" data-kind="video" style={fig}>
          {yt ? (
            <iframe title="video" src={`https://www.youtube.com/embed/${yt}`} allowFullScreen />
          ) : (
            <video src={url} controls preload="metadata" playsInline />
          )}
        </figure>
      );
    }
    if (isList(b)) {
      const L = b.t;
      return (
        <L key={i} style={{ ...text, paddingLeft: sz.p * 1.4 }}>
          {b.items.map((it, j) => (
            <li key={j}>
              <RichText content={it} theme={theme} />
            </li>
          ))}
        </L>
      );
    }
    if (b.t === 'hr')
      return (
        <hr
          key={i}
          className="lt-doc__hr"
          style={{ borderColor: colorOf(theme, 'line'), margin: `${gap}px 0` }}
        />
      );
    if (b.t === 'table')
      return (
        <table
          key={i}
          className="lt-doc__table"
          style={{ fontSize: sz.p, margin: `0 0 ${gap}px`, borderColor: colorOf(theme, 'line') }}
        >
          <tbody>
            {b.rows.map((r, y) => (
              <tr key={y}>
                {r.map((c, x) => (
                  <td key={x} style={{ padding: gap * 0.5 }}>
                    <RichText content={c} theme={theme} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    if (b.t === 'todo')
      return (
        <p key={i} className="lt-doc__todo" data-on={b.on ? '1' : '0'} style={text}>
          <span className="lt-doc__box" aria-hidden="true">
            {b.on ? '☑' : '☐'}
          </span>
          <span className="lt-sr">{b.on ? 'Đã xong: ' : 'Chưa xong: '}</span>
          <span>
            <RichText content={b.html} theme={theme} />
          </span>
        </p>
      );
    if (b.t === 'fold')
      return (
        <details
          key={i}
          className="lt-doc__fold"
          data-testid="doc-fold"
          style={{ ...text, borderColor: colorOf(theme, 'line') }}
        >
          <summary style={{ fontWeight: 700 }}>
            <RichText content={b.title} theme={theme} />
          </summary>
          <div className="lt-doc__foldbody">
            <RichText content={b.body} theme={theme} />
          </div>
        </details>
      );
    const T = b.t;
    return (
      <T
        key={i}
        data-doc-h={T === 'p' ? undefined : i}
        style={T === 'p' ? text : { ...head, fontSize: sz[T] }}
      >
        <RichText content={b.html} theme={theme} />
      </T>
    );
  };
  return <>{parseDoc(body).map(block)}</>;
}

/** Khung Note của Icon Note: tiêu đề + nội dung chỉ đọc, khung 3:4 hoặc toàn màn hình (SPEC §10.4). */
export function QuickNote({
  course,
  title,
  body,
  full,
  onFull,
  onClose,
  bounds,
}: {
  course: Course;
  bounds?: FloatBounds | null;
  title: string;
  body: string;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const sz = docSizes(course);
  const pad = theme.tokens.space.lg * u;
  const docRef = useRef<HTMLDivElement>(null);
  // Toàn màn hình: cây mục lục bên trái từ các tiêu đề H1–H3 (kiểm tay 0.6.23, đề xuất chung).
  const toc = full ? docHeadings(body) : [];
  const jump = (i: number) => {
    const box = docRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-doc-h="${i}"]`);
    if (!box || !el) return;
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - pad;
  };
  const tocW = 320 * u;
  return (
    <FloatFrame
      course={course}
      ratio={3 / 4}
      full={full}
      onFull={onFull}
      onClose={onClose}
      label={`Note: ${title}`}
      testId="quick-note"
      bounds={bounds}
    >
      {toc.length > 0 && (
        <nav
          className="lt-doc__toc"
          aria-label="Mục lục"
          data-testid="note-toc"
          style={{
            width: tocW,
            padding: `${pad * 2.5}px ${pad / 2}px ${pad}px ${pad}px`,
            background: colorOf(theme, 'paper'),
            color: colorOf(theme, 'ink'),
            borderRight: `${Math.max(1, u)}px solid ${colorOf(theme, 'line')}`,
            fontFamily: fontFamily(theme.tokens.font.body),
            fontSize: sz.p * 0.75,
          }}
        >
          {toc.map((h) => (
            <button
              key={h.i}
              type="button"
              className="lt-doc__tocitem"
              data-level={h.level}
              style={{
                paddingLeft: (h.level - 1) * pad * 0.75,
                paddingTop: theme.tokens.space.xs * u,
                paddingBottom: theme.tokens.space.xs * u,
                fontWeight: h.level === 1 ? 700 : 400,
              }}
              onClick={() => jump(h.i)}
            >
              {h.text}
            </button>
          ))}
        </nav>
      )}
      <div
        ref={docRef}
        className="lt-doc"
        data-testid="note-doc"
        style={{
          left: toc.length > 0 ? tocW : 0,
          background: colorOf(theme, 'card'),
          color: colorOf(theme, 'ink'),
          fontFamily: fontFamily(theme.tokens.font.body),
          // Toàn màn hình: chữ nằm trong cột giữa cho dễ đọc; chừa chỗ cho nút ở góc trên.
          padding: full
            ? `${pad * 2.5}px max(${pad}px, calc((100% - ${1100 * u}px) / 2))`
            : `${pad * 2.5}px ${pad}px ${pad}px`,
        }}
      >
        {title && (
          <h2
            className="lt-doc__title"
            style={{
              fontFamily: fontFamily(theme.tokens.font.heading),
              fontSize: sz.h1,
              fontWeight: 800,
              margin: `0 0 ${theme.tokens.space.sm * u}px`,
              lineHeight: 1.15,
            }}
          >
            {title}
          </h2>
        )}
        <DocContent course={course} body={body} />
      </div>
    </FloatFrame>
  );
}

/** Các tiêu đề H1–H3 của Note (theo thứ tự) cho cây mục lục: chỉ số khối, cấp, chữ. */
export function docHeadings(body: string): { i: number; level: number; text: string }[] {
  const out: { i: number; level: number; text: string }[] = [];
  parseDoc(body).forEach((b, i) => {
    if (b.t === 'h1' || b.t === 'h2' || b.t === 'h3') {
      const text = plainText(b.html).trim();
      if (text) out.push({ i, level: Number(b.t[1]), text });
    }
  });
  return out;
}

/** Đoạn chữ ngắn đầu Note cho khung nhỏ: nối chữ các khối đầu (bỏ media), cắt có dấu …. */
export function notePeekText(body: string, max = 160): string {
  const parts: string[] = [];
  for (const b of parseDoc(body)) {
    if (!isList(b) && !hasHtml(b)) continue;
    const s = plainText(isList(b) ? b.items.join(' · ') : b.html).trim();
    if (s) parts.push(s);
    if (parts.join(' ').length > max) break;
  }
  const s = parts.join(' ');
  return s.length > max ? `${s.slice(0, max).trimEnd()}…` : s;
}

/**
 * Bước một của Icon Note khi dạy (SPEC §10.4, bản 1.4): khung nhỏ ngay cạnh nút, mở về phía còn chỗ;
 * hiện tiêu đề và ảnh đầu (nếu khối đầu là ảnh) hoặc một đoạn chữ ngắn; nút phóng to mở khung Note
 * (3:4 hoặc toàn màn hình theo "Mở ở"). Bấm ra ngoài thì đóng; không có nền tối, không dừng âm.
 */
export function NotePeek({
  course,
  obj,
  title,
  body,
  onOpen,
  onClose,
  bounds,
}: {
  course: Course;
  /** Khung nhỏ của Note trong Task: nằm trong khung bài học; bấm ra ngoài chỉ tính trong khung. */
  bounds?: FloatBounds | null;
  obj: { x: number; y: number; w: number; h: number };
  title: string;
  body: string;
  onOpen: () => void;
  onClose: () => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const { w, h } = course.frame;
  const sp = theme.tokens.space;
  const gap = sp.sm * u;
  const pad = sp.md * u;
  const W = 440 * u;
  const H = 400 * u;
  // Bên phải nút nếu đủ chỗ, không thì bên trái; trên dưới giữ trong khung slide (trong Task: khung
  // bài học).
  const lim = bounds?.box ?? { x: 0, y: 0, w, h };
  const right = obj.x + obj.w + gap + W <= lim.x + lim.w;
  const left = right ? obj.x + obj.w + gap : Math.max(lim.x, obj.x - gap - W);
  const top = Math.min(Math.max(lim.y, obj.y), Math.max(lim.y, lim.y + lim.h - H));
  const blocks = parseDoc(body);
  const first = blocks[0];
  const img = first?.t === 'fig' && first.kind === 'image' ? assetSrc(course, first.src) : null;
  const text = img ? '' : notePeekText(body);
  const sz = docSizes(course);
  // Khung nhỏ dùng chữ nhỏ hơn khung Note: trước là một bậc (0,85; kiểm tay 0.6.23 E7); đợt dùng thử
  // A8 lùi thêm hai bậc nữa (0,85³).
  const PEEK = 0.85 ** 3;
  return (
    <div
      className="lt-peek"
      data-bounded={bounds ? '1' : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Bấm ra ngoài khung (vùng trong suốt phủ slide) thì đóng. */}
      <div
        className="lt-peek__out"
        data-testid="note-peek-out"
        onClick={onClose}
        style={
          bounds
            ? { inset: 'auto', left: lim.x, top: lim.y, width: lim.w, height: lim.h }
            : undefined
        }
      />
      <div
        className="lt-peek__box"
        role="dialog"
        aria-label={`Note: ${title}`}
        data-testid="note-peek"
        data-side={right ? 'r' : 'l'}
        style={{
          left,
          top,
          width: W,
          maxHeight: H,
          padding: pad,
          gap: gap,
          borderRadius: (theme.tokens.radius.card ?? 0) * u,
          background: colorOf(theme, 'card'),
          color: colorOf(theme, 'ink'),
          boxShadow: theme.tokens.shadow?.soft ?? 'none',
          fontFamily: fontFamily(theme.tokens.font.body),
          fontSize: sz.p * PEEK,
        }}
      >
        <div className="lt-peek__head" style={{ gap }}>
          <h2
            className="lt-peek__title"
            style={{
              fontFamily: fontFamily(theme.tokens.font.heading),
              fontSize: sz.h2 * PEEK,
              fontWeight: 800,
            }}
          >
            {title || 'Note'}
          </h2>
          <ControlButton
            theme={theme}
            u={u}
            icon="expand"
            label="Phóng to"
            plain
            onClick={onOpen}
            testId="note-peek-open"
          />
        </div>
        {img ? (
          <img
            className="lt-peek__img"
            data-testid="note-peek-img"
            src={img}
            alt=""
            draggable={false}
            style={{ borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.5 }}
            onClick={onOpen}
          />
        ) : (
          text && (
            <p className="lt-peek__text" data-testid="note-peek-text" onClick={onOpen}>
              {text}
            </p>
          )
        )}
      </div>
    </div>
  );
}
