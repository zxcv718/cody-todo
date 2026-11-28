import { useNavigate } from 'react-router';
import { TodoForm } from '../components/TodoForm';
import { createTodo } from '../lib/todoApi';
import { EMPTY_TODO, type TodoInput } from '../lib/types';

export function TodoNewPage() {
  const navigate = useNavigate();

  // 실패하면 throw가 그대로 TodoForm까지 올라가 폼 상단에 표시된다
  async function handleSubmit(values: TodoInput) {
    const created = await createTodo(values);
    navigate(`/todos/${created.id}`, { replace: true, state: { flash: '할 일을 등록했습니다.' } });
  }

  return (
    <section>
      <div className="page-head">
        <h1>새 할 일</h1>
      </div>
      <TodoForm mode="create" initialValues={EMPTY_TODO} submitLabel="등록" onSubmit={handleSubmit} />
    </section>
  );
}
