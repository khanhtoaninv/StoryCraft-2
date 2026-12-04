// Thanh đáy của màn dạy (mốc 13a; bản phác): bình thường tụt xuống, chỉ còn cái "tai" ở giữa mép đáy; bấm tai
// (hoặc Tab) thì cả thanh nhô lên: trái lật trang, giữa công cụ, phải Thoát. Tai thứ hai ở mép phải mở ngăn Quản lớp.
import { useEffect, useState } from 'react';
import { enterFullscreen, leaveFullscreen } from '../app/ShowScreen';
import { TIcon, type TIconName } from './TIcon';
import { INK_COLORS, INK_NAMES, INK_WIDTHS, type TextSize } from './inkKit';
import { useTeach, type Tool, type TeachModel } from './teachModel';

type ToolId = Tool | 'clr' | 'blk' | 'brd' | 'tim';
const TOOLS: Record<ToolId, [TIconName, string, string, string]> = {
  cur: ['cursor', 'Con trỏ', 'V', 'Trả chuột về bài'],
  pen: ['pen', 'Bút', 'P', 'Kéo để vẽ'],
  shape: ['shape', 'Hình khối', 'R', 'Kéo để vẽ; giữ Shift để đổi chữ nhật / tròn'],
  hl: ['hl', 'Dạ quang', 'H', 'Kéo để tô nổi'],
  er: ['er', 'Tẩy', 'E', 'Rê qua nét để xóa'],
  clr: ['tr', 'Xóa hết', 'Del', 'Xóa nét, chữ, ô che của trang này'],
  spot: ['spot', 'Đèn soi', 'S', 'Rê chuột; cuộn để đổi cỡ vòng'],
  zoom: ['zoom', 'Phóng to vùng', 'Z', 'Kéo khung chữ nhật'],
  text: ['text', 'Chữ', 'T', 'Bấm chỗ cần ghi rồi gõ'],
  cover: ['cover', 'Che / hiện', 'C', 'Kéo ô che; bấm ô để hiện; × để bỏ ô'],
  blk: ['moon', 'Màn đen', 'B', 'Che cả màn tạm thời'],
  brd: ['board', 'Bảng trắng', 'W', 'Toàn màn hình hoặc bảng nhỏ trong bài'],
  tim: ['timer', 'Hẹn giờ', '', 'Chọn số phút'],
};
const LEFT: ToolId[] = ['cur', 'pen', 'shape', 'hl', 'er', 'clr'];
const MID: ToolId[] = ['spot', 'zoom'];
const RIGHT: ToolId[] = ['text', 'cover'];
const END: ToolId[] = ['blk', 'brd', 'tim'];

/** Công cụ cuối thanh: phóng to / thu nhỏ cả màn dạy (phím F). */
function FullTool() {
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.fullscreenElement) leaveFullscreen();
      else enterFullscreen();
    };
    document.addEventListener('fullscreenchange', sync);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      window.removeEventListener('keydown', key);
    };
  }, []);
  return (
    <button
      type="button"
      className="tw-t"
      data-testid="tool-full"
      title="Toàn màn hình (F) · Phóng to hoặc thu nhỏ cả màn dạy"
      aria-label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
      aria-pressed={full}
      onClick={() => (full ? leaveFullscreen() : enterFullscreen())}
    >
      <TIcon name="expand" />
      <span className="tw-k">F</span>
    </button>
  );
}

