import { useState, type FormEvent } from 'react';
import { todayString } from '../lib/date';
import { toMessage } from '../lib/toMessage';
import { PRIORITY_LABEL, type Priority, type TodoInput } from '../lib/types';
import { DESC_MAX, TITLE_MAX, validateTodo, type TodoErrors } from '../lib/validateTodo';
import { Alert } from './Alert';
import { Button } from './Button';
import { FormField } from './FormField';
import { TodoCard } from './TodoCard';

interface Props {
  mode: 'create' | 'edit';
  initialValues: TodoInput;
  submitLabel: string;
  // 페이지가 넘겨주는 실제 저장 로직. 실패하면 throw → 폼이 잡아서 상단에 표시.
  onSubmit: (values: TodoInput) => Promise<void>;
}

const PRIORITIES = Object.keys(PRIORITY_LABEL) as Priority[];

// 등록/수정 겸용 폼. 입력값·에러·제출 중 상태는 폼 내부(로컬 state)에만 둔다.
export function TodoForm({ mode, initialValues, submitLabel, onSubmit }: Props) {
  const [values, setValues] = useState<TodoInput>(initialValues);
  const [errors, setErrors] = useState<TodoErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // 입력 → values 변경 → 미리보기/글자 수가 즉시 다시 그려진다 (controlled input)
  function update<K extends keyof TodoInput>(key: K, value: TodoInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined })); // 고치기 시작하면 해당 에러 숨김
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = { ...values, title: values.title.trim(), description: values.description.trim() };
    const found = validateTodo(cleaned, { today: todayString(), isNew: mode === 'create' });
    if (Object.keys(found).length > 0) {
      setErrors(found); // 요청을 보내지 않고 필드 아래에 에러 표시
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(cleaned); // 성공하면 페이지가 navigate로 이동시킨다
    } catch (err) {
      setSubmitError(toMessage(err)); // 실패: 입력값은 그대로 두고 상단에 알림
    } finally {
      setSubmitting(false);
    }
  }

  const preview = { ...values, id: 0, created_at: '', title: values.title.trim() || '(제목 없음)' };

  return (
    <div className="form-layout">
      <form className="card form" onSubmit={handleSubmit} noValidate>
        {submitError && <Alert type="error">저장에 실패했습니다. {submitError}</Alert>}

        <FormField id="title" label="제목" required error={errors.title} hint={`${values.title.trim().length}/${TITLE_MAX}`}>
          <input
            id="title"
            value={values.title}
            onChange={(e) => update('title', e.target.value)}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? 'title-error' : undefined}
            placeholder="예: 장보기"
            autoFocus
          />
        </FormField>

        <FormField
          id="description"
          label="설명"
          error={errors.description}
          hint={`${values.description.trim().length}/${DESC_MAX}`}
        >
          <textarea
            id="description"
            rows={5}
            value={values.description}
            onChange={(e) => update('description', e.target.value)}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? 'description-error' : undefined}
          />
        </FormField>

        <div className="field-row">
          <FormField id="priority" label="우선순위">
            <select
              id="priority"
              value={values.priority}
              onChange={(e) => update('priority', e.target.value as Priority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="due_date" label="마감일" error={errors.due_date}>
            <input
              id="due_date"
              type="date"
              value={values.due_date ?? ''}
              min={mode === 'create' ? todayString() : undefined}
              onChange={(e) => update('due_date', e.target.value || null)}
              aria-invalid={!!errors.due_date}
              aria-describedby={errors.due_date ? 'due_date-error' : undefined}
            />
          </FormField>
        </div>

        {mode === 'edit' && (
          <label className="checkbox">
            <input type="checkbox" checked={values.is_done} onChange={(e) => update('is_done', e.target.checked)} />
            완료함
          </label>
        )}

        <Button type="submit" loading={submitting} loadingText="저장 중…">
          {submitLabel}
        </Button>
      </form>

      <aside className="preview" aria-label="미리보기">
        <p className="preview-label">미리보기</p>
        <TodoCard todo={preview} />
      </aside>
    </div>
  );
}
