// Cài đặt › Bản đồ của Admin (SPEC §11.7 "Ảnh: icon Map", §15): địa chỉ kiểu bản đồ của nguồn vector. Để trống là
// nguồn mặc định (OpenFreeMap). Đổi nguồn không sửa icon nào đã lưu.
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../core/apiClient';
import { hasBuildings, MAP_STYLE_URL, restyle } from '../core/mapKit';
import { toast } from '../ui/overlay';
import { Card } from './OpsKit';

export function MapSettings() {
  const [url, setUrl] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  useEffect(() => {
    void api<{ url: string | null }>('GET', '/map').then((r) => {
      if (!r.ok) return setError(r.message);
      setSaved(r.data.url ?? '');
      setUrl(r.data.url ?? '');
    });
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy('save');
    const r = await api<{ url: string | null }>('PUT', '/sys/settings/map', { url: url.trim() });
    setBusy(null);
    if (!r.ok) return toast(r.message, 'error');
    setSaved(r.data.url ?? '');
    setUrl(r.data.url ?? '');
    toast(r.data.url ? 'Đã lưu nguồn bản đồ.' : 'Đã về nguồn mặc định.');
  };
  /** Đọc thử từ máy này: tải được và đúng dạng kiểu bản đồ. */
  const test = async () => {
    setBusy('test');
    try {
      const r = await fetch(url.trim() || MAP_STYLE_URL);
      if (!r.ok) throw new Error(`Nguồn báo lỗi ${r.status}.`);
      const style: unknown = await r.json();
      restyle(style);
      if (hasBuildings(style)) toast('Đọc được nguồn bản đồ.');
      else
        toast(
          'Đọc được nguồn bản đồ, nhưng nguồn không có dữ liệu nhà: Map tour chỉ nghiêng bản đồ.',
          'warn',
        );
    } catch (e) {
      toast(`Không đọc được nguồn bản đồ: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card title="Bản đồ" testId="map-settings">
      <p className="acc-muted">
        Icon Map của ảnh tương tác và Map tour dùng bản đồ vector từ dữ liệu OpenStreetMap. Để trống
        ô dưới là dùng nguồn mặc định OpenFreeMap. App luôn ghi nguồn, đặt chữ tiếng Việt và tên hai
        quần đảo Hoàng Sa, Trường Sa.
      </p>
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      <form className="acc-form" onSubmit={(e) => void save(e)}>
        <label className="ops-field">
          <span className="ops-field__label">Địa chỉ kiểu bản đồ (style URL)</span>
          <input
            className="ui-input"
            type="url"
            maxLength={500}
            placeholder={MAP_STYLE_URL}
            value={url}
            disabled={saved === null}
            data-testid="map-url"
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <p className="acc-row">
          <button
            type="submit"
            className="ui-btn ui-btn--primary"
            disabled={busy !== null || saved === null || url.trim() === saved}
            data-testid="map-save"
          >
            {busy === 'save' ? 'Đang lưu…' : 'Lưu'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={busy !== null}
            data-testid="map-test"
            onClick={() => void test()}
          >
            {busy === 'test' ? 'Đang thử…' : 'Thử nguồn'}
          </button>
        </p>
      </form>
    </Card>
  );
}
