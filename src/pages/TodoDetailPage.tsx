import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Alert } from '../components/Alert';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { TodoCard } from '../components/TodoCard';
import { useFlash } from '../hooks/useFlash';
import { useTodo } from '../hooks/useTodo';
import { deleteTodo } from '../lib/todoApi';
import { toMessage } from '../lib/toMessage';

export function TodoDetailPage() {
  const { id } = useParams(); // /todos/:id 의 :id
  const { todo, status, error, refetch } = useTodo(id);
  const flash = useFlash();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    if (!todo || !window.confirm(`"${todo.title}"을(를) 삭제할까요?`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteTodo(todo.id);
      // replace: 삭제된 상세 페이지를 기록에서 지워 뒤로가기로 돌아가지 않게 한다
      navigate('/todos', { replace: true, state: { flash: '할 일을 삭제했습니다.' } });
    } catch (e) {
      setDeleteError(toMessage(e));
      setDeleting(false);
    }
  }

  return (
    <section>
      <div className="page-head">
        <h1>할 일 상세</h1>
        <Link to="/todos">← 목록으로</Link>
      </div>

      {flash && <Alert type="success">{flash}</Alert>}
      {deleteError && <Alert type="error">삭제에 실패했습니다. {deleteError}</Alert>}

      <AsyncContent status={status} error={error} onRetry={refetch}>
        {todo && (
          <>
            <TodoCard todo={todo} />
            <p className="meta">등록일 {new Date(todo.created_at).toLocaleString('ko-KR')}</p>
            <div className="actions">
              <Link to={`/todos/${todo.id}/edit`} className="btn btn-primary">
                수정
              </Link>
              <Button variant="danger" loading={deleting} loadingText="삭제 중…" onClick={handleDelete}>
                삭제
              </Button>
            </div>
          </>
        )}
      </AsyncContent>
    </section>
  );
}
