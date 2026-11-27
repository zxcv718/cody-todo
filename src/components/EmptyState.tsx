import type { ReactNode } from 'react';

interface Props {
  message?: string;
  action?: ReactNode; // 예: "새 할 일 만들기" 링크
}

export function EmptyState({ message = '표시할 데이터가 없습니다.', action }: Props) {
  return (
    <div className="state-box">
      <p className="state-title">{message}</p>
      {action}
    </div>
  );
}
