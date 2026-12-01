// Vùng giữa của màn sửa Hình ảnh: đúng khung "Xem thử" (cùng header, menu, ảnh vừa ngang, icon đứng yên, thẻ nổi),
// khung kéo xuống hết trang, không có hàng chân. Chọn tại chỗ, kéo icon, nháy đúp để chỉnh khung ảnh (SPEC §11.8).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { pinNo, quizMissing } from '../core/imageSet';
import { setImageCrop, setPinCrop } from '../core/imageOps';
import type { Theme } from '../core/types';
import { FrameMenu } from '../lecture/frame/FrameMenu';
import { IMAGE_FRAME, IMAGE_INITIAL, imageCourse } from '../lecture/frame/imageFrame';
import { TOP } from '../lecture/frame/audioFrame';
import { PinPopup } from '../lecture/frame/PinPopup';
import type { FrameCommand } from '../lecture/frame/types';
import { pinColors } from '../lecture/ImageStage';
import { SetStage } from '../lecture/SetStage';
import { colorOf, fontFamily, unit } from '../lecture/theme';
import { pinFileUrl } from './localFiles';
import { QuickBar, type QuickAction } from './QuickBar';
import type { SetWork } from './useSetWork';
import '../lecture/pinStage.css';

/** Cỡ icon theo khung 1080 (như khi dạy). */
const PIN = 78;

/** Cỡ khung vừa chỗ trống: rộng bằng sân khấu 1920, cao thêm cho tới đáy vùng. */
function useTall(w: number, h: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0, height: h });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const scale = Math.min(el.clientWidth / w, el.clientHeight / h);
      setSize({ scale, height: scale > 0 ? Math.max(h, el.clientHeight / scale) : h });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return { ref, ...size };
}

