// In, tải PDF một bài đọc (SPEC §11.7; `#/rd/<mục>/in`): header, tùy chọn bên trái, các trang A4 bên phải; "In / Lưu
// PDF" mở hộp in của trình duyệt. App đo chiều cao từng mục rồi tự chia trang, nên xem trước đúng như bản in. Chỉ đọc
// bản đã lưu.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { pictureBox, type ReadingData } from '../core/readingKit';
import {
  keepsNext,
  MM,
  paginate,
  PAPER,
  PRINT_DEFAULT,
  PRINT_SIZES,
  printAvailable,
  printItems,
  sliceRuns,
  type Measured,
  type Part,
  type PrintItem,
  type PrintOptions,
} from '../core/readingPrint';
import { readingFileUrl, type ReadingView } from '../core/serverLib';
import { figureColumn, ReadingFigure } from '../lecture/ReadingFigure';
import { DEFAULT_THEME } from '../lecture/theme';
import { go } from './accountRoutes';
import { libApi } from './ctx';
import { resourceHash } from './resourceActions';
import './reading-print.css';

/** Bề rộng và chiều cao phần chữ của một trang (điểm ảnh CSS). */
const WIDTH = (PAPER.w - 2 * PAPER.side) * MM;
const HEIGHT = Math.floor((PAPER.h - 2 * PAPER.top) * MM) - 2;
/** Ảnh cao quá trang thì thu lại, chừa chỗ cho chú thích. */
const PICTURE_MAX = HEIGHT - 60;

function Item({
  item,
  src,
  from,
  to,
}: {
  item: PrintItem;
  src: (hash: string) => string;
  from?: number;
  to?: number;
}) {
  switch (item.k) {
    case 'name':
      return (
        <p className="rp-name">
          <span className="rp-name__wide">Họ tên:</span>
          <span>Lớp:</span>
          <span>Ngày:</span>
        </p>
      );
    case 'title':
      return <h1 className="rp-title">{item.text}</h1>;
    case 'text': {
      const Tag = item.h ? (`h${item.h + 1}` as 'h2' | 'h3' | 'h4') : 'p';
      return (
        <Tag className={item.h ? `rp-h${item.h}` : 'rp-text'}>
          {sliceRuns(item.runs, from, to).map((r, i) => {
            let node = <>{r.t}</>;
            if (r.u) node = <u>{node}</u>;
            if (r.i) node = <i>{node}</i>;
            if (r.b) node = <b>{node}</b>;
            return <span key={i}>{node}</span>;
          })}
        </Tag>
      );
    }
    case 'picture': {
      const p = item.picture;
      const scale = WIDTH / figureColumn(DEFAULT_THEME);
      const tall = pictureBox(p, WIDTH).h;
      const shrink = Math.min(1, PICTURE_MAX / tall);
      return (
        <figure className="rp-figure">
          <div style={{ width: `${p.width * shrink}%` }}>
            <ReadingFigure
              picture={p}
              src={src(p.file.hash)}
              alt={p.caption ?? ''}
              theme={DEFAULT_THEME}
              scale={scale * shrink}
            />
          </div>
          {p.caption && <figcaption>{p.caption}</figcaption>}
        </figure>
      );
    }
    case 'source':
      return <p className="rp-source">{item.text}</p>;
    case 'section':
      return <h2 className="rp-section">{item.text}</h2>;
    case 'note':
      return <p className="rp-note">{item.text}</p>;
    case 'vocab':
      // Mỗi từ là một hàng của bảng kẻ viền.
      return (
        <div className="rp-vocab">
          <b>{item.word}</b>
          <span>{item.ipa}</span>
          <span>{item.explain}</span>
        </div>
      );
    case 'question':
      return (
        <div className="rp-question">
          <p>
            {item.n}. {item.q}
          </p>
          <ol>
            {item.options.map((o, i) => (
              <li key={i}>
                {'ABCD'[i]}. {o}
              </li>
            ))}
          </ol>
        </div>
      );
    case 'answer':
      return <p className="rp-answer">{item.text}</p>;
  }
}

/** Các dòng của một đoạn đã vẽ: ký tự đầu dòng và mép trên tính từ đầu mục. */
function linesOf(box: Element): Measured['lines'] {
  const el = box.firstElementChild;
  if (!el) return undefined;
  const height = parseFloat(getComputedStyle(el).lineHeight);
  const top = box.getBoundingClientRect().top;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const out = [{ at: 0, top: 0 }];
  let offset = 0;
  let last: number | null = null;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent ?? '';
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + 1);
      const r = range.getBoundingClientRect();
      // Mép trên của dòng, không phải của khung chữ.
      const at = r.top - top - (height - r.height) / 2;
      if (last !== null && at - last > height / 2) out.push({ at: offset + m.index, top: at });
      if (last === null || at - last > height / 2) last = at;
    }
    offset += text.length;
  }
  return out;
}

/** Phông và ảnh của lần tải này: `ok` false khi có ảnh lỗi. */
interface Loaded {
  key: string;
  ok: boolean;
}

