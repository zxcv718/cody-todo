import { useCallback, useEffect, useState } from 'react';
import { fetchTodos, updateTodo } from '../lib/todoApi';
import { toMessage } from '../lib/toMessage';
import type { Status, Todo } from '../lib/types';

// 목록 조회 + 완료 토글. 페이지는 { todos, status, error }만 보고 그리면 된다.
export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null); // 토글 실패
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set()); // 토글 요청 중인 id
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false; // 언마운트 후 / 재요청 후 늦게 도착한 응답은 버린다
    fetchTodos()
      .then((data) => {
        if (ignore) return;
        setTodos(data);
        setStatus('success');
      })
      .catch((e: unknown) => {
        if (ignore) return;
        setError(toMessage(e));
        setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]); // 마운트 시 1회 + refetch()로 reloadKey가 바뀔 때마다

  // 로딩 전환은 effect 안이 아니라 원인이 된 이벤트(재시도 클릭)에서 한다
  const refetch = useCallback(() => {
    setStatus('loading');
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  // 의존성 []: todos를 직접 읽지 않고 인자 todo + 함수형 업데이트(prev)만 쓰므로
  // 함수 참조가 절대 바뀌지 않는다 → React.memo(TodoCard)가 실제로 리렌더를 건너뛴다.
  const toggleDone = useCallback(async (todo: Todo) => {
    setActionError(null);
    setPendingIds((prev) => new Set(prev).add(todo.id)); // 응답 전 재클릭 방지
    try {
      const updated = await updateTodo(todo.id, { is_done: !todo.is_done });
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (e) {
      setActionError(toMessage(e));
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(todo.id);
        return next;
      });
    }
  }, []);

  return { todos, status, error, refetch, toggleDone, actionError, pendingIds };
}
