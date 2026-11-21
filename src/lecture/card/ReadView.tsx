// Card Đọc (0.10.27): ảnh, nhãn, nút loa + tiêu đề đứng yên; Nội dung cuộn trong khung riêng (cả khi soạn và
// khi dạy). Ba chế độ phát âm loại trừ nhau: Đoạn (bấm đoạn), Câu (bấm câu), Từ (bấm từ mới → khung nổi).
// Thời gian lấy từ script của tệp âm (Whisper, thời gian từng từ) khớp vào chữ gốc (`alignWords`); chưa có
// thời gian thì máy đọc chữ của đoạn / câu. Mọi màu lấy từ biến --lc-* (theme).
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { LectureIcon } from '../icons';
import { runNode } from '../RichText';
import { assetIdOf, wordPieces } from '../script';
import { CardSound, Pic, srcOf, Txt, type CardEnv, type Crop } from './kit';
import type { CardData } from './model';
import {
  alignWords,
  rangeOf,
  readDoc,
  readModeOf,
  readPlain,
  vocabMarks,
  wordAt,
  type ReadVocab,
} from './readModel';

const RATIO: Record<string, string> = {
  '16:9': '16 / 9',
  '4:3': '4 / 3',
  '1:1': '1',
  '3:4': '3 / 4',
};
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const idx = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