const loadImage = (url: string) =>
  new Promise<void>((done, fail) => {
    const img = new Image();
    img.onload = () => done();
    img.onerror = () => fail(new Error(url));
    img.src = url;
  });

export function ReadingPrint({
  id,
  title: given,
  data,
  embedded = false,
}: {
  id: string;
  /** Màn sửa (menu "3. In / PDF"): in ngay bản đang sửa, không đọc lại bản đã lưu. */
  title?: string;
  data?: ReadingData;
  embedded?: boolean;
}) {
  const lib = libApi();
  const [loaded0, setView] = useState<ReadingView | null>(null);
  const view = useMemo(
    () => (data ? ({ title: given ?? '', data } as ReadingView) : loaded0),
    [data, given, loaded0],
  );
  /** Màn sửa: các trang nằm dưới thanh đầu của màn sửa. */
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    if (!embedded) return;
    const fit = () => {
      const head = document.querySelector('.shead');
      setTop(head ? Math.round(head.getBoundingClientRect().bottom) : 0);
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [embedded]);
  const [two, setTwo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<PrintOptions>(PRINT_DEFAULT);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pages, setPages] = useState<{ items: PrintItem[]; pages: Part[][] } | null>(null);
  const measure = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) return;
    let stale = false;
    lib
      ?.reading(id)
      .then((v) => !stale && setView(v))
      .catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [lib, id, data]);

  // Trình duyệt lấy tên trang làm tên tệp PDF.
  const title = view?.title;
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = title;
    return () => {
      document.title = before;
    };
  }, [title]);

  const wanted = view && options.images ? view.data.images.map((p) => p.file.hash) : [];
  const key = `${attempt}:${wanted.join(',')}`;
  const ready = !!view && loaded?.key === key;
  useEffect(() => {
    if (!view) return;
    let stale = false;
    const hashes = key
      .slice(key.indexOf(':') + 1)
      .split(',')
      .filter(Boolean);
    const fonts = ['400', 'italic 400', '700'].map((f) =>
      document.fonts.load(`${f} 14px "Inter Variable"`).catch(() => []),
    );
    void Promise.all(fonts)
      .then(() => document.fonts.ready)
      .then(() => Promise.all(hashes.map((h) => loadImage(readingFileUrl(id, h)))))
      .then(
        () => !stale && setLoaded({ key, ok: true }),
        () => !stale && setLoaded({ key, ok: false }),
      );
    return () => {
      stale = true;
    };
  }, [view, id, key]);

  const items = useMemo(
    () => (view ? printItems(view.title, view.data, options) : []),
    [view, options],
  );
  const pt = PRINT_SIZES.find((s) => s.id === options.size)!.pt;
  // Đo khi phông đã sẵn sàng; đổi tùy chọn thì đo lại.
  useEffect(() => {
    if (!ready || !items.length) return;
    const frame = requestAnimationFrame(() => {
      const boxes = [...(measure.current?.children ?? [])];
      if (boxes.length !== items.length) return;
      const measured = boxes.map((box, i): Measured => {
        const x = items[i];
        return {
          height: box.getBoundingClientRect().height,
          keep: keepsNext(x),
          fresh: x.k === 'section' && x.fresh,
          lines: x.k === 'text' && !x.h ? linesOf(box) : undefined,
        };
      });
      setPages({ items, pages: paginate(measured, HEIGHT) });
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, items, pt]);

  const src = (hash: string) => readingFileUrl(id, hash);
  const has = view ? printAvailable(view.data) : null;
  const shown = pages?.items === items ? pages : null;
  const failed = ready && !loaded!.ok;
  const back = () => (history.length > 1 ? history.back() : go(resourceHash(id)));
  const check = (
    k: 'images' | 'vocab' | 'questions' | 'answers' | 'nameLine',
    label: string,
    can: boolean,
  ) => (
    <label className="rp-check">
      <input
        type="checkbox"
        checked={can && options[k]}
        disabled={!can}
        data-testid={`print-${k}`}
        onChange={(e) => setOptions((o) => ({ ...o, [k]: e.target.checked }))}
      />
      {label}
    </label>
  );
  /** Một lựa chọn của dải chọn. */
  const choice = (
    name: string,
    label: string,
    checked: boolean,
    tid: string,
    pick: () => void,
    title?: string,
  ) => (
    <label key={tid} className="rp-seg__item" title={title}>
      <input type="radio" name={name} checked={checked} data-testid={tid} onChange={pick} />
      <span>{label}</span>
    </label>
  );
  const rowClass = (list: PrintItem[], i: number, cut: boolean) => {
    // Các hàng của bảng từ mới đứng liền nhau.
    if (list[i].k === 'vocab' && list[i + 1]?.k === 'vocab') return 'rp-item rp-item--row';
    return cut ? 'rp-item rp-item--cut' : 'rp-item';
  };

  return createPortal(
    <div
      className={embedded ? 'rp rp--in' : 'rp'}
      data-testid="reading-print"
      style={embedded ? { top } : undefined}
    >
      {/* Khổ giấy chỉ đặt khi đang ở màn này. */}
      <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
      {!embedded && (
        <header className="rp-head">
          <button
            type="button"
            className="ui-btn ui-btn--line rp-head__back"
            aria-label="Quay lại bài đọc"
            title="Quay lại bài đọc"
            onClick={back}
          >
            ←
          </button>
          <h1>In / Tải PDF</h1>
          {view && has?.body && (
            <span className="acc-muted" role="status" data-testid="print-count">
              {view.title} · A4 dọc · {shown ? `${shown.pages.length} trang` : 'đang chia trang…'}
            </span>
          )}
          <span className="rp-head__grow" />
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!shown || failed}
            data-testid="print-go"
            onClick={() => window.print()}
          >
            In / Lưu PDF
          </button>
        </header>
      )}
      <aside className="rp-side" aria-label="Tùy chọn in">
        {!lib ? (
          <p className="acc-warn" role="alert">
            Cần đăng nhập để in bài.
          </p>
        ) : error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : !view || !has ? (
          <p className="acc-muted">Đang tải…</p>
        ) : !has.body ? (
          <p className="acc-warn" role="alert" data-testid="print-empty">
            Mục chưa có bài đọc nên chưa in được.
          </p>
        ) : (
          <>
            <fieldset className="rp-group">
              <legend className="rp-group__title">Nội dung</legend>
              <p className="acc-muted">Bài đọc, tiêu đề, nguồn: luôn in</p>
              {check('images', 'Ảnh minh họa', has.images)}
              {check('vocab', 'Bảng từ mới', has.vocab)}
              {check('questions', 'Câu hỏi', has.questions)}
              {check(
                'answers',
                'Đáp án cho giáo viên (trang riêng)',
                has.questions || (has.hidden && options.blank),
              )}
              {check('nameLine', 'Dòng Họ tên, Lớp, Ngày', true)}
            </fieldset>
            <fieldset className="rp-group" disabled={!has.hidden}>
              <legend>Từ ẩn</legend>
              <div className="rp-seg">
                {[false, true].map((blank) =>
                  choice(
                    'print-hidden',
                    blank ? 'Chừa trống' : 'Hiện chữ',
                    options.blank === blank,
                    blank ? 'print-blank' : 'print-show',
                    () => setOptions((o) => ({ ...o, blank })),
                  ),
                )}
              </div>
            </fieldset>
            <fieldset className="rp-group">
              <legend>Cỡ chữ</legend>
              <div className="rp-seg">
                {PRINT_SIZES.map((s) =>
                  choice(
                    'print-size',
                    s.name,
                    options.size === s.id,
                    `print-size-${s.id}`,
                    () => setOptions((o) => ({ ...o, size: s.id })),
                    `${s.pt} pt`,
                  ),
                )}
              </div>
            </fieldset>
            {failed && (
              <p className="acc-warn" role="alert" data-testid="print-failed">
                Có ảnh không tải được.{' '}
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  Thử lại
                </button>
              </p>
            )}
            {embedded && (
              <fieldset className="rp-group">
                <legend>Xem trước</legend>
                <div className="rp-seg">
                  {[false, true].map((v) =>
                    choice(
                      'print-view',
                      v ? '2 trang' : '1 trang',
                      two === v,
                      v ? 'print-two' : 'print-one',
                      () => setTwo(v),
                    ),
                  )}
                </div>
              </fieldset>
            )}
            {embedded && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                disabled={!shown || failed}
                data-testid="print-go"
                onClick={() => window.print()}
              >
                In / Lưu PDF
              </button>
            )}
            <p className="rp-side__foot">
              Để tải tệp: bấm "In / Lưu PDF", trong hộp in chọn "Lưu thành PDF".
            </p>
          </>
        )}
      </aside>
      <main
        className={two ? 'rp-pages rp-pages--two' : 'rp-pages rp-pages--one'}
        aria-label="Xem trước trang in"
        style={{ fontSize: `${pt}pt` }}
      >
        {has?.body &&
          shown?.pages.map((parts, n) => (
            // Xem trước thu nhỏ cả trang (không dàn lại chữ), nên đúng như bản in.
            <div key={`${attempt}-${n}`} className="rp-sheet">
              <section className="rp-page" data-testid="print-page">
                <div className="rp-body">
                  {parts.map((p) => (
                    // Phần đầu của đoạn bị cắt không chừa khoảng dưới (khoảng đó đi theo phần cuối).
                    <div
                      key={`${p.i}-${p.from ?? 0}`}
                      className={rowClass(shown.items, p.i, p.to !== undefined)}
                    >
                      <Item item={shown.items[p.i]} src={src} from={p.from} to={p.to} />
                    </div>
                  ))}
                </div>
                <span className="rp-num">{n + 1}</span>
              </section>
            </div>
          ))}
      </main>
      <div
        ref={measure}
        className="rp-measure"
        aria-hidden="true"
        style={{ fontSize: `${pt}pt`, width: WIDTH }}
      >
        {items.map((x, i) => (
          <div key={i} className={rowClass(items, i, false)}>
            <Item item={x} src={src} />
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}
