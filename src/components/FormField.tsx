import type { ReactNode } from 'react';

interface Props {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode; // 예: 글자 수 카운터
  required?: boolean;
  children: ReactNode; // input / textarea / select 무엇이든
}

// 라벨 + 입력 + 에러 메시지 묶음. 입력 요소 쪽에 aria-invalid / aria-describedby를 달아 연결한다.
export function FormField({ id, label, error, hint, required, children }: Props) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <div className="field-head">
        <label htmlFor={id}>
          {label}
          {required && <span className="required" aria-hidden="true"> *</span>}
        </label>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