export function ReadCard({
  env,
  card,
  show,
}: {
  env: CardEnv;
  card: CardData;
  show: (k: string) => boolean;
}) {
  const { obj, ctx } = env;
  const t = card.text ?? {};
  const body = str(t.body);
  const mode = readModeOf(card.read);
  const vocabRaw = card.read?.vocab;
  const vocab = useMemo(() => vocabRaw ?? [], [vocabRaw]);
  const doc = useMemo(() => readDoc(body), [body]);
  const audio = card.media?.aud ?? null;
  const aid = assetIdOf(audio);
  const asr = aid ? ctx.course.library[aid]?.script?.words : undefined;
  const align = useMemo(
    () =>
      alignWords(
        doc.words.map((w) => w.norm),
        asr,
      ),
    [doc, asr],
  );
  const marks = useMemo(() => vocabMarks(doc.words, vocab), [doc, vocab]);
  const playKey = ctx.playing?.startsWith(`${obj.id}:read`)
    ? ctx.playing.slice(obj.id.length + 1)
    : null;

  // Thời điểm của âm đang phát (chỉ khi âm của card này đang phát và có thời gian).
  const [now, setNow] = useState(-1);
  useEffect(() => {
    if (!env.live || !playKey || !align || !ctx.audioCtl) return;
    let raf = 0;
    const loop = () => {
      const p = ctx.audioCtl?.position();
      setNow(p ? p.t : -1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      setNow(-1);
    };
  }, [env.live, playKey, align, ctx.audioCtl]);

  // Đơn vị đang đọc: theo thời gian (có thời gian) hoặc theo đơn vị vừa bấm (máy đọc chữ).
  const word = playKey && align && now >= 0 ? wordAt(align.times, now) : -1;
  const fromKey = (p: string) =>
    playKey && playKey.startsWith(`read:${p}`) ? Number(playKey.slice(6)) : -1;
  const curPara = word >= 0 ? doc.words[word].para : fromKey('p');
  const curSent = word >= 0 ? doc.words[word].sent : fromKey('s');

  // Khung nổi "Từ mới".
  const [note, setNote] = useState<{ id: string; w: number; x: number; y: number } | null>(null);
  const [full, setFull] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  /** Chỗ đặt khung nổi: ngay dưới từ, tính trong hệ tọa độ của card (card có thể đang bị phóng / thu). */
  const posOf = (el: HTMLElement) => {
    const root = el.closest<HTMLElement>('.lc');
    if (!root) return { x: 0, y: 0 };
    const rr = root.getBoundingClientRect();
    const k = rr.width / (root.offsetWidth || 1) || 1;
    const er = el.getBoundingClientRect();
    return { x: (er.left - rr.left) / k, y: (er.bottom - rr.top) / k };
  };

  // Tự cuộn tới đoạn / câu / từ đang đọc.
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || !env.live) return;
    const sel =
      mode === 'word' && word >= 0
        ? `[data-w="${word}"]`
        : mode === 'sent' && curSent >= 0
          ? `[data-s="${curSent}"]`
          : curPara >= 0
            ? `[data-p="${curPara}"]`
            : null;
    const el = sel ? sc.querySelector<HTMLElement>(sel) : null;
    if (!el) return;
    let top = 0;
    for (let n: HTMLElement | null = el; n && n !== sc; n = n.offsetParent as HTMLElement | null)
      top += n.offsetTop;
    const h = el.offsetHeight;
    if (top < sc.scrollTop || top + h > sc.scrollTop + sc.clientHeight)
      sc.scrollTo({ top: Math.max(0, top - sc.clientHeight * 0.25), behavior: 'smooth' });
  }, [env.live, mode, word, curSent, curPara]);

  const textOf = (ws: number[]) => ws.map((i) => doc.words[i].text).join(' ');
  const playUnit = (kind: 'p' | 's', n: number) => {
    const ws = doc.words.flatMap((w, i) => ((kind === 'p' ? w.para : w.sent) === n ? [i] : []));
    if (!ws.length) return;
    const r = align ? rangeOf(align.times, ws) : null;
    if (r && audio && ctx.onSoundRange)
      ctx.onSoundRange(obj.id, `read:${kind}${n}`, audio, r.t0, r.t1);
    else ctx.onSound?.(obj.id, `read:${kind}${n}`, { tts: textOf(ws) });
  };
  const onBodyClick = (e: ReactMouseEvent) => {
    if (!env.live) return;
    const el = e.target as HTMLElement;
    if (mode === 'word') {
      const w = el.closest<HTMLElement>('[data-v]');
      if (!w) return setNote(null);
      e.stopPropagation();
      const id = w.dataset.v!;
      setFull(false);
      const at = posOf(w);
      setNote((cur) => (cur?.id === id ? null : { id, w: Number(w.dataset.w), ...at }));
      return;
    }
    const unit = el.closest<HTMLElement>(mode === 'sent' ? '[data-s]' : '[data-p]');
    if (!unit) return;
    e.stopPropagation();
    playUnit(mode === 'sent' ? 's' : 'p', Number(unit.dataset[mode === 'sent' ? 's' : 'p']));
  };

  // Nội dung đã chia đoạn / câu / từ (giữ định dạng chữ của người soạn).
  const theme = ctx.course.theme;
  const rendered: ReactNode = doc.paras.map((para, p) => {
    const { pieces } = wordPieces(para.html);
    const groups: { s: number; nodes: ReactNode[] }[] = [];
    let s = para.count ? doc.words[para.first].sent : 0;
    pieces.forEach((pc, j) => {
      const g = pc.word >= 0 ? para.first + pc.word : -1;
      if (g >= 0) s = doc.words[g].sent;
      if (!groups.length || groups[groups.length - 1].s !== s) groups.push({ s, nodes: [] });
      const v = g >= 0 ? marks[g] : null;
      const miss = !env.live && g >= 0 && align && !align.matched[g] && !!doc.words[g].norm;
      groups[groups.length - 1].nodes.push(
        g < 0
          ? runNode(pc.run, theme, j, pc.text)
          : runNode(pc.run, theme, j, pc.text, undefined, {
              'data-w': String(g),
              'data-v': v ?? undefined,
              'data-on': mode === 'word' && g === word ? '1' : undefined,
              'data-open': note?.w === g ? '1' : undefined,
              'data-miss': miss ? '1' : undefined,
            }),
      );
    });
    return (
      <p
        key={p}
        className="lc-read__p"
        data-p={p}
        data-on={mode === 'para' && p === curPara ? '1' : undefined}
      >
        {groups.map((g) => (
          <span
            key={g.s}
            className="lc-read__s"
            data-s={g.s}
            data-on={mode === 'sent' && g.s === curSent ? '1' : undefined}
          >
            {g.nodes}
          </span>
        ))}
      </p>
    );
  });

  const v: ReadVocab | undefined = note ? vocab.find((x) => x.id === note.id) : undefined;
  // Nút loa trong card: thanh hover không có nút Script (chính bài đọc là script).
  const sndEnv: CardEnv = ctx.audioCtl
    ? { ...env, ctx: { ...ctx, audioCtl: { ...ctx.audioCtl, hasScript: () => false } } }
    : env;
  let i = 0;
  return (
    <>
      {show('img') && (!!card.media?.img || !!env.sample) && (
        <Pic
          env={env}
          src={card.media?.img}
          part="img"
          className="lc-media"
          zoom="img"
          crop={card.look?.imgCrop as Crop | undefined}
          style={{ aspectRatio: RATIO[card.ratio ?? '16:9'] ?? RATIO['16:9'], ...idx(i++) }}
        />
      )}
      <div className="lc-body" data-fit>
        {show('chip') && (
          <Txt
            env={env}
            path="text.chip"
            part="chip"
            className="lc-chip"
            value={str(t.chip)}
            style={idx(i++)}
          />
        )}
        {(show('title') || show('aud')) && (
          <div className="lc-row" style={idx(i++)}>
            {show('aud') && (
              <CardSound
                env={sndEnv}
                part="aud"
                soundKey="read"
                audio={audio}
                say={readPlain(body)}
                label="Nghe cả bài"
              />
            )}
            {show('title') && (
              <Txt
                env={env}
                path="text.title"
                part="title"
                className="lc-title"
                value={str(t.title)}
              />
            )}
          </div>
        )}
        {show('body') && (
          <div
            ref={scroller}
            className="lc-read"
            data-testid="read-body"
            data-mode={mode}
            data-live={env.live ? '1' : undefined}
            style={idx(i)}
            onClick={onBodyClick}
          >
            <Txt env={env} path="text.body" part="body" className="lc-read__text" value={body}>
              {rendered}
            </Txt>
          </div>
        )}
      </div>
      {note && v && (
        <div
          className="lc-note"
          data-testid="vocab-note"
          data-full={full ? '1' : undefined}
          role="dialog"
          aria-label={`Từ mới: ${v.word}`}
          style={
            full
              ? undefined
              : ({
                  ['--nx' as string]: `${note.x}px`,
                  ['--ny' as string]: `${note.y}px`,
                } as CSSProperties)
          }
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="lc-note__bar">
            <button
              type="button"
              className="lc-note__btn"
              data-testid="vocab-full"
              aria-label={full ? 'Thu nhỏ' : 'Toàn khung'}
              title={full ? 'Thu nhỏ' : 'Toàn khung'}
              onClick={() => setFull((f) => !f)}
            >
              <LectureIcon name="expand" />
            </button>
            <button
              type="button"
              className="lc-note__btn"
              data-testid="vocab-close"
              aria-label="Đóng"
              title="Đóng"
              onClick={() => setNote(null)}
            >
              <LectureIcon name="close" />
            </button>
          </div>
          <div className="lc-note__top">
            {srcOf(ctx.course, v.img) && <Pic env={env} src={v.img} className="lc-note__img" />}
            <div className="lc-note__head">
              <div className="lc-note__row">
                <CardSound
                  env={sndEnv}
                  soundKey={`vocab:${v.id}`}
                  audio={v.audio}
                  say={v.word}
                  label="Phát âm"
                />
                <span className="lc-note__word">{v.word}</span>
              </div>
              {v.ipa && <div className="lc-note__ipa">{v.ipa}</div>}
            </div>
          </div>
          {v.def && <div className="lc-note__def">{v.def}</div>}
        </div>
      )}
    </>
  );
}
