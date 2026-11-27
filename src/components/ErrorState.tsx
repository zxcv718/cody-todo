import { Button } from './Button';

interface Props {
  message?: string; // 구체적인 원인 (예: 네트워크 연결을 확인하세요.)
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="state-box state-error" role="alert">
      <p className="state-title">요청에 실패했습니다. 다시 시도하세요.</p>
      {message && <p className="state-detail">{message}</p>}
      {onRetry && (
        <Button variant="ghost" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
