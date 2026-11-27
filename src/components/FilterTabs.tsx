interface Option<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface Props<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function FilterTabs<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <div className="tabs" role="group" aria-label="필터">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`tab${opt.value === value ? ' is-active' : ''}`}
          aria-pressed={opt.value === value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
          {opt.count !== undefined && <span className="tab-count">{opt.count}</span>}
        </button>
      ))}
    </div>
  );
}
