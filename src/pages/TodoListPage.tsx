import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../components/Alert';
import { AsyncContent } from '../components/AsyncContent';
import { EmptyState } from '../components/EmptyState';
import { FilterTabs } from '../components/FilterTabs';
import { TodoList } from '../components/TodoList';
import { useFlash } from '../hooks/useFlash';
import { useTodos } from '../hooks/useTodos';

type Filter = 'all' | 'active' | 'done';

export function TodoListPage() {
  const { todos, status, error, refetch, toggleDone, actionError, pendingIds } = useTodos();
  const flash = useFlash();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  // 필터·검색어·목록 중 하나가 바뀔 때만 다시 계산 (보너스 2: useMemo)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return todos.filter((t) => {
      if (filter === 'active' && t.is_done) return false;
      if (filter === 'done' && !t.is_done) return false;
      return !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    });
  }, [todos, filter, search]);

  const doneCount = useMemo(() => todos.filter((t) => t.is_done).length, [todos]);

  const newTodoLink = (
    <Link to="/todos/new" className="btn btn-primary">
      새 할 일 만들기
    </Link>
  );

  return (
    <section>
      <div className="page-head">
        <h1>할 일 목록</h1>
        {newTodoLink}
      </div>

      {flash && <Alert type="success">{flash}</Alert>}
      {actionError && <Alert type="error">상태 변경에 실패했습니다. {actionError}</Alert>}

      <AsyncContent
        status={status}
        error={error}
        onRetry={refetch}
        isEmpty={todos.length === 0}
        empty={<EmptyState action={newTodoLink} />}
      >
        <div className="toolbar">
          <FilterTabs<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: '전체', count: todos.length },
              { value: 'active', label: '진행 중', count: todos.length - doneCount },
              { value: 'done', label: '완료', count: doneCount },
            ]}
          />
          <input
            type="search"
            className="search"
            placeholder="제목·설명 검색"
            aria-label="할 일 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState message="조건에 맞는 할 일이 없습니다." />
        ) : (
          <TodoList todos={filtered} onToggle={toggleDone} pendingIds={pendingIds} />
        )}
      </AsyncContent>
    </section>
  );
}
