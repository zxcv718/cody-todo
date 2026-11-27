import { memo } from 'react';
import { Link } from 'react-router';
import { todayString } from '../lib/date';
import type { Todo } from '../lib/types';
import { PriorityBadge } from './PriorityBadge';

interface Props {
  todo: Todo;
  onToggle?: (todo: Todo) => void; // 없으면 체크박스 숨김 (폼 미리보기)
  linkTo?: string; // 없으면 제목이 링크가 아님 (상세/미리보기)
  toggling?: boolean; // 완료 상태 저장 중이면 체크박스 잠금
}

function TodoCardBase({ todo, onToggle, linkTo, toggling = false }: Props) {
  const overdue = !todo.is_done && todo.due_date !== null && todo.due_date < todayString();

  return (
    <article className={`card todo-card${todo.is_done ? ' is-done' : ''}`}>
      {onToggle && (
        <input
          type="checkbox"
          className="todo-check"
          checked={todo.is_done}
          disabled={toggling}
          aria-busy={toggling}
          onChange={() => onToggle(todo)}
          aria-label={`${todo.title} 완료 표시`}
        />
      )}
      <div className="todo-card-body">
        <h3 className="todo-card-title">
          {linkTo ? <Link to={linkTo}>{todo.title}</Link> : todo.title}
        </h3>
        {todo.description && <p className="todo-card-desc">{todo.description}</p>}
        <div className="todo-card-meta">
          <PriorityBadge priority={todo.priority} />
          {todo.due_date && (
            <span className={overdue ? 'overdue' : ''}>
              마감 {todo.due_date}
              {overdue && ' · 기한 지남'}
            </span>
          )}
          {todo.is_done && <span className="done-label">완료</span>}
        </div>
      </div>
    </article>
  );
}

// 보너스 2: props(todo, onToggle, linkTo)가 이전과 같으면 리렌더를 건너뛴다.
// 체크박스 하나를 토글하면 바뀐 카드 1개만 다시 그려진다.
export const TodoCard = memo(TodoCardBase);
