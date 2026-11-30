// Khung "Get Info" bên phải bản đồ của icon Map khi dạy: tên nước, diện tích, dân số, GDP, đặc điểm nổi bật; số
// liệu và đặc điểm cuộn, dòng nguồn đứng ở đáy.
import { useEffect, useState } from 'react';
import { countryList } from '../../core/countries';
import { figuresOf } from '../../core/countryInfo';
import type { Theme } from '../../core/types';
import { LectureIcon } from '../icons';
import { loadFacts, type Facts } from '../map/countryFacts';
import { colorOf } from '../theme';

/** Cỡ so với cỡ chữ "label" của theme: khung thường và toàn màn hình. */
const SIZES = {
  small: { width: 13.4, name: 0.98, term: 0.72, figure: 0.98, note: 0.79, source: 0.62 },
  full: { width: 19.7, name: 1.28, term: 0.82, figure: 1.4, note: 0.98, source: 0.75 },
};

export function CountryPanel({
  theme,
  code,
  full,
  label,
  unit,
  zoom,
  onClose,
}: {
  theme: Theme;
  code: string;
  full: boolean;
  /** Cỡ chữ "label" đang vẽ. */
  label: number;
  /** Một đơn vị của khung. */
  unit: number;
  /** Cỡ chữ giáo viên chọn (1 = 100 %). */
  zoom: number;
  onClose: () => void;
}) {
  const [facts, setFacts] = useState<Facts | 'error' | null>(null);
  useEffect(() => {
    let dead = false;
    loadFacts()
      .then((f) => !dead && setFacts(f))
      .catch(() => !dead && setFacts('error'));
    return () => {
      dead = true;
    };
  }, []);
  const k = full ? SIZES.full : SIZES.small;
  const text = label * zoom;
  const name = countryList().find((c) => c.code === code)?.name ?? code;
  const data = facts && facts !== 'error' ? figuresOf(facts.file, code) : null;
  const notes = facts && facts !== 'error' ? (facts.notes[code] ?? []) : [];
  const line = `${Math.max(1, unit)}px solid ${colorOf(theme, 'line')}`;
  const muted = colorOf(theme, 'muted');
  const side = 20 * unit;
  return (
    <aside
      className="lt-country"
      data-testid="country-panel"
      data-code={code}
      aria-label={`Thông tin ${name}`}
      style={{
        width: k.width * label,
        border: line,
        borderRadius: 18 * unit,
        background: colorOf(theme, 'card'),
      }}
    >
      <header style={{ padding: `${14 * unit}px ${side}px ${10 * unit}px`, gap: 12 * unit }}>
        <h3 style={{ fontSize: text * k.name }}>{name}</h3>
        <button
          type="button"
          className="lt-btn lt-country__close"
          aria-label="Đóng thông tin"
          title="Đóng thông tin"
          data-testid="country-panel-close"
          onClick={onClose}
          style={{
            width: 44 * unit,
            height: 44 * unit,
            padding: 12 * unit,
            borderRadius: 999,
            border: line,
            background: colorOf(theme, 'card'),
            color: colorOf(theme, 'ink'),
          }}
        >
          <LectureIcon name="close" />
        </button>
      </header>
      <div className="lt-country__scroll" style={{ padding: `0 ${side}px ${10 * unit}px` }}>
        {facts === null && <p style={{ fontSize: text * k.note }}>Đang tải…</p>}
        {facts === 'error' && (
          <p role="status" style={{ fontSize: text * k.note }}>
            Không tải được thông tin. Kiểm tra mạng.
          </p>
        )}
        {data && (
          <>
            <dl>
              {data.rows.map((r) => (
                <div key={r.label} style={{ borderTop: line, padding: `${10 * unit}px 0` }}>
                  <dt style={{ fontSize: text * k.term, color: muted }}>{r.label}</dt>
                  <dd style={{ fontSize: text * k.figure }}>{r.value}</dd>
                </div>
              ))}
            </dl>
            <h4
              style={{
                fontSize: text * k.term,
                color: muted,
                borderTop: line,
                paddingTop: 12 * unit,
              }}
            >
              Đặc điểm nổi bật
            </h4>
            <ul style={{ fontSize: text * k.note, paddingLeft: '1.2em', marginTop: 6 * unit }}>
              {notes.map((n) => (
                <li key={n} style={{ marginBottom: 8 * unit }}>
                  {n}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {data && (
        <p
          className="lt-country__source"
          style={{
            fontSize: label * k.source,
            color: muted,
            borderTop: line,
            padding: `${12 * unit}px ${side}px`,
          }}
        >
          {data.source}
        </p>
      )}
    </aside>
  );
}
