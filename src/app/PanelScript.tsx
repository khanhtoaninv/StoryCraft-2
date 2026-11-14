// Mục "Script" của tệp âm trên Panel (SPEC §12.4): khóa OpenAI, Tạo script, xem các dòng, xóa.
import { maskKey } from '../core/stt';
import { IconButton } from '../ui/IconButton';
import { store, useEditor } from './ctx';
import {
  cancelScript,
  clearScript,
  fmtTime,
  generateScript,
  setupSttKey,
  useScriptRunning,
  useSttConfig,
} from './scriptOps';

/** `src` là tham chiếu "asset:<id>" của tệp âm; link hoặc giọng máy thì không có script. */
export function ScriptSection({ src, title = 'Script' }: { src: unknown; title?: string }) {
  useEditor((s) => s.course);
  const assetId = typeof src === 'string' && src.startsWith('asset:') ? src.slice(6) : '';
  const running = useScriptRunning(assetId);
  const cfg = useSttConfig();
  const asset = assetId ? store.course.library[assetId] : undefined;
  if (!asset || asset.type !== 'audio') return null;
  const lines = asset.script?.lines ?? [];
  return (
    <div className="pn-script" data-testid="script-section" data-asset={assetId}>
      <h4 className="pn-subhead">{title}</h4>
      <p className="pn-note" data-testid="stt-key">
        {cfg ? `Khóa OpenAI: ${maskKey(cfg.key)}` : 'Chưa có khóa OpenAI.'}{' '}
        <button type="button" className="pn-link" onClick={() => void setupSttKey()}>
          {cfg ? 'Đổi khóa…' : 'Nhập khóa…'}
        </button>
      </p>
      {running ? (
        <div className="pn-script__busy" role="status" data-testid="script-busy">
          <span>Đang tạo script…</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => cancelScript(assetId)}
          >
            Hủy
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="script-generate"
          onClick={() => void generateScript(assetId)}
        >
          {lines.length ? 'Tạo lại script' : 'Tạo script'}
        </button>
      )}
      {lines.length > 0 && (
        <>
          <ol className="pn-script__lines" data-testid="script-lines">
            {lines.map((l, i) => (
              <li key={i}>
                <span className="pn-script__time">
                  {fmtTime(l.t0)}–{fmtTime(l.t1)}
                </span>
                <span dangerouslySetInnerHTML={{ __html: l.html }} />
              </li>
            ))}
          </ol>
          <div className="pn-script__actions">
            <IconButton icon="close" label="Xóa script" onClick={() => void clearScript(assetId)} />
          </div>
        </>
      )}
    </div>
  );
}
