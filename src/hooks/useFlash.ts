import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

// navigate(to, { state: { flash: '저장했습니다.' } })로 넘어온 1회성 메시지를 읽는다.
// 읽은 뒤 history의 state를 지워 새로고침/뒤로가기 때 다시 뜨지 않게 한다.
export function useFlash(): string | null {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = (location.state as { flash?: string } | null)?.flash ?? null;
  const [flash] = useState(incoming); // 마운트 시점 값만 보관

  useEffect(() => {
    if (incoming) navigate(location.pathname, { replace: true, state: null });
  }, [incoming, location.pathname, navigate]);

  return flash;
}
