import { describe, expect, it } from 'vitest';
import { EMPTY_TODO } from './types';
import { DESC_MAX, TITLE_MAX, validateTodo } from './validateTodo';

const today = '2026-11-27';
const create = { today, isNew: true };
const edit = { today, isNew: false };

describe('validateTodo', () => {
  it('정상 입력이면 에러 없음', () => {
    expect(validateTodo({ ...EMPTY_TODO, title: '장보기', due_date: today }, create)).toEqual({});
  });

  it('제목이 비었거나 공백뿐이면 에러', () => {
    expect(validateTodo(EMPTY_TODO, create).title).toBe('제목을 입력하세요.');
    expect(validateTodo({ ...EMPTY_TODO, title: '   ' }, create).title).toBe('제목을 입력하세요.');
  });

  it('길이 제한', () => {
    expect(validateTodo({ ...EMPTY_TODO, title: 'a'.repeat(TITLE_MAX) }, create)).toEqual({});
    expect(validateTodo({ ...EMPTY_TODO, title: 'a'.repeat(TITLE_MAX + 1) }, create).title).toBeDefined();
    expect(
      validateTodo({ ...EMPTY_TODO, title: 'x', description: 'a'.repeat(DESC_MAX + 1) }, create).description,
    ).toBeDefined();
  });

  it('지난 마감일은 등록 때만 막는다', () => {
    const past = { ...EMPTY_TODO, title: 'x', due_date: '2026-11-26' };
    expect(validateTodo(past, create).due_date).toBe('마감일은 오늘 이후여야 합니다.');
    expect(validateTodo(past, edit)).toEqual({});
  });
});
