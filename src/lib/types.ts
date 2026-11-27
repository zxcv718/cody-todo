export type Priority = 'low' | 'medium' | 'high';

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

export interface Todo {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null; // 'YYYY-MM-DD'
  is_done: boolean;
  created_at: string;
}

// 폼이 다루는 값 (서버가 채우는 id / created_at / user_id 제외)
export type TodoInput = Pick<Todo, 'title' | 'description' | 'priority' | 'due_date' | 'is_done'>;

export const EMPTY_TODO: TodoInput = {
  title: '',
  description: '',
  priority: 'medium',
  due_date: null,
  is_done: false,
};

// 비동기 요청의 상태. "빈 상태"는 success + 데이터 0건으로 파생한다.
export type Status = 'loading' | 'success' | 'error';
