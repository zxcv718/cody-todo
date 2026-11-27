import type { ReactNode } from 'react';
import type { Status } from '../lib/types';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Loading } from './Loading';

interface Props {
  status: Status;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  empty?: ReactNode; // 빈 상태를 커스터마이즈하고 싶을 때
  children: ReactNode;
}

// 로딩 / 에러 / 빈 / 성공 4가지 분기를 모든 페이지가 이 컴포넌트 하나로 처리한다.
export function AsyncContent({ status, error, onRetry, isEmpty = false, empty, children }: Props) {
  if (status === 'loading') return <Loading />;
  if (status === 'error') return <ErrorState message={error ?? undefined} onRetry={onRetry} />;
  if (isEmpty) return <>{empty ?? <EmptyState />}</>;
  return <>{children}</>;
}
