// Cài đặt › Theme của Admin (SPEC §7.6, §15): một theme cho cả hệ thống — theme, bộ màu hoặc màu tự chọn, cỡ
// chữ gốc (kèm gợi ý theo phòng học), chữ chiếu xa, nhập / xuất. Lưu thì hỏi một lần.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import { downloadText, safeFilename } from '../core/io';
import { PALETTES, paletteTokens, seedFromPrimary } from '../core/palette';
import { DEFAULT_TYPE, discasBase, ROOMS, TYPE_BASES, typeOf } from '../core/typeScale';
import type { Theme } from '../core/types';
import { BUILTIN_THEMES, DEFAULT_THEME, parseThemeJson, WARM_THEME } from '../lecture/theme';
import { colorOf, fontFamily } from '../lecture/theme';
import { confirmDialog, toast } from '../ui/overlay';
import { Card } from './OpsKit';

type Named = Theme & { palette?: string };

/** Đổi cỡ gốc / chữ chiếu xa trên một bản theme. */
function withType(t: Named, p: { base?: number; far?: boolean }): Named {
  const type = typeOf(t) ?? DEFAULT_TYPE;
  return { ...t, tokens: { ...t.tokens, type: { ...structuredClone(type), ...p } } };
}

export function ThemeSettings() {
  const [saved, setSaved] = useState<Named | null>(null);
  const [draft, setDraft] = useState<Named | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const load = useCallback(() => {
    void api<{ theme: Named | null }>('GET', '/theme').then((r) => {
      if (!r.ok) return setError(r.message);
      const t = r.data.theme ?? DEFAULT_THEME;
      setSaved(t);
      setDraft(t);
    });
  }, []);
  useEffect(load, [load]);

  if (error)
    return (
      <p className="acc-warn" role="alert">
        {error}
      </p>
    );
  if (!draft || !saved) return <p className="acc-muted">Đang tải…</p>;

  const type = typeOf(draft) ?? DEFAULT_TYPE;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const custom = !BUILTIN_THEMES.some((t) => t.id === draft.id);
  /** Giữ cỡ gốc, chữ chiếu xa đang chọn khi đổi theme. */
  const pick = (t: Theme) =>
    setDraft(withType(structuredClone(t), { base: type.base, far: type.far }));
  const palette = (name: string, colors: Record<string, string>) =>
    setDraft({
      ...draft,
      palette: name,
      tokens: { ...draft.tokens, color: { ...draft.tokens.color, ...colors } },
    });

  const room = async () => {
    const r = await confirmDialog({
      title: 'Gợi ý cỡ chữ gốc theo phòng học',
      body: `Theo AVIXA DISCAS: chiều cao chữ hoa ≥ khoảng cách người xa nhất ÷ 200. Phòng mẫu: ${ROOMS.map((x) => `${x.label} → cỡ gốc ${discasBase(x.diag, x.far).base}`).join('; ')}.`,
      fields: [
        { label: 'Đường chéo màn (inch)', value: '75' },
        { label: 'Hàng cuối cách màn (m)', value: '7' },
      ],
      confirmLabel: 'Tính',
    });
    if (!r.ok) return;
    const [diag, far] = (r.values ?? []).map((v) => Number(v.replace(',', '.')));
    if (!(diag > 0) || !(far > 0)) return toast('Cần nhập số dương cho cả hai ô.', 'warn');
    const { need, base } = discasBase(diag, far);
    const more =
      need > base
        ? ' Phòng này cần chữ lớn hơn mức 56: nên dùng màn lớn hơn hoặc ngồi gần hơn.'
        : '';
    const ok = await confirmDialog({
      title: `Gợi ý cỡ gốc ${base}`,
      body: `Màn ${diag}″, hàng cuối ${far} m: chữ thân cần khoảng ${need} px (ở khung 1080).${more}`,
      confirmLabel: `Dùng cỡ gốc ${base}`,
      cancelLabel: 'Để sau',
    });
    if (ok.ok) setDraft(withType(draft, { base }));
  };

  const importTheme = async (f: File) => {
    const res = parseThemeJson(await f.text());
    if (!res.ok) return toast(`Không nhập được theme: ${res.errors[0]}`, 'error');
    setDraft(res.theme);
    if (res.filled.length)
      toast(
        `Theme thiếu ${res.filled.length} khóa (${res.filled.slice(0, 3).join(', ')}${res.filled.length > 3 ? '…' : ''}): đã lấy từ theme mặc định.`,
        'warn',
      );
  };

  const save = async () => {
    const r = await confirmDialog({
      title: `Áp theme "${draft.name}" cho cả hệ thống?`,
      body: 'Mọi bài và tài nguyên tương tác, của mọi tài khoản, hiện theo theme này từ lần mở sau. Chỉnh riêng trong từng bài giữ nguyên; chữ của dữ liệu bài cũ giữ cỡ.',
      confirmLabel: 'Áp dụng',
    });
    if (!r.ok) return;
    setBusy(true);
    const res = await api<{ theme: Named }>('PUT', '/sys/settings/theme', { theme: draft });
    setBusy(false);
    if (!res.ok) return toast(res.message, 'error');
    setSaved(res.data.theme);
    setDraft(res.data.theme);
    toast('Đã lưu theme chung.');
  };

  return (
    <Card title="Theme chung của hệ thống" testId="sys-theme">
      <p className="acc-muted">
        Áp cho mọi nội dung app tự vẽ và mọi khung tương tác. Không áp cho Storyline, HTML, link.
      </p>
      <label className="ops-field">
        <span className="ops-field__label">Theme</span>
        <select
          className="ui-input"
          value={custom ? '' : draft.id}
          data-testid="theme-pick"
          onChange={(e) => {
            const t = BUILTIN_THEMES.find((x) => x.id === e.target.value);
            if (t) pick(t);
          }}
        >
          {custom && <option value="">{draft.name} (nhập từ tệp)</option>}
          {BUILTIN_THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="theme-set">
        <legend className="acc-h3">Bộ màu</legend>
        <div className="acc-row">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              className="ui-btn ui-btn--line"
              aria-pressed={draft.palette === p.name}
              data-testid={`theme-palette-${p.id}`}
              onClick={() => {
                const exact =
                  p.id === 'default' ? DEFAULT_THEME : p.id === 'warm' ? WARM_THEME : null;
                palette(p.name, exact ? { ...exact.tokens.color } : paletteTokens(p.seed));
              }}
            >
              <span className="theme-swatches" aria-hidden="true">
                {[p.seed.primary, p.seed.secondary, p.seed.accent].map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              {p.name}
            </button>
          ))}
          <label className="acc-row">
            Màu chủ đạo tự chọn
            <input
              type="color"
              value={draft.tokens.color.primary}
              data-testid="theme-color"
              onChange={(e) => {
                const hex = e.target.value.toUpperCase();
                palette(`Màu ${hex}`, paletteTokens(seedFromPrimary(hex)));
              }}
            />
          </label>
        </div>
      </fieldset>
      <fieldset className="theme-set">
        <legend className="acc-h3">Cỡ chữ gốc</legend>
        <div className="acc-row">
          {TYPE_BASES.map((b) => (
            <label key={b} className="acc-check">
              <input
                type="radio"
                name="type-base"
                checked={type.base === b}
                data-testid={`theme-base-${b}`}
                onChange={() => setDraft(withType(draft, { base: b }))}
              />
              {b}
              {b === 32 ? ' (mặc định)' : ''}
            </label>
          ))}
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void room()}>
            Gợi ý theo phòng học…
          </button>
        </div>
        <label className="acc-check">
          <input
            type="checkbox"
            checked={type.far === true}
            data-testid="theme-far"
            onChange={(e) => setDraft(withType(draft, { far: e.target.checked }))}
          />
          Chữ chiếu xa (đậm hơn)
        </label>
      </fieldset>
      <div
        className="theme-sample"
        data-testid="theme-sample"
        style={{
          background: colorOf(draft, 'paper'),
          color: colorOf(draft, 'ink'),
          fontFamily: fontFamily(draft.tokens.font.body),
        }}
      >
        <b style={{ fontFamily: fontFamily(draft.tokens.font.heading) }}>Xem thử: {draft.name}</b>
        <span style={{ background: colorOf(draft, 'card') }}>Thẻ nội dung</span>
        <span style={{ background: colorOf(draft, 'primary'), color: colorOf(draft, 'onPrimary') }}>
          Nút chính
        </span>
        <span style={{ background: colorOf(draft, 'accent'), color: colorOf(draft, 'onAccent') }}>
          Nhấn
        </span>
      </div>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          data-testid="theme-save"
          disabled={!dirty || busy}
          onClick={() => void save()}
        >
          {busy ? 'Đang lưu…' : 'Lưu'}
        </button>
        <button type="button" className="ui-btn ui-btn--line" onClick={() => file.current?.click()}>
          Nhập theme (JSON)…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="theme-export"
          onClick={() =>
            downloadText(`theme-${safeFilename(draft.name)}.json`, JSON.stringify(draft, null, 2))
          }
        >
          Xuất theme (JSON)
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="theme-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importTheme(f);
          }}
        />
      </div>
    </Card>
  );
}
