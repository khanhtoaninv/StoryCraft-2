// Màn sửa nội dung của mục Hình ảnh (SPEC §11.7, §11.8): khung "Xem thử" ở giữa để chọn, kéo icon, chỉnh khung
// ảnh; panel ở phải. Mọi thay đổi nằm trong bản đang sửa.
import { useEffect, useRef, useState } from 'react';
import { findPin } from '../core/imageOps';
import type { ImageSet } from '../core/imageSet';
import type { ImageDraftView } from '../core/serverLib';
import type { Theme } from '../core/types';
import { DEFAULT_THEME } from '../lecture/theme';
import type { DraftEditorProps } from './DraftEdit';
import { mapStyleUrl } from './imageSources';
import type { QuickAction } from './QuickBar';
import { SetEditStage } from './SetEditStage';
import { SetKinds } from './SetKinds';
import { MapCard } from './SetMap';
import { SetPanel } from './SetPanel';
import { SetQuizCard } from './SetQuizCard';
import { systemTheme } from './systemTheme';
import { useMapPick } from './useMapPick';
import { useSetWork } from './useSetWork';
import './imageEdit.css';
import './audioEdit.css';
import './setEdit.css';

type Props = DraftEditorProps<ImageDraftView, ImageSet>;

export function SetEditor(props: Props) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [mapUrl, setMapUrl] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    void systemTheme().then((t) => !off && setTheme(t ?? DEFAULT_THEME));
    void mapStyleUrl().then((u) => !off && setMapUrl(u));
    return () => {
      off = true;
    };
  }, []);
  if (!theme) return <p className="acc-muted rview__wait">Đang mở ảnh…</p>;
  return <Body {...props} theme={theme} mapUrl={mapUrl} />;
}

const FRAME = { w: 1920, h: 1080 };

function Body({
  lib,
  id,
  view,
  title,
  draft,
  setDraft,
  locked,
  listening,
  previewing,
  onPreviewStart,
  onName,
  theme,
  mapUrl,
}: Props & { theme: Theme; mapUrl: string | null }) {
  const work = useSetWork({
    lib,
    id,
    ready: !!view.services?.ready,
    draft,
    setDraft,
    locked,
  });
  const { sel, pin } = work;
  const target = sel.mapPick;
  const pick = useMapPick(
    `${sel.image}:${target ?? ''}`,
    target && target !== 'new' ? findPin(draft, target)?.map : undefined,
  );
  /** Icon nhận tệp chọn từ quick menu. */
  const [aim, setAim] = useState('');

  // "Xem thử" mở sẵn đúng ảnh và thẻ đang xem.
  const start = JSON.stringify({
    at: sel.image,
    ...(sel.card && sel.pin ? { open: sel.pin } : {}),
  });
  useEffect(() => {
    if (!previewing) onPreviewStart(JSON.parse(start) as object);
  }, [start, previewing, onPreviewStart]);

  const quick: QuickAction[] = [];
  if (pin) {
    // Mở hộp chọn tệp ngay trong lúc bấm.
    const upload = (kind: 'media' | 'sound') => {
      setAim(pin.id);
      document.querySelector<HTMLInputElement>(`[data-testid="image-quick-${kind}"]`)?.click();
    };
    if (pin.kind === 'info')
      quick.push({
        id: 'media',
        label: 'Đổi ảnh / video',
        icon: 'upload',
        disabled: !work.idle,
        run: () => upload('media'),
      });
    if (pin.kind === 'audio')
      quick.push({
        id: 'sound',
        label: 'Tải Audio',
        icon: 'upload',
        disabled: !work.idle,
        run: () => upload('sound'),
      });
    if (pin.kind === 'map')
      quick.push({
        id: 'place',
        label: 'Chọn vị trí, tầm nhìn',
        icon: 'mapPin',
        run: () => work.pickMap(pin.id),
      });
    quick.push({
      id: 'delete',
      label: 'Xóa icon',
      icon: 'trash',
      danger: true,
      run: () => void work.removePin(pin.id),
    });
  }

  // Esc lùi từng lớp (hộp thoại, ô đang gõ do nơi khác lo), hết lớp mới "Thoát"; Delete xóa icon đang chọn.
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keys.current = (e) => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.matches('input, textarea, select') || el?.isContentEditable) return;
      if (e.key === 'Delete' && sel.pin && !work.locked) {
        e.preventDefault();
        void work.removePin(sel.pin);
        return;
      }
      if (e.key !== 'Escape') return;
      const back = sel.pinCrop
        ? { pinCrop: false }
        : sel.crop
          ? { crop: false }
          : sel.mapPick
            ? { mapPick: null }
            : sel.card
              ? { card: false, field: null }
              : sel.adding
                ? { adding: null }
                : sel.pin && sel.quick
                  ? { quick: false }
                  : null;
      if (!back) return;
      e.preventDefault();
      work.select(back);
    };
  });
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => keys.current(e);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [listening]);

  const card = target ? (
    work.picture.file && (
      <MapCard
        pick={pick}
        theme={theme}
        frame={FRAME}
        styleUrl={mapUrl}
        onClose={() => work.pickMap(null)}
      />
    )
  ) : sel.card && pin?.kind === 'quiz' ? (
    <SetQuizCard work={work} pin={pin} theme={theme} frame={FRAME} />
  ) : null;

  return (
    <div className="rview" data-testid="image-editor">
      <div className="rview__stage">
        <SetEditStage
          work={work}
          theme={theme}
          title={title}
          mapUrl={mapUrl}
          quick={quick}
          onName={onName}
          card={card || undefined}
        />
      </div>
      <SetPanel
        work={work}
        kinds={<SetKinds work={work} theme={theme} mapUrl={mapUrl} pick={pick} />}
      />
      <input
        type="file"
        hidden
        accept=".png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.mov"
        data-testid="image-quick-media"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const video = f.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(f.name);
          work.uploadMedia(aim, f, video ? 'video' : 'image');
        }}
      />
      <input
        type="file"
        hidden
        accept="audio/*,.mp3,.m4a,.wav,.ogg"
        data-testid="image-quick-sound"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) work.loadSound(aim, f);
        }}
      />
    </div>
  );
}