export function SetEditStage({
  work,
  theme,
  title,
  mapUrl,
  quick,
  onName,
  card,
}: {
  work: SetWork;
  theme: Theme;
  title: string;
  mapUrl: string | null;
  /** Lệnh của quick menu cho icon đang chọn. */
  quick: QuickAction[];
  onName: () => void;
  /** Thẻ riêng của màn sửa (câu hỏi, chọn vị trí); có thì thay thẻ như khi dạy. */
  card?: ReactNode;
}) {
  const { draft, sel, picture, id } = work;
  const course = useMemo(
    () =>
      imageCourse(
        {
          id,
          title,
          imageUrl: draft.images[0]?.file ? pinFileUrl(id, draft.images[0].file) : '',
          fileUrl: (f) => pinFileUrl(id, f),
          mapUrl,
          data: draft,
        },
        theme,
      ),
    [id, title, draft, mapUrl, theme],
  );
  const { w, h } = course.frame;
  const u = unit(course.frame);
  const { ref, scale, height } = useTall(w, h);
  const layer = course.scenes[0].slides[0].layers[0];
  const popup =
    sel.card && sel.pin && !card
      ? (IMAGE_FRAME.pinPopup!(layer, { ...IMAGE_INITIAL, open: sel.pin }) ?? null)
      : null;
  const commands: FrameCommand[] = [
    ...(draft.images.length > 1
      ? draft.images.map((_, i) => ({
          id: `img:${i}`,
          label: String(i + 1),
          title: `Ảnh ${i + 1}`,
          group: 'image',
          active: sel.image === i,
        }))
      : []),
    // Màn sửa luôn hiện tên icon.
    {
      id: 'names',
      label: 'Label',
      title: 'Hiện tên icon',
      group: 'show',
      active: true,
      disabled: true,
    },
    {
      id: 'reveal',
      label: 'Hiện đáp án',
      title: 'Hiện đáp án: dùng ở "Xem thử"',
      icon: 'bulb',
      group: 'task',
      disabled: true,
    },
    {
      id: 'retry',
      label: 'Làm lại',
      title: 'Làm lại: dùng ở "Xem thử"',
      icon: 'replay',
      group: 'task',
      disabled: true,
    },
    {
      id: 'fit',
      label: 'Đặt lại thu phóng',
      icon: 'fit',
      group: 'task',
      disabled: !picture.crop || work.locked,
    },
  ];
  const run = (cmd: string) => {
    if (cmd.startsWith('img:')) work.goImage(Number(cmd.slice(4)));
    else if (cmd === 'fit') work.apply((d) => setImageCrop(d, sel.image, null));
  };
  const pins = picture.pins.map((p) => ({
    id: p.id,
    kind: p.kind,
    no: pinNo(draft, p.id),
    x: p.x,
    y: p.y,
    name: p.name,
    bad: p.kind === 'quiz' && !!quizMissing(draft, p.id),
  }));
  const pinned = sel.pin;
  return (
    <div className="setedit" ref={ref}>
      <div className="lt-editstage" data-testid="edit-stage">
        <div className="lt-editfit" style={{ width: w * scale, height: height * scale }}>
          <div
            className="lt-frame"
            data-play="1"
            data-lecture="play"
            data-testid="edit-frame"
            style={{
              width: w,
              height,
              transform: `scale(${scale})`,
              background: colorOf(theme, 'paper'),
              color: colorOf(theme, 'ink'),
              fontFamily: fontFamily(theme.tokens.font.body),
            }}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('.lt-framehead__title')) onName();
            }}
          >
            <div
              className="setedit__box"
              style={{
                left: 40 * u,
                top: TOP * u,
                width: w - 80 * u,
                height: height - (TOP + 40) * u,
              }}
            >
              {picture.file ? (
                <SetStage
                  key={`${sel.image}:${picture.file.hash}`}
                  edit
                  src={pinFileUrl(id, picture.file)}
                  saved={picture.crop}
                  pins={pins}
                  colors={pinColors(theme)}
                  showNames
                  pinSize={PIN * u}
                  selected={pinned}
                  adding={!!sel.adding && !work.locked}
                  cropping={sel.crop && !work.locked}
                  inert={!!popup || !!card}
                  onOpen={(pid) => work.choose(pid)}
                  onPlace={work.place}
                  onBlank={() => work.select({ pin: null, field: null, card: false, quick: false })}
                  onMove={work.locked ? undefined : work.move}
                  onCrop={(f) => work.apply((d) => setImageCrop(d, sel.image, f))}
                  onCropping={(crop) =>
                    work.select({ crop, pin: null, card: false, adding: null, quick: false })
                  }
                />
              ) : (
                <button
                  type="button"
                  className="lt-btn setedit__empty"
                  data-testid="image-empty"
                  disabled={!work.idle}
                  style={{ fontSize: 40 * u }}
                  onClick={() =>
                    document.querySelector<HTMLInputElement>('[data-testid="image-file"]')?.click()
                  }
                >
                  Tải ảnh lên
                </button>
              )}
              {(sel.adding || sel.crop) && (
                <p className="setedit__hint" role="status" style={{ fontSize: 28 * u }}>
                  {sel.crop
                    ? 'Kéo để dời tâm, lăn chuột để phóng. Esc hoặc nháy đúp để xong.'
                    : `Bấm lên ảnh để đặt icon. Esc để thôi.`}
                </p>
              )}
            </div>
            <FrameMenu
              course={course}
              commands={commands}
              onRun={run}
              empty={false}
              pages={{ at: 0, count: 1 }}
              onStep={() => undefined}
              picture={null}
              onPicture={() => undefined}
            />
            {popup && (
              <PinPopup
                key={popup.id}
                course={course}
                popup={popup}
                zoom={1}
                onRun={(cmd) => cmd === 'close' && work.closeCard()}
                edit={{
                  field: sel.field,
                  onPick: work.pickField,
                  onClearTitle: () => work.patchInfo(popup.id, { title: '' }),
                  onClearContent: () => void work.clearContent(popup.id),
                  cropping: sel.pinCrop,
                  onCropping: (pinCrop) => work.select({ pinCrop }),
                  onCrop: (f) => work.apply((d) => setPinCrop(d, popup.id, f)),
                }}
              />
            )}
            {card}
          </div>
        </div>
      </div>
      {!!quick.length && sel.quick && !sel.card && !sel.adding && !sel.mapPick && !work.locked && (
        <QuickBar area={ref} items={quick} below={false} scale={() => scale} />
      )}
    </div>
  );
}
