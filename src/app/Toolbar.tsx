// Thanh công cụ (SPEC §8.3): ít nút, mỗi nhóm dùng nút tách (bấm phần chính = chèn mặc định, ▾ = danh sách).
import { useState, type DragEvent } from 'react';
import type { InsertKind } from '../core/courseOps';
import { kindRoom, LAYER_KIND_IDS, layerKind } from '../core/layerKinds';
import type { LayerKind } from '../core/types';
import { Menu, type MenuItem } from '../ui/fields';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import {
  addLayer,
  alignSelection,
  deleteTemplate,
  distributeSelection,
  insertBlockTemplate,
  insertObject,
  insertQuizObj,
  insertFreeQuiz,
  insertTemplate,
  reorderSelection,
  type QuizObjType,
} from './commands';
import { BlockPicker } from './BlockPicker';
import { CardLibrary } from './CardLibrary';
import { store, useEditor } from './ctx';
import { addLayerOfKind } from './interact';
import { INSERT_MIME } from './Stage';
import './toolbar.css';

interface SplitProps {
  icon: IconName;
  label: string;
  /** Giá trị kéo thả vào màn thao tác (INSERT_MIME). */
  dragValue?: string;
  onMain?: () => void;
  items?: MenuItem[];
  onPick?: (id: string) => void;
  disabled?: boolean;
  hint?: string;
}

