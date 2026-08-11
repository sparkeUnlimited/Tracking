import { useEffect, type ReactNode } from 'react';

export function Sheet({
  title,
  emoji,
  onClose,
  children,
}: {
  title: string;
  emoji: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={title}>
        <button className="sheet-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h2>
          {emoji} {title}
        </h2>
        {children}
      </div>
    </>
  );
}

export function ScaleRow<T extends { level: number; emoji?: string; label: string }>({
  options,
  value,
  onChange,
}: {
  options: T[];
  value: number | null;
  onChange: (level: number) => void;
}) {
  return (
    <div className="scale-row">
      {options.map((o) => (
        <button
          key={o.level}
          className={`scale-btn ${value === o.level ? 'selected' : ''}`}
          onClick={() => onChange(o.level)}
        >
          {o.emoji && <span className="emoji">{o.emoji}</span>}
          <span className="lbl">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ChipRow<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div className="chip-row">
      {options.map((o) => (
        <button
          key={o.value}
          className={`chip ${value === o.value ? 'selected' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-label">{label}</div>
      {children}
    </div>
  );
}
