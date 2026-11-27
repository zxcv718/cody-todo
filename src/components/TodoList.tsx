import type { Todo } from '../lib/types';
import { TodoCard } from './TodoCard';

interface Props {
  todos: Todo[];
  onToggle: (todo: Todo) => void;
  pendingIds?: ReadonlySet<number>;
}

export function TodoList({ todos, onToggle, pendingIds }: Props) {
  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <li key={todo.id}>
          <TodoCard
            todo={todo}
            onToggle={onToggle}
            linkTo={`/todos/${todo.id}`}
            toggling={pendingIds?.has(todo.id) ?? false}
          />
        </li>
      ))}
    </ul>
  );
}