export function TeachDock({
  m,
  onExit,
  onHelp,
}: {
  m: TeachModel;
  onExit: () => void;
  onHelp: () => void;
}) {
  useTeach(m);
  const act = m.tool !== 'cur' ? TOOLS[m.tool] : null;
  const ik = m.inkKey();
  const btn = (id: ToolId) => {
    const t = TOOLS[id];
    const pressed =
      m.tool === id ||
      (id === 'brd' && (!!m.board || !!m.peek()?.mini?.on)) ||
      (id === 'tim' && m.pop === 'tim');
    return (
      <button
        key={id}
        type="button"
        className="tw-t"
        data-t={id}
        data-testid={`tool-${id}`}
        title={`${t[1]}${t[2] ? ` (${t[2]})` : ''} · ${t[3]}`}
        aria-label={t[1]}
        aria-pressed={pressed}
        onClick={() => m.setTool(id)}
      >
        <TIcon name={t[0]} />
        {t[2].length === 1 && <span className="tw-k">{t[2]}</span>}
      </button>
    );
  };
  const p = m.page;
  const n = m.board ? m.boards : p.count;
  const at = m.board ? m.board - 1 : p.at;
  const canStep = !!m.board || !!p.step;
  const colorsOf = (kk: 'pen' | 'hl' | 'shp' | 'txt') =>
    INK_COLORS.map((c, i) => (
      <button
        key={c}
        type="button"
        className="tw-sw"
        style={{ background: c }}
        aria-label={`Màu ${INK_NAMES[i]}`}
        aria-pressed={m.cols[kk] === c}
        onClick={() => {
          m.cols[kk] = c;
          m.emit();
        }}
      />
    ));
  const inkBar = (shape: boolean) => {
    const kk = ik as 'pen' | 'hl' | 'shp';
    return (
      <div className="tw-pop" data-testid="tool-pop">
        {shape &&
          (['rect', 'circle'] as const).map((x) => (
            <button
              key={x}
              type="button"
              className="tw-sz"
              title={x === 'rect' ? 'Hình chữ nhật' : 'Hình tròn'}
              aria-label={x === 'rect' ? 'Hình chữ nhật' : 'Hình tròn'}
              aria-pressed={m.shape === x}
              onClick={() => {
                m.shape = x;
                m.emit();
              }}
            >
              <TIcon name={x === 'rect' ? 'rect' : 'circ'} />
            </button>
          ))}
        {shape && <span className="tw-vr" />}
        {colorsOf(kk)}
        <span className="tw-vr" />
        {INK_WIDTHS.map((w, i) => (
          <button
            key={w}
            type="button"
            className="tw-sz"
            title={['Nét mỏng', 'Nét vừa', 'Nét đậm'][i]}
            aria-label={['Nét mỏng', 'Nét vừa', 'Nét đậm'][i]}
            aria-pressed={m.sizes[kk] === w}
            onClick={() => {
              m.sizes[kk] = w;
              m.emit();
            }}
          >
            <i style={{ width: [5, 10, 16][i], height: [5, 10, 16][i] }} />
          </button>
        ))}
        <button
          type="button"
          className="tw-btn tw-btn--ic tw-btn--s"
          title="Bỏ nét vừa vẽ (Ctrl+Z)"
          aria-label="Bỏ nét vừa vẽ"
          onClick={() => m.undo()}
        >
          <TIcon name="undo" />
        </button>
      </div>
    );
  };
  let pop = null;
  if (m.open && m.pop === 'ink' && (m.tool === 'pen' || m.tool === 'hl')) pop = inkBar(false);
  if (m.open && m.pop === 'shape' && m.tool === 'shape') pop = inkBar(true);
  if (m.open && m.pop === 'text' && m.tool === 'text')
    pop = (
      <div className="tw-pop" data-testid="tool-pop">
        {(['S', 'M', 'L'] as TextSize[]).map((z) => (
          <button
            key={z}
            type="button"
            className="tw-sz"
            title={`Cỡ chữ ${z}`}
            aria-label={`Cỡ chữ ${z}`}
            aria-pressed={m.tsize === z}
            onClick={() => {
              m.tsize = z;
              m.emit();
            }}
          >
            {z}
          </button>
        ))}
        <span className="tw-vr" />
        {colorsOf('txt')}
      </div>
    );
  if (m.open && m.pop === 'spot' && m.tool === 'spot')
    pop = (
      <div className="tw-pop" data-testid="tool-pop">
        {(['dim', 'solid'] as const).map((x) => (
          <button
            key={x}
            type="button"
            className="tw-btn tw-btn--s"
            aria-pressed={m.spotMode === x}
            onClick={() => {
              m.spotMode = x;
              m.emit();
            }}
          >
            {x === 'dim' ? 'Nền đen mờ' : 'Đen đặc'}
          </button>
        ))}
      </div>
    );
  if (m.pop === 'board')
    pop = (
      <div className="tw-pop" data-testid="tool-pop">
        <span className="tw-mu">Bảng trắng</span>
        <button
          type="button"
          className="tw-btn tw-btn--s"
          data-bm="full"
          onClick={() => {
            m.board = 1;
            m.work = null;
            m.pop = null;
            m.hh();
            m.emit();
          }}
        >
          <TIcon name="expand" />
          Toàn màn hình
        </button>
        <button
          type="button"
          className="tw-btn tw-btn--s"
          data-bm="mini"
          onClick={() => {
            m.setMini({ on: true });
            m.pop = null;
            m.commit();
          }}
        >
          <TIcon name="board" />
          Bảng nhỏ trong bài
        </button>
      </div>
    );
  if (m.open && m.pop === 'tim')
    pop = (
      <div className="tw-pop" data-testid="tool-pop">
        {[1, 3, 5, 10].map((x) => (
          <button
            key={x}
            type="button"
            className="tw-btn tw-btn--s"
            data-min={x}
            onClick={() => m.setTimer(x)}
          >
            {x} phút
          </button>
        ))}
      </div>
    );
  return (
    <>
      <div
        className={`tw-foot${m.open ? ' tw-foot--up' : ''}`}
        data-testid="teach-bar"
        role="toolbar"
        aria-label="Thanh công cụ dạy"
      >
        <div className="tw-foot__l">
          {canStep ? (
            <>
              <button
                type="button"
                className="tw-nb"
                disabled={at <= 0}
                onClick={() => m.nav(-1)}
                data-testid="bar-prev"
              >
                ‹ Trước
              </button>
              <span className="tw-cnt" data-testid="play-count">
                {at + 1} / {n}
              </span>
              <button
                type="button"
                className="tw-nb"
                disabled={at >= n - 1}
                onClick={() => m.nav(1)}
                data-testid="bar-next"
              >
                Sau ›
              </button>
              {m.board > 0 && (
                <button type="button" className="tw-nb" onClick={() => m.addBoard()}>
                  + Bảng
                </button>
              )}
            </>
          ) : null}
          <span className="tw-nm">{m.board ? 'Bảng trắng' : m.work ? m.work.title : p.name}</span>
        </div>
        <div className="tw-cap">
          <div className="tw-side">
            {[...LEFT.map(btn), <span key="s1" className="tw-sep" />, ...MID.map(btn)]}
          </div>
          <div className="tw-side">
            {[
              ...RIGHT.map(btn),
              <span key="s2" className="tw-sep" />,
              ...END.map(btn),
              <FullTool key="full" />,
              <span key="s3" className="tw-sep" />,
              <button
                key="help"
                type="button"
                className="tw-t"
                title="Bảng công cụ"
                aria-label="Xem cách vận hành"
                onClick={onHelp}
              >
                <TIcon name="help" />
              </button>,
            ]}
          </div>
        </div>
        <div className="tw-foot__r">
          <button type="button" className="tw-nb" onClick={onExit} data-testid="bar-exit">
            Thoát
          </button>
        </div>
      </div>
      {pop}
      <button
        type="button"
        className={`tw-ear${m.open ? ' tw-ear--up' : act ? ' tw-ear--act' : ''}`}
        aria-expanded={m.open}
        aria-label="Thanh công cụ dạy"
        title={`${m.open ? 'Hạ thanh xuống' : 'Kéo thanh lên'} (Tab)`}
        data-testid="teach-ear"
        onClick={() => m.toggleOpen()}
      >
        {m.open ? <TIcon name="down" /> : act ? <TIcon name={act[0]} /> : <TIcon name="up" />}
        {!m.open && act && ik && <i className="tw-cdot" style={{ background: m.cols[ik] }} />}
      </button>
      <button
        type="button"
        className="tw-ear2"
        style={{ right: m.drawer ? 'var(--tw-drawer)' : 0 }}
        aria-label="Quản lớp"
        title="Quản lớp (Q)"
        data-testid="teach-ear2"
        onClick={() => m.toggleDrawer()}
      >
        <TIcon name={m.drawer ? 'right' : 'left'} />
      </button>
    </>
  );
}
