import { useMemo } from 'react';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { useAuth } from '../context/authContext';
import { useTodos } from '../hooks/useTodos';

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const { todos, status, error, refetch } = useTodos(); // 목록 페이지와 같은 훅 재사용

  const stats = useMemo(() => {
    const done = todos.filter((t) => t.is_done).length;
    return { total: todos.length, done, active: todos.length - done };
  }, [todos]);

  return (
    <section>
      <div className="page-head">
        <h1>내 정보</h1>
      </div>

      <div className="card">
        <p>
          <strong>이메일</strong> {user?.email}
        </p>
        <p className="meta">가입일 {user ? new Date(user.created_at).toLocaleDateString('ko-KR') : '-'}</p>
      </div>

      <h2>내 할 일 통계</h2>
      <AsyncContent status={status} error={error} onRetry={refetch}>
        <dl className="stats">
          <div className="card">
            <dt>전체</dt>
            <dd>{stats.total}</dd>
          </div>
          <div className="card">
            <dt>진행 중</dt>
            <dd>{stats.active}</dd>
          </div>
          <div className="card">
            <dt>완료</dt>
            <dd>{stats.done}</dd>
          </div>
        </dl>
      </AsyncContent>

      <div className="actions">
        <Button variant="danger" onClick={signOut}>
          로그아웃
        </Button>
      </div>
    </section>
  );
}
