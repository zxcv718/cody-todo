import { useCallback, useEffect, useState } from 'react';
import { fetchTodo } from '../lib/todoApi';
import { toMessage } from '../lib/toMessage';
import type { Status, Todo } from '../lib/types';

// 상세 조회. 상세 페이지와 수정 페이지가 함께 쓴다.
export function useTodo(id: string | undefined) {
  const [todo, setTodo] = useState<Todo | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // /todos/1 → /todos/2 처럼 id만 바뀌면 컴포넌트는 그대로 재사용된다.
  // 렌더 중에 바로 로딩으로 되돌려, 이전 할 일이 잠깐이라도 보이지 않게 한다.
  const [prevId, setPrevId] = useState(id);
  if (id !== prevId) {
    setPrevId(id);
    setTodo(null);
    setStatus('loading');
    setError(null);
  }

  useEffect(() => {
    let ignore = false;
    fetchTodo(id ?? '')
      .then((data) => {
        if (ignore) return;
        setTodo(data);
        setStatus('success');
      })
      .catch((e: unknown) => {
        if (ignore) return;
        setError(toMessage(e));
        setStatus('error');
      });
    return () => {
      ignore = true; // 1번 응답이 늦게 와도 2번 화면을 덮어쓰지 않는다
    };
  }, [id, reloadKey]); // URL의 id가 바뀌거나 refetch()가 호출되면 다시 요청

  const refetch = useCallback(() => {
    setStatus('loading');
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  return { todo, status, error, refetch };
}
