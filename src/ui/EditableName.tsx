import { useEffect, useRef, useState } from 'react';

// Kênh yêu cầu đổi tên (F2): thành phần nào đang hiển thị id đó thì vào chế độ sửa.
const listeners = new Set<(id: string) => void>();
export function requestRename(id: string) {
  listeners.forEach((f) => f(id));
}

/** Tên đổi được tại chỗ: nhấp đúp (hoặc F2) để sửa, Enter lưu, Esc hủy (SPEC §8.2). */
export function EditableName({
  id,
  value,
  onCommit,
  className = '',
}: {
  id: string;
  value: string;
  onCommit: (v: string) => void;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  useEffect(() => {
    const f = (x: string) => x === id && setEditing(true);
    listeners.add(f);
    return () => void listeners.delete(f);
  }, [id]);
  useEffect(() => {
    if (editing) ref.current?.select();
  }, [editing]);
  if (!editing) {
    return (
      <span
        className={`ui-name ${className}`}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setEditing(true);
        }}
        title={value}
      >
        {value}
      </span>
    );
  }
  return (
    <input
      ref={ref}
      className="ui-input ui-name__input"
      aria-label="Tên"
      defaultValue={value}
      draggable={false}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          cancelled.current = true;
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        const v = e.currentTarget.value.trim();
        if (!cancelled.current && v && v !== value) onCommit(v);
        cancelled.current = false;
        setEditing(false);
      }}
    />
  );
}
