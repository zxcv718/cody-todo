import type { TodoInput } from './types';

export const TITLE_MAX = 100; // DB check 제약과 동일하게 유지
export const DESC_MAX = 500;

export type TodoErrors = Partial<Record<keyof TodoInput, string>>;

interface Options {
  today: string; // 'YYYY-MM-DD' — 인자로 받아야 테스트에서 날짜를 고정할 수 있다
  isNew: boolean; // 수정 시엔 이미 지난 할 일도 편집 가능해야 하므로 마감일 규칙 제외
}

// 순수 함수: 같은 입력이면 항상 같은 결과. React와 무관하므로 단위 테스트가 쉽다.
export function validateTodo(values: TodoInput, { today, isNew }: Options): TodoErrors {
  const errors: TodoErrors = {};
  const title = values.title.trim();

  if (!title) errors.title = '제목을 입력하세요.';
  else if (title.length > TITLE_MAX) errors.title = `제목은 ${TITLE_MAX}자 이하로 입력하세요.`;

  if (values.description.trim().length > DESC_MAX) {
    errors.description = `설명은 ${DESC_MAX}자 이하로 입력하세요.`;
  }

  if (isNew && values.due_date && values.due_date < today) {
    errors.due_date = '마감일은 오늘 이후여야 합니다.';
  }

  return errors;
}
