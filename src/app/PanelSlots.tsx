// Mục "Nội dung mẫu" của Panel (mốc 10 đợt 2, Q3): sửa lại các ô thay của bản chèn mẫu sau khi đã chèn.
// Chỉ hiện ở đối tượng gốc của bản chèn có `slots`.
import { readSlot } from '../core/templateSlots';
import type { Layer, Obj } from '../core/types';
import { Section } from '../ui/fields';
import { attachSlotFile, editSlot } from './commands';
import { assetName, FileButton } from './panelKit';

export function TemplateContentSection({ o, layer }: { o: Obj; layer: Layer }) {
  const slots = o.slots ?? [];
  if (!slots.length) return null;
  return (
    <Section title="Nội dung mẫu">
      <div className="pn-slots" data-testid="template-content">
        {slots.map((s) => {
          const value = readSlot(layer.objects, s);
          if (s.kind === 'image' || s.kind === 'audio')
            return (
              <div key={s.id} className="pn-slot">
                <span className="pn-slot__label">{s.label}</span>
                <small className="pn-slot__file">{assetName(value)}</small>
                <FileButton
                  label={s.kind === 'image' ? 'Chọn ảnh…' : 'Chọn tệp âm…'}
                  accept={s.kind === 'image' ? 'image/*' : 'audio/*'}
                  onFile={(f) => attachSlotFile(s, f)}
                />
              </div>
            );
          return (
            <label key={s.id} className="pn-slot">
              <span className="pn-slot__label">{s.label}</span>
              <textarea
                key={value}
                className="ui-input pn-text"
                aria-label={s.label}
                defaultValue={value}
                placeholder={s.hint ?? (s.kind === 'answers' ? 'Mỗi dòng một mục' : undefined)}
                rows={s.kind === 'answers' || value.includes('\n') ? 3 : 1}
                onBlur={(e) => {
                  if (e.currentTarget.value !== value) editSlot(s, e.currentTarget.value);
                }}
                onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
              />
            </label>
          );
        })}
      </div>
    </Section>
  );
}
