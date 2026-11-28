import { Link, useNavigate, useParams } from 'react-router';
import { AsyncContent } from '../components/AsyncContent';
import { TodoForm } from '../components/TodoForm';
import { useTodo } from '../hooks/useTodo';
import { updateTodo } from '../lib/todoApi';
import type { TodoInput } from '../lib/types';

export function TodoEditPage() {
  const { id } = useParams();
  const { todo, status, error, refetch } = useTodo(id); // 상세 페이지와 같은 훅 재사용
  const navigate = useNavigate();

  async function handleSubmit(values: TodoInput) {
    if (!todo) return;
    await updateTodo(todo.id, values);
    navigate(`/todos/${todo.id}`, { replace: true, state: { flash: '변경 사항을 저장했습니다.' } });
  }

  return (
    <section>
      <div className="page-head">
        <h1>할 일 수정</h1>
        {todo && <Link to={`/todos/${todo.id}`}>← 상세로</Link>}
      </div>
      <AsyncContent status={status} error={error} onRetry={refetch}>
        {todo && (
          <TodoForm
            key={todo.id} // 다른 할 일로 바뀌면 폼 state를 새로 초기화
            mode="edit"
            initialValues={{
              title: todo.title,
              description: todo.description,
              priority: todo.priority,
              due_date: todo.due_date,
              is_done: todo.is_done,
            }}
            submitLabel="저장"
            onSubmit={handleSubmit}
          />
        )}
      </AsyncContent>
    </section>
  );
}