function Split({ icon, label, dragValue, onMain, items, onPick, disabled, hint }: SplitProps) {
  const [open, setOpen] = useState(false);
  const drag = dragValue
    ? {
        draggable: true,
        onDragStart: (e: DragEvent) => {
          e.dataTransfer.setData(INSERT_MIME, dragValue);
          e.dataTransfer.effectAllowed = 'copy';
        },
      }
    : {};
  return (
    <div className="tb-split">
      <button
        type="button"
        className="ui-btn tb-main"
        disabled={disabled}
        title={hint ?? `Chèn ${label} (kéo vào khung để đặt đúng chỗ)`}
        onClick={onMain}
        {...drag}
      >
        <Icon name={icon} />
        {label}
      </button>
      {items && (
        <button
          type="button"
          className="ui-btn tb-more"
          aria-label={`Danh sách ${label}`}
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => setOpen(!open)}
        >
          <Icon name="chevronDown" />
        </button>
      )}
      {open && items && (
        <Menu items={items} onPick={(id) => onPick?.(id)} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}

export function Toolbar() {
  const count = useEditor((s) => s.sel.length);
  const locked = useEditor((s) => s.course?.status === 'done');
  const templates = useEditor((s) => s.course?.templates) ?? [];
  const mine = templates.filter((t) => t.kind === 'block');
  const ins = (k: InsertKind) => () => insertObject(k);
  const [library, setLibrary] = useState<'contentCard' | 'quizCard' | null>(null);
  const [blocks, setBlocks] = useState(false);
  useEditor((s) => s.slideId);
  useEditor((s) => s.course);
  const layers = store.slide.layers;
  return (
    <div className="toolbar" data-testid="toolbar" role="toolbar" aria-label="Thanh công cụ">
      <div className="tb-row">
        <div className="tb-group" aria-label="Thiết kế">
          {/* Block: bấm mở bảng thumbnail các dạng Block (kéo nút vào khung = chèn Block trống). */}
          <div className="tb-split">
            <button
              type="button"
              className="ui-btn tb-main"
              disabled={locked}
              title="Chọn dạng Block (kéo nút vào khung để chèn Block trống)"
              aria-haspopup="menu"
              aria-expanded={blocks}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(INSERT_MIME, 'block:empty');
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => setBlocks(!blocks)}
            >
              <Icon name="block" />
              Block
            </button>
            <button
              type="button"
              className="ui-btn tb-more"
              aria-label="Danh sách Block"
              aria-haspopup="menu"
              aria-expanded={blocks}
              disabled={locked}
              onClick={() => setBlocks(!blocks)}
            >
              <Icon name="chevronDown" />
            </button>
            {blocks && (
              <BlockPicker
                mine={mine}
                dragMime={INSERT_MIME}
                onPick={(id) => insertBlockTemplate(id)}
                onPickMine={insertTemplate}
                onDeleteMine={(id) => void deleteTemplate(id)}
                onClose={() => setBlocks(false)}
              />
            )}
          </div>
          <Split
            icon="image"
            label="Hình"
            dragValue="image"
            disabled={locked}
            onMain={ins('image')}
            items={[
              { id: 'image', label: 'Hình' },
              { id: 'circle', label: 'Tròn' },
              { id: 'line', label: 'Line' },
              { id: 'backdrop', label: 'Nền' },
            ]}
            onPick={(id) => insertObject(id as InsertKind)}
          />
          <Split icon="text" label="Text" dragValue="text" disabled={locked} onMain={ins('text')} />
          <Split
            icon="audio"
            label="Media"
            dragValue="audio"
            disabled={locked}
            onMain={ins('audio')}
            items={[
              { id: 'audio', label: 'Audio' },
              { id: 'video', label: 'Video' },
            ]}
            onPick={(id) => insertObject(id as InsertKind)}
          />
          <Split
            icon="button"
            label="Nút"
            dragValue="button"
            disabled={locked}
            onMain={ins('button')}
            items={[
              { id: 'button', label: 'Nút' },
              { id: 'icon', label: 'Icon' },
              { id: 'note', label: 'Note' },
            ]}
            onPick={(id) => insertObject(id as InsertKind)}
          />
          <Split
            icon="hotspot"
            label="Hotspot"
            dragValue="hotspot"
            disabled={locked}
            onMain={ins('hotspot')}
          />
        </div>
        <div className="tb-group" aria-label="Card">
          <Split
            icon="card"
            label="Content Card"
            dragValue="card:media-vertical"
            disabled={locked}
            hint="Mở thư viện Content Card (dạng, mẫu, Mẫu của tôi)"
            onMain={() => setLibrary('contentCard')}
          />
          <Split
            icon="quiz"
            label="Quiz Card"
            dragValue="quiz:choice-abcd"
            disabled={locked}
            hint="Mở thư viện Quiz Card (dạng, mẫu, Mẫu của tôi)"
            onMain={() => setLibrary('quizCard')}
          />
          <Split
            icon="quiz"
            label="Quiz"
            dragValue="pickOne"
            disabled={locked}
            hint="Chèn Quiz đối tượng: Chọn một"
            onMain={() => insertQuizObj('pickOne')}
            items={[
              { id: 'pickOne', label: 'Chọn một' },
              { id: 'pickMany', label: 'Chọn nhiều' },
              { id: 'dragDrop', label: 'Kéo thả' },
              { id: 'textEntry', label: 'Nhập chữ' },
              { id: 'hotspotQuiz', label: 'Vùng bấm' },
              { id: 'freequiz', label: 'FreeQuiz' },
            ]}
            onPick={(id) =>
              id === 'freequiz' ? insertFreeQuiz() : insertQuizObj(id as QuizObjType)
            }
          />
        </div>
        <div className="tb-group" aria-label="Layer">
          <Split
            icon="layers"
            label="Layer mới"
            onMain={addLayer}
            hint="Thêm layer thường"
            items={LAYER_KIND_IDS.filter((k) => layerKind(k).menu).map((k) => ({
              id: k,
              label: layerKind(k).label,
              // Kiểu đã đủ số tối đa trên slide (Bài học: mỗi slide một) thì mờ (SPEC §6.7).
              ...(kindRoom(layers, k) < 1
                ? { disabled: true, hint: `Slide này đã có layer ${layerKind(k).label}` }
                : {}),
            }))}
            onPick={(id) => addLayerOfKind(id as LayerKind)}
          />
        </div>
      </div>
      {/* Hàng 2: căn / chia đều. Thao tác theo thứ đang chọn nằm ở quick menu nổi (SPEC §8.4.1). */}
      <div className="tb-row tb-row--ctx">
        <div className="tb-group" aria-label="Dàn trang">
          {(
            [
              ['left', 'alignLeft', 'Căn trái'],
              ['hcenter', 'alignHCenter', 'Căn giữa ngang'],
              ['right', 'alignRight', 'Căn phải'],
              ['top', 'alignTop', 'Căn trên'],
              ['vcenter', 'alignVCenter', 'Căn giữa dọc'],
              ['bottom', 'alignBottom', 'Căn dưới'],
            ] as const
          ).map(([m, icon, label]) => (
            <IconButton
              key={m}
              icon={icon}
              label={label}
              disabled={count === 0}
              onClick={() => alignSelection(m)}
            />
          ))}
          <IconButton
            icon="distH"
            label="Chia đều ngang"
            disabled={count < 3}
            onClick={() => distributeSelection('h')}
          />
          <IconButton
            icon="distV"
            label="Chia đều dọc"
            disabled={count < 3}
            onClick={() => distributeSelection('v')}
          />
          <IconButton
            icon="up"
            label="Đưa lên một bậc"
            disabled={count === 0}
            onClick={() => reorderSelection('up')}
          />
          <IconButton
            icon="down"
            label="Đưa xuống một bậc"
            disabled={count === 0}
            onClick={() => reorderSelection('down')}
          />
        </div>
      </div>
      {library && <CardLibrary kind={library} onClose={() => setLibrary(null)} />}
    </div>
  );
}
