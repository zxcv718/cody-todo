import type { ReactNode } from 'react';

interface Props {
  type: 'success' | 'error';
  children: ReactNode;
}

export function Alert({ type, children }: Props) {
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span aria-hidden="true">{type === 'error' ? '⚠' : '✓'}</span>
      <span>{children}</span>
    </div>
  );
}
